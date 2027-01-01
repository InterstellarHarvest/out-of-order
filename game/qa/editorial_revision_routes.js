#!/usr/bin/env node
// Real playthroughs to every node and every conditional line and card the final editorial revision changed (docs/122).
// run_editorial_revision_qa.js shows each one in the browsers.
//
//   node game/qa/editorial_revision_routes.js [seconds] [worker]   finds a playthrough for each scenario that has none yet and
//                                                                 adds it to editorial_revision_routes.json
//   node game/qa/editorial_revision_routes.js --verify            replays every committed playthrough
//
// A playthrough is a genuine start (a new game with a fixed seed, or a review start: tools/review) and the inputs from it, every one
// taken by the real rules with real rolls. The last input arrives at the scenario.
'use strict';
const fs = require('fs'), path = require('path');
const Rules = require('../js/rules.js'), { story } = require('../content/story.generated.js'), R = require('./ch02_routes.js');
const RECORD = require('./editorial_revision.json'), FILE = path.join(__dirname, 'editorial_revision_routes.json');
const T = (id, node, re, not) => ({ id, node, re, not }), C = (id, node, card, not) => ({ id, node, card, not });
// The same, for a line that must come from one particular node (the open kit, as opposed to the inventory action at the exit).
const F = (id, from, node, re) => ({ id, from, node, re });
const KITS = { public: 'public_exit_staging', maintenance: 'maintenance_exit_staging', customs: 'customs_exit' };
const CONDITIONAL = [
  T('FR12', 'orientation_storage', /finds nothing it is authorized to put away/), T('FR13', 'comfort_offer', /./),
  T('ED007', 'end_public', /./),
  ...Object.values(KITS).flatMap((n) => [T('FR17', n, /You feel exactly as you did before, only punctured\./), T('FR17', n, /unsettling biological sensations fade/), T('FR17', n, /expired medicine has no effect/)]),
  // The FR17 extension of 2026-12-31: the same three lines when the dose is used straight from the open kit, label unread and read.
  ...Object.entries(KITS).flatMap(([k, n]) => [k + '_kit_focus', k + '_kit_read_focus'].flatMap((from) => [F('FR17', from, n, /You feel exactly as you did before, only punctured\./), F('FR17', from, n, /unsettling biological sensations fade/), F('FR17', from, n, /expired medicine has no effect/)])),
  T('ED041', 'hotel_staff_lavatory_move_boxes', /It's still sold\./), T('ED041', 'hotel_staff_lavatory_move_boxes', /She begins removing boxes/), T('ED041', 'hotel_staff_lavatory_storage', /./),
  T('ED040', 'hotel_boiler_pressure_intro', /./),
  T('FR23', 'hotel_seashell_room', /Still three shells/), C('FR23', 'hotel_seashell_instructions', 'instructions_first_try', 'instructions_retry'), C('FR23', 'hotel_seashell_instructions', 'instructions_retry', 'instructions_first_try'), C('FR23', 'hotel_seashell_complaint', 'complaint_first_try', 'complaint_second_try'), C('FR23', 'hotel_seashell_complaint', 'complaint_second_try', 'complaint_first_try'),
  C('FR26', 'ch5_gate_post', 'examine_bin_first', 'use_teaspoon_cover'), C('FR26', 'ch5_gate_approach', 'examine_bin_first', 'use_teaspoon_cover'), C('FR26', 'ch5_gate_post', 'use_teaspoon_cover', 'examine_bin_first'), T('FR26', 'ch5_bin_inspect', /./),
  T('FR28', 'ch6_pressure_cabinet', /The handle is in place\. DISHWASHER PRIORITY/, /SHARED WATER SUPPLY/), T('FR28', 'ch6_wc_repaired', /./),
  C('FR29', 'ch7_car_door', 'bench', 'toilet'), C('FR29', 'ch7_car_door', 'toilet', 'bench'), C('FR29', 'ch7_car_interior', 'panel_cushion', 'cushion'), C('FR29', 'ch7_car_interior', 'cushion', 'panel_cushion'), C('FR29', 'ch7_car_chauffeur', 'panel'), C('FR29', 'ch7_car_chauffeur_inner', 'panel'),
  T('FR29', 'ch7_car_chauffeur', /Simply lift the cushion above it/), T('FR29', 'ch7_car_door', /One bench has a small control panel at the end/), T('FR29', 'ch7_car_board_opposite', /excellent view of the cushion/, /Your toilet is situated/), T('FR29', 'ch7_car_board_opposite', /Your toilet is situated beneath the cushion above the control panel/),
  T('FR29', 'ch7_car_board_toilet', /Your toilet is situated beneath the cushion above the control panel/), T('FR29', 'ch7_car_board_toilet', /./, /Your toilet is situated beneath the cushion above/), T('FR29', 'ch7_car_privacy', /bench with the control panel/), T('FR29', 'ch7_car_privacy', /./, /bench with the control panel/),
  ...['AUTOMATIC', 'MANUAL', 'PURGE'].map((x) => T('FR30', 'ch7_car_toilet', new RegExp('The selector now reads ' + x), /unlit lamps/)), T('FR30', 'ch7_car_toilet', /You leave the selector as it is/, /unlit lamps/), T('FR30', 'ch7_car_toilet', /The cushion is still raised/, /unlit lamps/), T('FR30', 'ch7_car_toilet', /unlit lamps/), T('FR30', 'ch7_car_door', /The passenger door is still open/, /revolving platform/),
  T('FR31', 'ch7_car_feedback', /The salesman waits for your verdict/), T('FR31', 'ch7_taxi_home', /Shall I take you to the Municipal Transportation Exchange/, /revolves/), T('FR31', 'ch7_taxi_destination_confirm', /Splendid!/), T('FR31', 'ch7_taxi_destination_confirm', /Municipal Transportation Exchange/, /Splendid/), T('FR31', 'ch7_taxi_destination_confirm', /Pedestrian exit/, /Splendid/), T('FR31', 'ch7_taxi_ready', /The driver waits/, /No luggage/),
  C('FR32', 'ch7_car_feedback', 'taxi_stand'), C('FR32', 'ch7_car_feedback', 'taxi', 'taxi_stand'), T('FR35', 'ch7_pneumatic_loading', /The lid is still open/, /lowers the padded/), T('FR35', 'ch7_mono_assembly', /./, /concrete/), T('FR35', 'ch7_mono_assembly', /concrete/),
  C('ED028', 'ch7_pneumatic_returned', 'automatic_unpromised', 'automatic'), C('ED028', 'ch7_pneumatic_returned', 'automatic', 'automatic_unpromised'),
];
// Every text variant of every changed node that is not named above: one scenario each (a variant is told by its own first line).
const nz = (t) => t.replace(/\s+/g, ' ').trim();
const flat = (t) => [].concat(t).flatMap((r) => (typeof r === 'string' ? [r] : r.text !== undefined ? flat(r.text) : [r.desc || r.say || r.act || ''])).filter(Boolean);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SCENARIOS = CONDITIONAL.slice();
for (const [key, ids] of Object.entries(RECORD.nodes)) {
  const [ch, node] = key.split(':'), n = story.chapters[ch].nodes[node], id = (ids.ids || ids).join('+');
  const variants = Array.isArray(n.text) && n.text.some((r) => r.if && r.text !== undefined) ? n.text.filter((r) => r.text !== undefined).map((r) => flat(r.text)) : [flat(n.text)];
  const lead = (v) => v[0].trim().split('\n')[0].slice(0, 60);
  variants.forEach((v) => SCENARIOS.push(T(id, node, new RegExp(esc(nz(lead(v)))))));
}
const keyOf = (g) => g.node + ' | ' + (g.card ? 'card ' + g.card + (g.not ? ' without ' + g.not : '') : String(g.re) + (g.not ? ' without ' + g.not : '')) + (g.from ? ' from ' + g.from : '');
const SEEN = new Set(), LIST = SCENARIOS.filter((g) => !SEEN.has(keyOf(g)) && SEEN.add(keyOf(g)));
const CHAPTER = {}; Object.entries(story.chapters).forEach(([c, x]) => Object.keys(x.nodes).forEach((n) => { CHAPTER[n] = CHAPTER[n] ? [].concat(CHAPTER[n], c) : c; }));
// What one step put on screen at the node it arrived at (its results and its text), and the cards it offers.
function shownBy(before, after) { return nz(after.transcript.slice(before.transcript.length).map((p) => p.runs.map((r) => r.text).join(' ')).join(' ')); }
function matches(g, before, after, cards) {
  if (after.node !== g.node || (g.from && before.node !== g.from)) return false;
  if (g.card) return cards.includes(g.card) && !(g.not && cards.includes(g.not));
  if (after.transcript.length < before.transcript.length) return false;
  const t = shownBy(before, after); return g.re.test(t) && !(g.not && g.not.test(t));
}
const starts = () => require('../../tools/review/review-starts.js').load().starts;
const open = (from, S) => (from.seed !== undefined ? Rules.begin(story, { seed: String(from.seed) }).state : Rules.migrate(story, S.find((s) => s.id === from.start).save).state);
// The state before a scenario's last input, that input, and the state after it.
function replay(w, S) { let s = open(w.from, S), before = null; for (const i of w.inputs) { before = s; s = Rules.step(story, s, i).state; } return { before, last: w.inputs[w.inputs.length - 1], after: s }; }
// A real playthrough standing on the residential lane with the examiner badge, the photograph and a forwarding request (BATCH-E's
// eleven ways start there): from a review start that carries both items out of Chapter 7, by a fixed series of choices.
function laneState(S) {
  const has = (st) => ['expo_examiner_badge', 'family_portrait_photo'].every((i) => st.inventory.includes(i));
  const from = S.filter((z) => /^ch8-bridge-/.test(z.id)).map((z) => Rules.migrate(story, z.save).state).filter(has); let x = 7; const rnd = (n) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor(x / 65536) % n; };
  for (let k = 0; k < 4000 && from.length; k++) { let s = from[k % from.length];
    for (let d = 0; d < 90; d++) { if (s.node === 'ch8_residential_lane') { if (has(s) && s.flags.ch8_property_forward_requested) return s; break; } const c = Rules.view(story, s).cards.filter((z) => z.kind !== 'system'); if (!c.length) break; s = Rules.step(story, s, { choice: c[rnd(c.length)].id }).state; } }
  return null;
}
// The choices of one real way from there to the final clock.
function toClock(from) {
  let x = 11; const rnd = (n) => { x = (x * 1103515245 + 12345) % 2147483648; return Math.floor(x / 65536) % n; };
  for (let k = 0; k < 3000; k++) { let s = from; const list = []; for (let d = 0; d < 120; d++) { if (s.node === 'ch9_final_clock') return list; const c = Rules.view(story, s).cards.filter((z) => z.kind !== 'system'); if (!c.length) break; const i = c[rnd(c.length)].id; list.push(i); s = Rules.step(story, s, { choice: i }).state; } }
  return null;
}
module.exports = { toClock, laneState, LIST, keyOf, matches, shownBy, replay, starts, FILE, load: () => JSON.parse(fs.readFileSync(FILE, 'utf8')) };

