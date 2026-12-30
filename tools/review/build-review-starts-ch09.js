#!/usr/bin/env node
// DEVELOPMENT / REVIEW ONLY (game docs/119). Chapter 9 - Home, Sweet Home review starts.
//
// Called by build-review-starts.js after Chapter 8, and runnable on its own after a change that leaves Prologue - Chapter 8
// alone:
//   node tools/review/build-review-starts-ch09.js
// which keeps every earlier start exactly and rebuilds only the Chapter 9 ones. Both give the same starts: this module is a
// function of the story and the Chapter 8 starts, nothing else.
//
// Every save is a real playthrough: the real Chapter 8 review playthroughs continued with the real rules to ch8_front_door and
// across its CONTINUE, then real paths inside Chapter 9 with the real dice of that playthrough. Chapter 9 is small, so each
// entry is searched completely (every state that differs in something the rest of the chapter still reads).
//   bridge     standing on ch8_front_door, its CONTINUE not taken. Each carries `route`, the inputs from ch9_front_door to its
//              ending; together the four reach both surviving endings and take every refill, bath and cylinder route
//   nodes      every other Chapter 9 node (so every scene, both bathroom states, every Focus A, the fatality and both endings),
//              one input before it
//   clock      the final service clock with and without the registered arrival dispute, and ending D from both
//   inventory  every card that gives an item; every SHOW / USE entry, standing on its node holding the item; the claim ticket
//              redeemed while folded into a paper hat (the one conditional result line)
//   dice       each of the four check ids (three checks, and the screwdriver's USE twin), passing and failing
// A start stands one input before its moment (`next`). Where no genuine first attempt meets a roll, a real second attempt is used
// (died in Chapter 9, pressed CHECKPOINT: new dice, docs/96); where no review playthrough carries an item or a flag, one of the
// walk's arrival profiles (tools/story-import/ch09-arrival-profiles.json) laid over a genuine front door, and the start says so.
'use strict';
const fs = require('fs');
const path = require('path');

const CH = 'chapter-09', CH8 = 'chapter-08', EXIT8 = 'ch8_front_door', UNLOCK = 'ch8_arrival_disputed';
const GOOD = 'ch9_ending_private', BAD = 'ch9_ending_frustrated', CLOCK = 'ch9_final_clock';
// The four walks: together both surviving endings and every value of the three route flags.
const WALKS = [
  { name: 'private-repaired', end: GOOD, want: { ch9_refill_route: 'repaired', ch9_bath_route: 'manual', ch9_capsule_route: 'hand' } },
  { name: 'frustrated-handle', end: BAD, want: { ch9_refill_route: 'handle', ch9_bath_route: 'wet', ch9_capsule_route: 'redirect' } },
  { name: 'private-jug', end: GOOD, want: { ch9_refill_route: 'jug', ch9_bath_route: 'personal', ch9_capsule_route: 'returned' } },
  { name: 'frustrated-screwdriver', end: BAD, want: { ch9_refill_route: 'screwdriver', ch9_bath_route: 'wet', ch9_capsule_route: 'redirect' } }
];
const ROUTE_FLAGS = Object.keys(WALKS[0].want);

