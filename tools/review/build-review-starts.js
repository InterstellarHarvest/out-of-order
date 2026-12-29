#!/usr/bin/env node
// DEVELOPMENT / REVIEW ONLY (game issue #27). Not part of the game and never loaded by it.
//
// Builds tools/review/review-starts.generated.js: genuine saves at chapter boundaries, for reviewing the
// Chapter 3 -> 4, Chapter 4 -> 5, Chapter 5 -> 6, 6 -> 7, 7 -> 8 and 8 -> 9 hand-offs, Chapters 4-9 and the Form 27B-6 transitions
// without replaying the whole game (Chapter 5: docs/109; Chapter 6: docs/114; Chapter 7: docs/116; Chapter 8: docs/117; Chapter 9: docs/119).
// Every save is a real playthrough made by the real rules from Rules.begin, with real dice (the QA route
// catalogue, game/qa/ch03_routes.js, finds fixed seeds whose rolls take each route): no invented
// inventory, flags or rolls. Each save stands on a chapter's last node, its CONTINUE not yet taken, so
// pressing CONTINUE in the game crosses the boundary exactly as play does.
//
//   node tools/review/build-review-starts.js        (after tools/story-import/import.js)
// Then serve the repository root (python3 -m http.server) and open /tools/review/index.html.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const C = require(path.join(ROOT, 'game/qa/ch03_routes.js'));
const Rules = C.Rules;
const { story } = require(path.join(ROOT, 'game/content/story.generated.js'));

// Record every committed step, per playthrough seed, so a route's chapter boundaries can be found.
const realStep = Rules.step;
let log = {};
Rules.step = function (st, state, input) {
  const r = realStep(st, state, input);
  if (r.events.some((e) => e.t === 'chapter')) (log[state.seed] = log[state.seed] || []).push({ before: state, input, events: r.events });
  return r;
};