if (require.main === module) {
  const have = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}, S = starts();
  const good = (g) => { try { const w = have[keyOf(g)]; if (!w) return false; const r = replay(w, S); return matches(g, r.before, r.after, Rules.view(story, r.after).cards.map((c) => c.id)); } catch (e) { return false; } };
  let open_ = LIST.filter((g) => !good(g));
  if (process.argv[2] === '--verify') { console.log((LIST.length - open_.length) + '/' + LIST.length + ' playthroughs replay to their scenario'); open_.forEach((g) => console.log('  none: ' + g.id + ' ' + keyOf(g))); process.exit(open_.length ? 1 : 0); }
  const secs = +process.argv[2] || 50, worker = +process.argv[3] || 1, t0 = Date.now();
  let x = (worker * 2654435761) >>> 0; const rnd = (n) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; };
  const num = (c) => (c === 'prologue-00' ? 0 : +c.slice(-2)), ofStart = S.map((s) => [s, JSON.parse(s.save).state]), found = {}, tried = new Map(); let plays = 0;
  // Chapters 1 and 2 from a new game, through the shared route catalogue's real House exits; the rest from the review starts.
  const early = []; for (const k of Object.keys(R.HOUSE).filter((k) => !R.HOUSE[k].fatal)) for (let q = 1; q < 60; q++) { const e = R.houseExit(story, k, q + worker * 100); if (e) { early.push([k, q + worker * 100]); break; } }
  // Steps from every node of a chapter to the goal's node, conditions aside: most choices walk towards it, the rest explore.
  const far = {}, distance = (ch, node) => far[ch + node] || (far[ch + node] = (() => { const N = story.chapters[ch].nodes, into = {}; Object.entries(N).forEach(([k, n]) => JSON.stringify([n.choices, n.show, n.use], (q, v) => { if (q === 'to' && typeof v === 'string') (into[v] = into[v] || new Set()).add(k); return v; })); const d = { [node]: 0 }; for (const q = [node]; q.length;) { const x = q.shift(); for (const y of into[x] || []) if (d[y] === undefined) { d[y] = d[x] + 1; q.push(y); } } return d; })());
  while (Date.now() - t0 < secs * 1000 && open_.length) {
    const goal = open_[rnd(open_.length)], gc = num([].concat(CHAPTER[goal.node])[0]); let from, s, inputs = [], depth = 0;
    if (gc <= 1 || (gc === 2 && rnd(3) === 0)) { from = { seed: String(worker * 100000 + plays) }; if (gc === 1) from.item = ['desk_plant', 'red_stapler', 'timing_clicker', 'rubber_band_ball', null][rnd(5)]; }
    else if (gc === 2 || (gc === 3 && rnd(4))) { const [k, q] = early[rnd(early.length)]; from = { seed: String(q) }; from.house = k; }
    else { const c = ofStart.filter(([z, st]) => num(st.chapter) === gc && !z.fatal || num(st.chapter) === gc - 1 && /boundar|->/.test(z.group)); from = { start: c[rnd(c.length)][0].id }; }
    const logged = (fn) => { const log = [], step = Rules.step; Rules.step = (a, b, i) => { log.push(i); return step(a, b, i); }; try { s = fn(); } finally { Rules.step = step; } inputs = log; };
    if (from.item !== undefined) { const it = from.item; delete from.item; logged(() => R.prologue(story, it, +from.seed)); }
    else if (from.house && gc === 3) { // through a real Chapter 2 route, when this seed's rolls allow it
      const seed = +from.seed + 1000 * rnd(40), h = from.house, routes = R.ROUTES.filter((z) => !z.fatal && z.house === h); delete from.house; if (!routes.length) continue; from.seed = String(seed);
      try { logged(() => { const e = R.houseExit(story, h, seed); if (!e) throw Object.assign(new Error('exit'), { missing: 1 }); const z = R.stepAll(story, R.enterChapter2(story, e), routes[rnd(routes.length)].steps), c = Rules.view(story, z).cards.find((q) => q.kind === 'continue'); if (!c) throw Object.assign(new Error('end'), { missing: 1 }); return Rules.step(story, z, { choice: c.id }).state; }); } catch (e) { if (e.missing) continue; throw e; }
    } else if (from.house) { // the catalogue's own inputs
      const item = R.HOUSE[from.house].item, log = [], step = Rules.step; Rules.step = (a, b, i) => { log.push(i); return step(a, b, i); };
      try { s = R.enterChapter2(story, R.houseExit(story, from.house, +from.seed)); } finally { Rules.step = step; }
      inputs = log; delete from.house; void item;
      if (rnd(2)) { const pre = [].concat(R.BUREAU, rnd(2) ? R.G.review : []), ALL = R.KIT_ROUTES.concat(R.KIT_FEEDBACK_ROUTES), K = ALL[rnd(ALL.length)]; const list = rnd(3) ? K.steps.slice(0, K.steps.length - 1) : pre; for (const q of list) { const i = typeof q === 'string' ? { choice: q } : q; if (i.choice && !Rules.view(story, s).cards.some((c) => c.id === i.choice)) break; const b = s; s = Rules.step(story, s, i).state; inputs.push(i); note(b); } }
    } else s = open(from, S);
    plays++;
    function note(b) { const cards = Rules.view(story, s).cards.map((c) => c.id); open_ = open_.filter((g) => { if (!matches(g, b, s, cards)) return true; found[keyOf(g)] = { id: g.id, from, inputs: inputs.slice() }; return false; }); }
    while (depth++ < 170 && open_.length && Date.now() - t0 < secs * 1000 + 3000) {
      const v = Rules.view(story, s), at = s.chapter + ':' + s.node; if (v.end && !v.cards.some((c) => c.kind === 'continue')) break; if (num(s.chapter) > gc) break;
      const opts = v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id })); v.items.forEach((z) => ['show', 'use'].forEach((q) => { if (z[q]) opts.push({ item: z.id, verb: q }); })); if (!opts.length) break;
      const kk = (o) => at + JSON.stringify(o), m = Math.min(...opts.map((o) => tried.get(kk(o)) || 0)), pick = rnd(3) ? opts.filter((o) => (tried.get(kk(o)) || 0) === m) : opts, near = distance([].concat(CHAPTER[goal.node])[0], goal.node), guided = opts.map((i) => { const c = i.choice && v.cards.find((z) => z.id === i.choice), n = c && story.chapters[s.chapter].nodes[s.node].choices.find((z) => z.id === c.id), to = n && (n.to || (n.pass && n.pass.to)); return [i, to && near[to] !== undefined ? near[to] : 99]; }).sort((a, z) => a[1] - z[1]), o = guided[0][1] < 99 && s.node !== goal.node && rnd(10) < 5 ? guided[rnd(Math.min(2, guided.length))][0] : pick[rnd(pick.length)]; tried.set(kk(o), (tried.get(kk(o)) || 0) + 1);
      const b = s; s = Rules.step(story, s, o).state; inputs.push(o); if (s.transcript.length < b.transcript.length) break; note(b);
    }
  }
  const out = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}, keep = {};
  LIST.forEach((g) => { const k = keyOf(g), a = out[k], b = found[k]; const w = b && (!a || !good(g)) ? b : a; if (w) keep[k] = w; });
  fs.writeFileSync(FILE, JSON.stringify(keep, null, 1).replace(/\n {4,}/g, ' ').replace(/\n {3}\]/g, ' ]') + '\n');
  console.log(plays + ' plays; ' + Object.keys(keep).length + '/' + LIST.length + ' scenarios have a playthrough'); open_.forEach((g) => console.log('  none: ' + g.id + ' ' + keyOf(g)));
}
