#!/usr/bin/env node
// Chapter 8 - There Goes the Neighborhood gameplay integration (docs/117). Node only. Follows validate_ch07.js.
//
//   intake      the 38 approved Chapter 8 records installed byte for byte (art/neighborhood.provenance.json, reconciled in docs/117 section 13):
//               SHA-256, git blob, size, native dimensions, colour type (item slots binary alpha); each canonical record integrated
//               with assetPath = its path, its notes naming the bytes first; exactly the owner-approved selection (39 files with B04a), no
//               superseded candidate (the service footway is v02) and no review enlargement
//   conditional B04a, the emptied bottle return: bytes, the storyboard proposal's one state, and the engine's selection of it
//               while ch8_service_token_taken is set, also once the token is spent
//   registry    scope (Prologue + Chapters 1-9), the pinned projection, no Chapter 8 binding pending (reconciled), the arrival profiles
//   build       every story image built from its canonical path at the approved bytes, integrated, unbound; the four deaths reach the
//               death runtime with integrated art (out of build.art, as for the earlier chapters); Chapter 7's residential street is used directly, never copied
//   narrative   60 nodes, 140 cards, 19 SHOW / USE, 10 checks, 4 fatal endings, the front door, which hands off into Chapter 9 (docs/119);
//               the approved popup copy, exactly; no home interior; the neighbor is never given a face or a cast entry
//   earlier     Prologue - Chapter 7 equal game main's build; only ch7_final_exit changed (its CONTINUE into Chapter 8)
//   bridge      ch7_final_exit on real playthroughs of its three exit routes: one CONTINUE into ch8_arrival, everything carried
//   walks       four walks to the front door, together taking every opening, utility, refuse and lighting route
//   starts      the Chapter 8 review starts: every node, every SHOW / USE, every pickup, every roll both ways, every fatality
//   inventory   every state of the chapter from the full kit, across dice: each item gained once and only where it is given; only the
//               four consumed components ever leave; every other carried item is still held at the front door
//   items       the three new items: art, copy, READ; acquisition and spending rules; the selector handle and the inherited kit
//   deaths      each fatality on a real playthrough: its popup, RETRY and CHECKPOINT restore points
//   exit        the front door: one CONTINUE into Chapter 9 (docs/119; BEGIN AGAIN until it existed)
//   walk        the importer's Chapter 8 policy (fourth barrier, walked exhaustively from its arrival profiles)
//   saves       Chapter 7 saves written by game main b7a1d00 migrate into this build and cross into Chapter 8 carrying everything;
//               every Chapter 8 review start saves and resumes to the identical state
// Writes game/qa/ch08_results.json. Exit code 1 on any failure.
'use strict';
const fs = require('fs');
const path = require('path');
const Layout = require('./art_layout.js'); // docs/118: earlier builds and receipts name the paths before the art/ move
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const FR = require('./final_release.js'); // the approved final release corrections (docs/121): FR64, FR65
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
// Reconciled (docs/117 section 13): the storyboard gave each record its production assetPath and was published from game main d109b73 as
// integrating the 38 records; the pending binding is gone. Before it: storyboard main
// 4e59bec, the merge of PR #100 (story/ as 20586a4 of its branch).
// docs/119: Chapter 9 integration, pinned to the storyboard review branch integration/ch09-gameplay-20261229 (its activation commit, the
// last that changes story/). Chapter 8 changed only at the front door (the hand-off into Chapter 9).
const LOCK_PIN = '565fcb7054552d110f9fc0328f3bf51099c4b136'; // the 1.0.0 rehearsal: LOCAL storyboard branch release/1.0.0-storyboard-rehearsal-20261231, ten chapter statuses on top of db9718d and nothing else; not published, re-pin to the published commit (docs/136). Before it, the combined final release candidate (storyboard review branch integration/final-release-combined-20261231 db9718d, not published; docs/124): the final release artwork (docs/121, reviewed alone at 78e3bfb), the final editorial revision (docs/122, reviewed alone at 62e8715) and the two corrections of 2026-12-31; re-pin to storyboard main after its merge; before it: storyboard main fa13b6e, the merge of PR #106 (the Chapter 9 art reconciliation, docs/119 section 13); before it d2776ee, the merge of PR #105; // before it: storyboard main 28b984b, the merge of PR #102: art filed by chapter and location (docs/118); before it: storyboard main, the merge of PR #101, the Chapter 8 art reconciliation (story/ as 8c953a4 of its branch)
const REGISTERED = '19aa3af918f32140cb9b6584225e7bb63ea7f458'; // the storyboard revision the PNGs were copied from
const SHA_SET = '6ae42dd73b55d718b44e55dd385d9d63fa88a076a3ba156c40624f9c0b8aa3ce'; // sha256 of the 39 sorted native SHA-256s of CH8_APPROVED_ART_BINDINGS.json (approval 58ccbbf1)
const WORDS_SHA = '64e0018be4700b1ac9a95d7aea7948e2c116e8a49bb18fa866168b663cd64a34'; // sha256 of story/chapters/chapter-08.draft.json before the sign paragraphs (game 65e8b1b): the owner-approved text
const FOOTWAY_V02 = 'fad04a2b371257b895c336581da6ce27b7b86950c453bc2814540bc93bf85729'; // C02_service_footway_v02_314x206.png
const B04A = '1dbc4d0f3c6a63916586b4ec3644968e6517e94c776f524a4b959acedb5e9c22';
const MAIN = 'b7a1d00fbff8f4d27a8871b54aa9adb609c08916'; // game main before Chapter 8
const KINDS = { scene: 17, focus: 11, 'item-slot': 3, 'item-inspect': 3, 'death-screen': 4 };
const SIZE = { scene: [314, 206], 'death-screen': [314, 206], focus: [564, 278], 'item-slot': [96, 96], 'item-inspect': [565, 451] };
const ALPHA = ['item-slot'];
const STREET = 'transportation/residential_street';
const TOKEN = 'ch8_local_service_token', BULLETIN = 'ch8_evening_bulletin', WASHER = 'ch8_household_washer';
const CH8_ITEMS = [TOKEN, BULLETIN, WASHER];
const BITS = 'broken_property_bits', CARTRIDGE = 'ch5_foam_release_cartridge';
// OWNER_APPROVAL_RECEIPT.json popupCopy (58ccbbf1), exact.
const POPUPS = { ch8_f01: ['ch8_surface_restored', 'SURFACE RESTORED', 'Thank you for helping us maintain a uniform pavement.'], ch8_f02: ['ch8_deposit_received', 'DEPOSIT RECEIVED', 'Your container has been accepted. No further action is required.'],
  ch8_f03: ['ch8_no_interruption', 'NO INTERRUPTION TO SERVICES', 'All municipal utilities are operating normally.'], ch8_f04: ['ch8_breaking_news', 'BREAKING NEWS', 'The evening edition has been delivered.'] };
