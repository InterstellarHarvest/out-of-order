#!/usr/bin/env node
// Chapter 6 - At Your Service gameplay integration (docs/114). Node only.
//
//   intake      the 76 approved Chapter 6 records installed byte for byte: art/catering.provenance.json against the files
//               (SHA-256, git blob, size, native dimensions, colour type; portrait foregrounds binary alpha), the canonical
//               records (integrated, assetPath = suggestedFilename = path, first SHA-256 of the notes = the bytes) and
//               the pinned registration revision (storyboard main 5e99640, PR #91)
//   inventory-art the eight owner-approved inventory item images (docs/115): byte for byte; first bound pending integration by
//               art/catering.inventory.provenance.json, reconciled since docs/115 section 9 (integrated at their canonical
//               paths, built unbound); the build is the production profile
//   conditional the ten approved Focus alternates + the handle-removed cabinet (docs/115) (art/catering.conditional-art.json):
//               bytes, eight bound with exactly the storyboard proposal's states (undoing the enhancement gives the
//               registration pin's), the three six-second-dinner alternates installed but unbound (PR #91 O-2)
//   registry    scope (Prologue + Chapters 1-6), the pinned projection, no pending binding, 15 cast names, the profiles
//   build       every record reaches the build at its canonical path, integrated, unbound; the canonical scene states and the
//               conditional Focus states are built as authored; the seven deaths reach the death runtime, owner-approved,
//               integrated art at 314x206 x2
//   narrative   counts (174 nodes = 170 + 4 inventory pickups (docs/115), 527 cards, 30 SHOW / USE, 18 check ids, 7 deaths, 4 surviving departures), no Chapter 7
//   earlier     Chapters 0-5 equal game main's build except the four authorized Chapter 5 -> 6 hand-off cards
//   bridge      the five Chapter 5 surviving endings on real playthroughs: one CONTINUE into ch6_arrival, state carried
//               unchanged, exactly that arrival's paragraph once and the shared opening once
//   engine      the owner's rulings: silent SHOW / USE gestures (no echo; SHOW on narrative / Focus A nodes), the middle dot
//   deaths      each of the seven fatal endings on a real playthrough: its popup, RETRY and CHECKPOINT restore points
//   walk        the importer's Chapter 6 policy (owner ruling 2026-12-09): barrier + witness chapter, its proofs
//   saves       all 81 review-start saves written by game main fe2e9e6 migrate into this build at the same node, state kept
// Writes game/qa/ch06_results.json. Exit code 1 on any failure.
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
const FR = require('./final_release.js'); // the approved final release corrections (docs/121): FR59, FR60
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
const REGISTERED = '5e99640d0b7e5d069ea2ac1cc76aa1be495b1792'; // storyboard main: the PR #91 merge the PNGs were copied from
const SHA_SET = 'e30bc42a002406127867fa9dcafe97680703cc72aeefccd1955dfb0450e8270b'; // sha256 of the 76 sorted SHA-256s of the storyboard installation manifest at the pin
const PROPOSAL_STATES = '8657f33a50f4079c65a3376871e3c09965baea1fea4db42097e0628a1d213ed6'; // sha256 of the storyboard proposal's states (id, ref, at, if) at the pin
const MAIN = 'fe2e9e6d38532b8d8ca27b351abe03548af1317c';
// Reconciled (docs/114 section 14): storyboard PR #93 (merge a89eb9ba3e0be331605c9abb1a22a23346202f56) gave each record
// its production assetPath and was published from game main 679f889 as integrating all 76; the pending binding is gone.
const RECONCILED = 'a89eb9ba3e0be331605c9abb1a22a23346202f56';
// Inventory continuity enhancement (docs/115; storyboard docs/157): the storyboard merge that activated it (the branch
// head that changed story/ was 8f46803, option B, owner decision 2026-12-12: the acquisition cards gated by their flags
// only; storyboard main 8c1546b3d155afd7ec0f228bc0d9950ea815db58, the merge of PR #94, has the same story/) and its four items.
// Reconciled (docs/115 section 9): storyboard PR #95 (merge e295e85) gave the eight item records their production assetPath
// and was published from game main df7a734 (the merge of game #47) as integrating them; the pending binding is gone. The pin.
const INV_RECONCILED = 'e295e8540a7900fe14b6a5abb931822a1ec30c37';
// The storyboard revision that registered the owner-approved art (register-art.mjs; the conditional reference). It does
// not move with the pin: the provenance records it.
const REGISTERED_AT = '0d98b91aa40a39d0fa7a8199f2195c957527de5d';
// Its owner-approved artwork (2026-12-12; storyboard PR #94 ce0d2dd): eight item images, bound pending integration by
// art/catering.inventory.provenance.json until the reconciliation, and the handle-removed cabinet as the eleventh
// conditional reference.
const INV_PROV = 'art/catering.inventory.provenance.json';
const INV_SHA_SET = '4c1e1527add5f093fca5fe6f7abdf3ec9d5b87cf725580ad7a6cb82708840fe6'; // sha256 of the 8 sorted item SHA-256s of the inventory register at REGISTERED_AT
const HANDLE_REMOVED = { id: 'pressure_cabinet_handle_removed', sha256: 'efd0b92728208771d65762262c47f6a181784adc1079138ec8ea439e4c3a915e', review: 'cc02a53deceb33cbb7ef8111dce2eb2c5ca25148' };
const PROPOSAL_STATES_157 = '86a14856bff82ddb66ceb67a6620a17335690b81617da7cc5adb39a04d2ed3e2'; // the proposal's states at REGISTERED_AT (handle removed bound, handwasher priority narrowed)
const CH6_ITEMS = ['ch6_educational_wooden_ball', 'ch6_concentrated_emergency_dinner', 'ch6_detachable_selector_handle', 'ch6_complimentary_dinner_voucher'];
const KINDS = { scene: 18, 'scene-replace': 26, 'portrait-pose': 6, 'portrait-background': 6, focus: 13, 'death-screen': 7 };
const SIZE = { scene: [314, 206], 'scene-replace': [314, 206], 'death-screen': [314, 206], 'portrait-pose': [564, 278], 'portrait-background': [564, 278], focus: [564, 278] };
const UNBOUND = ['six_second_dinner_expanded', 'six_second_dinner_slumped', 'six_second_dinner_deflated'];
const EXITS5 = { service_gate_exit: 'service_pedestrian_gate', dispatch_gate_exit: 'dispatch_gate', ch5_grounds_towpath_exit: 'canal_towpath', ch5_grounds_service_road: 'service_road' };
const DEPARTURES = { ch6_exit_public_walkway: 'public_walkway', ch6_exit_exhibition_side: 'exhibition_side', ch6_exit_staff_passage: 'staff_passage', ch6_exit_dispatch_road: 'dispatch_road' };
const CAST = { ch6_catering_supervisor: 'CATERING SUPERVISOR', ch6_restroom_attendant: 'RESTROOM ATTENDANT', ch6_diner: 'DINER', ch6_beverage_representative: 'BEVERAGE REPRESENTATIVE',
  ch6_food_presenter: 'FOOD PRESENTER', ch6_digestive_demonstrator: 'DIGESTIVE DEMONSTRATOR', ch6_recording: 'RECORDING', ch6_handwasher: 'HANDWASHER', ch6_banquet_recording: 'RECORDING',
  ch6_food_analyser_recording: 'ANALYSER', ch6_dinner_recording: 'RECORDING', ch6_cooking_recording: 'RECORDING', ch6_stage_attendant: 'ATTENDANT', ch6_scullery_recording: 'RECORDING', ch6_dispatch_recording: 'RECORDING' };
