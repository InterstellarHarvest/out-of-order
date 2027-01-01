#!/usr/bin/env node
// The build channel (docs/135, FR85), in seconds: no case walks the whole story.
//   1. artifact   the checked-in game is what game/qa/expected-channel.json requires, and would fail the other requirement
//   2. expected   a missing, unknown or misspelled requirement fails; wrong build records are caught
//   3. rejects    drafts cannot be promoted: copies of the real story with the statuses written here, whatever the real ones are
//   4. approved   the small fixture passes as an approved build; only its status, never its content, changed
// Part of validate_final_release.js (every content run) and validate_story_import.js. Alone:
//   node game/qa/validate_release_channel.js                      as in the gate
//   node game/qa/validate_release_channel.js --require approved   only 1., against the channel named: what a release must pass
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const E = require('./expected_channel.js');
const ROOT = path.resolve(__dirname, '../..'), STORY = path.join(ROOT, 'story'), FIXTURE = path.join(__dirname, 'fixtures/story-import'), MANIFEST = 'storyboard-manifest.json';
const real = () => require('../content/story.generated.js');
const manifest = () => JSON.parse(fs.readFileSync(path.join(STORY, MANIFEST), 'utf8'));
const artifact = (channel) => E.buildProblems(channel, real().build).concat(E.identityProblems(real(), manifest()));