const CHECKS = { ch8_pavement_plate: 4, ch8_bottle_token_reach: 5, ch8_bridge_handle_card: 3, ch8_bridge_handle_use: 3, ch8_bridge_run: 4, ch8_news_screwdriver_card: 2, ch8_news_screwdriver_use: 2, ch8_news_spoon_card: 4, ch8_news_spoon_use: 4, ch8_news_bare_hand: 5 };
const ROUTES = { ch8_opening_route: ['crossing', 'garden_dry', 'garden_wet', 'pavement_shortcut'], ch8_utility_route: ['bridge_run', 'footway', 'handle', 'token'], ch8_refuse_route: ['around', 'bulletin', 'cartridge', 'stapler'], ch8_lighting_route: ['band', 'ordinary'] };
const EXITS = ['central_parcel_office', 'residential_collection_point', 'transportation_exchange'];
const PROV_FILE = 'art/neighborhood.provenance.json', COND_FILE = 'art/neighborhood.conditional-art.json';
const PROV = J(PROV_FILE), COND = J(COND_FILE), ART = J('story/artwork.draft.json'), LOCK = J('story/canon.lock.json');
const CH = 'chapter-08', C8 = story.chapters[CH], N = C8 ? C8.nodes : {}, N7 = story.chapters['chapter-07'].nodes;
const DEATHS = require('../content/death-presentations.generated.js').entries;
const D8 = DEATHS.filter((e) => e.id.indexOf(CH + ':') === 0);
const FATAL = Object.keys(POPUPS);

function record(key) {
  const g = key.slice(0, key.indexOf(':')), [id, v] = key.slice(key.indexOf(':') + 1).split('#'), r = (ART[g] || {})[id];
  return !r || !v ? r || null : r[v];
}
const notedSha = (rec) => rec && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(String(rec.notes || '')) || [])[1];
function png(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), depth: buf[24], type: buf[25], interlace: buf[28], trns: buf.includes(Buffer.from('tRNS')) }; }
// The alpha channel of an 8-bit RGBA, non-interlaced PNG; null for anything else (validate_ch06.js).
function alphaValues(buf) {
  const p = png(buf);
  if (p.type !== 6 || p.depth !== 8 || p.interlace !== 0) return null;
  const idat = []; let o = 8;
  while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IDAT') idat.push(buf.slice(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = 4, stride = p.w * bpp, out = Buffer.alloc(p.h * stride);
  for (let y = 0; y < p.h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * stride + x] = (row[x] + pred) & 255;
    }
  }
  const vals = new Set(); let hidden = 0;
  for (let i = 0; i < out.length; i += 4) { vals.add(out[i + 3]); if (out[i + 3] === 0 && (out[i] || out[i + 1] || out[i + 2])) hidden++; }
  return { vals: [...vals].sort((x, y) => x - y), hidden };
}
const scanJson = (v, fn) => JSON.stringify(v, (k, x) => { fn(k, x); return x; });
const actions = (n) => n.choices.concat(...['show', 'use'].map((v) => Object.values(n[v] || {})));

// 1. Intake ---------------------------------------------------------------------------------------------------------
{
  const g = 'intake', imgs = PROV.images;
  check(g, 'the provenance file records the 38 Chapter 8 files, reconciled (it began as their pending binding)', PROV.schema === 'cyoa-art-provenance-v1' && imgs.length === 38 && /^RECONCILED \(game docs\/117 section 13, 2026-12-27\)/.test(PROV.binding) && /Earlier, PENDING INTEGRATION \(docs\/104 section 3; game docs\/117\)/.test(PROV.binding));
  const byKind = {}; imgs.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + 1; });
  check(g, 'by kind: 17 scenes, 11 Focus A, 3 item slots, 3 item inspections, 4 fatality aftermaths', same(Object.keys(KINDS).sort().map((k) => [k, byKind[k]]), Object.keys(KINDS).sort().map((k) => [k, KINDS[k]])), byKind);
  const shas = [...new Set(imgs.map((i) => i.sha256).concat(COND.references.map((r) => r.sha256)))].sort();
  check(g, 'with B04a, 39 distinct images: exactly the owner-approved native files (approval 58ccbbf1)', shas.length === 39 && sha256(Buffer.from(shas.join('\n'))) === SHA_SET, sha256(Buffer.from(shas.join('\n'))));
  check(g, 'every image was copied from the pinned registration and names its approved review source, never an enlargement', imgs.every((i) => i.registered.revision === REGISTERED && /^assets\/selected\/pending-integration\//.test(i.registered.path)
    && /^[0-9a-f]{40}$/.test(i.source.commit) && /^docs\/chapter-08\/artwork\/review\//.test(i.source.path) && !/preview|_[2-9]x|enlarg/i.test(i.source.path) && i.source.gitBlob === i.gitBlob));
  const foot = imgs.find((i) => i.key === 'scenes:neighborhood/service_footway');
  check(g, 'the service footway is the approved C02 v02 frame; no v01 candidate is named', foot && foot.sha256 === FOOTWAY_V02 && /C02_service_footway_v02_/.test(foot.source.path) && !imgs.some((i) => /C02_[a-z_]*v01/.test(i.source.path)), foot && foot.source.path);
  for (const i of FR.current(imgs)) {
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    const alpha = ok && ALPHA.includes(i.kind) ? alphaValues(buf) : null;
    check(g, i.key + ': installed byte for byte at its suggested path, native ' + SIZE[i.kind].join('x') + (ALPHA.includes(i.kind) ? ' RGBA, binary alpha, no hidden colour' : ' opaque') + '; the record integrated at this path, its notes naming these bytes first',
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.w === SIZE[i.kind][0] && p.h === SIZE[i.kind][1] && p.depth === 8 && p.w === i.width && p.h === i.height
      && (ALPHA.includes(i.kind) ? (p.type === 6 && alpha && same(alpha.vals, [0, 255]) && alpha.hidden === 0) : (p.type === 2 || (p.type === 3 && !p.trns)))
      && rec && rec.status === 'integrated' && rec.assetPath === i.path && rec.suggestedFilename === i.path && notedSha(rec) === i.sha256, { path: i.path, png: p, rec: rec && [rec.status, rec.assetPath, rec.suggestedFilename], alpha });
  }
  const onDisk = [];
  const walkDir = (d) => fs.existsSync(path.join(ROOT, d)) && fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walkDir(d + '/' + e.name) : onDisk.push(d + '/' + e.name)));
  ['scenes', 'focus', 'items', 'deaths'].forEach((t) => walkDir('art/' + t + '/Ch8_there_goes_the_neighborhood'));
  check(g, 'the Chapter 8 art folders hold exactly the 39 approved files and the FR64 lighting band (docs/121), nothing else', same(onDisk.sort(), imgs.map((i) => i.path).concat(COND.references.map((r) => r.path), FR.added.filter((r) => r.path.includes('/Ch8_')).map((r) => r.path)).sort()) && onDisk.length === 40, onDisk.length);
}