const starts = [];
const save = (state) => Rules.serialize(story, state, { presented: state.transcript.length });
function boundaryStates(seed) {
  return (log[seed] || []).filter((x) => x.events.some((e) => e.t === 'chapter')).map((x) => x.before);
}
// One route per Chapter 3 ending, preferring routes whose carried items matter in Chapter 4.
const PICK = [
  ['presenter_release', 'presenter_help_end', 'holds the Temporary Staff Pass'],
  ['presenter_begin', 'backstage_exit', 'holds the Temporary Staff Pass'],
  ['key_stapler', 'backstage_exit', 'Facilities Key shown; Red Stapler used in Chapter 3'],
  ['leap_fail', 'locomotion_fail', ''],
  ['pull', 'paper_problem_end', ''],
  ['honest', 'attendant_honest_end', ''],
  ['dash_fail', 'door_dash_fail', ''],
  ['back', 'door_reverse_end', '']
];
let earlier = null;
for (const [name, end, note] of PICK) {
  const route = C.ROUTES.find((r) => r.name === name);
  if (!route || route.end !== end) throw new Error('no Chapter 3 route ' + name + ' to ' + end);
  log = {};
  const f = C.findSeed(story, route);
  if (!f) throw new Error('no seed takes route ' + name);
  const items = f.end.inventory.map((id) => story.items[id].name).join(', ');
  starts.push({ id: 'ch3-' + end + (name.indexOf('presenter') === 0 ? '-pass' : ''), group: 'Chapter 3 ending -> Chapter 4', label: 'CH3 ENDING ' + end.toUpperCase().replace(/_/g, ' '),
    note: [note, 'carries: ' + (items || 'nothing')].filter(Boolean).join(' · '), seed: f.seed, node: f.end.chapter + ':' + f.end.node, save: save(f.end) });
  if (!earlier) {
    // The same playthrough's earlier boundaries: the last node of the Prologue, Chapter 1 and Chapter 2.
    earlier = boundaryStates(String(f.seed)).filter((s) => s.chapter !== 'chapter-03').map((s) => ({
      id: s.chapter + '-end', group: 'Earlier chapter boundaries', label: s.chapter.toUpperCase() + ' LAST NODE (' + s.node + ')',
      note: 'same playthrough as CH3 ENDING ' + end.toUpperCase().replace(/_/g, ' '), seed: f.seed, node: s.chapter + ':' + s.node, save: save(s) }));
  }
}
// Chapter 4 moments: a real path (choices and SHOW / USE, found by breadth-first search with the real rules)
// from a real Chapter 3 ending through its CONTINUE, stopping on the target node. For a fatal ending the save
// stands on the decision before it, from a playthrough seed whose real roll makes that decision fatal.
Rules.step = realStep;
// Breadth-first search over real steps; returns the list of inputs to the first state where `stop(state)` holds.
function search(start, stop) {
  // The transcript never decides a rule: the search walks states without it (the path is replayed on the real state).
  const seen = new Set(), q = [{ s: Object.assign({}, start, { transcript: [], presentFrom: 0 }), path: [] }];
  const keyOf = (s) => s.node + "|" + s.inventory.slice().sort().join(",");
  while (q.length) {
    const { s, path: p } = q.shift();
    const hit = stop(s);
    if (hit) return { path: p, hit };
    const v = Rules.view(story, s);
    if (v.end || s.chapter !== 'chapter-04') continue;
    const inputs = v.cards.map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
    for (const input of inputs) {
      let t;
      try { t = Rules.step(story, s, input).state; } catch (e) { continue; }
      t.transcript = []; t.presentFrom = 0;
      const k = keyOf(t);
      if (!seen.has(k)) { seen.add(k); q.push({ s: t, path: p.concat([input]) }); }
    }
  }
  return null;
}
// The decision at a state whose check can lead to `target` (a choice or SHOW / USE entry with pass/fail there).
function deadlyInput(s, target) {
  const n = story.chapters[s.chapter].nodes[s.node], v = Rules.view(story, s);
  for (const c of v.cards) { const e = n.choices.find((x) => x.id === c.id); if (e && e.check && [e.pass, e.fail].some((o) => o && o.to === target)) return { choice: c.id }; }
  for (const it of v.items) for (const vb of ['show', 'use']) { const e = it[vb] && n[vb] && n[vb][it.id]; if (e && e.check && [e.pass, e.fail].some((o) => o && o.to === target)) return { item: it.id, verb: vb }; }
  return null;
}
const CH4 = [
  ['ch4-bridal-door', 'hotel_bridal_door_focus', false, 'bridal privacy panel Focus A with the INSPECT action'],
  ['ch4-bixby', 'hotel_commodore_bixby', false, 'NEW-18 threshold: wheel mounted, then the water beat'],
  ['ch4-lot61', 'hotel_lot61_pod_auction', false, 'Lot 61 demonstration (pod states)'],
  ['ch4-restroom-burst', 'hotel_restroom_plumber', false, 'restroom burst beat (B2-18 states)'],
  ['ch4-fatal-stall', 'fatal_stall_final_occupancy', true, 'FINAL OCCUPANCY'],
  ['ch4-fatal-boiler', 'fatal_boiler_pressed_and_steamed', true, 'PRESSED AND STEAMED'],
  ['ch4-fatal-lot61', 'fatal_lot61_folded', true, 'FOLDED FOR CONVENIENCE'],
  ['ch4-fatal-gown', 'fatal_bridal_made_to_measure', true, 'MADE TO MEASURE'],
  // Game issue #32: the approved 30-frame main-scene redesign, at the moments its node and beat states change.
  // 'check': a moment one real roll leads to; the save stands on that decision, from a seed whose roll goes there.
  ['ch4-auctioneer-arrival', 'hotel_auctioneer_arrival', false, 'redesigned lobby, then the approved continuity door-removal beat'],
  ['ch4-stall-crane', 'hotel_stall_lot_claimed', false, 'restroom contained, then the crane from "Something shifts overhead."'],
  ['ch4-valve-flood', 'hotel_valve_flood', 'check', 'restroom flooded (Eddie on the towel basket)'],
  ['ch4-wheel-return', 'hotel_wheel_return', false, 'restroom active jet until "One turn. A second.", then contained'],
  ['ch4-key-cabinet', 'hotel_key_master_cabinet', false, 'restroom active jet until the red lever, then contained'],
  ['ch4-staff-boxes', 'hotel_staff_lavatory_move_boxes', false, 'staff lavatory boxes until "She begins removing boxes.", then SOLD'],
  ['ch4-staff-permit', 'hotel_staff_lavatory_temporary_use_permit', false, 'staff lavatory SOLD until the clipboard beat, then the permit'],
  ['ch4-corridor-walk', 'hotel_stall_public_corridor_walk', false, 'redesigned public corridor'],
  ['ch4-loading-dock', 'hotel_service_arrival', false, 'loading dock with the cake'],
  ['ch4-ballroom', 'hotel_wedding_arrival', false, 'ballroom with the organizer and florist'],
  ['ch4-upper-salvage', 'hotel_upper_salvage_arrival', false, 'upper salvage with the clerk'],
  ['ch4-porter-chair', 'hotel_collection_stairs', false, 'service passage with the porters and the chair'],
  ['ch4-boiler-relieved', 'hotel_boiler_pressure_relieved', 'check', 'redesigned boiler room, then the approved continuity relieved beat'],
  // Game issue #32, owner continuity approval 2026-12-02 (storyboard PR #85): the continuity frames and the quiet aliases.
  ['ch4-lot61-escaped', 'hotel_lot61_pod_escaped', 'check', 'Lot 61 booth open, then packed from "Behind you, the booth folds inward"'],
  ['ch4-boiler-hold', 'hotel_boiler_dispute_hold', false, 'redesigned boiler room, then the inspection hold from its tag beat'],
  ['ch4-boiler-access', 'hotel_boiler_staff_access', false, 'redesigned boiler room, then staff access from "He opens the maintenance gate."'],
  ['ch4-bridal-corridor', 'hotel_bridal_corridor_exit', false, 'bridal corridor: the quiet service passage alias'],
  ['ch4-freight-lift', 'hotel_freight_wc_misunderstanding', false, 'freight lift: the quiet upper salvage alias']
];
const ch4Starts = [];
// Source playthroughs: the Chapter 3 routes above; each route's first few seeds, entered into Chapter 4.
const seedCache = {};
function seedsOf(name) {
  if (seedCache[name]) return seedCache[name];
  const route = C.ROUTES.find((r) => r.name === name), entry = C.ENTRIES[route.entry], out = [];
  for (let seed = 1; seed <= 6000 && out.length < 16; seed++) {
    const c2 = C.chapter2End(story, entry, seed);
    if (!c2) continue;
    let end;
    try { end = C.R.stepAll(story, C.enterChapter3(story, c2.end), route.steps); } catch (e) { continue; }
    if (end.node !== route.end) continue;
    out.push({ seed, end: route.end, entry: Rules.step(story, end, { choice: Rules.view(story, end).cards[0].id }).state });
  }
  return (seedCache[name] = out);
}
for (const [id, target, fatal, note] of CH4) {
  let found = null;
  for (const [name] of PICK) {
    const seeds = seedsOf(name);
    if (!seeds.length) continue;
    const r = search(seeds[0].entry, fatal ? (s) => deadlyInput(s, target) : (s) => s.node === target);
    // (fatal is true or 'check': both stand on the deciding roll)
    if (!r) continue;
    for (const cand of fatal ? seeds : [seeds[0]]) {
      let s = cand.entry;
      try { r.path.forEach((inp) => { s = Rules.step(story, s, inp).state; }); } catch (e) { continue; }
      // A moment's save stands on the decision before it, so the arrival (and its timed art) is seen live.
      if (!fatal) {
        let prev = cand.entry;
        r.path.slice(0, -1).forEach((inp) => { prev = Rules.step(story, prev, inp).state; });
        if (s.node === target) found = { seed: cand.seed, from: cand.end, state: prev, input: r.path[r.path.length - 1] };
        break;
      }
      const inp = deadlyInput(s, target);
      if (inp && Rules.step(story, s, inp).state.node === target) { found = { seed: cand.seed, from: cand.end, state: s, input: inp }; break; }
    }
    if (found) { found.entry = seeds.find((x) => x.seed === found.seed).entry; break; }
  }
  if (!found) throw new Error('no review playthrough reaches ' + target);
  ch4Starts.push({ id, group: 'Chapter 4 moments (real playthroughs)', label: 'CH4 ' + (fatal === true ? 'FATAL ' + note : target.toUpperCase().replace(/_/g, ' ')),
    note: 'stands on ' + found.state.node + '; ' + (found.input.choice || found.input.verb + ' ' + found.input.item).toUpperCase() + (fatal === true ? ' is fatal on this playthrough' : (fatal ? ' rolls into ' : ' leads to ') + target + ' (' + note + ')') + ' · via CH3 ' + found.from.toUpperCase().replace(/_/g, ' '),
    next: found.input,
    // The restore point real play records on entering Chapter 4 (docs/96), so CHECKPOINT works from this save as in play.
    seed: found.seed, node: found.state.chapter + ':' + found.state.node,
    save: Rules.serialize(story, found.state, { presented: found.state.transcript.length, points: { checkpoint: { chapter: 'chapter-04', state: found.entry, cursor: { presented: found.entry.presentFrom } }, retry: null } }) });
}
starts.push(...ch4Starts);

