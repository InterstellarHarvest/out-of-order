#!/usr/bin/env node
// Chapter 6 inventory continuity enhancement in the game engine (docs/115; storyboard docs/157). Node only, no browser.
//
//   node game/qa/validate_ch06_inventory.js      exit 1 on any failure; writes game/qa/ch06_inventory_results.json
//
// Everything runs on the real rules (game/js/rules.js) and the generated story, with real dice:
//   items      the four items exist with the authored names / descriptions / READ and their owner-approved slot and inspect
//              art; the build is the production profile
//   acquire    from each of the five arrivals with NO item (the walk's itemless arrival profile laid over a genuine
//              Chapter 6 entry from a real save of game main), a real playthrough reaches each pickup and holds the item
//   once       after each pickup, every location that offered it offers it no more and the engine refuses the card;
//              the item is held exactly once
//   departures from the itemless arrivals, one real playthrough per surviving departure collects all four and leaves
//              holding them; a save at the departure restores them
//   handle     never offered before the pressure is restored; the cabinet text after keeping it says the socket is
//              empty (never "back in place") and its Focus is the handle-removed alternate; retrieval by step and by
//              boathook still work
//   voucher    each of the five registrations offers it (photo / ring carrying only that item); the registered machine
//              offers it on a revisit
//   saves      every save game main 5a01773 writes inside Chapter 6 (106 review starts) migrates at its node with its
//              inventory, marks, flags and checks; each save at a pickup location is offered exactly the pickups its
//              state allows; from every live save each pickup not yet taken is still reachable
//   invariant  no duplicate acquisition without possession gates (owner decision 2026-12-12, option B): statically, each
//              item is given only on entry to its pickup node, which sets its flag; nothing clears the flag or takes the
//              item; every way into the pickup node is gated by the flag alone. The engine's give never duplicates.
//              Every state this suite reaches and every migrated save (game main's and this build's review starts)
//              holds each item at most once, and only with its flag set
'use strict';
const fs = require('fs');
const path = require('path');
const Layout = require('./art_layout.js'); // docs/118: earlier builds and receipts name the paths before the art/ move
const zlib = require('zlib');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const { story, build } = require('../content/story.generated.js');

const results = [];
const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok }); if (!ok) console.log('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CH = 'chapter-06', N = story.chapters[CH].nodes;
const PICK = {
  ch6_educational_wooden_ball: { node: 'ch6_digestive_ball', flag: 'ch6_wooden_ball_taken', name: 'EDUCATIONAL WOODEN BALL', read: false, at: ['ch6_digestive_toilet', 'ch6_digestive_watch'] },
  ch6_concentrated_emergency_dinner: { node: 'ch6_food_emergency_dinner', flag: 'ch6_emergency_dinner_taken', name: 'CONCENTRATED EMERGENCY DINNER', read: true, at: ['ch6_food_presenter'] },
  ch6_detachable_selector_handle: { node: 'ch6_pressure_handle_keep', flag: 'ch6_selector_handle_taken', name: 'DETACHABLE SELECTOR HANDLE', read: false, at: ['ch6_pressure_restore', 'ch6_pressure_cabinet'] },
  ch6_complimentary_dinner_voucher: { node: 'ch6_banquet_voucher', flag: 'ch6_dinner_voucher_taken', name: 'COMPLIMENTARY DINNER VOUCHER', read: true, at: ['ch6_banquet_one', 'ch6_banquet_two', 'ch6_banquet_four', 'ch6_banquet_photo', 'ch6_banquet_ring', 'ch6_banquet_reception'] },
};
const ITEMS = Object.keys(PICK);
const PICK_NODES = new Set(ITEMS.map((i) => PICK[i].node));
const DEPARTURES = Object.keys(N).filter((id) => /^ch6_exit_/.test(id) && N[id].end); // the game projection carries no deathPopup

// ---- real-rules search -------------------------------------------------------------------------------------------
const inputsOf = (s) => { const v = Rules.view(story, s);
  return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb })))); };
const reverse = new Map(Object.keys(N).map((k) => [k, []]));
for (const [id, n] of Object.entries(N)) for (const e of [...n.choices, ...['show', 'use'].flatMap((v) => Object.values(n[v] || {}))]) for (const to of [e.to, e.pass && e.pass.to, e.fail && e.fail.to].filter(Boolean)) if (reverse.has(to)) reverse.get(to).push(id);
const distOf = new Map();
const dist = (target) => { if (distOf.has(target)) return distOf.get(target); const d = new Map([[target, 0]]), q = [target];
  for (let i = 0; i < q.length; i++) for (const x of reverse.get(q[i])) if (!d.has(x)) { d.set(x, d.get(q[i]) + 1); q.push(x); } distOf.set(target, d); return d; };