// 2. Conditional artwork --------------------------------------------------------------------------------------------
{
  const g = 'conditional', r = COND.references[0], f = path.join(ROOT, r.path), buf = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.alloc(0), p = buf.length ? png(buf) : {};
  check(g, 'one approved reference, B04a (the emptied bottle return), at the registration revision', COND.schema === 'cyoa-conditional-art-v1' && COND.references.length === 1 && COND.storyboard.revision === REGISTERED && r.surface === 'focus' && r.base === 'neighborhood/bottle_return' && r.sha256 === B04A);
  check(g, 'B04a: byte for byte at ' + r.path + ', 564x278 opaque', sha256(buf) === B04A && gitBlob(buf) === r.gitBlob && p.w === 564 && p.h === 278 && (p.type === 2 || (p.type === 3 && !p.trns)));
  check(g, 'its one state: the close-up at ch8_bottle_return while ch8_service_token_taken is set (the item itself is not read)', same(COND.states, { 'focus:neighborhood/bottle_return': [{ id: 'bottle_return_empty', ref: 'bottle_return_empty', at: [CH + ':ch8_bottle_return'], if: { flag: 'ch8_service_token_taken' } }] })
    && same(story.assets.artStates['focus:neighborhood/bottle_return'].map((s) => [s.id, s.path, s.at, s.if]), [['bottle_return_empty', r.path, [CH + ':ch8_bottle_return'], { flag: 'ch8_service_token_taken' }]]));
  // The engine's own selection. Past the next block there is no way back to the grocer, so "after the token is spent" is a
  // constructed state here: the flag alone decides.
  const at = (flags, inv) => { const s = Rules.clone(Rules.begin ? Rules.begin(story, 1).state || Rules.begin(story, 1) : Rules.start(story, 1)); s.chapter = CH; s.node = 'ch8_bottle_return'; Object.assign(s.flags, flags); s.inventory = inv; return Rules.artAt(story, s).focus.id || null; };
  check(g, 'the engine draws B04 before the token is taken and B04a after: held, and spent', same([at({}, []), at({ ch8_service_token_taken: true }, [TOKEN]), at({ ch8_service_token_taken: true, ch8_service_token_spent: true }, [])], [null, 'bottle_return_empty', 'bottle_return_empty']));
  const reach = (from) => { const seen = new Set([from]); for (const q = [from]; q.length;) for (const e of actions(N[q.shift()])) for (const o of [e, e.pass, e.fail]) if (o && o.to && !seen.has(o.to)) { seen.add(o.to); q.push(o.to); } return seen; };
  check(g, 'the token can only be spent beyond the point of no return (no way back to the bottle return)', !reach('ch8_next_block').has('ch8_bottle_return') && reach('ch8_shops_approach').has('ch8_bottle_return'));
}