const PROV = J('art/catering.provenance.json');
const COND = J('art/catering.conditional-art.json');
const ART = J('story/artwork.draft.json');
const LOCK = J('story/canon.lock.json');
const CH6 = story.chapters['chapter-06'];
const N = CH6 ? CH6.nodes : {};
const DEATHS = require('../content/death-presentations.generated.js').entries;
// FR59: every state of the maintenance landing, in order, as built.
const LANDING = 'art/scenes/Ch6_at_your_service/scullery/industrial_scullery_maintenance_landing', LANDING_AT = ['ch6_scullery_walkway', 'ch6_pressure_handle_step', 'ch6_pressure_handle_hook', 'ch6_scullery_tray', 'ch6_scullery_tray_success'].map((n) => 'chapter-06:' + n);
const FR59 = [
  { id: 'maintenance_landing', layer: 'replace', path: LANDING + '.png', at: LANDING_AT, if: { notFlag: 'ch6_handwasher_restored', flagIs: ['ch6_pressure_handle_retrieved', false] } },
  { id: 'maintenance_landing_retrieved', layer: 'replace', path: LANDING + '_retrieved.png', at: LANDING_AT, if: { flag: 'ch6_pressure_handle_retrieved', notFlag: 'ch6_handwasher_restored' } },
  { id: 'maintenance_landing_standby', layer: 'replace', path: LANDING + '_standby.png', at: ['chapter-06:ch6_scullery_walkway'], if: { flag: 'ch6_handwasher_restored' } }];

function record(key) {
  const g = key.slice(0, key.indexOf(':')), [id, v] = key.slice(key.indexOf(':') + 1).split('#');
  const r = (ART[g] || {})[id];
  if (!r || !v) return r || null;
  if (v === 'portraitBackground' || (g === 'items' && (v === 'slot' || v === 'inspect'))) return r[v];
  const [k, name] = v.split(':');
  return k === 'states' ? (r.states || []).find((s) => s.id === name) : null;
}
function png(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), depth: buf[24], type: buf[25], interlace: buf[28], trns: buf.includes(Buffer.from('tRNS')) }; }
// The alpha channel of an 8-bit RGBA, non-interlaced PNG (unfiltered rows); null for anything else.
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