const lean = (s) => Object.assign({}, s, { transcript: [], presentFrom: 0 });
const key = (s) => JSON.stringify([s.node, s.returnTo, s.inventory.slice().sort(), Object.entries(s.flags).filter(([, v]) => v !== false).sort(), Object.keys(s.checks).sort().map((k) => [k, s.checks[k].ok]),
  s.taken.filter((t) => t.at === CH + ':' + s.node).map((t) => t.c || t.item + ':' + t.verb).sort()]);
const REACHED = []; // every state find() returns (checked by the invariant group)
// Best-first to a state at `target` where goal(state) holds; returns the state (real rules, real dice) or null.
function find(from, target, goal, limit) {
  const d = dist(target), buckets = [], seen = new Set();
  const push = (s, depth) => { if (s.chapter !== CH || !d.has(s.node)) return; const k = key(s); if (seen.has(k)) return; seen.add(k); (buckets[depth + d.get(s.node)] = buckets[depth + d.get(s.node)] || []).push([s, depth]); };
  push(from, 0);
  for (let n = 0; n < (limit || 60000); n++) {
    const i = buckets.findIndex((b) => b && b.length); if (i < 0) return null;
    const [s, depth] = buckets[i].pop();
    if (s.node === target && (!goal || goal(s))) { REACHED.push(s); return s; }
    if (N[s.node].end) continue;
    const p = lean(s); for (const inp of inputsOf(p)) { let t; try { t = Rules.step(story, p, inp).state; } catch (e) { continue; } push(t, depth + 1); } // t keeps only its own step's transcript
  }
  return null;
}
const chain = (from, targets) => { let s = from; for (const t of targets) { s = s && find(s, t); } return s; };
const texts = (s) => { const t = s.transcript.filter((e) => e.node === s.node && e.chapter === s.chapter); const last = t.length ? t[t.length - 1].n : -1;
  return t.filter((e) => e.n === last).flatMap((e) => (e.runs || []).map((r) => r.text || '')).join(' '); };
const offered = (s, pickNode) => N[s.node].choices.filter((c) => c.to === pickNode).some((c) => Rules.view(story, s).cards.some((v) => v.id === c.id));

// ---- the saves of game main ---------------------------------------------------------------------------------------
const FIX = path.join(ROOT, 'game/qa/fixtures/ch06_inventory_save_compat/');
const idx = JSON.parse(fs.readFileSync(FIX + 'index.json', 'utf8'));
const rawSaves = zlib.gunzipSync(fs.readFileSync(FIX + 'saves.json.gz'));
const SAVES = JSON.parse(rawSaves.toString('utf8'));

// ---- items ----------------------------------------------------------------------------------------------------------
{
  const g = 'items';
  for (const id of ITEMS) {
    const it = story.items[id], P = PICK[id];
    check(g, id + ': in the build with its authored name, description and ' + (P.read ? 'READ' : 'no READ'), it && it.name === P.name && typeof it.description === 'string' && /^[A-Z]/.test(it.description) && !!it.read === P.read);
    check(g, id + ': shows its owner-approved slot and inspect art (installed files; bytes proved by validate_ch06 inventory-art)', it && it.slotArt === 'art/items/Ch6_at_your_service/' + id + '_slot.png' && it.inspectArt === 'art/items/Ch6_at_your_service/' + id + '_inspect.png'
      && fs.existsSync(path.join(ROOT, it.slotArt)) && fs.existsSync(path.join(ROOT, it.inspectArt)));
  }
  // Owner ruling 3 of 2026-12-19 (docs/116): an item nothing ever gives is built artless and `unobtainable`.
  check(g, 'no obtainable item lacks art and the build is the production profile (no DEV PLACEHOLDER)', story.profile === 'production'
    && Object.values(story.items).every((v) => v.unobtainable || (v.slotArt && v.inspectArt)), story.profile);
}