// 3. Registry and scope -----------------------------------------------------------------------------------------------
{
  const g = 'registry', CFG = J('tools/story-sync/config.json'), SET = J('story/runtime-settings.json');
  const all = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', CH, 'chapter-09'];
  check(g, 'scope: Prologue + Chapters 1-9 in the allowlist, the lock and the build; nothing unconsumed', same(CFG.chapters, all) && same(LOCK.chapters, all) && same(build.chapters.map((c) => c.id), all) && same(LOCK.notConsumed.chapters, []));
  check(g, 'the projection is pinned to storyboard ' + LOCK_PIN.slice(0, 7), LOCK.revision === LOCK_PIN, LOCK.revision);
  check(g, 'Chapter 8 keeps its canonical title and opens at ch8_arrival', (build.chapters.find((c) => c.id === CH) || {}).title === 'Chapter 8 — There Goes the Neighborhood' && C8.title === 'There Goes the Neighborhood' && C8.start === 'ch8_arrival');
  check(g, 'no pending binding remains (Chapter 8 reconciled, docs/117 section 13; Chapter 9 too, docs/119 section 13); its conditional-art file is listed, before the final release corrections (docs/121)', !('pendingArtBindings' in SET) && SET.conditionalArt.length === 5 && SET.conditionalArt[3] === COND_FILE && SET.conditionalArt[4] === 'art/final_release.conditional-art.json');
  const prof = J('tools/story-import/ch08-arrival-profiles.json'), reads = new Set();
  scanJson(N, (k, v) => { if ((k === 'has' || k === 'lacks') && typeof v === 'string') reads.add(v); if ((k === 'show' || k === 'use') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach((i) => reads.add(i)); });
  const kit = [...reads].filter((i) => !CH8_ITEMS.includes(i)).sort();
  check(g, 'the arrival profiles: three exit routes x (itemless, full kit); the kit is exactly the 16 earlier items Chapter 8 reads, each obtainable', prof.profiles.length === 6 && kit.length === 16 && same(prof.kit.slice().sort(), kit) && kit.every((i) => story.items[i] && !story.items[i].unobtainable)
    && same([...new Set(prof.profiles.map((p) => p.flags.ch7_exit_route))].sort(), EXITS) && EXITS.every((r) => same(prof.profiles.filter((p) => p.flags.ch7_exit_route === r).map((p) => p.inv), [[], prof.kit])), { kit });
}

// 4. Build ------------------------------------------------------------------------------------------------------------
{
  const g = 'build', mine = build.art.filter((a) => /neighborhood\/|\/ch8_/.test(a.path));
  check(g, 'the build has the 34 story images (38 less the four deaths) integrated at their canonical paths, unbound, B04a as a conditional reference and the FR64 lighting band as another (docs/121); no binding remains in the build (Chapter 9 reconciled, docs/119 section 13)', mine.length === 36 && mine.filter((a) => a.conditional === COND_FILE).length === 1 && mine.filter((a) => a.conditional === 'art/final_release.conditional-art.json').length === 1 && mine.filter((a) => !a.conditional && a.binding === undefined && a.status === 'integrated').length === 34 && build.art.every((a) => !a.binding || a.binding === 'art/home.provenance.json'), mine.length);
  for (const i of FR.current(PROV.images)) {
    const b = build.art.filter((a) => a.path === i.path);
    if (i.kind === 'death-screen') check(g, i.key + ' left build.art (the death runtime shows it)', b.length === 0);
    else check(g, i.key + ' is built from its canonical path (no binding) at the approved bytes, integrated', b.length && b.every((a) => a.sha256 === i.sha256 && a.kind === i.kind && a.binding === undefined && a.status === 'integrated'));
  }
  const scenes = [...new Set(Object.values(N).map((n) => n.scene || C8.scene))].sort(), focus = [...new Set(Object.values(N).map((n) => n.focus).filter(Boolean))].sort();
  const keys = (g2) => PROV.images.filter((i) => i.key.indexOf(g2 + ':') === 0).map((i) => i.key.slice(g2.length + 1)).sort();
  check(g, 'the nodes use all 17 new scenes and Chapter 7\'s residential street, and all 11 Focus A', same(scenes, keys('scenes').concat([STREET]).sort()) && same(focus, keys('focus')), { scenes, focus });
  check(g, 'the residential street is Chapter 7\'s own file, used at ch8_arrival only', N.ch8_arrival.scene === STREET && story.assets.scenes[STREET] === Layout.now('art/scenes/' + STREET + '.png') && Object.keys(N).filter((id) => N[id].scene === STREET).length === 1 && !PROV.images.some((i) => i.path === story.assets.scenes[STREET]));
  check(g, 'the front door scene is the approved E03 frame (the Chapter 9 exterior reference), unchanged', /\/E03_/.test((PROV.images.find((i) => i.key === 'scenes:neighborhood/own_front_door') || { source: { path: '' } }).source.path));
  check(g, 'the death runtime has the four popups, owner-approved, integrated art at its canonical art/deaths/ path at 314x206 x2', D8.length === 4 && D8.every((e) => {
    const i = PROV.images.find((x) => x.key === 'deathScreens:' + e.artId);
    return i && e.popupStatus === 'owner-approved' && e.readyForGameplay === true && e.art && e.art.path === i.path && e.art.sha256 === i.sha256 && same(e.art.size, [314, 206]) && e.art.scale === 2 && e.art.binding === undefined && e.artStatus === 'integrated';
  }), D8);
  check(g, 'every image any Chapter 8 node, item or popup names exists', scenes.map((k) => story.assets.scenes[k]).concat(focus.map((k) => story.assets.focus[k]), CH8_ITEMS.flatMap((i) => [story.items[i].slotArt, story.items[i].inspectArt]), D8.map((e) => e.art && e.art.path)).every((p) => p && fs.existsSync(path.join(ROOT, p))));
  check(g, 'the build is the production profile', story.profile === 'production');
}

// 5. Narrative --------------------------------------------------------------------------------------------------------
{
  const g = 'narrative', nodes = Object.values(N), found = {};
  const cards = nodes.reduce((a, n) => a + n.choices.length, 0), entries = nodes.reduce((a, n) => a + ['show', 'use'].reduce((b, v) => b + Object.keys(n[v] || {}).length, 0), 0);
  scanJson(N, (k, v) => { if (k === 'check' && v && v.id) found[v.id] = v.need; });
  check(g, '60 nodes, 140 cards (4 of them BEGIN AGAIN, one the CONTINUE into Chapter 9, docs/119), 19 SHOW / USE entries', nodes.length === 60 && cards === 140 && entries === 19 && nodes.reduce((a, n) => a + n.choices.filter((c) => c.restart).length, 0) === 4 && nodes.reduce((a, n) => a + n.choices.filter((c) => c.kind === 'continue' && c.chapter).length, 0) === 1, { nodes: nodes.length, cards, entries });
  check(g, 'the ten hidden d6 checks at their approved targets; only the timed pavement and the examined bottle return help', same(Object.keys(found).sort().map((k) => [k, found[k]]), Object.keys(CHECKS).sort().map((k) => [k, CHECKS[k]]))
    && nodes.every((n) => actions(n).filter((e) => e.check).every((e) => e.check.sides === 6 && same(e.check.mods || [], { ch8_pavement_plate: [{ if: { flag: 'ch8_pavement_timed' }, add: 1 }], ch8_bottle_token_reach: [{ if: { flag: 'ch8_bottle_examined' }, add: 1 }] }[e.check.id] || []))), found);
  const ends = Object.keys(N).filter((id) => N[id].end).sort();
  check(g, 'five endings: the four fatalities, each offering only BEGIN AGAIN, and the front door, offering only CONTINUE into Chapter 9 (docs/119)', same(ends, FATAL.concat(['ch8_front_door']).sort()) && FATAL.length === 4 && !FATAL.includes('ch8_front_door')
    && same(N.ch8_front_door.choices, [{ id: 'continue_to_chapter_09_ch8_front_door', kind: 'continue', text: 'CONTINUE', chapter: 'chapter-09' }]) && FATAL.every((id) => N[id].choices.length === 1 && N[id].choices[0].restart === true && N[id].choices[0].text === 'BEGIN AGAIN'));
  for (const id of FATAL) { const e = D8.find((x) => x.id === CH + ':' + id), [art, title, body] = POPUPS[id]; check(g, id + ': the approved popup copy, exactly: ' + title, e && e.title === title && same(e.body, [body]) && !e.subtitle && e.artId === 'neighborhood/' + art, e); }
  check(g, 'Chapter 9 follows Chapter 8 in the build and is the last chapter; no Chapter 8 card or entry leaves the chapter but the front door\'s CONTINUE (docs/119)', build.chapters[build.chapters.findIndex((c) => c.id === CH) + 1].id === 'chapter-09' && build.chapters[build.chapters.length - 1].id === 'chapter-09' && !!story.chapters['chapter-09'] && (JSON.stringify(N).match(/"chapter":/g) || []).length === 1);
  check(g, 'it ends outside the closed front door: the last scene is the door itself, no home interior', N.ch8_front_door.scene === 'neighborhood/own_front_door' && !PROV.images.some((i) => /interior|kitchen|hallway|living_room/.test(i.path)));
  check(g, 'the neighbor stays off screen: no conversation, no portrait, no Chapter 8 cast entry', nodes.every((n) => n.mode !== 'dialogue' && !n.speaker && !n.portrait) && !Object.keys(story.cast).some((k) => /^ch8_|neighbor/.test(k)) && !PROV.images.some((i) => /portrait/.test(i.kind)));
  const seen = new Set([C8.start]); for (const q = [C8.start]; q.length;) for (const e of actions(N[q.shift()])) for (const o of [e, e.pass, e.fail]) if (o && o.to && !seen.has(o.to)) { seen.add(o.to); q.push(o.to); }
  check(g, 'every node is linked from ch8_arrival and every link lands on a node', seen.size === 60 && [...seen].every((id) => N[id]));
  // The sign paragraphs (owner's final typography correction, docs/117 section 5): a standalone sign is a run in capitals only,
  // except machine speech in quotation marks.
  const val = (r) => (typeof r === 'string' ? r : r.desc || ''), isSign = (s) => /[A-Z]/.test(s) && !/[a-z]/.test(s) && s.trim()[0] !== '"', joined = []; let signs = 0;
  const runsOf = (id, a) => { if (!Array.isArray(a)) return; if (a.some((r) => r.text !== undefined)) return a.forEach((r) => runsOf(id, [].concat(r.text !== undefined ? r.text : r))); const cond = a.map((r, i) => (r.if ? i : -1)).filter((i) => i >= 0); signs += a.filter((r) => isSign(val(r))).length;
    for (let m = 0; m < 1 << cond.length; m++) { const s = a.filter((r, i) => !cond.includes(i) || (m >> cond.indexOf(i)) & 1).map(val);
      for (let i = 1; i < s.length; i++) if ((isSign(s[i]) || isSign(s[i - 1])) && !/\n$/.test(s[i - 1]) && !/^\n/.test(s[i])) joined.push(id + ': ' + s[i - 1].slice(-30) + ' + ' + s[i].slice(0, 30)); } };
  Object.entries(N).forEach(([id, n]) => { runsOf(id, n.text); actions(n).forEach((e) => [e, e.pass, e.fail].forEach((o) => o && runsOf(id, o.result))); });
  check(g, 'every standalone sign (56: 54, less the two arrival notices that became conditional paragraphs, plus their four variants) is its own paragraph, whichever conditional runs are shown', signs === 56 && joined.length === 0, { signs, joined: joined.slice(0, 5) });
  // The chapter as it stood before the final editorial revision (docs/122, game/qa/editorial_revision.json, which holds every
  // change since against its approved decision). docs/119: the one change since the sign paragraphs is the front door's card, its BEGIN AGAIN replaced by exactly one CONTINUE into Chapter 9. Put back, the
  // chapter hashes as approved.
  const draft8 = JSON.parse(require('./editorial_revision.js').fileBefore('story/chapters/chapter-08.draft.json')), doorNow = draft8.nodes.ch8_front_door.choices;
  draft8.nodes.ch8_front_door.choices = [{ id: 'begin_again', kind: 'system', text: 'BEGIN AGAIN', restart: true }];
  const edges = JSON.stringify(draft8, (k, v) => (typeof v === 'string' ? v.replace(/^\n\n|\n\n$/g, '') : v), 2) + '\n';
  check(g, 'without those blank lines, and with the front door\'s BEGIN AGAIN in place of its one CONTINUE into Chapter 9 (docs/119), the chapter is byte for byte the owner-approved text: no word, punctuation, capital, sign line break or logic changed', sha256(Buffer.from(edges)) === WORDS_SHA
    && same(doorNow, [{ id: 'continue_to_chapter_09_ch8_front_door', kind: 'continue', text: 'CONTINUE', chapter: 'chapter-09' }]), doorNow);
  const text = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().text), bad = [];
  const strings = (id, v) => { if (typeof v === 'string') { for (const ch of v) if (!/\s/.test(ch) && !text.has(ch)) bad.push(id + ' ' + ch); } else if (Array.isArray(v)) v.forEach((x) => strings(id, x)); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (['desc', 'say', 'act', 'text', 'think', 'title', 'body', 'description', 'result', 'pass', 'fail', 'name', 'objective'].includes(k)) strings(id, x); }); };
  Object.entries(N).forEach(([id, n]) => { strings(id, n.text); strings(id, n.choices); ['show', 'use'].forEach((v) => Object.values(n[v] || {}).forEach((e) => strings(id, e))); });
  CH8_ITEMS.forEach((i) => strings(i, story.items[i])); D8.forEach((e) => strings(e.id, { title: e.title, body: e.body }));
  check(g, 'every character of the chapter, its items and its popups draws in the baked faces', bad.length === 0, [...new Set(bad)].slice(0, 10));
}