// 1. Intake -----------------------------------------------------------------------------------------------------
{
  const g = 'intake', imgs = PROV.images;
  check(g, 'the provenance file records the 76 Chapter 6 records, reconciled (it began as their pending binding)', PROV.schema === 'cyoa-art-provenance-v1' && imgs.length === 76 && /^RECONCILED \(game docs\/114 section 14, 2026-12-10\)/.test(PROV.binding) && /Earlier, PENDING INTEGRATION/.test(PROV.binding));
  const byKind = {}; imgs.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + 1; });
  check(g, 'by kind: 18 scenes, 26 scene states, 6 portraits, 6 conversation backgrounds, 13 Focus, 7 deaths', same(Object.keys(KINDS).sort().map((k) => [k, byKind[k]]), Object.keys(KINDS).sort().map((k) => [k, KINDS[k]])), byKind);
  const shas = [...new Set(imgs.map((i) => i.sha256))].sort();
  check(g, '76 distinct images, exactly the pinned set', shas.length === 76 && sha256(Buffer.from(shas.join('\n'))) === SHA_SET, sha256(Buffer.from(shas.join('\n'))));
  check(g, 'every image was copied from the pinned registration and names its review source commit and bytes', imgs.every((i) => i.registered.revision === REGISTERED && /^assets\/selected\/pending-integration\//.test(i.registered.path)
    && /^[0-9a-f]{40}$/.test(i.source.commit) && /^docs\/chapter-06\/artwork\/review\//.test(i.source.path) && i.source.gitBlob === i.gitBlob));
  for (const i of imgs) {
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    const named = rec && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(String(rec.notes || '')) || [])[1];
    const opaque = i.kind !== 'portrait-pose';
    const alpha = ok && !opaque ? alphaValues(buf) : null;
    check(g, i.key + ': installed byte for byte at its suggested path, native ' + SIZE[i.kind].join('x') + (opaque ? ' opaque' : ' RGBA, binary alpha, no hidden colour'),
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.w === SIZE[i.kind][0] && p.h === SIZE[i.kind][1] && p.depth === 8
      && (opaque ? (p.type === 2 || (p.type === 3 && !p.trns)) : (p.type === 6 && alpha && same(alpha.vals, [0, 255]) && alpha.hidden === 0))
      && rec && rec.status === 'integrated' && rec.assetPath === i.path && rec.suggestedFilename === i.path && named === i.sha256, { path: i.path, rec: rec && rec.status, alpha });
  }
}

// 1b. Inventory enhancement artwork (docs/115) -------------------------------------------------------------------------
{
  const g = 'inventory-art', P = J(INV_PROV), imgs = P.images; // FR60 (docs/121) corrected the voucher close-up: its bytes are checked against the correction
  check(g, 'the inventory provenance records the eight owner-approved item images, reconciled (it began as their pending binding)', P.schema === 'cyoa-art-provenance-v1' && imgs.length === 8
    && /^RECONCILED \(game docs\/115 section 9, 2026-12-13\)/.test(P.binding) && P.binding.includes(INV_RECONCILED) && /Earlier, PENDING INTEGRATION/.test(P.binding)
    && same(imgs.map((i) => i.key).sort(), CH6_ITEMS.flatMap((id) => ['items:' + id + '#inspect', 'items:' + id + '#slot']).sort()));
  const shas = [...new Set(imgs.map((i) => i.sha256))].sort();
  check(g, '8 distinct images, exactly the pinned set', shas.length === 8 && sha256(Buffer.from(shas.join('\n'))) === INV_SHA_SET, sha256(Buffer.from(shas.join('\n'))));
  const byPath = new Map(build.art.map((a) => [a.path, a]));
  check(g, 'each was registered from its inventory review at the enhancement revision', imgs.every((i) => i.registered.revision === REGISTERED_AT && /^assets\/selected\/pending-integration\/items\//.test(i.registered.path) && /^docs\/chapter-06\/artwork\/review\/inventory-157\//.test(i.source.path)));
  for (const i of FR.current(imgs)) {
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    const named = rec && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(String(rec.notes || '')) || [])[1];
    const slot = /#slot$/.test(i.key), alpha = ok && slot ? alphaValues(buf) : null;
    check(g, i.key + ': installed byte for byte at ' + i.path + (slot ? ', 96x96 RGBA, binary alpha, no hidden colour' : ', 565x451 opaque') + '; the record is integrated, assetPath = suggestedFilename = path, its first SHA-256 the bytes',
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.depth === 8
      && (slot ? (p.w === 96 && p.h === 96 && p.type === 6 && alpha && same(alpha.vals, [0, 255]) && alpha.hidden === 0) : (p.w === 565 && p.h === 451 && (p.type === 2 || (p.type === 3 && !p.trns))))
      && rec && rec.status === 'integrated' && rec.assetPath === i.path && rec.suggestedFilename === i.path && named === i.sha256
      && i.source.gitBlob === i.gitBlob, { path: i.path, rec: rec && rec.status, alpha });
    const b = byPath.get(i.path);
    check(g, i.key + ': built from its canonical path, integrated, unbound', b && !b.binding && b.sha256 === i.sha256 && b.status === 'integrated');
  }
  for (const id of CH6_ITEMS) check(g, id + ': the item shows its approved slot and inspect art', story.items[id] && story.items[id].slotArt === 'art/items/Ch6_at_your_service/' + id + '_slot.png' && story.items[id].inspectArt === 'art/items/Ch6_at_your_service/' + id + '_inspect.png');
  check(g, 'the build is the production profile (no DEV PLACEHOLDER art)', story.profile === 'production');
}

// 2. Conditional Focus art ----------------------------------------------------------------------------------------
{
  const g = 'conditional', refs = COND.references;
  const enh = refs.filter((r) => r.id === HANDLE_REMOVED.id), orig = refs.filter((r) => r.id !== HANDLE_REMOVED.id);
  check(g, 'eleven references, all Focus A alternates of Chapter 6 bases: the ten at the pinned registration revision, the handle-removed cabinet at the enhancement revision', COND.schema === 'cyoa-conditional-art-v1' && COND.storyboard.revision === REGISTERED && refs.length === 11 && orig.length === 10
    && refs.every((r) => r.surface === 'focus' && /^catering\//.test(r.base) && ART.focus[r.base] && /^tools\/prologue-art-lab\/assets\/approved\/conditional-production-references\/chapter-06\//.test(r.source.path))
    && orig.every((r) => r.source.revision === REGISTERED));
  check(g, 'the handle-removed cabinet: the owner-approved E06 v01 (review commit ' + HANDLE_REMOVED.review.slice(0, 7) + '), registered at the enhancement revision, a state of the cabinet Focus', enh.length === 1 && enh[0].sha256 === HANDLE_REMOVED.sha256 && enh[0].source.revision === REGISTERED_AT
    && enh[0].source.review.commit === HANDLE_REMOVED.review && enh[0].base === 'catering/industrial_scullery/pressure_cabinet' && enh[0].path === 'art/focus/Ch6_at_your_service/scullery/pressure_cabinet_handle_removed.png' && !enh[0].unbound);
  for (const r of refs) {
    const f = path.join(ROOT, r.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {};
    check(g, r.id + ': byte for byte at ' + r.path + ', 564x278 opaque', ok && sha256(buf) === r.sha256 && gitBlob(buf) === r.gitBlob && p.w === 564 && p.h === 278 && (p.type === 2 || (p.type === 3 && !p.trns)));
  }
  check(g, 'the three six-second-dinner alternates are installed but unbound (PR #91 ruling O-2); the other eight are bound', same(refs.filter((r) => r.unbound).map((r) => r.id).sort(), UNBOUND.slice().sort()) && refs.filter((r) => !r.unbound).length === 8);
  // The states are exactly the storyboard's proposal (game-owned binding of the approved alternates, docs/152 section 4),
  // pinned by its hash at the registration revision (docs/chapter-06/artwork/CH6_CONDITIONAL_ART_PROPOSAL_20261209.json).
  const strip = (st) => Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.map((x) => ({ id: x.id, ref: x.ref, at: x.at, if: x.if }))]));
  check(g, 'the bound states are exactly the storyboard proposal at the enhancement revision (four Focus groups, eight states)', sha256(Buffer.from(JSON.stringify(strip(COND.states)))) === PROPOSAL_STATES_157
    && Object.values(COND.states).reduce((n, l) => n + l.length, 0) === 8);
  // The only binding change since the registration pin: the handle-removed state added and handwasher priority narrowed.
  const undone = JSON.parse(JSON.stringify(COND.states)), cab = 'focus:catering/industrial_scullery/pressure_cabinet';
  undone[cab] = undone[cab].filter((st) => st.id !== HANDLE_REMOVED.id);
  const hp = undone[cab].find((st) => st.id === 'pressure_cabinet_handwasher_priority');
  const narrowed = hp && same(hp.if, { flag: 'ch6_handwasher_restored', notFlag: 'ch6_selector_handle_taken' });
  if (hp) delete hp.if.notFlag;
  check(g, 'undoing the enhancement (drop handle removed, un-narrow handwasher priority) gives exactly the proposal at the registration pin', narrowed && sha256(Buffer.from(JSON.stringify(strip(undone)))) === PROPOSAL_STATES);
}

