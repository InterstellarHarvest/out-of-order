#!/usr/bin/env node
// The loading message, requests for a file two scenes share, and the screens at common window sizes (docs/130), Chromium and
// Firefox, against a local server that refuses, delays or never answers chosen files. Nothing is sent to the public site.
//   NODE_PATH="$(npm root -g)" node game/qa/run_loading_layout_qa.js [part of a case name ...]
//   QA_BROWSERS=firefox   one browser      SHOTS=1   also write game/qa/loading_layout_screenshots/ (not committed)
//   GAME_ROOT=<checkout>  the same cases against another copy of the game (to see them fail on an earlier one)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const HERE = path.resolve(__dirname, '../..'), ROOT = path.resolve(process.env.GAME_ROOT || HERE);
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'; // pictures of a page whose stylesheet never comes
const pw = require('playwright');
const box = {}; box.window = box; vm.runInNewContext(fs.readFileSync(path.join(HERE, 'game/content/story.generated.js'), 'utf8'), box);
const KEY = 'cyoa-save:' + box.CYOA_STORY.id, START = Object.fromEntries(require('../../tools/review/review-starts.js').load().starts.map((s) => [s.id, s]));
const OUT = path.join(__dirname, 'loading_layout_screenshots'), T = 15000, J = JSON.stringify;
const WORDS = ['PLEASE STAND BY', 'YOUR VISIT IS BEING PROCESSED.'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
// faults: { part of a path: 503 | 'hang' | ms late }, or [how, times]
const srv = { faults: {}, hits: {}, held: [] };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(ROOT, p);
  if (p === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>blank</title>'); }
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  srv.hits[p] = (srv.hits[p] || 0) + 1;
  const k = Object.keys(srv.faults).find((f) => p.includes(f)); let how = k ? srv.faults[k] : null;
  if (Array.isArray(how)) how = how[1]-- > 0 ? how[0] : null;
  if (how === 503) { res.writeHead(503, { 'cache-control': 'no-store' }); return res.end(); }
  const send = () => { res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); res.end(fs.readFileSync(file)); };
  if (how === 'hang') return srv.held.push(send);
  return typeof how === 'number' ? setTimeout(send, how) : send();
});
const asked = (part) => Object.keys(srv.hits).filter((k) => k.includes(part)).reduce((n, k) => n + srv.hits[k], 0);

const go = (page, q) => page.goto(page.base + '/game/index.html' + (q || ''), { waitUntil: 'commit' });
const ready = (page, v) => page.waitForFunction((v) => document.body && document.body.dataset.ready === v, v || 'menu', { timeout: T });
const message = (page) => page.waitForFunction(() => document.getElementById('loadingText'), null, { timeout: T });
const active = (page) => page.evaluate(() => { const a = document.activeElement; return a === document.body ? 'body' : a.dataset.plate || a.dataset.recovery || a.dataset.choice || a.id; });
// What was on show, frame by frame: M the message, N the recovery notice, C the bare cover, - neither (each run once).
const frames = (page) => page.evaluate(() => window.__seen.join(' '));
const WATCH = () => {
  const seen = window.__seen = [], t = window.__t = {};
  (function f() {
    const g = (i) => document.getElementById(i), s = (g('loadingText') ? 'M' : '') + (g('assetRecovery') ? 'N' : '') || (g('loading') ? 'C' : g('mainMenu') ? 'menu' : g('stage') && g('stage').children.length ? 'STAGE' : 'EMPTY');
    if (seen[seen.length - 1] !== s) { seen.push(s); t[s] = Math.round(performance.now()); }
    requestAnimationFrame(f); // also after the menu: a message that comes late is seen
  })();
};
// The timer behind the message, and no other: told by its callback, standBy in game/index.html, never by its 700 ms. Each time
// that callback runs we note whether the cover was still there and whether the message stood on it straight after. With `hold`
// the first run waits for __grace.release(), so the order "menu first, timer second" does not depend on the computer's speed.
// If standBy is ever renamed, `asked` stays empty and the cases below fail: change the name here as well.
const GRACE = (hold) => {
  const real = window.setTimeout, has = (i) => !!document.getElementById(i), g = window.__grace = { asked: [], ran: [], release: null };
  window.setTimeout = function (fn, ms) {
    if (typeof fn !== 'function' || fn.name !== 'standBy') return real.apply(window, arguments);
    const from = performance.now(), run = () => { const cover = has('loading'); fn(); g.ran.push({ cover, message: has('loadingText'), after: Math.round(performance.now() - from) }); };
    g.asked.push(ms); if (hold && g.asked.length === 1) { g.release = run; return real(() => {}, 0); }
    return real(run, ms);
  };
};
const grace = (page) => page.evaluate(() => ({ asked: window.__grace.asked, ran: window.__grace.ran }));
const release = () => { srv.faults = {}; srv.held.splice(0).forEach((f) => f()); };
// Is it painted? The colours of a real picture of the page around its middle: how much is paper, how much is ink.
async function painted(x, page) {
  const s = page.viewportSize(), png = (await page.screenshot({ timeout: 6000, clip: { x: s.width / 2 - 200, y: s.height / 2 - 30, width: 400, height: 60 } })).toString('base64');
  return x.blank.evaluate(async (png) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let paper = 0, ink = 0; for (let n = 0; n < d.length; n += 4) { if (d[n] === 232 && d[n + 1] === 223 && d[n + 2] === 198) paper++; else if (d[n] < 90) ink++; } return { paper, ink }; }, png);
}
const said = (page) => page.evaluate(() => { const n = document.getElementById('loading'), p = document.getElementById('loadingText'), r = p.getBoundingClientRect(); return { words: Array.from(p.querySelectorAll('span')).map((s) => s.textContent), role: n.getAttribute('role'), buttons: n.querySelectorAll('button,[tabindex]').length, centred: Math.abs(r.x + r.width / 2 - innerWidth / 2) < 1 && Math.abs(r.y + r.height / 2 - innerHeight / 2) < 1, share: r.width * r.height / innerWidth / innerHeight, inert: document.getElementById('stageFrame') ? document.getElementById('stageFrame').inert : null, onTop: n.contains(document.elementFromPoint(r.x + 20, r.y + 20)) }; });

