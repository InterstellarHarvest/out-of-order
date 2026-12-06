#!/usr/bin/env node
// The main menu in the game (game issue #37), Chromium and Firefox. Every save is a real playthrough
// (tools/review/build-review-starts.js).
//
//   first        first launch, no save: the menu, not the game; nothing saved; the lamp settles lit, CONTINUE and then
//                NEW GAME light after it, the kiosk types its status after both; CONTINUE disabled; NEW GAME focused
//   newgame      NEW GAME (no save to replace): the Menu -> Prologue printer plays once over the menu painting (menu
//                gone once it covers it), the Prologue opens at step 1, saved
//   continue     a valid save: CONTINUE focused; Enter resumes exactly that state (node, steps, inventory), no printer
//   confirm      NEW GAME over a save asks first (save unchanged); CONTINUE and Escape keep it; NEW GAME twice
//                starts over, the old save kept as <key>:replaced byte for byte
//   refused      an unreadable save: CONTINUE disabled, the screen says so; NEW GAME starts fresh, the old bytes kept
//                as <key>:refused
//   keyboard     arrows move between the enabled plates only; disabled and unlit plates are not focusable; labels
//   reduced      prefers-reduced-motion: the menu is shown settled at once
//   reload       a reload on the menu shows the menu again and changes nothing
//   bypass       ?nomenu (QA, review starts) and ?new go straight to the game, as before
//   placement    the plates sit at the manifest's percentages of the painting, on the stage
//   console      no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_main_menu_qa.js
// Writes game/qa/main_menu_qa_results.json and game/qa/main_menu_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'main_menu_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tools/review/review-starts.generated.js'), 'utf8'), { window: box });
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/ui/main_menu/manifest.json'), 'utf8'));
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 800)));
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__qa_seed__') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><meta charset="utf-8"><title>seed</title>'); }
  const p = path.join(ROOT, url);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + server.address().port;
  const KEY = 'cyoa-save:' + box.REVIEW_STARTS.story;
  for (const name of (process.env.QA_BROWSERS || 'chromium,firefox').split(',')) {
    const browser = await pw[name].launch();
    const B = name;
    const errs = [];
    const INFLIGHT = new WeakMap();
    const fresh = async (opts) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1920, height: 1080 } }, opts || {}));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      INFLIGHT.set(page, 0);
      page.on('request', (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) + 1); });
      const ended = (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) - 1); };
      page.on('requestfinished', ended); page.on('requestfailed', ended);
      return { ctx, page };
    };
    const idle = async (page) => { const t = Date.now(); while (INFLIGHT.get(page) > 0 && Date.now() - t < 30000) await page.waitForTimeout(50); };
    const open = async (page, save, query) => {
      await page.goto(BASE + '/__qa_seed__');
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, save]);
      await page.goto(BASE + '/game/index.html' + (query || ''));
      await page.waitForFunction(() => ['menu', 'true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    };
    const settled = (page) => page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return m && m.dataset.phase === 'ready' && m.querySelector('.menu-readout').dataset.typing === 'done'; }, null, { timeout: 20000 });
    const menu = (page) => page.evaluate(() => {
      const m = document.getElementById('mainMenu');
      if (!m) return null;
      const plate = (k) => { const b = m.querySelector('[data-plate="' + k + '"]'); const r = b.getBoundingClientRect(); return { look: b.dataset.look, disabled: b.getAttribute('aria-disabled'), tab: b.tabIndex, label: b.getAttribute('aria-label'), r: [r.x, r.y, r.width, r.height] }; };
      return { phase: m.dataset.phase, save: m.dataset.save, confirm: m.dataset.confirm || 'false', text: m.querySelector('.menu-readout').dataset.text, focus: document.activeElement && document.activeElement.dataset.plate || null,
        cont: plate('continue'), neu: plate('newGame'), ready: document.body.dataset.ready };
    });
    const stored = (page) => page.evaluate((k) => ({ save: localStorage.getItem(k), replaced: localStorage.getItem(k + ':replaced'), refused: localStorage.getItem(k + ':refused') }), KEY);
    const game = (page) => page.evaluate(() => ({ chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node, steps: window.CYOA_GAME.state.steps,
      inv: window.CYOA_GAME.state.inventory.join(), printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0), menu: !!document.getElementById('mainMenu'), save: document.body.dataset.save }));
    const choosing = (page) => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 90000 });

    // first + newgame -----------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      await open(page, null);
      const t0 = Date.now();
      const at = async () => ({ t: Date.now() - t0, m: await menu(page), lamp: await page.evaluate(() => Array.from(document.querySelectorAll('#mainMenu .menu-layer')).slice(1).map((i) => +i.style.opacity)) });
      const early = await at();
      await page.waitForTimeout(950);
      const lampSettled = await at();
      await page.waitForTimeout(1300); // ~2.25 s: CONTINUE's circuit done, NEW GAME's begun
      const mid = await at();
      await page.screenshot({ path: path.join(OUT, B + '-first-starting.png') });
      await settled(page);
      const done = await menu(page);
      const s = await stored(page);
      await page.screenshot({ path: path.join(OUT, B + '-first-settled.png') });
      check(B, 'first', 'first launch without a save opens the menu, not the game; nothing is saved', early.m && early.m.ready === 'menu' && !s.save && !(await page.evaluate(() => !!window.CYOA_GAME.state)), { early, s });
      check(B, 'first', 'the lamp starts dark and settles lit (fluorescent off 0, on 1) by ~0.95 s', JSON.stringify(early.lamp) !== JSON.stringify([0, 1]) && JSON.stringify(lampSettled.lamp) === JSON.stringify([0, 1]), { early: early.lamp, settled: lampSettled.lamp });
      check(B, 'first', 'sequential: before 1.05 s neither plate is lettered; then CONTINUE settles before NEW GAME does', early.m.cont.look === 'blank' && early.m.neu.look === 'blank'
        && mid.m.cont.look !== 'blank' && ['blank', 'lit', 'unlit'].includes(mid.m.neu.look), { early: early.m, mid: mid.m });
      check(B, 'first', 'the kiosk types its status after both plates; CONTINUE disabled (no save), NEW GAME focused', done.text === 'NO VISITOR RECORD ON FILE.\nPRESS NEW GAME\nTO BEGIN YOUR VISIT.'
        && done.cont.look === 'disabled' && done.cont.disabled === 'true' && done.cont.tab === -1 && done.neu.disabled === 'false' && done.focus === 'newGame' && done.neu.look === 'hover', done);
      // placement: the plates at the manifest's percentages of the 1672x941 painting covering the 1920x1080 stage
      const sc = Math.max(1920 / 1672, 1080 / 941), oy = (1080 - 941 * sc) / 2;
      const want = (r) => [r.left / 100 * 1672 * sc, r.top / 100 * 941 * sc + oy, r.width / 100 * 1672 * sc, r.height / 100 * 941 * sc];
      const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);
      const L = MAN.layoutPercentOfCanvas;
      check(B, 'placement', 'CONTINUE and NEW GAME sit at the manifest\'s percentages of the painting (within 1 px at 1920x1080)', near(done.cont.r, want(L.continue)) && near(done.neu.r, want(L.newGame)), { cont: done.cont.r, neu: done.neu.r, want: [want(L.continue), want(L.newGame)] });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 20000 });
      const under = await page.evaluate(() => ({ menu: !!document.getElementById('mainMenu'), scenario: window.CYOA_GAME.chapterTransition.current() && window.CYOA_GAME.chapterTransition.current().scenario }));
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, B + '-newgame-printer.png') });
      await choosing(page);
      const g = await game(page);
      const s2 = await stored(page);
      check(B, 'newgame', 'NEW GAME: the Menu -> Prologue printer (scenario 0) plays once; the menu is gone once it covers it; Prologue at step 1, saved', under.scenario === 0 && g.chapter === 'prologue-00'
        && g.count === 1 && g.printer === 'done' && !g.menu && !!s2.save && !s2.replaced, { under, g });
      await idle(page); await ctx.close();
    }

    // continue ------------------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      const raw = START['ch4-bixby'].save;
      const want = JSON.parse(raw).state;
      await open(page, raw);
      await settled(page);
      const m = await menu(page);
      check(B, 'continue', 'a valid save: CONTINUE enabled and focused; the kiosk says a record is on file', m.save === 'ok' && m.cont.disabled === 'false' && m.focus === 'continue'
        && m.text === 'VISITOR RECORD ON FILE.\nCONTINUE YOUR VISIT,\nOR BEGIN A NEW ONE.', m);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 30000 });
      await choosing(page);
      const g = await game(page);
      check(B, 'continue', 'Enter resumes exactly that state (chapter, node, steps, inventory), no printer, menu gone', g.chapter === want.chapter && g.node === want.node && g.steps === want.steps
        && g.inv === want.inventory.join() && g.count === 0 && !g.menu && g.save === 'restored', { g, want: { node: want.node, steps: want.steps } });
      await idle(page); await ctx.close();
    }

    // confirm -------------------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      const raw = START['ch5-squirrels'].save;
      await open(page, raw);
      await settled(page);
      const click = (k) => page.click('#mainMenu [data-plate="' + k + '"]');
      await click('newGame');
      await page.waitForFunction(() => document.querySelector('#mainMenu .menu-readout').dataset.typing === 'done', null, { timeout: 10000 });
      const asked = await menu(page); const s1 = await stored(page);
      await page.screenshot({ path: path.join(OUT, B + '-confirm.png') });
      await click('continue');
      const kept = await menu(page); const s2 = await stored(page);
      await click('newGame');
      await page.keyboard.press('Escape');
      const kept2 = await menu(page);
      check(B, 'confirm', 'NEW GAME over a save asks first on the kiosk screen; nothing starts, the save is unchanged', asked.confirm === 'true' && asked.text.startsWith('A NEW VISIT REPLACES') && s1.save === raw && asked.ready === 'menu', asked);
      check(B, 'confirm', 'CONTINUE and Escape each keep the save and return to the menu as it was (no game started)', kept.confirm === 'false' && kept2.confirm === 'false' && s2.save === raw && kept.ready === 'menu'
        && kept.text.startsWith('VISITOR RECORD ON FILE'), { kept, kept2 });
      await click('newGame'); await click('newGame');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 20000 });
      await page.keyboard.press('Escape'); // skip the printer
      await choosing(page);
      const g = await game(page); const s3 = await stored(page);
      check(B, 'confirm', 'NEW GAME twice starts over: Prologue at step 1; the old save kept as <key>:replaced byte for byte', g.chapter === 'prologue-00' && g.steps === 1 && g.count === 1
        && s3.replaced === raw && !!s3.save && s3.save !== raw, { g, replaced: !!s3.replaced });
      await idle(page); await ctx.close();
    }

    // refused -------------------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      const bad = '{"schema":"cyoa-save-v1","story":"' + box.REVIEW_STARTS.story + '","version":1,"state":{"flags":{"no_such_flag":true}}}';
      await open(page, bad);
      await settled(page);
      const m = await menu(page);
      check(B, 'refused', 'an unreadable save: CONTINUE disabled and the kiosk says it could not be read', m.save === 'refused' && m.cont.disabled === 'true' && m.text.startsWith('YOUR VISITOR RECORD\nCOULD NOT BE READ'), m);
      await page.keyboard.press('Enter'); // NEW GAME is focused; no confirmation for a save that cannot be continued
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 20000 });
      await page.keyboard.press('Escape');
      await choosing(page);
      const s = await stored(page); const g = await game(page);
      check(B, 'refused', 'NEW GAME starts fresh; the unreadable bytes are kept as <key>:refused, not deleted', g.chapter === 'prologue-00' && s.refused === bad && !s.replaced, { s: { refused: s.refused && s.refused.slice(0, 40) }, g });
      await idle(page); await ctx.close();
    }

    // keyboard + reload ---------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      const raw = START['ch4-bixby'].save;
      await open(page, raw);
      const early = await menu(page);
      await settled(page);
      await page.keyboard.press('ArrowDown');
      const a = await menu(page);
      await page.keyboard.press('ArrowDown');
      const b = await menu(page);
      check(B, 'keyboard', 'before the plates light they are not focusable; then arrows move between CONTINUE and NEW GAME; the focused plate shows its approved hover light', early.cont.tab === -1 && early.neu.tab === -1
        && a.focus === 'newGame' && a.neu.look === 'hover' && a.cont.look === 'lit' && b.focus === 'continue', { early: [early.cont.tab, early.neu.tab], a: a.focus, b: b.focus });
      check(B, 'keyboard', 'plates are buttons with readable labels', a.cont.label === 'Continue' && a.neu.label === 'New game');
      await idle(page);
      await page.reload();
      await page.waitForFunction(() => ['menu', 'true'].includes(document.body.dataset.ready), null, { timeout: 60000 });
      const r = await menu(page); const s = await stored(page);
      check(B, 'reload', 'a reload on the menu shows the menu again; the save is untouched', r && r.ready === 'menu' && s.save === raw, { ready: r && r.ready });
      await idle(page); await ctx.close();
    }

    // reduced -------------------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh({ reducedMotion: 'reduce' });
      await open(page, null);
      await page.waitForTimeout(200);
      const m = await menu(page);
      await page.screenshot({ path: path.join(OUT, B + '-reduced.png') });
      check(B, 'reduced', 'prefers-reduced-motion: shown settled at once (lamp lit, plates lit, status typed, NEW GAME focused)', m.phase === 'ready' && m.text.startsWith('NO VISITOR RECORD') && m.neu.look === 'hover' && m.cont.look === 'disabled'
        && (await page.evaluate(() => document.querySelector('#mainMenu .menu-readout').dataset.typing)) === 'done', m);
      await idle(page); await ctx.close();
    }

    // bypass --------------------------------------------------------------------------------------------
    {
      const { ctx, page } = await fresh();
      const raw = START['ch4-bixby'].save;
      await open(page, raw, '?nomenu');
      const g1 = await page.evaluate(() => ({ ready: document.body.dataset.ready, menu: !!document.getElementById('mainMenu') }));
      await idle(page);
      await open(page, null, '?new');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 20000 });
      const g2 = await page.evaluate(() => ({ menu: !!document.getElementById('mainMenu') }));
      await page.keyboard.press('Escape');
      await choosing(page);
      check(B, 'bypass', '?nomenu goes straight to the saved game, ?new straight to a new game (as before)', g1.ready === 'true' && !g1.menu && !g2.menu, { g1, g2 });
      await idle(page); await ctx.close();
    }

    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  fs.writeFileSync(path.join(__dirname, 'main_menu_qa_results.json'), JSON.stringify({ results }, null, 2) + '\n');
  const failed = results.filter((r) => !r.ok);
  console.log('main menu QA ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed') + ' (screenshots: ' + OUT + ')');
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
