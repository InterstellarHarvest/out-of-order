#!/usr/bin/env node
// Chapter 9 - Home, Sweet Home gameplay integration (docs/119). Node only. Follows validate_ch08.js.
//
//   intake      the 12 approved Chapter 9 files installed byte for byte (art/home.provenance.json, reconciled in docs/119 section 13):
//               SHA-256, git blob, size, native dimensions, opaque; each canonical record integrated with assetPath = its path, its
//               notes naming the bytes first; exactly the owner-approved selection, no superseded version, enlargement, reference or GIF
//   states      the two bathroom replacements at their nodes only; the fatal node keeps the cylinder (owner ruling); ending D returns
//               to the flooded base and ending C stays in the hall; every node shows what the approved bindings name
//   registry    scope (Prologue + Chapters 1-9), the pinned projection, no pending binding (reconciled), the arrival profiles
//   build       every story image built from its canonical path at the approved bytes, integrated, unbound; the fatality reaches
//               the death runtime with integrated art (out of build.art, as for the earlier chapters); the front door is Chapter 8's
//               own file, used directly, never copied
//   narrative   40 nodes, 66 cards, 9 SHOW / USE, 3 checks and one USE twin, 1 fatal and 2 surviving endings; the approved popup and
//               ending text, exactly; the two cylinder lines as ruled; no household member, portrait or new item
//   hold        ending C's six seconds: the field, the rules' event, nothing on a resume, and what the validator refuses
//   earlier     Prologue - Chapter 8 equal game main's build; only ch8_front_door changed (its CONTINUE into Chapter 9); the engine
//               files that changed are exactly the four the hold and the quotation marks need
//   bridge      ch8_front_door on real playthroughs: one CONTINUE into ch9_front_door, everything carried
//   walks       four walks, together both surviving endings and every refill, bath and cylinder route
//   starts      the Chapter 9 review starts: every node, every SHOW / USE, every returned belonging, every roll both ways
//   endings     every state of the chapter from every arrival profile, across dice: SUSPEND is offered exactly when
//               ch8_arrival_disputed is true, ACCEPT always, ending C is never reached without the dispute and nothing in
//               Chapter 9 sets it; no item, route, refill method, roll or other Chapter 8 flag substitutes for it
//   inventory   in that same walk: each item gained once and only where it is given, lost only where it is consumed; the claim
//               rules (forwarded, unresolved, ticket surrendered, retained item excluded, nothing duplicated)
//   deaths      the fatality on a real playthrough: its popup, RETRY and CHECKPOINT restore points
//   walk        the importer's Chapter 9 policy (fifth barrier, walked exhaustively from its arrival profiles)
//   saves       Chapter 8 saves written by game main 7961a19 migrate into this build and reach the front door, which now continues
//               into Chapter 9 carrying everything; every Chapter 9 review start saves and resumes to the identical state
// Writes game/qa/ch09_results.json. Exit code 1 on any failure.
'use strict';
const fs = require('fs');
const path = require('path');
const Layout = require('./art_layout.js'); // docs/118: earlier builds and receipts name the paths before the art/ move
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const FR = require('./final_release.js'); // the approved final release corrections (docs/121), undone for the comparisons with earlier builds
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

// Pins. Never edit to make a test pass.
// Reconciled (docs/119 section 13): the storyboard gave each record its production assetPath and was published from game main 272fc6a as
// integrating the 12 records; the pending binding is gone. Before it: storyboard main d2776ee, the merge of PR #105 (story/ as 9a4186e of
// its branch: the activation fce67ab and its one sign paragraph).
const LOCK_PIN = '565fcb7054552d110f9fc0328f3bf51099c4b136'; // the 1.0.0 rehearsal: LOCAL storyboard branch release/1.0.0-storyboard-rehearsal-20261231, ten chapter statuses on top of db9718d and nothing else; not published, re-pin to the published commit (docs/136). Before it, the combined final release candidate (storyboard review branch integration/final-release-combined-20261231 db9718d, not published; docs/124): the final release artwork (docs/121, reviewed alone at 78e3bfb), the final editorial revision (docs/122, reviewed alone at 62e8715) and the two corrections of 2026-12-31; re-pin to storyboard main after its merge; before it: storyboard main fa13b6e, the merge of PR #106, the Chapter 9 art reconciliation
const REGISTERED = 'fce67abe79ce5403af3b769549701b69e706ee67'; // the storyboard revision the PNGs were copied from (the activation commit)
const SHA_SET = 'c9c923e10e624d4333ba9e1658dc548007d7f198da8c5aae40cd68beac630a8a'; // sha256 of the 12 sorted native SHA-256s of CH9_APPROVED_ART_BINDINGS.json (art branch 614588ca)
const MAIN = '7961a19352aa9f3caa8d99c1126e482de84be733'; // game main before Chapter 9
const KINDS = { scene: 4, 'scene-state': 2, focus: 5, 'death-screen': 1 };
const SIZE = { scene: [314, 206], 'scene-state': [314, 206], 'death-screen': [314, 206], focus: [564, 278] };
const DOOR = 'neighborhood/own_front_door', DOOR_SHA = 'f650100fd1b02258d15db04b40edcffb332422afadd386afdb195a387aff4b72';
const UNLOCK = 'ch8_arrival_disputed', FATAL = 'ch9_f01', GOOD = 'ch9_ending_private', BAD = 'ch9_ending_frustrated', CLOCK = 'ch9_final_clock', START_NODE = 'ch9_front_door', EXIT8 = 'ch8_front_door';
const CONTINUE = 'continue_to_chapter_09_ch8_front_door';
// CH9_APPROVED_ART_BINDINGS.json popupCopy, exact.
const POPUP = ['ch9_signed_for', 'SIGNED FOR', 'Your delivery has reached the correct address.'];
const CHECKS = { ch9_capsule_pull: 4, ch9_forwarded_parcel: 3, ch9_refill_screw_turn: 4, ch9_refill_screw_turn_use: 4 };
const ROUTES = { ch9_refill_route: ['handle', 'jug', 'repaired', 'screwdriver'], ch9_bath_route: ['manual', 'personal', 'wet'], ch9_capsule_route: ['hand', 'redirect', 'returned'] };
const ENDING_C = ['You go back to the bathroom.', 'You step inside and close the door behind you.', 'Six seconds pass.', 'No bells. No instructions.', 'Nobody applauds.'];
const ENDING_D_LAST = 'You no longer have a place of employment.';
// The approved per-node bindings (CH9_APPROVED_ART_BINDINGS.json byNode), with the owner's ruling: the fatal node keeps the cylinder.
const CAPSULE = ['ch9_capsule', 'ch9_capsule_focus', 'ch9_capsule_commit', FATAL], CLEAR = ['ch9_cistern_empty', 'ch9_refill_focus', 'ch9_refill_repaired', 'ch9_refill_manual', 'ch9_jug_refill', 'ch9_cistern_ready'];
const SCENE_OF = { 'home/entrance_hall': ['ch9_entry', 'ch9_hall', 'ch9_hall_notice', 'ch9_bathroom_door', 'ch9_post_boundary', GOOD],
  'home/bathroom': ['ch9_bathroom', 'ch9_lid', 'ch9_bath', 'ch9_plug', BAD].concat(CAPSULE, CLEAR),
  'home/utility_cupboard': ['ch9_cupboard', 'ch9_roll', 'ch9_clock', 'ch9_finished', 'ch9_decline', 'ch9_token_offer', 'ch9_drain', 'ch9_post_clock', 'ch9_capsule_returned', 'ch9_capsule_read', 'ch9_home_claim_offer', 'ch9_home_parcel_intact', 'ch9_home_parcel_broken', 'ch9_post_clear', CLOCK],
  'home/kitchen': ['ch9_kitchen', 'ch9_kitchen_plant', 'ch9_kitchen_bulletin'], [DOOR]: [START_NODE] };
const FOCUS_OF = { ch9_clock: 'home/service_clock', ch9_finished: 'home/service_clock', ch9_capsule_focus: 'home/property_capsule', ch9_post_clock: 'home/service_clock_post', ch9_refill_focus: 'home/cistern_refill_attachment', [CLOCK]: 'home/service_clock_final' };
const TOKEN = 'ch8_local_service_token', WASHER = 'ch8_household_washer', TICKET = 'property_claim_ticket', PLANT = 'desk_plant', BITS = 'broken_property_bits';
const RETURNED = ['timing_clicker', PLANT, 'red_stapler', 'rubber_band_ball'];
const PROV_FILE = 'art/home.provenance.json';
const PROV = J(PROV_FILE), ART = J('story/artwork.draft.json'), LOCK = J('story/canon.lock.json'), PROF = J('tools/story-import/ch09-arrival-profiles.json');
const CH = 'chapter-09', CH8 = 'chapter-08', C9 = story.chapters[CH], N = C9 ? C9.nodes : {}, N8 = story.chapters[CH8].nodes;
const DEATHS = require('../content/death-presentations.generated.js').entries;
const D9 = DEATHS.filter((e) => e.id.indexOf(CH + ':') === 0);

