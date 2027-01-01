#!/usr/bin/env node
// The final release artwork corrections (docs/121): 19 approved items, 14 corrected images and 8 new ones.
//   1. files     every image is the approved file byte for byte, and names what it supersedes
//   2. bindings  each correction is used exactly where it was approved
//   3. selection the engine draws the right picture on both sides of every condition, and never a new one elsewhere
//   4. channel   the game is the build game/qa/expected-channel.json requires, and drafts cannot be promoted (docs/135)
// The chapter suites keep their own pins of the artwork approved with each chapter (game/qa/final_release.js maps the two).
// Run: node game/qa/validate_final_release.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Rules = require('../js/rules.js');
const { story, build } = require('../content/story.generated.js');
const DEATHS = require('../content/death-presentations.generated.js').entries;
const FR = require('./final_release.js');
const ROOT = path.resolve(__dirname, '../..');
const COND = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/final_release.conditional-art.json'), 'utf8'));
let pass = 0, fail = 0;
const check = (g, name, ok, detail) => { if (ok) pass++; else { fail++; console.log('FAIL [' + g + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 600))); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hash = (alg, b) => crypto.createHash(alg).update(b).digest('hex');

// 1. Files.
const SET = 'ae1bc42ef9e073c0423e0aee2089a399d992c976bbab89b64eb41ee686544b60'; // sha256 of the 22 sorted SHA-256s of the approved package (art/final-release-polish-20261230 at 896fb9b)
const imgs = FR.PROV.images;
check('files', '22 images: 14 corrected, 8 new, the approved set exactly', imgs.length === 22 && FR.byPath.size === 14 && FR.added.length === 8 && hash('sha256', Buffer.from(imgs.map((r) => r.sha256).sort().join('\n'))) === SET, hash('sha256', Buffer.from(imgs.map((r) => r.sha256).sort().join('\n'))));
for (const r of imgs) {
  const b = fs.readFileSync(path.join(ROOT, r.path)), type = { 2: 'RGB', 3: 'indexed', 6: 'RGBA' }[b[25]];
  check('files', r.issue + ' ' + r.path + ': the approved bytes, ' + r.width + 'x' + r.height + ' ' + r.colorType, hash('sha256', b) === r.sha256 && hash('sha1', Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b])) === r.gitBlob && b.length === r.bytes
    && b.readUInt32BE(16) === r.width && b.readUInt32BE(20) === r.height && type === r.colorType && (!r.supersedes || r.supersedes.sha256 !== r.sha256));
}

// 2. Bindings: every image is used, by the record it was approved for; no node or image elsewhere changed hands.
const A = story.assets, N = (id) => { const [c, n] = id.split(':'); return story.chapters[c].nodes[n]; };
const used = new Set(build.art.map((a) => a.path).concat(DEATHS.map((e) => e.art.path)));
check('bindings', 'every one of the 22 images is used by the build', imgs.every((r) => used.has(r.path)), imgs.filter((r) => !used.has(r.path)).map((r) => r.path));
const P = (issue, i = 0) => imgs.filter((r) => r.issue === issue)[i].path, PEDESTAL = 'art/scenes/Ch1_house_of_tomorrow/foyer/foyer_named_plant_pedestal.png';
const poses = Object.values(story.chapters).flatMap((c) => Object.entries(c.nodes)).filter(([, n]) => n.pose === 'quiet_printer').map(([id]) => id);
check('bindings', 'FR48: the printer pose is used at attendant_honest only, and the service exit keeps the full quiet pose', same(poses, ['attendant_honest']) && A.portraits.pavilion_attendant.poses.quiet_printer === P('FR48') && N('chapter-03:attendant_honest_end').pose === 'quiet');
check('bindings', 'FR44: the REST ASSURED popup hands out the corrected picture', DEATHS.some((e) => e.id === 'chapter-01:exit_chair_fatal' && e.art.path === P('FR44') && e.art.sha256 === imgs.find((r) => r.issue === 'FR44').sha256));
for (const [issue, get] of Object.entries({ FR42: () => A.portraits.house.views['house_of_tomorrow/dining'], FR43: () => A.portraits.house.views['house_of_tomorrow/lounge'], FR45: () => A.scenes['workplace/exit'], FR46: () => story.items.wc_key.slotArt, FR47: () => A.scenes['biology_park/groundskeeper'],
  FR51: () => A.scenes['security_park/control_cabinet'], FR52: () => A.scenes['security_park/fence_mechanism'], FR53: () => A.scenes['security_park/boathouse_storage_cage'], FR54: () => A.scenes['security_park/boathouse_collection_bay'],
  FR60: () => story.items.ch6_complimentary_dinner_voucher.inspectArt, FR62: () => A.scenes['transportation/auto_approach'], FR65: () => A.focus['neighborhood/news_sample'] })) check('bindings', issue + ': its record shows ' + P(issue), get() === P(issue), get());