// ---- entries: the five arrivals, itemless ---------------------------------------------------------------------------
const entries = {};
// The Chapter 6 entry of each Chapter 5 route: game main's save at each surviving Chapter 5 ending, its CONTINUE taken
// with the real rules (the bridge into ch6_arrival), then the walk's itemless arrival profile (inventory and marks cleared).
for (const id of Object.keys(SAVES).filter((k) => /^ch5-end-/.test(k))) {
  const m = Rules.migrate(story, SAVES[id]); if (!m.ok) continue;
  const cont = Rules.view(story, m.state).cards.find((c) => c.kind === 'continue');
  const e = cont && Rules.step(story, m.state, { choice: cont.id }).state;
  if (!e || e.chapter !== CH || e.node !== 'ch6_arrival') continue;
  const route = e.flags.ch5_exit_route + (e.flags.ch5_exit_approach ? '/' + e.flags.ch5_exit_approach : '');
  entries[route] = Object.assign({}, e, { inventory: [], items: {} });
}
{
  const g = 'acquire';
  check(g, 'five genuine Chapter 6 entries (one per arrival) from real saves of game main', Object.keys(entries).length === 5, Object.keys(entries));
  for (const [route, e] of Object.entries(entries)) for (const id of ITEMS) {
    const s = find(e, PICK[id].node);
    check(g, route + ' (no item carried): a real playthrough reaches ' + PICK[id].node + ' and holds ' + id, s && s.inventory.includes(id) && s.inventory.length === 1 && s.flags[PICK[id].flag] === true, s && s.inventory);
  }
}

// ---- once only ------------------------------------------------------------------------------------------------------
{
  const g = 'once', e = entries['canal_towpath'] || Object.values(entries)[0];
  const REVISIT = { ch6_educational_wooden_ball: 'ch6_digestive_toilet', ch6_concentrated_emergency_dinner: 'ch6_food_presenter', ch6_detachable_selector_handle: 'ch6_pressure_cabinet', ch6_complimentary_dinner_voucher: 'ch6_banquet_reception' };
  for (const id of ITEMS) {
    const got = find(e, PICK[id].node), back = got && find(got, REVISIT[id]);
    check(g, id + ': revisiting ' + REVISIT[id] + ' after taking it offers no pickup', back && !offered(back, PICK[id].node));
    const card = N[REVISIT[id]].choices.find((c) => c.to === PICK[id].node);
    let refused = false; try { Rules.step(story, back, { choice: card.id }); } catch (x) { refused = true; }
    check(g, id + ': the engine refuses the pickup card there', refused);
    check(g, id + ': held exactly once', back && back.inventory.filter((x) => x === id).length === 1);
  }
}

// ---- all four through each departure --------------------------------------------------------------------------------
{
  const g = 'departures';
  const ORDERS = [['ch6_food_emergency_dinner', 'ch6_digestive_ball', 'ch6_pressure_handle_keep', 'ch6_banquet_voucher'], ['ch6_pressure_handle_keep', 'ch6_banquet_voucher', 'ch6_food_emergency_dinner', 'ch6_digestive_ball']];
  for (const [route, e] of Object.entries(entries)) for (const dep of DEPARTURES) {
    let end = null;
    for (const order of ORDERS) { if (end) break; const s = chain(e, order); end = s && find(s, dep, (x) => ITEMS.every((i) => x.inventory.includes(i))); }
    check(g, route + ': one real playthrough collects all four and leaves by ' + dep + ' holding them', end && ITEMS.every((i) => end.inventory.includes(i)) && end.inventory.length === 4 && Rules.view(story, end).end);
    if (end && route === 'canal_towpath') {
      const raw = Rules.serialize(story, end, { presented: end.transcript.length, points: { checkpoint: null, retry: null } }), r = Rules.migrate(story, raw);
      check(g, dep + ': a save at the departure restores all four', r.ok && ITEMS.every((i) => r.state.inventory.includes(i)), r.reason);
    }
  }
}

