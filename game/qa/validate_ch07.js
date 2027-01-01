#!/usr/bin/env node
// Chapter 7 - Going Nowhere gameplay integration (docs/116). Node only. Follows validate_ch06.js.
//
//   intake      the 166 approved Chapter 7 records (161 files; five owner-resolved reuses name the same bytes) installed byte for
//               byte (art/transportation.provenance.json, reconciled in docs/116 section 14): SHA-256, git blob, size, native
//               dimensions, colour type (portrait foregrounds and item slots binary alpha); each canonical record integrated (or
//               reused) with assetPath = its path and its notes naming the bytes first; exactly the storyboard installation manifest
//   conditional the 69 approved references (art/transportation.conditional-art.json): bytes; 64 bound with exactly the storyboard
//               proposal's states; the five result cues installed but unbound (owner ruling 4)
//   registry    scope (Prologue + Chapters 1-9), the pinned projection, no Chapter 7 binding pending (reconciled), 19 cast names, the profiles
//   build       every record built at its canonical path, integrated (or reused), unbound; the canonical scene states and
//               conditional states are built as authored; the eight deaths reach the death runtime, owner-approved, integrated
//               art at 314x206 x2 (out of build.art, as for Chapters 1, 2, 4, 5 and 6)
//   narrative   181 nodes, 33 SHOW / USE, 50 check ids, 8 fatal endings, one surviving ending, which hands off into Chapter 8 (docs/117)
//   rulings     the owner's five rulings (2026-12-19/20)
//   earlier     Prologue - Chapter 5 equal game main's build; Chapter 6 only its four departures hand off into Chapter 7
//   bridge      the four Chapter 6 departures on real playthroughs: one CONTINUE into ch7_arrival, state carried, the route's
//               arrival sentence once, the belongings tally of what is carried
//   continuity  Chapter 6 -> 7 inventory: the four Chapter 6 collectibles carried, counted and used in Chapter 7; Chapter 7's
//               own items given once; nothing never-obtainable held
//   starts      the Chapter 7 review starts (build-review-starts-ch07.js): every target has a real playthrough
//   inventory   every SHOW / USE start: the item held, the gesture goes where the entry says; every pickup gives its item once
//   deaths      each of the eight fatal endings on a real playthrough: its popup, RETRY and CHECKPOINT restore points
//   exit        ch7_final_exit from each of its three ways in: one CONTINUE into Chapter 8 (docs/117; BEGIN AGAIN until it existed)
//   walk        the importer's Chapter 7 policy (barrier + witness chapter, recorded routes, relational cover) and its proofs
//   saves       every Chapter 6 save written by game main 8687001 migrates into this build and its departures cross into Chapter
//               7 carrying everything; every Chapter 7 review start saves and resumes to the identical state
// Writes game/qa/ch07_results.json. Exit code 1 on any failure.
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
const FR = require('./final_release.js'); // the approved final release corrections (docs/121): FR62, FR63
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
// Reconciled (docs/116 section 14): storyboard PR #98 (merge b9d4a8e65bf99a760166d7c3a1d592c4b3588c5f) gave each record its production assetPath and was
// published from game main 0d1011b as integrating the 161 approved records (the five reuses stay reused); the pending binding
// is gone. Before it: storyboard main 424c22a, the merge of PR #97 (parents dea106f + 9a030c3; story/ as fb7c632).
// docs/117: Chapter 8 integration, pinned to the storyboard review branch integration/ch08-gameplay-20261227 until its merge. Chapter 7
// changed only at its exit (the hand-off into Chapter 8). Then storyboard main 4e59bec, the merge of PR #100; now the Chapter 8 art reconciliation (docs/117
// section 13), storyboard main 487209e, the merge of PR #101. Before Chapter 8: storyboard main b9d4a8e, the merge of PR #98.
// docs/119: Chapter 9 integration, pinned to the storyboard review branch integration/ch09-gameplay-20261229 (its activation commit, the
// last that changes story/). Chapter 7 is untouched by it. Before it: storyboard main 28b984b, the merge of PR #102: art filed by chapter
// and location (docs/118).
const LOCK_PIN = '565fcb7054552d110f9fc0328f3bf51099c4b136'; // the 1.0.0 rehearsal: LOCAL storyboard branch release/1.0.0-storyboard-rehearsal-20261231, ten chapter statuses on top of db9718d and nothing else; not published, re-pin to the published commit (docs/136). Before it, the combined final release candidate (storyboard review branch integration/final-release-combined-20261231 db9718d, not published; docs/124): the final release artwork (docs/121, reviewed alone at 78e3bfb), the final editorial revision (docs/122, reviewed alone at 62e8715) and the two corrections of 2026-12-31; re-pin to storyboard main after its merge; before it: storyboard main fa13b6e, the merge of PR #106 (the Chapter 9 art reconciliation, docs/119 section 13); before it d2776ee, the merge of PR #105
const REGISTERED = 'c325308624d511033fa981ee63e46cf896cfd6bc'; // the storyboard revision the PNGs and conditional references were copied from
const SHA_SET = 'c4c31403d853a7d1d407fdb25c46f56e2d79a3a01878c666c4881b49de6dfaae'; // sha256 of the 161 sorted SHA-256s of CH7_INSTALLATION_MANIFEST_20261219.json records
const REF_SET = 'df06911c8bb6ea6aca3268c09d2fdb1dfc4faa3b2f99f93150ff3ccfad2d0ed6'; // sha256 of the 69 sorted SHA-256s of CH7_CONDITIONAL_ART_PROPOSAL_20261219.json references
// sha256 of that proposal's states (id, ref, at, if, beat, until, region). 9e72d492... (133 states) as integrated with Chapter 7; since the
// owner-approved extension of FR62 (docs/121, 2026-12-31) the proposal has a 134th: the hat caught with USE on the boathook, left behind.
const PROPOSAL_STATES = '349b9261a27f5833fb63d070787c68ad7491c8841a90a23740b266fe14c86235';
const MAIN = '86870011cfd5a1f547cc30e49b53a5a81ff3f89f'; // game main before Chapter 7
const KINDS = { scene: 60, 'scene-replace': 63, 'portrait-pose': 8, 'portrait-background': 8, 'portrait-view': 1, focus: 3, 'item-slot': 5, 'item-inspect': 5, 'death-screen': 8 };
const SIZE = { scene: [314, 206], 'scene-replace': [314, 206], 'death-screen': [314, 206], 'portrait-pose': [564, 278], 'portrait-background': [564, 278], 'portrait-view': [564, 278], focus: [564, 278], 'item-slot': [96, 96], 'item-inspect': [565, 451] };
const ALPHA = ['portrait-pose', 'item-slot'];
const REUSES = { 'scenes:transportation/concourse': ['scenes:transportation/information_desk'], 'scenes:transportation/promenade': ['scenes:transportation/sidewalks'],
  'scenes:transportation/promenade#states:economy': ['scenes:transportation/sidewalks#states:economy'],
  'scenes:transportation/transportation_exchange#states:pneumatic_receiving': ['scenes:transportation/pneumatic_receiving'],
  'scenes:transportation/residential_collection_point': ['scenes:transportation/pneumatic_receiving#states:residential'] };
