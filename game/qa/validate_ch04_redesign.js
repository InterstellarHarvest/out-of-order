#!/usr/bin/env node
// Chapter 4 approved main-scene artwork redesign (game issue #32, docs/108). Node only.
//
//   1. intake     the 30 approved native frames: byte-identical to the storyboard integration receipt (public
//                 CYOA-storyboard 2c0ebc4, docs/chapter-04/art-regeneration/completion/; copied here byte for byte as
//                 docs/108_ch04_storyboard_integration_receipt_20261201.json), git blob, size, decoded 314x206, opaque
//   2. legacy     every file under art/ at game main f8bb064 is still byte-identical (the integration only adds);
//                 every superseded game-owned reference stays installed, declared unbound, at its approved bytes
//   3. registry   the pinned projection registers exactly the receipt's 30 states (24 bound to its 109 nodes, 6 unbound
//                 bases), base records unchanged. Status follows the published game report (storyboard PR #86, game main
//                 d108834): the 24 bound states integrated, the 6 unbound bases approved (never integrated: no node shows them)
//   4. build      the built story binds the 24 states at the receipt's nodes; the 6 unbound bases are not in the build
//   4b. continuity owner approval 2026-12-02 (storyboard PR #85, receipt docs/108_ch04_continuity_owner_approval_receipt_
//                 20261202.json): 6 continuity frames shown through the same game-owned lobby / Lot 61 / boiler states
//                 (earlier frames installed, unbound as superseded), 4 quiet aliases selected at their 6 nodes; after the
//                 game report the 4 aliases are integrated and the 6 continuity frames stay approved (game-owned references)
//   5. dispatch   every Chapter 4 node of the 16 redesigned scenes, at every beat phase: the effective scene image
//                 (game-owned beat state, else canonical node state, else the base, as js/story-flow.js applyArt) is
//                 the receipt's frame, except the designed beat timings and the 6 continuity frames of the preserved
//                 game-owned states; no old base or earlier state image is ever shown; no actor frame leaks to a node
//                 outside its receipt nodes; each reused scene shows its quiet alias at every node
//   6. routes     real playthroughs (tools/review, real dice) reach every redesigned moment: settled and pre-beat art
//   7. unchanged  narrative (but the one approved florist phrase), items, cast, portraits, Focus A, INSPECT, deaths and
//                 the other surfaces' dispatch (but the continuity frames) are exactly game main f8bb064's; the
//                 playable scope is still Prologue + Chapters 1-4 (no Chapter 5)
//   8. saves      real saves written by game main f8bb064 migrate into this build and show the expected art
// Writes game/qa/ch04_redesign_results.json. Exit code 1 on any failure.
'use strict';
const fs = require('fs');
const path = require('path');
const Layout = require('./art_layout.js'); // docs/118: earlier builds and receipts name the paths before the art/ move
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const { story, build } = require('../content/story.generated.js');

const results = [];
function check(group, name, ok, detail) {
  results.push({ group, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 900)));
}
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const gitBlob = (b) => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hashOf = (o) => sha256(Buffer.from(JSON.stringify(o)));

// Pins. Never edit to make a test pass.
const REDESIGN_STORYBOARD = '2c0ebc4b276398765db4226e50f575c4f4e6c2e4'; // storyboard PR #60 merge: the 30-frame receipt
const RECEIPT_FILE = 'docs/108_ch04_storyboard_integration_receipt_20261201.json';
const RECEIPT_BLOB = 'f65b791aa037d0b4a44192d4dbfa054efbe1a10c'; // its blob at REDESIGN_STORYBOARD
// Owner continuity approval 2026-12-02 (storyboard PR #85): 6 continuity frames + 4 quiet aliases + one wording change.
const CONT_STORYBOARD = '5f6c255ed9e7b56e6d3a03a9d404de03568b9a79'; // the PR #85 merge: the approval and the continuity references' source
const CONT_RECEIPT_FILE = 'docs/108_ch04_continuity_owner_approval_receipt_20261202.json';
const CONT_RECEIPT_BLOB = '69eb3837bf95426c0ee29e0bd583bd5c61316c5a'; // OWNER_APPROVAL_RECEIPT.json at CONT_STORYBOARD (and unchanged since)
// Reconciliation (storyboard PR #86): game main d108834 (the PR #33 merge) published by sync.js publish; the merge is the pin.
const STORYBOARD = '8beb057000abe11f890fa5843c1e08ed1259dbf8'; // storyboard main, the PR #86 merge (the Chapter 4 reconciliation)
const CH5_STORYBOARD = '565fcb7054552d110f9fc0328f3bf51099c4b136'; // the 1.0.0 rehearsal: LOCAL storyboard branch release/1.0.0-storyboard-rehearsal-20261231, ten chapter statuses on top of db9718d and nothing else; not published, re-pin to the published commit (docs/136). Before it, the pinned projection: the combined final release candidate (storyboard review branch integration/final-release-combined-20261231 db9718d, not published; docs/124): the final release artwork (docs/121, reviewed alone at 78e3bfb), the final editorial revision (docs/122, reviewed alone at 62e8715) and the two corrections of 2026-12-31; re-pin to storyboard main after its merge; before it: storyboard main fa13b6e, the merge of PR #106, the Chapter 9 art reconciliation (docs/119 section 13); before it: storyboard main d2776ee, the merge of PR #105 (story/ as 9a4186e of its branch); before the merge: storyboard integration/ch09-gameplay-20261229 9a4186e (the Chapter 9 activation and its one sign paragraph, game docs/119; the last commit that changes story/); before it: storyboard main 28b984b, the merge of PR #102: art filed by chapter and location (docs/118); before it: storyboard main 487209e, the merge of PR #101 (the Chapter 8 art reconciliation, docs/117 section 13; story/ as 8c953a4) onto 4e59bec; before it: storyboard main 4e59bec, the merge of PR #100 (Chapter 8; story/ as 20586a4) onto eb54baf; before it: storyboard integration/ch08-gameplay-20261227 20586a4 (Chapter 8's sign paragraphs, blank lines only; draft, not merged); before it: 6803174 there (the Chapter 8 activation and art registration, game docs/117; draft, not merged); before it: storyboard main b9d4a8e, the merge of PR #98 (the Chapter 7 art reconciliation, docs/116 section 14) onto 424c22a; before it: storyboard main 424c22a, the merge of PR #97 (the Chapter 7 activation and art registration, game docs/116; story/ as fb7c632) onto dea106f; before it: storyboard integration/ch07-gameplay-20261219 fb7c632 (draft); before it: storyboard main e295e85, storyboard main e295e85, the merge of PR #95 (the Chapter 6 inventory art reconciliation, docs/115 section 9) onto 8c1546b, the merge of PR #94 (the Chapter 6 inventory enhancement with its owner-approved art, option B flag-only gates; docs/115; storyboard docs/157) onto main a89eb9b; before it: storyboard main a89eb9b, the merge of PR #93 (the Chapter 6 art reconciliation, docs/114 section 14) onto af6aeb9, the merge of PR #92 (the Chapter 6 activation, docs/114; storyboard docs/156) onto main 5e99640 (which contains 6ed9d51, the Chapter 5 final title, and 290721f, the #88 reconciliation); moves at re-pin
// The classification the published game report fixes: shown by node selection = integrated (24 redesign states + 4 quiet
// aliases); never node-selected = approved (6 unbound bases + 6 continuity frames, the latter shown only as game-owned references).
const INTEGRATED = 28, APPROVED = 12;
const statusFor = (selected) => (selected ? 'integrated' : 'approved');
const FLORIST = { node: 'entry_attendant_honest_end', old: 'a man carrying an enormous flower arrangement', next: 'someone carrying an enormous flower arrangement' };
// Game main f8bb064 (before this integration): the narrative and every surface this integration must not touch.
const MAIN_NARRATIVE = '18c0a12456651d4c5362c7dc391feddc370310d6e906f8e172c67a780d0b9922';
const MAIN_OTHER_ASSETS = 'a40fb6a91332e6039e1a4dfabb7cde7e658ee1ae9922b03382c2bec594571e15';
const MAIN_SCENE_STATES = '8238dd62564cfdc9f6d74d8be896ee3eef1197642779da1486d2b43a43c320e5';
const MAIN_KEPT_ART_STATES = '85da8e02ca4e60ca4d669ef120f310edfef541e98c5970e91a791da9998392b6'; // all but the 3 reconciled scene keys

