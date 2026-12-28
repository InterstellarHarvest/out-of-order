#!/usr/bin/env node
// DEVELOPMENT / REVIEW ONLY (game docs/117). Chapter 8 - There Goes the Neighborhood review starts.
//
// Called by build-review-starts.js after Chapter 7, and runnable on its own after a change that leaves Prologue - Chapter 7
// alone:
//   node tools/review/build-review-starts-ch08.js
// which keeps every earlier start exactly and rebuilds only the Chapter 8 ones. Both give the same starts: this module is a
// function of the story and the Chapter 7 starts, nothing else.
//
// Every save is a real playthrough: the real Chapter 7 review playthroughs continued with the real rules to ch7_final_exit and
// across its CONTINUE, then real paths inside Chapter 8 with the real dice of that playthrough. Chapter 8 is small, so each
// entry is searched completely (every state that differs in something the rest of the chapter still reads).
//   bridge     standing on ch7_final_exit, its CONTINUE not taken: each of Chapter 7's three exit routes, and one more for the
//              fourth walk. Each carries `route`, the inputs from ch8_arrival to the front door; together the four take every
//              opening, utility, refuse and lighting route
//   nodes      every other Chapter 8 node (so every scene, Focus A, fatality and the endpoint), one input before it
//   state      the emptied bottle return (B04a), with the token still held
//   inventory  every card that gives an item; every SHOW / USE entry, standing on its node holding the item
//   dice       each of the ten checks, passing and failing
// A start stands one input before its moment (`next`). Where no genuine first attempt meets a roll, a real second attempt is used
// (died in Chapter 8, pressed CHECKPOINT: new dice, docs/96); where no review playthrough carries an item, the walk's full-kit
// arrival profile (tools/story-import/ch08-arrival-profiles.json), and the start says so.
'use strict';
const fs = require('fs');
const path = require('path');

const CH = 'chapter-08', CH7 = 'chapter-07', EXIT7 = 'ch7_final_exit', END = 'ch8_front_door';
// The four walks to the front door: together, every value of the four route flags.
const WALKS = [
  { name: 'token-stapler', want: { ch8_opening_route: 'crossing', ch8_utility_route: 'token', ch8_refuse_route: 'stapler', ch8_lighting_route: 'ordinary' } },
  { name: 'handle-cartridge-band', want: { ch8_opening_route: 'garden_dry', ch8_utility_route: 'handle', ch8_refuse_route: 'cartridge', ch8_lighting_route: 'band' } },
  { name: 'dash-bulletin', want: { ch8_opening_route: 'pavement_shortcut', ch8_utility_route: 'bridge_run', ch8_refuse_route: 'bulletin', ch8_lighting_route: 'ordinary' } },
  { name: 'footway-around', want: { ch8_opening_route: 'garden_wet', ch8_utility_route: 'footway', ch8_refuse_route: 'around', ch8_lighting_route: 'ordinary' } }
];
const ROUTE_FLAGS = Object.keys(WALKS[0].want);