const RESULT_CUES = ['intake_hat_test_demo_present', 'intake_hat_test_demo_sent', 'suspension_both_raised', 'taxi_driver_service_instructions', 'taxi_map_expanded_held'];
const CAST = { ch7_automatic_chauffeur: 'AUTOMATIC CHAUFFEUR', ch7_baggage_announcement: 'ANNOUNCEMENT', ch7_baggage_attendant: 'BAGGAGE ATTENDANT', ch7_bus_driver: 'BUS DRIVER', ch7_car_salesman: 'CAR SALESMAN',
  ch7_elderly_gentleman: 'ELDERLY GENTLEMAN', ch7_information_attendant: 'INFORMATION ATTENDANT', ch7_loading_attendant: 'ATTENDANT', ch7_lost_property_attendant: 'ATTENDANT', ch7_manual_demonstrator: 'ATTENDANT',
  ch7_monorail_announcement: 'ANNOUNCEMENT', ch7_monorail_attendant: 'MONORAIL ATTENDANT', ch7_parcel_clerk: 'CLERK', ch7_pneumatic_announcement: 'ANNOUNCEMENT', ch7_pneumatic_attendant: 'DISPATCH ATTENDANT',
  ch7_sidewalk_attendant: 'MAINTENANCE ATTENDANT', ch7_street_furniture_attendant: 'ATTENDANT', ch7_taxi_driver: 'TAXI DRIVER', ch7_traffic_control: 'SPEAKER' };
const PORTRAITS = ['ch7_automatic_chauffeur', 'ch7_baggage_attendant', 'ch7_bus_driver', 'ch7_car_salesman', 'ch7_elderly_gentleman', 'ch7_information_attendant', 'ch7_monorail_attendant', 'ch7_pneumatic_attendant', 'ch7_taxi_driver'];
const DEPARTURES6 = { ch6_exit_public_walkway: 'public_walkway', ch6_exit_exhibition_side: 'exhibition_side', ch6_exit_staff_passage: 'staff_passage', ch6_exit_dispatch_road: 'dispatch_road' };
const CH6_ITEMS = ['ch6_educational_wooden_ball', 'ch6_concentrated_emergency_dinner', 'ch6_detachable_selector_handle', 'ch6_complimentary_dinner_voucher'];
const CH7_ITEMS = ['ch7_single_journey_ticket', 'ch7_route27_timetable', 'ch7_flathead_screwdriver', 'ch7_brown_fedora', 'ch7_pocket_periscope'];
const TICKET_SHOWS = ['ch7_taxi_driver', 'ch7_taxi_home', 'ch7_taxi_city', 'ch7_taxi_fares', 'ch7_taxi_pay', 'ch7_taxi_other', 'ch7_mono_booth'];
const PROV_FILE = 'art/transportation.provenance.json', COND_FILE = 'art/transportation.conditional-art.json';
const PROV = J(PROV_FILE);
const COND = J(COND_FILE);
const ART = J('story/artwork.draft.json');
const LOCK = J('story/canon.lock.json');
const CH = 'chapter-07';
const C7 = story.chapters[CH];
const N = C7 ? C7.nodes : {};
const N6 = story.chapters['chapter-06'].nodes;
const DEATHS = require('../content/death-presentations.generated.js').entries;