// ---- the selector handle --------------------------------------------------------------------------------------------
{
  const g = 'handle', e = entries['dispatch_gate'] || Object.values(entries)[0];
  const cab = find(e, 'ch6_pressure_cabinet');
  check(g, 'the cabinet before retrieval: handle missing, no keep card', cab && /missing/.test(texts(cab)) && !offered(cab, 'ch6_pressure_handle_keep'));
  const stepIn = cab && find(cab, 'ch6_pressure_handle_step'), cab2 = stepIn && find(stepIn, 'ch6_pressure_cabinet');
  check(g, 'retrieval by the maintenance step still works; the handle is back in place; no keep card before restoring', cab2 && cab2.flags.ch6_pressure_handle_retrieved && /The handle is in place\./.test(texts(cab2)) && !offered(cab2, 'ch6_pressure_handle_keep'));
  const hook = Object.assign({}, cab, { inventory: ['park_boathook'] });
  const viaHook = cab && find(hook, 'ch6_pressure_handle_hook');
  check(g, 'retrieval by the boathook still works (carrying only the boathook)', viaHook && viaHook.flags.ch6_pressure_handle_retrieved);
  let useOk = false; try { useOk = Rules.step(story, lean(hook), { item: 'park_boathook', verb: 'use' }).state.node === 'ch6_pressure_handle_hook'; } catch (x) { useOk = false; }
  check(g, 'USE the boathook at the cabinet still retrieves it', useOk);
  const restored = cab2 && find(cab2, 'ch6_pressure_restore');
  check(g, 'right after restoring: the keep card is offered', restored && offered(restored, 'ch6_pressure_handle_keep'));
  const kept = restored && find(restored, 'ch6_pressure_handle_keep');
  check(g, 'keeping it: the selector stays at HANDWASHER PRIORITY; the handle is held', kept && /HANDWASHER PRIORITY/.test(texts(kept)) && kept.inventory.includes('ch6_detachable_selector_handle') && kept.flags.ch6_handwasher_restored);
  const back = kept && find(kept, 'ch6_pressure_cabinet');
  const t = back ? texts(back) : '';
  check(g, 'the cabinet after keeping it: the socket is empty; never "in place" or "missing"; no keep / retrieve / restore / dishwasher card', back && /socket is empty/.test(t) && !/handle is (back )?in place|is missing/.test(t)
    && !Rules.view(story, back).cards.some((c) => ['keep_handle', 'retrieve', 'hook', 'handwasher', 'dishwasher'].includes(c.id)), t);
  // The owner-approved handle-removed cabinet (docs/115 section 5): the Focus agrees with the text once the handle is kept.
  const focus = back && Rules.view(story, back).artStates.focus.id;
  check(g, 'the cabinet Focus after keeping it is the approved handle-removed alternate (no handle drawn in the socket)', focus === 'pressure_cabinet_handle_removed', focus);
  const restoredBack = restored && find(restored, 'ch6_pressure_cabinet', (x) => !x.inventory.includes('ch6_detachable_selector_handle'));
  const f2 = restoredBack && Rules.view(story, restoredBack).artStates.focus.id;
  check(g, 'the cabinet Focus when restored but the handle not kept is still the approved handwasher-priority alternate', f2 === 'pressure_cabinet_handwasher_priority', f2);
  const f3 = cab2 && Rules.view(story, find(cab2, 'ch6_pressure_cabinet') || cab2).artStates.focus.id;
  check(g, 'the cabinet Focus with the handle back in place (not restored) is still the approved handle-installed alternate', f3 === 'pressure_cabinet_handle_installed', f3);
  const restroom = kept && find(kept, 'ch6_wc_repaired');
  check(g, 'the auxiliary dishwashing consequence is unchanged after keeping it', restroom && /AUXILIARY DISHWASHING STATION/.test(texts(restroom)) && /TOILET STILL WORKS/i.test(texts(restroom)));
}

// ---- the voucher ----------------------------------------------------------------------------------------------------
{
  const g = 'voucher', e = entries['service_pedestrian_gate'] || Object.values(entries)[0];
  const REG = { ch6_banquet_one: [], ch6_banquet_two: [], ch6_banquet_four: [], ch6_banquet_photo: ['family_portrait_photo'], ch6_banquet_ring: ['wedding_ring_lot31'] };
  const atMachine = find(e, 'ch6_banquet_reception');
  check(g, 'the unregistered machine offers no voucher', atMachine && !offered(atMachine, 'ch6_banquet_voucher'));
  for (const [node, inv] of Object.entries(REG)) {
    const s = atMachine && find(Object.assign({}, atMachine, { inventory: inv.slice() }), node);
    check(g, node + ': the registration offers the voucher' + (inv.length ? ' (carrying only ' + inv.join() + ')' : ' (no item)'), s && offered(s, 'ch6_banquet_voucher'));
    const v = s && find(s, 'ch6_banquet_voucher');
    check(g, node + ': taking it gives the voucher', v && v.inventory.includes('ch6_complimentary_dinner_voucher'));
    const re = s && find(s, 'ch6_banquet_reception');
    check(g, node + ': the registered machine offers it on a revisit', re && offered(re, 'ch6_banquet_voucher'));
  }
}