const FR = require('./final_release.js'); // docs/121: FR50 corrected the bridal lavatory frame (the shells) at its path
const R = Layout.relocate(J(RECEIPT_FILE));
R.frames = R.frames.map((f) => ({ ...f, sha256: FR.sha(f.path, f.sha256), gitBlobSha: FR.gitBlob(f.path, f.gitBlobSha), bytes: FR.byPath.has(f.path) ? FR.byPath.get(f.path).bytes : f.bytes }));
const CR = Layout.relocate(J(CONT_RECEIPT_FILE));
const C4 = 'chapter-04:';
const REDESIGNED = [...new Set(R.frames.map((f) => f.scene))];
const frameOf = (scene, st) => R.frames.find((f) => f.scene === 'grand_bellevue/' + scene && f.stateId === 'redesign_20261201_' + st);
const P = (scene, st) => frameOf(scene, st).path;

// The designed beat timings (docs/108 section 4): within one node, which approved frame shows before and from the beat.
// Everywhere else the receipt's node-level frame is the effective image for the whole node.
const TIMED = [
  { node: 'hotel_restroom_plumber', beat: 'A violent jet of water erupts', before: P('restroom', 'contained'), from: P('restroom', 'active_jet') },
  { node: 'hotel_stall_lot_claimed', beat: 'Something shifts overhead.', before: P('restroom', 'contained'), from: P('restroom', 'crane') },
  { node: 'hotel_wheel_return', beat: 'One turn. A second.', before: P('restroom', 'active_jet'), from: P('restroom', 'contained') },
  { node: 'hotel_key_master_cabinet', beat: 'Inside is a single large red lever.', before: P('restroom', 'active_jet'), from: P('restroom', 'contained') },
  { node: 'hotel_staff_lavatory_move_boxes', beat: 'She begins removing boxes.', before: P('staff_lavatory', 'base'), from: P('staff_lavatory', 'sold') },
  { node: 'hotel_staff_lavatory_temporary_use_permit', beat: 'She places her clipboard on the toilet seat.', before: P('staff_lavatory', 'sold'), from: P('staff_lavatory', 'permit') }
];
// The six game-owned lobby / Lot 61 / boiler states (game issue #32 step 4) keep their authored ids, nodes, beats and
// after-rules. Since the owner continuity approval (docs/108 section 12) they show the approved continuity frames drawn
// on the redesigned lobby and boiler room; the earlier frames on the OLD backgrounds stay installed, never shown.
const PRESERVED = Object.fromEntries(CR.conditional.map((e) => [e.assetPath, 'approved continuity ' + e.id.replace(/_/g, ' ')]));
const OLD_PRESERVED = {
  lobby_doors_removed: 'art/scenes/Ch4_something_old_something_sold/lobby/lobby_doors_removed.png',
  lot61_open: 'art/scenes/Ch4_something_old_something_sold/lobby/lot61_open.png',
  lot61_packed: 'art/scenes/Ch4_something_old_something_sold/lobby/lot61_packed.png',
  boiler_relieved: 'art/scenes/Ch4_something_old_something_sold/boiler_room/boiler_relieved.png',
  boiler_inspection_hold: 'art/scenes/Ch4_something_old_something_sold/boiler_room/boiler_inspection_hold.png',
  boiler_staff_access: 'art/scenes/Ch4_something_old_something_sold/boiler_room/boiler_staff_access.png'
};
const CONT = (id) => CR.conditional.find((e) => e.id === id).assetPath;
const ALIAS = Object.fromEntries(CR.aliases.map((a) => [a.alias, a])); // reused scene id (no prefix) -> alias record
const ALIAS_SCENES = CR.aliases.map((a) => 'grand_bellevue/' + a.alias);
const SUPERSEDED = ['restroom_active_leak', 'restroom_contained', 'restroom_flood_onset', 'restroom_stall_lifting', 'staff_lavatory_cleared', 'staff_lavatory_permit', 'public_corridor_flood'];

// A PNG decoder for 8-bit non-interlaced RGB, palette (PLTE + optional tRNS) and RGBA: the opacity contract needs pixels.
function decodePng(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), depth = buf[24], ct = buf[25], interlace = buf[28];
  if (depth !== 8 || interlace !== 0 || [2, 3, 6].indexOf(ct) === -1) return { w, h, ct, unsupported: true };
  const idat = [];
  let trns = null, plte = null;
  for (let o = 8; o < buf.length;) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IDAT') idat.push(data); else if (type === 'tRNS') trns = data; else if (type === 'PLTE') plte = data;
    o += 12 + len;
  }
  let raw;
  try { raw = zlib.inflateSync(Buffer.concat(idat)); } catch (e) { return { w, h, ct, error: 'corrupt image data: ' + e.message }; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1, stride = w * bpp, px = Buffer.alloc(h * stride);
  if (raw.length !== h * (stride + 1)) return { w, h, ct, error: 'truncated image data' };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      px[y * stride + x] = (line[x] + pred) & 255;
    }
  }
  const alpha = new Set();
  if (ct === 6) for (let i = 3; i < px.length; i += 4) alpha.add(px[i]);
  else if (ct === 3) { for (let i = 0; i < px.length; i++) { if (!plte || px[i] * 3 >= plte.length) return { w, h, ct, error: 'palette index out of range' }; alpha.add(trns && px[i] < trns.length ? trns[px[i]] : 255); } }
  else alpha.add(trns ? -1 : 255); // an RGB tRNS colour key is not opaque by contract
  return { w, h, ct, alpha: [...alpha].sort((x, y) => x - y) };
}