// 6. Prologue - Chapter 7 against game main ---------------------------------------------------------------------------------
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
    check(g, 'Prologue and Chapters 1-6: every node identical to game main', Object.keys(main.chapters).filter((c) => c !== 'chapter-07').every((c) => same(storyBefore.chapters[c], main.chapters[c])));
    const m7 = main.chapters['chapter-07'].nodes, changed = Object.keys(storyBefore.chapters['chapter-07'].nodes).filter((id) => !same(storyBefore.chapters['chapter-07'].nodes[id], m7[id])), was = m7.ch7_final_exit, now = storyBefore.chapters['chapter-07'].nodes.ch7_final_exit;
    check(g, 'Chapter 7: only ch7_final_exit changed', same(changed, ['ch7_final_exit']) && same(Object.keys(storyBefore.chapters['chapter-07'].nodes), Object.keys(m7)), changed);
    check(g, 'ch7_final_exit: its one BEGIN AGAIN became exactly one CONTINUE into chapter-08; narration unchanged', same(Object.assign({}, now, { choices: null }), Object.assign({}, was, { choices: null })) && was.choices.length === 1 && was.choices[0].restart === true
      && same(now.choices, [{ id: 'continue_to_chapter_08_ch7_final_exit', kind: 'continue', text: 'CONTINUE', chapter: CH }]));
    // Chapter 9's own assets and flags (home/*, ch9_*; docs/119) are validate_ch09.js's; it adds no item and no cast entry.
    const keep = (st) => { const a = JSON.parse(JSON.stringify(st.assets)); ['scenes', 'portraits', 'focus', 'sceneStates', 'artStates'].forEach((k) => Object.keys(a[k] || {}).forEach((x) => { if (/neighborhood\/|^home\//.test(x)) delete a[k][x]; })); return a; };
    check(g, 'every earlier asset binding is unchanged; Chapter 8 only adds its own', same(keep(storyBefore), keep(main)));
    check(g, 'earlier items and cast unchanged; Chapter 8 adds exactly its three items and no cast', Object.keys(main.items).every((k) => same(storyBefore.items[k], main.items[k])) && same(Object.keys(storyBefore.items).filter((k) => !main.items[k]).sort(), CH8_ITEMS.slice().sort()) && same(main.cast, storyBefore.cast));
    const f0 = main.initialState.flags, f1 = storyBefore.initialState.flags, add = Object.keys(f1).filter((f) => !(f in f0) && !/^ch9_/.test(f));
    check(g, 'initial flags only gain Chapter 8\'s (40)', Object.keys(f0).every((f) => same(f1[f], f0[f])) && add.length === 40 && add.every((f) => /^ch8_/.test(f)), add.length);
    // Every earlier art file, not only those the build names.
    const ls = (rev) => execFileSync('git', ['ls-tree', '-r', rev, 'art'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n').map((l) => l.split(/\s+/)).filter((x) => /\.png$/.test(x[3])).map((x) => [x[3], x[2]]);
    const old = ls(MAIN), bad = old.filter(([p, blob]) => { const f = path.join(ROOT, Layout.now(p)); return !fs.existsSync(f) || gitBlob(fs.readFileSync(f)) !== FR.gitBlob(Layout.now(p), blob); });
    check(g, 'every earlier approved PNG is byte for byte game main\'s, but for the recorded corrections (' + old.length + ' files)', old.length > 500 && bad.length === 0, bad.slice(0, 5));
  }
}

// Review starts (real playthroughs, tools/review/build-review-starts-ch08.js).
const RS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(), STARTS = RS.starts, START = Object.fromEntries(STARTS.map((s) => [s.id, s]));
const S8 = STARTS.filter((s) => /^ch8-/.test(s.id)), BRIDGES = S8.filter((s) => /^ch8-bridge-/.test(s.id)), IN8 = S8.filter((s) => !/^ch8-bridge-/.test(s.id));
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m; };
// In play: a sign in the transcript is never drawn in one paragraph with other text (every start's next input, and the four full walks).
{
  const isSign = (t) => /[A-Z]/.test(t) && !/[a-z]/.test(t) && t[0] !== '"', bad = []; let n = 0;
  for (const s of STARTS.filter((x) => /^ch8-/.test(x.id))) { const s0 = restore(s.id).state; let s1 = s0; for (const i of s.next ? [s.next] : [{ choice: 'continue_to_chapter_08_ch7_final_exit' }].concat(s.route)) s1 = Rules.step(story, s1, i).state;
    for (const e of s1.transcript.slice(s0.transcript.length)) { const t = e.runs.map((r) => r.text), q = t.filter(isSign); n += q.length; if (q.length && t.length > 1) bad.push(s.id + ': ' + t.join(' | ').slice(0, 120)); } }
  check('narrative', 'in play, every sign is written to the transcript as its own paragraph', n > 100 && bad.length === 0, { n, bad: bad.slice(0, 5) });
}
const step = (s, inp) => Rules.step(story, s, inp).state;
const enter = (s) => Rules.step(story, s, { choice: Rules.view(story, s).cards[0].id });

// 7. Bridge ------------------------------------------------------------------------------------------------------------
{
  const g = 'bridge';
  check(g, 'the review starts are built for this content', RS.version === story.version);
  const crossOver = (label, s0) => {
    const v = Rules.view(story, s0), r = enter(s0), s1 = r.state;
    check(g, label + ': one CONTINUE card, into ch8_arrival', v.cards.length === 1 && v.cards[0].kind === 'continue' && v.cards[0].text === 'CONTINUE' && s1.chapter === CH && s1.node === 'ch8_arrival' && r.events.some((e) => e.t === 'chapter'));
    check(g, label + ': inventory, item marks, checks, seed and every flag carried unchanged; every Chapter 8 flag at its initial value', same(s1.inventory, s0.inventory) && same(s1.items, s0.items) && same(s1.checks, s0.checks) && s1.seed === s0.seed
      && Object.keys(s0.flags).every((f) => same(s1.flags[f], s0.flags[f])) && Object.keys(s1.flags).filter((f) => /^ch8_/.test(f)).every((f) => same(s1.flags[f], story.initialState.flags[f])));
    const shown = s1.transcript.slice(s0.transcript.length).filter((e) => e.src === 'text' && e.node === 'ch8_arrival').map((e) => e.runs.map((x) => x.text).join(' ')).join('\n');
    check(g, label + ': the opening is presented in full, once', N.ch8_arrival.text.every((t) => shown.split(t).length === 2));
  };
  const routes = new Set();
  for (const s of BRIDGES) { const s0 = restore(s.id).state; check(g, s.id + ': stands on ch7_final_exit', s.node === 'chapter-07:ch7_final_exit' && s0.node === 'ch7_final_exit'); routes.add(s0.flags.ch7_exit_route); crossOver(s.id, s0); }
  check(g, 'the bridges cover all three surviving Chapter 7 exit routes', same([...routes].sort(), EXITS), [...routes]);
  for (const s of STARTS.filter((x) => /^ch7-exit-via-/.test(x.id))) crossOver(s.id, step(restore(s.id).state, s.next));
  check(g, 'no fatal Chapter 7 ending leads into Chapter 8: only ch7_final_exit leaves', same(Object.keys(N7).filter((id) => N7[id].choices.some((c) => c.chapter)), ['ch7_final_exit']) && Object.keys(N7).filter((id) => N7[id].end && N7[id].choices.every((c) => c.restart)).length === 8);
}

// 8. The four walks to the front door ----------------------------------------------------------------------------------------
{
  const g = 'walks', seen = Object.fromEntries(Object.keys(ROUTES).map((k) => [k, new Set()]));
  const consumed = { [TOKEN]: 'ch8_bridge_control', [BITS]: 'ch8_repair_quote', [CARTRIDGE]: 'ch8_refuse_label', [BULLETIN]: 'ch8_refuse_paper_offer' };
  for (const s of BRIDGES) {
    let st = enter(restore(s.id).state).state; const start = st.inventory.slice(), lost = [], bad = [];
    for (const inp of s.route) { const b = st; st = step(st, inp); b.inventory.filter((i) => !st.inventory.includes(i)).forEach((i) => { lost.push(i); if (consumed[i] !== b.node) bad.push([i, b.node]); }); }
    check(g, s.id + ': ' + s.route.length + ' inputs from the arrival to the closed front door', st.node === 'ch8_front_door' && Rules.view(story, st).cards.length === 1);
    check(g, s.id + ': only a consumed component left the inventory (' + (lost.join(', ') || 'none') + '); every other carried item is still held', bad.length === 0 && start.every((i) => st.inventory.includes(i) || lost.includes(i)), { bad, lost });
    Object.keys(ROUTES).forEach((k) => seen[k].add(st.flags[k]));
  }
  for (const k of Object.keys(ROUTES)) check(g, k + ': the walks take every route (' + ROUTES[k].join(', ') + ')', same([...seen[k]].sort(), ROUTES[k]), [...seen[k]]);
}

// 9. Starts --------------------------------------------------------------------------------------------------------------------
{
  const g = 'starts', lands = (s) => step(restore(s.id).state, s.next);
  const at = {}; IN8.forEach((s) => { at[s.id] = lands(s); });
  const reached = new Set(IN8.map((s) => at[s.id].node).concat(['ch8_arrival']));
  check(g, 'the review starts land on all 60 nodes', reached.size === 60 && Object.keys(N).every((id) => reached.has(id)), Object.keys(N).filter((id) => !reached.has(id)));
  check(g, 'every one inside Chapter 8 stands on a Chapter 8 node and names its next input', IN8.length === 105 && IN8.every((s) => s.next && s.node.indexOf(CH + ':') === 0));
  const gest = Object.entries(N).flatMap(([id, n]) => ['show', 'use'].flatMap((v) => Object.keys(n[v] || {}).map((it) => [v, it, id])));
  check(g, 'every one of the 19 SHOW / USE entries has a start holding the item on its node', gest.length === 19 && gest.every(([v, it, id]) => IN8.some((s) => s.next.verb === v && s.next.item === it && s.node === CH + ':' + id && restore(s.id).state.inventory.includes(it))));
  for (const id of Object.keys(CHECKS)) for (const out of ['pass', 'fail']) {
    const s = START['ch8-roll-' + id.replace(/^ch8_/, '').replace(/_/g, '-') + '-' + out], e = s && actions(N[s.node.split(':')[1]]).find((x) => x.check && x.check.id === id);
    check(g, 'roll ' + id + ' ' + out + ': real dice go to ' + (e && e[out].to), s && e && at[s.id].node === e[out].to && at[s.id].checks[id] !== undefined, s && at[s.id].node);
  }
  const prof = S8.filter((s) => s.profile), item = (s) => (s.next && s.next.item) || '';
  check(g, 'a start stands on the full-kit profile only for an item no genuine playthrough carries, and says so', prof.length === 9 && prof.every((s) => s.profile === 'full-kit' && /^FULL-KIT ARRIVAL PROFILE/.test(s.note)), prof.map((s) => s.id));
}

// 10. Inventory: every state of the chapter from the full kit, across dice -------------------------------------------------------
{
  const g = 'inventory', KIT = J('tools/story-import/ch08-arrival-profiles.json').kit;
  const GIVES = { [TOKEN]: ['ch8_bottle_return', 'ch8_bottle_commit'], [BULLETIN]: ['ch8_news_sample', 'ch8_news_commit'], [WASHER]: ['ch8_repair_quote'] };
  const TAKES = { [TOKEN]: ['ch8_bridge_control'], [BITS]: ['ch8_repair_quote'], [CARTRIDGE]: ['ch8_refuse_label'], [BULLETIN]: ['ch8_refuse_paper_offer'] };
  const bad = [], out = {}, gains = new Set(), losses = new Set(), landed = new Set(), used = new Set(), doors = [];
  const exit = restore('ch7-exit-via-' + 'exchange-depart') || null;
  const base = step(exit.state, START['ch7-exit-via-exchange-depart'].next);
  const inputs = (s) => { const v = Rules.view(story, s); return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id })).concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb })))); };
  const bare = (s) => Object.assign({}, s, { transcript: [], presentFrom: 0 });
  // Two states equal in what the rest of the chapter still reads are the same state from there on.
  const reads = {}, scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return; for (const [k, x] of Object.entries(v)) { if (k === 'flag' || k === 'notFlag') acc.add(x); else if (k === 'flagIs') acc.add(x[0]); else scan(x, acc); } };
  for (const id of Object.keys(N)) { reads[id] = new Set(); scan(N[id], reads[id]); }
  for (let more = true; more;) { more = false; for (const n of Object.keys(N)) for (const e of actions(N[n])) for (const o of [e, e.pass, e.fail]) if (o && o.to) for (const f of reads[o.to]) if (!reads[n].has(f)) { reads[n].add(f); more = true; } }
  // Seeds chosen so that, together, every check both passes and fails (its roll is a function of the seed).
  const seeds = [], need = new Set(Object.keys(CHECKS).flatMap((c) => [c + ':pass', c + ':fail']));
  for (let sd = 1; sd < 5000 && need.size; sd++) { const got = Object.keys(CHECKS).map((c) => { const d = Rules.roll(sd, c, 6, 0); return d >= CHECKS[c] ? c + ':pass' : d + 1 < CHECKS[c] || !/plate|reach/.test(c) ? c + ':fail' : null; }).filter((x) => x && need.has(x)); if (got.length > (need.size > 10 ? 5 : 0)) { seeds.push(sd); got.forEach((x) => need.delete(x)); } }
  let states = 0;
  for (const seed of seeds) for (const inv of [KIT, []]) {
    const e0 = Rules.clone(base); e0.seed = seed; e0.attempt = 0; e0.inventory = inv.slice(); e0.items = {}; const s0 = bare(step(e0, { choice: N7.ch7_final_exit.choices[0].id }));
    const q = [s0], seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const s = q[i]; q[i] = null; states++; landed.add(s.node);
      if (new Set(s.inventory).size !== s.inventory.length) bad.push(['duplicate', s.node, s.inventory]);
      if (N[s.node].end) { if (s.node === 'ch8_front_door') doors.push([inv, s]); continue; }
      const ins = inputs(s); if (!ins.length) bad.push(['stuck', s.node]);
      for (const inp of ins) {
        const t = step(s, inp), plus = t.inventory.filter((x) => !s.inventory.includes(x)), minus = s.inventory.filter((x) => !t.inventory.includes(x));
        plus.forEach((x) => { gains.add(x + '@' + s.node); if (!(GIVES[x] || []).includes(s.node)) bad.push(['gained', x, s.node]); });
        minus.forEach((x) => { losses.add(x + '@' + s.node); if (!(TAKES[x] || []).includes(s.node)) bad.push(['lost', x, s.node]); });
        if (inp.verb) used.add(inp.verb + ' ' + inp.item + ' ' + s.node);
        Object.keys(t.checks).filter((c) => CHECKS[c] && !s.checks[c]).forEach((c) => { const e = actions(N[s.node]).find((x) => x.check && x.check.id === c); (out[c] = out[c] || new Set()).add(e.pass.to === t.node ? 'pass' : 'fail'); });
        const k = JSON.stringify([t.node, t.inventory.slice().sort(), [...reads[t.node]].map((f) => t.flags[f]), Object.keys(t.checks).filter((c) => CHECKS[c]).sort()]);
        if (!seen.has(k)) { seen.add(k); q.push(bare(t)); }
      }
    }
  }
  console.log('  inventory walk: ' + states + ' states, ' + seeds.length + ' seeds x (full kit, itemless)');
  check(g, 'no state holds an item twice, is stuck, gains an item anywhere but where it is given or loses one anywhere but where it is consumed', bad.length === 0, bad.slice(0, 6));
  check(g, 'the walk covers the whole chapter: all 60 nodes, every SHOW / USE entry, every check passing and failing', landed.size === 60 && used.size === 19 && Object.keys(CHECKS).every((c) => out[c] && out[c].size === 2), { nodes: landed.size, used: used.size, need: [...need], out: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]])) });
  check(g, 'every pickup and every consumption happens somewhere in it', same([...gains].sort(), Object.entries(GIVES).flatMap(([i, l]) => l.map((n) => i + '@' + n)).sort()) && same([...losses].sort(), Object.entries(TAKES).flatMap(([i, l]) => l.map((n) => i + '@' + n)).sort()), { gains: [...gains], losses: [...losses] });
  const kept = KIT.filter((i) => i !== BITS && i !== CARTRIDGE);
  check(g, 'at the front door the other 14 kit items are always still held, whatever was done with them (' + doors.length + ' arrivals)', doors.length > 0 && doors.filter(([inv]) => inv.length).every(([, s]) => kept.every((i) => s.inventory.includes(i))));
  check(g, 'the itemless arrival also always gets home, and the bare-handed token and bulletin are its only pickups', doors.some(([inv]) => !inv.length) && doors.filter(([inv]) => !inv.length).every(([, s]) => s.inventory.every((i) => i === TOKEN || i === BULLETIN)));
  const has = (f) => doors.some(([, s]) => f(s));
  check(g, 'token, bulletin and washer persist to the front door when not consumed; the washer always replaces the broken bits', has((s) => s.inventory.includes(TOKEN)) && has((s) => s.inventory.includes(BULLETIN)) && has((s) => s.inventory.includes(WASHER)) && doors.every(([inv, s]) => !inv.length || s.inventory.includes(WASHER) !== s.inventory.includes(BITS)));
}

