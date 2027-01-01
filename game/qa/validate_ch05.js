#!/usr/bin/env node
// Chapter 5 - Park Security gameplay integration (docs/109). Node only.
//
//   intake      the 83 approved Chapter 5 art records (66 distinct PNGs, 17 intentional reuses) installed byte for byte:
//               art/security_park.provenance.json against the files (SHA-256, git blob, size, native dimensions, colour
//               type), the canonical records (approved / reused, no assetPath yet, suggestedFilename = path, first SHA-256
//               of the notes = the bytes) and the pinned registration revision; every reuse has exactly its anchor's bytes
//   registry    scope (Prologue + Chapters 1-5, nothing unconsumed), the pinned projection, the pending binding, the
//               acceptance-profile copy
//   build       every record reaches the build at its path through the pending binding; the boathouse aftermath state is
//               selected only at ch5_boathouse_collapse_aftermath (B31); the twelve deaths reach the runtime at 314x206 x2
//   narrative   counts (181 nodes, 294 cards, 4 contextual SHOW / USE, 24 check ids, 12 deaths, 4 surviving exits),
//               Nate's rulings in force (six cards and two runs removed, ch5_rest_lens flag on leaving, ch5_bin_inspect
//               runs), surviving exits terminal with ch5_exit_route, no Chapter 6
//   bridge      the three Chapter 4 park exits on real playthroughs: one CONTINUE into ch5_park_edge, state carried
//               unchanged, ch4_exit_route kept, exactly that route's arrival paragraph and the shared opening once
//   engine      the silent SHOW gesture (no echo), the self-quoted spoken card (and its refusals), the glyph fallback scope
//   deaths      each of the twelve fatal endings on a real playthrough: its popup, RETRY and CHECKPOINT restore points
//   walk        the importer's Chapter 5 walk policy (Nate's ruling 2026-12-04): barrier + genuine entries + the eight
//               acceptance profiles; what it does not prove is reported (docs/109 section 5)
//   saves       real saves written by game main 832c6af migrate into this build at the same node
// Writes game/qa/ch05_results.json. Exit code 1 on any failure.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const FR = require('./final_release.js'); // the approved final release corrections (docs/121): FR51-FR54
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
const REGISTERED = '2f1627aa82b7650b685b9c94625e467e78fe48b7'; // storyboard integration commit the PNGs were copied from (selections unchanged since)
const SHA_SET = '89e7692b830a0609dc0e6aeeff6e1b96febe5835f3d1d070a9e9c2194a61b6d5'; // sha256 of the 66 sorted distinct SHA-256 values
const PROFILES_SHA = '2fd7cdcfbfea2b6d0fa33a6879753dcad2304dd12809ddc4dea5509e81a238cb'; // storyboard qa-fixtures/ch5-acceptance.json at the pin
const MAIN = '832c6af760100b37f61143cf6592036252de8df1';
// Reconciled (docs/109 section 10): the storyboard gave each record its production assetPath (step A) and game main
// 1e6d5d2 was published as integrating them; reuses stay reused. The pending binding is gone.
const STATUS = (i) => (i.reuse ? 'reused' : 'integrated');
const KINDS = { scene: 56, 'scene-replace': 1, 'portrait-pose': 2, 'portrait-background': 2, 'item-slot': 5, 'item-inspect': 5, 'death-screen': 12 };
const SIZE = { scene: [314, 206], 'scene-replace': [314, 206], 'death-screen': [314, 206], 'portrait-pose': [564, 278], 'portrait-background': [564, 278], 'item-slot': [96, 96], 'item-inspect': [565, 451] };
const CH5_ITEMS = ['park_maintenance_cloth', 'park_teaspoon', 'park_boathook', 'broken_property_bits', 'ch5_foam_release_cartridge'];
const EXITS = { hotel_service_park_exit: 'service_loading_dock', hotel_bridal_corridor_park_exit: 'bridal_corridor_departure', hotel_bridal_lavatory_park_exit: 'bridal_lavatory_departure' };
const SURVIVING = { service_gate_exit: 'service_pedestrian_gate', dispatch_gate_exit: 'dispatch_gate', ch5_grounds_towpath_exit: 'canal_towpath', ch5_grounds_service_road: 'service_road' };
const PROV = J('art/security_park.provenance.json');
const ART = J('story/artwork.draft.json');
const LOCK = J('story/canon.lock.json');
const CH5 = story.chapters['chapter-05'];
const N = CH5 ? CH5.nodes : {};