function record(key) {
  const g = key.slice(0, key.indexOf(':')), [id, v] = key.slice(key.indexOf(':') + 1).split('#'), r = (ART[g] || {})[id];
  if (!r || !v) return r || null;
  return v.indexOf('states:') === 0 ? (r.states || []).find((s) => s.id === v.slice(7)) || null : r[v];
}
const notedSha = (rec) => rec && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(String(rec.notes || '')) || [])[1];
function png(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), depth: buf[24], type: buf[25], interlace: buf[28], trns: buf.includes(Buffer.from('tRNS')) }; }
const scanJson = (v, fn) => JSON.stringify(v, (k, x) => { fn(k, x); return x; });
const actions = (n) => n.choices.concat(...['show', 'use'].map((v) => Object.values(n[v] || {})));
const step = (s, inp) => Rules.step(story, s, inp).state;
const enter = (s) => Rules.step(story, s, { choice: Rules.view(story, s).cards[0].id });
const bare = (s) => Object.assign({}, s, { transcript: [], presentFrom: 0 });
const inputs = (s) => { const v = Rules.view(story, s); return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb })))); };

// 1. Intake ---------------------------------------------------------------------------------------------------------
{
  const g = 'intake', imgs = PROV.images;
  check(g, 'the provenance file records the 12 Chapter 9 files, reconciled (it began as their pending binding)', PROV.schema === 'cyoa-art-provenance-v1' && imgs.length === 12 && /^RECONCILED \(game docs\/119 section 13, 2026-12-29\)/.test(PROV.binding) && /Earlier, PENDING INTEGRATION \(docs\/104 section 3; game docs\/119\)/.test(PROV.binding));
  const byKind = {}; imgs.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + 1; });
  check(g, 'by kind: 4 scenes, 2 bathroom states, 5 Focus A, 1 fatality aftermath', same(Object.keys(KINDS).sort().map((k) => [k, byKind[k]]), Object.keys(KINDS).sort().map((k) => [k, KINDS[k]])), byKind);
  const shas = [...new Set(imgs.map((i) => i.sha256))].sort();
  check(g, '12 distinct images: exactly the owner-approved native files (bindings of art branch 614588ca)', shas.length === 12 && sha256(Buffer.from(shas.join('\n'))) === SHA_SET, sha256(Buffer.from(shas.join('\n'))));
  check(g, 'every image was copied from the pinned registration and names its approved review source, never an enlargement, a reference or the GIF', imgs.every((i) => i.registered.revision === REGISTERED && /^assets\/selected\/pending-integration\//.test(i.registered.path)
    && /^[0-9a-f]{40}$/.test(i.source.commit) && /^docs\/chapter-09\/artwork\/review\/batch-[a-d]\/Ch9_home_sweet_home\/[a-z_]+\/[A-D]0\d_[a-z_]+_v0\d_(314x206|564x278)\.png$/.test(i.source.path) && !/preview|_[2-9]x|enlarg|reference|\.gif/i.test(i.source.path) && i.source.gitBlob === i.gitBlob));
  const src = (key) => (imgs.find((i) => i.key === key) || { source: { path: '' } }).source.path;
  check(g, 'the versions are the approved ones: hall A01 v02, cylinder bathroom B02 v02 (upright, static), cleared bathroom C01 v02; no superseded version is named', /A01_entrance_hall_v02_/.test(src('scenes:home/entrance_hall')) && /B02_bathroom_capsule_v02_/.test(src('scenes:home/bathroom#states:capsule')) && /C01_bathroom_clear_v02_/.test(src('scenes:home/bathroom#states:clear'))
    && imgs.filter((i) => /_v02_/.test(i.source.path)).length === 3 && imgs.filter((i) => /_v01_/.test(i.source.path)).length === 9);
  for (const i of imgs) {
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    check(g, i.key + ': installed byte for byte at its suggested path, native ' + SIZE[i.kind].join('x') + ' opaque; the record integrated at this path, its notes naming these bytes first',
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.w === SIZE[i.kind][0] && p.h === SIZE[i.kind][1] && p.depth === 8 && p.w === i.width && p.h === i.height
      && (p.type === 2 || (p.type === 3 && !p.trns)) && /^art\/(scenes|focus|deaths)\/Ch9_home_sweet_home\//.test(i.path)
      && rec && rec.status === 'integrated' && rec.assetPath === i.path && rec.suggestedFilename === i.path && notedSha(rec) === i.sha256, { path: i.path, png: p, rec: rec && [rec.status, rec.assetPath, rec.suggestedFilename] });
  }
  const onDisk = [];
  const walkDir = (d) => fs.existsSync(path.join(ROOT, d)) && fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walkDir(d + '/' + e.name) : onDisk.push(d + '/' + e.name)));
  ['scenes', 'focus', 'items', 'deaths', 'portraits'].forEach((t) => walkDir('art/' + t + '/Ch9_home_sweet_home'));
  check(g, 'the Chapter 9 art folders hold exactly the 12 approved files, nothing else', same(onDisk.sort(), imgs.map((i) => i.path).sort()), onDisk.length);
  const map = J('art/layout-map.json');
  check(g, 'the art layout map names the Chapter 9 folder, and every Chapter 9 path follows the layout', map.chapters.length === 10 && map.chapters[9] === 'Ch9_home_sweet_home' && imgs.every((i) => /^art\/(scenes|focus)\/Ch9_home_sweet_home\/(entrance_hall|bathroom|utility_cupboard|kitchen)\/[a-z_]+\.png$|^art\/deaths\/Ch9_home_sweet_home\/ch9_signed_for\.png$/.test(i.path)));
}