// 11. Items ----------------------------------------------------------------------------------------------------------------------
{
  const g = 'items';
  for (const i of CH8_ITEMS) check(g, i + ': its approved slot and inspection art, name and description', story.items[i].slotArt === 'art/items/Ch8_there_goes_the_neighborhood/' + i + '_slot.png' && story.items[i].inspectArt === 'art/items/Ch8_there_goes_the_neighborhood/' + i + '_inspect.png' && story.items[i].name && story.items[i].description);
  check(g, 'only the evening bulletin is read (READ marks it and changes its description); the token and washer have no READ', !!story.items[BULLETIN].read && !story.items[TOKEN].read && !story.items[WASHER].read && story.items[BULLETIN].description.length === 2);
  const tk = START['ch8-take-evening-bulletin-by-screw'], held = step(restore(tk.id).state, tk.next), v0 = Rules.describe(story, held, BULLETIN);
  let after = null; try { after = Rules.step(story, held, { item: BULLETIN, verb: 'read' }).state; } catch (e) { after = null; }
  const v1 = after && Rules.describe(story, after, BULLETIN);
  check(g, 'READ on the held bulletin keeps it, stays on the node and opens the front page', v0 && v1 && after.node === held.node && after.inventory.includes(BULLETIN) && /TIGHTLY FOLDED/.test(JSON.stringify(v0)) && /HALF A MILLION BEGIN NEW LIFE OF LEISURE!/.test(JSON.stringify(v1)), { v0, v1 });
  // One-shot gates: a card or gesture that gives an item is gone once it has been used.
  for (const id of ['ch8-take-local-service-token-by-hook', 'ch8-take-local-service-token-by-reach', 'ch8-take-evening-bulletin-by-screw', 'ch8-take-evening-bulletin-by-spoon', 'ch8-take-evening-bulletin-by-pull', 'ch8-take-household-washer-by-exchange']) {
    const s0 = restore(id).state, s1 = step(s0, START[id].next), got = s1.inventory.filter((i) => !s0.inventory.includes(i)), again = Rules.clone(s1); again.node = s0.node;
    const offers = Rules.view(story, again), dup = offers.cards.filter((c) => { const e = N[s0.node].choices.find((x) => x.id === c.id); return e && JSON.stringify(e).includes('"' + got[0] + '"'); });
    check(g, id + ': gives ' + got[0] + ' once; standing there again, nothing offers it', got.length === 1 && CH8_ITEMS.includes(got[0]) && dup.length === 0 && !offers.items.some((it) => ['show', 'use'].some((vb) => it[vb] && JSON.stringify((N[s0.node][vb] || {})[it.id] || {}).includes('"give":["' + got[0]))), dup);
  }
  const roll = (id, out) => { const s = START['ch8-roll-' + id + '-' + out]; return step(restore(s.id).state, s.next); }, HANDLE = 'ch6_detachable_selector_handle';
  const hp = roll('bridge-handle-card', 'pass'), hf = roll('bridge-handle-card', 'fail'), hup = roll('bridge-handle-use', 'pass'), huf = roll('bridge-handle-use', 'fail');
  check(g, 'the selector handle: passing holds the bridge, failing goes to the service footway; the handle is kept either way', [hp, hup].every((s) => s.node === 'ch8_bridge_held' && s.flags.ch8_bridge_mode === 'handle') && [hf, huf].every((s) => s.node === 'ch8_service_footway') && [hp, hf, hup, huf].every((s) => s.inventory.includes(HANDLE)));
  const u = START['ch8-use-ch8-local-service-token-at-bridge-control'], b = step(restore(u.id).state, u.next);
  check(g, 'the token: spent on the bridge, gone from the inventory, never refunded', b.node === 'ch8_bridge_held' && !b.inventory.includes(TOKEN) && b.flags.ch8_service_token_spent === true && b.flags.ch8_service_token_taken === true && b.flags.ch8_bridge_mode === 'token');
  check(g, 'a missed bulletin closes the sample for good (screwdriver and teaspoon), the tool kept', ['news-screwdriver-card', 'news-screwdriver-use', 'news-spoon-card', 'news-spoon-use'].every((k) => { const s = roll(k, 'fail'); return s.node === 'ch8_news_missed' && s.flags.ch8_news_sample_closed === true && !s.inventory.includes(BULLETIN) && s.inventory.includes(/spoon/.test(k) ? 'park_teaspoon' : 'ch7_flathead_screwdriver'); }));
}

