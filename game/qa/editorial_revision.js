#!/usr/bin/env node
// The final editorial revision in the game (docs/122; storyboard docs/162): what it changed in the built story, and the story
// as it stood before it.
//
//   node game/qa/editorial_revision.js            check the record (exit 1 on any problem)
//   node game/qa/editorial_revision.js --build <storyboard docs/editorial/EDITORIAL_REVISION_162.json>
//
// game/qa/editorial_revision.json names every node, item, popup and flag the revision changed, the approved decisions behind
// each, and the hash of its text now. before() gives the built story with exactly those parts put back as game main 7996ae8
// built them. The chapter suites' older proofs ("identical to game main but the hand-off") run against it, in full. A part
// whose hash is not the recorded one is left as it is, so no later edit can hide behind this record.
//
// The final release artwork corrections (docs/121) are another approved revision of the same build, with a record of their own
// (game/qa/final_release.js). The two do not meet in any node, item or flag. This record is taken, and checked, on the story
// with those corrections undone, so each record names its own changes and nothing of the other's; a suite that needs the
// story as game main built it undoes both: FR.before(REV.before(story)) (docs/124).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const FILE = path.join(__dirname, 'editorial_revision.json');
const BASE = '7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e';
const hash = (v) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
const clone = (v) => JSON.parse(JSON.stringify(v));
const show = (file) => execFileSync('git', ['show', BASE + ':' + file], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
let cache = null;
const baseline = () => { if (!cache) { const b = { module: { exports: {} } }; vm.runInNewContext(show('game/content/story.generated.js'), b); cache = clone(b.module.exports); } return cache; };
const record = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));

// The built story (or any copy of it) with the recorded parts as they were.
function before(story) {
  const rec = record(), was = baseline().story, out = clone(story);
  for (const [at, r] of Object.entries(rec.nodes)) { const [c, n] = at.split(':'), N = out.chapters[c] && out.chapters[c].nodes; if (N && N[n] && hash(N[n]) === r.hash) N[n] = clone(was.chapters[c].nodes[n]); }
  for (const [i, r] of Object.entries(rec.items)) if (out.items[i] && hash(out.items[i]) === r.hash) out.items[i] = clone(was.items[i]);
  for (const f of Object.keys(rec.flags)) if (out.initialState.flags[f] === false) delete out.initialState.flags[f];
  return out;
}
// A projected story/ file as it was; its text now must be the recorded one.
function fileBefore(rel) {
  const r = record().files[rel], now = fs.readFileSync(path.join(ROOT, rel));
  return r && crypto.createHash('sha256').update(now).digest('hex') === r.sha256 ? show(rel) : now.toString('utf8');
}

function check() {
  const { story: built, build } = require(path.join(ROOT, 'game/content/story.generated.js')), rec = record(), was = baseline(), out = [];
  const story = require('./final_release.js').before(built); // it throws unless the artwork corrections are exactly the recorded ones
  const ok = (c, m, d) => out.push({ ok: !!c, m, d });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(build.contentHash.slice(0, 12) === rec.content, 'the build is content ' + rec.content, build.contentHash.slice(0, 12));
  ok(was.build.contentHash.slice(0, 12) === rec.base.content, 'game main ' + BASE.slice(0, 7) + ' is content ' + rec.base.content);
  const now = Object.entries(story.chapters).flatMap(([c, x]) => Object.keys(x.nodes).map((n) => c + ':' + n)), then = Object.entries(was.story.chapters).flatMap(([c, x]) => Object.keys(x.nodes).map((n) => c + ':' + n));
  ok(now.length === 954 && same(now, then), 'the same 954 nodes, in the same order', now.length);
  const node = (s, at) => s.chapters[at.split(':')[0]].nodes[at.split(':')[1]];
  const changed = now.filter((at) => !same(node(story, at), node(was.story, at)));
  ok(same(changed, Object.keys(rec.nodes)) && changed.every((at) => rec.nodes[at].hash === hash(node(story, at)) && rec.nodes[at].ids.length), 'exactly the ' + Object.keys(rec.nodes).length + ' recorded nodes changed, each for a named decision', changed.filter((at) => !rec.nodes[at]));
  const b = clone(before(story)), w = clone(was.story); delete b.version; delete w.version;
  const diff = Object.keys(w).filter((k) => !same(b[k], w[k])); // key order of the flags aside
  if (diff.includes('initialState') && same(Object.entries(b.initialState.flags).sort(), Object.entries(w.initialState.flags).sort()) && same({ ...b.initialState, flags: 0 }, { ...w.initialState, flags: 0 })) diff.splice(diff.indexOf('initialState'), 1);
  ok(!diff.length && same(Object.keys(b), Object.keys(w)), 'with the recorded parts put back, the whole story is game main\'s: art, cast, items, files, endings and settings', diff);
  const acts = (n) => [...n.choices.map((c) => ['card', c.id, c]), ...['show', 'use'].flatMap((v) => Object.entries(n[v] || {}).map(([i, e]) => [v, i, e]))];
  const checks = (s) => Object.entries(s.chapters).flatMap(([c, x]) => Object.entries(x.nodes).flatMap(([n, y]) => acts(y).filter((a) => a[2].check).map((a) => [c + ':' + n + '/' + a[0] + ':' + a[1], a[2].check, a[2].pass.to, a[2].fail.to, a[2].if || null])));
  const c1 = checks(story), c0 = checks(was.story);
  ok(same(c1, c0), 'every dice check is unchanged: ids, sides, need, modifiers, conditions and both destinations (' + c1.length + ')', c1.filter((x, i) => !same(x, c0[i])).slice(0, 3));
  const fxOf = (e) => (Array.isArray(e) ? e : e ? [e] : []);
  const stock = (s) => { const l = []; Object.entries(s.chapters).forEach(([c, x]) => Object.entries(x.nodes).forEach(([n, y]) => { const add = (w2, fx) => fxOf(fx).forEach((e) => ['give', 'take', 'mark'].forEach((k) => { if (e[k]) l.push([c + ':' + n, w2, k, e[k], e.if || null]); })); add('arrive', y.effects); acts(y).forEach((a) => { add(a[0] + ':' + a[1], a[2].effects); ['pass', 'fail'].forEach((k) => a[2][k] && add(a[0] + ':' + a[1] + ' ' + k, a[2][k].effects)); }); })); return l; };
  ok(same(stock(story), stock(was.story)), 'every item given, taken or marked is unchanged, with its condition', null);
  const cards = (s) => new Set(Object.entries(s.chapters).flatMap(([c, x]) => Object.entries(x.nodes).flatMap(([n, y]) => acts(y).map((a) => c + ':' + n + '/' + a[0] + ':' + a[1])))), k1 = cards(story), k0 = cards(was.story);
  ok([...k0].every((k) => k1.has(k)) && same([...k1].filter((k) => !k0.has(k)).sort(), Object.keys(rec.cards).sort()), 'no card or gesture was removed; the ' + Object.keys(rec.cards).length + ' added are the recorded ones', [...k1].filter((k) => !k0.has(k)));
  const f1 = story.initialState.flags, f0 = was.story.initialState.flags;
  ok(Object.keys(f0).every((f) => same(f0[f], f1[f])) && same(Object.keys(f1).filter((f) => !(f in f0)).sort(), Object.keys(rec.flags).sort()) && Object.keys(rec.flags).every((f) => f1[f] === false), 'no flag was removed; the ' + Object.keys(rec.flags).length + ' added start false', null);
  const all = JSON.stringify(story);
  ok(!/END CHAPTER|CHAPTER \d COMPLETE/.test(all) && !/EXPIRATION: 19\d\d|EXPIRED? 19\d\d/.test(all), 'no chapter label and no kit year is left in the story', null);
  return out;
}