check('bindings', 'the six conditional images are references of their own file, all used by a state', COND.references.length === 6 && COND.references.every((r) => !r.unbound && imgs.some((i) => i.path === r.path && i.sha256 === r.sha256) && Object.values(COND.states).some((l) => l.some((s) => s.ref === r.id))));

// 3. Selection by the engine's own rules. The flags are set here directly; the browser suites reach the same moments in play.
const at = (id, o = {}) => { const s = Rules.clone(Rules.begin(story, { seed: 'final-release' }).state), [c, n] = id.split(':'); s.chapter = c; s.node = n; Object.assign(s.flags, o.flags || {}); Object.assign(s.checks, o.checks || {}); s.inventory = o.inv || []; return s; };
function drawn(s) { // file names on screen: scene (with overlay), regions, Focus A
  const v = Rules.view(story, s), c = Rules.artAt(story, s), st = (k, id) => (A.artStates[k] || []).find((x) => x.id === id), sk = 'scene:' + v.scene, scn = (id) => (A.sceneStates[v.scene] || []).find((x) => x.id === id);
  return { scene: c.scene.id ? st(sk, c.scene.id).path : v.sceneArt.replace ? scn(v.sceneArt.replace).path : A.scenes[v.scene], overlay: v.sceneArt.overlay ? scn(v.sceneArt.overlay).path : null, regions: c.scene.regions.map((id) => st(sk, id).path).sort(), focus: v.mode === 'focus' ? (c.focus.id ? st('focus:' + v.focus, c.focus.id).path : A.focus[v.focus]) : null };
}
// FR41
const resident = { flags: { plant_registered_as_resident: true } };
check('selection', 'FR41: the pedestal shows at the named exit once the plant is a resident, whatever is carried', drawn(at('chapter-01:exit_named_plant', resident)).overlay === PEDESTAL && drawn(at('chapter-01:exit_named_plant', { ...resident, inv: ['desk_plant'] })).overlay === PEDESTAL && drawn(at('chapter-01:exit_named_plant')).overlay === null);
for (const n of ['exit_martin', 'exit_service_clean', 'exit_showroom_reset']) check('selection', 'FR41: no pedestal at ' + n + ', even with the resident recorded', drawn(at('chapter-01:' + n, resident)).overlay === null);
// FR59
const LAND = 'art/scenes/Ch6_at_your_service/scullery/industrial_scullery_maintenance_landing', got = { ch6_pressure_handle_retrieved: true }, on = { ch6_handwasher_restored: true };
for (const n of ['ch6_scullery_walkway', 'ch6_pressure_handle_step', 'ch6_pressure_handle_hook', 'ch6_scullery_tray', 'ch6_scullery_tray_success']) check('selection', 'FR59 ' + n + ': handle on its shelf, then an empty shelf once taken', drawn(at('chapter-06:' + n)).scene === LAND + '.png' && drawn(at('chapter-06:' + n, { flags: got })).scene === LAND + '_retrieved.png' && P('FR59') === LAND + '_retrieved.png');
check('selection', 'FR59: the landing is on standby after the handwasher is restored, taken or not', [on, { ...on, ...got }].every((f) => drawn(at('chapter-06:ch6_scullery_walkway', { flags: f })).scene === LAND + '_standby.png'));
// FR62: all eight combinations, and every way to get the hat. The fedora is caught by the REACH card, the USE BOATHOOK card, or USE
// on the boathook from the inventory, each with a check of its own (the third was not drawn before the extension of 2026-12-31).
const HAT = 'ch7_brown_fedora', CATCHES = [];
for (const c of [...N('chapter-07:ch7_business_hat').choices, ...Object.values(N('chapter-07:ch7_business_hat').use || {})]) if (c.check && JSON.stringify(c.pass.effects).includes('"give":["' + HAT + '"]')) CATCHES.push(c.check.id);
check('selection', 'FR62: the story has three ways to catch the fedora, each with its own check', same(CATCHES, ['ch7_hat_retrieval_reach', 'ch7_hat_retrieval_boathook', 'ch7_hat_retrieval_boathook_hat']), CATCHES);
const car = (k) => 'art/scenes/Ch7_going_nowhere/car/auto_approach' + k + '.png';
for (const wood of [false, true]) for (const scope of [false, true]) for (const hat of [null, ...CATCHES]) for (const carried of hat ? [false, true] : [false]) {
  const d = drawn(at('chapter-07:ch7_auto_approach', { flags: { ch7_wood_in_transit: wood, ch7_periscope_acquired: scope }, checks: hat ? { [hat]: { roll: 6, bonus: 0, ok: true } } : {}, inv: carried ? ['ch7_brown_fedora'] : [] }));
  const want = [wood && car('_wood'), scope && car('_periscope_taken'), hat && !carried && car('_fedora')].filter(Boolean).sort();
  check('selection', 'FR62: ball ' + (wood ? 'waiting' : 'absent') + ', periscope ' + (scope ? 'taken' : 'on the counter') + ', hat ' + (hat ? (carried ? 'carried' : 'left') + ' (' + hat + ')' : 'never caught'), d.scene === car('') && same(d.regions, want), d);
}
for (const hat of CATCHES) check('selection', 'FR62: a missed hat is never on the counter (' + hat + ')', same(drawn(at('chapter-07:ch7_auto_approach', { checks: { [hat]: { roll: 1, bonus: 0, ok: false } } })).regions, []));
// The close-up of the counter, at its three nodes, shows the same three things under the same conditions as the wide view.
const lost = (k) => 'art/scenes/Ch7_going_nowhere/concourse/lost_property' + k + '.png';
let apart = [];
for (const node of ['ch7_lost_property', 'ch7_lost_hat', 'ch7_unclaimed']) for (const wood of [false, true]) for (const scope of [false, true]) for (const hat of [null, ...CATCHES]) for (const how of hat ? ['left', 'carried', 'missed'] : ['never']) {
  const o = { flags: { ch7_wood_in_transit: wood, ch7_periscope_acquired: scope }, checks: hat ? { [hat]: { roll: how === 'missed' ? 1 : 6, bonus: 0, ok: how !== 'missed' } } : {}, inv: how === 'carried' ? [HAT] : [] };
  const near = drawn(at('chapter-07:' + node, o)), wide = drawn(at('chapter-07:ch7_auto_approach', o)), there = how === 'left';
  const want = [wood && lost('_wood'), scope && lost('_periscope_taken'), there && lost('_fedora')].filter(Boolean).sort();
  if (near.scene !== lost('') || !same(near.regions, want) || wide.regions.includes(car('_fedora')) !== there || near.regions.length !== wide.regions.length) apart.push([node, wood, scope, hat, how, near.regions, wide.regions]);
}
check('selection', 'FR62: the counter close-up at its three nodes, 120 combinations of ball, periscope and hat (never tried, missed, carried, left; each way of catching it): the hat is drawn exactly when it was caught and left, and the wide view agrees every time', apart.length === 0, apart.slice(0, 4));
check('selection', 'FR62: the wide view and the counter use the same conditions', [['wood_waiting', 'auto_approach_wood'], ['periscope_taken', 'auto_approach_periscope_taken']].every(([id, ref]) => { const x = COND.states['scene:transportation/auto_approach'].find((s) => s.id === id), l = A.artStates['scene:transportation/lost_property']; return x && x.ref === ref && l.some((s) => same(s.if, x.if)); })
  && COND.states['scene:transportation/auto_approach'].filter((s) => /^fedora/.test(s.id)).every((x) => A.artStates['scene:transportation/lost_property'].some((s) => s.id === x.id && same(s.if, x.if)))
  && [COND.states['scene:transportation/auto_approach'], A.artStates['scene:transportation/lost_property']].every((l) => same(l.filter((s) => /^fedora/.test(s.id)).map((s) => s.if.passed), CATCHES)));