// 12. Deaths, RETRY, CHECKPOINT ----------------------------------------------------------------------------------------------
{
  const g = 'deaths', fatal = S8.filter((s) => /^ch8-fatal-/.test(s.id));
  check(g, 'four real playthroughs, one per fatality', same(fatal.map((s) => step(restore(s.id).state, s.next).node).sort(), FATAL));
  for (const s of fatal) {
    const m = restore(s.id), s0 = m.state, r = Rules.step(story, s0, s.next), s1 = r.state, entry = D8.find((e) => e.id === CH + ':' + s1.node);
    check(g, s.id + ': the deciding input ends at its fatal node with its popup', N[s1.node].end && !!entry && Rules.endCause(story, s1) !== undefined);
    const pts = Rules.trackPoints(story, m.points, s0, s.next, r), un = (x) => x && (x.state || x);
    const retry = un(pts && pts.retry && Rules.restoreFrom(story, s1, pts, 'retry')), cp = un(pts && pts.checkpoint && Rules.restoreFrom(story, s1, pts, 'checkpoint'));
    check(g, s.id + ': RETRY restores the deciding state, CHECKPOINT the Chapter 8 entry with the arrival inventory, each in a new attempt', retry && retry.node === s0.node && same(retry.inventory, s0.inventory) && retry.attempt > (s0.attempt || 0)
      && cp && cp.chapter === CH && cp.node === 'ch8_arrival' && cp.attempt > (s0.attempt || 0) && !cp.inventory.some((i) => CH8_ITEMS.includes(i)) && Object.keys(cp.flags).filter((f) => /^ch8_/.test(f)).every((f) => same(cp.flags[f], story.initialState.flags[f])), { retry: retry && retry.node, cp: cp && cp.node });
  }
}