function build(from) {
  const sb = JSON.parse(fs.readFileSync(from, 'utf8')), { story: built, build: b } = require(path.join(ROOT, 'game/content/story.generated.js')), was = baseline();
  const story = require('./final_release.js').before(built);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), ids = {};
  Object.entries(sb.files).forEach(([f, r]) => { const c = f.replace(/^.*\/(prologue-00|chapter-0\d).*$/, '$1'); Object.entries(r.nodes || {}).forEach(([n, i]) => { ids[c + ':' + n] = i; }); });
  const rec = { about: 'GENERATED by game/qa/editorial_revision.js --build (docs/122). The parts of the built story the final editorial revision changed, with the approved decisions behind each.', package: sb.package.commit, base: { game: BASE, content: was.build.contentHash.slice(0, 12) }, content: b.contentHash.slice(0, 12), nodes: {}, cards: {}, items: {}, flags: {}, files: {} };
  for (const [c, x] of Object.entries(story.chapters)) for (const [n, y] of Object.entries(x.nodes)) {
    const o = was.story.chapters[c].nodes[n], at = c + ':' + n;
    if (same(o, y)) continue;
    if (!ids[at]) throw new Error(at + ': no approved decision');
    rec.nodes[at] = { ids: ids[at], hash: hash(y) };
    y.choices.filter((k) => !o.choices.some((z) => z.id === k.id)).forEach((k) => { rec.cards[at + '/card:' + k.id] = ids[at]; });
  }
  for (const i of Object.keys(story.items)) if (!same(story.items[i], was.story.items[i])) rec.items[i] = { ids: sb.files['story/items.draft.json'].decisions, hash: hash(story.items[i]) };
  Object.keys(story.initialState.flags).filter((f) => !(f in was.story.initialState.flags)).sort().forEach((f) => { rec.flags[f] = Object.keys(rec.nodes).filter((at) => JSON.stringify(story.chapters[at.split(':')[0]].nodes[at.split(':')[1]]).includes('"' + f + '"')); });
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'story/canon.lock.json'), 'utf8'));
  for (const f of Object.keys(sb.files)) { const now = fs.readFileSync(path.join(ROOT, f)); rec.files[f] = { sha256: crypto.createHash('sha256').update(now).digest('hex') }; if (lock.files[f] && lock.files[f].sha256 !== rec.files[f].sha256) throw new Error(f + ' is not the pinned projection'); }
  fs.writeFileSync(FILE, JSON.stringify(rec, null, 1) + '\n');
}

module.exports = { before, fileBefore, record, baseline, BASE };
if (require.main === module) {
  const i = process.argv.indexOf('--build');
  if (i !== -1) build(process.argv[i + 1]);
  const r = check(), bad = r.filter((x) => !x.ok);
  r.forEach((x) => console.log((x.ok ? 'PASS ' : 'FAIL ') + x.m + (x.ok ? '' : ' ' + JSON.stringify(x.d))));
  console.log('Editorial revision: ' + (r.length - bad.length) + '/' + r.length + ' passed');
  process.exitCode = bad.length ? 1 : 0;
}