const cases = [], add = (name, fn, opts) => cases.push(Object.assign({ name, fn, sizes: [[1920, 1080]] }, opts));

// The menu is ready before the timer runs, however slow the computer: the big picture is held until the 700 ms are long over, the
// timer until the menu stands.
add('fast', async (x, page) => {
  srv.faults = { 'entrance_plaza.png': 'hang' }; await page.addInitScript(GRACE, true); await go(page);
  await page.waitForFunction(() => performance.now() > 1200 && document.getElementById('stage') && document.getElementById('stage').children.length, null, { timeout: T });
  const p = await painted(x, page), g = await grace(page), at = await page.evaluate(() => Math.round(performance.now()));
  x.check('the pause before the message is asked for once, 700 ms', J(g.asked) === '[700]' && !g.ran.length, g);
  x.check('its timer has not run: the plain cover alone, nothing painted on it', await frames(page).then((f) => /^(EMPTY )?C$/.test(f)) && !p.paper, [await frames(page), p]);
  release(); await ready(page); await page.waitForTimeout(100); const f = await frames(page), t = await page.evaluate(() => window.__t.menu); x.note('start held past ' + at + ' ms, menu after ' + t + ' ms');
  x.check('the menu before the timer: the plain cover, then the menu; no message, no empty stage, no notice', /^(EMPTY )?C menu$/.test(f), f);
  await page.evaluate(() => window.__grace.release()); await page.waitForTimeout(300); const late = await grace(page), f2 = await frames(page);
  x.check('the timer after the menu: no message, and it does not try again', f2 === f && late.ran.length === 1 && !late.ran[0].message && late.asked.length === 1, [f2, late]);
  x.check('the cover is gone, the stage is live, NEW GAME has the focus', await page.evaluate(() => !document.getElementById('loading') && !document.getElementById('stageFrame').inert) && await active(page) === 'newGame', await active(page));
  await page.click('#mainMenu [data-plate=credits]'); x.check('the menu answers: Credits opens', await page.waitForFunction(() => /Press Credits again/.test(document.getElementById('mainMenu').textContent), null, { timeout: 5000 }).then(() => true, () => false));
});
// Nothing held or delayed. Either order is right, but only as the timer found it: a message if the cover was still there, none if not.
add('ordinary', async (x, page) => {
  await page.addInitScript(GRACE, false); await go(page); await ready(page); await page.waitForFunction(() => window.__grace.ran.length, null, { timeout: T }); await page.waitForTimeout(100);
  const f = await frames(page), g = await grace(page), t = await page.evaluate(() => window.__t.menu), told = g.ran.some((r) => r.message); x.note('menu after ' + t + ' ms, ' + (told ? 'with' : 'without') + ' the message');
  x.check('an ordinary start: the cover, the message only if the timer put it there, the menu; no empty stage, no notice', (told ? /^(EMPTY )?(C )?(M )?menu$/ : /^(EMPTY )?(C )?menu$/).test(f), [f, g]);
  x.check('the timer: 700 ms, never early; a message exactly when the cover was still there', g.asked[0] === 700 && g.ran[0].after >= 699 && g.ran.every((r) => r.message === r.cover), g);
  x.check('the cover is gone, the stage is live, NEW GAME has the focus', await page.evaluate(() => !document.getElementById('loading') && !document.getElementById('stageFrame').inert) && await active(page) === 'newGame', await active(page));
  x.check('no file was asked for twice', !Object.values(srv.hits).some((n) => n > 1));
  // Without the menu (development switches): the same, straight to the game.
  await x.put(START['ch6-fatal-pudding'].save); await go(page, '?nomenu&noprinter'); await ready(page, 'true');
  x.check('a start without the menu loses the cover too', await page.evaluate(() => !document.getElementById('loading') && !document.getElementById('stageFrame').inert));
});
// The timer runs, untouched, while the big picture is still held; the picture is let go only after everything has been looked at.
add('slow', async (x, page) => {
  srv.faults = { 'entrance_plaza.png': 'hang' }; await page.addInitScript(GRACE, false); await go(page); await page.waitForFunction(() => window.__grace.ran.some((r) => r.cover), null, { timeout: T }); const g = await grace(page), last = g.ran[g.ran.length - 1];
  x.check('the start is held: the message comes with the timer, 700 ms, never early', g.asked[0] === 700 && g.ran[0].after >= 699 && last.message, g); if (!last.message) return; x.note('message ' + last.after + ' ms after it was asked for'); await page.waitForFunction(() => document.getElementById('stage').children.length, null, { timeout: T });
  const s = await said(page), p = await painted(x, page); await x.shot(page, 'loading');
  x.check('the approved message, painted, centred and small', J(s.words) === J(WORDS) && p.paper > 5000 && p.ink > 500 && s.centred && s.share < 0.04, { s, p });
  x.check('a status, nothing to press; the unfinished stage behind it cannot be reached', s.role === 'status' && !s.buttons && s.inert === true && s.onTop);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab'); const a = await active(page); await page.keyboard.press('Enter'); await page.mouse.click(1700, 990);
  x.check('Tab, Enter and the mouse find nothing there', (a === 'body' || a === '') && !(await page.evaluate(() => window.CYOA_GAME.ui.overlay)), a);
  release(); await ready(page); await page.waitForTimeout(300); const f = await frames(page);
  x.check('cover, message, menu: nothing else between, and the message once', /^(EMPTY )?(C )?M menu$/.test(f), f); await x.shot(page, 'then-menu');
  x.check('the focus is on NEW GAME, one menu, the big picture asked for once', await active(page) === 'newGame' && await page.evaluate(() => document.querySelectorAll('#mainMenu').length) === 1 && asked('entrance_plaza') === 1, await active(page));
  // The lettering carried in the page is what the game itself draws.
  const same = await page.evaluate(async () => { const st = window.CYOA_RECOVERY.starting, px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return Promise.all(st.lines.map(async (t, i) => { const a = document.createElement('canvas'), b = document.createElement('canvas'), im = new Image(); window.CYOA_GAME.text.label(a, t, 'dark', 'dialogue'); im.src = st.art[i]; await im.decode(); b.width = im.width; b.height = im.height; b.getContext('2d').drawImage(im, 0, 0); const p = px(a), q = px(b); return a.width === b.width && a.height === b.height && p.every((v, k) => v === q[k]); })); });
  x.check('its lettering is, pixel for pixel, the game\'s own', J(same) === '[true,true]', same);
}, { sizes: [[1920, 1080], [1366, 768]] });
add('stylesheet-stalled', async (x, page) => {
  srv.faults = { 'game.css': 'hang' }; const t0 = Date.now(); await go(page); await page.waitForTimeout(1300); await x.shot(page, 'stalled-css'); const p = await painted(x, page);
  x.check('no stylesheet: the message is painted all the same, long before the notice', p.paper > 5000 && p.ink > 500, { p, ms: Date.now() - t0 });
  x.check('and no unstyled game shows', await page.evaluate(() => !document.getElementById('stage') || !document.getElementById('stage').children.length));
  if (!p.paper) return; await page.evaluate(() => { window.CYOA_RECOVERY.policy.stallMs = 2000; }); await page.waitForSelector('#assetRecovery', { timeout: T });
  x.check('nothing for too long: the notice takes the message\'s place, RELOAD focused', !(await page.evaluate(() => document.getElementById('loadingText'))) && await active(page) === 'reload');
  await page.evaluate(() => { window.CYOA_RECOVERY.policy.stallMs = 45000; }); srv.faults = {}; srv.held.splice(0).forEach((f) => f()); await ready(page); await page.waitForTimeout(100); const f = await frames(page);
  x.check('it comes after all: the notice goes, one styled menu opens, by itself', !/MN|STAGE/.test(f) && /N( M| C)? menu$/.test(f) && await page.evaluate(() => getComputedStyle(document.getElementById('stage')).width === '1920px' && document.querySelectorAll('#mainMenu').length === 1), f);
});
add('stylesheet-late', async (x, page) => {
  srv.faults = { 'game.css': 1800 }; await go(page); await message(page); await ready(page); await page.waitForTimeout(100); const f = await frames(page);
  x.check('a late stylesheet: the message, then the styled menu, once', /M menu$/.test(f) && !/N|STAGE/.test(f) && asked('game.css') === 1 && await page.evaluate(() => document.querySelectorAll('link[rel=stylesheet]').length === 1 && document.querySelectorAll('#mainMenu').length === 1 && getComputedStyle(document.getElementById('stage')).width === '1920px'), [f, asked('game.css')]);
});
add('missing', async (x, page) => {
  srv.faults = { 'layout-final.png': 503 }; await go(page); await page.waitForSelector('#assetRecovery', { timeout: T }); await page.waitForTimeout(300); const f = await frames(page); await x.shot(page, 'missing');
  x.check('refused for good: message through the retries, then the notice in its place, never both', /M N$/.test(f) && asked('layout-final.png') === 3, [f, asked('layout-final.png')]);
  x.check('RELOAD has the focus and an alert dialog around it', await active(page) === 'reload' && await page.evaluate(() => !!document.querySelector('#assetRecovery [role=alertdialog]')));
  srv.faults = {}; await page.keyboard.press('Enter'); await ready(page); await page.waitForTimeout(100); x.check('RELOAD by keyboard: the menu, NEW GAME focused', await active(page) === 'newGame' && !(await page.evaluate(() => document.getElementById('assetRecovery'))));
});
// One picture in two scenes of Chapter 1 (foyer and public exit).
add('shared-file', async (x, page) => {
  const F = 'foyer_named_plant_pedestal.png', NAMES = 'Object.keys(CYOA_GAME.ART).filter((k) => /named_plant_pedestal/.test(k))'; srv.faults = { [F]: 503 }; await go(page); await ready(page); const load = () => page.evaluate(() => window.CYOA_GAME.preloadChapter('chapter-01').then(() => 'ok', (e) => e.failures.map((f) => f.name + ' ' + f.reason).join()));
  const no = await load(); x.note(F + ' refused every time: ' + asked(F) + ' requests for ' + (await page.evaluate(NAMES)).length + ' names');
  x.check('refused every time: three attempts in all, both scenes told', asked(F) === 3 && no.split('missing').length === 3, [asked(F), no]);
  srv.hits = {}; srv.faults = { [F]: [503, 1] }; const yes = await load(), img = await page.evaluate('(' + NAMES + ').map((k) => CYOA_GAME.image(k)).filter((i) => i && i.complete && i.naturalWidth)').then((l) => l.length), two = await page.evaluate('new Set((' + NAMES + ').map((k) => CYOA_GAME.image(k))).size');
  x.check('asked again later, refused once: it arrives for both, each with its own element', yes === 'ok' && img === 2 && two === 2 && asked(F) === 2, { yes, img, two, n: asked(F) });
});
// The screens at common sizes: everything shown can be read and pressed, and the page itself never scrolls.
const fits = (page) => page.evaluate(() => {
  const bad = [], st = document.getElementById('stageFrame').getBoundingClientRect(), W = innerWidth, H = innerHeight, k = Math.min(W / 1920, H / 1080, 1), root = document.scrollingElement;
  if (root.scrollWidth > W || root.scrollHeight > H || root.scrollTop) bad.push('the page scrolls');
  if (Math.abs(st.width - Math.floor(1920 * k)) > 1 || Math.abs(st.height - Math.floor(1080 * k)) > 1 || Math.abs(st.x + st.width / 2 - W / 2) > 1 || Math.abs(st.y + st.height / 2 - H / 2) > 1) bad.push('stage ' + [st.x, st.y, st.width, st.height]);
  const vp = document.getElementById('choiceViewport'), v = vp && vp.getBoundingClientRect(), modal = document.getElementById('assetRecovery') || document.getElementById('endPresentation') || document.getElementById('mainMenu');
  let n = 0;
  for (const b of (modal || document).querySelectorAll('button')) {
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b); if (!r.width || cs.visibility === 'hidden' || cs.display === 'none' || b.closest('[inert]')) continue; const name = b.id || b.dataset.plate || b.dataset.choice || b.dataset.item || b.getAttribute('aria-label') || b.textContent;
    let y = r.y + r.height / 2, x = r.x + r.width / 2; if (vp && vp.contains(b)) { if (r.top >= v.bottom - 2 || r.bottom <= v.top + 2) continue; y = (Math.max(r.top, v.top) + Math.min(r.bottom, v.bottom)) / 2; if (r.left < v.left - 1 || r.right > v.right + 1) bad.push(name + ' wider than the choices'); }
    const iw = b.closest('#invWindow'); if (iw) { const w = iw.getBoundingClientRect(); if (r.left < w.left - 1 || r.right > w.right + 1) continue; }
    n++; if (r.left < st.left - 1 || r.right > st.right + 1 || r.top < st.top - 1 || (r.bottom > st.bottom + 1 && !(vp && vp.contains(b)))) bad.push(name + ' off the stage'); const e = document.elementFromPoint(x, y); if (!(e && (b.contains(e) || e === b))) bad.push(name + ' covered by ' + (e && (e.id || e.className)));
    b.querySelectorAll('canvas').forEach((c) => { const q = c.getBoundingClientRect(); if (q.width && getComputedStyle(c).display !== 'none' && (q.left < r.left - 2 || q.right > r.right + 2 || q.bottom > r.bottom + 2 || q.top < r.top - 2)) bad.push(name + ': its text is wider than it'); });
  }
  return { n, bad };
});
add('screens', async (x, page) => {
  const look = async (what, min) => { const r = await fits(page); x.check(what + ': all ' + r.n + ' controls on the stage, uncovered and pressable; nothing scrolls the page', !r.bad.length && r.n >= min, r); await x.shot(page, what.replace(/ /g, '-')); };
  await go(page); await page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return m && m.dataset.lower === 'ready'; }, null, { timeout: T }); await look('menu', 3);
  const at = async (id) => { await x.put(START[id].save); await go(page, '?nomenu&noprinter'); await page.waitForFunction(() => document.body.dataset.phase === 'choosing', null, { timeout: T }); await page.waitForTimeout(250); };
  await at('ch6-show-park-maintenance-cloth-wc-compromise'); await look('scene', 8); await page.click('#invWindow .slot[aria-disabled=false]'); await page.waitForTimeout(250); await look('inspector', 5); await page.keyboard.press('Escape');
  await page.click('#util-1'); await page.waitForTimeout(200); x.check('NOTES opens inside the stage', await page.evaluate(() => { const r = document.getElementById('overlayCanvas').getBoundingClientRect(), s = document.getElementById('stageFrame').getBoundingClientRect(); return r.width > 0 && r.left >= s.left && r.right <= s.right + 1; })); await page.keyboard.press('Escape');
  await at('ch5-dog-yard'); const w = await page.locator('#choiceViewport').boundingBox(); await page.mouse.move(w.x + 40, w.y + 40); for (let i = 0; i < 14; i++) await page.mouse.wheel(0, 100); await page.waitForTimeout(150);
  x.check('the last choice can be scrolled into full view', await page.evaluate(() => { const v = document.getElementById('choiceViewport').getBoundingClientRect(), l = Array.from(document.querySelectorAll('#choiceViewport .choice')).filter((b) => b.offsetWidth).map((b) => b.getBoundingClientRect().bottom); return Math.max(...l) <= v.bottom + 1; })); await look('dialogue', 6);
  await at('ch6-fatal-pudding'); await page.evaluate((id) => { const g = window.CYOA_GAME; g.flow.choose(g.ui.cards.findIndex((c) => c.id === id)); }, START['ch6-fatal-pudding'].next.choice);
  await page.waitForFunction(() => { const g = window.CYOA_GAME, b = document.body.dataset; if (g.endPresentation.isOpen()) return true; if (b.phase === 'typing') g.flow.skip(); if (b.phase === 'choosing' && g.ui.cards.length === 1 && g.ui.cards[0].id === '__continue') g.flow.choose(0); return false; }, null, { timeout: T, polling: 50 }); await page.waitForTimeout(250); await look('popup', 2);
  await page.evaluate(() => window.CYOA_RECOVERY.fail()); await page.waitForTimeout(100); await look('notice', 1);
}, { sizes: [[1920, 1080], [1366, 768], [1280, 720], [1024, 768]] });