// ---- saves from game main 5a01773 -----------------------------------------------------------------------------------
{
  const g = 'saves';
  check(g, 'the fixture is every save game main ' + idx.main.slice(0, 7) + ' writes inside Chapter 6 (106), byte-exact', Object.keys(SAVES).filter((k) => /^chapter-06:/.test(idx.saves[k].node)).length === 106 && same(Object.keys(SAVES).sort(), Object.keys(idx.saves).sort())
    && crypto.createHash('sha256').update(rawSaves).digest('hex') === idx.sha256);
  let live = 0, reach = 0;
  for (const [id, raw] of Object.entries(SAVES)) {
    if (!/^chapter-06:/.test(idx.saves[id].node)) continue; // the Chapter 5 endings are the bridge (section acquire)
    const was = JSON.parse(raw), ws = was.state, m = Rules.migrate(story, raw), ns = m.ok && m.state;
    check(g, id + ' (' + idx.saves[id].node + ') migrates at its node with its inventory, marks, flags and checks', m.ok && ns.chapter + ':' + ns.node === idx.saves[id].node && was.version !== story.version
      && same(ns.inventory, ws.inventory) && same(ns.items, ws.items) && Object.keys(ws.flags).every((f) => same(ns.flags[f], ws.flags[f])) && same(Object.keys(ns.checks).sort(), Object.keys(ws.checks).sort()), m.reason);
    if (!m.ok) continue;
    // A save standing where a pickup is offered: offered exactly when its state allows (a pre-enhancement save never took one).
    for (const item of ITEMS) if (PICK[item].at.includes(ns.node)) {
      const c = N[ns.node].choices.find((x) => x.to === PICK[item].node);
      check(g, id + ' at ' + ns.node + ': ' + item + ' offered exactly when its condition holds', offered(ns, PICK[item].node) === Rules.holds(c.if, ns));
    }
    if (N[ns.node].end) continue;
    live++;
    // From the save, each pickup not yet taken is still reachable with the real rules.
    for (const item of ITEMS) {
      const s = find(ns, PICK[item].node, null, 40000);
      if (s && s.inventory.includes(item)) reach++;
      else check(g, id + ': ' + item + ' still reachable from this save', false);
    }
  }
  check(g, 'from every live Chapter 6 save of game main, all four pickups remain reachable (' + reach + ' of ' + live * 4 + ')', reach === live * 4);
}