// 3. Registry and scope -----------------------------------------------------------------------------------------
{
  const g = 'registry', CFG = J('tools/story-sync/config.json'), SET = J('story/runtime-settings.json');
  const all = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09'];
  check(g, 'scope: Prologue + Chapters 1-9 in the allowlist, the lock and the build (Chapter 7 since docs/116, Chapter 8 since docs/117, Chapter 9 since docs/119); nothing unconsumed', same(CFG.chapters, all) && same(LOCK.chapters, all) && same(build.chapters.map((c) => c.id), all) && same(LOCK.notConsumed.chapters, []));
  check(g, 'Chapter 6 keeps its canonical title', (build.chapters.find((c) => c.id === 'chapter-06') || {}).title === 'Chapter 6 — At Your Service' && CH6.title === 'At Your Service');
  // Chapters 7 (docs/116) and 8 (docs/117) add their conditional-art files and move the lock past the reconciliation; their own
  // pending bindings are reconciled too (docs/116 section 14, docs/117 section 13). Chapter 9 (docs/119) adds no conditional-art file; its
  // images are reconciled too (docs/119 section 13).
  check(g, 'no Chapter 6 pending binding remains (the 76 Chapter 6 records reconciled in docs/114 section 14, the eight inventory images in docs/115 section 9, Chapter 7 in docs/116 section 14, Chapter 8 in docs/117 section 13, Chapter 9 in docs/119 section 13); the conditional-art files are listed', !('pendingArtBindings' in SET) && same(SET.conditionalArt, ['art/grand_bellevue.conditional-art.json', 'art/catering.conditional-art.json', 'art/transportation.conditional-art.json', 'art/neighborhood.conditional-art.json', 'art/final_release.conditional-art.json']));
  check(g, '15 Chapter 6 cast display names, each used (6 portrait titles, 9 voices from the text)', same(Object.fromEntries(Object.entries(story.cast).filter(([k]) => /^ch6_/.test(k)).map(([k, v]) => [k, v.name]).sort()), Object.fromEntries(Object.entries(CAST).sort())));
  check(g, 'the six speakers have a portrait over their own conversation background', ['ch6_catering_supervisor', 'ch6_restroom_attendant', 'ch6_diner', 'ch6_beverage_representative', 'ch6_food_presenter', 'ch6_digestive_demonstrator'].every((s) => {
    const p = story.assets.portraits[s]; return p && p.poses.default && Object.keys(p.backgrounds).length === 1 && /^catering\//.test(Object.keys(p.backgrounds)[0]); }));
  const prof = J('tools/story-import/ch06-arrival-profiles.json');
  const readsItems = new Set(); JSON.stringify(N, (k, v) => { if ((k === 'has' || k === 'lacks') && typeof v === 'string') readsItems.add(v); if ((k === 'show' || k === 'use') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach((i) => readsItems.add(i)); return v; });
  // An item Chapter 6 itself gives (docs/115) can never be carried in (option B: no Chapter 6 condition reads it).
  CH6_ITEMS.forEach((i) => readsItems.delete(i));
  check(g, 'the arrival profiles: five arrivals x (itemless, full kit); the kit is exactly the 16 earlier items Chapter 6 reads', prof.profiles.length === 10 && same(prof.kit.slice().sort(), [...readsItems].sort()) && readsItems.size === 16
    && prof.profiles.every((p) => p.inv.length === 0 || same(p.inv, prof.kit)) && same([...new Set(prof.profiles.map((p) => p.flags.ch5_exit_route + '/' + (p.flags.ch5_exit_approach || '')))].sort(), ['canal_towpath/', 'dispatch_gate/', 'service_pedestrian_gate/', 'service_road/launched', 'service_road/walked']));
}

// 4. Build ------------------------------------------------------------------------------------------------------
{
  const g = 'build', byPath = new Map(build.art.map((a) => [a.path, a]));
  for (const i of PROV.images.filter((x) => x.kind !== 'death-screen')) {
    const b = byPath.get(i.path);
    check(g, i.key + ' is built from its canonical path (no binding) at the approved bytes, integrated', b && b.binding === undefined && b.sha256 === i.sha256 && b.status === 'integrated');
  }
  for (const [sid, rec] of Object.entries(ART.scenes).filter(([k]) => /^catering\//.test(k))) {
    const built = (story.assets.sceneStates || {})[sid] || [];
    const want = (rec.states || []).map((st) => Object.assign({ id: st.id, layer: st.layer, path: st.suggestedFilename }, st.selection));
    if (sid === 'catering/industrial_scullery') check(g, 'FR59 (docs/121): the maintenance landing has two exclusive pictures, handle on its shelf until it is taken and an empty shelf after', same(built.filter((st) => /^maintenance_landing/.test(st.id)), FR59));
    check(g, 'scene ' + sid + ': its ' + want.length + ' canonical states are built with their selections (at / if) and approved files', same(built, want), { built, want });
  }
  for (const [sk, list] of Object.entries(COND.states)) {
    const built = (story.assets.artStates || {})[sk];
    check(g, 'conditional ' + sk + ': built exactly as the file states it', built && same(built.map((s) => ({ id: s.id, ref: s.ref, at: s.at, if: s.if, path: s.path })), list.map((s) => ({ id: s.id, ref: s.ref, at: s.at, if: s.if, path: COND.references.find((r) => r.id === s.ref).path }))));
  }
  const d6 = DEATHS.filter((e) => /^chapter-06:/.test(e.id));
  check(g, 'the death runtime has the seven Chapter 6 popups, owner-approved, integrated art at its canonical art/deaths/ path at 314x206 x2', d6.length === 7 && d6.every((e) => {
    const n = e.id.split(':')[1], i = PROV.images.find((x) => x.key === 'deathScreens:' + e.artId);
    return N[n] && N[n].end && e.popupStatus === 'owner-approved' && e.readyForGameplay === true && i && e.art && e.art.path === i.path && e.art.sha256 === i.sha256 && same(e.art.size, [314, 206]) && e.art.scale === 2 && e.art.binding === undefined && e.artStatus === 'integrated';
  }), d6.map((e) => [e.id, e.popupStatus, e.art]));
  check(g, 'the Chapter 6 death screens left build.art (the death runtime shows them, as for Chapters 1, 2, 4 and 5), never story art', PROV.images.filter((x) => x.kind === 'death-screen').every((i) => !byPath.has(i.path))
    && build.art.filter((a) => /^art\/deaths\//.test(a.path) && a.kind !== 'death-screen').length === 0);
}

// 5. Narrative --------------------------------------------------------------------------------------------------
{
  const g = 'narrative', nodes = Object.values(N);
  const cards = nodes.reduce((a, n) => a + n.choices.filter((c) => !c.restart).length, 0);
  const entries = nodes.reduce((a, n) => a + ['show', 'use'].reduce((b, v) => b + Object.keys(n[v] || {}).length, 0), 0);
  const checks = new Set();
  const scan = (v) => { if (Array.isArray(v)) v.forEach(scan); else if (v && typeof v === 'object') { if (v.check && v.check.id) checks.add(v.check.id); Object.values(v).forEach(scan); } };
  scan(N);
  // Chapter 7 (docs/116): the four departures' BEGIN AGAIN became CONTINUE cards (+4).
  check(g, '174 nodes (170 + the four inventory pickups, docs/115), 531 player cards (+26, +4 CONTINUE into Chapter 7), 30 SHOW / USE entries, 18 hidden-d6 check ids', nodes.length === 174 && cards === 531 && entries === 30 && checks.size === 18, { nodes: nodes.length, cards, entries, checks: checks.size });
  const ends = Object.keys(N).filter((id) => N[id].end), deaths = ends.filter((id) => DEATHS.some((e) => e.id === 'chapter-06:' + id));
  check(g, '11 endings: 7 fatal offering only BEGIN AGAIN, 4 surviving offering exactly one CONTINUE into chapter-07 (docs/116)', ends.length === 11 && deaths.length === 7
    && deaths.every((id) => N[id].choices.length === 1 && N[id].choices[0].restart === true)
    && Object.keys(DEPARTURES).every((id) => same(N[id].choices, [{ id: 'continue_to_chapter_07_' + id, kind: 'continue', text: 'CONTINUE', chapter: 'chapter-07' }])));
  check(g, 'no Chapter 6 card or entry leaves the chapter but those four CONTINUE cards', (JSON.stringify(N).match(/"chapter":/g) || []).length === 4);
  check(g, 'the four surviving departures record ch6_exit_route', Object.entries(DEPARTURES).every(([id, r]) => N[id] && N[id].end && !deaths.includes(id) && same(N[id].effects && N[id].effects.set && N[id].effects.set.ch6_exit_route, r)));
  check(g, 'Chapter 6 opens at ch6_arrival with five arrival variants keyed to ch5_exit_route / ch5_exit_approach', CH6.start === 'ch6_arrival' && Array.isArray(N.ch6_arrival.text) && N.ch6_arrival.text.filter((r) => r && r.if).length === 5);
}

// 6. Chapters 0-5 against game main --------------------------------------------------------------------------------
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
    const earlier = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04'];
    check(g, 'Prologue and Chapters 1-4: every node identical to game main', earlier.every((c) => same(storyBefore.chapters[c], main.chapters[c])));
    const c5 = JSON.parse(JSON.stringify(storyBefore.chapters['chapter-05']));
    const changed = Object.keys(c5.nodes).filter((id) => !same(c5.nodes[id], main.chapters['chapter-05'].nodes[id]));
    check(g, 'Chapter 5: only the four surviving endings changed', same(changed.sort(), Object.keys(EXITS5).sort()), changed);
    for (const id of Object.keys(EXITS5)) {
      const was = main.chapters['chapter-05'].nodes[id], now = c5.nodes[id];
      const a = Object.assign({}, now, { choices: null }), b = Object.assign({}, was, { choices: null });
      check(g, 'Chapter 5 ' + id + ': its one BEGIN AGAIN became exactly one CONTINUE into chapter-06; narration and effects unchanged', same(a, b)
        && was.choices.length === 1 && was.choices[0].restart === true && same(now.choices, [{ id: 'continue_to_chapter_06_' + id, kind: 'continue', text: 'CONTINUE', chapter: 'chapter-06' }]));
    }
    // Chapter 7's and Chapter 8's own assets, items, flags and voices (transportation/*, ch7_*, docs/116; neighborhood/*, ch8_*,
    // docs/117) are left out the same way; so are Chapter 9's assets and flags (home/*, ch9_*, docs/119; it has no item or voice).
    const keepAssets = (st) => { const a = JSON.parse(JSON.stringify(st.assets)); const drop = (o) => Object.keys(o || {}).forEach((k) => { if (/^catering\/|^ch6_|catering|^transportation\/|^ch7_|transportation|neighborhood\/|^home\//.test(k)) delete o[k]; }); ['scenes', 'portraits', 'focus', 'sceneStates', 'artStates'].forEach((k) => drop(a[k])); return a; };
    check(g, 'every earlier asset (scenes, states, portraits, Focus, conditional art) is unchanged; Chapter 6 only adds its own', same(keepAssets(storyBefore), keepAssets(main)));
    // Chapter 7's items and the legacy items its tally names, built name-only as `unobtainable` (owner ruling 3, docs/116).
    const ch7Item = (k) => /^ch[78]_/.test(k) || storyBefore.items[k].unobtainable === true;
    const earlierItems = Object.fromEntries(Object.entries(storyBefore.items).filter(([k]) => !CH6_ITEMS.includes(k) && !ch7Item(k)));
    check(g, 'earlier items unchanged; Chapter 6 adds exactly its four collectibles (docs/115); initial flags only gain Chapter 6\'s (and Chapter 7\'s, 8\'s and 9\'s)', same(earlierItems, main.items) && same(Object.keys(storyBefore.items).filter((k) => !main.items[k] && !ch7Item(k)).sort(), CH6_ITEMS.slice().sort()) && Object.keys(main.initialState.flags).every((f) => storyBefore.initialState.flags[f] === main.initialState.flags[f])
      && Object.keys(storyBefore.initialState.flags).filter((f) => !(f in main.initialState.flags)).every((f) => /^ch[6789]_/.test(f)));
    check(g, 'the earlier cast is unchanged; Chapter 6 only adds its 15 voices (Chapter 7 its own)', Object.keys(main.cast).every((k) => same(main.cast[k], storyBefore.cast[k])) && Object.keys(storyBefore.cast).filter((k) => !main.cast[k] && !/^ch7_/.test(k)).length === 15);
  }
}

// Review starts (real playthroughs, tools/review/build-review-starts.js).
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
check('bridge', 'the review starts are built for this content', box.REVIEW_STARTS.version === story.version);
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m; };

// 7. Bridge -----------------------------------------------------------------------------------------------------
{
  const g = 'bridge';
  const arrival = N.ch6_arrival.text, shared = arrival.filter((r) => typeof r === 'string');
  const para = (r) => r.desc;
  const ENDS = [['ch5-end-service-gate', 'service_gate_exit', ['flagIs', 'ch5_exit_route', 'service_pedestrian_gate']], ['ch5-end-dispatch-gate', 'dispatch_gate_exit', ['flagIs', 'ch5_exit_route', 'dispatch_gate']],
    ['ch5-end-towpath', 'ch5_grounds_towpath_exit', ['flagIs', 'ch5_exit_route', 'canal_towpath']], ['ch5-end-road-launched', 'ch5_grounds_service_road', ['flagIs', 'ch5_exit_approach', 'launched']],
    ['ch5-end-road-walked', 'ch5_grounds_service_road', ['flagIs', 'ch5_exit_approach', 'walked']]];
  for (const [sid, node, [k, f, v]] of ENDS) {
    check(g, sid + ': a real playthrough stands on ' + node, !!START[sid] && START[sid].node === 'chapter-05:' + node);
    if (!START[sid]) continue;
    const s0 = restore(sid).state, view = Rules.view(story, s0);
    check(g, sid + ': one CONTINUE card, nothing else', view.cards.length === 1 && view.cards[0].kind === 'continue' && view.cards[0].text === 'CONTINUE' && view.cards[0].id === 'continue_to_chapter_06_' + node);
    const r = Rules.step(story, s0, { choice: view.cards[0].id }), s1 = r.state;
    check(g, sid + ': enters Chapter 6 at ch6_arrival', s1.chapter === 'chapter-06' && s1.node === 'ch6_arrival' && r.events.some((e) => e.t === 'chapter'));
    check(g, sid + ': inventory, item marks, flags, checks and seed carried unchanged; ' + f + ' = ' + v,
      same(s1.inventory, s0.inventory) && same(s1.items, s0.items) && same(s1.flags, s0.flags) && same(s1.checks, s0.checks) && s1.seed === s0.seed && s1.flags[f] === v);
    const shown = s1.transcript.slice(s0.transcript.length).filter((e) => e.src === 'text' && e.node === 'ch6_arrival').map((e) => e.runs.map((x) => x.text).join(' ')).filter((p) => p !== '');
    const mine = para(arrival.find((r) => r && r.if && r.if.flagIs && r.if.flagIs[0] === f && r.if.flagIs[1] === v));
    const others = arrival.filter((r) => r && r.if && para(r) !== mine).map(para);
    // The engine joins consecutive runs into one paragraph unless the text starts a new one (docs/72 section 2.3): the
    // authored arrival sentence opens the first shared paragraph. Exactly this arrival's words, once; no other arrival's.
    const sharedParas = shared.join('\n').split('\n').filter((p) => p !== ''); // every newline starts a paragraph (toParas)
    const want = [mine + ' ' + sharedParas[0]].concat(sharedParas.slice(1));
    check(g, sid + ': the opening is exactly its own arrival sentence (opening the first shared paragraph) and the shared opening, each once',
      same(shown, want) && others.every((p) => !shown.some((x) => x.indexOf(p) !== -1)), shown.slice(0, 3));
  }
  const fatal5 = Object.entries(story.chapters['chapter-05'].nodes).filter(([, n]) => n.end && n.choices.every((c) => c.restart)).map(([id]) => id);
  check(g, 'no fatal Chapter 5 ending leads into Chapter 6 (the twelve keep BEGIN AGAIN); only the four surviving endings leave', fatal5.length === 12
    && same(Object.entries(story.chapters['chapter-05'].nodes).filter(([, n]) => n.choices.some((c) => c.chapter)).map(([id]) => id).sort(), Object.keys(EXITS5).sort()));
}

// 8. Engine (owner rulings 2026-12-09) ------------------------------------------------------------------------------
{
  const g = 'engine';
  // The ruling's seven cases: a silent SHOW on a narrative / Focus A node (six), a silent USE in a dialogue node (one).
  const RULING = [];
  for (const [id, n] of Object.entries(N)) for (const verb of ['show', 'use']) for (const [item, e] of Object.entries(n[verb] || {})) {
    if (e.kind === 'action' && e.say === undefined && ((verb === 'show' && n.mode !== 'dialogue') || (verb === 'use' && n.mode === 'dialogue'))) RULING.push(verb + ':' + item + '@' + id);
  }
  const gestures = Object.keys(START).filter((k) => /^ch6-(show|use)-/.test(k));
  const covered = gestures.map((k) => { const sn = START[k].node.split(':')[1], i = START[k].next; return i.verb + ':' + i.item + '@' + sn; });
  check(g, 'the ruling covers exactly seven authored gestures (six SHOW off dialogue nodes, one USE in a dialogue node), each with a real playthrough', RULING.length === 7
    && RULING.filter((x) => /^show:/.test(x)).length === 6 && RULING.every((x) => covered.includes(x)), { RULING, covered });
  for (const k of gestures) {
    const st = restore(k).state, inp = START[k].next, n = N[st.node], e = n[inp.verb][inp.item];
    const r = Rules.step(story, st, inp);
    check(g, k + ': ' + inp.verb.toUpperCase() + ' ' + inp.item + ' at a ' + n.mode + ' node echoes nothing and goes to ' + e.to, st.inventory.includes(inp.item) && !r.events.some((x) => x.t === 'echo') && r.state.node === e.to && e.kind === 'action' && e.say === undefined
      && (!RULING.includes(inp.verb + ':' + inp.item + '@' + st.node) || (inp.verb === 'use' ? n.mode === 'dialogue' : n.mode !== 'dialogue')));
  }
  const FB = require('../js/glyph-fallback.js');
  check(g, "glyph fallback: '·' draws as '-'; no approved face has it (no font art changed)", FB['·'] === '-' && !JSON.parse(fs.readFileSync(path.join(ROOT, 'art/ui/sprites/fonts/locked_pixel_font_atlas.json'))).mapping['·']);
  const uses = [];
  Object.entries(story.chapters).forEach(([ch, c]) => Object.entries(c.nodes).forEach(([id, n]) => { if (JSON.stringify(n).includes('·')) uses.push(ch + ':' + id); }));
  check(g, "the only text using '·' is the Chapter 6 facilities sign (the fallback's whole scope)", same(uses, ['chapter-06:ch6_arrival']), uses);
}

// 9. Deaths, RETRY, CHECKPOINT ------------------------------------------------------------------------------------
{
  const g = 'deaths';
  const text = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().text);
  const undrawable = DEATHS.flatMap((e) => [e.title, e.subtitle || ''].concat(e.body).join('').split('').filter((ch) => ch !== ' ' && !text.has(ch)).map((ch) => e.id + ' ' + JSON.stringify(ch)));
  check(g, 'every death popup\'s title, subtitle and body draws in the baked faces (with the shared fallback)', undrawable.length === 0, undrawable.slice(0, 5));
  const fatal = Object.keys(START).filter((k) => /^ch6-fatal-/.test(k));
  check(g, 'seven real playthroughs, one per fatal ending', fatal.length === 7);
  for (const k of fatal) {
    const m = restore(k), s0 = m.state, inp = START[k].next, r = Rules.step(story, s0, inp), s1 = r.state, n = N[s1.node];
    const entry = DEATHS.find((e) => e.id === 'chapter-06:' + s1.node);
    check(g, k + ': the deciding input ends at a fatal node with its canonical popup', n && n.end && !!entry && Rules.endCause(story, s1) !== undefined);
    const pts = Rules.trackPoints(story, m.points, s0, inp, r);
    const retry = pts && pts.retry && Rules.restoreFrom(story, s1, pts, 'retry');
    const cp = pts && pts.checkpoint && Rules.restoreFrom(story, s1, pts, 'checkpoint');
    check(g, k + ': RETRY restores the deciding state in a new attempt; CHECKPOINT restores the Chapter 6 entry',
      retry && retry.ok !== false && (retry.state || retry).node === s0.node && ((retry.state || retry).attempt || 0) >= 1
      && cp && (cp.state || cp).chapter === 'chapter-06' && (cp.state || cp).node === 'ch6_arrival', { retry: retry && (retry.state || retry).node, cp: cp && (cp.state || cp).node });
  }
}

// 10. Walk policy (owner ruling 2026-12-09) ------------------------------------------------------------------------
{
  const g = 'walk', imp = fs.readFileSync(path.join(ROOT, 'tools/story-import/import.js'), 'utf8');
  check(g, 'the importer walks Chapter 6 behind a second barrier, as a witness chapter with 60 seeded playthroughs per entry and the arrival profiles',
    /witness \? \['chapter-05', 'chapter-06'\]/.test(imp) && /CH06_WITNESS = \{ chapters: \['chapter-06'\], playthroughs: 60 \}/.test(imp) && /CH07_WITNESS = \{ chapters: \['chapter-06', 'chapter-07'\], playthroughs: 60 \}/.test(imp)
    && /barrierEntries: ch05Entries\(story\)\.concat\(ch06Entries\(story\), ch07Entries\(story\), ch08Entries\(story\), ch09Entries\(story\)\)/.test(imp));
  const w = build.stats && build.stats.witness;
  check(g, 'the build was validated by that walk: 10 chapters, 64 endings (Chapter 9 since docs/119), Chapters 6 and 7 witnessed, both proofs hold for each (docs/116)', build.stats && build.stats.chapters === 10 && build.stats.endingsReached === 64
    && w && same(w.chapters, ['chapter-06', 'chapter-07']) && w.proofs.length === 2 && w.proofs[1].nodes === 181 && w.proofs[1].noDeadEnd && w.proofs[1].canFinish && w.proofs[0].nodes === 174 && w.proofs[0].noDeadEnd && w.proofs[0].canFinish && w.playthroughs > 0 && /every combination/.test(w.notProven), build.stats);
}

// 11. Saves from game main ----------------------------------------------------------------------------------------
{
  const g = 'saves', FIX = 'game/qa/fixtures/ch06_save_compat/', idx = J(FIX + 'index.json');
  check(g, 'the fixtures are all 81 review-start saves of game main ' + MAIN.slice(0, 7), idx.main === MAIN && Object.keys(idx.saves).length === 81);
  for (const [k, v] of Object.entries(idx.saves)) {
    const raw = fs.readFileSync(path.join(ROOT, FIX + v.file), 'utf8').trim(), was = JSON.parse(raw), m = Rules.migrate(story, raw);
    const ws = was.state, ns = m.ok && m.state;
    check(g, 'a real save from game main (' + k + ' at ' + v.node + ') migrates into this build at the same node with its inventory, marks, flags and checks',
      m.ok && ns.chapter + ':' + ns.node === v.node && was.version !== story.version && same(ns.inventory, ws.inventory) && same(ns.items, ws.items)
      && Object.keys(ws.flags).every((f) => same(ns.flags[f], ws.flags[f])) && same(Object.keys(ns.checks).sort(), Object.keys(ws.checks).sort()), m.reason);
  }
}

const failed = results.filter((r) => !r.ok);
const by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch06_results.json'), JSON.stringify({ schema: 'cyoa-ch06-validation-v1', storyboard: LOCK.revision, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 6 validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
