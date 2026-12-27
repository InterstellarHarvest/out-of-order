#!/usr/bin/env node
// DEVELOPMENT / REVIEW ONLY (game docs/116). Chapter 7 - Going Nowhere review starts.
//
// Called by build-review-starts.js after Chapter 6, and runnable on its own after a content change that leaves Prologue -
// Chapter 6 alone:
//   node tools/review/build-review-starts-ch07.js
// which keeps every earlier start in tools/review/review-starts.generated.js exactly and rebuilds only the Chapter 7 ones.
// Both give the same starts: this module is a function of the story and the Chapter 6 starts, nothing else.
//
// Every save is a real playthrough: the real Chapter 6 review playthroughs (build-review-starts-ch06.js) continued with the
// real rules to a surviving departure and across its CONTINUE, then real paths inside Chapter 7 with the real dice of that
// playthrough's seed (a roll depends only on the seed and the check). Nothing is invented, except where a group says so:
//   bridge     the four Chapter 6 surviving departures, and the public walkway holding all four Chapter 6 collectibles,
//              standing on the departure with its CONTINUE not taken: pressing it plays Form 27B-6 and Chapter 7's arrival
//   systems    each Chapter 7 scene's own frame, on a narrative node where no scene state replaces it (every transport)
//   focus / conversations / scene states / conditional artwork (one start per approved reference)
//   inventory  every card or entry that gives an item, standing where it is offered; every SHOW / USE entry, standing on
//              its node holding the item (the outcome of a checked one is this playthrough's roll)
//   deaths     each of the eight fatal endings, from a playthrough whose real roll (or certain step) is fatal there
//   exits      the surviving exit ch7_final_exit from each of the three nodes that lead to it
// A start stands one input before its moment (`next`); a death stands on the deciding input.
// Where no review playthrough carries an item a target needs, the start stands on the walk's full-kit arrival profile
// (tools/story-import/ch07-arrival-profiles.json, the Chapter 6 precedent: docs/114 section 10 item 3): the kit laid over a
// genuine Chapter 6 departure before its CONTINUE, so Chapter 7's arrival counts what it carries. Its group says so.
'use strict';
const fs = require('fs');
const path = require('path');

const CH = 'chapter-07', CH6 = 'chapter-06';
const LIMIT = 20000; // states per breadth-first search (each state ~28 KB: Chapter 7's flags)