function run(check) {
  const { build } = require(path.join(ROOT, 'tools/story-import/import.js'));
  const temps = [], has = (l, re) => l.some((e) => re.test(e)), IDS = E.IDENTITY.chapters.map((c) => c.id);
  // A throwaway copy of a story folder: `statuses`, one for each chapter, then any other edits.
  const copy = (from, statuses, edits = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cyoa-channel-')); temps.push(dir); fs.cpSync(from, dir, { recursive: true });
    for (const [f, fn] of Object.entries({ [MANIFEST]: (j) => { j.chapters.forEach((c, i) => { c.status = typeof statuses === 'string' ? statuses : statuses[i]; }); }, ...edits })) { const p = path.join(dir, f), j = JSON.parse(fs.readFileSync(p, 'utf8')); fn(j); fs.writeFileSync(p, JSON.stringify(j, null, 2)); }
    return dir;
  };
  const approve = (from, statuses, edits) => build({ from: copy(from, statuses, edits), mode: 'approved' });
  try {
    // 1. The real game.
    const want = E.expected(), other = E.CHANNELS.find((c) => c !== want);
    const now = artifact(want);
    check('artifact', 'the checked-in game is the ' + want + ' build game/qa/expected-channel.json requires: channel, statuses, story, hash, version, chapters', now.length === 0, now);
    check('artifact', 'the same game would fail if ' + other + ' were required', has(E.buildProblems(other, real().build), new RegExp('the build is ' + want + ', ' + other + ' is required')));

    // 2. The requirement itself, and wrong build records.
    const bad = (text) => { const f = path.join(os.tmpdir(), 'cyoa-expected-' + process.pid + '.json'); try { if (text !== null) fs.writeFileSync(f, text); E.expected(f); return false; } catch (e) { return /expected channel/.test(e.message); } finally { fs.rmSync(f, { force: true }); } };
    for (const [name, text] of [['no file', null], ['not JSON', '{'], ['no channel', '{}'], ['an empty channel', '{"channel":""}'], ['an unknown channel', '{"channel":"release"}'], ['another case', '{"channel":"Approved"}'], ['a list', '{"channel":["approved"]}']]) check('expected', name + ' is refused, never a default', bad(text));
    const rec = (channel, statuses, x) => ({ channel, chapters: statuses.map((status, i) => ({ id: 'c' + i, title: 'C' + i, status })), draftStops: [], art: [], ...x }), OK = ['approved', 'approved'], caught = (name, channel, b, re) => { const p = E.buildProblems(channel, b); check('expected', name, has(p, re), p); };
    check('expected', 'a preview record passes as a preview, its chapters draft or approved; an approved one passes as approved', [rec('preview', ['draft', 'draft']), rec('preview', OK)].every((b) => !E.buildProblems('preview', b).length) && !E.buildProblems('approved', rec('approved', OK)).length);
    caught('a preview supplied for release is caught, even with every chapter approved', 'approved', rec('preview', OK), /the build is preview, approved is required/);
    caught('an approved build supplied as a preview is caught', 'preview', rec('approved', OK), /the build is approved, preview is required/);
    caught('an approved channel over one draft chapter is caught', 'approved', rec('approved', ['approved', 'draft']), /chapter c1 is draft/);
    caught('a build with no channel is caught', 'approved', rec(undefined, OK), /no known channel/); caught('a build with an unknown channel is caught', 'preview', rec('beta', OK), /no known channel/);
    caught('no build record is caught', 'approved', undefined, /no build record/); caught('no chapters are caught', 'approved', rec('approved', []), /lists no chapters/);
    caught('a chapter with no status is caught', 'preview', rec('preview', ['draft', undefined]), /no known status/);
    caught('a draft stop in an approved build is caught', 'approved', rec('approved', OK, { draftStops: ['c0:x'] }), /draft stops: c0:x/); caught('a build that does not list its draft stops is caught', 'approved', rec('approved', OK, { draftStops: undefined }), /does not say/);
    caught('art bound pending integration in an approved build is caught', 'approved', rec('approved', OK, { art: [{ binding: 'x' }] }), /pending integration/);
    const moved = (fn) => { const g = { story: real().story, build: { ...real().build } }, m = manifest(); fn(g, m); return E.identityProblems(g, m); };
    check('expected', 'a changed hash, version, title or chapter order of the real game is caught, and a build whose statuses are not the manifest\'s', has(moved((g) => { g.build.contentHash = 'f'.repeat(64); }), /content hash/) && has(moved((g) => { g.build.version++; }), /version/) && has(moved((g) => { g.build.chapters = g.build.chapters.slice().reverse(); }), /chapters of the build/)
      && has(moved((g, m) => { m.chapters[3].title += '!'; }), /chapters of the manifest/) && has(moved((g, m) => { m.chapters[3].status = m.chapters[3].status === 'draft' ? 'approved' : 'draft'; }), /statuses of the build/));

    // 3. Drafts cannot be promoted. 0 to 9 chapters approved in order: exactly the rest are refused, and nothing else is.
    const H = [E.IDENTITY.contentHash, E.IDENTITY.version], refused = (b) => b.report.errors.map((e) => (/chapter (\S+) is marked "draft"/.exec(e) || [0, e])[1]);
    for (let n = 0; n < IDS.length; n++) {
      const b = approve(STORY, IDS.map((_, i) => (i < n ? 'approved' : 'draft')));
      check('rejects', (n ? 'the first ' + n + ' chapter(s) approved' : 'every chapter a draft') + ': an approved build is refused for exactly the ' + (IDS.length - n) + ' drafts, ' + IDS[n] + ' first, and for no missing artwork; no text comes out', !b.ok && b.text === null && JSON.stringify(refused(b)) === JSON.stringify(IDS.slice(n)), b.report.errors);
      check('rejects', n + ' approved: the real story keeps its content hash and version', JSON.stringify([b.report.contentHash, b.report.version]) === JSON.stringify(H), [b.report.contentHash, b.report.version]);
    }
    const mixed = approve(STORY, IDS.map((_, i) => (i % 2 ? 'draft' : 'approved')));
    check('rejects', 'statuses mixed out of order: exactly the drafts are refused', !mixed.ok && JSON.stringify(refused(mixed)) === JSON.stringify(IDS.filter((_, i) => i % 2)), mixed.report.errors);
    const only = (name, file, fn, re) => { const b = approve(STORY, 'approved', { [file]: fn }); check('rejects', 'every chapter approved: ' + name + ' still refuses it, and nothing else does', !b.ok && b.report.errors.length > 0 && b.report.errors.every((e) => re.test(e)), b.report.errors.slice(0, 4)); };
    only('one scene without artwork', 'artwork.draft.json', (j) => { j.scenes['biology_park/formal_entrance'].assetPath = null; }, /biology_park\/formal_entrance.*missing required artwork/);
    only('one unfinished node (DRAFT STOP)', 'chapters/chapter-01.draft.json', (j) => { j.nodes.house_arrival.choices = []; }, /house_arrival.*has no choices and is not an ending/);

    // 4. The fixture, really built both ways.
    const draft = build({ from: copy(FIXTURE, 'draft') }), ready = build({ from: copy(FIXTURE, 'approved') }), done = approve(FIXTURE, 'approved');
    check('approved', 'the fixture builds as an approved build: channel approved, its chapters approved, no draft stop', done.ok && !E.buildProblems('approved', done.meta).length && E.buildProblems('preview', done.meta).length > 0, done.report.errors);
    check('approved', 'a default build of approved chapters is still a preview, and is caught if supplied for release', ready.ok && !E.buildProblems('preview', ready.meta).length && has(E.buildProblems('approved', ready.meta), /approved is required/));
    const mix = approve(FIXTURE, ['approved', 'draft']);
    check('approved', 'one draft chapter refuses the fixture', !mix.ok && mix.text === null && has(mix.report.errors, /fx-two is marked "draft"/) && mix.report.errors.length === 1, mix.report.errors);
    const stop = { 'chapters/fx-two.json': (j) => { j.nodes.gate = { ...j.nodes.gate, choices: [] }; delete j.nodes.gate.end; } }, stopped = build({ from: copy(FIXTURE, 'approved', stop) }), held = approve(FIXTURE, 'approved', stop);
    check('approved', 'an unfinished node is a draft stop in a preview and an error in an approved build', stopped.ok && stopped.meta.draftStops.length === 1 && !held.ok && has(held.report.errors, /not an ending/), [stopped.report.errors, held.report.errors]);
    const id = (b) => JSON.stringify([b.story, b.meta.contentHash, b.meta.version]);
    check('approved', 'status and channel change neither the story, its content hash nor its save version', id(draft) === id(ready) && id(ready) === id(done) && JSON.stringify(draft.meta.chapters) !== JSON.stringify(done.meta.chapters));
    const words = build({ from: copy(FIXTURE, 'approved', { 'chapters/fx-two.json': (j) => { j.nodes.gate.text = 'Other words.'; } }) });
    check('approved', 'one changed sentence changes the hash and the version', words.ok && words.meta.contentHash !== done.meta.contentHash && words.meta.version !== done.meta.version);
    const Rules = require(path.join(ROOT, 'game/js/rules.js')), st = Rules.step(draft.story, Rules.begin(draft.story, { seed: 'qa' }).state, { choice: 'examine_panel' }).state, saved = Rules.serialize(draft.story, st, {}), back = Rules.restore(done.story, saved), was = Rules.restore(draft.story, saved);
    check('approved', 'a save made in the preview opens in the approved build exactly as in the preview', !!back.state && JSON.stringify(back) === JSON.stringify(was) && back.state.node === 'panel', back);
  } finally { temps.forEach((d) => fs.rmSync(d, { recursive: true, force: true })); }
}

module.exports = { run, artifact };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--require' || !E.CHANNELS.includes(args[1]))) { console.log('usage: validate_release_channel.js [--require preview|approved]'); process.exit(2); }
  let pass = 0, fail = 0;
  const check = (g, name, ok, detail) => { if (ok) pass++; else { fail++; console.log('FAIL [' + g + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700))); } };
  if (args.length) { const p = artifact(args[1]); check('artifact', 'the checked-in game passes as ' + args[1], !p.length, p); } else run(check);
  console.log('Build channel (docs/135), ' + (args.length ? 'required by --require: ' + args[1] : 'required by expected-channel.json: ' + E.expected()) + '. The game is ' + real().build.channel + '. ' + pass + '/' + (pass + fail) + ' passed');
  process.exitCode = fail ? 1 : 0;
}