// 1. Intake ----------------------------------------------------------------------------------------
const rb = fs.readFileSync(path.join(ROOT, RECEIPT_FILE));
check('intake', 'the receipt is the storyboard file byte for byte (git blob ' + RECEIPT_BLOB.slice(0, 12) + ' at ' + REDESIGN_STORYBOARD.slice(0, 7) + ')', gitBlob(rb) === RECEIPT_BLOB, gitBlob(rb));
check('intake', 'the receipt pins 30 frames (16 scenes), 109 authored nodes, 6 unbound', R.frames.length === 30 && REDESIGNED.length === 16
  && R.counts.selectedFrames === 30 && R.counts.authoredNodesMapped === 109 && R.counts.unboundFrames === 6
  && R.frames.reduce((n, f) => n + f.nodes.length, 0) === 109 && R.frames.filter((f) => !f.nodes.length).length === 6);
const allNodes = R.frames.flatMap((f) => f.nodes);
check('intake', 'no node is mapped to two frames', new Set(allNodes).size === allNodes.length);
for (const f of R.frames) {
  const file = path.join(ROOT, f.path);
  if (!fs.existsSync(file)) { check('intake', f.path + ' installed', false); continue; }
  const b = fs.readFileSync(file), png = decodePng(b);
  check('intake', f.path + ': exact approved bytes (SHA-256 ' + f.sha256.slice(0, 12) + ', git blob, ' + f.bytes + ' bytes)', sha256(b) === f.sha256 && gitBlob(b) === f.gitBlobSha && b.length === f.bytes, { sha: sha256(b) });
  check('intake', f.path + ': native 314x206, fully opaque, decodes whole', !png.error && !png.unsupported && png.w === 314 && png.h === 206 && same(png.alpha, [255]), png);
  check('intake', f.path + ': installed at the registered game path (in the Chapter 4 scene folder, no source/originals/review)',
    /^art\/scenes\/Ch4_something_old_something_sold\/[a-z_]+\/[a-z_]+_redesign_20261201_[a-z_]+\.png$/.test(f.path) && f.key === 'scenes:' + f.scene + '#states:' + f.stateId);
}

// 2. Legacy preserved ------------------------------------------------------------------------------
const MAIN_ART = J('game/qa/fixtures/ch04_redesign_main_art_blobs.json');
// docs/118 rewrote the image paths inside the provenance files and nothing else: with the paths put back, each is main's byte for byte.
const asBefore = (p) => { const b = fs.readFileSync(path.join(ROOT, p)); return /\.json$/.test(p) ? Buffer.from(Layout.beforeText(b.toString('utf8'))) : b; };
const changed = Object.entries(MAIN_ART.files).map(([p, blob]) => [Layout.now(p), blob]).filter(([p, blob]) => !fs.existsSync(path.join(ROOT, p)) || gitBlob(asBefore(p)) !== FR.gitBlob(p, blob)).map(([p]) => p);
check('legacy', 'all ' + Object.keys(MAIN_ART.files).length + ' files under art/ at game main f8bb064 are present and byte-identical, apart from the reconciled dispatch file (and at their corrected bytes where docs/121 corrected them)',
  same(changed, ['art/grand_bellevue.conditional-art.json']), changed);