(async () => {
  const wanted = process.argv.slice(2), chosen = cases.filter((c) => !wanted.length || wanted.some((w) => c.name.includes(w)));
  if (!chosen.length) throw new Error('no such case; there are: ' + cases.map((c) => c.name).join(', '));
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port; if (process.env.SHOTS) fs.mkdirSync(OUT, { recursive: true });
  let all = 0, failed = 0;
  const browsers = require('./qa-browsers.js')(), R = require('./suite-results.js')('loading_layout_qa_results.json', { runs: browsers.length * chosen.reduce((n, c) => n + c.sizes.length, 0), browsers, partial: wanted.length > 0 || ROOT !== HERE });
  for (const name of browsers) {
    const browser = await pw[name].launch(name === 'firefox' ? { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } : { args: ['--mute-audio'] });
    for (const c of chosen) for (const [width, height] of c.sizes) {
      const t0 = Date.now(), run = c.name + ' ' + width + 'x' + height, ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), x = { errors: [] }; let n = 0, bad = 0; Object.assign(srv, { faults: {}, hits: {}, held: [] });
      x.blank = await ctx.newPage(); await x.blank.goto(base + '/blank'); x.put = (save) => x.blank.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); localStorage.setItem('cyoa-settings', '{"printer":"off","motion":"reduced"}'); return new Promise((d) => { const q = indexedDB.deleteDatabase('cyoa-save-guard'); q.onsuccess = q.onerror = q.onblocked = () => d(); }); }, [KEY, save]);
      x.note = (t) => { R.note(name, run, t); console.log('  note [' + name + '] ' + t); }; x.check = (what, ok, d) => { n++; all++; R.add(name, run, what, ok, d); if (!ok) { bad++; failed++; console.log('FAIL [' + name + ' / ' + c.name + ' ' + width + '] ' + what + (d === undefined ? '' : ' ' + J(d).slice(0, 700))); } };
      x.shot = async (page, f) => { if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, name + '-' + width + '-' + f + '.png') }); };
      const page = await ctx.newPage(); page.base = base; page.setDefaultTimeout(T); page.on('pageerror', (e) => x.errors.push(String(e))); await page.addInitScript(WATCH);
      try { await x.put(null); await c.fn(x, page); if (c.name !== 'missing' && c.name !== 'shared-file') x.check('no error was thrown', !x.errors.length, x.errors); } catch (e) { x.check('ran to its end', false, String(e.message).split('\n')[0]); }
      if (bad) await R.picture(ctx, OUT, name + '-' + run);
      await ctx.close(); R.ran(name, run, (Date.now() - t0) / 1000); console.log(name + ' ' + c.name + ' ' + width + 'x' + height + ': ' + (n - bad) + '/' + n + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    }
    await browser.close();
  }
  const good = R.finish(); console.log('loading and layout QA ' + (all - failed) + '/' + all + (failed ? ' FAILED' : ' passed') + ' (' + chosen.length + ' of ' + cases.length + ' cases)'); process.exit(good ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