module.exports = function ch08Starts({ story, Rules, prior, log }) {
  const say = log || ((m) => process.stderr.write(m + '\n'));
  const N = story.chapters[CH].nodes, N7 = story.chapters[CH7].nodes;
  const big = (s) => s.toUpperCase().replace(/_/g, ' '), slug = (s) => s.replace(/^ch8_/, '').replace(/_/g, '-');
  const restore = (sv) => { const m = Rules.migrate(story, sv); if (!m.ok) throw new Error(m.reason); return m; };
  const step = (s, inp) => Rules.step(story, s, inp).state, replay = (s, p) => p.reduce(step, s);
  const bare = (s) => Object.assign({}, s, { transcript: [], presentFrom: 0 });
  const inputsOf = (s) => {
    const v = Rules.view(story, s);
    return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id }))
      .concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
  };
  const inName = (inp) => (inp.choice || inp.verb + ' ' + inp.item).toUpperCase().replace(/_/g, ' ');
  const points = (entry) => ({ checkpoint: { chapter: entry.chapter, state: entry, cursor: { presented: entry.presentFrom } }, retry: null });

  // 1. Genuine Chapter 8 entries: Chapter 7 review playthroughs (one per seed and held items Chapter 8 reads), best-first by
  //    graph distance to the exit, then its CONTINUE.
  const KIT = JSON.parse(fs.readFileSync(path.join(__dirname, '../story-import/ch08-arrival-profiles.json'), 'utf8')).kit;
  const actions = (n) => n.choices.concat(...['show', 'use'].map((v) => Object.values(n[v] || {})));
  const targets = (e) => [e, e.pass, e.fail].filter((o) => o && o.to).map((o) => o.to);
  const dist = { [EXIT7]: 0 };
  for (let q = [EXIT7], i = 0; i < q.length; i++) for (const [id, n] of Object.entries(N7)) if (dist[id] === undefined && actions(n).some((e) => targets(e).includes(q[i]))) { dist[id] = dist[q[i]] + 1; q.push(id); }
  const walkOut = (from) => {
    const buckets = [], seen = new Set();
    const push = (s, p) => { const d = dist[s.node]; if (d === undefined) return; (buckets[d] = buckets[d] || []).push({ s, p }); };
    push(bare(from), []);
    for (let k = 0; k < 4000; k++) {
      const b = buckets.find((x) => x && x.length); if (!b) return null;
      const { s, p } = b.shift();
      if (s.node === EXIT7) return p;
      if (N7[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        let t; try { t = step(s, inp); } catch (e) { continue; }
        if (t.chapter !== CH7) continue;
        const key = JSON.stringify([t.node, t.inventory, t.flags, Object.keys(t.checks)]);
        if (!seen.has(key)) { seen.add(key); push(bare(t), p.concat([inp])); }
      }
    }
    return null;
  };
  const cross = (exit) => step(exit, { choice: N7[EXIT7].choices[0].id });
  const kitOf = (s) => KIT.filter((i) => s.inventory.includes(i));
  const entries = [], have = new Set();
  const enter = (id, seed, m, exit, via) => {
    const entry = cross(exit);
    if (entry.chapter !== CH || entry.node !== story.chapters[CH].start) throw new Error(id + ' does not enter Chapter 8 at its start');
    entries.push({ id, seed, exit, exitPoints: m.points, entry, via });
  };
  const ch7 = prior.filter((s) => /^ch7-/.test(s.id) && !s.profile).sort((a, b) => /^ch7-exit-via-/.test(b.id) - /^ch7-exit-via-/.test(a.id));
  for (const s of ch7) {
    const m = restore(s.save), direct = /^ch7-exit-via-/.test(s.id), g = JSON.stringify([s.seed, m.state.attempt || 0, kitOf(m.state), m.state.flags.termination_status]);
    if (have.has(g) && !direct) continue;
    if (direct) { enter(s.id, s.seed, m, step(m.state, s.next), s.id); have.add(g); continue; }
    const p = walkOut(m.state); if (!p) continue;
    have.add(g);
    enter(s.id, s.seed, m, replay(m.state, p), s.id);
  }
  // The most kit first: a start prefers the playthrough that can show the most.
  const order = entries.slice().sort((a, b) => kitOf(b.entry).length - kitOf(a.entry).length || (a.id < b.id ? -1 : 1));
  for (const e of order) say('  ch8 entry ' + e.via + ' (seed ' + e.seed + ', ' + e.entry.flags.ch7_exit_route + '): ' + kitOf(e.entry).length + ' of the kit');
  const held = new Set(entries.flatMap((e) => kitOf(e.entry)));
  say('  ch8 entries: ' + entries.length + '; kit items no review playthrough carries: ' + (KIT.filter((i) => !held.has(i)).join(', ') || 'none'));
  const profileOf = (e) => { const x = Rules.clone(e.exit); x.inventory = KIT.slice(); x.items = {}; return { id: 'profile:' + e.id, seed: e.seed, exit: x, exitPoints: null, entry: cross(x), via: 'full-kit profile over ' + e.id, profile: true }; };

  // 2. Search ---------------------------------------------------------------------------------------------------------------
  // What each node, or any node after it, still reads: two states equal in that are the same for the rest of the chapter.
  const reads = {};
  const scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { if (k === 'flag' || k === 'notFlag') acc.add(x); else if (k === 'flagIs') acc.add(x[0]); else scan(x, acc); } };
  for (const id of Object.keys(N)) { reads[id] = new Set(); scan(N[id], reads[id]); }
  for (let more = true; more;) { more = false; for (const [id, n] of Object.entries(N)) for (const e of actions(n)) for (const t of targets(e)) for (const f of reads[t]) if (!reads[id].has(f)) { reads[id].add(f); more = true; } }
  const key = (s, keep) => JSON.stringify([s.node, s.inventory.slice().sort(), [...reads[s.node]].concat(keep).sort().map((f) => s.flags[f]), Object.keys(s.checks).filter((k) => /^ch8_/.test(k)).sort()]);
  const search = (e, keep, visit) => { // visit(before, input, after, path): true stops
    const q = [{ s: bare(e.entry), p: [] }], seen = new Set();
    for (let i = 0; i < q.length && seen.size < 60000; i++) {
      const { s, p } = q[i]; q[i] = null;
      if (N[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        const t = step(s, inp);
        if (visit(s, inp, t, p)) return true;
        const k = key(t, keep); if (!seen.has(k)) { seen.add(k); q.push({ s: bare(t), p: p.concat([inp]) }); }
      }
    }
    return false;
  };

  // 3. Targets --------------------------------------------------------------------------------------------------------------
  const T = [], DEATHS = require(path.join(__dirname, '../../game/content/death-presentations.generated.js')).entries;
  const isInput = (inp, e) => (e.verb ? inp.item === e.item && inp.verb === e.verb : inp.choice === e.choice);
  for (const [id, n] of Object.entries(N)) {
    if (id === story.chapters[CH].start) continue;
    const d = DEATHS.find((x) => x.id === CH + ':' + id);
    T.push({ id: d ? 'ch8-fatal-' + d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'ch8-node-' + slug(id), group: d ? 'Chapter 8 fatal endings (real playthroughs)' : n.mode === 'focus' ? 'Chapter 8 Focus A (real playthroughs)' : 'Chapter 8 nodes (real playthroughs)',
      label: d ? 'CH8 FATAL ' + d.title : 'CH8 ' + (n.focus ? 'FOCUS ' : '') + big(id.replace(/^ch8_/, '')), items: /^ch8_repair_(quote|exchanged)$/.test(id) ? ['broken_property_bits'] : [], note: (n.focus ? 'Focus A ' + n.focus : 'scene ' + (n.scene || story.chapters[CH].scene)) + ' at ' + id, fatal: !!d, node: id,
      hit: (b, i, t) => t.node === id && b.node !== id && !(id === 'ch8_bottle_return' && t.flags.ch8_service_token_taken) });
  }
  T.push({ id: 'ch8-state-bottle-return-empty', group: 'Chapter 8 artwork state (real playthroughs)', label: 'CH8 FOCUS BOTTLE RETURN, TOKEN TAKEN', note: 'the emptied bottle return (B04a): ch8_service_token_taken',
    hit: (b, i, t) => t.node === 'ch8_bottle_return' && !!t.flags.ch8_service_token_taken });
  for (const [id, n] of Object.entries(N)) {
    const offers = n.choices.map((c) => ({ e: c, choice: c.id })).concat(...['show', 'use'].map((verb) => Object.entries(n[verb] || {}).map(([item, e]) => ({ e, item, verb }))));
    for (const o of offers) {
      const got = [...new Set([o.e, o.e.pass, o.e.fail].filter(Boolean).flatMap((x) => [].concat(x.effects || []).flatMap((f) => f.give || [])))];
      const need = o.e.if && KIT.includes(o.e.if.has) ? [o.e.if.has] : [];
      const name = o.verb ? o.verb + '-' + o.item.replace(/_/g, '-') : o.choice.replace(/_/g, '-');
      for (const item of got) if (!o.verb) T.push({ id: 'ch8-take-' + item.replace(/^ch8_/, '').replace(/_/g, '-') + '-by-' + name, group: 'Chapter 8 inventory: pickups (real playthroughs)', label: 'CH8 TAKE ' + story.items[item].name + ' (' + inName(o) + ')',
        note: 'gives ' + item, items: need, hit: (b, i, t) => b.node === id && isInput(i, o) && t.inventory.includes(item) && !b.inventory.includes(item) });
      if (o.verb) T.push({ id: 'ch8-' + name + '-at-' + slug(id), group: 'Chapter 8 inventory: SHOW / USE (real playthroughs)', label: 'CH8 ' + o.verb.toUpperCase() + ' ' + story.items[o.item].name + ' AT ' + big(id.replace(/^ch8_/, '')),
        note: o.verb.toUpperCase() + ' it from the inventory' + (o.e.check ? ' (checked: this playthrough\'s roll)' : ''), items: need, hit: (b, i) => b.node === id && isInput(i, o) });
      if (o.e.check) for (const out of ['pass', 'fail']) T.push({ id: 'ch8-roll-' + o.e.check.id.replace(/^ch8_/, '').replace(/_/g, '-') + '-' + out, group: 'Chapter 8 hidden rolls (real playthroughs)', label: 'CH8 ROLL ' + big(o.e.check.id.replace(/^ch8_/, '')) + ': ' + out.toUpperCase(),
        note: 'check ' + o.e.check.id + ' (needs ' + o.e.check.need + ') ' + (out === 'pass' ? 'passes' : 'fails'), items: need, roll: [o.e.check.id, out], hit: (b, i, t) => b.node === id && isInput(i, o) && t.node === o.e[out].to });
    }
  }
  if (new Set(T.map((t) => t.id)).size !== T.length) throw new Error('duplicate Chapter 8 start ids');

  const found = {}, walks = {};
  const open = () => T.filter((t) => !found[t.id]);
  // An entry is searched only for what it can meet: the items it carries, and the dice of its seed and attempt.
  const CHECKS = {}; JSON.stringify(N, (k, v) => { if (v && v.check) CHECKS[v.check.id] = { check: v.check, fail: v.fail.to }; return v; });
  const rolls = (e, id, out) => { const c = CHECKS[id].check, die = Rules.roll(e.seed, id, c.sides, e.entry.attempt || 0), best = (c.mods || []).reduce((a, m) => a + Math.max(0, m.add), 0);
    return out === 'pass' ? die + best >= c.need : die < c.need; };
  const deadly = (x) => Object.keys(CHECKS).find((id) => CHECKS[id].fail === x.node);
  const canMeet = (e, x) => (x.items || []).every((i) => e.entry.inventory.includes(i)) && (!x.roll || rolls(e, ...x.roll)) && (!x.fatal || rolls(e, deadly(x), 'fail'));
  const harvest = (e) => {
    let mine = open().filter((x) => canMeet(e, x));
    if (mine.length) search(e, [], (b, inp, t, p) => { const hit = mine.filter((x) => x.hit(b, inp, t)); if (hit.length) { hit.forEach((x) => (found[x.id] = { e, path: p, input: inp })); mine = mine.filter((x) => !found[x.id]); } return !mine.length; });
  };
  const walkFor = (e, w) => search(e, ROUTE_FLAGS, (b, inp, t, p) => { if (t.node !== END || !ROUTE_FLAGS.every((f) => t.flags[f] === w.want[f])) return false; walks[w.name] = { e, route: p.concat([inp]) }; return true; });
  // Genuine first attempts, then genuine later attempts (each a real Chapter 8 death and CHECKPOINT), then the full-kit profile.
  const again = (pool) => {
    const out = [];
    for (const e of pool) for (const x of T.filter((t) => t.fatal && canMeet(e, t))) {
      let st, r, last; search(e, [], (b, inp, t, p) => { if (!x.hit(b, inp, t)) return false; st = replay(e.entry, p); r = Rules.step(story, st, inp); last = inp; return true; });
      if (!r) continue;
      const cp = Rules.restoreFrom(story, r.state, Rules.trackPoints(story, points(e.entry), st, last, r), 'checkpoint'), s2 = cp && (cp.state || cp);
      if (!s2 || s2.node !== story.chapters[CH].start || !(s2.attempt > (e.entry.attempt || 0))) throw new Error('CHECKPOINT after ' + r.state.node + ' does not restore the Chapter 8 entry');
      out.push({ id: 'attempt:' + e.id, seed: e.seed, exit: e.exit, exitPoints: e.exitPoints, entry: s2, via: e.via + ', then died at ' + r.state.node + ' and pressed CHECKPOINT (new dice)' });
      break;
    }
    return out;
  };
  const t0 = Date.now(), phase = (tag, list) => { for (const e of list) { if (!open().length) break; harvest(e); }
    say('  ch8 ' + tag + ': ' + (T.length - open().length) + '/' + T.length + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (open().length && open().length < 40 ? '; open: ' + open().map((x) => x.id).join(' ') : '')); };
  phase('first attempts', order);
  // One entry per seed and kit is enough for new dice; each round is one more death on the same playthroughs.
  let pool = order.filter((e, i) => order.findIndex((x) => x.seed === e.seed && kitOf(x.entry).join() === kitOf(e.entry).join()) === i);
  const carried = (x) => !x.items || x.items.every((i) => held.has(i));
  for (let n = 2; n <= 12 && open().some(carried); n++) { pool = again(pool); phase('attempt ' + n, pool); }
  const profiles = order.filter((e, i) => order.findIndex((x) => x.seed === e.seed) === i).map(profileOf);
  phase('full-kit profile', profiles);
  if (open().length) throw new Error('no review playthrough reaches Chapter 8 target(s): ' + open().map((t) => t.id).join(', '));
  // The walks start on a Chapter 7 exit (its CONTINUE not taken), so a later attempt cannot carry one. An exit route no walk has
  // used comes first.
  const usedExit = new Set(), routeOf = (e) => e.entry.flags.ch7_exit_route;
  for (const w of WALKS.slice().reverse()) for (const pool of [order, order.map(profileOf)].flatMap((l) => [l.filter((e) => !usedExit.has(routeOf(e))), l])) { if (!walks[w.name]) for (const e of pool) if (walkFor(e, w)) { usedExit.add(routeOf(e)); break; } }
  const noWalk = WALKS.filter((w) => !walks[w.name]).map((w) => w.name);
  if (usedExit.size !== 3) throw new Error('the walks use only the Chapter 7 exit route(s) ' + [...usedExit].join(', '));
  if (noWalk.length) throw new Error('no playthrough takes the walk(s) ' + noWalk.join(', '));

  // 4. Starts ---------------------------------------------------------------------------------------------------------------
  const starts = [], KITNOTE = 'FULL-KIT ARRIVAL PROFILE (the walk\'s entry: the 16 earlier items Chapter 8 reads, laid over a genuine Chapter 7 exit before its CONTINUE) · ', PROFILE = 'Chapter 8 from the full-kit arrival profile (item no review playthrough carries)';
  for (const w of WALKS) {
    const { e, route } = walks[w.name];
    starts.push({ id: 'ch8-bridge-' + w.name, group: 'Chapter 7 exit -> Chapter 8 (Form 27B-6)', label: 'CH7 EXIT ' + big(routeOf(e)) + ' (' + big(w.name.replace(/-/g, '_')) + ' WALK)', profile: e.profile ? 'full-kit' : undefined,
      note: (e.profile ? KITNOTE : '') + 'ch7_exit_route ' + routeOf(e) + ' · press CONTINUE: the printer (08 THERE GOES THE NEIGHBORHOOD), then Chapter 8 · carries: ' + (e.exit.inventory.map((i) => story.items[i].name).join(', ') || 'nothing') + ' · walk to the front door: ' + route.map(inName).join(' > '),
      route, seed: e.seed, node: CH7 + ':' + e.exit.node, save: Rules.serialize(story, e.exit, { presented: e.exit.transcript.length, points: { checkpoint: e.exitPoints ? e.exitPoints.checkpoint : null, retry: null } }) });
  }
  for (const x of T) {
    const { e, path: p, input } = found[x.id], state = replay(e.entry, p);
    if (!x.hit(state, input, step(state, input))) throw new Error(x.id + ': the search state and the real one differ');
    starts.push({ id: x.id, group: e.profile ? PROFILE : x.group, label: x.label, profile: e.profile ? 'full-kit' : undefined,
      note: (e.profile ? KITNOTE : '') + 'stands on ' + state.node + '; ' + inName(input) + (x.fatal ? ' is fatal on this playthrough' : ' leads to it') + ' (' + x.note + ') · via ' + e.via,
      next: input, seed: e.seed, node: CH + ':' + state.node, save: Rules.serialize(story, state, { presented: state.transcript.length, points: points(e.entry) }) });
  }
  say('  ch8: ' + starts.length + ' starts (' + starts.filter((s) => s.profile).length + ' from the full-kit profile), ' + Math.round((Date.now() - t0) / 1000) + ' s');
  return starts;
};

// Standalone: keep every earlier start, rebuild only Chapter 8's.
if (require.main === module) {
  const ROOT = path.resolve(__dirname, '../..');
  const Rules = require(path.join(ROOT, 'game/js/rules.js'));
  const { story } = require(path.join(ROOT, 'game/content/story.generated.js'));
  const RS = require('./review-starts.js'), R = RS.load();
  if (R.version !== story.version && !process.argv.includes('--dry')) throw new Error('review-starts.generated.js is for content ' + R.version + ', not ' + story.version + ': run build-review-starts.js (the earlier starts are stale)');
  const prior = R.starts.filter((s) => !/^ch8-/.test(s.id));
  const ch8 = module.exports({ story, Rules, prior });
  if (process.argv.includes('--dry')) { for (const s of ch8) console.log(s.id + ' | ' + s.note.slice(0, 260)); return; } // a trial: writes nothing
  RS.write({ story: story.id, version: story.version, starts: prior.concat(ch8) });
  console.log('review starts: ' + prior.length + ' earlier kept, ' + ch8.length + ' Chapter 8');
}
