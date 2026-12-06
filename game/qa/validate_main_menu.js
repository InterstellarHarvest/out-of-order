#!/usr/bin/env node
// Main menu art and design lock (game issue #37), no browser: the 20 approved v06 files are the manifest's bytes
// (SHA-256, git blob, PNG size and colour type), nothing else is in art/ui/main_menu, the design lock still says what
// docs/104 records, and game/js/main-menu.js uses the manifest's own geometry and startup timing (no drift).
//   node game/qa/validate_main_menu.js        writes game/qa/main_menu_results.json (not committed)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const DIR = path.join(ROOT, 'art/ui/main_menu');
const results = [];
const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok }); if (!ok) console.error('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 600))); };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const blob = (b) => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
const MODES = { 2: 'RGB', 6: 'RGBA' };
const list = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)]));

const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
{
  const g = 'assets';
  check(g, 'manifest: v06, one 1672x941 background + 19 sprites', man.version === 'v06' && man.files.length === 20 && man.baseCanvas.width === 1672 && man.baseCanvas.height === 941
    && man.files.filter((f) => f.path.startsWith('sprites/')).length === 19);
  const bad = man.files.map((f) => {
    const b = fs.readFileSync(path.join(DIR, f.path));
    const png = { w: b.readUInt32BE(16), h: b.readUInt32BE(20), mode: MODES[b[25]] };
    return sha(b) === f.sha256 && blob(b) === f.gitBlobSha && png.w === f.width && png.h === f.height && png.mode === f.mode ? null : { path: f.path, sha: sha(b).slice(0, 12), png };
  }).filter(Boolean);
  check(g, 'all 20 files byte-exact to the manifest (SHA-256, git blob, size, colour type)', bad.length === 0, bad);
  check(g, 'the background is the locked painting (22083a03...), RGB', man.files[0].path === 'entrance_plaza.png' && man.files[0].sha256.startsWith('22083a038ed8') && man.files[0].mode === 'RGB');
  const pngs = list(DIR).filter((p) => p.endsWith('.png')).map((p) => path.relative(DIR, p)).sort();
  check(g, 'no other image in art/ui/main_menu', JSON.stringify(pngs) === JSON.stringify(man.files.map((f) => f.path).sort()), pngs);
}
{
  const g = 'lock';
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'design/main_menu_out_of_order.lock.json'), 'utf8'));
  const b = lock.behavior;
  check(g, 'design lock: separate CONTINUE / NEW GAME, sequential lighting, slow typewriter, settings after the text, credits behind the red light, subtle flicker, sound deferred',
    b.continueAndNewGameSeparateButtons && b.sequentialSlowButtonIllumination && b.slowTypewriterStatus && b.settingsAfterStatusText && b.settingsInNarrowBottomScreen
    && b.creditsBehindRedLight && b.subtleFlicker && b.sound === 'deferred' && lock.recoveredAssets.count === 20);
}
{
  const g = 'code';
  const src = fs.readFileSync(path.join(ROOT, 'game/js/main-menu.js'), 'utf8');
  const G = { url: (u) => u };
  vm.runInNewContext(src, { window: { CYOA_GAME: G, matchMedia: () => ({ matches: false }) }, document: {} });
  const L = man.layoutPercentOfCanvas, T = man.startupTimingMs;
  const layout = vm.runInNewContext('(' + /var LAYOUT = (\{[\s\S]*?\n  \});/.exec(src)[1] + ')');
  const timing = vm.runInNewContext('(' + /var TIMING = (\{[\s\S]*?\n  \});/.exec(src)[1] + ')');
  const box = (r) => [r.left, r.top, r.width, r.height];
  check(g, 'main-menu.js places CONTINUE, NEW GAME and the readout at the manifest\'s percentages', JSON.stringify(layout.continue) === JSON.stringify(box(L.continue))
    && JSON.stringify(layout.newGame) === JSON.stringify(box(L.newGame)) && JSON.stringify(layout.readout) === JSON.stringify(box(L.readout)), { layout });
  check(g, 'main-menu.js uses the manifest\'s startup timing (lamp pulses, both circuits, readout start, character interval)', JSON.stringify(timing.lampPulses) === JSON.stringify(T.lampPulses)
    && timing.continueCircuitStart === T.continueCircuitStart && timing.newGameCircuitStart === T.newGameCircuitStart && JSON.stringify(timing.buttonCircuitOffsets) === JSON.stringify(T.buttonCircuitOffsets)
    && timing.startReadout === T.startReadout && timing.charMs === T.defaultTypewriterCharacterInterval && T.reducedMotionSkipsSequence === true, { timing });
  const used = (src.match(/'(?:continue|new-game|fluorescent|settings)-[a-z-]+'/g) || []).map((s) => s.slice(1, -1));
  check(g, 'every sprite main-menu.js names is an approved v06 sprite', used.length > 0 && used.every((n) => man.files.some((f) => f.path === 'sprites/' + n + '.png')), used);
  check(g, 'G.mainMenu is defined with open / close', typeof G.mainMenu.open === 'function' && typeof G.mainMenu.close === 'function');
  check(g, 'no sound', !/new Audio|AudioContext|\.play\(\)/.test(src));
}
fs.writeFileSync(path.join(__dirname, 'main_menu_results.json'), JSON.stringify({ results }, null, 2) + '\n');
const failed = results.filter((r) => !r.ok);
console.log('main menu art + lock ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed'));
process.exit(failed.length ? 1 : 0);