// 13. The front door ----------------------------------------------------------------------------------------------------------
{
  const g = 'exit', s = START['ch8-node-front-door'], st = step(restore(s.id).state, s.next), v = Rules.view(story, st);
  const shown = st.transcript.filter((e) => e.node === 'ch8_front_door' && e.src === 'text').map((e) => e.runs.map((x) => x.text).join(' ')).join('\n');
  check(g, 'one way leads to the front door (the lighting, passed)', same(Object.keys(N).filter((id) => N[id].choices.some((c) => c.to === 'ch8_front_door')), ['ch8_lighting_passed']));
  check(g, 'the front door names no chapter (docs/122) and offers only CONTINUE into Chapter 9 (docs/119); no death popup is defined for it', st.node === 'ch8_front_door' && v.end && v.cards.length === 1 && v.cards[0].kind === 'continue' && v.cards[0].text === 'CONTINUE' && enter(st).state.chapter === 'chapter-09' && enter(st).state.node === story.chapters['chapter-09'].start && !/END CHAPTER/.test(shown) && !D8.some((e) => e.id === CH + ':ch8_front_door'), shown.slice(-80));
}

// 14. Walk policy -------------------------------------------------------------------------------------------------------------
{
  const g = 'walk', imp = fs.readFileSync(path.join(ROOT, 'tools/story-import/import.js'), 'utf8'), w = build.stats.witness;
  check(g, 'the importer walks Chapter 8 behind a fourth barrier from its arrival profiles, exhaustively (it is not a witness chapter)', /\['chapter-05', 'chapter-06', 'chapter-07', 'chapter-08'\]/.test(imp) && /ch08Entries\(story\)/.test(imp) && w && same(w.chapters, ['chapter-06', 'chapter-07']) && !w.proofs.some((p) => p.chapter === CH));
  check(g, 'the build was validated by that walk: 10 chapters, 954 nodes, all 64 endings reached, 147 checks (Chapter 9, docs/119); no Chapter 8 conditional text is always shown', build.stats.chapters === 10 && build.stats.nodes === 954 && build.stats.endings === 64 && build.stats.endingsReached === 64 && build.stats.checks === 147 && !build.stats.runsAlwaysShown.some((x) => /chapter-08/.test(x)), build.stats);
}

// 15. Saves --------------------------------------------------------------------------------------------------------------------
{
  const g = 'saves', FIX = 'game/qa/fixtures/ch08_save_compat/', idx = J(FIX + 'index.json');
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, FIX + 'main-saves.json.gz'))), SAVES = JSON.parse(raw.toString('utf8'));
  check(g, 'the fixture is 65 Chapter 7 saves game main ' + MAIN.slice(0, 7) + ' wrote, hash-pinned', idx.main === MAIN && idx.count === 65 && Object.keys(SAVES).length === 65 && sha256(raw) === idx.sha256 && same(Object.keys(SAVES).sort(), Object.keys(idx.saves).sort()) && idx.version !== story.version);
  let crossed = 0;
  for (const [k, sv] of Object.entries(SAVES)) {
    const was = JSON.parse(sv), ws = was.state, m = Rules.migrate(story, sv), ns = m.ok && m.state;
    check(g, 'main save ' + k + ' (' + idx.saves[k].node + ') migrates at the same node with its inventory, marks, flags and checks', m.ok && ns.chapter + ':' + ns.node === idx.saves[k].node && was.version === idx.version && same(ns.inventory, ws.inventory) && same(ns.items, ws.items)
      && Object.keys(ws.flags).every((f) => same(ns.flags[f], ws.flags[f])) && same(Object.keys(ns.checks).sort(), Object.keys(ws.checks).sort()), m.reason);
    if (m.ok && /^ch7-exit-via-/.test(k)) {
      const exit = step(ns, idx.saves[k].next), r = enter(exit).state;
      check(g, 'main save ' + k + ': its exit now continues into Chapter 8 carrying its inventory and marks', exit.node === 'ch7_final_exit' && r.chapter === CH && r.node === 'ch8_arrival' && same(r.inventory, exit.inventory) && same(r.items, exit.items));
      crossed++;
    }
  }
  check(g, 'the three main exit saves crossed into Chapter 8', crossed === 3, crossed);
  // A main save already standing on ch7_final_exit, the old end of the game, now offers the CONTINUE.
  const k = Object.keys(SAVES).find((x) => /^ch7-exit-via-/.test(x)), done = step(Rules.migrate(story, SAVES[k]).state, idx.saves[k].next), old = JSON.parse(Rules.serialize(story, done, { presented: done.transcript.length }));
  old.version = idx.version;
  const m = Rules.migrate(story, JSON.stringify(old));
  check(g, 'a save of the previous version resting on the old last screen offers CONTINUE into Chapter 8', m.ok && m.state.node === 'ch7_final_exit' && same(Rules.view(story, m.state).cards.map((c) => c.text), ['CONTINUE']) && enter(m.state).state.node === 'ch8_arrival', m.reason);
  const bad = [];
  for (const s of S8) {
    const a = step(restore(s.id).state, s.next || { choice: 'continue_to_chapter_08_ch7_final_exit' }), again = Rules.serialize(story, a, { presented: a.transcript.length }), back = Rules.migrate(story, again);
    if (!back.ok || !same(back.state, a) || Rules.serialize(story, back.state, { presented: back.state.transcript.length }) !== again) bad.push(s.id);
  }
  check(g, 'every Chapter 8 review save restores; after its next input it saves and resumes to the identical state (' + S8.length + ')', S8.length === 109 && bad.length === 0, bad);
}

const failed = results.filter((r) => !r.ok), by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch08_results.json'), JSON.stringify({ schema: 'cyoa-ch08-validation-v1', storyboard: LOCK.revision, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 8 validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