// FR63
const conv = 'art/focus/Ch7_going_nowhere/car/car_toilet_convenience';
for (const [mode, file] of [[undefined, conv + '.png'], ['automatic', conv + '.png'], ['manual', conv + '_manual.png'], ['purge', conv + '_purge.png']]) check('selection', 'FR63: selector ' + (mode || 'never set') + ' -> ' + path.basename(file), drawn(at('chapter-07:ch7_car_toilet', { flags: mode ? { ch7_car_sanitation_mode: mode } : {} })).focus === file);
// FR64
const LIT = P('FR64'), DARK = A.scenes['neighborhood/street_lighting'];
for (const [node, flags, file] of [['ch8_lighting_passed', { ch8_lighting_route: 'band', ch8_lighting_band_used: true }, LIT], ['ch8_lighting_passed', { ch8_lighting_route: 'ordinary' }, DARK], ['ch8_lighting_passed', { ch8_lighting_route: 'ordinary', ch8_lighting_tested: true }, DARK], ['ch8_street_lighting', {}, DARK], ['ch8_lighting_control', { ch8_lighting_tested: true }, DARK], ['ch8_lighting_band_offer', { ch8_lighting_tested: true }, DARK]])
  check('selection', 'FR64: ' + node + ' ' + JSON.stringify(flags) + ' -> ' + path.basename(file), drawn(at('chapter-08:' + node, { flags, inv: ['rubber_band_ball'] })).scene === file);

// 4. The build channel (docs/135): here because this validator runs in every content job, whatever files a change touches.
require('./validate_release_channel.js').run((part, name, ok, detail) => check('channel-' + part, name, ok, detail));

console.log('Required build channel: ' + require('./expected_channel.js').expected());
console.log('Final release artwork (docs/121) and build channel (docs/135): ' + pass + '/' + (pass + fail) + ' passed');
if (fail) process.exitCode = 1;