module.exports = function ch07Starts({ story, Rules, prior, log }) {
  const say = log || ((m) => process.stderr.write(m + '\n'));
  const N = story.chapters[CH].nodes, N6 = story.chapters[CH6].nodes;
  const big = (s) => s.toUpperCase().replace(/_/g, ' ');
  const slug = (s) => s.replace(/^ch7_/, '').replace(/_/g, '-');
  const restore = (sv) => { const m = Rules.migrate(story, sv); if (!m.ok) throw new Error(m.reason); return m.state; };
  const replay = (s, p) => p.reduce((x, inp) => Rules.step(story, x, inp).state, s);
  const inputsOf = (s) => {
    const v = Rules.view(story, s);
    return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id }))
      .concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
  };
  const save = (state, entry) => Rules.serialize(story, state, { presented: state.transcript.length,
    points: { checkpoint: { chapter: entry.chapter, state: entry, cursor: { presented: entry.presentFrom } }, retry: null } });
  const bare = (s) => Object.assign({}, s, { transcript: [], presentFrom: 0 });
  const inName = (inp) => (inp.choice || inp.verb + ' ' + inp.item).toUpperCase();

  // Flags each node reads (its own conditions and the art conditions shown there): the search key keeps only those.
  const scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { if ((k === 'flag' || k === 'notFlag') && typeof x === 'string') acc.add(x); else if (k === 'flagIs' && Array.isArray(x)) acc.add(x[0]); scan(x, acc); } };
  const readsOf = (chapter) => {
    const nodes = story.chapters[chapter].nodes, out = {};
    for (const id of Object.keys(nodes)) { out[id] = new Set(); scan(nodes[id], out[id]); }
    const artAt = (list) => list.forEach((st) => (st.at || []).forEach((a) => { const [c, n] = a.split(':'); if (c === chapter && out[n]) scan(st.if, out[n]); }));
    Object.values(story.assets.sceneStates || {}).forEach(artAt);
    Object.values(story.assets.artStates || {}).forEach(artAt);
    return out;
  };
  const reads = { [CH]: readsOf(CH), [CH6]: readsOf(CH6) };
  const keyOf = (s, keep) => JSON.stringify([s.chapter, s.node, s.returnTo, s.inventory.slice().sort(), [...reads[s.chapter][s.node]].concat(keep || []).sort().map((f) => [f, s.flags[f]]),
    Object.keys(s.checks).sort().map((k) => [k, s.checks[k].ok]), s.taken.filter((t) => t.at === s.chapter + ':' + s.node).map((t) => t.c || t.item + ':' + t.verb).sort()]);
  // Breadth-first over real steps inside one chapter; visit(before, input, after) returning true stops the search.
  function bfs(entry, chapter, visit, keep, limit) {
    const nodes = story.chapters[chapter].nodes, seen = new Set(), q = [{ s: bare(entry), path: [] }];
    for (let qi = 0; qi < q.length && seen.size < (limit || LIMIT); qi++) {
      const { s, path: p } = q[qi]; q[qi] = null;
      if (s.chapter !== chapter || nodes[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        let t; try { t = Rules.step(story, s, inp).state; } catch (e) { continue; }
        if (visit(s, inp, t, p)) return true;
        t.transcript = []; t.presentFrom = 0;
        const k = keyOf(t, keep);
        if (!seen.has(k)) { seen.add(k); q.push({ s: t, path: p.concat([inp]) }); }
      }
    }
    return false;
  }

  // 1. Genuine Chapter 7 entries ------------------------------------------------------------------------------------
  // The Chapter 6 review playthroughs, one per distinct (seed, held items): the departure starts take their own next input;
  // any other is continued breadth-first to the first surviving departure it reaches. Then the departure's CONTINUE.
  const isDeparture = (s) => s.chapter === CH6 && N6[s.node].end && Rules.view(story, s).cards.some((c) => c.kind === 'continue');
  const cross = (exitState) => Rules.step(story, exitState, { choice: Rules.view(story, exitState).cards.find((c) => c.kind === 'continue').id }).state;
  const ch6 = prior.filter((s) => s.node.indexOf(CH6 + ':') === 0 && !s.profile);
  const direct = ch6.filter((s) => /^ch6-(exit|inv-all-four)-/.test(s.id)).sort((a, b) => (/all-four/.test(b.id) - /all-four/.test(a.id)));
  const entries = []; // { id, seed, exitState, entry, via }
  const groupOf = (s, st) => s.seed + '|' + st.inventory.slice().sort().join(',');
  const have = new Set();
  for (const s of direct) {
    const exitState = Rules.step(story, restore(s.save), s.next).state;
    if (!isDeparture(exitState)) throw new Error(s.id + ' does not reach a Chapter 6 departure');
    have.add(groupOf(s, exitState));
    entries.push({ id: s.id, seed: s.seed, exitState, entry: cross(exitState), via: s.id });
  }
  for (const s of ch6) {
    if (direct.includes(s)) continue;
    const st = restore(s.save), g = groupOf(s, st);
    if (have.has(g)) continue;
    have.add(g);
    let found = null;
    bfs(st, CH6, (b, inp, t, p) => { if (isDeparture(t)) { found = Rules.step(story, replay(st, p), inp).state; return true; } return false; }, [], 30000);
    if (!found) { say('  ch7 entry: ' + s.id + ' reaches no Chapter 6 departure (skipped)'); continue; }
    entries.push({ id: s.id, seed: s.seed, exitState: found, entry: cross(found), via: s.id + ' -> ' + found.node });
  }
  for (const e of entries) {
    if (e.entry.chapter !== CH || e.entry.node !== story.chapters[CH].start) throw new Error(e.id + ' does not enter Chapter 7 at its start');
    say('  ch7 entry ' + e.via + ' (seed ' + e.seed + ', ' + e.entry.flags.ch6_exit_route + ', ' + e.entry.inventory.length + ' items)');
  }
  // The full-kit arrival profile over each seed-2 departure (the walk's entry; used only where no playthrough carries an item).
  const KIT = JSON.parse(fs.readFileSync(path.join(__dirname, '../story-import/ch07-arrival-profiles.json'), 'utf8')).kit;
  const profiles = entries.filter((e) => /^ch6-exit-/.test(e.id)).map((e) => {
    const x = JSON.parse(JSON.stringify(e.exitState)); x.inventory = KIT.slice(); x.items = {};
    return { id: 'profile:' + e.id, seed: e.seed, exitState: x, entry: cross(x), via: 'full-kit profile over ' + e.id, profile: true };
  });

  // 2. Bridge ---------------------------------------------------------------------------------------------------------
  const starts = [];
  const BRIDGE = 'Chapter 6 departure -> Chapter 7 (Form 27B-6, arrival variant)';
  for (const e of entries.filter((x) => /^ch6-(exit|inv-all-four)-/.test(x.id))) {
    const route = e.exitState.flags.ch6_exit_route, four = /all-four/.test(e.id);
    if (four && route !== 'public_walkway') continue; // one all-four bridge: the inventory continuity case
    const items = e.exitState.inventory.map((i) => story.items[i].name).join(', ');
    starts.push({ id: 'ch6-end-' + route.replace(/_/g, '-') + (four ? '-all-four' : ''), group: BRIDGE, label: 'CH6 DEPARTURE ' + big(route) + (four ? ' (ALL FOUR COLLECTIBLES)' : ''),
      note: 'ch6_exit_route ' + route + ' · press CONTINUE: the printer (07 GOING NOWHERE), then Chapter 7 opens with the ' + route.replace(/_/g, ' ') + ' arrival and counts what you carry · carries: ' + (items || 'nothing'),
      seed: e.seed, node: CH6 + ':' + e.exitState.node,
      // The restore point real play recorded on entering Chapter 6 (the Chapter 6 start's own).
      save: Rules.serialize(story, e.exitState, { presented: e.exitState.transcript.length, points: { checkpoint: Rules.migrate(story, prior.find((s) => s.id === e.id).save).points.checkpoint, retry: null } }) });
  }

  // 3. Targets --------------------------------------------------------------------------------------------------------
  // { id, group, label, note, after?: nodes the arriving state stands on, before?: nodes the input is taken on,
  //   hit(before, input, after), keep?: flags a targeted search keeps, items?: items it needs }
  const T = [];
  const sceneOf = (id) => N[id].scene || story.chapters[CH].scene;
  // A fatal node's death popup covers the stage: a scene, state or artwork moment never stands there (the deaths have their
  // own starts). The surviving exit has no popup.
  const FATALS = new Set(Object.keys(N).filter((id) => N[id].end && N[id].choices.every((c) => c.restart) && id !== 'ch7_final_exit'));
  const condFlags = (c) => { const a = new Set(); scan(c || {}, a); return [...a]; };
  const firstFocus = {}, firstSpeaker = {};
  for (const [id, n] of Object.entries(N)) {
    if (n.mode === 'focus' && !firstFocus[n.focus]) firstFocus[n.focus] = id;
    if (n.mode === 'dialogue' && !firstSpeaker[n.speaker]) firstSpeaker[n.speaker] = id;
  }
  const atNode = (id) => (b, i, t) => t.chapter === CH && t.node === id;
  for (const [focus, id] of Object.entries(firstFocus)) T.push({ id: 'ch7-focus-' + focus.split('/').slice(1).join('-').replace(/_/g, '-'), group: 'Chapter 7 Focus A (real playthroughs)', label: 'CH7 FOCUS ' + big(focus.split('/').pop()), note: 'Focus A ' + focus + ' at ' + id, after: [id], hit: atNode(id) });
  for (const [sp, id] of Object.entries(firstSpeaker)) T.push({ id: 'ch7-speaker-' + slug(sp), group: 'Chapter 7 conversations (real playthroughs)', label: 'CH7 ' + (story.cast[sp] ? story.cast[sp].name : big(sp)), note: 'portrait and conversation background of ' + sp + ' at ' + id, after: [id], hit: atNode(id) });
  // Each scene's own frame, on a narrative node where no scene state replaces it: every place and transport system.
  // A narrative node where an unconditional scene state always replaces the frame never shows it (the pneumatic dispatch's
  // only narrative node always shows its returned state: its frame shows only behind the conversations, as Chapter 6's
  // entrance; run_ch07_qa.js asserts that instead of showing it).
  for (const scene of Object.keys(story.assets.scenes).filter((k) => /^transportation\//.test(k))) {
    const always = ((story.assets.sceneStates || {})[scene] || []).filter((st) => !st.if && st.layer === 'replace').flatMap((st) => st.at.map((a) => a.split(':')[1]));
    const free = Object.keys(N).filter((id) => N[id].mode === 'narrative' && sceneOf(id) === scene && !always.includes(id) && !FATALS.has(id));
    if (!free.length) continue;
    T.push({ id: 'ch7-scene-' + scene.split('/')[1].replace(/_/g, '-'), group: 'Chapter 7 transportation systems and scenes (real playthroughs)', label: 'CH7 SCENE ' + big(scene.split('/')[1]),
      note: 'the ' + scene + ' frame', after: free, hit: (b, i, t) => t.chapter === CH && free.includes(t.node) && !Rules.view(story, t).sceneArt.replace });
  }
  for (const [scene, list] of Object.entries(story.assets.sceneStates || {})) {
    if (!/^transportation\//.test(scene)) continue;
    for (const st of list) {
      const nodes = st.at.filter((a) => a.indexOf(CH + ':') === 0).map((a) => a.split(':')[1]).filter((n) => N[n].mode === 'narrative' && !FATALS.has(n));
      T.push({ id: 'ch7-state-' + scene.split('/')[1].replace(/_/g, '-') + '-' + st.id.replace(/_/g, '-'), group: 'Chapter 7 scene states (real playthroughs)', label: 'CH7 STATE ' + big(scene.split('/')[1]) + ' ' + big(st.id),
        note: 'scene state ' + scene + '#' + st.id + (st.if ? ' (' + JSON.stringify(st.if) + ')' : ''), after: nodes, keep: condFlags(st.if), cond: st.if,
        hit: (b, i, t) => t.chapter === CH && nodes.includes(t.node) && (!st.if || Rules.holds(st.if, t)) && Rules.view(story, t).sceneArt[st.layer === 'replace' ? 'replace' : 'overlay'] === st.id });
    }
  }
  // Conditional artwork (art/transportation.conditional-art.json): one start per approved reference, at a node where one of
  // its states holds by the flags (its text beats are timed in play: run_ch07_qa.js samples them as they are typed).
  // A state shows where it holds and, if it replaces the whole frame, no earlier whole-frame state of the same surface that
  // is not timed to a text beat holds there too (the engine draws the first: Rules.artAt). A beat-timed state shows while
  // its words type; run_ch07_qa.js samples it.
  const shows = (st, t) => {
    const at = CH + ':' + t.node, L = story.assets.artStates[st.surface], k = L.findIndex((o) => o.id === st.id);
    if (!st.at.includes(at) || (st.if && !Rules.holds(st.if, t))) return false;
    return !!st.region || !L.slice(0, k).some((o) => !o.region && o.beat === undefined && o.until === undefined && o.at.includes(at) && (!o.if || Rules.holds(o.if, t)));
  };
  const byRef = {};
  for (const [sk, list] of Object.entries(story.assets.artStates || {})) {
    if (!/transportation\//.test(sk)) continue;
    for (const st of list) (byRef[st.ref] = byRef[st.ref] || []).push(Object.assign({ surface: sk }, st));
  }
  for (const [ref, list] of Object.entries(byRef)) {
    const nodes = [...new Set(list.flatMap((st) => st.at.filter((a) => a.indexOf(CH + ':') === 0).map((a) => a.split(':')[1])))].filter((n) => !FATALS.has(n));
    T.push({ id: 'ch7-art-' + ref.replace(/_/g, '-'), group: 'Chapter 7 conditional artwork (real playthroughs)', label: 'CH7 ART ' + big(ref),
      note: 'conditional reference ' + ref + ' (' + list.map((st) => st.id + ' at ' + st.at.map((a) => a.split(':')[1]).join('/') + (st.if ? ' if ' + JSON.stringify(st.if) : '') + (st.beat ? ' from "' + st.beat + '"' : '') + (st.until ? ' until "' + st.until + '"' : '')).join('; ') + ')',
      after: nodes, keep: [...new Set(list.flatMap((st) => condFlags(st.if)))], cond: list.length === 1 ? list[0].if : undefined,
      hit: (b, i, t) => t.chapter === CH && !FATALS.has(t.node) && list.some((st) => shows(st, t)) });
  }
  // Inventory: every card or entry (or one of its outcomes) that gives an item, standing where it is offered.
  const gives = (fx) => { const out = []; JSON.stringify(fx || {}, (k, v) => { if (k === 'give') [].concat(v).forEach((x) => out.push(x)); return v; }); return out; };
  const seenGive = {};
  for (const [id, n] of Object.entries(N)) {
    const offers = n.choices.map((c) => ({ e: c, inp: { choice: c.id } }));
    for (const v of ['show', 'use']) for (const [it, e] of Object.entries(n[v] || {})) offers.push({ e, inp: { item: it, verb: v } });
    for (const { e, inp } of offers) {
      const got = [...new Set([e, e.pass, e.fail].filter(Boolean).flatMap((o) => gives(o.effects).concat(o.to && N[o.to] ? gives(N[o.to].effects) : [])))];
      for (const item of got) {
        const base = 'ch7-take-' + item.replace(/^ch7_/, '').replace(/_/g, '-') + '-at-' + slug(id);
        const tid = base + (seenGive[base] ? '-' + (++seenGive[base]) : ((seenGive[base] = 1), ''));
        T.push({ id: tid, group: 'Chapter 7 inventory: pickups (real playthroughs)', label: 'CH7 TAKE ' + story.items[item].name + ' AT ' + big(id.replace(/^ch7_/, '')) + ' (' + inName(inp) + ')',
          note: 'stands on ' + id + ' with ' + inName(inp) + ' offered; it gives ' + item + (e.check ? ' (a checked outcome: this playthrough\'s roll)' : ''), before: [id], items: inp.item ? [inp.item] : [],
          hit: (b, i, t) => b.node === id && (inp.choice ? i.choice === inp.choice : i.item === inp.item && i.verb === inp.verb) && t.inventory.includes(item) && !b.inventory.includes(item) });
      }
    }
  }
  for (const [id, n] of Object.entries(N)) for (const verb of ['show', 'use']) for (const [item, e] of Object.entries(n[verb] || {})) {
    T.push({ id: 'ch7-' + verb + '-' + item.replace(/^ch7_/, '').replace(/_/g, '-') + '-at-' + slug(id), group: 'Chapter 7 inventory: SHOW / USE (real playthroughs)', label: 'CH7 ' + verb.toUpperCase() + ' ' + story.items[item].name + ' AT ' + big(id.replace(/^ch7_/, '')),
      note: 'stands on ' + id + ' holding ' + item + '; ' + verb.toUpperCase() + ' it from the inventory' + (e.check ? ' (checked: the outcome is this playthrough\'s roll)' : '') + (e.say === undefined ? ' (no line: the destination narrates it)' : ''),
      before: [id], items: [item], gesture: { verb, item }, hit: (b, i) => b.node === id && i.item === item && i.verb === verb });
  }
  const deaths = Object.keys(N).filter((id) => N[id].end && N[id].choices.every((c) => c.restart) && id !== 'ch7_final_exit');
  const DEATHS = require(path.join(__dirname, '../../game/content/death-presentations.generated.js')).entries;
  for (const id of deaths) {
    const d = DEATHS.find((e) => e.id === CH + ':' + id);
    T.push({ id: 'ch7-fatal-' + slug(id) + '-' + (d ? d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : 'x'), group: 'Chapter 7 fatal endings (real playthroughs)', label: 'CH7 FATAL ' + (d ? d.title : big(id)),
      note: 'fatal ending ' + id, after: [id], fatal: true, hit: atNode(id) });
  }
  for (const pre of Object.keys(N).filter((id) => N[id].choices.some((c) => c.to === 'ch7_final_exit'))) {
    T.push({ id: 'ch7-exit-via-' + slug(pre), group: 'Chapter 7 surviving exit (real playthroughs)', label: 'CH7 EXIT VIA ' + big(pre.replace(/^ch7_/, '')),
      note: 'stands on ' + pre + '; the next card reaches ch7_final_exit (END CHAPTER 7, BEGIN AGAIN)', before: [pre], hit: (b, i, t) => b.node === pre && t.node === 'ch7_final_exit' });
  }
  // Owner ruling 1: the two texts drawn with a glyph fallback (the taxi fare sign's cent, the empty manual toilet's asterisk).
  for (const [id, what] of [['ch7_taxi_fare_sign', 'cent'], ['ch7_car_manual_empty', 'asterisk']]) T.push({ id: 'ch7-glyph-' + what, group: 'Chapter 7 glyph fallbacks (owner ruling 1, real playthroughs)', label: 'CH7 GLYPH ' + what.toUpperCase() + ' AT ' + big(id.replace(/^ch7_/, '')),
    note: id + (what === 'cent' ? ': the fare sign\'s \u00a2 draws as c' : ': the * draws as -'), after: [id], hit: atNode(id) });
  const ids = T.map((t) => t.id);
  if (new Set(ids).size !== ids.length) throw new Error('duplicate Chapter 7 start ids');

  // 4. Search ---------------------------------------------------------------------------------------------------------
  // Targets are indexed by the node they test, so each real step tests only its own.
  const found = {}; // target id -> { e, state, input }
  const open = () => T.filter((t) => !found[t.id]);
  const index = (list) => {
    const byAfter = {}, byBefore = {}, any = [];
    for (const t of list) {
      if (t.after) t.after.forEach((n) => (byAfter[n] = byAfter[n] || []).push(t));
      else if (t.before) t.before.forEach((n) => (byBefore[n] = byBefore[n] || []).push(t));
      else any.push(t);
    }
    return (b, i, t) => [].concat(byBefore[b.node] || [], t.chapter === CH ? byAfter[t.node] || [] : [], any).filter((x) => !found[x.id] && x.hit(b, i, t));
  };
  // found[x.id].path: the inputs from the entry to the state it stands on (a relay or directed search starts deeper).
  const record = (e, x, p, base, inp, how, basePath) => {
    const state = replay(base, p);
    const u = Rules.step(story, state, inp).state;
    if (!x.hit(state, inp, u)) return false; // the stripped search state and the real one must agree
    found[x.id] = { e, state, input: inp, how, path: (basePath || []).concat(p) };
    return true;
  };
  // a. Every entry: one breadth-first harvest of every open target.
  const harvest = (e, keep) => {
    const test = index(open());
    bfs(e.entry, CH, (b, inp, t, p) => { for (const x of test(b, inp, t)) record(e, x, p, e.entry, inp, 'search'); return false; }, keep);
  };
  // b. The recorded witness routes (tools/story-import/ch07-witness-routes.json), replayed with this playthrough's dice:
  //    a route is followed until a step is not offered (a roll that went the other way); every step is tested.
  const ROUTES = JSON.parse(fs.readFileSync(path.join(__dirname, '../story-import/ch07-witness-routes.json'), 'utf8')).routes;
  const routes = (e) => {
    const test = index(open());
    for (const r of ROUTES) {
      let s = e.entry; const p = [];
      for (const st of r.steps) {
        const inp = st.choice ? { choice: st.choice } : { item: st.item, verb: st.verb };
        let t; try { t = Rules.step(story, s, inp).state; } catch (x) { break; }
        for (const x of test(s, inp, t)) record(e, x, p.slice(), e.entry, inp, 'route ' + r.name);
        p.push(inp); s = t;
        if (s.chapter !== CH || N[s.node].end) break;
      }
    }
  };
  // c. Relay: every state a found target stands on (and the state after its input) is a genuine state deep in the chapter;
  //    a smaller harvest from each reaches what lies beyond the first searches' breadth (the monorail and pneumatic journeys).
  const relayed = new Set(); // roots already searched (node, held items, key flags): each round adds only new ones
  const relay = (pool, keep, limit) => {
    const roots = [];
    for (const x of T) {
      const f = found[x.id];
      if (!f || !pool.includes(f.e)) continue;
      const after = Rules.step(story, f.state, f.input).state;
      for (const [r, rp] of [[f.state, f.path], [after, f.path.concat([f.input])]]) {
        if (r.chapter !== CH || N[r.node].end) continue;
        const k = JSON.stringify([r.node, r.inventory.slice().sort(), (keep || []).map((g) => r.flags[g])]);
        if (!relayed.has(k)) { relayed.add(k); roots.push({ e: f.e, s: r, rp }); }
      }
    }
    for (const { e, s, rp } of roots) {
      if (!open().length) return;
      const test = index(open());
      bfs(s, CH, (b, inp, t, p) => { for (const x of test(b, inp, t)) record(e, x, p, s, inp, 'relay', rp); return false; }, keep, limit);
    }
  };
  // d. Directed: a best-first search toward the target's nodes (static distance in the chapter's graph) from every entry
  //    that holds what it needs, or from the state just after a Chapter 7 item it needs was given. On every seed, so a roll
  //    that must go one way (a vertical hold that holds, a tyre that throws you) is met where the seed's die says so. The
  //    key keeps the target's condition flags and every flag a check's modifier reads (the preparations that make a roll).
  const succ = {}, pred = {};
  for (const [id, n] of Object.entries(N)) {
    const out = new Set(), add = (o) => o && o.to && N[o.to] && out.add(o.to);
    n.choices.forEach((c) => [c, c.pass, c.fail].forEach(add));
    ['show', 'use'].forEach((v) => Object.values(n[v] || {}).forEach((e) => [e, e.pass, e.fail].forEach(add)));
    succ[id] = [...out];
    succ[id].forEach((b) => (pred[b] = pred[b] || []).push(id));
  }
  const distTo = (goals) => { const d = {}, q = goals.slice(); goals.forEach((g) => (d[g] = 0)); for (let i = 0; i < q.length; i++) for (const a of pred[q[i]] || []) if (d[a] === undefined) { d[a] = d[q[i]] + 1; q.push(a); } return d; };
  const MODS = new Set(); JSON.stringify(N, (k, v) => { if (k === 'mods' && Array.isArray(v)) v.forEach((m) => scan(m.if || {}, MODS)); return v; });
  const directed = (e, root, rootPath, x, limit) => {
    const d = distTo(x.after || x.before), keep = [...new Set((x.keep || []).concat([...MODS]))];
    const buckets = [], heads = [], seen = new Set();
    const push = (st, p) => { const k = d[st.node] === undefined ? 999 : d[st.node]; (buckets[k] = buckets[k] || []).push({ s: st, p }); heads[k] = heads[k] || 0; };
    push(bare(root), []);
    for (let n = 0; n < limit; n++) {
      const b = buckets.findIndex((q, i) => q && heads[i] < q.length);
      if (b < 0) return false;
      const { s, p } = buckets[b][heads[b]]; buckets[b][heads[b]++] = null;
      if (s.chapter !== CH || N[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        let t; try { t = Rules.step(story, s, inp).state; } catch (z) { continue; }
        if (!found[x.id] && x.hit(s, inp, t)) return record(e, x, p, root, inp, 'directed', rootPath);
        t.transcript = []; t.presentFrom = 0;
        const k = keyOf(t, keep);
        if (!seen.has(k)) { seen.add(k); push(t, p.concat([inp])); }
      }
    }
    return false;
  };
  const directedAll = (pool) => {
    for (const x of open()) {
      const need = x.items || [];
      const roots = pool.filter((e) => need.every((i) => e.entry.inventory.includes(i))).map((e) => ({ e, s: e.entry, rp: [] }));
      // A Chapter 7 item no entry carries: start just after it was given (the found pickup's own playthrough).
      for (const i of need.filter((i) => !pool.some((e) => e.entry.inventory.includes(i)))) for (const y of T.filter((y) => /^ch7-take-/.test(y.id) && found[y.id] && pool.includes(found[y.id].e))) {
        const f = found[y.id], after = Rules.step(story, f.state, f.input).state;
        if (after.inventory.includes(i) && need.every((j) => after.inventory.includes(j))) roots.push({ e: f.e, s: after, rp: f.path.concat([f.input]) });
      }
      for (const r of roots) if (!found[x.id]) directed(r.e, r.s, r.rp, x, 6000);
    }
  };
  // e. Seeded wandering (choices from a fixed-seed generator; the dice stay the playthrough's own).
  const wander = (e, tries) => {
    const test = index(open());
    let r = 0x2545f491;
    const rand = (n) => { r = (Math.imul(r ^ (r >>> 13), 0x5bd1e995) + 0x27d4eb2d) >>> 0; return r % n; };
    for (let k = 0; k < tries; k++) {
      let s = bare(e.entry); const p = [];
      for (let i = 0; i < 160 && s.chapter === CH && !N[s.node].end; i++) {
        const ins = inputsOf(s); if (!ins.length) break;
        const inp = ins[rand(ins.length)];
        let u; try { u = Rules.step(story, s, inp).state; } catch (x) { break; }
        for (const x of test(s, inp, u)) record(e, x, p.slice(), e.entry, inp, 'wander');
        u.transcript = []; u.presentFrom = 0;
        p.push(inp); s = u;
      }
    }
  };
  // f. Second attempts: a real Chapter 7 death on the entry's own playthrough (a found fatal path replayed there), then
  //    CHECKPOINT. Real play: the restore returns to the Chapter 7 entry in a new attempt, whose checks roll anew (docs/96).
  //    Only for what no first attempt on these seeds can reach (a roll that must go one way on every seed we have).
  const secondAttempts = () => {
    const out = [];
    for (const e of entries) for (const y of T.filter((z) => z.fatal && found[z.id])) {
      const f = found[y.id];
      let st; try { st = replay(e.entry, f.path); } catch (z) { continue; }
      let r; try { r = Rules.step(story, st, f.input); } catch (z) { continue; }
      if (r.state.chapter !== CH || !N[r.state.node].end || !deaths.includes(r.state.node)) continue;
      const pts = Rules.trackPoints(story, { checkpoint: { chapter: CH, state: e.entry, cursor: { presented: e.entry.presentFrom } }, retry: null }, st, f.input, r);
      const cp = pts && pts.checkpoint && Rules.restoreFrom(story, r.state, pts, 'checkpoint'), s2 = cp && cp.ok !== false && (cp.state || cp);
      if (!s2 || s2.node !== story.chapters[CH].start || !(s2.attempt >= 1)) continue;
      out.push({ id: 'attempt:' + e.id, seed: e.seed, exitState: e.exitState, entry: s2, via: e.via + ' · SECOND ATTEMPT: died at ' + r.state.node + ', then CHECKPOINT (attempt ' + s2.attempt + ', new dice)' });
      break;
    }
    return out;
  };
  const t0 = Date.now();
  const phase = (name, list, fn) => {
    for (const e of list) { if (!open().length) break; fn(e); }
    say('  ch7 ' + name + ': ' + (T.length - open().length) + '/' + T.length + ' found (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (open().length && open().length < 80 ? '; open: ' + open().map((x) => x.id).join(' ') : ''));
  };
  // DEVELOPMENT ONLY: CH7_DEV_CACHE=<file> keeps the genuine phases' finds between runs (never set for the committed starts).
  const CACHE = process.env.CH7_DEV_CACHE;
  const all = entries.concat(profiles);
  if (CACHE && fs.existsSync(CACHE)) {
    for (const [id, c] of Object.entries(JSON.parse(fs.readFileSync(CACHE, 'utf8')))) {
      const e = all.find((z) => z.id === c.e), x = T.find((z) => z.id === id);
      if (e && x) record(e, x, c.path, e.entry, c.input, 'cache');
    }
    say('  ch7 DEV cache: ' + Object.keys(found).length + ' loaded');
  }
  const keepCache = () => { if (CACHE) fs.writeFileSync(CACHE, JSON.stringify(Object.fromEntries(Object.entries(found).map(([k, f]) => [k, { e: f.e.id, path: f.path, input: f.input }])))); };
  const cached = CACHE && fs.existsSync(CACHE);
  for (const [pool, tag] of [[entries, 'genuine'], [null, 'second attempt'], [profiles, 'full-kit profile']]) {
    if (!open().length) break;
    if (tag === 'second attempt') {
      const a = secondAttempts();
      say('  ch7 second-attempt entries: ' + a.length);
      entries.push(...a);
      phase(tag + ' directed', [null], () => directedAll(a));
      continue;
    }
    if (!(cached && tag === 'genuine')) {
      phase(tag + ' search', pool, (e) => harvest(e));
      phase(tag + ' witness routes', pool, routes);
      // Relays until they find nothing more (each round searches only the roots new since the last): first on the plain key,
      // then keeping every flag an open target's condition reads (a destination chosen before boarding, a roll passed).
      for (let round = 1, idle = 0; round <= 12 && open().length && idle < 2; round++) {
        const before = open().length;
        phase(tag + ' relay ' + round, [null], () => relay(pool, round > 2 ? [...new Set(open().flatMap((x) => x.keep || []))] : [], 2000));
        idle = open().length === before && round >= 3 ? idle + 1 : 0;
      }
      phase(tag + ' directed', [null], () => directedAll(pool));
      phase(tag + ' wander', pool, (e) => wander(e, 200));
      if (tag === 'genuine') keepCache();
    }
  }
  const missing = open().map((t) => t.id);
  if (missing.length) throw new Error('no review playthrough reaches Chapter 7 target(s): ' + missing.join(', '));

  for (const x of T) {
    const f = found[x.id], e = f.e, prof = !!e.profile;
    starts.push({ id: x.id, group: prof ? 'Chapter 7 from the full-kit arrival profile (item no review playthrough carries)' : x.group, label: x.label, profile: prof ? 'full-kit' : undefined,
      note: (prof ? 'FULL-KIT ARRIVAL PROFILE (the walk\'s entry: the 28 earlier items laid over a genuine Chapter 6 departure before its CONTINUE) · ' : '')
        + 'stands on ' + f.state.node + '; ' + inName(f.input) + (x.fatal ? ' is fatal on this playthrough' : ' leads to it') + ' (' + x.note + ') · via ' + e.via,
      next: f.input, seed: e.seed, node: CH + ':' + f.state.node, save: save(f.state, e.entry) });
  }
  say('  ch7: ' + starts.length + ' starts (' + starts.filter((s) => s.profile).length + ' from the full-kit profile), ' + Math.round((Date.now() - t0) / 1000) + ' s');
  return starts;
};

// Standalone: keep every earlier start, rebuild only Chapter 7's.
if (require.main === module) {
  const vm = require('vm');
  const ROOT = path.resolve(__dirname, '../..');
  const Rules = require(path.join(ROOT, 'game/js/rules.js'));
  const { story } = require(path.join(ROOT, 'game/content/story.generated.js'));
  const RS = require('./review-starts.js');
  const R = RS.load();
  if (R.version !== story.version) throw new Error('review-starts.generated.js is for content ' + R.version + ', not ' + story.version + ': run build-review-starts.js (the earlier starts are stale)');
  const prior = R.starts.filter((s) => !/^ch7-|^ch6-end-|^ch8-/.test(s.id));
  const ch7 = module.exports({ story, Rules, prior });
  // Chapter 8's starts continue the Chapter 7 ones: rebuilt with them (docs/117).
  const ch8 = require('./build-review-starts-ch08.js')({ story, Rules, prior: prior.concat(ch7) });
  RS.write({ story: story.id, version: story.version, starts: prior.concat(ch7, ch8) });
  console.log('review starts: ' + prior.length + ' earlier kept, ' + ch7.length + ' Chapter 7, ' + ch8.length + ' Chapter 8');
}