function record(key) {
  const g = key.slice(0, key.indexOf(':')), [id, v] = key.slice(key.indexOf(':') + 1).split('#');
  const r = (ART[g] || {})[id];
  if (!r || !v) return r || null;
  if (v === 'portraitBackground' || (g === 'items' && (v === 'slot' || v === 'inspect'))) return r[v];
  const k = v.slice(0, v.indexOf(':')), name = v.slice(v.indexOf(':') + 1);
  if (k === 'views') return (r.views || {})[name] || null; // an opaque-complete conversation view (docs/92 section 1)
  return k === 'states' ? (r.states || []).find((s) => s.id === name) : null;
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

// 1. Intake ---------------------------------------------------------------------------------------------------------
{
  const g = 'intake', imgs = PROV.images;
  check(g, 'the provenance file records the 161 Chapter 7 files, reconciled (it began as their pending binding)', PROV.schema === 'cyoa-art-provenance-v1' && imgs.length === 161 && /^RECONCILED \(game docs\/116 section 14, 2026-12-21\)/.test(PROV.binding) && /Earlier, PENDING INTEGRATION \(docs\/104 section 3; game docs\/116\)/.test(PROV.binding));
  const byKind = {}; imgs.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + 1; });
  check(g, 'by kind: 60 scenes, 63 scene states, 8 portraits, 8 conversation backgrounds, 1 whole-view portrait, 3 Focus, 5 item slots, 5 item inspections, 8 deaths', same(Object.keys(KINDS).sort().map((k) => [k, byKind[k]]), Object.keys(KINDS).sort().map((k) => [k, KINDS[k]])), byKind);
  const shas = [...new Set(imgs.map((i) => i.sha256))].sort();
  check(g, '161 distinct images, exactly the storyboard installation manifest', shas.length === 161 && sha256(Buffer.from(shas.join('\n'))) === SHA_SET, sha256(Buffer.from(shas.join('\n'))));
  check(g, 'every image was copied from the pinned registration and names its review source commit and bytes', imgs.every((i) => i.registered.revision === REGISTERED && /^assets\/selected\/pending-integration\//.test(i.registered.path)
    && /^[0-9a-f]{40}$/.test(i.source.commit) && /^docs\/chapter-07\/artwork\/review\//.test(i.source.path) && i.source.gitBlob === i.gitBlob));
  check(g, 'the five owner-resolved reuses (fb7c632) name their target\'s file, and only those', same(Object.fromEntries(imgs.filter((i) => i.alsoKeys).map((i) => [i.key, i.alsoKeys]).sort()), Object.fromEntries(Object.entries(REUSES).sort())));
  for (const i of FR.current(imgs)) { // FR62 (docs/121) corrected the wide Automatic view
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    const alpha = ok && ALPHA.includes(i.kind) ? alphaValues(buf) : null;
    check(g, i.key + ': installed byte for byte at its suggested path, native ' + SIZE[i.kind].join('x') + (ALPHA.includes(i.kind) ? ' RGBA, binary alpha, no hidden colour' : ' opaque') + '; the record integrated at this path, its notes naming these bytes first',
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.w === SIZE[i.kind][0] && p.h === SIZE[i.kind][1] && p.depth === 8 && p.w === i.width && p.h === i.height
      && (ALPHA.includes(i.kind) ? (p.type === 6 && alpha && same(alpha.vals, [0, 255]) && alpha.hidden === 0) : (p.type === 2 || (p.type === 3 && !p.trns)))
      && rec && rec.status === 'integrated' && rec.assetPath === i.path && rec.suggestedFilename === i.path && notedSha(rec) === i.sha256, { path: i.path, rec: rec && [rec.status, rec.assetPath, rec.suggestedFilename], alpha });
    for (const k of i.alsoKeys || []) {
      const r = record(k);
      check(g, k + ': an owner-resolved reuse of ' + i.key + ' (status reused, at its target\'s file, notes naming the same bytes)', r && r.status === 'reused' && r.assetPath === i.path && r.suggestedFilename === i.path && notedSha(r) === i.sha256, r && [r.status, r.assetPath]);
    }
  }
}

// 2. Conditional artwork --------------------------------------------------------------------------------------------
{
  const g = 'conditional', refs = COND.references;
  check(g, '69 approved references at the registration revision, each a state of a Chapter 7 base', COND.schema === 'cyoa-conditional-art-v1' && COND.storyboard.revision === REGISTERED && refs.length === 69
    && refs.every((r) => /^transportation\//.test(r.base) && (r.surface === 'scene' ? ART.scenes[r.base] : ART.focus[r.base])));
  check(g, 'exactly the storyboard proposal\'s 69 references', sha256(Buffer.from(refs.map((r) => r.sha256).sort().join('\n'))) === REF_SET);
  for (const r of refs) {
    const f = path.join(ROOT, r.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {};
    const want = r.surface === 'scene' ? [314, 206] : [564, 278];
    check(g, r.id + ': byte for byte at ' + r.path + ', ' + want.join('x') + ' opaque', ok && sha256(buf) === r.sha256 && p.w === want[0] && p.h === want[1] && (p.type === 2 || (p.type === 3 && !p.trns)));
  }
  check(g, 'owner ruling 4: the five result-cue references are installed and unbound (each says why); the other 64 are bound', same(refs.filter((r) => r.unbound).map((r) => r.id).sort(), RESULT_CUES)
    && refs.filter((r) => r.unbound).every((r) => typeof r.unbound === 'string' && r.unbound.length > 40) && refs.filter((r) => !r.unbound).length === 64);
  const strip = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.map((x) => ({ id: x.id, ref: x.ref, at: x.at, if: x.if, beat: x.beat, until: x.until, region: x.region }))]));
  check(g, 'the states are exactly the storyboard proposal (134 states over 9 scenes)', sha256(Buffer.from(JSON.stringify(strip(COND.states)))) === PROPOSAL_STATES
    && Object.values(COND.states).reduce((n, l) => n + l.length, 0) === 134 && Object.keys(COND.states).length === 9);
  // The 134th is the only difference from the 133 integrated with Chapter 7: without it the states are those, exactly.
  const LATER = 'fedora_left_boathook_use', earlier = Object.fromEntries(Object.entries(COND.states).map(([k, v]) => [k, v.filter((x) => x.id !== LATER)]));
  check(g, 'without the later left-hat state they are the 133 integrated with Chapter 7, byte for byte', sha256(Buffer.from(JSON.stringify(strip(earlier)))) === '9e72d4921a216075f848953c73f7b1bfdaf6d04c1608537881833e06a5567ee7'
    && Object.values(COND.states).flat().filter((x) => x.id === LATER).length === 1);
  const used = new Set(Object.values(COND.states).flatMap((l) => l.map((s) => s.ref)));
  check(g, 'every bound reference is used by a state; no state names an unbound one', refs.filter((r) => !r.unbound).every((r) => used.has(r.id)) && RESULT_CUES.every((id) => !used.has(id)));
}

// 3. Registry and scope -----------------------------------------------------------------------------------------------
{
  const g = 'registry', CFG = J('tools/story-sync/config.json'), SET = J('story/runtime-settings.json');
  const all = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09'];
  check(g, 'scope: Prologue + Chapters 1-9 in the allowlist, the lock and the build; nothing unconsumed', same(CFG.chapters, all) && same(LOCK.chapters, all) && same(build.chapters.map((c) => c.id), all) && same(LOCK.notConsumed.chapters, []));
  check(g, 'the projection is pinned to storyboard ' + LOCK_PIN.slice(0, 7), LOCK.revision === LOCK_PIN, LOCK.revision);
  check(g, 'Chapter 7 keeps its canonical title and opens at ch7_arrival', (build.chapters.find((c) => c.id === CH) || {}).title === 'Chapter 7 — Going Nowhere' && C7.title === 'Going Nowhere' && C7.start === 'ch7_arrival');
  check(g, 'Chapter 7 has no pending binding (reconciled, docs/116 section 14; Chapter 8 too, docs/117 section 13; Chapter 9 too, docs/119 section 13); the conditional-art files are listed', !('pendingArtBindings' in SET) && same(SET.conditionalArt, ['art/grand_bellevue.conditional-art.json', 'art/catering.conditional-art.json', COND_FILE, 'art/neighborhood.conditional-art.json', 'art/final_release.conditional-art.json']), [SET.pendingArtBindings, SET.conditionalArt]);
  check(g, '19 Chapter 7 cast display names (9 portrait titles, 10 voices from the text)', same(Object.fromEntries(Object.entries(story.cast).filter(([k]) => /^ch7_/.test(k)).map(([k, v]) => [k, v.name]).sort()), Object.fromEntries(Object.entries(CAST).sort())));
  const speakers = new Set(Object.values(N).filter((n) => n.mode === 'dialogue').map((n) => n.speaker));
  check(g, 'the nine portrait speakers each have their portrait on a Chapter 7 background (or whole view); every Chapter 7 speaker has a cast name', PORTRAITS.every((s) => {
    const p = story.assets.portraits[story.cast[s].portrait];
    return p && (p.views ? Object.keys(p.views).every((k) => /^transportation\//.test(k)) : p.poses.default && Object.keys(p.backgrounds).every((k) => /^transportation\//.test(k)));
  }) && [...speakers].every((s) => story.cast[s]), [...speakers]);
  // The kit: every earlier, obtainable item Chapter 7 reads (has / lacks / SHOW / USE); Chapter 7's own items and the
  // never-obtainable ones excluded.
  const prof = J('tools/story-import/ch07-arrival-profiles.json'), reads = new Set();
  scanJson(N, (k, v) => { if ((k === 'has' || k === 'lacks') && typeof v === 'string') reads.add(v); if ((k === 'show' || k === 'use') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach((i) => reads.add(i)); });
  const kit = [...reads].filter((i) => !CH7_ITEMS.includes(i) && !story.items[i].unobtainable).sort();
  check(g, 'the arrival profiles: four arrivals x (itemless, full kit) + one partial kit; the kit is exactly the 28 obtainable earlier items Chapter 7 reads', prof.profiles.length === 9 && same(prof.kit.slice().sort(), kit) && kit.length === 28
    && same([...new Set(prof.profiles.map((p) => p.flags.ch6_exit_route))].sort(), Object.values(DEPARTURES6).sort()) && prof.profiles.filter((p) => p.inv.length === 0).length === 4 && prof.profiles.filter((p) => same(p.inv, prof.kit)).length === 4
    && prof.profiles.filter((p) => p.inv.length && !same(p.inv, prof.kit)).every((p) => same(p.inv, prof.kit.slice(0, 10))), { kit: kit.length });
}

// 4. Build ------------------------------------------------------------------------------------------------------------
{
  const g = 'build', paths = new Set(PROV.images.map((i) => i.path));
  const built = build.art.filter((a) => paths.has(a.path) && !a.conditional);
  check(g, 'the 158 story-art records (166 less the eight deaths) are built from their canonical paths, unbound: 153 integrated, 5 reused; no binding remains in the build (Chapter 9 reconciled, docs/119 section 13)', built.length === 158
    && built.every((a) => a.binding === undefined) && built.filter((a) => a.status === 'integrated').length === 153 && built.filter((a) => a.status === 'reused').length === 5 && build.art.every((a) => !a.binding), built.length);
  for (const i of FR.current(PROV.images)) {
    const b = built.filter((a) => a.path === i.path);
    if (i.kind === 'death-screen') check(g, i.key + ' left build.art (the death runtime shows it)', b.length === 0);
    else check(g, i.key + ' is built from its canonical path (no binding) at the approved bytes, integrated', b.length && b.every((a) => a.sha256 === i.sha256 && a.binding === undefined) && b.some((a) => a.status === 'integrated'));
  }
  for (const [sid, rec] of Object.entries(ART.scenes).filter(([k]) => /^transportation\//.test(k))) {
    const built = (story.assets.sceneStates || {})[sid] || [];
    const want = (rec.states || []).map((st) => Object.assign({ id: st.id, layer: st.layer, path: st.suggestedFilename }, st.selection));
    check(g, 'scene ' + sid + ': its ' + want.length + ' canonical states are built with their selections and approved files', same(built, want), { built, want });
  }
  for (const [sk, list] of Object.entries(COND.states)) {
    const built = (story.assets.artStates || {})[sk];
    check(g, 'conditional ' + sk + ': built exactly as the file states it', built && same(built.map((s) => ({ id: s.id, ref: s.ref, at: s.at, if: s.if, beat: s.beat, until: s.until, region: s.region, path: s.path })),
      list.map((s) => ({ id: s.id, ref: s.ref, at: s.at, if: s.if, beat: s.beat, until: s.until, region: s.region, path: COND.references.find((r) => r.id === s.ref).path }))));
  }
  const d7 = DEATHS.filter((e) => e.id.indexOf(CH + ':') === 0);
  check(g, 'the death runtime has the eight Chapter 7 popups, owner-approved, integrated art at its canonical art/deaths/ path at 314x206 x2', d7.length === 8 && d7.every((e) => {
    const n = e.id.split(':')[1], i = PROV.images.find((x) => x.key === 'deathScreens:' + e.artId);
    return N[n] && N[n].end && e.popupStatus === 'owner-approved' && e.readyForGameplay === true && i && e.art && e.art.path === i.path && e.art.sha256 === i.sha256 && same(e.art.size, [314, 206]) && e.art.scale === 2 && e.art.binding === undefined && e.artStatus === 'integrated';
  }), d7.map((e) => [e.id, e.popupStatus, e.art]));
  for (const id of CH7_ITEMS) check(g, id + ': the item shows its approved slot and inspect art', story.items[id] && story.items[id].slotArt === 'art/items/Ch7_going_nowhere/' + id + '_slot.png' && story.items[id].inspectArt === 'art/items/Ch7_going_nowhere/' + id + '_inspect.png');
  check(g, 'the build is the production profile', story.profile === 'production');
}

// 5. Narrative --------------------------------------------------------------------------------------------------------
const FATAL = Object.keys(N).filter((id) => N[id].end && DEATHS.some((e) => e.id === CH + ':' + id));
{
  const g = 'narrative', nodes = Object.values(N);
  const cards = nodes.reduce((a, n) => a + n.choices.filter((c) => !c.restart).length, 0);
  const entries = nodes.reduce((a, n) => a + ['show', 'use'].reduce((b, v) => b + Object.keys(n[v] || {}).length, 0), 0);
  const checks = new Set();
  scanJson(N, (k, v) => { if (k === 'check' && v && v.id) checks.add(v.id); });
  check(g, '181 nodes (144 narrative, 34 dialogue, 3 Focus A), 33 SHOW / USE entries, 50 hidden-d6 check ids', nodes.length === 181 && entries === 33 && checks.size === 50
    && nodes.filter((n) => n.mode === 'narrative').length === 144 && nodes.filter((n) => n.mode === 'dialogue').length === 34 && nodes.filter((n) => n.mode === 'focus').length === 3, { nodes: nodes.length, cards, entries, checks: checks.size });
  const ends = Object.keys(N).filter((id) => N[id].end);
  check(g, '9 endings: 8 fatal, each offering only BEGIN AGAIN, and ch7_final_exit, offering only CONTINUE into Chapter 8 (docs/117)', ends.length === 9 && FATAL.length === 8 && !FATAL.includes('ch7_final_exit')
    && same(N.ch7_final_exit.choices, [{ id: 'continue_to_chapter_08_ch7_final_exit', kind: 'continue', text: 'CONTINUE', chapter: 'chapter-08' }]) && FATAL.every((id) => N[id].choices.length === 1 && N[id].choices[0].restart === true && N[id].choices[0].text === 'BEGIN AGAIN'));
  check(g, 'no Chapter 7 card or entry leaves the chapter but the final exit\'s CONTINUE', (JSON.stringify(N).match(/"chapter":/g) || []).length === 1);
  check(g, 'Chapter 8 follows Chapter 7 in the build', build.chapters[build.chapters.findIndex((c) => c.id === CH) + 1].id === 'chapter-08');
}

// 6. Owner rulings (2026-12-19/20) --------------------------------------------------------------------------------------
{
  const g = 'rulings';
  const FB = require('../js/glyph-fallback.js');
  const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/ui/sprites/fonts/locked_pixel_font_atlas.json'))).mapping;
  const usesOf = (c) => { const o = []; Object.entries(story.chapters).forEach(([ch, x]) => Object.entries(x.nodes).forEach(([id, n]) => { if (JSON.stringify(n).includes(c)) o.push(ch + ':' + id); })); return o; };
  check(g, "ruling 1: '¢' draws as 'c' and '*' as '-'; no approved face has either (no font art changed)", FB['¢'] === 'c' && FB['*'] === '-' && !atlas['¢'] && !atlas['*']);
  check(g, "ruling 1: the fallbacks' whole scope is the taxi fare sign ('¢') and the empty manual toilet ('*')", same(usesOf('¢'), ['chapter-07:ch7_taxi_fare_sign']) && same(usesOf('*'), ['chapter-07:ch7_car_manual_empty']), [usesOf('¢'), usesOf('*')]);
  // The eighth dialogue SHOW of the ticket (ch7_pneumatic_dispatch) was authored kind: action already.
  const dialogueShows = Object.entries(N).filter(([, n]) => n.mode === 'dialogue' && n.show && n.show.ch7_single_journey_ticket).map(([id]) => id).sort();
  check(g, 'ruling 2: the seven line-less SHOW SINGLE-JOURNEY TICKET entries on dialogue nodes are kind: action (the eighth, at the pneumatic dispatch, was authored so)', TICKET_SHOWS.every((id) => { const e = N[id].show && N[id].show.ch7_single_journey_ticket; return N[id].mode === 'dialogue' && e && e.kind === 'action' && e.say === undefined; })
    && same(dialogueShows, TICKET_SHOWS.concat(['ch7_pneumatic_dispatch']).sort()) && N.ch7_pneumatic_dispatch.show.ch7_single_journey_ticket.kind === 'action', dialogueShows);
  const unob = Object.keys(story.items).filter((k) => story.items[k].unobtainable);
  const given = new Set();
  Object.values(story.chapters).forEach((c) => scanJson(c.nodes, (k, v) => { if (k === 'give') [].concat(v).forEach((i) => given.add(i)); }));
  check(g, 'ruling 3: the 16 never-obtainable items the arrival tally names are built name-only (no art, no description) and no chapter gives one', unob.length === 16
    && unob.every((k) => same(Object.keys(story.items[k]).sort(), ['name', 'unobtainable']) && !given.has(k)), unob.filter((k) => given.has(k)));
  check(g, 'ruling 4: the five result cues stay unbound (conditional group)', COND.references.filter((r) => r.unbound).length === 5);
  const step = N.ch7_mono_door.choices.find((c) => c.id === 'step');
  check(g, 'ruling 5: the step card\'s success text has no boathook run (the dead ch7_mono_escape_hook copy is removed); the boathook ways keep theirs', step && !JSON.stringify(step.pass).includes('boathook') && !JSON.stringify(step).includes('ch7_mono_escape_hook')
    && JSON.stringify(N.ch7_mono_door.choices.find((c) => c.id === 'hook').pass).includes('You extend the boathook and catch the railing.'));
}

// 7. Prologue - Chapter 6 against game main --------------------------------------------------------------------------------
{
  const g = 'earlier';
  // The final editorial revision (docs/122) sits on top: its recorded parts, and only those, are put back as game main 7996ae8 built them.
  // The story as it stood before the two approved revisions since (docs/124): the final editorial revision (docs/122) undone first, then the
  // final release artwork corrections (docs/121). Each is undone exactly, and its own suite proves every change it made.
  const storyBefore = require('./final_release.js').before(require('./editorial_revision.js').before(story));
  let main = null;
  try { const box = { module: { exports: {} } }; vm.runInNewContext(execFileSync('git', ['show', MAIN + ':game/content/story.generated.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), box); main = Layout.relocate(box.module.exports.story); } catch (e) { main = null; }
  check(g, 'game main ' + MAIN.slice(0, 7) + '\'s build is readable (git)', !!main);
  if (main) {
    const earlier = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05'];
    check(g, 'Prologue and Chapters 1-5: every node identical to game main', earlier.every((c) => same(storyBefore.chapters[c], main.chapters[c])));
    const changed = Object.keys(storyBefore.chapters['chapter-06'].nodes).filter((id) => !same(storyBefore.chapters['chapter-06'].nodes[id], main.chapters['chapter-06'].nodes[id]));
    check(g, 'Chapter 6: only the four surviving departures changed', same(changed.sort(), Object.keys(DEPARTURES6).sort()) && same(Object.keys(storyBefore.chapters['chapter-06'].nodes).sort(), Object.keys(main.chapters['chapter-06'].nodes).sort()), changed);
    for (const id of Object.keys(DEPARTURES6)) {
      const was = main.chapters['chapter-06'].nodes[id], now = storyBefore.chapters['chapter-06'].nodes[id];
      check(g, 'Chapter 6 ' + id + ': its one BEGIN AGAIN became exactly one CONTINUE into chapter-07; narration and effects unchanged', same(Object.assign({}, now, { choices: null }), Object.assign({}, was, { choices: null }))
        && was.choices.length === 1 && was.choices[0].restart === true && same(now.choices, [{ id: 'continue_to_chapter_07_' + id, kind: 'continue', text: 'CONTINUE', chapter: CH }]));
    }
    const keepAssets = (st) => { const a = JSON.parse(JSON.stringify(st.assets)); const drop = (o) => Object.keys(o || {}).forEach((k) => { if (/transportation\/|^ch7_|neighborhood\/|^home\//.test(k)) delete o[k]; }); ['scenes', 'portraits', 'focus', 'sceneStates', 'artStates'].forEach((k) => drop(a[k])); return a; };
    check(g, 'every earlier asset (scenes, states, portraits, Focus, conditional art) is unchanged; Chapter 7 only adds its own', same(keepAssets(storyBefore), keepAssets(main)));
    const ch8 = (k) => /^ch[89]_/.test(k); // Chapter 8's own additions are validate_ch08.js's (docs/117), Chapter 9's flags validate_ch09.js's (docs/119)
    const added = Object.keys(storyBefore.items).filter((k) => !main.items[k] && !ch8(k)).sort();
    check(g, 'earlier items unchanged; Chapter 7 adds its five items and the 16 never-obtainable names (ruling 3)', Object.keys(main.items).every((k) => same(storyBefore.items[k], main.items[k]))
      && same(added, CH7_ITEMS.concat(Object.keys(storyBefore.items).filter((k) => storyBefore.items[k].unobtainable)).sort()), added);
    check(g, 'initial flags only gain Chapter 7\'s (238)', Object.keys(main.initialState.flags).every((f) => storyBefore.initialState.flags[f] === main.initialState.flags[f])
      && Object.keys(storyBefore.initialState.flags).filter((f) => !(f in main.initialState.flags) && !ch8(f)).every((f) => /^ch7_/.test(f)) && Object.keys(storyBefore.initialState.flags).filter((f) => !(f in main.initialState.flags) && !ch8(f)).length === 238);
    check(g, 'the earlier cast is unchanged; Chapter 7 only adds its 19', Object.keys(main.cast).every((k) => same(main.cast[k], storyBefore.cast[k])) && Object.keys(storyBefore.cast).filter((k) => !main.cast[k]).every((k) => /^ch7_/.test(k)) && Object.keys(storyBefore.cast).filter((k) => !main.cast[k]).length === 19);
  }
}

// Review starts (real playthroughs, tools/review/build-review-starts.js + build-review-starts-ch07.js).
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const STARTS = box.REVIEW_STARTS.starts;
const START = Object.fromEntries(STARTS.map((s) => [s.id, s]));
const S7 = STARTS.filter((s) => /^ch7-/.test(s.id));
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m; };
const enter = (s) => { const v = Rules.view(story, s); return Rules.step(story, s, { choice: v.cards[0].id }); };
const TALLIED = (() => { const s = new Set(); N.ch7_arrival.effects.forEach((e) => { if (e.if && e.if.has) s.add(e.if.has); }); return s; })();
const bucketOf = (n) => (n === 0 ? 'none' : n <= 3 ? 'light' : n <= 7 ? 'moderate' : n <= 12 ? 'many' : 'freight');

// 8. Bridge ------------------------------------------------------------------------------------------------------------
{
  const g = 'bridge';
  check(g, 'the review starts are built for this content', box.REVIEW_STARTS.version === story.version);
  const arrival = N.ch7_arrival.text, routeRuns = arrival.filter((r) => r && r.if && r.if.flagIs && r.if.flagIs[0] === 'ch6_exit_route');
  const BR = [['ch6-end-public-walkway', 'ch6_exit_public_walkway'], ['ch6-end-exhibition-side', 'ch6_exit_exhibition_side'], ['ch6-end-staff-passage', 'ch6_exit_staff_passage'], ['ch6-end-dispatch-road', 'ch6_exit_dispatch_road'], ['ch6-end-public-walkway-all-four', 'ch6_exit_public_walkway']];
  for (const [sid, node] of BR) {
    check(g, sid + ': a real playthrough stands on ' + node, !!START[sid] && START[sid].node === 'chapter-06:' + node);
    if (!START[sid]) continue;
    const s0 = restore(sid).state, view = Rules.view(story, s0);
    check(g, sid + ': one CONTINUE card, nothing else', view.cards.length === 1 && view.cards[0].kind === 'continue' && view.cards[0].text === 'CONTINUE' && view.cards[0].id === 'continue_to_chapter_07_' + node);
    const r = enter(s0), s1 = r.state;
    check(g, sid + ': enters Chapter 7 at ch7_arrival', s1.chapter === CH && s1.node === 'ch7_arrival' && r.events.some((e) => e.t === 'chapter'));
    check(g, sid + ': inventory, item marks, checks and seed carried unchanged; every earlier flag unchanged',
      same(s1.inventory, s0.inventory) && same(s1.items, s0.items) && same(s1.checks, s0.checks) && s1.seed === s0.seed && Object.keys(s0.flags).filter((f) => !/^ch7_/.test(f)).every((f) => same(s1.flags[f], s0.flags[f])) && s1.flags.ch6_exit_route === DEPARTURES6[node]);
    const shown = s1.transcript.slice(s0.transcript.length).filter((e) => e.src === 'text' && e.node === 'ch7_arrival').map((e) => e.runs.map((x) => x.text).join(' ')).join('\n');
    const mine = routeRuns.find((x) => x.if.flagIs[1] === DEPARTURES6[node]).desc;
    check(g, sid + ': the opening has exactly its own route sentence, once', shown.split(mine).length === 2 && routeRuns.filter((x) => x.desc !== mine).every((x) => shown.indexOf(x.desc) === -1));
    // The arrival counts the carried items into ch7_inventory_tally, sets the band from it, then resets the counter to 0
    // (its last effect, as authored): the band is what stays.
    const n = s1.inventory.filter((i) => TALLIED.has(i)).length, b = bucketOf(n);
    const bucketRun = arrival.find((x) => x && x.if && x.if.flagIs && x.if.flagIs[0] === 'ch7_inventory_bucket' && x.if.flagIs[1] === b);
    check(g, sid + ': the belongings band counts what is carried (' + n + ' -> ' + b + ') and the opening says so once', s1.flags.ch7_inventory_bucket === b && s1.flags.ch7_has_belongings === (n > 0) && s1.flags.ch7_inventory_tally === 0
      && bucketRun && shown.split(bucketRun.desc).length === 2, { n, b, bucket: s1.flags.ch7_inventory_bucket });
  }
  const fatal6 = Object.entries(N6).filter(([, n]) => n.end && n.choices.every((c) => c.restart)).map(([id]) => id);
  check(g, 'no fatal Chapter 6 ending leads into Chapter 7 (the seven keep BEGIN AGAIN); only the four departures leave', fatal6.length === 7
    && same(Object.entries(N6).filter(([, n]) => n.choices.some((c) => c.chapter)).map(([id]) => id).sort(), Object.keys(DEPARTURES6).sort()));
}

// 9. Continuity: Chapter 6 -> 7 inventory --------------------------------------------------------------------------------
{
  const g = 'continuity';
  const four = START['ch6-end-public-walkway-all-four'], plain = START['ch6-end-public-walkway'];
  if (four && plain) {
    const a = enter(restore('ch6-end-public-walkway-all-four').state).state, b = enter(restore('ch6-end-public-walkway').state).state;
    check(g, 'the all-four departure arrives in Chapter 7 holding the four Chapter 6 collectibles, once each, with their marks', CH6_ITEMS.every((i) => a.inventory.filter((x) => x === i).length === 1) && same(a.items, restore('ch6-end-public-walkway-all-four').state.items));
    check(g, 'the four are counted: the same route arrives four items heavier, in the many band instead of moderate', a.inventory.filter((i) => TALLIED.has(i)).length === b.inventory.filter((i) => TALLIED.has(i)).length + 4
      && a.flags.ch7_inventory_bucket === 'many' && b.flags.ch7_inventory_bucket === 'moderate', [a.flags.ch7_inventory_bucket, b.flags.ch7_inventory_bucket]);
  } else check(g, 'the two public-walkway bridges exist', false);
  // Each Chapter 6 collectible Chapter 7 reads, with a genuine (not profile) review playthrough carrying it there.
  const USES = [['use', 'ch6_detachable_selector_handle', 'ch7_car_selector'], ['use', 'ch6_detachable_selector_handle', 'ch7_car_automatic'], ['show', 'ch6_complimentary_dinner_voucher', 'ch7_car_refreshments'], ['use', 'ch6_educational_wooden_ball', 'ch7_exec_preparation']];
  for (const [verb, item, node] of USES) {
    const id = 'ch7-' + verb + '-' + item.replace(/_/g, '-') + '-at-' + node.replace(/^ch7_/, '').replace(/_/g, '-');
    const s = START[id];
    check(g, verb.toUpperCase() + ' ' + item + ' at ' + node + ': carried from Chapter 6 by a genuine review playthrough (not the full-kit profile)', s && !s.profile && restore(id).state.inventory.includes(item) && /^ch6-inv-all-four-|ch6-/.test(s.note.split(' via ')[1] || ''), s && s.note);
  }
  // The lost property counter gives the wooden ball back only to someone who does not hold one.
  const lp = N.ch7_lost_property, gives = [];
  lp.choices.forEach((c) => { if (JSON.stringify(c).includes('ch6_educational_wooden_ball') && /"give"/.test(JSON.stringify(c))) gives.push(c); });
  const nodeGive = JSON.stringify(lp.effects || {}).includes('ch6_educational_wooden_ball');
  check(g, 'Chapter 7 gives the Chapter 6 wooden ball back only to a player who lacks it', (gives.length > 0 || nodeGive) && gives.every((c) => c.if && c.if.lacks === 'ch6_educational_wooden_ball'), gives.map((c) => c.if));
  // Chapter 7's own items: one giver node each (the ticket has two ways), every giving card gated so it gives once.
  const givers = {};
  Object.entries(N).forEach(([id, n]) => scanJson(n, (k, v) => { if (k === 'give') [].concat(v).forEach((i) => { (givers[i] = givers[i] || new Set()).add(id); }); }));
  check(g, 'Chapter 7 gives exactly its five items and the wooden ball back (owner-approved narrative); never a never-obtainable item', same(Object.keys(givers).sort(), CH7_ITEMS.concat(['ch6_educational_wooden_ball']).sort()), Object.keys(givers));
  // Every Chapter 7 review state: each item held at most once; never a never-obtainable one.
  const unob = new Set(Object.keys(story.items).filter((k) => story.items[k].unobtainable));
  const bad = [];
  for (const s of S7) {
    const st = restore(s.id).state, after = Rules.step(story, st, s.next).state;
    for (const x of [st, after]) if (new Set(x.inventory).size !== x.inventory.length || x.inventory.some((i) => unob.has(i))) bad.push(s.id);
  }
  check(g, 'every Chapter 7 review state, and the state after its next input, holds each item at most once and no never-obtainable item (' + S7.length + ' starts)', bad.length === 0 && S7.length > 0, bad);
}

// 10. Starts: every Chapter 7 target has a real playthrough ---------------------------------------------------------------
{
  const g = 'starts';
  const has = (pre) => S7.filter((s) => s.id.indexOf(pre) === 0);
  check(g, 'the three Focus A and the nine speakers each have a start', has('ch7-focus-').length === 3 && has('ch7-speaker-').length === 9);
  // A scene whose every narrative node always shows a replacing state never shows its own frame there (as Chapter 6's entrance).
  const always = (k) => ((story.assets.sceneStates || {})[k] || []).filter((st) => !st.if && st.layer === 'replace').flatMap((st) => st.at.map((a) => a.split(':')[1]));
  const free = (k) => Object.keys(N).filter((id) => N[id].mode === 'narrative' && (N[id].scene || C7.scene) === k && !always(k).includes(id));
  const scenes = Object.keys(story.assets.scenes).filter((k) => /^transportation\//.test(k) && free(k).length);
  const hidden = Object.keys(story.assets.scenes).filter((k) => /^transportation\//.test(k) && !free(k).length);
  // The scene aperture shows the scene in every mode: a scene with no free narrative node shows its frame behind its
  // conversations (the information desk reuses the concourse frame; the monorail booth; the pneumatic dispatch, whose one
  // narrative node always shows the returned state). Each has a conversation start standing in it.
  const behind = (k) => S7.some((s) => /^ch7-speaker-/.test(s.id) && N[Rules.step(story, restore(s.id).state, s.next).state.node].mode === 'dialogue' && (N[Rules.step(story, restore(s.id).state, s.next).state.node].scene || C7.scene) === k);
  check(g, 'every Chapter 7 scene frame has a start: ' + scenes.length + ' on a narrative node of their own; the information desk, monorail booth and pneumatic dispatch behind their conversations', scenes.every((k) => START['ch7-scene-' + k.split('/')[1].replace(/_/g, '-')])
    && same(hidden, ['transportation/information_desk', 'transportation/monorail_booth', 'transportation/pneumatic_dispatch']) && hidden.every(behind), { missing: scenes.filter((k) => !START['ch7-scene-' + k.split('/')[1].replace(/_/g, '-')]), hidden, behind: hidden.map(behind) });
  const states = Object.entries(story.assets.sceneStates).filter(([k]) => /^transportation\//.test(k)).flatMap(([k, l]) => l.map((st) => 'ch7-state-' + k.split('/')[1].replace(/_/g, '-') + '-' + st.id.replace(/_/g, '-')));
  check(g, 'every one of the 65 Chapter 7 scene states has a start', states.length === 65 && states.every((id) => START[id]), states.filter((id) => !START[id]));
  const refs = COND.references.filter((r) => !r.unbound).map((r) => 'ch7-art-' + r.id.replace(/_/g, '-'));
  check(g, 'every one of the 64 bound conditional references has a start', refs.every((id) => START[id]), refs.filter((id) => !START[id]));
  const gest = []; Object.entries(N).forEach(([id, n]) => ['show', 'use'].forEach((v) => Object.keys(n[v] || {}).forEach((it) => gest.push('ch7-' + v + '-' + it.replace(/^ch7_/, '').replace(/_/g, '-') + '-at-' + id.replace(/^ch7_/, '').replace(/_/g, '-')))));
  check(g, 'every one of the 33 SHOW / USE entries has a start', gest.length === 33 && gest.every((id) => START[id]), gest.filter((id) => !START[id]));
  check(g, 'every death and every way to the surviving exit has a start', has('ch7-fatal-').length === 8 && has('ch7-exit-via-').length === 3);
  check(g, 'every pickup card or entry has a start', has('ch7-take-').length >= 8, has('ch7-take-').map((s) => s.id));
  check(g, 'every Chapter 7 start names its next input and stands inside Chapter 7 (bridges on Chapter 6 departures)', S7.every((s) => s.next && s.node.indexOf(CH + ':') === 0) && has('ch6-end-').length === 0 && STARTS.filter((s) => /^ch6-end-/.test(s.id)).length === 5);
  const lands = (s) => Rules.step(story, restore(s.id).state, s.next).state.node;
  const onDeath = S7.filter((s) => !/^ch7-(fatal|show|use|take)-/.test(s.id) && FATAL.includes(lands(s)));
  check(g, 'no scene, state, artwork, Focus, conversation, exit or glyph start lands on a death (its popup would cover the stage)', onDeath.length === 0, onDeath.map((s) => s.id));
  // Each artwork start's moment shows its reference by the engine's own selection (Rules.artAt) at some point while the node
  // types (a state timed to a text beat shows for part of it), priority among whole-frame states included.
  const draws = (s) => {
    const ref = s.id.replace(/^ch7-art-/, ''), t = Rules.step(story, restore(s.id).state, s.next).state, here = CH + ':' + t.node;
    const until = new Set(); Object.values(story.assets.artStates).forEach((l) => l.forEach((x) => { if (x.at.includes(here) && x.until !== undefined) until.add(x.until); }));
    const sk = 'scene:' + (N[t.node].scene || C7.scene), L = story.assets.artStates[sk] || [];
    // Every moment of the node's presentation: its beat lines (beat / until) in the order the text types them, the first j typed.
    const body = JSON.stringify(N[t.node].text || '');
    const order = [...until].concat(L.filter((x) => x.at.includes(here) && x.beat !== undefined).map((x) => x.beat)).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => body.indexOf(a) - body.indexOf(b));
    const moments = order.map((_, j) => (nk, text) => nk !== here || order.indexOf(text) < j).concat([() => true]);
    // A Focus A close-up (FR63, docs/121: the sanitation selector) is drawn on its own surface: the focus selection must name it.
    const F = N[t.node].mode === 'focus' ? story.assets.artStates['focus:' + N[t.node].focus] || [] : [], close = F.find((x) => x.ref.replace(/_/g, '-') === ref);
    if (close) return Rules.artAt(story, t).focus.id === close.id;
    return moments.some((m) => { const sel = Rules.artAt(story, t, m).scene;
      return [sel.id].concat(sel.regions).filter(Boolean).some((id) => (L.find((x) => x.id === id) || {}).ref.replace(/_/g, '-') === ref); });
  };
  const notDrawn = S7.filter((s) => /^ch7-art-/.test(s.id) && !draws(s));
  check(g, 'every conditional-artwork start\'s moment draws its reference by the engine\'s selection (priority included)', notDrawn.length === 0, notDrawn.map((s) => s.id));
  const prof = S7.filter((s) => s.profile);
  check(g, 'a start stands on the full-kit arrival profile only where no review playthrough carries an item it needs, and says so', prof.every((s) => s.profile === 'full-kit' && /^Chapter 7 from the full-kit arrival profile/.test(s.group) && /^FULL-KIT ARRIVAL PROFILE/.test(s.note)), prof.map((s) => s.id));
  console.log('  Chapter 7 starts: ' + S7.length + ' (' + prof.length + ' from the full-kit profile: ' + prof.map((s) => s.id).join(', ') + ')');
}

// 11. Inventory: SHOW / USE and pickups on real playthroughs ---------------------------------------------------------------
{
  const g = 'inventory';
  for (const s of S7.filter((x) => /^ch7-(show|use)-/.test(x.id))) {
    const st = restore(s.id).state, inp = s.next, n = N[st.node], e = n[inp.verb] && n[inp.verb][inp.item];
    const r = Rules.step(story, st, inp), to = r.state.node;
    const allowed = e ? [e.to, e.pass && e.pass.to, e.fail && e.fail.to].filter(Boolean) : [];
    check(g, s.id + ': holding ' + inp.item + ', ' + inp.verb.toUpperCase() + ' goes where the entry says (' + to + ')' + (e && e.say === undefined ? ', echoing nothing' : ''), e && st.inventory.includes(inp.item) && allowed.includes(to)
      && (e.say !== undefined || !r.events.some((x) => x.t === 'echo')), { to, allowed });
  }
  for (const s of S7.filter((x) => /^ch7-take-/.test(x.id))) {
    const st = restore(s.id).state, r = Rules.step(story, st, s.next).state;
    const got = r.inventory.filter((i) => !st.inventory.includes(i));
    check(g, s.id + ': the input gives exactly one new item, held once', got.length === 1 && r.inventory.filter((i) => i === got[0]).length === 1, got);
  }
}

// 12. Deaths, RETRY, CHECKPOINT ----------------------------------------------------------------------------------------------
{
  const g = 'deaths';
  const text = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().text);
  const d7 = DEATHS.filter((e) => e.id.indexOf(CH + ':') === 0);
  const undrawable = d7.flatMap((e) => [e.title, e.subtitle || ''].concat(e.body).join('').split('').filter((ch) => ch !== ' ' && !text.has(ch)).map((ch) => e.id + ' ' + JSON.stringify(ch)));
  check(g, 'every Chapter 7 death popup\'s title, subtitle and body draws in the baked faces (with the shared fallback)', undrawable.length === 0, undrawable.slice(0, 5));
  const fatal = S7.filter((s) => /^ch7-fatal-/.test(s.id));
  check(g, 'eight real playthroughs, one per fatal ending', fatal.length === 8 && same([...new Set(fatal.map((s) => Rules.step(story, restore(s.id).state, s.next).state.node))].sort(), FATAL.slice().sort()));
  for (const s of fatal) {
    const m = restore(s.id), s0 = m.state, r = Rules.step(story, s0, s.next), s1 = r.state, entry = DEATHS.find((e) => e.id === CH + ':' + s1.node);
    check(g, s.id + ': the deciding input ends at a fatal node with its canonical popup', N[s1.node] && N[s1.node].end && !!entry && Rules.endCause(story, s1) !== undefined);
    const pts = Rules.trackPoints(story, m.points, s0, s.next, r);
    const retry = pts && pts.retry && Rules.restoreFrom(story, s1, pts, 'retry');
    const cp = pts && pts.checkpoint && Rules.restoreFrom(story, s1, pts, 'checkpoint');
    check(g, s.id + ': RETRY restores the deciding state in a new attempt; CHECKPOINT restores the Chapter 7 entry',
      retry && retry.ok !== false && (retry.state || retry).node === s0.node && ((retry.state || retry).attempt || 0) >= 1
      && cp && (cp.state || cp).chapter === CH && (cp.state || cp).node === 'ch7_arrival', { retry: retry && (retry.state || retry).node, cp: cp && (cp.state || cp).node });
  }
}

// 13. The surviving exit ------------------------------------------------------------------------------------------------------
{
  const g = 'exit';
  const ways = Object.keys(N).filter((id) => N[id].choices.some((c) => c.to === 'ch7_final_exit')).sort();
  check(g, 'three ways lead to ch7_final_exit (the exchange, the residential collection point, the central parcel office)', same(ways, ['ch7_exchange_depart', 'ch7_parcel_exit', 'ch7_residential_exit']), ways);
  for (const s of S7.filter((x) => /^ch7-exit-via-/.test(x.id))) {
    const st = restore(s.id).state, r = Rules.step(story, st, s.next).state, v = Rules.view(story, r);
    check(g, s.id + ': reaches ch7_final_exit, which offers only CONTINUE into Chapter 8', r.node === 'ch7_final_exit' && v.cards.length === 1 && v.cards[0].kind === 'continue' && v.cards[0].text === 'CONTINUE' && enter(r).state.node === 'ch8_arrival' && ways.includes(st.node));
  }
}

// 14. Walk policy -------------------------------------------------------------------------------------------------------------
{
  const g = 'walk', imp = fs.readFileSync(path.join(ROOT, 'tools/story-import/import.js'), 'utf8');
  check(g, 'the importer walks Chapter 7 behind a third barrier, as a witness chapter with 60 seeded playthroughs per entry, the arrival profiles re-arrived, the recorded routes and no extra rounds',
    /CH07_WITNESS = \{ chapters: \['chapter-06', 'chapter-07'\], playthroughs: 60 \}/.test(imp) && /\['chapter-05', 'chapter-06', 'chapter-07'\]/.test(imp) && /ch07Entries\(story\)/.test(imp)
    && /barrierReArrive: story\.chapters\['chapter-07'\] \? \['chapter-07'\]/.test(imp) && /witnessRoutes: ch07Routes\(story\)/.test(imp) && /witnessRounds: story\.chapters\['chapter-07'\] \? 0/.test(imp));
  const routes = J('tools/story-import/ch07-witness-routes.json').routes;
  check(g, '61 recorded witness routes (60, and the return to the car\'s toilet from AUTOMATIC, docs/122), each from a named arrival profile', routes.length === 61 && routes.every((r) => /^[a-z_]+:(itemless|full-kit|partial-kit)$/.test(r.entry) && r.steps.length > 0));
  const w = build.stats && build.stats.witness, p7 = w && w.proofs.find((p) => p.chapter === CH);
  check(g, 'the build was validated by that walk: 10 chapters, 64 endings reached (Chapter 9, docs/119); Chapter 7 witnessed with both proofs and its relational cover (8 nodes)', build.stats.chapters === 10 && build.stats.endings === 64 && build.stats.endingsReached === 64
    && w && same(w.chapters, ['chapter-06', CH]) && p7 && p7.nodes === 181 && p7.noDeadEnd && p7.canFinish && p7.relational.length === 8 && /every combination/.test(w.notProven), build.stats);
}

// 15. Saves --------------------------------------------------------------------------------------------------------------------
{
  const g = 'saves', FIX = 'game/qa/fixtures/ch07_save_compat/', idx = J(FIX + 'index.json');
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, FIX + 'main-saves.json.gz')));
  const SAVES = JSON.parse(raw.toString('utf8'));
  check(g, 'the fixture is every Chapter 6 save game main ' + MAIN.slice(0, 7) + ' wrote (123), hash-pinned', idx.main === MAIN && idx.count === 123 && Object.keys(SAVES).length === 123 && sha256(raw) === idx.sha256
    && same(Object.keys(SAVES).sort(), Object.keys(idx.saves).sort()) && idx.version !== story.version);
  let crossed = 0;
  for (const [k, sv] of Object.entries(SAVES)) {
    const was = JSON.parse(sv), ws = was.state, m = Rules.migrate(story, sv), ns = m.ok && m.state;
    check(g, 'main save ' + k + ' (' + idx.saves[k].node + ') migrates at the same node with its inventory, marks, flags and checks',
      m.ok && ns.chapter + ':' + ns.node === idx.saves[k].node && was.version === idx.version && same(ns.inventory, ws.inventory) && same(ns.items, ws.items)
      && Object.keys(ws.flags).every((f) => same(ns.flags[f], ws.flags[f])) && same(Object.keys(ns.checks).sort(), Object.keys(ws.checks).sort()), m.reason);
    // A main save one input before a departure: that input now reaches a departure that hands off into Chapter 7.
    const next = (START[k] || {}).next;
    if (m.ok && /^ch6-(exit|inv-all-four)-/.test(k) && next) {
      const dep = Rules.step(story, ns, next).state, r = enter(dep).state;
      check(g, 'main save ' + k + ': its departure now continues into Chapter 7 carrying its inventory and marks unchanged', DEPARTURES6[dep.node] && r.chapter === CH && r.node === 'ch7_arrival' && same(r.inventory, ws.inventory) && same(r.items, ws.items));
      crossed++;
    }
  }
  check(g, 'the eight main departure saves (four plain, four holding all four collectibles) crossed into Chapter 7', crossed === 8, crossed);
  // Save and resume inside Chapter 7: every Chapter 7 review save restores, steps, saves again and resumes to the same state.
  const bad = [];
  for (const s of S7) {
    const m = restore(s.id), a = Rules.step(story, m.state, s.next).state;
    const again = Rules.serialize(story, a, { presented: a.transcript.length });
    const back = Rules.migrate(story, again);
    if (!back.ok || !same(back.state, a) || Rules.serialize(story, back.state, { presented: back.state.transcript.length }) !== again) bad.push(s.id);
  }
  check(g, 'every Chapter 7 review save restores; after its next input it saves and resumes to the identical state (' + S7.length + ')', S7.length > 0 && bad.length === 0, bad);
}

const failed = results.filter((r) => !r.ok);
const by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch07_results.json'), JSON.stringify({ schema: 'cyoa-ch07-validation-v1', storyboard: LOCK.revision, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 7 validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