// The game's record-key grammar (tools/story-sync/sync.js recordAt).
function record(key) {
  const g = key.slice(0, key.indexOf(':')), [id, v] = key.slice(key.indexOf(':') + 1).split('#');
  const r = (ART[g] || {})[id];
  if (!r || !v) return r || null;
  if (v === 'slot' || v === 'inspect' || v === 'portraitBackground') return r[v];
  const [k, name] = v.split(':');
  return k === 'states' ? (r.states || []).find((s) => s.id === name) : null;
}
function png(buf) { return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), depth: buf[24], type: buf[25], trns: buf.includes(Buffer.from('tRNS')) }; }

// 1. Intake -----------------------------------------------------------------------------------------------------
{
  const g = 'intake', imgs = PROV.images;
  check(g, 'the provenance file records 83 records, reconciled (it began as their pending binding)', PROV.schema === 'cyoa-art-provenance-v1' && imgs.length === 83 && /^RECONCILED \(game docs\/109 section 10, 2026-12-05\)/.test(PROV.binding) && /Earlier, PENDING INTEGRATION/.test(PROV.binding));
  const byKind = {}; imgs.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + 1; });
  check(g, 'by kind: 56 scenes, 1 scene state, 2 portraits, 2 conversation backgrounds, 5 slots, 5 inspections, 12 deaths', same(Object.keys(KINDS).sort().map((k) => [k, byKind[k]]), Object.keys(KINDS).sort().map((k) => [k, KINDS[k]])), byKind);
  const shas = [...new Set(imgs.map((i) => i.sha256))].sort();
  check(g, '66 distinct images, exactly the pinned set', shas.length === 66 && sha256(Buffer.from(shas.join('\n'))) === SHA_SET);
  check(g, 'every image was copied from the pinned registration and has an immutable review source commit', imgs.every((i) => i.registered.revision === REGISTERED && /^[0-9a-f]{40}$/.test(i.source.commit) && /^docs\/chapter-05\/art-review\//.test(i.source.path) && i.source.gitBlob === i.gitBlob));
  const reuses = imgs.filter((i) => i.reuse);
  check(g, '17 intentional reuses as approved, each exactly its anchor\'s bytes, anchors integrated; 13 still reused, the four corrected ones (FR51-FR54, docs/121) now integrated with a picture of their own', reuses.length === 17 && reuses.every((i) => { const a = imgs.find((x) => x.key === i.reuse); return a && !a.reuse && a.sha256 === i.sha256 && record(a.key).status === 'integrated' && record(i.key).status === (FR.byPath.has(i.path) ? 'integrated' : 'reused'); }) && same(reuses.filter((i) => FR.byPath.has(i.path)).map((i) => FR.byPath.get(i.path).issue).sort(), ['FR51', 'FR52', 'FR53', 'FR54']));
  check(g, 'the 17 reuses are scenes; distinct anchors 39 + 1 state + 26 others = 66', reuses.every((i) => i.kind === 'scene') && new Set(imgs.filter((i) => i.kind === 'scene' && !i.reuse).map((i) => i.sha256)).size === 39);
  for (const i of FR.current(imgs)) {
    const f = path.join(ROOT, i.path), ok = fs.existsSync(f), buf = ok ? fs.readFileSync(f) : Buffer.alloc(0), p = ok ? png(buf) : {}, rec = record(i.key);
    const named = rec && (/SHA-256[^0-9a-f]{0,3}([0-9a-f]{64})/.exec(String(rec.notes || '')) || [])[1];
    const opaque = SIZE[i.kind] && !['portrait-pose', 'item-slot'].includes(i.kind);
    check(g, i.key + ': installed byte for byte at its suggested path, native ' + (SIZE[i.kind] || []).join('x') + (opaque ? ' opaque' : ' RGBA'),
      ok && sha256(buf) === i.sha256 && gitBlob(buf) === i.gitBlob && buf.length === i.bytes && p.w === SIZE[i.kind][0] && p.h === SIZE[i.kind][1] && p.depth === 8
      && (opaque ? (p.type === 2 || (p.type === 3 && !p.trns)) : p.type === 6)
      && rec && rec.status === STATUS(i) && rec.assetPath === i.path && rec.suggestedFilename === i.path && named === i.sha256, { path: i.path, rec: rec && rec.status });
  }
}

// 2. Registry and scope -----------------------------------------------------------------------------------------
{
  const g = 'registry', CFG = J('tools/story-sync/config.json'), SET = J('story/runtime-settings.json');
  // Chapter 6 is consumed since docs/114 (validate_ch06.js).
  const all = ['prologue-00', 'chapter-01', 'chapter-02', 'chapter-03', 'chapter-04', 'chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09'];
  check(g, 'scope: Prologue + Chapters 1-9 in the allowlist, the lock and the build (Chapter 6 since docs/114, Chapter 7 since docs/116, Chapter 8 since docs/117, Chapter 9 since docs/119); nothing unconsumed', same(CFG.chapters, all) && same(LOCK.chapters, all) && same(build.chapters.map((c) => c.id), all) && same(LOCK.notConsumed.chapters, []));
  check(g, 'Chapter 5 uses Nate-approved final title, without a provisional note', (build.chapters.find((c) => c.id === 'chapter-05') || {}).title === 'Chapter 5 — For Your Protection' && CH5.title === 'For Your Protection');
  // The Chapter 6 inventory enhancement's pending binding (docs/115: exactly its eight item images, none of Chapter 5's) is
  // reconciled too (docs/115 section 9).
  const INV = J('art/catering.inventory.provenance.json');
  check(g, 'no Chapter 5 image is bound pending integration (Chapter 5 reconciled; Chapter 6 too since docs/114 section 14, and its inventory enhancement\'s eight items:ch6_* images since docs/115 section 9; Chapters 7, 8 and 9 too: no pending binding remains)',
    // Chapter 7 (docs/116 section 14) and Chapter 8 (docs/117 section 13) are reconciled too; their files name none of these images. Nor does Chapter 9's (docs/119).
    !('pendingArtBindings' in SET) && J('art/home.provenance.json').images.every((i) => !PROV.images.some((x) => x.path === i.path) && !INV.images.some((x) => x.path === i.path)) && J('art/neighborhood.provenance.json').images.every((i) => !PROV.images.some((x) => x.path === i.path) && !INV.images.some((x) => x.path === i.path)) && J('art/transportation.provenance.json').images.every((i) => !PROV.images.some((x) => x.path === i.path) && !INV.images.some((x) => x.path === i.path))
    && INV.images.length === 8 && INV.images.every((i) => /^items:ch6_[a-z_]+#(slot|inspect)$/.test(i.key) && !PROV.images.some((x) => x.path === i.path))
    && J('art/catering.provenance.json').images.every((i) => !PROV.images.some((x) => x.path === i.path)));
  check(g, 'the five Chapter 5 items are consumed (none left unconsumed)', CH5_ITEMS.every((i) => story.items[i]) && CH5_ITEMS.every((i) => !LOCK.notConsumed.items.includes(i)));
  check(g, 'the acceptance-profile copy is the storyboard fixture at the pin byte for byte (8 profiles)', sha256(fs.readFileSync(path.join(ROOT, 'tools/story-import/ch05-acceptance-profiles.json'))) === PROFILES_SHA
    && J('tools/story-import/ch05-acceptance-profiles.json').profiles.length === 8);
  check(g, '16 Chapter 5 cast display names, each used', Object.keys(story.cast).filter((k) => /^park_/.test(k)).length === 16);
}

// 3. Build ------------------------------------------------------------------------------------------------------
{
  const g = 'build', byPath = new Map(build.art.map((a) => [a.path, a]));
  for (const i of FR.current(PROV.images).filter((x) => x.kind !== 'death-screen')) {
    const b = byPath.get(i.path);
    check(g, i.key + ' is built from its canonical path (no binding) at the approved bytes, ' + STATUS(i), b && b.binding === undefined && b.sha256 === i.sha256 && b.status === STATUS(i));
  }
  const ss = (story.assets.sceneStates || {})['security_park/boathouse_restroom'];
  check(g, 'B31: the collapse aftermath replaces the intact cubicle only at ch5_boathouse_collapse_aftermath', same(ss, [{ id: 'collapse_aftermath', layer: 'replace', path: 'art/scenes/Ch5_for_your_protection/boathouse/boathouse_restroom_collapse_aftermath.png', at: ['chapter-05:ch5_boathouse_collapse_aftermath'] }]), ss);
  check(g, 'B31: the far landing and the impact show the intact cubicle (no state there)', ['ch5_boathouse_far_landing', 'ch5_boathouse_toilet_collapse'].every((n) => N[n].scene === 'security_park/boathouse_restroom') && N.ch5_boathouse_collapse_aftermath.scene === 'security_park/boathouse_restroom');
  check(g, 'B31: the impact is narrated before the aftermath node (CONTINUE between them)', N.ch5_boathouse_toilet_collapse.choices.length === 1 && N.ch5_boathouse_toilet_collapse.choices[0].to === 'ch5_boathouse_collapse_aftermath');
  check(g, 'the two speakers have their portraits over their own conversation backgrounds', story.assets.portraits.park_keeper && story.assets.portraits.park_representative
    && Object.keys(story.assets.portraits.park_keeper.backgrounds).join() === 'security_park/keeper_hut' && Object.keys(story.assets.portraits.park_representative.backgrounds).join() === 'security_park/pavilion_stand');
  const DEATHS = require('../content/death-presentations.generated.js').entries.filter((e) => /^chapter-05:/.test(e.id));
  check(g, 'the death screens left build.art (the death runtime shows them, as for Chapters 1, 2 and 4)', PROV.images.filter((x) => x.kind === 'death-screen').every((i) => !byPath.has(i.path)));
  check(g, 'the death runtime has the twelve Chapter 5 popups, owner-approved, integrated art at its canonical art/deaths/ path at 314x206 x2', DEATHS.length === 12 && DEATHS.every((e) => {
    const n = e.id.split(':')[1], i = PROV.images.find((x) => x.key === 'deathScreens:' + e.artId);
    return N[n] && N[n].end && e.popupStatus === 'owner-approved' && e.readyForGameplay && i && e.art.path === i.path && e.art.sha256 === i.sha256 && same(e.art.size, [314, 206]) && e.art.scale === 2 && e.art.binding === undefined && e.artStatus === 'integrated';
  }));
}

// 4. Narrative --------------------------------------------------------------------------------------------------
{
  const g = 'narrative', nodes = Object.values(N);
  // Player cards: not BEGIN AGAIN and not the four hand-off CONTINUEs that replaced BEGIN AGAIN (docs/114).
  const cards = nodes.reduce((a, n) => a + n.choices.filter((c) => !c.restart && !c.chapter).length, 0);
  const entries = nodes.reduce((a, n) => a + ['show', 'use'].reduce((b, v) => b + Object.keys(n[v] || {}).length, 0), 0);
  const checks = new Set();
  const scan = (v) => { if (Array.isArray(v)) v.forEach(scan); else if (v && typeof v === 'object') { if (v.check && v.check.id) checks.add(v.check.id); Object.values(v).forEach(scan); } };
  scan(N);
  check(g, '181 nodes, 296 player cards (300 less the six removed, plus the two GO BACK AND EXAMINE THE BIN of docs/122), 4 contextual SHOW / USE, 24 hidden-d6 check ids', nodes.length === 181 && cards === 296 && entries === 4 && checks.size === 24, { nodes: nodes.length, cards, entries, checks: checks.size });
  const deaths = Object.keys(N).filter((id) => N[id].end && require('../content/death-presentations.generated.js').entries.some((e) => e.id === 'chapter-05:' + id));
  // docs/114: the four surviving endings hand off with one CONTINUE into Chapter 6 (validate_ch06.js proves the bridge); the
  // twelve fatal endings keep BEGIN AGAIN only.
  check(g, '16 endings: 12 fatal offering only BEGIN AGAIN, 4 surviving offering only the CONTINUE into Chapter 6', Object.keys(N).filter((id) => N[id].end).length === 16 && deaths.length === 12
    && deaths.every((id) => N[id].choices.length === 1 && N[id].choices[0].restart === true)
    && Object.keys(SURVIVING).every((id) => same(N[id].choices, [{ id: 'continue_to_chapter_06_' + id, kind: 'continue', text: 'CONTINUE', chapter: 'chapter-06' }])));
  check(g, 'the four surviving exits record ch5_exit_route (the service road also ch5_exit_approach on its way in)', Object.entries(SURVIVING).every(([id, route]) => N[id] && N[id].end && !deaths.includes(id) && same(N[id].effects && N[id].effects.set && N[id].effects.set.ch5_exit_route, route)));
  check(g, 'ruling: the six never-available cards are gone', !N.ch5_open_squirrels.choices.some((c) => c.id === 'inspect_squirrels') && !N.ch5_pav_hat_fail.choices.some((c) => c.id === 'fold_hat')
    && !N.ch5_pav_hat_empty_hand.choices.some((c) => c.id === 'empty_hand') && !N.ch5_pav_rep_refusal.choices.some((c) => c.id === 'switch_off')
    && !N.ch5_property_station.choices.some((c) => /_waiting$/.test(c.id)));
  check(g, 'ruling: the two never-shown parcel runs are gone', !/still waiting in the delivery hatch|hatch stands empty/.test(JSON.stringify(N.ch5_property_station.text)));
  check(g, 'ruling: ch5_rest_lens sets its flag on leaving, not on arrival', !N.ch5_rest_lens.effects && N.ch5_rest_lens.choices.every((c) => JSON.stringify(c.effects).includes('"ch5_sensor_service_failover_known":true')));
  check(g, 'ch5_bin_inspect: the plaque and tray lines are conditional runs (four, words unchanged)', Array.isArray(N.ch5_bin_inspect.text) && N.ch5_bin_inspect.text.length === 4 && N.ch5_bin_inspect.text.every((r) => r.desc && r.if));
  check(g, 'the opening: three route variants and the unconditional fallback, the shared paragraphs in each', Array.isArray(N.ch5_park_edge.text) && N.ch5_park_edge.text.length === 4
    && N.ch5_park_edge.text.slice(0, 3).map((v) => v.if.flagIs[1]).join() === Object.values(EXITS).join() && !N.ch5_park_edge.text[3].if
    && N.ch5_park_edge.text.every((v) => v.text.indexOf('You cross the courtyard. Beyond the path') !== -1));
}

// Review starts (real playthroughs, tools/review/build-review-starts.js).
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
check('bridge', 'the review starts are built for this content', box.REVIEW_STARTS.version === story.version);
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m; };

// 5. Bridge -----------------------------------------------------------------------------------------------------
{
  const g = 'bridge';
  const routeFirst = N.ch5_park_edge.text.slice(0, 3).map((v) => v.text.split('\n\n')[0]);
  const shared = N.ch5_park_edge.text[3].text.split('\n\n');
  for (const [node, route] of Object.entries(EXITS)) {
    const sid = Object.keys(START).find((k) => START[k].node === 'chapter-04:' + node);
    check(g, node + ': a real playthrough stands on it', !!sid);
    if (!sid) continue;
    const s0 = restore(sid).state, v = Rules.view(story, s0);
    check(g, node + ': one CONTINUE card, nothing else', v.cards.length === 1 && v.cards[0].kind === 'continue' && v.cards[0].text === 'CONTINUE');
    const r = Rules.step(story, s0, { choice: v.cards[0].id }), s1 = r.state;
    check(g, node + ': enters Chapter 5 at ch5_park_edge', s1.chapter === 'chapter-05' && s1.node === 'ch5_park_edge' && r.events.some((e) => e.t === 'chapter'));
    check(g, node + ': inventory, item marks, flags, checks and seed carried unchanged; ch4_exit_route = ' + route,
      same(s1.inventory, s0.inventory) && same(s1.items, s0.items) && same(s1.flags, s0.flags) && same(s1.checks, s0.checks) && s1.seed === s0.seed && s1.flags.ch4_exit_route === route);
    const shown = s1.transcript.slice(s0.transcript.length).filter((e) => e.src === 'text' && e.node === 'ch5_park_edge').map((e) => e.runs.map((x) => x.text).join(' ')).filter((p) => p !== ''); // blank lines between paragraphs
    const mine = routeFirst[Object.values(EXITS).indexOf(route)];
    check(g, node + ': the opening shows exactly its own arrival paragraph and each shared paragraph once (no duplicate)',
      shown.filter((p) => p === mine).length === 1 && routeFirst.filter((p) => p !== mine).every((p) => !shown.includes(p))
      && shared.every((p) => shown.filter((x) => x === p).length === 1) && shown.length === shared.length + 1, shown);
  }
  const fatal4 = Object.entries(story.chapters['chapter-04'].nodes).filter(([, n]) => n.end && n.choices.every((c) => c.restart)).map(([id]) => id);
  check(g, 'no fatal Chapter 4 ending leads into Chapter 5 (the four keep BEGIN AGAIN only)', ['fatal_stall_final_occupancy', 'fatal_lot61_folded', 'fatal_boiler_pressed_and_steamed', 'fatal_bridal_made_to_measure'].every((id) => fatal4.includes(id))
    && Object.values(story.chapters['chapter-04'].nodes).filter((n) => n.choices.some((c) => c.chapter)).length === 3);
}

// 6. Engine -----------------------------------------------------------------------------------------------------
{
  const g = 'engine';
  if (START['ch5-rep-badge']) {
    // The start stands at the representative with the badge held; its card show_badge has its own approved echo. The
    // contextual SHOW of the badge from the inventory is the silent gesture.
    const st = restore('ch5-rep-badge').state, inp = { item: 'expo_examiner_badge', verb: 'show' };
    const r = Rules.step(story, st, inp);
    check(g, 'silent SHOW gesture: SHOW the examiner badge echoes nothing; the node narrates it ("You show the badge.")', st.node === 'ch5_pav_rep_footprints' && st.inventory.includes('expo_examiner_badge')
      && !r.events.some((e) => e.t === 'echo') && r.state.node === 'ch5_pav_rep_badge' && /You show the badge\./.test(JSON.stringify(r.state.transcript.slice(st.transcript.length))));
  } else check(g, 'a review start stands before the badge SHOW', false);
  const sit = N.ch5_yard_lead.choices.find((c) => c.id === 'shout_sit');
  check(g, 'SHOUT "SIT!". keeps its canonical text and spoken kind (drawn as authored by stage.js)', sit && sit.kind === 'spoken' && sit.text === 'SHOUT "SIT!".' && N.ch5_yard_lead.mode !== 'dialogue');
  const charset = require(path.join(ROOT, 'tools/story-import/import.js')).drawable();
  const card = (txt, mode) => { const s = JSON.parse(JSON.stringify(story)); const n = s.chapters['chapter-05'].nodes.ch5_yard_lead; n.choices.find((c) => c.id === 'shout_sit').text = txt; if (mode) n.mode = mode;
    n.qaSentinel = 1; return Rules.validateStory(s, charset).errors.filter((e) => !/qaSentinel/.test(e)); };
  check(g, 'self-quoted spoken card: the authored card passes; unpaired quotes, brackets, and a dialogue node are refused', card('SHOUT "SIT!".').length === 0
    && card('SHOUT "SIT!.').some((e) => /quotes or brackets/.test(e)) && card('SHOUT [SIT!].').some((e) => /quotes or brackets/.test(e)));
  const FB = require('../js/glyph-fallback.js');
  check(g, "glyph fallback: '>' and '/' draw as '-'; the approved faces still lack them (no font art changed)", FB['>'] === '-' && FB['/'] === '-'
    && !JSON.parse(fs.readFileSync(path.join(ROOT, 'art/ui/sprites/fonts/locked_pixel_font_atlas.json'))).mapping['>']);
  const uses = [];
  Object.entries(story.chapters).forEach(([ch, c]) => Object.entries(c.nodes).forEach(([id, n]) => { if (/[>/]/.test(JSON.stringify({ t: n.text, c: n.choices.map((x) => [x.text, x.say, x.result]) }))) uses.push(ch + ':' + id); }));
  // Chapter 7 (docs/116) uses the same signage separator, ' / ' between sign words, under the same ruling; no '>' there. So does the bridge
  // control's selector in Chapter 8 (docs/117), one node.
  const later = uses.filter((u) => /^chapter-0[78]:/.test(u)), ch7 = later.filter((u) => u.startsWith('chapter-07:')), ch8 = later.filter((u) => u.startsWith('chapter-08:'));
  const laterText = (u) => { const [ch, id] = u.split(':'), n = story.chapters[ch].nodes[id]; return JSON.stringify({ t: n.text, c: n.choices.map((x) => [x.text, x.say, x.result]) }); };
  check(g, "the only text using '>' or '/' is the four Chapter 5 signage nodes, Chapter 7's sign separators and Chapter 8's bridge control (the fallback's whole scope)", same(uses.filter((u) => !later.includes(u)).sort(), ['chapter-05:ch5_rest_lens', 'chapter-05:ch5_rest_rear_hatch', 'chapter-05:fence_building_service_room', 'chapter-05:fence_drainage'])
    && ch7.length > 0 && same(ch8, ['chapter-08:ch8_bridge_control']) && later.every((u) => { const t = laterText(u); return !/>/.test(t) && !/[^ ]\/|\/[^ ]/.test(t); }), uses);
}

// 7. Deaths, RETRY, CHECKPOINT ------------------------------------------------------------------------------------
{
  const g = 'deaths', DEATHS = require('../content/death-presentations.generated.js').entries;
  // The popup draws its copy in the baked faces with the shared typographic fallback (js/end-presentation.js, docs/109):
  // DON’T WHIZ ON THE ELECTRIC FENCE! has a typographic apostrophe. Every popup's copy, every chapter, must be drawable.
  const text = new Set(require(path.join(ROOT, 'tools/story-import/import.js')).drawable().text);
  const undrawable = DEATHS.flatMap((e) => [e.title, e.subtitle || ''].concat(e.body).join('').split('').filter((ch) => ch !== ' ' && !text.has(ch)).map((ch) => e.id + ' ' + JSON.stringify(ch)));
  check(g, 'every death popup\'s title, subtitle and body draws in the baked faces (with the shared fallback)', undrawable.length === 0, undrawable.slice(0, 5));
  check(g, 'the popup renderer uses the shared typographic fallback', /window\.CYOA_GLYPH_FALLBACK/.test(fs.readFileSync(path.join(ROOT, 'game/js/end-presentation.js'), 'utf8')));
  const fatal = Object.keys(START).filter((k) => /^ch5-fatal-/.test(k));
  check(g, 'twelve real playthroughs, one per fatal ending', fatal.length === 12 && new Set(fatal.map((k) => START[k].note.split(' is fatal')[0])).size === 12);
  for (const k of fatal) {
    const m = restore(k), s0 = m.state, inp = START[k].next, r = Rules.step(story, s0, inp), s1 = r.state, n = N[s1.node];
    const entry = DEATHS.find((e) => e.id === 'chapter-05:' + s1.node);
    check(g, k + ': the deciding input ends at a fatal node with its canonical popup', n && n.end && !!entry && Rules.endCause(story, s1) !== undefined);
    const pts = Rules.trackPoints(story, m.points, s0, inp, r);
    const retry = pts && pts.retry && Rules.restoreFrom(story, s1, pts, 'retry');
    const cp = pts && pts.checkpoint && Rules.restoreFrom(story, s1, pts, 'checkpoint');
    check(g, k + ': RETRY restores the deciding state in a new attempt; CHECKPOINT restores the Chapter 5 entry',
      retry && retry.ok !== false && (retry.state || retry).node === s0.node && ((retry.state || retry).attempt || 0) >= 1
      && cp && (cp.state || cp).chapter === 'chapter-05' && (cp.state || cp).node === 'ch5_park_edge', { retry: retry && (retry.state || retry).node, cp: cp && (cp.state || cp).node });
  }
}

// 8. Walk policy (Nate's ruling 2026-12-04) -----------------------------------------------------------------------
{
  const g = 'walk', imp = fs.readFileSync(path.join(ROOT, 'tools/story-import/import.js'), 'utf8');
  // docs/114: Chapter 6 adds a second barrier and its own entries; Chapter 5's barrier and profiles are unchanged.
  check(g, "the importer walks with the Chapter 5 barrier and the acceptance-profile entries (plus Chapter 6's, docs/114, Chapter 7's, docs/116, Chapter 8's, docs/117, and Chapter 9's, docs/119)", /const barrier = story\.chapters\['chapter-09'\] \? \['chapter-05', 'chapter-06', 'chapter-07', 'chapter-08', 'chapter-09'\] : story\.chapters\['chapter-08'\] \? \['chapter-05', 'chapter-06', 'chapter-07', 'chapter-08'\] : story\.chapters\['chapter-07'\] \? \['chapter-05', 'chapter-06', 'chapter-07'\] : witness \? \['chapter-05', 'chapter-06'\] : \['chapter-05'\];/.test(imp) && /liveBarrier: barrier, barrierEntries: ch05Entries\(story\)\.concat\(ch06Entries\(story\), ch07Entries\(story\), ch08Entries\(story\), ch09Entries\(story\)\)/.test(imp));
  const prof = J('tools/story-import/ch05-acceptance-profiles.json').profiles;
  check(g, 'each acceptance profile names a Chapter 4 exit route, so it lays over a genuine entry of that exit', prof.every((p) => Object.values(EXITS).includes(p.flags.ch4_exit_route)));
  check(g, 'the build was validated by that walk (its stats are in the build; 10 chapters and 64 endings since Chapter 9, docs/119)', build.stats && build.stats.chapters === 10 && build.stats.reachableStates > 100000 && build.stats.endingsReached === 64, build.stats);
}

// 9. Saves from game main -----------------------------------------------------------------------------------------
{
  const g = 'saves', FIX = 'game/qa/fixtures/ch05_save_compat/', idx = J(FIX + 'index.json');
  check(g, 'the fixtures are game main ' + MAIN.slice(0, 7) + "'s review-start saves", idx.main === MAIN && Object.keys(idx.saves).length >= 20);
  for (const [k, v] of Object.entries(idx.saves)) {
    const raw = fs.readFileSync(path.join(ROOT, FIX + v.file), 'utf8').trim(), m = Rules.migrate(story, raw);
    check(g, 'a real save from game main (' + k + ' at ' + v.node + ') migrates into this build at the same node', m.ok && m.state.chapter + ':' + m.state.node === v.node && JSON.parse(raw).version !== story.version, m.reason);
  }
}

const failed = results.filter((r) => !r.ok);
const by = {};
results.forEach((r) => { by[r.group] = by[r.group] || [0, 0]; by[r.group][1]++; if (r.ok) by[r.group][0]++; });
fs.writeFileSync(path.join(__dirname, 'ch05_results.json'), JSON.stringify({ schema: 'cyoa-ch05-validation-v1', storyboard: LOCK.revision, total: results.length, passed: results.length - failed.length, groups: by, results }, null, 1) + '\n');
console.log('Chapter 5 validation: ' + (results.length - failed.length) + '/' + results.length + ' passed (' + Object.keys(by).map((k) => k + ' ' + by[k][0] + '/' + by[k][1]).join(', ') + ')');
if (failed.length) process.exitCode = 1;