// ---- no duplicate acquisition (option B: the acquisition flags alone) ------------------------------------------------
{
  const g = 'invariant';
  const fxList = (fx) => (Array.isArray(fx) ? fx : fx ? [fx] : []);
  const every = []; // [where, effects] over every chapter: node entry, cards (and their pass / fail), SHOW / USE
  const edges = []; // [where, to, if] for every way into a node
  for (const [cid, ch] of Object.entries(story.chapters)) for (const [nid, n] of Object.entries(ch.nodes)) {
    every.push([cid + ':' + nid, n.effects]);
    const outs = (n.choices || []).map((c) => ['card ' + c.id, c]).concat(...['show', 'use'].map((v) => Object.entries(n[v] || {}).map(([i, e]) => [v + ' ' + i, e])));
    for (const [w, c] of outs) for (const [ww, x] of [[w, c], [w + ':pass', c.pass], [w + ':fail', c.fail]]) if (x) {
      every.push([cid + ':' + nid + '/' + ww, x.effects]);
      if (x.to) edges.push([cid + ':' + nid + '/' + ww, x.to, c.if]);
    }
  }
  for (const id of ITEMS) {
    const P = PICK[id];
    // Chapter 7 (docs/116) may take a Chapter 6 item (it is shipped) and give it back; that give-back is gated `lacks`, so
    // it can never duplicate. Chapter 6's own rule is unchanged.
    const inCh6 = ([w]) => w.startsWith(CH + ':');
    const givers = every.filter(([, fx]) => fxList(fx).some((x) => (x.give || []).includes(id))).map(([w]) => w);
    check(g, id + ': given in Chapter 6 only on entry to ' + P.node + ', which sets ' + P.flag + ' in the same effect', same(givers.filter((w) => w.startsWith(CH + ':')), [CH + ':' + P.node]) && N[P.node].effects.set[P.flag] === true, givers);
    const later = givers.filter((w) => !w.startsWith(CH + ':'));
    const cardOf = (w) => { const [cid, rest] = w.split(':'); const [nid, ...cw] = rest.split('/'); const n = story.chapters[cid].nodes[nid]; const c = cw.length ? (n.choices || []).find((x) => 'card ' + x.id === cw[0].replace(/:(pass|fail)$/, '')) : null; return c; };
    check(g, id + ': any later chapter gives it back only on a card gated lacks ' + id, later.every((w) => w.startsWith('chapter-07:') && cardOf(w) && cardOf(w).if && cardOf(w).if.lacks === id), later);
    check(g, id + ': no Chapter 6 effect takes it; ' + P.flag + ' is never cleared', !every.filter(inCh6).some(([, fx]) => fxList(fx).some((x) => (x.take || []).includes(id))) && !every.some(([, fx]) => fxList(fx).some((x) => x.set && P.flag in x.set && x.set[P.flag] !== true)));
    const into = edges.filter(([, to]) => to === P.node);
    check(g, id + ': every way into ' + P.node + ' (' + into.length + ') is gated notFlag ' + P.flag + ' alone, with no possession gate', into.length > 0 && into.every(([, , q]) => q && q.notFlag === P.flag && !('lacks' in q) && !('has' in q)), into.map(([w, , q]) => [w, q]));
  }
  // The engine: even in a forged state that holds the item with its flag cleared (unreachable by the static proof), taking
  // the pickup again leaves it held once (give never duplicates).
  const AGAIN = { ch6_educational_wooden_ball: 'ch6_digestive_toilet', ch6_concentrated_emergency_dinner: 'ch6_food_presenter', ch6_detachable_selector_handle: 'ch6_pressure_cabinet', ch6_complimentary_dinner_voucher: 'ch6_banquet_reception' };
  for (const id of ITEMS) {
    const P = PICK[id], got = REACHED.find((s) => s.node === P.node && s.inventory.includes(id)), from = got && find(got, AGAIN[id]);
    const forged = from && Object.assign({}, lean(from), { flags: Object.assign({}, from.flags, { [P.flag]: false }) });
    const card = forged && N[forged.node].choices.find((c) => c.to === P.node);
    let after = null; try { after = card && Rules.step(story, forged, { choice: card.id }).state; } catch (x) { after = null; }
    check(g, id + ': the engine\'s give never duplicates (forged state at ' + (forged && forged.node) + ': held once after a second pickup)', after && after.node === P.node && after.inventory.filter((x) => x === id).length === 1 && after.flags[P.flag] === true);
  }
  const ok = (s) => ITEMS.every((id) => s.inventory.filter((x) => x === id).length <= 1 && (!s.inventory.includes(id) || s.flags[PICK[id].flag] === true));
  const bad = REACHED.filter((s) => !ok(s));
  check(g, 'every state this suite\'s real playthroughs reach (' + REACHED.length + ') holds each item at most once, and only with its flag set', REACHED.length > 100 && bad.length === 0, bad.length);
  let migrated = 0, badSaves = [];
  for (const [id, raw] of Object.entries(SAVES)) { const m = Rules.migrate(story, raw); if (!m.ok) continue; migrated++; if (!ok(m.state)) badSaves.push(id); }
  const box = {}; box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
  const RS = box.REVIEW_STARTS.starts.filter((x) => /^ch6-/.test(x.id));
  let rsOk = 0, rsHold = 0, allFour = 0;
  for (const x of RS) { const m = Rules.migrate(story, x.save); if (!m.ok) { badSaves.push(x.id + ' (' + m.reason + ')'); continue; } rsOk++; if (ITEMS.some((i) => m.state.inventory.includes(i))) rsHold++; if (!ok(m.state)) badSaves.push(x.id);
    if (/^ch6-inv-all-four-/.test(x.id) && ITEMS.every((i) => m.state.inventory.includes(i))) allFour++; }
  check(g, 'every save of game main (' + migrated + ') and every Chapter 6 review start of this build (' + rsOk + ', ' + rsHold + ' holding enhancement items, the four all-four starts each holding all four) migrates holding each item at most once, and only with its flag set',
    migrated === Object.keys(SAVES).length && rsOk === RS.length && allFour === 4 && rsHold >= allFour && badSaves.length === 0, badSaves.slice(0, 5));
}

const failed = results.filter((r) => !r.ok);
const by = {}; results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch06_inventory_results.json'), JSON.stringify({ schema: 'cyoa-ch06-inventory-validation-v1', version: story.version, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 6 inventory enhancement: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