const COND = J('art/grand_bellevue.conditional-art.json');
const refById = Object.fromEntries(COND.references.map((r) => [r.id, r]));
for (const id of SUPERSEDED) {
  const r = refById[id];
  const b = r && fs.existsSync(path.join(ROOT, r.path)) ? fs.readFileSync(path.join(ROOT, r.path)) : null;
  check('legacy', 'superseded reference ' + id + ': still installed at its approved bytes, declared unbound with its replacement named', !!b && sha256(b) === r.sha256 && gitBlob(b) === r.gitBlob
    && typeof r.unbound === 'string' && /superseded by the approved redesign scenes:grand_bellevue\/[a-z_]+#states:redesign_20261201_[a-z_]+ \(game issue #32\)/.test(r.unbound), r && r.unbound);
}
const NEWREFS = COND.references.filter((r) => /_redesign_/.test(r.id));
check('legacy', 'the game-owned beat states reference only approved redesign frames, at the receipt\'s bytes and storyboard source', NEWREFS.length === 4 && NEWREFS.every((r) => {
  const f = R.frames.find((x) => x.path === r.path);
  return f && r.sha256 === f.sha256 && r.gitBlob === f.gitBlobSha && r.source.revision === REDESIGN_STORYBOARD && Layout.now(r.source.path.replace(/^assets\/selected\//, '')) === f.path && r.source.record === f.key && r.surface === 'scene' && r.base === f.scene;
}), NEWREFS.map((r) => r.id));
// One file, two keys (game/qa/validate_assets.js EF-A1, re-timed-state exception): each beat reference is the very file of the
// one canonical state its source names, in the same scene, and the build emits that state too (nothing installed twice).
{
  const SS = require(path.join(ROOT, 'game/content/story.generated.js')).story.assets.sceneStates || {};
  check('legacy', 'each beat reference shares its file with exactly the canonical state it names (same scene), which the build also shows', NEWREFS.every((r) => {
    const m = /^scenes:([a-z0-9_]+\/[a-z0-9_]+)#states:([a-z0-9_]+)$/.exec(r.source.record);
    const same = Object.keys(SS).flatMap((k) => SS[k].filter((x) => x.path === r.path).map((x) => k + '#' + x.id));
    return m && m[1] === r.base && same.length === 1 && same[0] === m[1] + '#' + m[2];
  }), NEWREFS.map((r) => r.source.record));
}
check('legacy', 'the restroom and staff lavatory portrait backgrounds (close views) and every Focus A / INSPECT reference stay bound', ['restroom_active_leak_close', 'staff_lavatory_cleared_close', 'staff_lavatory_permit_close'].every((id) => refById[id] && !refById[id].unbound)
  && COND.references.filter((r) => r.surface === 'focus' || r.surface === 'inspect').every((r) => ['collection_ring_recovered', 'bridal_panel_provisional', 'autofit_manual_slack', 'bridal_panel_inspect_provisional'].includes(r.id) === !!r.unbound));

// 3. Registry (the pinned projection) --------------------------------------------------------------
const LOCK = J('story/canon.lock.json');
const ART = J('story/artwork.draft.json');
// Chapter 5 integration (docs/109): story/ is pinned to the storyboard integration branch (based on STORYBOARD, the PR #86
// reconciliation of game main d108834); the Chapter 4 records' statuses and paths are checked below.
check('registry', 'story/ is the projection of the pinned storyboard ' + CH5_STORYBOARD.slice(0, 7) + ' (it contains ' + STORYBOARD.slice(0, 7) + ', the PR #86 reconciliation of game main d108834)', LOCK.revision === CH5_STORYBOARD);
for (const f of R.frames) {
  const rec = ART.scenes[f.scene], st = rec && (rec.states || []).find((s) => s.id === f.stateId);
  const sel = st && st.selection;
  check('registry', f.key + ': ' + statusFor(f.nodes.length) + ' replace state at its game path, notes naming the receipt SHA-256 first, selection = the receipt nodes' + (f.nodes.length ? '' : ' (unbound: null)'),
    !!st && st.layer === 'replace' && st.status === statusFor(f.nodes.length) && st.assetPath === f.path && st.suggestedFilename === f.path
    && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(st.notes || '') || [])[1] === f.sha256
    && (f.nodes.length ? same(sel, { at: f.nodes.map((n) => C4 + n) }) : sel === null), st);
}
check('registry', 'the 16 base records are unchanged: integrated at their own game paths (the published report keeps them)', REDESIGNED.every((s) => ART.scenes[s].status === 'integrated' && ART.scenes[s].assetPath === Layout.now('art/scenes/' + s + '.png')));

// 4. Build ------------------------------------------------------------------------------------------
const SS = story.assets.sceneStates || {};
for (const f of R.frames) {
  const st = (SS[f.scene] || []).find((s) => s.id === f.stateId);
  if (f.nodes.length) check('build', f.key + ' is bound at its ' + f.nodes.length + ' node(s)', !!st && st.layer === 'replace' && st.path === f.path && same(st.at, f.nodes.map((n) => C4 + n)) && !st.if && st.focus === undefined, st);
  else check('build', f.key + ' (unbound base) is installed and verified but not in the build', !st && !build.art.some((a) => a.path === f.path));
}
check('build', 'the build reports the 24 bound frames as integrated (the published game report)', R.frames.filter((f) => f.nodes.length).every((f) => build.art.some((a) => a.path === f.path && a.status === 'integrated')));

// 4b. Continuity (owner approval 2026-12-02, storyboard PR #85; docs/108 section 12) ------------------------------
{
  const g = 'continuity';
  const rb = fs.readFileSync(path.join(ROOT, CONT_RECEIPT_FILE));
  check(g, 'the approval receipt is the storyboard file byte for byte (git blob ' + CONT_RECEIPT_BLOB.slice(0, 12) + ' at ' + CONT_STORYBOARD.slice(0, 7) + '): owner response "approve", 6 continuity frames, 4 aliases, one wording change',
    gitBlob(rb) === CONT_RECEIPT_BLOB && CR.approval.response === 'approve' && CR.conditional.length === 6 && CR.aliases.length === 4 && CR.aliases.reduce((n, a) => n + a.selection.at.length, 0) === 6);
  for (const e of CR.conditional.concat(CR.aliases)) {
    const f = path.join(ROOT, e.assetPath), b = fs.existsSync(f) ? fs.readFileSync(f) : null, d = b && decodePng(b);
    check(g, e.assetPath + ': the approved bytes (sha256, git blob), 314x206, fully opaque', !!b && sha256(b) === e.sha256 && gitBlob(b) === e.gitBlob && d.w === 314 && d.h === 206 && same(d.alpha, [255]), d && { w: d.w, h: d.h, alpha: d.alpha });
    if (e.sourceKey) {
      const src = R.frames.find((x) => x.key === e.sourceKey);
      check(g, e.alias + ': an exact byte reuse of the approved quiet frame ' + e.sourceKey + ' at its own path', !!src && src.sha256 === e.sha256 && src.path !== e.assetPath);
    }
    const scene = e.key.split('#')[0].replace(/^scenes:/, ''), id = e.key.split('#states:')[1];
    const st = ((ART.scenes[scene] || {}).states || []).find((x) => x.id === id);
    check(g, e.key + ': registered ' + statusFor(e.selection) + ' replace state at its path, selection ' + (e.selection ? 'the approved ' + e.selection.at.length + ' node(s)' : 'null (beat-only, game-owned dispatch)'),
      !!st && st.status === statusFor(e.selection) && st.layer === 'replace' && st.assetPath === e.assetPath && same(st.selection, e.selection) && (st.notes || '').indexOf(e.sha256) !== -1, st && st.selection);
    const inBuild = (SS[scene] || []).find((x) => x.id === id);
    if (e.selection) check(g, e.key + ': bound by the build at exactly its selected nodes', !!inBuild && inBuild.path === e.assetPath && same(inBuild.at, e.selection.at) && build.art.some((a) => a.path === e.assetPath && a.status === 'integrated'));
    else check(g, e.key + ': not node-selected by the build (shown only through the game-owned beat states)', !inBuild);
  }
  {
    const all = R.frames.map((f) => [f.key, !!f.nodes.length]).concat(CR.conditional.concat(CR.aliases).map((e) => [e.key, !!e.selection]));
    const statusOf = (key) => { const sc = key.split('#')[0].replace(/^scenes:/, ''), id = key.split('#states:')[1]; const st = ((ART.scenes[sc] || {}).states || []).find((x) => x.id === id); return st && st.status; };
    const got = all.map(([k, sel]) => [k, statusOf(k), statusFor(sel)]);
    check(g, 'classification after the published game report: exactly ' + INTEGRATED + ' integrated (24 redesign + 4 aliases) and ' + APPROVED + ' approved (6 unbound bases + 6 continuity frames), nothing else',
      all.length === INTEGRATED + APPROVED && got.filter((x) => x[1] === 'integrated').length === INTEGRATED && got.filter((x) => x[1] === 'approved').length === APPROVED && got.every((x) => x[1] === x[2]),
      got.filter((x) => x[1] !== x[2]));
  }
  check(g, 'the four reused base records are unchanged (status reused, their earlier source files)', CR.aliases.every((a) => ART.scenes['grand_bellevue/' + a.alias].status === 'reused'));
  const ids = CR.conditional.map((e) => e.id);
  for (const e of CR.conditional) {
    const nr = refById['continuity_' + e.id], old = refById[e.id];
    check(g, 'continuity_' + e.id + ': a game-owned reference to the approved file, its source naming exactly ' + e.key + ' at ' + CONT_STORYBOARD.slice(0, 7) + ' (approval provenance, kept)',
      !!nr && !nr.unbound && nr.path === e.assetPath && nr.sha256 === e.sha256 && nr.gitBlob === e.gitBlob && nr.surface === 'scene' && 'scenes:' + nr.base === e.key.split('#')[0]
      && nr.source.revision === CONT_STORYBOARD && Layout.now(nr.source.path.replace(/^assets\/selected\//, '')) === e.assetPath && nr.source.record === e.key, nr);
    const ob = old && fs.existsSync(path.join(ROOT, old.path)) ? fs.readFileSync(path.join(ROOT, old.path)) : null;
    check(g, e.id + ': the earlier reference stays installed at its approved bytes, unbound as superseded by ' + e.key, !!ob && sha256(ob) === old.sha256 && old.path === OLD_PRESERVED[e.id]
      && typeof old.unbound === 'string' && old.unbound.indexOf('superseded by the approved continuity ' + e.key + ' (game issue #32') === 0, old && old.unbound);
  }
  const usedBy = {};
  Object.values(story.assets.artStates || {}).forEach((list) => list.forEach((st) => { (usedBy[st.ref] = usedBy[st.ref] || []).push(st.id); }));
  check(g, 'the same 7 game-owned states show the continuity frames (lot61_open twice), and no state still shows an earlier frame', same(ids.map((id) => (usedBy['continuity_' + id] || []).sort()),
    [['lobby_doors_removed'], ['lot61_open', 'lot61_open_demonstration'], ['lot61_packed'], ['boiler_relieved'], ['boiler_inspection_hold'], ['boiler_staff_access']]) && ids.every((id) => !usedBy[id]), usedBy);
}

// 5. Dispatch ---------------------------------------------------------------------------------------
const CH = story.chapters['chapter-04'];
const sceneOf = (nid) => CH.nodes[nid].scene || CH.scene;
const artStateList = story.assets.artStates || {};
// The authored beats a node's scene dispatch can wait for, in reading order.
// A text variant (docs/122: the repeat visit to the staff lavatory) is read with the rest. A repeat visit keeps the picture its first
// visit's beat brought, because the flow counts every beat the transcript already holds (js/story-flow.js presented()).
function runsOf(n) { const read = (t) => [].concat(t).flatMap((r) => (typeof r === 'string' ? r.split('\n') : r.text !== undefined ? read(r.text) : [r.desc || r.say || r.act || ''])); return read(n.text); }
function beatsAt(nid) {
  const out = [];
  (artStateList['scene:' + sceneOf(nid)] || []).forEach((st) => {
    if (st.at.includes(C4 + nid)) ['beat', 'until'].forEach((k) => { if (st[k] !== undefined && !out.includes(st[k])) out.push(st[k]); });
    if (st.after && st.after.node === C4 + nid && !out.includes(st.after.beat)) out.push(st.after.beat);
  });
  const runs = runsOf(CH.nodes[nid]);
  const pos = (b) => runs.findIndex((t) => t.indexOf(b) === 0);
  out.forEach((b) => check('dispatch', nid + ': beat "' + b + '" begins exactly one paragraph or run of the node', runs.filter((t) => t.indexOf(b) === 0).length === 1));
  return out.sort((a, b) => pos(a) - pos(b));
}
// The image js/story-flow.js applyArt draws: the game-owned state, else the canonical replace state, else the base.
function effective(nid, presentedBeats, arrivalSeen) {
  const scene = sceneOf(nid);
  const state = { chapter: 'chapter-04', node: nid, flags: {}, inventory: [], items: {}, checks: {}, transcript: [] };
  const presented = (nodeKey, text) => (nodeKey === C4 + nid ? presentedBeats.includes(text) : arrivalSeen && nodeKey === C4 + 'hotel_auctioneer_arrival');
  const cond = Rules.artAt(story, state, presented).scene;
  if (cond.id) return (artStateList['scene:' + scene].find((s) => s.id === cond.id) || {}).path;
  const canon = (SS[scene] || []).filter((s) => s.at && s.at.includes(C4 + nid));
  if (canon.length > 1) return 'TWO CANONICAL STATES';
  return canon.length ? canon[0].path : story.assets.scenes[scene];
}
const receiptFrame = Object.fromEntries(R.frames.flatMap((f) => f.nodes.map((n) => [n, f.path])));
const redesignedNodes = Object.keys(CH.nodes).filter((nid) => REDESIGNED.includes(sceneOf(nid)));
check('dispatch', 'the receipt maps every Chapter 4 node of the 16 redesigned scenes (' + redesignedNodes.length + '), and only those', same(redesignedNodes.slice().sort(), Object.keys(receiptFrame).sort()), redesignedNodes.filter((n) => !receiptFrame[n]));
check('dispatch', 'no game-owned scene state of the 16 scenes has a flag / inventory / check condition (beat and node only; no node-entry effect is a cue)',
  REDESIGNED.every((s) => (artStateList['scene:' + s] || []).every((st) => !st.if)));
const shownAt = {}; // path -> nodes where it is ever the effective image
const oldBases = new Set(REDESIGNED.map((s) => story.assets.scenes[s]));
for (const nid of redesignedNodes) {
  const beats = beatsAt(nid), timed = TIMED.find((t) => t.node === nid);
  const variants = nid === 'hotel_auctioneer_arrival' || sceneOf(nid) !== 'grand_bellevue/lobby' ? [true] : [false, true]; // arrival seen in this playthrough?
  for (const seen of variants) {
    for (let k = 0; k <= beats.length; k++) {
      const got = effective(nid, beats.slice(0, k), seen), phase = k ? 'from "' + beats[k - 1] + '"' : 'on arrival';
      (shownAt[got] = shownAt[got] || new Set()).add(nid);
      let want = receiptFrame[nid];
      if (timed) want = beats.slice(0, k).includes(timed.beat) ? timed.from : timed.before;
      const ok = got === want || !!PRESERVED[got];
      check('dispatch', nid + ' ' + phase + (variants.length > 1 ? (seen ? ' (doors already removed)' : ' (first visit)') : '') + ': ' + (PRESERVED[got] ? PRESERVED[got] : path.basename(want)), ok && !oldBases.has(got), { got, want });
    }
  }
  if (timed) check('dispatch', nid + ': the beat timing is in force (' + path.basename(timed.before) + ' until "' + timed.beat + '", then ' + path.basename(timed.from) + ')',
    effective(nid, [], true) === timed.before && effective(nid, beats, true) === timed.from);
}
for (const f of R.frames.filter((x) => x.nodes.length)) {
  const allowed = new Set(f.nodes.concat(TIMED.filter((t) => t.before === f.path || t.from === f.path).map((t) => t.node)));
  const leaks = [...(shownAt[f.path] || [])].filter((n) => !allowed.has(n));
  check('dispatch', path.basename(f.path) + ': shown only at its receipt nodes and designed beat moments (no actor leak)', !leaks.length && (shownAt[f.path] || new Set()).size > 0, leaks);
}
check('dispatch', 'outside the 30-frame receipt, a redesigned node can show only the 6 approved continuity frames (no pre-redesign image at all)',
  Object.keys(shownAt).filter((p) => !R.frames.some((f) => f.path === p)).every((p) => !!PRESERVED[p]), Object.keys(shownAt).filter((p) => !R.frames.some((f) => f.path === p)));
check('dispatch', 'every approved continuity frame is shown at a redesigned node, and none of the 6 earlier lobby / Lot 61 / boiler frames is', Object.keys(PRESERVED).every((p) => !!shownAt[p])
  && Object.values(OLD_PRESERVED).every((p) => !shownAt[p]), Object.values(OLD_PRESERVED).filter((p) => shownAt[p]));
check('dispatch', 'none of the 16 old base images is shown at any redesigned node', [...oldBases].every((p) => !shownAt[p]));
const reusedOld = Object.entries(ART.scenes).filter(([id, r]) => /^grand_bellevue\//.test(id) && r.status === 'reused').map(([id, r]) => id + ' -> ' + r.assetPath);
check('dispatch', 'the four reused scene records themselves are unchanged (their bases stay registered; the approved quiet aliases replace them at every node, below)', same(reusedOld.sort(), [
  'grand_bellevue/bridal_corridor -> art/scenes/Ch4_something_old_something_sold/service_passage/service_passage.png', 'grand_bellevue/freight_lift -> art/scenes/Ch4_something_old_something_sold/upper_salvage/upper_salvage.png',
  'grand_bellevue/refreshment_table -> art/scenes/Ch4_something_old_something_sold/ballroom/ballroom.png', 'grand_bellevue/wedding_entry -> art/scenes/Ch4_something_old_something_sold/ballroom/ballroom.png']), reusedOld);

// Quiet aliases (owner continuity approval): each reused scene shows its approved quiet frame at every one of its nodes,
// never the reused old base, and no game-owned state masks it.
for (const a of CR.aliases) {
  const sc = 'grand_bellevue/' + a.alias, nodes = Object.keys(CH.nodes).filter((nid) => sceneOf(nid) === sc);
  check('dispatch', a.alias + ': its ' + nodes.length + ' node(s) are exactly the approved selection and show ' + path.basename(a.assetPath) + ' throughout, never ' + path.basename(story.assets.scenes[sc]),
    same(nodes.map((n) => C4 + n).sort(), a.selection.at.slice().sort()) && nodes.every((nid) => effective(nid, beatsAt(nid), true) === a.assetPath && effective(nid, [], false) === a.assetPath)
    && !artStateList['scene:' + sc], nodes.map((nid) => [nid, effective(nid, [], true)]));
}

// 6. Real routes ------------------------------------------------------------------------------------
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
check('routes', 'the review starts are built for this content', box.REVIEW_STARTS.version === story.version);
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
// [start, the node it must arrive at, settled frame, pre-beat frame (if timed)]
const ROUTES = [
  ['ch3-locomotion_fail', 'entry_locomotion_fail', P('loading_lane', 'crew')],
  ['ch3-presenter_help_end-pass', 'entry_presenter_help_end', P('service_alley', 'sofa')],
  ['ch3-attendant_honest_end', 'entry_attendant_honest_end', P('service_alley', 'delivery')],
  ['ch3-backstage_exit-pass', 'entry_backstage_exit', P('lobby', 'base')],
  ['ch4-loading-dock', 'hotel_service_arrival', P('loading_dock', 'cake')],
  ['ch4-ballroom', 'hotel_wedding_arrival', P('ballroom', 'organizer_florist')],
  ['ch4-upper-salvage', 'hotel_upper_salvage_arrival', P('upper_salvage', 'clerk')],
  ['ch4-porter-chair', 'hotel_collection_stairs', P('service_passage', 'porter_chair')],
  ['ch4-corridor-walk', 'hotel_stall_public_corridor_walk', P('public_corridor', 'base')],
  ['ch4-restroom-burst', 'hotel_restroom_plumber', P('restroom', 'active_jet'), P('restroom', 'contained')],
  ['ch4-stall-crane', 'hotel_stall_lot_claimed', P('restroom', 'crane'), P('restroom', 'contained')],
  ['ch4-valve-flood', 'hotel_valve_flood', P('restroom', 'flooded_eddie')],
  ['ch4-wheel-return', 'hotel_wheel_return', P('restroom', 'contained'), P('restroom', 'active_jet')],
  ['ch4-key-cabinet', 'hotel_key_master_cabinet', P('restroom', 'contained'), P('restroom', 'active_jet')],
  ['ch4-staff-boxes', 'hotel_staff_lavatory_move_boxes', P('staff_lavatory', 'sold'), P('staff_lavatory', 'base')],
  ['ch4-staff-permit', 'hotel_staff_lavatory_temporary_use_permit', P('staff_lavatory', 'permit'), P('staff_lavatory', 'sold')],
  ['ch4-boiler-relieved', 'hotel_boiler_pressure_relieved', CONT('boiler_relieved'), P('boiler_room', 'base')],
  ['ch4-auctioneer-arrival', 'hotel_auctioneer_arrival', CONT('lobby_doors_removed'), P('lobby', 'base')],
  // Owner continuity approval 2026-12-02: the continuity frames at their unchanged beats, and the four quiet aliases.
  ['ch4-lot61', 'hotel_lot61_pod_auction', CONT('lot61_open'), P('lobby', 'base')], // this playthrough never saw the door-removal beat
  ['ch4-lot61-escaped', 'hotel_lot61_pod_escaped', CONT('lot61_packed'), CONT('lot61_open')],
  ['ch4-boiler-hold', 'hotel_boiler_dispute_hold', CONT('boiler_inspection_hold'), P('boiler_room', 'base')],
  ['ch4-boiler-access', 'hotel_boiler_staff_access', CONT('boiler_staff_access'), P('boiler_room', 'base')],
  ['ch4-bixby', 'hotel_commodore_bixby', ALIAS.refreshment_table.assetPath],
  ['ch3-door_reverse_end', 'entry_door_reverse_end', ALIAS.wedding_entry.assetPath],
  ['ch4-bridal-corridor', 'hotel_bridal_corridor_exit', ALIAS.bridal_corridor.assetPath],
  ['ch4-freight-lift', 'hotel_freight_wc_misunderstanding', ALIAS.freight_lift.assetPath]
];
function routeArt(state, presented) {
  const v = Rules.view(story, state), cond = Rules.artAt(story, state, presented).scene;
  if (cond.id) return artStateList['scene:' + v.scene].find((s) => s.id === cond.id).path;
  return v.sceneArt.replace ? SS[v.scene].find((s) => s.id === v.sceneArt.replace).path : story.assets.scenes[v.scene];
}
for (const [id, node, settled, before] of ROUTES) {
  const s = START[id];
  if (!s) { check('routes', id + ' exists', false); continue; }
  const m = Rules.migrate(story, s.save);
  const input = s.next || { choice: Rules.view(story, m.state).cards[0].id };
  let t = m.ok && Rules.step(story, m.state, input).state;
  // A Chapter 3 ending's CONTINUE lands on hotel_entry_dispatch, whose one open card routes by ch3_exit_route.
  if (t && t.node === 'hotel_entry_dispatch') { const cards = Rules.view(story, t).cards; t = cards.length === 1 && Rules.step(story, t, { choice: cards[0].id }).state; }
  const here = t && t.chapter === 'chapter-04' && t.node === node;
  check('routes', id + ' (real playthrough, seed ' + s.seed + '): ' + (input.choice || input.verb + ' ' + input.item) + ' arrives at ' + node, here, t && t.node);
  if (!here) continue;
  check('routes', node + ' settled: ' + path.basename(settled), routeArt(t) === settled, routeArt(t));
  if (before) {
    const beatsHere = beatsAt(node);
    // Presented: everything before this node's passage; none of its own beats yet.
    const pre = (nodeKey, text) => nodeKey !== C4 + node && t.transcript.some((e) => e.src === 'text' && e.chapter + ':' + e.node === nodeKey && e.runs.some((r) => typeof r.text === 'string' && r.text.indexOf(text) === 0));
    check('routes', node + ' before "' + beatsHere[0] + '": ' + path.basename(before), routeArt(t, pre) === before, routeArt(t, pre));
  }
}

// 7. Unchanged --------------------------------------------------------------------------------------
// Chapter 5 integration (docs/109): the build's Prologue-Chapter 4 scope. Set aside exactly Chapter 5 and what only it
// adds (its five items, its sixteen cast members, its ch5_ flags, its security_park scenes, scene states and park_
// portraits), and put back the three park exits' BEGIN AGAIN cards that the Chapter 4 -> 5 hand-off replaced (docs/155).
// Everything else must still be game main f8bb064's byte for byte, by the pins below.
const CH5_ITEMS = ['park_maintenance_cloth', 'park_teaspoon', 'park_boathook', 'broken_property_bits', 'ch5_foam_release_cartridge'];
const HANDOFF = { hotel_service_park_exit: 'restart_after_service_park_exit', hotel_bridal_corridor_park_exit: 'restart_after_bridal_corridor_park_exit', hotel_bridal_lavatory_park_exit: 'restart_after_bridal_lavatory_park_exit' };
const S = (function (st) {
  const m = JSON.parse(JSON.stringify(st)), drop = (o, re) => Object.keys(o || {}).forEach((k) => { if (re.test(k)) delete o[k]; });
  delete m.chapters['chapter-05'];
  delete m.chapters['chapter-06']; // Chapter 6 (docs/114) is set aside like Chapter 5: validate_ch06.js proves it
  Object.entries(HANDOFF).forEach(([node, id]) => {
    const n = m.chapters['chapter-04'].nodes[node];
    check('unchanged', node + ' hands off with exactly one CONTINUE into Chapter 5 (its approved BEGIN AGAIN replaced, docs/155)', same(n.choices, [{ id: 'continue_to_chapter_05_' + node, kind: 'continue', text: 'CONTINUE', chapter: 'chapter-05' }]), n.choices);
    n.choices = [{ id: id, kind: 'system', text: 'BEGIN AGAIN', restart: true }];
  });
  CH5_ITEMS.forEach((id) => delete m.items[id]);
  // Chapter 6's own four collectibles (docs/115) are set aside with Chapter 6: validate_ch06(_inventory).js prove them.
  ['ch6_educational_wooden_ball', 'ch6_concentrated_emergency_dinner', 'ch6_detachable_selector_handle', 'ch6_complimentary_dinner_voucher'].forEach((id) => delete m.items[id]);
  drop(m.cast, /^park_/);
  drop(m.initialState.flags, /^ch5_/);
  drop(m.assets.scenes, /^security_park\//); drop(m.assets.portraits, /^park_/); drop(m.assets.sceneStates, /^security_park\//);
  drop(m.cast, /^ch6_/); drop(m.initialState.flags, /^ch6_/);
  drop(m.assets.scenes, /^catering\//); drop(m.assets.portraits, /^ch6_/); drop(m.assets.sceneStates, /^catering\//); drop(m.assets.focus, /^catering\//);
  // Chapter 7 (docs/116) is set aside the same way (validate_ch07 territory): its chapter, items, voices, flags and art, and the
  // legacy items its belongings tally names, built name-only as `unobtainable` (owner ruling 3 of 2026-12-19).
  delete m.chapters['chapter-07'];
  Object.keys(m.items).forEach((id) => { if (/^ch7_/.test(id) || m.items[id].unobtainable === true) delete m.items[id]; });
  drop(m.cast, /^ch7_/); drop(m.initialState.flags, /^ch7_/);
  drop(m.assets.scenes, /^transportation\//); drop(m.assets.portraits, /^ch7_/); drop(m.assets.sceneStates, /^transportation\//); drop(m.assets.focus, /^transportation\//);
  // Chapter 8 (docs/117) the same way (validate_ch08 territory); it has no portrait, voice or scene state.
  delete m.chapters['chapter-08'];
  Object.keys(m.items).forEach((id) => { if (/^ch8_/.test(id)) delete m.items[id]; });
  drop(m.initialState.flags, /^ch8_/); drop(m.assets.scenes, /^neighborhood\//); drop(m.assets.focus, /^neighborhood\//);
  // Chapter 9 (docs/119) the same way (validate_ch09 territory); it has no item, portrait or voice. Its two bathroom scene states are set aside below.
  delete m.chapters['chapter-09'];
  drop(m.initialState.flags, /^ch9_/); drop(m.assets.scenes, /^home\//); drop(m.assets.focus, /^home\//);
  return m;
})(FR.before(require('./editorial_revision.js').before(story))); // as it stood before the final editorial revision (docs/122) and the final release artwork corrections (docs/121), each undone exactly: their own suites prove every change since
// The one approved narrative change (owner continuity approval): the florist wording. Revert exactly that phrase and the
// whole narrative must be game main f8bb064's byte for byte.
const fl = CH.nodes[FLORIST.node], reverted = JSON.parse(JSON.stringify(S.chapters));
reverted['chapter-04'].nodes[FLORIST.node].text = fl.text.replace(FLORIST.next, FLORIST.old);
check('unchanged', 'the approved wording is in force: ' + FLORIST.node + ' reads "' + FLORIST.next + '" once and no longer "' + FLORIST.old + '" (the receipt\'s narrative change)',
  typeof fl.text === 'string' && fl.text.split(FLORIST.next).length === 2 && fl.text.indexOf(FLORIST.old) === -1 && same(CR.narrative, FLORIST));
check('unchanged', 'with that one phrase reverted, narrative, items, cast, initial state, files and marks are exactly game main f8bb064\'s',
  hashOf(Layout.before({ chapters: reverted, items: S.items, cast: S.cast, initialState: S.initialState, files: S.files, marks: S.marks, start: S.start })) === MAIN_NARRATIVE);
check('unchanged', 'base scenes, portraits, Focus A, text-led scenes and INSPECT views are exactly game main f8bb064\'s',
  hashOf(Layout.before({ scenes: S.assets.scenes, portraits: S.assets.portraits, focus: S.assets.focus, textLedScenes: S.assets.textLedScenes, inspectViews: S.assets.inspectViews })) === MAIN_OTHER_ASSETS);
const SS0 = FR.before(story).assets.sceneStates; // without the final release artwork corrections (docs/121)
const keptSS = {}; Object.keys(SS0).filter((k) => !REDESIGNED.includes(k) && !ALIAS_SCENES.includes(k) && !/^security_park\//.test(k) && !/^catering\//.test(k) && !/^transportation\//.test(k) && !/^home\//.test(k)).forEach((k) => { keptSS[k] = SS0[k]; }); // Chapter 5's own (docs/109) set aside; Chapter 9's bathroom states too (docs/119)
check('unchanged', 'the only scene states on the four reused scenes are the approved quiet aliases at their selected nodes', CR.aliases.every((a) => same(SS['grand_bellevue/' + a.alias],
  [{ id: 'continuity_20261202_quiet', layer: 'replace', path: a.assetPath, at: a.selection.at }])), ALIAS_SCENES.map((k) => SS[k]));
check('unchanged', 'every other chapter\'s scene states are exactly game main f8bb064\'s', hashOf(Layout.before(keptSS)) === MAIN_SCENE_STATES);
// Lobby / Lot 61 / boiler: map each continuity reference back to the earlier reference it supersedes; every state is then
// exactly game main's (ids, nodes, beats, after-rules: no timing advanced or moved).
const backRef = Object.fromEntries(CR.conditional.map((e) => ['continuity_' + e.id, e.id]));
// Chapter 6's own game-owned states (docs/114) are set aside like Chapter 5's; validate_ch06.js proves them.
const keptAS = {}; Object.keys(artStateList).filter((k) => !/^scene:grand_bellevue\/(restroom|staff_lavatory|public_corridor)$/.test(k) && !/:catering\//.test(k) && !/:(transportation|neighborhood)\//.test(k)).forEach((k) => {
  keptAS[k] = artStateList[k].map((st) => (backRef[st.ref] ? { ...st, ref: backRef[st.ref], path: OLD_PRESERVED[backRef[st.ref]] } : st));
});
check('unchanged', 'game-owned dispatch outside the restroom / staff lavatory / corridor scenes (lobby, Lot 61, boiler, portrait backgrounds, Focus A) is exactly game main f8bb064\'s, but for the continuity frames it shows', hashOf(Layout.before(keptAS)) === MAIN_KEPT_ART_STATES);
check('unchanged', 'the public corridor has no game-owned state left (the canonical flooded frame replaces the reference for the same node)', !artStateList['scene:grand_bellevue/public_corridor']);
const CFG = J('tools/story-sync/config.json');
// Chapter 5 is consumed since docs/109 (Nate's authorization, 2026-12-04); nothing beyond it.
check('unchanged', 'playable scope is Prologue + Chapters 1-9 (Chapter 6 since docs/114, Chapter 7 since docs/116, Chapter 8 since docs/117, Chapter 9 since docs/119): the sync allowlist, the lock and the build; nothing beyond Chapter 9, the last',
  same(CFG.chapters, ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09']) && same(LOCK.chapters, CFG.chapters) && same(build.chapters.map((c) => c.id), CFG.chapters)
  && same(LOCK.notConsumed.chapters, []) && !!story.chapters['chapter-09'] && !Object.keys(story.chapters).some((c) => /chapter-1\d/.test(c)));
const DEATHS = require('../content/death-presentations.generated.js');
check('unchanged', 'the death popups are the four Chapter 4 fatal vignettes (and earlier chapters\') and the twelve of Chapter 5', DEATHS.entries.filter((e) => /^chapter-04:/.test(e.id)).length === 4 && DEATHS.entries.filter((e) => /^chapter-05:/.test(e.id)).length === 12);

// 8. Saves ------------------------------------------------------------------------------------------
const FIX = 'game/qa/fixtures/ch04_save_compat/';
const idx = J(FIX + 'index.json');
for (const [k, v] of Object.entries(idx.saves)) {
  const raw = fs.readFileSync(path.join(ROOT, FIX + v.file), 'utf8').trim();
  const m = Rules.migrate(story, raw), want = JSON.parse(raw);
  const ok = m.ok && m.state.chapter + ':' + m.state.node === v.node && want.version === idx.version && idx.version !== story.version;
  check('saves', 'a real save from game main f8bb064 (' + k + ' at ' + v.node + ') migrates into this build at the same node', ok, m.reason);
  if (!ok || !v.next) continue;
  const t = Rules.step(story, m.state, v.next).state, a = routeArt(t);
  const redesigned = t.chapter === 'chapter-04' && redesignedNodes.includes(t.node);
  check('saves', k + ': its next step still works and shows an installed image (' + path.basename(a) + (redesigned ? ', a redesigned node: no old base' : ', not a redesigned scene') + ')', !!a && fs.existsSync(path.join(ROOT, a)) && !(redesigned && oldBases.has(a)));
}

const failed = results.filter((r) => !r.ok);
const by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch04_redesign_results.json'), JSON.stringify({ schema: 'cyoa-ch04-redesign-validation-v1', storyboard: STORYBOARD, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 4 redesign validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((g) => g + ' ' + by[g][0] + '/' + by[g][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