module.exports = function ch09Starts({ story, Rules, prior, log }) {
  const say = log || ((m) => process.stderr.write(m + '\n'));
  const N = story.chapters[CH].nodes, N8 = story.chapters[CH8].nodes;
  const big = (s) => s.toUpperCase().replace(/_/g, ' '), slug = (s) => s.replace(/^ch9_/, '').replace(/_/g, '-');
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

  // 1. Genuine Chapter 9 entries: Chapter 8 review playthroughs (one per seed, attempt, held items and flags Chapter 9 reads),
  //    best-first by graph distance to the front door, then its CONTINUE.
  const PROF = JSON.parse(fs.readFileSync(path.join(__dirname, '../story-import/ch09-arrival-profiles.json'), 'utf8'));
  const KIT = PROF.kit, READS = PROF.reads;
  const actions = (n) => n.choices.concat(...['show', 'use'].map((v) => Object.values(n[v] || {})));
  const targets = (e) => [e, e.pass, e.fail].filter((o) => o && o.to).map((o) => o.to);
  const dist = { [EXIT8]: 0 };
  for (let q = [EXIT8], i = 0; i < q.length; i++) for (const [id, n] of Object.entries(N8)) if (dist[id] === undefined && actions(n).some((e) => targets(e).includes(q[i]))) { dist[id] = dist[q[i]] + 1; q.push(id); }
  const walkOut = (from) => {
    const buckets = [], seen = new Set();
    const push = (s, p) => { const d = dist[s.node]; if (d === undefined) return; (buckets[d] = buckets[d] || []).push({ s, p }); };
    push(bare(from), []);
    for (let k = 0; k < 4000; k++) {
      const b = buckets.find((x) => x && x.length); if (!b) return null;
      const { s, p } = b.shift();
      if (s.node === EXIT8) return p;
      if (N8[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        let t; try { t = step(s, inp); } catch (e) { continue; }
        if (t.chapter !== CH8) continue;
        const key = JSON.stringify([t.node, t.inventory, t.flags, Object.keys(t.checks)]);
        if (!seen.has(key)) { seen.add(key); push(bare(t), p.concat([inp])); }
      }
    }
    return null;
  };
  const cross = (exit) => step(exit, { choice: N8[EXIT8].choices[0].id });
  const kitOf = (s) => KIT.filter((i) => s.inventory.includes(i));
  const readsOf = (s) => READS.map((f) => s.flags[f]);
  const entries = [], have = new Set();
  const enter = (id, seed, m, exit, via) => {
    const entry = cross(exit);
    if (entry.chapter !== CH || entry.node !== story.chapters[CH].start) throw new Error(id + ' does not enter Chapter 9 at its start');
    entries.push({ id, seed, exit, exitPoints: m.points, entry, via });
  };
  // The Chapter 8 walks first (a bridge start and its recorded route to the front door), then every other Chapter 8 start.
  const ch8 = prior.filter((s) => /^ch8-/.test(s.id) && !s.profile).sort((a, b) => /^ch8-bridge-/.test(b.id) - /^ch8-bridge-/.test(a.id));
  for (const s of ch8) {
    const m = restore(s.save);
    let exit;
    if (s.route) exit = replay(step(m.state, { choice: Rules.view(story, m.state).cards[0].id }), s.route);
    else { if (m.state.chapter !== CH8) continue; const at = s.next ? step(m.state, s.next) : m.state; if (N8[at.node].end && at.node !== EXIT8) continue; const p = at.node === EXIT8 ? [] : walkOut(at); if (!p) continue; exit = replay(at, p); }
    if (exit.node !== EXIT8) throw new Error(s.id + ' does not reach the front door');
    const g = JSON.stringify([s.seed, exit.attempt || 0, kitOf(exit), readsOf(exit)]);
    if (have.has(g)) continue;
    have.add(g);
    enter(s.id, s.seed, m, exit, s.id);
  }
  // The most kit first, a registered dispute before none: a start prefers the playthrough that can show the most.
  const order = entries.slice().sort((a, b) => kitOf(b.entry).length - kitOf(a.entry).length || !!b.entry.flags[UNLOCK] - !!a.entry.flags[UNLOCK] || (a.id < b.id ? -1 : 1));
  for (const e of order.slice(0, 12)) say('  ch9 entry ' + e.via + ' (seed ' + e.seed + (e.entry.flags[UNLOCK] ? ', disputed' : '') + '): ' + kitOf(e.entry).join(' '));
  const held = new Set(entries.flatMap((e) => kitOf(e.entry)));
  say('  ch9 entries: ' + entries.length + ' (' + entries.filter((e) => e.entry.flags[UNLOCK]).length + ' with the dispute registered); kit items no review playthrough carries: ' + (KIT.filter((i) => !held.has(i)).join(', ') || 'none'));
  // An arrival profile of the walk, laid over a genuine front door before its CONTINUE: its flags set, its inventory replaced.
  const profileOf = (e, name) => { const p = PROF.profiles.find((x) => x.name === name), x = Rules.clone(e.exit); Object.assign(x.flags, p.flags); x.inventory = p.inv.slice(); x.items = {};
    return { id: 'profile:' + name + ':' + e.id, seed: e.seed, exit: x, exitPoints: null, entry: cross(x), via: 'arrival profile ' + name + ' over ' + e.id, profile: name }; };

  // 2. Search ---------------------------------------------------------------------------------------------------------------
  // What each node, or any node after it, still reads: two states equal in that are the same for the rest of the chapter.
  const reads = {};
  const scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { if (k === 'flag' || k === 'notFlag') acc.add(x); else if (k === 'flagIs') acc.add(x[0]); else scan(x, acc); } };
  for (const id of Object.keys(N)) { reads[id] = new Set(); scan(N[id], reads[id]); }
  for (let more = true; more;) { more = false; for (const [id, n] of Object.entries(N)) for (const e of actions(n)) for (const t of targets(e)) for (const f of reads[t]) if (!reads[id].has(f)) { reads[id].add(f); more = true; } }
  const key = (s, keep) => JSON.stringify([s.node, s.inventory.slice().sort(), [...reads[s.node]].concat(keep).sort().map((f) => s.flags[f]), Object.keys(s.checks).filter((k) => /^ch9_/.test(k)).sort()]);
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
  const ENDING = { [GOOD]: 'ENDING C (PRIVATE)', [BAD]: 'ENDING D (FRUSTRATED)' };
  for (const [id, n] of Object.entries(N)) {
    if (id === story.chapters[CH].start) continue;
    const d = DEATHS.find((x) => x.id === CH + ':' + id);
    if (ENDING[id]) continue; // the endings have their own starts, below
    T.push({ id: d ? 'ch9-fatal-' + d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'ch9-node-' + slug(id), group: d ? 'Chapter 9 fatal ending (real playthroughs)' : n.mode === 'focus' ? 'Chapter 9 Focus A (real playthroughs)' : 'Chapter 9 nodes (real playthroughs)',
      label: d ? 'CH9 FATAL ' + d.title : 'CH9 ' + (n.focus ? 'FOCUS ' : '') + big(id.replace(/^ch9_/, '')), note: (n.focus ? 'Focus A ' + n.focus : 'scene ' + (n.scene || story.chapters[CH].scene)) + ' at ' + id, fatal: !!d, node: id,
      hit: (b, i, t) => t.node === id && b.node !== id });
  }
  // The final service clock and the endings, by the one thing that decides them.
  const disputed = (s) => !!s.flags[UNLOCK];
  T.push({ id: 'ch9-clock-disputed', group: 'Chapter 9 final clock and endings (real playthroughs)', label: 'CH9 FINAL CLOCK, DISPUTE REGISTERED', note: 'the correction line shows; SUSPEND and ACCEPT are both offered', flag: true, hit: (b, i, t) => t.node === CLOCK && b.node !== CLOCK && disputed(t) });
  T.push({ id: 'ch9-clock-undisputed', group: 'Chapter 9 final clock and endings (real playthroughs)', label: 'CH9 FINAL CLOCK, NO DISPUTE', note: 'no discrepancy is registered; only ACCEPT is offered', flag: false, hit: (b, i, t) => t.node === CLOCK && b.node !== CLOCK && !disputed(t) });
  T.push({ id: 'ch9-ending-private', group: 'Chapter 9 final clock and endings (real playthroughs)', label: 'CH9 ENDING C: SUSPEND AUTOMATIC SERVICES', note: 'ending C: the hall, the six-second hold after "Six seconds pass.", then "Nobody applauds."', flag: true, hit: (b, i, t) => b.node === CLOCK && t.node === GOOD });
  T.push({ id: 'ch9-ending-frustrated-disputed', group: 'Chapter 9 final clock and endings (real playthroughs)', label: 'CH9 ENDING D: ACCEPT, THOUGH SUSPENSION WAS OFFERED', note: 'ending D with the dispute registered: accepting always leads here', flag: true, hit: (b, i, t) => b.node === CLOCK && t.node === BAD && disputed(b) });
  T.push({ id: 'ch9-ending-frustrated-undisputed', group: 'Chapter 9 final clock and endings (real playthroughs)', label: 'CH9 ENDING D: ACCEPT, THE ONLY CARD', note: 'ending D with no dispute registered: the flooded bathroom returns', flag: false, hit: (b, i, t) => b.node === CLOCK && t.node === BAD && !disputed(b) });
  for (const [id, n] of Object.entries(N)) {
    const offers = n.choices.map((c) => ({ e: c, choice: c.id })).concat(...['show', 'use'].map((verb) => Object.entries(n[verb] || {}).map(([item, e]) => ({ e, item, verb }))));
    for (const o of offers) {
      const got = [...new Set([o.e, o.e.pass, o.e.fail].filter(Boolean).flatMap((x) => [].concat(x.effects || []).flatMap((f) => f.give || [])))];
      const need = o.e.if && KIT.includes(o.e.if.has) ? [o.e.if.has] : [];
      const name = o.verb ? o.verb + '-' + o.item.replace(/_/g, '-') : o.choice.replace(/_/g, '-');
      for (const item of got) if (!o.verb) T.push({ id: 'ch9-take-' + item.replace(/_/g, '-') + '-by-' + name + '-at-' + slug(id), group: 'Chapter 9 inventory: returned belongings (real playthroughs)', label: 'CH9 TAKE ' + story.items[item].name + ' (' + inName(o) + ')',
        note: 'gives ' + item, items: need, hit: (b, i, t) => b.node === id && isInput(i, o) && t.inventory.includes(item) && !b.inventory.includes(item) });
      if (o.verb) T.push({ id: 'ch9-' + name + '-at-' + slug(id), group: 'Chapter 9 inventory: SHOW / USE (real playthroughs)', label: 'CH9 ' + o.verb.toUpperCase() + ' ' + story.items[o.item].name + ' AT ' + big(id.replace(/^ch9_/, '')),
        note: o.verb.toUpperCase() + ' it from the inventory' + (o.e.check ? ' (checked: this playthrough\'s roll)' : ''), items: [o.item], hit: (b, i) => b.node === id && isInput(i, o) });
      if (o.e.check) for (const out of ['pass', 'fail']) T.push({ id: 'ch9-roll-' + o.e.check.id.replace(/^ch9_/, '').replace(/_/g, '-') + '-' + out, group: 'Chapter 9 hidden rolls (real playthroughs)', label: 'CH9 ROLL ' + big(o.e.check.id.replace(/^ch9_/, '')) + ': ' + out.toUpperCase(),
        note: 'check ' + o.e.check.id + ' (needs ' + o.e.check.need + ') ' + (out === 'pass' ? 'passes' : 'fails'), items: o.verb ? [o.item] : need, roll: [o.e.check.id, out], hit: (b, i, t) => b.node === id && isInput(i, o) && t.node === o.e[out].to });
    }
  }
  // The one result line of the chapter that is only sometimes there: the ticket unfolded from a paper hat.
  T.push({ id: 'ch9-redeem-folded-ticket', group: 'Chapter 9 inventory: returned belongings (real playthroughs)', label: 'CH9 REDEEM A CLAIM TICKET FOLDED INTO A PAPER HAT', note: 'the ticket is unfolded first: the only result line of REDEEM, shown only then', items: ['property_claim_ticket'],
    when: (s) => s.flags.ch5_hat_folded === true && s.flags.ch5_hat_paper === 'property_claim_ticket', hit: (b, i) => b.node === 'ch9_home_claim_offer' && i.choice === 'redeem' && b.flags.ch5_hat_folded === true });
  if (new Set(T.map((t) => t.id)).size !== T.length) throw new Error('duplicate Chapter 9 start ids');

  const found = {}, walks = {};
  const open = () => T.filter((t) => !found[t.id]);
  // An entry is searched only for what it can meet: the items it carries, its dispute flag, and the dice of its seed and attempt.
  const CHECKS = {}; JSON.stringify(N, (k, v) => { if (v && v.check) CHECKS[v.check.id] = { check: v.check, fail: v.fail.to }; return v; });
  const rolls = (e, id, out) => { const c = CHECKS[id].check, die = Rules.roll(e.seed, id, c.sides, e.entry.attempt || 0), best = (c.mods || []).reduce((a, m) => a + Math.max(0, m.add), 0);
    return out === 'pass' ? die + best >= c.need : die < c.need; };
  const deadly = (x) => Object.keys(CHECKS).find((id) => CHECKS[id].fail === x.node);
  const canMeet = (e, x) => (x.items || []).every((i) => e.entry.inventory.includes(i)) && (x.flag === undefined || disputed(e.entry) === x.flag) && (!x.when || x.when(e.entry)) && (!x.roll || rolls(e, ...x.roll)) && (!x.fatal || rolls(e, deadly(x), 'fail'));
  const harvest = (e) => {
    let mine = open().filter((x) => canMeet(e, x));
    if (mine.length) search(e, [], (b, inp, t, p) => { const hit = mine.filter((x) => x.hit(b, inp, t)); if (hit.length) { hit.forEach((x) => (found[x.id] = { e, path: p, input: inp })); mine = mine.filter((x) => !found[x.id]); } return !mine.length; });
  };
  const walkFor = (e, w) => search(e, ROUTE_FLAGS, (b, inp, t, p) => { if (t.node !== w.end || !ROUTE_FLAGS.every((f) => t.flags[f] === w.want[f])) return false; walks[w.name] = { e, route: p.concat([inp]) }; return true; });
  // Genuine first attempts, then genuine later attempts (each a real Chapter 9 death and CHECKPOINT), then the arrival profiles.
  const again = (pool) => {
    const out = [];
    for (const e of pool) for (const x of T.filter((t) => t.fatal && canMeet(e, t))) {
      let st, r, last; search(e, [], (b, inp, t, p) => { if (!x.hit(b, inp, t)) return false; st = replay(e.entry, p); r = Rules.step(story, st, inp); last = inp; return true; });
      if (!r) continue;
      const cp = Rules.restoreFrom(story, r.state, Rules.trackPoints(story, points(e.entry), st, last, r), 'checkpoint'), s2 = cp && (cp.state || cp);
      if (!s2 || s2.node !== story.chapters[CH].start || !(s2.attempt > (e.entry.attempt || 0))) throw new Error('CHECKPOINT after ' + r.state.node + ' does not restore the Chapter 9 entry');
      out.push({ id: 'attempt:' + e.id, seed: e.seed, exit: e.exit, exitPoints: e.exitPoints, entry: s2, profile: e.profile, via: e.via + ', then died at ' + r.state.node + ' and pressed CHECKPOINT (new dice)' });
      break;
    }
    return out;
  };
  const t0 = Date.now(), phase = (tag, list) => { for (const e of list) { if (!open().length) break; harvest(e); }
    say('  ch9 ' + tag + ': ' + (T.length - open().length) + '/' + T.length + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (open().length && open().length < 40 ? '; open: ' + open().map((x) => x.id).join(' ') : '')); };
  phase('first attempts', order);
  // One entry per seed, kit and dispute is enough for new dice; each round is one more death on the same playthroughs.
  let pool = order.filter((e, i) => order.findIndex((x) => x.seed === e.seed && kitOf(x.entry).join() === kitOf(e.entry).join() && disputed(x.entry) === disputed(e.entry)) === i);
  for (let n = 2; n <= 8 && open().length && pool.length; n++) { pool = again(pool); phase('attempt ' + n, pool); }
  const seeds = order.filter((e, i) => order.findIndex((x) => x.seed === e.seed) === i);
  const profiles = PROF.profiles.map((p) => p.name).sort((a, b) => /^full-kit/.test(b) - /^full-kit/.test(a)).flatMap((name) => seeds.map((e) => profileOf(e, name)));
  phase('arrival profiles', profiles);
  // A roll no first attempt of a profile meets: the same profiles after a real Chapter 9 death and CHECKPOINT (new dice).
  let later = profiles;
  for (let n = 2; n <= 8 && open().length && later.length; n++) { later = again(later); phase('arrival profiles, attempt ' + n, later); }
  if (open().length) throw new Error('no review playthrough reaches Chapter 9 target(s): ' + open().map((t) => t.id).join(', '));
  // The walks start on the Chapter 8 front door (its CONTINUE not taken), so a later attempt cannot carry one.
  for (const w of WALKS) for (const list of [order, profiles]) { if (!walks[w.name]) for (const e of list) if ((w.end !== GOOD || disputed(e.entry)) && walkFor(e, w)) break; }
  const noWalk = WALKS.filter((w) => !walks[w.name]).map((w) => w.name);
  if (noWalk.length) throw new Error('no playthrough takes the walk(s) ' + noWalk.join(', '));

  // 4. Starts ---------------------------------------------------------------------------------------------------------------
  const starts = [], NOTE = (e) => 'ARRIVAL PROFILE ' + e.profile.toUpperCase() + ' (one of the walk\'s entries: every earlier flag and item Chapter 9 reads, laid over a genuine Chapter 8 front door before its CONTINUE) · ', PROFILE = 'Chapter 9 from an arrival profile (item or flag no review playthrough carries)';
  for (const w of WALKS) {
    const { e, route } = walks[w.name];
    starts.push({ id: 'ch9-bridge-' + w.name, group: 'Chapter 8 front door -> Chapter 9 (Form 27B-6)', label: 'CH8 FRONT DOOR (' + big(w.name.replace(/-/g, '_')) + ' WALK)', profile: e.profile || undefined,
      note: (e.profile ? NOTE(e) : '') + (disputed(e.entry) ? 'arrival dispute registered' : 'no arrival dispute') + ' · press CONTINUE: the printer (09 HOME, SWEET HOME), then Chapter 9 · carries: ' + (e.exit.inventory.map((i) => story.items[i].name).join(', ') || 'nothing') + ' · walk to ' + ENDING[w.end] + ': ' + route.map(inName).join(' > '),
      route, seed: e.seed, node: CH8 + ':' + e.exit.node, save: Rules.serialize(story, e.exit, { presented: e.exit.transcript.length, points: { checkpoint: e.exitPoints ? e.exitPoints.checkpoint : null, retry: null } }) });
  }
  for (const x of T) {
    const { e, path: p, input } = found[x.id], state = replay(e.entry, p);
    if (!x.hit(state, input, step(state, input))) throw new Error(x.id + ': the search state and the real one differ');
    starts.push({ id: x.id, group: e.profile ? PROFILE : x.group, label: x.label, profile: e.profile || undefined,
      note: (e.profile ? NOTE(e) : '') + 'stands on ' + state.node + '; ' + inName(input) + (x.fatal ? ' is fatal on this playthrough' : ' leads to it') + ' (' + x.note + ') · via ' + e.via,
      next: input, seed: e.seed, node: CH + ':' + state.node, save: Rules.serialize(story, state, { presented: state.transcript.length, points: points(e.entry) }) });
  }
  say('  ch9: ' + starts.length + ' starts (' + starts.filter((s) => s.profile).length + ' from an arrival profile), ' + Math.round((Date.now() - t0) / 1000) + ' s');
  return starts;
};

// Standalone: keep every earlier start, rebuild only Chapter 9's.
if (require.main === module) {
  const ROOT = path.resolve(__dirname, '../..');
  const Rules = require(path.join(ROOT, 'game/js/rules.js'));
  const { story } = require(path.join(ROOT, 'game/content/story.generated.js'));
  const RS = require('./review-starts.js'), R = RS.load();
  if (R.version !== story.version && !process.argv.includes('--dry')) throw new Error('review-starts.generated.js is for content ' + R.version + ', not ' + story.version + ': run build-review-starts.js (the earlier starts are stale)');
  const prior = R.starts.filter((s) => !/^ch9-/.test(s.id));
  const ch9 = module.exports({ story, Rules, prior });
  if (process.argv.includes('--dry')) { for (const s of ch9) console.log(s.id + ' | ' + s.note.slice(0, 260)); return; } // a trial: writes nothing
  RS.write({ story: story.id, version: story.version, starts: prior.concat(ch9) });
  console.log('review starts: ' + prior.length + ' earlier kept, ' + ch9.length + ' Chapter 9');
}