// Chapter 5 (docs/109): the three Chapter 4 park exits, standing before their CONTINUE (the Form 27B-6 printer and
// Chapter 5's route-specific opening play when it is pressed), then Chapter 5 moments, every fatal ending and every
// surviving ending. Same method as Chapter 4: real paths found with the real rules from real Chapter 3 endings, real
// dice; a fatal (or rolled) moment stands on the deciding input, from a playthrough seed whose real roll goes there.
// The rules state that decides what can happen next: `taken` matters only for `once` choices and entries.
const ONCE = new Set();
Object.entries(story.chapters).forEach(([ch, c]) => Object.entries(c.nodes).forEach(([id, n]) => {
  (n.choices || []).forEach((x) => { if (x.once) ONCE.add(ch + ':' + id + ':' + x.id); });
  ['show', 'use'].forEach((vb) => Object.entries(n[vb] || {}).forEach(([it, e]) => { if (e.once) ONCE.add(ch + ':' + id + ':' + it + ':' + vb); }));
}));
// Search key: per node, only what something ahead can read (flags, held items, item marks, check outcomes), as the
// validator's liveKeys walk; plus the flags the targets below test. The path found is replayed with the real rules.
const KEEP = ['ch5_exit_approach', 'ch5_bin_returned'];
const liveAhead = (() => {
  const ch = story.chapters['chapter-05'].nodes, reads = {}, succ = {};
  const scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'flag' || k === 'notFlag') && typeof x === 'string') acc.f.add(x); else if (k === 'flagIs' && Array.isArray(x)) acc.f.add(x[0]);
      else if ((k === 'has' || k === 'lacks') && typeof x === 'string') acc.i.add(x); else if ((k === 'item' || k === 'itemNot') && Array.isArray(x)) acc.i.add(x[0]);
      else if (['passed', 'failed', 'untried'].includes(k) && typeof x === 'string') acc.c.add(x); else if (k === 'check' && x && x.id) acc.c.add(x.id);
      else if ((k === 'show' || k === 'use') && x && typeof x === 'object' && !Array.isArray(x)) Object.keys(x).forEach((i) => acc.i.add(i));
      scan(x, acc);
    } };
  for (const [id, n] of Object.entries(ch)) {
    reads[id] = { f: new Set(), i: new Set(), c: new Set() }; scan(n, reads[id]);
    succ[id] = new Set(); JSON.stringify(n).replace(/"to":"([a-z0-9_]+)"/g, (_, t) => { if (ch[t]) succ[id].add(t); });
  }
  const live = {};
  for (const id of Object.keys(ch)) {
    const seen = new Set([id]), q = [id], acc = { f: new Set(KEEP), i: new Set(), c: new Set() };
    while (q.length) { const x = q.pop(); ['f', 'i', 'c'].forEach((k) => reads[x][k].forEach((v) => acc[k].add(v))); succ[x].forEach((t) => { if (!seen.has(t)) { seen.add(t); q.push(t); } }); }
    live[id] = acc;
  }
  return live;
})();
const fullKey = (s) => {
  const L = s.chapter === 'chapter-05' && liveAhead[s.node];
  if (!L) return JSON.stringify([s.chapter, s.node, s.returnTo, s.flags, s.inventory.slice().sort(), s.items, Object.keys(s.checks).sort().map((k) => [k, s.checks[k].ok]),
    s.taken.map((t) => t.at + ':' + (t.c || t.item + ':' + t.verb)).filter((k) => ONCE.has(k)).sort()]);
  return JSON.stringify([s.node, s.returnTo, [...L.f].sort().map((f) => s.flags[f]), s.inventory.filter((i) => L.i.has(i)).sort(), [...L.i].sort().map((i) => s.items[i] || null),
    Object.keys(s.checks).filter((k) => L.c.has(k)).sort().map((k) => [k, s.checks[k].ok]), s.taken.map((t) => t.at + ':' + (t.c || t.item + ':' + t.verb)).filter((k) => ONCE.has(k)).sort()]);
};
// Breadth-first search inside one chapter, keyed on the whole rules state (flags matter in Chapter 5).
function searchIn(chapter, start, stop, limit) {
  const seen = new Set(), q = [{ s: Object.assign({}, start, { transcript: [], presentFrom: 0 }), path: [] }];
  let qi = 0;
  while (qi < q.length && seen.size < (limit || 400000)) {
    const { s, path: p } = q[qi]; q[qi++] = null;
    const hit = stop(s);
    if (hit) return { path: p, hit };
    const v = Rules.view(story, s);
    if (v.end || s.chapter !== chapter) continue;
    const inputs = v.cards.map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
    for (const input of inputs) {
      let t;
      try { t = Rules.step(story, s, input).state; } catch (e) { continue; }
      t.transcript = []; t.presentFrom = 0;
      const k = fullKey(t);
      if (!seen.has(k)) { seen.add(k); q.push({ s: t, path: p.concat([input]) }); }
    }
  }
  return null;
}
const replay = (s, path) => { path.forEach((inp) => { s = Rules.step(story, s, inp).state; }); return s; };
// Candidate playthroughs: Chapter 3 route seeds (more than Chapter 4 needed: Chapter 5 adds rolls along the way).
const manyCache = {};
function seedsOfMany(name, want) {
  if (manyCache[name]) return manyCache[name];
  const route = C.ROUTES.find((r) => r.name === name), entry = C.ENTRIES[route.entry], out = [];
  for (let seed = 1; seed <= 40000 && out.length < want; seed++) {
    const c2 = C.chapter2End(story, entry, seed);
    if (!c2) continue;
    let end;
    try { end = C.R.stepAll(story, C.enterChapter3(story, c2.end), route.steps); } catch (e) { continue; }
    if (end.node !== route.end) continue;
    out.push({ seed, end: route.end, entry: Rules.step(story, end, { choice: Rules.view(story, end).cards[0].id }).state });
  }
  return (manyCache[name] = out);
}
const CH4_EXITS = [
  ['ch4-exit-service', 'hotel_service_park_exit', 'service_loading_dock', 'key_stapler'],
  ['ch4-exit-bridal-corridor', 'hotel_bridal_corridor_park_exit', 'bridal_corridor_departure', 'presenter_release'],
  ['ch4-exit-bridal-lavatory', 'hotel_bridal_lavatory_park_exit', 'bridal_lavatory_departure', 'presenter_begin']
];
const ch5Pool = []; // { seed, from, exitId, ch4entry, ch4path, exitState, ch5entry }
const ch5Starts = [];
for (const [id, exitNode, route, routeName] of CH4_EXITS) {
  const order = [routeName].concat(PICK.map((x) => x[0]).filter((x) => x !== routeName));
  let made = false;
  for (const name of order) {
    const seeds = seedsOfMany(name, 48);
    if (!seeds.length) continue;
    const r = search(seeds[0].entry, (s) => s.node === exitNode);
    if (!r) continue;
    for (const cand of seeds) {
      let ex;
      try { ex = replay(cand.entry, r.path); } catch (e) { continue; }
      if (ex.node !== exitNode || ex.flags.ch4_exit_route !== route) continue;
      const ch5entry = Rules.step(story, ex, { choice: Rules.view(story, ex).cards[0].id }).state;
      if (ch5entry.chapter !== 'chapter-05') throw new Error(exitNode + ' does not enter Chapter 5');
      ch5Pool.push({ seed: cand.seed, from: cand.end, exitId: id, exitNode, ch4entry: cand.entry, ch4path: r.path, exitState: ex, ch5entry });
      if (!made) {
        made = true;
        const items = ex.inventory.map((i) => story.items[i].name).join(', ');
        ch5Starts.push({ id, group: 'Chapter 4 ending -> Chapter 5 (Form 27B-6, route-specific opening)', label: 'CH4 ENDING ' + exitNode.toUpperCase().replace(/_/g, ' '),
          note: 'ch4_exit_route ' + route + ' · press CONTINUE: the printer, then Chapter 5 opens with this route\'s arrival paragraph · via CH3 ' + cand.end.toUpperCase().replace(/_/g, ' ') + ' · carries: ' + (items || 'nothing'),
          seed: cand.seed, node: 'chapter-04:' + exitNode,
          save: Rules.serialize(story, ex, { presented: ex.transcript.length, points: { checkpoint: { chapter: 'chapter-04', state: cand.entry, cursor: { presented: cand.entry.presentFrom } }, retry: null } }) });
      }
    }
    if (made) break;
  }
  if (!made) throw new Error('no review playthrough reaches ' + exitNode);
}
// Chapter 5 targets: [id, label, stop(state) or node id, mode, note]. mode: false = the moment (stand on the input
// before it), 'fatal' = a fatal ending (stand on the deciding input; a check's fatal roll comes from the seed).
const at = (node, extra) => Object.assign((s) => s.chapter === 'chapter-05' && s.node === node && (!extra || extra(s)), { node });
const CH5 = [
  ['ch5-squirrels', at('ch5_open_squirrels'), false, 'the wired shrubs and the squirrels'],
  ['ch5-paper-hat', at('ch5_pav_hat_success'), false, 'paper-hat crossing: the printed line of the folded paper'],
  ['ch5-rep-badge', at('ch5_pav_rep_badge'), false, 'SHOW the Temporary Examiner Badge to the representative (no echo; the node narrates it)'],
  ['ch5-demo-mode', at('ch5_pav_demo_mode'), false, 'demonstration mode: every concealed device presents itself'],
  ['ch5-restroom-lens', at('ch5_rest_lens'), false, 'restroom sensor plate (LENS OBSTRUCTED -> CLEANING SUSPENDED: glyph fallback)'],
  ['ch5-keeper-cloth', at('ch5_keep_conversation'), false, 'park keeper portrait and background; the maintenance cloth is offered'],
  ['ch5-dog-yard', at('ch5_yard_lead'), false, 'mechanical dog: the SHOUT "SIT!". spoken card, drawn as authored'],
  ['ch5-protector', at('ch5_robot_pickup'), false, 'the Public Protector'],
  ['ch5-park-map', at('ch5_park_map'), false, 'the park map'],
  ['ch5-lake-boat', at('ch5_lake_boat_countermeasures'), false, 'the security boat\'s countermeasures'],
  ['ch5-boathook', at('ch5_boathouse_cabinet_boathook'), false, 'boathouse cabinet: the boathook is acquired'],
  ['ch5-boathouse-collapse', at('ch5_boathouse_toilet_collapse'), false, 'B31: intact cubicle through the impact; CONTINUE shows the collapse aftermath'],
  ['ch5-bin-teaspoon', at('ch5_bin_spoon'), false, 'incinerator bin: the teaspoon is acquired'],
  ['ch5-bin-return', at('ch5_bin_inspect', (s) => s.flags.ch5_bin_returned === true), false, 'bin on return: "You turn back to the bin." plus the tray line (conditional runs)'],
  ['ch5-property-station', at('ch5_station_broken'), false, 'property-return station: broken property bits'],
  ['ch5-fence-switch', at('fence_building_service_room'), false, 'fence-side service room (RUN / STOP: glyph fallback)'],
  ['ch5-foam-hut', at('control_hut'), false, 'foam lawn control hut'],
  ['ch5-cartridge', at('take_cartridge'), false, 'service depot: the foam-release cartridge is acquired'],
  ['ch5-dispatch-yard', at('dispatch_yard'), false, 'dispatch yard (the badge you read names the office)'],
  ['ch5-walkway-boathook', at('ch5_grounds_boathook_stop'), false, 'anti-loitering walkway: the boathook stops the belt'],
  ['ch5-cordon', at('ch5_grounds_cordon_marker'), false, 'marker-cart cordon'],
  ['ch5-quiet-garden', at('ch5_grounds_quiet_garden'), false, 'quiet garden'],
  ['ch5-evacuation-apron', at('ch5_grounds_evacuation_apron'), false, 'evacuation apron'],
  ['ch5-inventory-seven', (s) => s.chapter === 'chapter-05' && s.inventory.length >= 7, false, 'seven or more items carried: the six visible slots scroll'],
  ['ch5-fatal-dont-whiz', at('ch5_open_fatal_well_grounded'), 'fatal', 'DON\'T WHIZ ON THE ELECTRIC FENCE!'],
  ['ch5-fatal-squeaky-clean', at('ch5_rest_fatal_squeaky_clean'), 'fatal', 'SQUEAKY CLEAN'],
  ['ch5-fatal-read-only', at('ch5_robot_read_only'), 'fatal', 'READ ONLY'],
  ['ch5-fatal-clear-the-deck', at('ch5_lake_fatal_clear_the_deck'), 'fatal', 'CLEAR THE DECK'],
  ['ch5-fatal-bycatch', at('ch5_lake_fatal_bycatch'), 'fatal', 'BYCATCH'],
  ['ch5-fatal-under-cover', at('ch5_boathouse_fatal_under_cover'), 'fatal', 'UNDER COVER'],
  ['ch5-fatal-nothing-to-hide', at('ch5_bin_fatal_nothing_to_hide'), 'fatal', 'NOTHING TO HIDE'],
  ['ch5-fatal-closed', at('ch5_gate_fatal_closed_to_the_public'), 'fatal', 'CLOSED TO THE PUBLIC'],
  ['ch5-fatal-perimeter', at('fatal_perimeter_complete'), 'fatal', 'PERIMETER COMPLETE'],
  ['ch5-fatal-dispersed', at('fatal_please_remain_dispersed'), 'fatal', 'PLEASE REMAIN DISPERSED'],
  ['ch5-fatal-padded', at('ch5_grounds_fatal_padded'), 'fatal', 'PADDED FOR YOUR PROTECTION'],
  ['ch5-fatal-off-target', at('ch5_grounds_fatal_off_target'), 'fatal', 'OFF TARGET'],
  ['ch5-exit-service-gate', at('service_gate_exit'), false, 'surviving ending: service pedestrian gate'],
  ['ch5-exit-dispatch-gate', at('dispatch_gate_exit'), false, 'surviving ending: dispatch gate'],
  ['ch5-exit-towpath', at('ch5_grounds_towpath_exit'), false, 'surviving ending: canal towpath'],
  ['ch5-exit-road-launched', at('ch5_grounds_service_road', (s) => s.flags.ch5_exit_approach === 'launched'), false, 'surviving ending: service road (launched)'],
  ['ch5-exit-road-walked', at('ch5_grounds_service_road', (s) => s.flags.ch5_exit_approach === 'walked'), false, 'surviving ending: service road (walked)']
];
// The input at a state whose outcome can be `stop` (a checked choice or entry with pass / fail there, or a plain one).
function decidingInputs(s) {
  const v = Rules.view(story, s);
  return v.cards.map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
}
const ch5Found = {}; // Chapter 5 target id -> { cand, state, input, path } (Chapter 6 starts from the surviving endings)
const pools = {};
for (const p of ch5Pool) (pools[p.exitId] = pools[p.exitId] || []).push(p);
for (const [id, stop, mode, note] of CH5) {
  let found = null;
  for (const exitId of Object.keys(pools)) {
    const pool = pools[exitId];
    for (const base of pool.slice(0, 8)) {
      // A path to a state one input before the target, on this playthrough's dice.
      const r = searchIn('chapter-05', base.ch5entry, (s) => {
        for (const inp of decidingInputs(s)) {
          let t; try { t = Rules.step(story, s, inp).state; } catch (e) { continue; }
          if (stop(t)) return inp;
          // A check whose other outcome reaches the target: try it on other seeds below.
          const n = story.chapters[s.chapter].nodes[s.node], e = inp.choice ? n.choices.find((c) => c.id === inp.choice) : n[inp.verb] && n[inp.verb][inp.item];
          if (e && e.check && stop.node && [e.pass, e.fail].some((o) => o && o.to === stop.node)) return { inp, other: true };
        }
        return null;
      }, 150000);
      if (!r) continue;
      const hitInput = r.hit.other ? r.hit.inp : r.hit;
      for (const cand of r.hit.other ? pool : [base]) {
        let s;
        try { s = replay(cand.ch5entry, r.path); } catch (e) { continue; }
        let t; try { t = Rules.step(story, s, hitInput).state; } catch (e) { continue; }
        if (stop(t)) { found = { cand, state: s, input: hitInput, path: r.path }; break; }
      }
      if (found) break;
    }
    if (found) break;
  }
  if (!found) throw new Error('no review playthrough reaches Chapter 5 moment ' + id);
  ch5Found[id] = found;
  process.stderr.write('  ch5 ' + id + ' <- ' + found.state.node + '\n');
  const fatal = mode === 'fatal';
  const label = fatal ? 'CH5 FATAL ' + note : 'CH5 ' + id.replace(/^ch5-/, '').toUpperCase().replace(/-/g, ' ');
  ch5Starts.push({ id, group: fatal ? 'Chapter 5 fatal endings (real playthroughs)' : /^ch5-exit/.test(id) ? 'Chapter 5 surviving endings (real playthroughs)' : 'Chapter 5 moments (real playthroughs)', label,
    note: 'stands on ' + found.state.node + '; ' + (found.input.choice || found.input.verb + ' ' + found.input.item).toUpperCase() + (fatal ? ' is fatal on this playthrough' : ' leads to it') + ' (' + note + ') · via CH4 ' + found.cand.exitNode.toUpperCase().replace(/_/g, ' '),
    next: found.input, seed: found.cand.seed, node: 'chapter-05:' + found.state.node,
    // The restore point real play records on entering Chapter 5 (docs/96).
    save: Rules.serialize(story, found.state, { presented: found.state.transcript.length, points: { checkpoint: { chapter: 'chapter-05', state: found.cand.ch5entry, cursor: { presented: found.cand.ch5entry.presentFrom } }, retry: null } }) });
}
starts.push(...ch5Starts);
// Chapter 6 (docs/114): tools/review/build-review-starts-ch06.js.
starts.push(...require('./build-review-starts-ch06.js')({ story, Rules, ch5Found, pools, replay, searchIn, fullKey }));
// Chapter 7 (docs/116): tools/review/build-review-starts-ch07.js, from the Chapter 6 starts (also runnable on its own).
starts.push(...require('./build-review-starts-ch07.js')({ story, Rules, prior: earlier.concat(starts) }));
// Chapter 8 (docs/117): tools/review/build-review-starts-ch08.js, from the Chapter 7 starts (also runnable on its own).
starts.push(...require('./build-review-starts-ch08.js')({ story, Rules, prior: earlier.concat(starts) }));
// Chapter 9 (docs/119): tools/review/build-review-starts-ch09.js, from the Chapter 8 starts (also runnable on its own).
starts.push(...require('./build-review-starts-ch09.js')({ story, Rules, prior: earlier.concat(starts) }));
// review-starts.generated.js and its numbered parts (tools/review/review-starts.js: GitHub's file size limits).
require('./review-starts.js').write({ story: story.id, version: story.version, starts: earlier.concat(starts) });
console.log('review starts: ' + earlier.concat(starts).map((s) => s.id).join(', '));
