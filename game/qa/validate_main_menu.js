#!/usr/bin/env node
// Main menu art and design lock (game issue #37), no browser: the 20 approved v06 files are the manifest's bytes
// (SHA-256, git blob, PNG size and colour type), nothing else is in art/ui/main_menu, the design lock still says what
// docs/104 records, and game/js/main-menu.js uses the manifest's own geometry and startup timing (no drift). Also:
// the screen's glyph table against the approved letterforms' pixels, every kiosk string printable in them and fitting
// the screen, the credits' copyright lines against the committed OFL licence files, and js/settings.js's two settings.
//   node game/qa/validate_main_menu.js        writes game/qa/main_menu_results.json (not committed)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const zlib = require('zlib');
const ROOT = path.resolve(__dirname, '../..');
const DIR = path.join(ROOT, 'art/ui/main_menu');
const results = [];
const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok }); if (!ok) console.error('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 600))); };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const blob = (b) => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
const MODES = { 2: 'RGB', 6: 'RGBA' };
// 8-bit RGBA, non-interlaced PNG -> { w, h, a(x, y) } (alpha), for the letterform table.
function rgba(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const parts = [];
  for (let o = 8; o < buf.length;) { const n = buf.readUInt32BE(o), t = buf.toString('ascii', o + 4, o + 8); if (t === 'IDAT') parts.push(buf.subarray(o + 8, o + 8 + n)); o += 12 + n; }
  const raw = zlib.inflateSync(Buffer.concat(parts)), bpp = 4, stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      px[y * stride + x] = (src[x] + pred) & 255;
    }
  }
  return { w, h, a: (x, y) => px[(y * w + x) * 4 + 3] };
}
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
  check(g, 'main-menu.js places CONTINUE, NEW GAME, the readout, SETTINGS and the red light at the manifest\'s percentages', JSON.stringify(layout.continue) === JSON.stringify(box(L.continue))
    && JSON.stringify(layout.newGame) === JSON.stringify(box(L.newGame)) && JSON.stringify(layout.readout) === JSON.stringify(box(L.readout))
    && JSON.stringify(layout.settings) === JSON.stringify(box(L.settings)) && JSON.stringify(layout.credits) === JSON.stringify(box(L.creditsHitTarget))
    && /var READOUT_CANVAS = \[428, 506\];/.test(src) && L.readout.canvasWidth === 428 && L.readout.canvasHeight === 506, { layout });
  check(g, 'main-menu.js uses the manifest\'s startup timing (lamp pulses, both circuits, readout start, character interval)', JSON.stringify(timing.lampPulses) === JSON.stringify(T.lampPulses)
    && timing.continueCircuitStart === T.continueCircuitStart && timing.newGameCircuitStart === T.newGameCircuitStart && JSON.stringify(timing.buttonCircuitOffsets) === JSON.stringify(T.buttonCircuitOffsets)
    && timing.startReadout === T.startReadout && timing.charMs === T.defaultTypewriterCharacterInterval && T.reducedMotionSkipsSequence === true
    && JSON.stringify(timing.settingsFlickerAfterTyping) === JSON.stringify(T.settingsFlickerAfterTyping), { timing });
  const used = (src.match(/'(?:continue|new-game|fluorescent|settings|bitmap)-[a-z-]+'/g) || []).map((s) => s.slice(1, -1));
  check(g, 'every sprite main-menu.js names is an approved v06 sprite', used.length > 0 && used.every((n) => man.files.some((f) => f.path === 'sprites/' + n + '.png')), used);
  const sprites = man.files.filter((f) => f.path.startsWith('sprites/')).map((f) => f.path.slice(8, -4));
  // new-game-disabled is the one approved look with no real state behind it: NEW GAME is always available (docs/113).
  const unused = sprites.filter((n) => !new RegExp("'" + n + "'").test(src));
  check(g, 'every approved sprite is used except new-game-disabled (NEW GAME is never unavailable)', JSON.stringify(unused) === '["new-game-disabled"]', unused);

  // The screen letterforms: 44 characters x 2 frames x 3 inks of 32x42; the ink table is the sprite's own.
  const M = G.mainMenu, gl = M.glyphs;
  const lf = rgba(fs.readFileSync(path.join(DIR, 'sprites/bitmap-letterforms.png')));
  const measured = Array.from(gl.order).map((ch, i) => {
    let lo = 99, hi = -1;
    for (let f = 0; f < 2; f++) for (let r = 0; r < 3; r++) for (let y = 0; y < 42; y++) for (let x = 0; x < 32; x++) if (lf.a(i * 64 + f * 32 + x, r * 42 + y)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    return hi < 0 ? [0, 0] : [lo, hi - lo + 1];
  });
  check(g, 'screen letterforms: 44 characters in 2 frames x 3 inks of 32x42 (2816x126), and main-menu.js\'s ink table equals the sprite\'s pixels', lf.w === 2816 && lf.h === 126 && gl.order.length === 44
    && JSON.stringify(gl.cell) === '[32,42]' && JSON.stringify(gl.ink) === JSON.stringify(measured), { measured });
  // Every kiosk string uses only the letterforms (nothing silently dropped) and fits the screen.
  const strings = Object.values(M.text).concat(Object.values(M.ask), M.answers.map((a) => a.text), ...M.credits);
  const missing = strings.filter((s) => Array.from(s).some((ch) => ch !== '\n' && gl.order.indexOf(ch) === -1));
  check(g, 'every status, settings and credits string is printable in the letterforms (no character dropped)', missing.length === 0 && ['SETTINGS: BACK', 'CHAPTER PRINTER:', 'FOLLOW SYSTEM', 'REDUCED'].every((s) => Array.from(s).every((ch) => gl.order.includes(ch))), missing);
  const lines = (t) => M.wrap(t).length;
  const status = Object.keys(M.text).map((k) => [k, lines(M.text[k])]);
  const pages = M.credits.map((p) => 2 + p.slice(1).reduce((n, para, k) => n + (k ? 1 : 0) + lines(para), 0));
  // The approved spacing (owner 2026-12-06; PMO visual review on #41): one blank line after the opening statement of
  // the three status messages; the replacement confirmation stays compact.
  const SCREENS = {
    ok: ['VISITOR RECORD ON', 'FILE.', '', 'CONTINUE YOUR VISIT,', 'OR BEGIN A NEW ONE.'],
    none: ['NO VISITOR RECORD', 'ON FILE.', '', 'PRESS NEW GAME', 'TO BEGIN YOUR VISIT.'],
    // Owner-approved wording 2026-12-30 (final release FR70; docs/120): nothing is said to be set aside before it is.
    refused: ['YOUR VISITOR RECORD', 'COULD NOT BE READ.', '', 'PRESS NEW GAME', 'TO BEGIN A NEW VISIT.'],
    confirm: ['A NEW VISIT', 'REPLACES', 'THE RECORD ON FILE.', 'NEW GAME: CONFIRM.', 'CONTINUE: KEEP IT.'],
    unreadable: ['VISITOR RECORDS', 'CANNOT BE REACHED.', '', 'PRESS NEW GAME', 'TO BEGIN YOUR VISIT.'],
    changed: ['THE RECORD ON FILE', 'HAS CHANGED.', '', 'CONTINUE YOUR VISIT,', 'OR BEGIN A NEW ONE.']
  };
  // The question before a visit that will not be saved (docs/120): its text above NO and YES, one line each, NO first.
  const asks = Object.keys(M.ask).map((k) => [k, M.wrap(M.ask[k])]);
  check(g, 'the unsaved-visit questions (kept: the owner-approved words) end in BEGIN WITHOUT SAVING?, fit above their two answers, NO before YES, one line each', asks.map((a) => a[0]).join() === 'kept,unreadable,nofile'
    && M.wrap(M.ask.kept).join(' ') === 'YOUR VISITOR RECORD CANNOT BE REPLACED. YOUR EXISTING RECORD WILL BE KEPT. BEGIN WITHOUT SAVING?'
    && asks.every((a) => a[1].length <= M.screen.lines - M.answers.length && /BEGIN WITHOUT SAVING\?$/.test(a[1].join(' ')))
    && M.answers.map((a) => a.key).join() === 'stay,unsaved' && M.answers.every((a) => M.wrap(a.text).length === 1), asks);
  const wrapped = {};
  Object.keys(M.text).forEach((k) => { wrapped[k] = M.wrap(M.text[k]); });
  check(g, 'every status fits the screen (' + M.screen.lines + ' lines), every credits page fits above its footer; ok / none / refused have one blank line after the opening statement, the confirmation none', status.every((s) => s[1] <= M.screen.lines) && pages.every((n) => n <= M.screen.lines - 1)
    && JSON.stringify(wrapped) === JSON.stringify(SCREENS), { status, pages, wrapped });
  // Credits: verified attribution only. Each typeface page's copyright line is its committed OFL licence's own.
  const ofl = { 'JERSEY 15': 'jersey15', 'PRESS START 2P': 'pressstart2p', TINY5: 'tiny5' };
  const credit = M.credits.slice(1).map((p) => {
    const lic = fs.readFileSync(path.join(ROOT, 'art/ui/fonts/licenses', ofl[p[0]] + '_OFL.txt'), 'utf8');
    const line = /^Copyright [^\n(]*?(?= \(|,|$)/m.exec(lic)[0].toUpperCase().trim();
    return { font: p[0], ok: !!ofl[p[0]] && p[1] === line.replace(/\.?$/, '.') && /SIL OPEN FONT LICENSE,?\s*VERSION 1\.1/i.test(lic) && (p[2] === undefined || lic.toUpperCase().includes('RESERVED FONT NAME "' + p[0] + '"')), line };
  });
  check(g, 'credits: the three OFL typefaces, each copyright line exactly as its licence file states (reserved font name where declared); no other names', M.credits.length === 4
    && credit.length === 3 && credit.every((c) => c.ok) && /SIL OPEN FONT LICENSE, VERSION 1\.1/.test(M.credits[0][1]), credit);
  check(g, 'G.mainMenu is defined with open / close', typeof G.mainMenu.open === 'function' && typeof G.mainMenu.close === 'function');
  check(g, 'no sound', !/new Audio|AudioContext|\.play\(\)/.test(src));
}
{
  const g = 'settings';
  const src = fs.readFileSync(path.join(ROOT, 'game/js/settings.js'), 'utf8');
  // The development switches (docs/120): ?noprinter only counts with js/dev-switches.js, which the public site leaves
  // out, and only on a local address.
  const devSrc = fs.readFileSync(path.join(ROOT, 'game/js/dev-switches.js'), 'utf8');
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const load = (search, media, host, publicSite) => { const G = {}; const c = vm.createContext({ window: { CYOA_GAME: G, localStorage: ls, matchMedia: () => ({ matches: !!media }) }, location: { search, hostname: host || '127.0.0.1', protocol: 'http:' }, document: { body: { dataset: {} } }, JSON, URLSearchParams }); if (!publicSite) vm.runInContext(devSrc, c); vm.runInContext(src, c); return G.settings; };
  let S = load('', false);
  const def = S.get('printer') === 'on' && S.get('motion') === 'system' && S.printer() === true && S.reducedMotion() === false && load('', true).reducedMotion() === true && load('?noprinter', false).printer() === false
    && load('?noprinter', false, 'example.github.io').printer() === true && load('?noprinter', false, '127.0.0.1', true).printer() === true;
  const refused = S.set('printer', 'maybe') === false && S.set('volume', 'on') === false && !(S.key in store);
  S.set('printer', 'off'); S.set('motion', 'reduced');
  S = load('', false);
  const kept = S.get('printer') === 'off' && S.printer() === false && S.reducedMotion() === true && JSON.parse(store[S.key]).motion === 'reduced';
  store[S.key] = '{"printer":"sideways","motion":7}';
  const junk = load('', false).get('printer') === 'on' && load('', false).get('motion') === 'system';
  store[S.key] = 'not json';
  const broken = load('', false).get('printer') === 'on';
  check(g, 'js/settings.js: printer on / motion system by default (system reduced motion and, in development only, ?noprinter still apply), only the two settings and their allowed values, kept between visits, junk ignored',
    def && refused && kept && junk && broken && S.key === 'cyoa-settings' && S.key.indexOf('cyoa-save:') !== 0, { def, refused, kept, junk, broken });
  const flow = fs.readFileSync(path.join(ROOT, 'game/js/story-flow.js'), 'utf8'), ct = fs.readFileSync(path.join(ROOT, 'game/js/chapter-transition.js'), 'utf8');
  check(g, 'the chapter printer follows the printer setting, and the printer reads the motion setting afresh for every run', /function printerOn\(\) \{ return !!G\.chapterTransition && \(G\.settings \? G\.settings\.printer\(\)/.test(flow)
    && /function play\(opts\) \{\n    reduced = motionReduced\(\);/.test(ct) && /G\.settings\.reducedMotion\(\)/.test(ct));
  const html = fs.readFileSync(path.join(ROOT, 'game/index.html'), 'utf8');
  check(g, 'settings.js loads before the printer and the menu', html.indexOf('js/settings.js') !== -1 && html.indexOf('js/settings.js') < html.indexOf('js/chapter-transition.js') && html.indexOf('js/settings.js') < html.indexOf('js/main-menu.js'));
}
{
  const g = 'exit';
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'game/content/end-presentations.review.js'), 'utf8'), box);
  const cfg = (box.window.CYOA_END_PRESENTATIONS || box.CYOA_END_PRESENTATIONS);
  const ctl = cfg.entries[0].controls;
  const ep = fs.readFileSync(path.join(ROOT, 'game/js/end-presentation.js'), 'utf8'), flow = fs.readFileSync(path.join(ROOT, 'game/js/story-flow.js'), 'utf8');
  check(g, 'death-popup EXIT names the main menu (RETRY / CHECKPOINT unchanged); the popup allows exactly retry, checkpoint and menu', ctl.map((c) => c.label + ':' + c.action).join() === 'RETRY:retry,CHECKPOINT:checkpoint,EXIT:menu'
    && /var ACTIONS = \['retry', 'checkpoint', 'menu'\];/.test(ep), ctl);
  check(g, 'EXIT writes nothing: available only on an ending while saving, it leaves for the menu address (bypass switches removed) without a save() call',
    /function exitAvailable\(\) \{\n    return !!view\(\)\.end && saving && !!story\.save && !!storage\(\) && !!G\.mainMenu && !!G\.storyMode;/.test(flow)
    && /if \(kind === 'menu'\) \{ location\.assign\(F\.menuUrl\(\)\); return true; \}/.test(flow) && /\(nomenu\|new\|nosave\|seed\)/.test(flow));
}
fs.writeFileSync(path.join(__dirname, 'main_menu_results.json'), JSON.stringify({ results }, null, 2) + '\n');
const failed = results.filter((r) => !r.ok);
console.log('main menu art + lock ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed'));
process.exit(failed.length ? 1 : 0);