// 2. Bathroom states and what each node shows ---------------------------------------------------------------------------
{
  const g = 'states', st = story.assets.sceneStates['home/bathroom'] || [], at = (l) => l.map((n) => CH + ':' + n);
  const p = (key) => (PROV.images.find((i) => i.key === key) || {}).path;
  check(g, 'two opaque replacements of the bathroom, each at its own nodes only: the cylinder (4 nodes, with the fatal one) and the cleared bowl (6)', same(st, [{ id: 'capsule', layer: 'replace', path: p('scenes:home/bathroom#states:capsule'), at: at(CAPSULE) }, { id: 'clear', layer: 'replace', path: p('scenes:home/bathroom#states:clear'), at: at(CLEAR) }]), st);
  check(g, 'no other Chapter 9 scene has a state, and no game-owned conditional art exists for the chapter', same(Object.keys(story.assets.sceneStates).filter((k) => /^home\//.test(k)), ['home/bathroom']) && !Object.keys(story.assets.artStates || {}).some((k) => /home\//.test(k)) && !fs.existsSync(path.join(ROOT, 'art/home.conditional-art.json')));
  const base = Rules.clone(Rules.begin(story, 1).state);
  const view = (id, flags) => { const s = Rules.clone(base); s.chapter = CH; s.node = id; Object.assign(s.flags, flags || {}); return Rules.view(story, s); };
  for (const id of Object.keys(N)) {
    const v = view(id), scene = Object.keys(SCENE_OF).find((k) => SCENE_OF[k].includes(id)), want = CAPSULE.includes(id) ? 'capsule' : CLEAR.includes(id) ? 'clear' : null;
    check(g, id + ': ' + scene + (want ? ' (' + want + ')' : '') + (FOCUS_OF[id] ? ' + ' + FOCUS_OF[id] : ''), v.scene === scene && v.sceneArt.replace === want && v.sceneArt.overlay === null && (v.focus || null) === (FOCUS_OF[id] || null) && v.mode === (FOCUS_OF[id] ? 'focus' : 'narrative'), [v.scene, v.sceneArt, v.focus]);
  }
  check(g, 'the fatal node keeps the drained bathroom with the cylinder behind it (owner ruling 2026-12-29), never the flooded base', view(FATAL).sceneArt.replace === 'capsule' && view('ch9_capsule_commit').sceneArt.replace === 'capsule');
  // The states follow the node, not the history: ending D after any refill shows the flooded base again.
  const every = { ch9_cistern_ready: true, ch9_capsule_cleared: true, ch9_bath_stopped: true, ch9_refill_route: 'repaired', ch9_washer_installed: true };
  check(g, 'ending D shows the flooded base again, whatever was cleared before; ending C shows the hall', view(BAD, every).scene === 'home/bathroom' && view(BAD, every).sceneArt.replace === null && view(GOOD, every).scene === 'home/entrance_hall' && view(GOOD, every).sceneArt.replace === null);
  check(g, 'no state is selected by a flag or an item: only by its nodes', st.every((s) => same(Object.keys(s).sort(), ['at', 'id', 'layer', 'path'])));
}

// 3. Registry and scope -----------------------------------------------------------------------------------------------
{
  const g = 'registry', CFG = J('tools/story-sync/config.json'), SET = J('story/runtime-settings.json');
  const all = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', CH8, CH];
  check(g, 'scope: Prologue + Chapters 1-9 in the allowlist, the lock and the build; nothing unconsumed', same(CFG.chapters, all) && same(LOCK.chapters, all) && same(build.chapters.map((c) => c.id), all) && same(LOCK.notConsumed.chapters, []));
  check(g, 'the projection is pinned to storyboard ' + LOCK_PIN.slice(0, 7), LOCK.revision === LOCK_PIN, LOCK.revision);
  check(g, 'Chapter 9 keeps its canonical title and opens at ch9_front_door', (build.chapters.find((c) => c.id === CH) || {}).title === 'Chapter 9 — Home, Sweet Home' && C9.title === 'Home, Sweet Home' && C9.start === START_NODE);
  check(g, 'no pending binding remains (Chapter 9 reconciled, docs/119 section 13); no conditional-art file was added for it (the fifth, docs/121, touches no Chapter 9 surface)', !('pendingArtBindings' in SET) && SET.conditionalArt.length === 5 && !/chapter-09|"base": "home/.test(fs.readFileSync(path.join(ROOT, SET.conditionalArt[4]), 'utf8')) && !SET.conditionalArt.some((f) => /home/.test(f)));
  const items = new Set(), flags = new Set();
  scanJson(N, (k, v) => { if ((k === 'has' || k === 'lacks') && typeof v === 'string') items.add(v); if ((k === 'show' || k === 'use') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach((i) => items.add(i));
    if ((k === 'flag' || k === 'notFlag') && typeof v === 'string') flags.add(v); if (k === 'flagIs' && Array.isArray(v)) flags.add(v[0]); });
  const kit = [...items].sort(), reads = [...flags].filter((f) => !/^ch9_/.test(f)).sort();
  check(g, 'the arrival profiles name exactly the 13 earlier items and 10 earlier flags Chapter 9 reads; every item is obtainable', same(PROF.kit, kit) && same(PROF.reads, reads) && kit.length === 13 && reads.length === 10 && kit.every((i) => story.items[i] && !story.items[i].unobtainable), { kit, reads });
  check(g, '30 profiles, each case with and without the dispute; every profile sets all ten flags and holds only kit items', PROF.profiles.length === 30 && PROF.profiles.every((p) => same(Object.keys(p.flags).sort(), reads) && p.inv.every((i) => kit.includes(i)) && (!p.flags[UNLOCK] || p.flags.ch8_arrival_record_seen === true))
    && PROF.profiles.filter((p) => p.flags[UNLOCK] === true).length === 15 && PROF.profiles.filter((p) => p.flags[UNLOCK] === false).length === 15 && kit.every((i) => PROF.profiles.some((p) => p.inv.includes(i))));
}

// 4. Build ------------------------------------------------------------------------------------------------------------
{
  const g = 'build', mine = build.art.filter((a) => /Ch9_home_sweet_home\//.test(a.path));
  check(g, 'the build has the 11 story images (12 less the death) integrated at their canonical paths, unbound; no binding remains in the build', mine.length === 11 && mine.every((a) => a.binding === undefined && a.status === 'integrated') && build.art.every((a) => !a.binding), mine.length);
  for (const i of PROV.images) { const b = build.art.filter((a) => a.path === i.path);
    if (i.kind === 'death-screen') check(g, i.key + ' left build.art (the death runtime shows it)', b.length === 0);
    else check(g, i.key + ' is built from its canonical path (no binding) at the approved bytes, integrated', b.length === 1 && b[0].sha256 === i.sha256 && b[0].binding === undefined && b[0].status === 'integrated', b); }
  const scenes = [...new Set(Object.values(N).map((n) => n.scene || C9.scene))].sort(), focus = [...new Set(Object.values(N).map((n) => n.focus).filter(Boolean))].sort();
  const keys = (g2) => PROV.images.filter((i) => i.key.indexOf(g2 + ':') === 0 && !/#/.test(i.key)).map((i) => i.key.slice(g2.length + 1)).sort();
  check(g, 'the nodes use all 4 new scenes and Chapter 8\'s front door, and all 5 Focus A', same(scenes, keys('scenes').concat([DOOR]).sort()) && same(focus, keys('focus')), { scenes, focus });
  const doorPath = story.assets.scenes[DOOR], doorFile = path.join(ROOT, doorPath || 'missing');
  check(g, 'the front door is Chapter 8\'s own approved file (E03), used at ch9_front_door only, never copied into Chapter 9', doorPath === 'art/scenes/Ch8_there_goes_the_neighborhood/own_street/own_front_door.png' && fs.existsSync(doorFile) && sha256(fs.readFileSync(doorFile)) === DOOR_SHA
    && same(Object.keys(N).filter((id) => N[id].scene === DOOR), [START_NODE]) && N8[EXIT8].scene === DOOR && !PROV.images.some((i) => i.sha256 === DOOR_SHA || /front_door/.test(i.path)));
  const e = D9[0], i = PROV.images.find((x) => x.key === 'deathScreens:home/' + POPUP[0]);
  check(g, 'the death runtime has the one popup, owner-approved, integrated art at its canonical art/deaths/ path at 314x206 x2, unbound', D9.length === 1 && e.art && e.art.binding === undefined && e.artStatus === 'integrated' && e.id === CH + ':' + FATAL && e.popupStatus === 'owner-approved' && e.readyForGameplay === true && e.art && e.art.path === i.path && e.art.sha256 === i.sha256 && same(e.art.size, [314, 206]) && e.art.scale === 2, D9);
  check(g, 'every image any Chapter 9 node or popup names exists', scenes.map((k) => story.assets.scenes[k]).concat(focus.map((k) => story.assets.focus[k]), (story.assets.sceneStates['home/bathroom'] || []).map((s) => s.path), D9.map((x) => x.art && x.art.path)).every((p) => p && fs.existsSync(path.join(ROOT, p))));
  check(g, 'the build is the production profile', story.profile === 'production');
}

// 5. Narrative --------------------------------------------------------------------------------------------------------
{
  const g = 'narrative', nodes = Object.values(N), found = {};
  const cards = nodes.reduce((a, n) => a + n.choices.length, 0), entries = nodes.reduce((a, n) => a + ['show', 'use'].reduce((b, v) => b + Object.keys(n[v] || {}).length, 0), 0);
  scanJson(N, (k, v) => { if (k === 'check' && v && v.id) found[v.id] = v.need; });
  check(g, '40 nodes, 66 cards (3 of them BEGIN AGAIN), 9 SHOW / USE entries', nodes.length === 40 && cards === 66 && entries === 9 && nodes.reduce((a, n) => a + n.choices.filter((c) => c.restart).length, 0) === 3, { nodes: nodes.length, cards, entries });
  check(g, 'the three hidden d6 checks at their approved targets, and the screwdriver\'s USE twin under its own id; only the timed cylinder pull is helped', same(Object.keys(found).sort().map((k) => [k, found[k]]), Object.keys(CHECKS).sort().map((k) => [k, CHECKS[k]]))
    && nodes.every((n) => actions(n).filter((e) => e.check).every((e) => e.check.sides === 6 && same(e.check.mods || [], e.check.id === 'ch9_capsule_pull' ? [{ if: { flag: 'ch9_capsule_timed' }, add: 1 }] : []))), found);
  const rf = N.ch9_refill_focus, card = rf.choices.find((c) => c.id === 'screw'), twin = rf.use.ch7_flathead_screwdriver, strip = (e) => { const x = JSON.parse(JSON.stringify(e)); delete x.id; delete x.text; delete x.check.id; return x; };
  check(g, 'the screwdriver card and its USE twin are the same attempt: same condition, effects, target and prose; whichever is taken closes both', same(strip(card), strip(twin)) && same(card.if, { has: 'ch7_flathead_screwdriver', notFlag: 'ch9_refill_screw_attempted' }) && same(card.effects, { set: { ch9_refill_screw_attempted: true } }));
  const ends = Object.keys(N).filter((id) => N[id].end);
  check(g, 'three endings, the fatality and the two surviving ones, each offering only BEGIN AGAIN', same(ends, [FATAL, GOOD, BAD]) && ends.every((id) => N[id].choices.length === 1 && N[id].choices[0].restart === true && N[id].choices[0].text === 'BEGIN AGAIN'));
  check(g, FATAL + ': the approved popup copy, exactly: ' + POPUP[1], D9[0] && D9[0].title === POPUP[1] && same(D9[0].body, [POPUP[2]]) && !D9[0].subtitle && D9[0].artId === 'home/' + POPUP[0], D9[0]);
  check(g, 'ending C is the approved text, word for word, and has no popup', same(N[GOOD].text, ENDING_C) && !D9.some((e) => e.id === CH + ':' + GOOD));
  check(g, 'ending D ends "' + ENDING_D_LAST + '" after the allocation slip, and has no popup', N[BAD].text.length === 7 && N[BAD].text[6] === ENDING_D_LAST && N[BAD].text[4] === '\n\nALTERNATIVE SANITARY FACILITIES AVAILABLE\nAT YOUR PLACE OF EMPLOYMENT\n\n' && !D9.some((e) => e.id === CH + ':' + BAD));
  check(g, 'neither surviving ending says what happened next: no flush, relief, applause or epilogue', !/flush|relie|sigh|at last|finally/i.test(N[GOOD].text.join(' ')) && N[GOOD].text[4] === 'Nobody applauds.' && !/END CHAPTER|THE END/i.test(JSON.stringify([N[GOOD].text, N[BAD].text])));
  check(g, 'the cylinder stands upright in both lines (owner ruling 2026-12-29; the close-up as ED037 words it, docs/122); no line says it lies across', N.ch9_capsule.text[3] === 'A metal cylinder rises from the opening and lodges upright in the bowl. You recognize the Exposition emblem stamped on the end.' && N.ch9_capsule_focus.text[1] === 'The cylinder is wedged upright in the bowl. The pipe below it keeps producing short, regular thumps.'
    && !/lodges across|caught across/.test(JSON.stringify(N)));
  // Signs (the Chapter 8 typography ruling): a run in capitals only is its own paragraph, whichever conditional runs are shown.
  const val = (r) => (typeof r === 'string' ? r : r.desc || ''), isSign = (s) => /[A-Z]/.test(s) && !/[a-z]/.test(s) && s.trim()[0] !== '"', joined = []; let signs = 0;
  const runsOf = (id, a) => { if (!Array.isArray(a)) return; if (a.some((r) => r.text !== undefined)) return a.forEach((r) => runsOf(id, [].concat(r.text !== undefined ? r.text : r))); const cond = a.map((r, i) => (r.if ? i : -1)).filter((i) => i >= 0); signs += a.filter((r) => isSign(val(r))).length;
    for (let m = 0; m < 1 << cond.length; m++) { const s = a.filter((r, i) => !cond.includes(i) || (m >> cond.indexOf(i)) & 1).map(val);
      for (let i = 1; i < s.length; i++) if ((isSign(s[i]) || isSign(s[i - 1])) && !/\n$/.test(s[i - 1]) && !/^\n/.test(s[i])) joined.push(id + ': ' + s[i - 1].slice(-30) + ' + ' + s[i].slice(0, 30)); } };
  Object.entries(N).forEach(([id, n]) => { runsOf(id, n.text); actions(n).forEach((e) => [e, e.pass, e.fail].forEach((o) => o && runsOf(id, o.result))); });
  check(g, 'every standalone sign (33: 32, and the clock\'s panel alone on a return, docs/122) is its own paragraph, whichever conditional runs are shown; the household notice\'s status lines end with their blank line', signs === 33 && joined.length === 0 && /PENDING\n\n$/.test(N.ch9_hall_notice.text[2]), { signs, joined: joined.slice(0, 5) });
  check(g, 'Chapter 9 is the last chapter and no card leaves it', build.chapters[build.chapters.length - 1].id === CH && !/"chapter":/.test(JSON.stringify(N)));
  check(g, 'nobody else is home: no conversation, speaker, portrait or Chapter 9 cast entry', nodes.every((n) => n.mode !== 'dialogue' && !n.speaker && !n.portrait) && !Object.keys(story.cast).some((k) => /^ch9_|home|resident|spouse|wife|husband|child/.test(k)) && !PROV.images.some((i) => /portrait/.test(i.kind)));
  check(g, 'Chapter 9 adds no item: every item it gives or takes was obtainable before', !Object.keys(story.items).some((k) => /^ch9_/.test(k)));
  const seen = new Set([C9.start]); for (const q = [C9.start]; q.length;) for (const e of actions(N[q.shift()])) for (const o of [e, e.pass, e.fail]) if (o && o.to && !seen.has(o.to)) { seen.add(o.to); q.push(o.to); }
  check(g, 'every node is linked from ch9_front_door and every link lands on a node', seen.size === 40 && [...seen].every((id) => N[id]));
  const text = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().text), locked = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().locked), bad = [];
  const strings = (id, v, set) => { if (typeof v === 'string') { for (const ch of v) if (!/\s/.test(ch) && !set.has(ch)) bad.push(id + ' ' + ch); } else if (Array.isArray(v)) v.forEach((x) => strings(id, x, set)); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (['desc', 'say', 'act', 'text', 'think', 'title', 'body', 'description', 'result', 'pass', 'fail', 'name', 'objective'].includes(k)) strings(id, x, set); }); };
  Object.entries(N).forEach(([id, n]) => { strings(id, n.text, text); strings(id, n.objective, text); n.choices.forEach((c) => { strings(id, c.text, locked); strings(id, [c.result, c.pass, c.fail], text); }); ['show', 'use'].forEach((v) => Object.values(n[v] || {}).forEach((e) => strings(id, e, text))); });
  D9.forEach((e) => strings(e.id, { title: e.title, body: e.body }, text));
  check(g, 'every character of the chapter and its popup draws in the faces it is drawn in', bad.length === 0, [...new Set(bad)].slice(0, 10));
  const FB = require(path.join(ROOT, 'game/js/glyph-fallback.js')), quoted = Object.values(N).flatMap((n) => n.choices.map((c) => c.text)).filter((t) => /[“”]/.test(t));
  check(g, 'the two reasons on the bath card keep their curly quotation marks in the text and draw the straight one', same(quoted, ['WRITE “ALREADY WET.”', 'WRITE “PERSONAL.”']) && FB['“'] === '"' && FB['”'] === '"' && locked.has('"'));
}

// 6. The six-second hold ------------------------------------------------------------------------------------------------
{
  const g = 'hold', held = Object.keys(N).filter((id) => N[id].hold !== undefined);
  check(g, 'only ending C holds: 6000 ms after "Six seconds pass."', same(held, [GOOD]) && same(N[GOOD].hold, { after: 'Six seconds pass.', ms: 6000 }) && !Object.values(story.chapters).some((c) => c !== C9 && Object.values(c.nodes).some((n) => n.hold !== undefined)));
  const s0 = Rules.clone(Rules.begin(story, 1).state); s0.chapter = CH; s0.node = CLOCK; s0.flags[UNLOCK] = true;
  const r = Rules.step(story, s0, { choice: 'suspend' }), texts = r.events.filter((e) => e.t === 'text'), ev = texts.find((e) => e.hold);
  check(g, 'the rules name the hold on the ending\'s own text event: its paragraph, its run and its length', r.state.node === GOOD && texts.filter((e) => e.hold).length === 1 && ev && same(ev.hold, { para: 0, run: 2, ms: 6000 }) && ev.paras.length === 1 && same(ev.paras[0].map((x) => x.text), ENDING_C), ev && ev.hold);
  check(g, 'the suspension notice before it carries no hold, and the ending follows it', texts.length === 2 && !texts[0].hold && /AUTOMATIC SERVICES SUSPENDED/.test(JSON.stringify(texts[0].paras)) && r.events[r.events.length - 1].t === 'end');
  check(g, 'the transcript holds the whole ending as one paragraph: the hold changes no text and no state', same(r.state.transcript[r.state.transcript.length - 1].runs.map((x) => x.text), ENDING_C) && same(Object.keys(r.state).sort(), Object.keys(s0).sort())
    && same(Object.keys(r.state.flags).filter((f) => !same(r.state.flags[f], s0.flags[f])).sort(), ['ch9_automatic_services_suspended', 'ch9_ending']));
  const back = Rules.migrate(story, Rules.serialize(story, r.state, { presented: r.state.transcript.length })), res = back.ok && Rules.resume(story, back.state, back.cursor);
  check(g, 'a save resumed on ending C is not held again: the resume has no hold', back.ok && res && !res.events.some((e) => e.hold) && back.state.node === GOOD);
  const acc = Rules.step(story, s0, { choice: 'accept' });
  check(g, 'ending D and every other arrival have no hold', acc.state.node === BAD && !acc.events.some((e) => e.hold));
  // What the validator refuses (each a copy of the story with one thing wrong).
  const charset = require(path.join(ROOT, 'tools/story-import/import.js')).drawable();
  const refuses = (label, edit, why) => { const st = JSON.parse(JSON.stringify(story)); edit(st.chapters[CH].nodes); const v = Rules.validateStory(st, charset, { shapeOnly: true }), errs = (v.errors || []).filter((e) => /hold/.test(e)); check(g, 'refused: ' + label, errs.some((e) => why.test(e)), (v.errors || []).slice(0, 3)); };
  refuses('a hold after a run the text does not have', (n) => { n[GOOD].hold.after = 'Seven seconds pass.'; }, /exactly one plain run/);
  refuses('a hold after the last run (nothing would follow it)', (n) => { n[GOOD].hold.after = 'Nobody applauds.'; }, /no text follows/);
  refuses('a hold longer than 15 seconds, or not a whole number', (n) => { n[GOOD].hold.ms = 15001; }, /whole number from 1 to 15000/);
  refuses('a hold on a Focus A node', (n) => { n[CLOCK].hold = { after: 'A fresh notice has appeared in the window of the service clock.', ms: 1000 }; }, /narrative nodes only/);
  refuses('a hold with another field', (n) => { n[GOOD].hold.skippable = true; }, /hold/);
  const flow = fs.readFileSync(path.join(ROOT, 'game/js/story-flow.js'), 'utf8');
  check(g, 'the flow holds in its own phase and only typing can be skipped', /setPhase\('holding'\)/.test(flow) && /if \(F\.phase !== 'typing' \|\| modal\(\)\) return;/.test(flow) && /later\(h\.ms,/.test(flow));
}

// 7. Prologue - Chapter 8 against game main ---------------------------------------------------------------------------------
{
  const g = 'earlier';
  // The final editorial revision (docs/122) sits on top: its recorded parts, and only those, are put back as game main 7996ae8 built them.
  // The story as it stood before the two approved revisions since (docs/124): the final editorial revision (docs/122) undone first, then the
  // final release artwork corrections (docs/121). Each is undone exactly, and its own suite proves every change it made.
  const storyBefore = require('./final_release.js').before(require('./editorial_revision.js').before(story));
  let main = null;
  try { const b = { module: { exports: {} } }; vm.runInNewContext(execFileSync('git', ['show', MAIN + ':game/content/story.generated.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), b); main = Layout.relocate(b.module.exports.story); } catch (e) { main = null; }
  check(g, 'game main ' + MAIN.slice(0, 7) + '\'s build is readable (git)', !!main);
  if (main) {
    check(g, 'Prologue and Chapters 1-7: every node identical to game main', Object.keys(main.chapters).filter((c) => c !== CH8).every((c) => same(storyBefore.chapters[c], main.chapters[c])));
    const m8 = main.chapters[CH8].nodes, changed = Object.keys(storyBefore.chapters['chapter-08'].nodes).filter((id) => !same(storyBefore.chapters['chapter-08'].nodes[id], m8[id])), was = m8[EXIT8], now = storyBefore.chapters['chapter-08'].nodes[EXIT8];
    check(g, 'Chapter 8: only ch8_front_door changed', same(changed, [EXIT8]) && same(Object.keys(storyBefore.chapters['chapter-08'].nodes), Object.keys(m8)), changed);
    check(g, 'ch8_front_door: its one BEGIN AGAIN became exactly one CONTINUE into chapter-09; narration unchanged, END CHAPTER 8. included', same(Object.assign({}, now, { choices: null }), Object.assign({}, was, { choices: null })) && was.choices.length === 1 && was.choices[0].restart === true
      && same(now.choices, [{ id: CONTINUE, kind: 'continue', text: 'CONTINUE', chapter: CH }]) && now.text[now.text.length - 1] === 'END CHAPTER 8.' && now.end === true);
    const keep = (st) => { const a = JSON.parse(JSON.stringify(st.assets)); ['scenes', 'portraits', 'focus', 'sceneStates', 'artStates'].forEach((k) => Object.keys(a[k] || {}).forEach((x) => { if (/^(scene:|focus:)?home\//.test(x)) delete a[k][x]; })); return a; };
    check(g, 'every earlier asset binding is unchanged; Chapter 9 only adds its own', same(keep(storyBefore), keep(main)));
    check(g, 'items and cast are exactly game main\'s: Chapter 9 adds neither', same(storyBefore.items, main.items) && same(main.cast, storyBefore.cast));
    const f0 = main.initialState.flags, f1 = storyBefore.initialState.flags, add = Object.keys(f1).filter((f) => !(f in f0));
    check(g, 'initial flags only gain Chapter 9\'s (29)', Object.keys(f0).every((f) => same(f1[f], f0[f])) && add.length === 29 && add.every((f) => /^ch9_/.test(f)), add.length);
    // Every earlier art file, not only those the build names.
    const ls = (rev) => execFileSync('git', ['ls-tree', '-r', rev, 'art'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n').map((l) => l.split(/\s+/)).filter((x) => /\.png$/.test(x[3])).map((x) => [x[3], x[2]]);
    const old = ls(MAIN), bad = old.filter(([p, blob]) => { const f = path.join(ROOT, p); return !fs.existsSync(f) || gitBlob(fs.readFileSync(f)) !== FR.gitBlob(p, blob); });
    check(g, 'every earlier approved PNG is byte for byte game main\'s, but for the recorded corrections (' + old.length + ' files)', old.length > 500 && bad.length === 0, bad.slice(0, 5));
    // The engine: only the files the hold and the quotation marks need. Read from the commit Chapter 9 was released in, so
    // the check keeps saying what Chapter 9 changed after later engine work (docs/120).
    const RELEASED = '7c857d18fd2d';
    const blobAt = (rev, p) => { try { return execFileSync('git', ['rev-parse', rev + ':' + p], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { return null; } };
    const js = execFileSync('git', ['ls-tree', '--name-only', RELEASED, 'game/js/'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').map((f) => path.basename(f)).sort(), diff = js.filter((f) => blobAt(RELEASED, 'game/js/' + f) !== blobAt(MAIN, 'game/js/' + f));
    check(g, 'the engine differs from game main in exactly four files: the rules, the flow, the text surfaces and the glyph fallback', same(diff, ['glyph-fallback.js', 'rules.js', 'story-flow.js', 'surfaces.js']), diff);
    check(g, 'the page, its style and its other scripts are game main\'s', ['game/index.html', 'game/game.css'].every((p) => blobAt(RELEASED, p) !== null && blobAt(RELEASED, p) === blobAt(MAIN, p)));
  }
}

// Review starts (real playthroughs, tools/review/build-review-starts-ch09.js).
const RS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(), STARTS = RS.starts, START = Object.fromEntries(STARTS.map((s) => [s.id, s]));
const S9 = STARTS.filter((s) => /^ch9-/.test(s.id)), BRIDGES = S9.filter((s) => /^ch9-bridge-/.test(s.id)), IN9 = S9.filter((s) => !/^ch9-bridge-/.test(s.id));
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m; };
// A passage with nothing in it (the flow goes on past it, docs/119): REDEEM's one result line is the unfolded paper hat.
{
  const redeem = (id) => { const s = START[id], m = Rules.migrate(story, s.save), r = Rules.step(story, m.state, s.next); return r.events.filter((e) => e.t === 'text')[0].paras.map((p) => p.map((x) => x.text).join(' ')); };
  const flowSrc = fs.readFileSync(path.join(ROOT, 'game/js/story-flow.js'), 'utf8');
  check('hold', 'a result with no line to show is an empty passage, which the flow passes over; with the ticket folded it is the one line', same(redeem('ch9-node-home-parcel-intact'), ['']) && same(redeem('ch9-redeem-folded-ticket'), ['You unfold the little paper hat and smooth it flat.'])
    && /if \(!ev\.paras\.some\(function \(p\) \{ return p\.length; \}\)\) \{\n\s+shown \+= ev\.paras\.length;\n\s+return next\(\);/.test(flowSrc));
}

// 8. Bridge ------------------------------------------------------------------------------------------------------------
{
  const g = 'bridge';
  check(g, 'the review starts are built for this content', RS.version === story.version);
  const crossOver = (label, s0) => {
    const v = Rules.view(story, s0), r = enter(s0), s1 = r.state;
    check(g, label + ': one CONTINUE card, into ch9_front_door', v.end === true && v.cards.length === 1 && v.cards[0].kind === 'continue' && v.cards[0].text === 'CONTINUE' && v.cards[0].id === CONTINUE && s1.chapter === CH && s1.node === START_NODE && r.events.some((e) => e.t === 'chapter'));
    check(g, label + ': inventory, item marks, checks, seed and every flag carried unchanged; every Chapter 9 flag at its initial value', same(s1.inventory, s0.inventory) && same(s1.items, s0.items) && same(s1.checks, s0.checks) && s1.seed === s0.seed
      && Object.keys(s0.flags).every((f) => same(s1.flags[f], s0.flags[f])) && Object.keys(s1.flags).filter((f) => /^ch9_/.test(f)).every((f) => same(s1.flags[f], story.initialState.flags[f])));
    const shown = s1.transcript.slice(s0.transcript.length).filter((e) => e.src === 'text' && e.node === START_NODE).map((e) => e.runs.map((x) => x.text).join(' ')).join('\n');
    check(g, label + ': the opening is presented in full, once, on the same closed door', N[START_NODE].text.every((t) => shown.split(t).length === 2) && Rules.view(story, s1).scene === DOOR && Rules.view(story, s0).scene === DOOR);
    check(g, label + ': the objective becomes GET TO YOUR BATHROOM', s1.objective === 'GET TO YOUR BATHROOM', s1.objective);
  };
  for (const s of BRIDGES) { const s0 = restore(s.id).state; check(g, s.id + ': stands on ch8_front_door', s.node === CH8 + ':' + EXIT8 && s0.node === EXIT8); crossOver(s.id, s0); }
  const viaDoor = START['ch8-node-front-door'];
  crossOver('ch8-node-front-door (the genuine Chapter 8 arrival)', step(restore(viaDoor.id).state, viaDoor.next));
  check(g, 'no fatal Chapter 8 ending leads into Chapter 9: only ch8_front_door leaves', same(Object.keys(N8).filter((id) => N8[id].choices.some((c) => c.chapter)), [EXIT8]) && Object.keys(N8).filter((id) => N8[id].end && N8[id].choices.every((c) => c.restart)).length === 4);
  check(g, 'the bridges stand with and without the registered dispute', BRIDGES.length === 4 && BRIDGES.some((s) => restore(s.id).state.flags[UNLOCK] === true) && BRIDGES.some((s) => !restore(s.id).state.flags[UNLOCK]));
}

// 9. The four walks -------------------------------------------------------------------------------------------------------
{
  const g = 'walks', seen = Object.fromEntries(Object.keys(ROUTES).map((k) => [k, new Set()])), ends = new Set();
  const consumed = { [TOKEN]: 'ch9_token_offer', [TICKET]: 'ch9_home_claim_offer', [WASHER]: 'ch9_refill_focus', [PLANT]: 'ch9_kitchen' };
  for (const s of BRIDGES) {
    let st = enter(restore(s.id).state).state; const start = st.inventory.slice(), disputed = st.flags[UNLOCK] === true, lost = [], bad = [];
    for (const inp of s.route) { const b = st; st = step(st, inp); b.inventory.filter((i) => !st.inventory.includes(i)).forEach((i) => { lost.push(i); if (consumed[i] !== b.node) bad.push([i, b.node]); }); }
    const v = Rules.view(story, st);
    check(g, s.id + ': ' + s.route.length + ' inputs from the front door to ' + st.node + ', which offers only BEGIN AGAIN', (st.node === GOOD || st.node === BAD) && v.end && v.cards.length === 1 && v.cards[0].text === 'BEGIN AGAIN' && Rules.endCause(story, st) !== undefined);
    check(g, s.id + ': ' + (st.node === GOOD ? 'ending C, with the dispute registered and the services suspended' : 'ending D, nothing suspended'), st.node === GOOD ? disputed && st.flags.ch9_ending === 'private' && st.flags.ch9_automatic_services_suspended === true : st.flags.ch9_ending === 'frustrated' && !st.flags.ch9_automatic_services_suspended);
    check(g, s.id + ': only a consumed item left the inventory (' + (lost.join(', ') || 'none') + '); every other carried item is still held', bad.length === 0 && start.every((i) => st.inventory.includes(i) || lost.includes(i)), { bad, lost });
    check(g, s.id + ': the inherited dispute is as it arrived', (st.flags[UNLOCK] === true) === disputed);
    Object.keys(ROUTES).forEach((k) => seen[k].add(st.flags[k])); ends.add(st.node);
  }
  for (const k of Object.keys(ROUTES)) check(g, k + ': the walks take every route (' + ROUTES[k].join(', ') + ')', same([...seen[k]].sort(), ROUTES[k]), [...seen[k]]);
  check(g, 'the walks reach both surviving endings', same([...ends].sort(), [BAD, GOOD].sort()));
}

// 10. Starts --------------------------------------------------------------------------------------------------------------------
{
  const g = 'starts', lands = (s) => step(restore(s.id).state, s.next);
  const at = {}; IN9.forEach((s) => { at[s.id] = lands(s); });
  const reached = new Set(IN9.map((s) => at[s.id].node).concat([START_NODE]));
  check(g, 'the review starts land on all 40 nodes', reached.size === 40 && Object.keys(N).every((id) => reached.has(id)), Object.keys(N).filter((id) => !reached.has(id)));
  check(g, 'every one inside Chapter 9 stands on a Chapter 9 node and names its next input', IN9.length === 65 && IN9.every((s) => s.next && s.node.indexOf(CH + ':') === 0), IN9.length);
  const gest = Object.entries(N).flatMap(([id, n]) => ['show', 'use'].flatMap((v) => Object.keys(n[v] || {}).map((it) => [v, it, id])));
  check(g, 'every one of the 9 SHOW / USE entries has a start holding the item on its node', gest.length === 9 && gest.every(([v, it, id]) => IN9.some((s) => s.next.verb === v && s.next.item === it && s.node === CH + ':' + id && restore(s.id).state.inventory.includes(it))));
  for (const id of Object.keys(CHECKS)) for (const out of ['pass', 'fail']) {
    const s = START['ch9-roll-' + id.replace(/^ch9_/, '').replace(/_/g, '-') + '-' + out], e = s && actions(N[s.node.split(':')[1]]).find((x) => x.check && x.check.id === id);
    check(g, 'roll ' + id + ' ' + out + ': real dice go to ' + (e && e[out].to), s && e && at[s.id].node === e[out].to && at[s.id].checks[id] !== undefined, s && at[s.id].node);
  }
  const names = new Set(PROF.profiles.map((p) => p.name)), prof = S9.filter((s) => s.profile);
  check(g, 'a start stands on an arrival profile only for an item or flag no genuine playthrough carries, and says so', prof.length > 0 && prof.length < 20 && prof.every((s) => names.has(s.profile) && /^ARRIVAL PROFILE /.test(s.note)), prof.map((s) => s.id));
  const c = (id) => Rules.view(story, at[id]).cards.map((x) => x.id);
  check(g, 'the final clock offers SUSPEND and ACCEPT with the dispute, and only ACCEPT without it', same(c('ch9-clock-disputed'), ['suspend', 'accept']) && same(c('ch9-clock-undisputed'), ['accept']) && Rules.view(story, at['ch9-clock-undisputed']).locked.length === 0);
  check(g, 'the three ending starts end in C, D and D', at['ch9-ending-private'].node === GOOD && at['ch9-ending-frustrated-disputed'].node === BAD && at['ch9-ending-frustrated-undisputed'].node === BAD && at['ch9-ending-frustrated-disputed'].flags[UNLOCK] === true && !at['ch9-ending-frustrated-undisputed'].flags[UNLOCK]);
  // The conditional lines of the clock, as written to the transcript.
  const lines = (id) => at[id].transcript.filter((e) => e.node === CLOCK && e.src === 'text').map((e) => e.runs.map((x) => x.text).join(' ')).join('\n');
  check(g, 'with the dispute the clock shows CORRECTION REQUESTED; without it, that no discrepancy is registered; never both', /CORRECTION REQUESTED/.test(lines('ch9-clock-disputed')) && !/No discrepancy is registered/.test(lines('ch9-clock-disputed')) && /No discrepancy is registered/.test(lines('ch9-clock-undisputed')) && !/CORRECTION REQUESTED/.test(lines('ch9-clock-undisputed')));
}

// 11 + 12. Every state of the chapter, from every arrival profile, across dice --------------------------------------------------
{
  const g = 'endings', gi = 'inventory';
  const GIVES = Object.assign({ [BITS]: ['ch9_home_parcel_broken'] }, Object.fromEntries(RETURNED.map((i) => [i, ['ch9_home_parcel_intact']])));
  const TAKES = { [TOKEN]: ['ch9_token_offer'], [TICKET]: ['ch9_home_claim_offer'], [WASHER]: ['ch9_refill_focus'], [PLANT]: ['ch9_kitchen'] };
  const KEPT = PROF.kit.filter((i) => !TAKES[i]);
  const base = restore(BRIDGES[0].id).state;
  const reads = {}, scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return; for (const [k, x] of Object.entries(v)) { if (k === 'flag' || k === 'notFlag') acc.add(x); else if (k === 'flagIs') acc.add(x[0]); else scan(x, acc); } };
  for (const id of Object.keys(N)) { reads[id] = new Set(); scan(N[id], reads[id]); }
  for (let more = true; more;) { more = false; for (const n of Object.keys(N)) for (const e of actions(N[n])) for (const o of [e, e.pass, e.fail]) if (o && o.to) for (const f of reads[o.to]) if (!reads[n].has(f)) { reads[n].add(f); more = true; } }
  // Seeds chosen so that, together, every check both passes and fails (its roll is a function of the seed).
  const seeds = [], need = new Set(Object.keys(CHECKS).flatMap((c) => [c + ':pass', c + ':fail']));
  for (let sd = 1; sd < 5000 && need.size; sd++) { const got = Object.keys(CHECKS).map((c) => { const d = Rules.roll(sd, c, 6, 0); return d >= CHECKS[c] ? c + ':pass' : d + 1 < CHECKS[c] || c !== 'ch9_capsule_pull' ? c + ':fail' : null; }).filter((x) => x && need.has(x)); if (got.length) { seeds.push(sd); got.forEach((x) => need.delete(x)); } }
  const bad = [], badEnd = [], out = {}, gains = new Set(), losses = new Set(), landed = new Set(), used = new Set(), finals = [];
  let states = 0, clocks = 0;
  for (const seed of seeds) for (const p of PROF.profiles) {
    const e0 = Rules.clone(base); e0.seed = seed; e0.attempt = 0; Object.assign(e0.flags, p.flags); e0.inventory = p.inv.slice(); e0.items = {};
    const s0 = bare(step(e0, { choice: CONTINUE })), disputed = p.flags[UNLOCK] === true;
    const q = [s0], seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const s = q[i]; q[i] = null; states++; landed.add(s.node);
      if (new Set(s.inventory).size !== s.inventory.length) bad.push(['duplicate', s.node, s.inventory]);
      if ((s.flags[UNLOCK] === true) !== disputed) badEnd.push(['dispute rewritten', s.node, p.name]);
      const v = Rules.view(story, s);
      if (s.node === CLOCK) { clocks++; if (!same(v.cards.map((c) => c.id), disputed ? ['suspend', 'accept'] : ['accept']) || v.locked.length) badEnd.push(['clock cards', p.name, v.cards.map((c) => c.id)]); }
      if (N[s.node].end) { finals.push([p, s]); if (s.node === GOOD && !disputed) badEnd.push(['ending C without the dispute', p.name]); continue; }
      const ins = inputs(s); if (!ins.length) bad.push(['stuck', s.node]);
      for (const inp of ins) {
        const t = step(s, inp), plus = t.inventory.filter((x) => !s.inventory.includes(x)), minus = s.inventory.filter((x) => !t.inventory.includes(x));
        plus.forEach((x) => { gains.add(x + '@' + s.node); if (!(GIVES[x] || []).includes(s.node)) bad.push(['gained', x, s.node]); });
        minus.forEach((x) => { losses.add(x + '@' + s.node); if (!(TAKES[x] || []).includes(s.node)) bad.push(['lost', x, s.node]); });
        if (inp.verb) used.add(inp.verb + ' ' + inp.item + ' ' + s.node);
        Object.keys(t.checks).filter((c) => CHECKS[c] && !s.checks[c]).forEach((c) => { const e = actions(N[s.node]).find((x) => x.check && x.check.id === c); (out[c] = out[c] || new Set()).add(e.pass.to === t.node ? 'pass' : 'fail'); });
        // The claim rules, at the moment of redemption and of collection.
        if (s.node === 'ch9_home_claim_offer' && minus.includes(TICKET) && !(s.flags.ch8_property_forward_requested === true && !s.flags.ch5_property_claim_resolved && ['stored_all', 'stored_three'].includes(s.flags.property_record))) bad.push(['redeemed without a forwarded, unresolved claim', p.name]);
        if (s.node === 'ch9_home_parcel_intact' && plus.some((x) => x === s.flags.retained_item)) bad.push(['returned the retained item', p.name, plus]);
        if (s.node === 'ch9_home_parcel_broken' && inp.choice === 'collect' && s.inventory.includes(BITS) !== !plus.includes(BITS)) bad.push(['broken bits duplicated or withheld', p.name]);
        const k = JSON.stringify([t.node, t.inventory.slice().sort(), [...reads[t.node]].map((f) => t.flags[f]), Object.keys(t.checks).filter((c) => CHECKS[c]).sort()]);
        if (!seen.has(k)) { seen.add(k); q.push(bare(t)); }
      }
    }
  }
  console.log('  chapter walk: ' + states + ' states, ' + seeds.length + ' seeds x ' + PROF.profiles.length + ' arrival profiles; ' + clocks + ' final clocks, ' + finals.length + ' endings');
  const by = (id) => finals.filter(([, s]) => s.node === id), dis = (p) => p.flags[UNLOCK] === true;
  check(g, 'at every final clock (' + clocks + '), SUSPEND is offered exactly when ch8_arrival_disputed is true and ACCEPT always; nothing is shown as locked; the dispute is never rewritten; ending C is never reached without it', clocks > 100 && badEnd.length === 0, badEnd.slice(0, 6));
  check(g, 'every disputed arrival profile can reach both ending C and ending D; every undisputed one reaches ending D and never C', PROF.profiles.every((p) => by(BAD).some(([q]) => q === p) && by(GOOD).some(([q]) => q === p) === dis(p)));
  check(g, 'ending C holds for the itemless arrival and for every refill route: no item, repair or roll is needed for it', by(GOOD).some(([p, s]) => p.name === 'itemless:disputed' && s.inventory.length === 0) && same([...new Set(by(GOOD).map(([, s]) => s.flags.ch9_refill_route))].sort(), ROUTES.ch9_refill_route) && same([...new Set(by(BAD).map(([, s]) => s.flags.ch9_refill_route))].sort(), ROUTES.ch9_refill_route));
  check(g, 'every surviving ending is reached with a full cistern; ending C always with the services suspended, ending D never', finals.filter(([, s]) => s.node !== FATAL).every(([, s]) => s.flags.ch9_cistern_ready === true && (s.node === GOOD ? s.flags.ch9_ending === 'private' && s.flags.ch9_automatic_services_suspended === true : s.flags.ch9_ending === 'frustrated' && !s.flags.ch9_automatic_services_suspended)));
  const setters = []; Object.entries(story.chapters).forEach(([cid, c]) => Object.entries(c.nodes).forEach(([id, n]) => scanJson(n, (k, v) => { if (k === 'set' && v && Object.prototype.hasOwnProperty.call(v, UNLOCK)) setters.push(cid + ':' + id); })));
  check(g, 'ch8_arrival_disputed is set by the Chapter 8 correction request alone, and nothing in Chapter 9 sets or clears it', same(setters, [CH8 + ':ch8_arrival_correction']) && N8.ch8_arrival_correction.effects.set[UNLOCK] === true, setters);
  // No substitute: everything else Chapter 8 could have recorded, every kit item, each refill and bath route, no dispute.
  const noSub = Rules.clone(base); noSub.chapter = CH; noSub.node = CLOCK; noSub.inventory = PROF.kit.concat(['expo_examiner_badge', 'family_portrait_photo', 'termination_notice']).filter((i) => story.items[i]);
  Object.keys(noSub.flags).filter((f) => /^ch8_arrival_|^ch8_showroom/.test(f)).forEach((f) => { noSub.flags[f] = true; }); Object.assign(noSub.flags, { ch9_cistern_ready: true, ch9_refill_route: 'repaired', ch9_bath_route: 'manual', ch9_capsule_route: 'hand', ch9_washer_installed: true });
  const tried = [];
  for (const v of [false, undefined, null, 0, '', 'true', 1]) { const s = Rules.clone(noSub); if (v === undefined) delete s.flags[UNLOCK]; else s.flags[UNLOCK] = v; tried.push([String(v), Rules.view(story, s).cards.map((c) => c.id).join()]); }
  check(g, 'no substitute: with the record seen, NOT YET pressed, the diagnostic and the photograph verified and every item held, only a true dispute flag offers SUSPEND (missing, false and null give ACCEPT alone)', same(tried.filter(([v]) => ['false', 'undefined', 'null', '0', ''].includes(v)).map(([, c]) => c), Array(5).fill('accept')), tried);
  let refused = false; try { const s = Rules.clone(noSub); s.flags[UNLOCK] = false; Rules.step(story, s, { choice: 'suspend' }); } catch (e) { refused = true; }
  check(g, 'the rules refuse SUSPEND itself without the dispute', refused);

  check(gi, 'no state holds an item twice, is stuck, gains an item anywhere but the parcel hatch or loses one anywhere but where it is consumed; the claim rules hold at every redemption', bad.length === 0, bad.slice(0, 6));
  check(gi, 'the walk covers the whole chapter: all 40 nodes, every SHOW / USE entry, every check passing and failing', landed.size === 40 && used.size === 9 && Object.keys(CHECKS).every((c) => out[c] && out[c].size === 2), { nodes: landed.size, used: used.size, need: [...need], out: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]])) });
  check(gi, 'every return and every consumption happens somewhere in it', same([...gains].sort(), Object.entries(GIVES).flatMap(([i, l]) => l.map((n) => i + '@' + n)).sort()) && same([...losses].sort(), Object.entries(TAKES).flatMap(([i, l]) => l.map((n) => i + '@' + n)).sort()), { gains: [...gains], losses: [...losses] });
  check(gi, 'at both surviving endings every kit item that is not consumed is still held, whatever was done with it', finals.filter(([, s]) => s.node !== FATAL).every(([p, s]) => p.inv.filter((i) => KEPT.includes(i)).every((i) => s.inventory.includes(i))));
  check(gi, 'the washer is gone exactly when it was fitted, the plant exactly when it was put on the sill, the token exactly when it was spent', finals.every(([p, s]) => (!p.inv.includes(WASHER) || s.inventory.includes(WASHER) !== (s.flags.ch9_washer_installed === true)) && (!p.inv.includes(TOKEN) || s.inventory.includes(TOKEN) !== (s.flags.ch9_token_spent === true))
    && (s.flags.ch9_plant_home !== true || !s.inventory.includes(PLANT))));
  const claim = finals.filter(([, s]) => s.flags.ch9_home_claim_resolved === true);
  check(gi, 'a redeemed claim always surrenders the ticket, and unfolds it first when it was a paper hat', claim.length > 0 && claim.every(([p, s]) => !s.inventory.includes(TICKET) && (p.flags.ch5_hat_folded !== true || (s.flags.ch5_hat_folded === false && s.flags.ch9_ticket_unfolded === true))) && claim.some(([p]) => p.flags.ch5_hat_folded === true));
  check(gi, 'no claim is offered when forwarding was never requested or the claim was already resolved in Chapter 5', !claim.some(([p]) => p.flags.ch8_property_forward_requested !== true || p.flags.ch5_property_claim_resolved === true) && finals.some(([p]) => /^claim-not-forwarded|^prior-claim-resolved/.test(p.name)));
  check(gi, 'the itemless arrival reaches both endings holding nothing', finals.filter(([p]) => /^itemless/.test(p.name)).every(([, s]) => s.inventory.length === 0));
}

// 13. Death, RETRY, CHECKPOINT ----------------------------------------------------------------------------------------------
{
  const g = 'deaths', s = START['ch9-fatal-signed-for'], m = restore(s.id), s0 = m.state, r = Rules.step(story, s0, s.next), s1 = r.state;
  check(g, 'one real playthrough: the failed pull at ch9_capsule_commit ends at ch9_f01 with its popup', s0.node === 'ch9_capsule_commit' && s1.node === FATAL && N[FATAL].end && D9[0].id === CH + ':' + FATAL && Rules.endCause(story, s1) !== undefined && s1.checks.ch9_capsule_pull !== undefined);
  const pts = Rules.trackPoints(story, m.points, s0, s.next, r), un = (x) => x && (x.state || x);
  const retry = un(pts && pts.retry && Rules.restoreFrom(story, s1, pts, 'retry')), cp = un(pts && pts.checkpoint && Rules.restoreFrom(story, s1, pts, 'checkpoint'));
  check(g, 'RETRY restores the deciding state, CHECKPOINT the Chapter 9 entry at the front door with the arrival inventory, each in a new attempt', retry && retry.node === s0.node && same(retry.inventory, s0.inventory) && retry.attempt > (s0.attempt || 0)
    && cp && cp.chapter === CH && cp.node === START_NODE && cp.attempt > (s0.attempt || 0) && Object.keys(cp.flags).filter((f) => /^ch9_/.test(f)).every((f) => same(cp.flags[f], story.initialState.flags[f])), { retry: retry && retry.node, cp: cp && cp.node });
  check(g, 'neither restore changes the inherited dispute or any other earlier flag', [retry, cp].every((x) => x && Object.keys(s0.flags).filter((f) => !/^ch9_/.test(f)).every((f) => same(x.flags[f], s0.flags[f]))));
  check(g, 'the two surviving endings have no restore points to offer: they are not deaths', [GOOD, BAD].every((id) => !DEATHS.some((e) => e.when && e.when.end === CH + ':' + id)));
}

// 14. Walk policy -------------------------------------------------------------------------------------------------------------
{
  const g = 'walk', imp = fs.readFileSync(path.join(ROOT, 'tools/story-import/import.js'), 'utf8'), w = build.stats.witness;
  check(g, 'the importer walks Chapter 9 behind a fifth barrier from its arrival profiles, exhaustively (it is not a witness chapter)', /\['chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09'\]/.test(imp) && /ch09Entries\(story\)/.test(imp) && w && same(w.chapters, ['chapter-06', 'chapter-07']) && !w.proofs.some((p) => p.chapter === CH));
  check(g, 'the build was validated by that walk: 10 chapters, 954 nodes, all 64 endings reached, 147 checks; no Chapter 9 conditional text is always shown', build.stats.chapters === 10 && build.stats.nodes === 954 && build.stats.endings === 64 && build.stats.endingsReached === 64 && build.stats.checks === 147 && !build.stats.runsAlwaysShown.some((x) => /chapter-09/.test(x)), build.stats);
}

// 15. Saves --------------------------------------------------------------------------------------------------------------------
{
  const g = 'saves', FIX = 'game/qa/fixtures/ch09_save_compat/', idx = J(FIX + 'index.json');
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, FIX + 'main-saves.json.gz'))), SAVES = JSON.parse(raw.toString('utf8'));
  check(g, 'the fixture is 109 Chapter 8 saves game main ' + MAIN.slice(0, 7) + ' wrote, hash-pinned', idx.main === MAIN && idx.count === 109 && Object.keys(SAVES).length === 109 && sha256(raw) === idx.sha256 && same(Object.keys(SAVES).sort(), Object.keys(idx.saves).sort()) && idx.version !== story.version);
  let crossed = 0, ok = 0; const bad = [];
  for (const [k, sv] of Object.entries(SAVES)) {
    const was = JSON.parse(sv), ws = was.state, m = Rules.migrate(story, sv), ns = m.ok && m.state;
    if (m.ok && ns.chapter + ':' + ns.node === idx.saves[k].node && was.version === idx.version && same(ns.inventory, ws.inventory) && same(ns.items, ws.items)
      && Object.keys(ws.flags).every((f) => same(ns.flags[f], ws.flags[f])) && same(Object.keys(ns.checks).sort(), Object.keys(ws.checks).sort()) && Object.keys(ns.flags).filter((f) => /^ch9_/.test(f)).every((f) => same(ns.flags[f], story.initialState.flags[f]))) ok++; else bad.push([k, m.reason]);
    if (m.ok && idx.saves[k].route) {
      const door = idx.saves[k].route.reduce(step, enter(ns).state), r = enter(door).state;
      check(g, 'main save ' + k + ': its recorded walk still reaches the front door, which now continues into Chapter 9 carrying its inventory, marks and flags', door.node === EXIT8 && same(Rules.view(story, door).cards.map((c) => c.text), ['CONTINUE']) && r.chapter === CH && r.node === START_NODE && same(r.inventory, door.inventory) && same(r.items, door.items) && Object.keys(door.flags).every((f) => same(r.flags[f], door.flags[f])));
      crossed++;
    }
  }
  check(g, 'all 109 main saves migrate at the same node with their inventory, marks, flags and checks; every Chapter 9 flag starts at its initial value', ok === 109 && bad.length === 0, bad.slice(0, 4));
  check(g, 'the four main walks crossed into Chapter 9', crossed === 4, crossed);
  // A main save already standing on ch8_front_door, the old end of the game, now offers the CONTINUE.
  const k = 'ch8-node-front-door', done = step(Rules.migrate(story, SAVES[k]).state, idx.saves[k].next), old = JSON.parse(Rules.serialize(story, done, { presented: done.transcript.length }));
  old.version = idx.version;
  const m = Rules.migrate(story, JSON.stringify(old));
  check(g, 'a save of the previous version resting on the old last screen (the front door, BEGIN AGAIN) offers CONTINUE into Chapter 9', m.ok && m.state.node === EXIT8 && same(Rules.view(story, m.state).cards.map((c) => c.text), ['CONTINUE']) && enter(m.state).state.node === START_NODE, m.reason);
  const fatal = Object.keys(idx.saves).filter((x) => /^ch8-fatal-/.test(x));
  check(g, 'the four main saves one input before a Chapter 8 fatality still die there with BEGIN AGAIN (no hand-off from a death)', fatal.length === 4 && fatal.every((x) => { const s = step(Rules.migrate(story, SAVES[x]).state, idx.saves[x].next), v = Rules.view(story, s); return N8[s.node].end && s.node !== EXIT8 && same(v.cards.map((c) => c.text), ['BEGIN AGAIN']); }));
  const bad9 = [];
  for (const s of S9) {
    const a = step(restore(s.id).state, s.next || { choice: CONTINUE }), again = Rules.serialize(story, a, { presented: a.transcript.length }), back = Rules.migrate(story, again);
    if (!back.ok || !same(back.state, a) || Rules.serialize(story, back.state, { presented: back.state.transcript.length }) !== again) bad9.push(s.id);
  }
  check(g, 'every Chapter 9 review save restores; after its next input it saves and resumes to the identical state (' + S9.length + ')', S9.length === 69 && bad9.length === 0, bad9);
}

const failed = results.filter((r) => !r.ok), by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch09_results.json'), JSON.stringify({ schema: 'cyoa-ch09-validation-v1', storyboard: LOCK.revision, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 9 validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
