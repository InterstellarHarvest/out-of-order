#!/usr/bin/env node
// Form 27B-6 artwork preloading (game issue #31), in the real game, Chromium and Firefox. The printer must never start
// over a paper sheet that is still downloading: js/chapter-transition.js decodes the paper, the printer slot and (new
// game) the menu painting through G.decodeImages before it mounts the overlay. The art, the 9.68 s / 7.13 s plans, skip,
// reduced motion and every state rule are unchanged. Every save is a real playthrough (tools/review/build-review-starts.js).
//
// This suite's own server can slow the paper (streamed in chunks over a few seconds: a genuinely partial download),
// hold it (no bytes until released), or cut it off half way (the connection drops: an interrupted download).
//
//   slow         Chapter 3 -> 4 with the paper streamed over 4 s: nothing of the printer shows while it downloads
//                (the stage stays frozen, the boundary step is already committed once); the printer appears only after
//                the server has sent the last byte, every sheet image complete at its native 1024x1536; then the
//                unchanged 9.68 s plan plays in 9.6-11 s; one step, printer 'done'
//   nocache      the same with the paper never cached (no-store): the overlay's own images are fetched again, and it is
//                still mounted only once they are whole
//   interrupted  the first paper download is cut off half way: the game retries once and the printer then plays whole
//   unavailable  every paper download is cut off: the printer is never shown (no partial sheet, ever); the boundary
//                completes as a skip ('unavailable'), Chapter 4 opens and can be played; one step
//   skip-loading Escape while the paper is still downloading: the printer is never shown, 'skipped', one step
//   skip-shown   a pointer press once the (slowly loaded) printer shows completes it at once, 'skipped', one step
//   reload       a reload while the paper is held lands in Chapter 4: no printer, no second step
//   newgame      a new game with the paper held: no overlay until it arrives, then only the Prologue row on the
//                approved menu painting (decoded too) in the 7.13 s plan; Enter skips; step 1
//   repeated     one page, two boundaries (Prologue -> 1, then 1 -> 2 by replaying the same real playthrough's
//                decisions): the paper and slot are requested once and reused; both printers play whole
//   reduced      prefers-reduced-motion with the paper slowed: the printer still waits for it, then completes; one step
//   console      no page or console errors, except (interrupted / unavailable only) the deliberately cut paper request
//
//   NODE_PATH=<playwright install> node game/qa/run_printer_preload_qa.js
// Writes game/qa/printer_preload_qa_results.json and game/qa/printer_preload_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'printer_preload_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tools/review/review-starts.generated.js'), 'utf8'), { window: box });
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const PAPER = '/art/ui/chapter_transition/form-27b6-blank-v01.png';
const SLOT = '/art/ui/chapter_transition/printer-slot-v01.png';
const MENU = '/art/ui/main_menu/entrance_plaza.png';
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 900)));
}

// The network the test controls: how the next paper requests are served, and what was served when.
const net = { mode: 'normal', ms: 0, cuts: 0, release: null, log: [] };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  // The seed page is served here, not through page.route: Playwright turns the HTTP cache off while any route is set,
  // which would make the browser fetch the paper again where a real visitor's cache would not.
  if (url === '/__qa_seed__') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><meta charset="utf-8"><title>seed</title>'); }
  const p = path.join(ROOT, url);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  // As GitHub Pages serves the game (cache-control: max-age=600); the nocache scenario turns caching off for the paper.
  const head = { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': url === PAPER && net.nocache ? 'no-store' : 'max-age=600' };
  if (url === SLOT || url === MENU) net.log.push({ url, at: Date.now() });
  if (url !== PAPER) { res.writeHead(200, head); return fs.createReadStream(p).pipe(res); }
  const body = fs.readFileSync(p);
  const entry = { url, at: Date.now(), mode: net.mode, last: null, done: null, cut: false }; // last: when the final byte was written
  net.log.push(entry);
  if (net.mode === 'normal') { res.writeHead(200, Object.assign(head, { 'content-length': String(body.length) })); entry.last = Date.now(); return res.end(body, () => { entry.done = Date.now(); }); }
  res.writeHead(200, Object.assign(head, { 'content-length': String(body.length) }));
  if (net.mode === 'cut' && net.cuts > 0) {
    net.cuts--;
    entry.cut = true;
    res.write(body.subarray(0, body.length >> 1), () => setTimeout(() => res.destroy(), 150));
    return;
  }
  if (net.mode === 'hold') {
    const send = () => { entry.last = Date.now(); res.end(body, () => { entry.done = Date.now(); }); };
    if (net.release === 'now') send(); else net.release = send;
    req.on('close', () => { if (net.release === send) net.release = null; });
    return;
  }
  // slow (or 'cut' after its cuts are spent: normal speed): stream in 32 KB chunks spread over net.ms
  const chunk = 32768, n = Math.ceil(body.length / chunk), gap = net.mode === 'slow' ? net.ms / n : 0;
  let i = 0, closed = false;
  req.on('close', () => { closed = true; });
  const pump = () => {
    if (closed) return;
    if (i >= n) return res.end(() => { entry.done = Date.now(); });
    if (i === n - 1) entry.last = Date.now();
    res.write(body.subarray(i * chunk, (i + 1) * chunk));
    i++;
    setTimeout(pump, gap);
  };
  pump();
});
const setNet = (mode, extra) => { net.mode = mode; net.ms = 0; net.cuts = 0; net.release = null; net.nocache = false; Object.assign(net, extra || {}); };
// Release a held paper, and let any later request through at once.
const release = () => { const f = net.release; net.release = 'now'; if (typeof f === 'function') f(); };
const paperLog = (since) => net.log.filter((e) => e.url === PAPER && e.at >= since);

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + server.address().port;
  const KEY = 'cyoa-save:' + box.REVIEW_STARTS.story;
  const SEED = '/__qa_seed__';
  const INFLIGHT = new WeakMap();
  const browsers = (process.env.QA_BROWSERS || 'chromium,firefox').split(',');
  for (const name of browsers) {
    // A new browser process for every scenario: Firefox keeps decoded images in a process-wide cache that outlives a
    // context, so an earlier scenario's paper would otherwise stand in for one this scenario cuts off.
    let browser = await pw[name].launch();
    const B = name;
    let errs = [];
    const page0 = async (opts) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opts || {}));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push({ text: e.message, url: '' }));
      page.on('console', (m) => { if (m.type() === 'error') errs.push({ text: m.text(), url: (m.location() || {}).url || '' }); });
      INFLIGHT.set(page, 0);
      page.on('request', (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) + 1); });
      const ended = (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) - 1); };
      page.on('requestfinished', ended);
      page.on('requestfailed', ended);
      // Every overlay the page ever mounts, with the state of its sheet images at that moment.
      await page.addInitScript(() => {
        window.__printerSeen = [];
        new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => {
          if (n.id !== 'printTransition') return;
          window.__printerSeen.push({ at: Date.now(), imgs: Array.from(n.querySelectorAll('img')).map((i) => ({ src: i.getAttribute('src'), complete: i.complete, w: i.naturalWidth, h: i.naturalHeight })) });
        }))).observe(document, { childList: true, subtree: true });
      });
      return { ctx, page };
    };
    const imagesIdle = async (page) => { const t = Date.now(); while (INFLIGHT.get(page) > 0) { if (Date.now() - t > 30000) throw new Error('images still downloading'); await page.waitForTimeout(50); } };
    const load = async (page, id, query) => {
      await imagesIdle(page);
      await page.goto(BASE + SEED);
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, id ? START[id].save : null]);
      await page.goto(BASE + '/game/index.html' + (query ? query + '&nomenu' : '?nomenu')); // ?nomenu: past the main menu (game issue #37)
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    };
    const settle = (page) => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 120000 });
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node,
      printer: document.body.dataset.printer || null, art: document.body.dataset.printerArt || null, count: +(document.body.dataset.printerCount || 0),
      open: !!document.getElementById('printTransition'), loading: window.CYOA_GAME.chapterTransition.isLoading(), phase: document.body.dataset.phase }));
    const seen = (page) => page.evaluate(() => window.__printerSeen);
    const wholeSheets = (s, w, h) => s.imgs.length > 0 && s.imgs.every((i) => i.complete && i.w > 0) && s.imgs.filter((i) => /form-27b6-blank-v01\.png$/.test(i.src)).every((i) => i.w === w && i.h === h);
    const opened = (page, ms) => page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: ms || 20000 });
    const closed = (page, ms) => page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: ms || 20000 });
    const consoleClean = (scenario, allowCut) => {
      const bad = errs.filter((e) => !(allowCut && (e.url.endsWith(PAPER) || e.text.includes('form-27b6-blank-v01.png'))));
      check(B, 'console', scenario + ': no page or console errors' + (allowCut ? ' beyond the deliberately cut paper request' : ''), bad.length === 0, bad.slice(0, 4));
      errs = [];
    };
    let { ctx, page } = await page0();

    // slow -----------------------------------------------------------------------------------------------
    {
      await load(page, 'ch3-presenter_help_end-pass'); await settle(page);
      const s0 = await st(page);
      setNet('slow', { ms: 4000 });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1500);
      const during = await st(page);
      await page.screenshot({ path: path.join(OUT, B + '-slow-loading.png') });
      await opened(page);
      const tOpen = Date.now();
      const log = paperLog(t0);
      const cur = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
      await closed(page);
      const dur = (Date.now() - tOpen) / 1000;
      await settle(page);
      const s1 = await st(page);
      const views = await seen(page);
      check(B, 'slow', 'while the paper downloads nothing of the printer shows: the stage is frozen, the boundary step is committed once', !during.open && during.loading && during.art === 'loading' && during.phase === 'transition'
        && during.printer === 'playing' && during.steps === s0.steps + 1 && during.chapter === 'chapter-04', { s0, during });
      check(B, 'slow', 'the printer appears only after the server sent the paper\'s last byte (one request, streamed over 4 s)', log.length === 1 && log[0].last !== null && log[0].last <= tOpen && log[0].last - log[0].at >= 3500, { log, tOpen });
      check(B, 'slow', 'when the overlay mounts, both sheets and both slot images are complete at their native sizes', views.length === 1 && views[0].imgs.length === 4 && wholeSheets(views[0], 1024, 1536)
        && views[0].imgs.filter((i) => /printer-slot-v01\.png$/.test(i.src)).every((i) => i.w === 2172 && i.h === 724), views);
      check(B, 'slow', 'then the unchanged plan: 9.68 s, played in 9.6-11 s; once; printer done; one step', Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11
        && s1.count === 1 && s1.printer === 'done' && s1.art === 'ready' && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04', { total: cur.total, dur, s1 });
      setNet('normal');
      consoleClean('slow', false);
    }

    // nocache --------------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-presenter_help_end-pass'); await settle(page);
      const s0 = await st(page);
      setNet('slow', { ms: 2500, nocache: true });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await opened(page, 30000);
      const tOpen = Date.now();
      await closed(page);
      await settle(page);
      const s1 = await st(page);
      const log = paperLog(t0);
      const views = await seen(page);
      check(B, 'nocache', 'with the paper never cached, every download it needs completes before the overlay mounts, whole', log.length >= 1 && log.every((e) => e.last !== null && e.last <= tOpen)
        && views.length === 1 && wholeSheets(views[0], 1024, 1536), { log, views, tOpen });
      check(B, 'nocache', 'then plays to the end once; one step', s1.printer === 'done' && s1.count === 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04', s1);
      setNet('normal');
      consoleClean('nocache', false);
    }

    // interrupted ----------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-door_reverse_end'); await settle(page);
      const s0 = await st(page);
      setNet('cut', { cuts: 1 });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await opened(page, 30000);
      const tOpen = Date.now();
      await closed(page);
      await settle(page);
      const s1 = await st(page);
      const log = paperLog(t0);
      const views = await seen(page);
      check(B, 'interrupted', 'the first download is cut off half way, the game retries once, and the printer then shows only whole sheets', log.length === 2 && log[0].cut && !log[1].cut && log[1].last !== null && log[1].last <= tOpen
        && views.length === 1 && wholeSheets(views[0], 1024, 1536), { log, views });
      check(B, 'interrupted', 'the printer plays to the end, once, with one step', s1.printer === 'done' && s1.count === 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04', { s0, s1 });
      setNet('normal');
      consoleClean('interrupted', true);
    }

    // unavailable ----------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-paper_problem_end'); await settle(page);
      const s0 = await st(page);
      setNet('cut', { cuts: 99 });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await settle(page);
      const s1 = await st(page);
      const views = await seen(page);
      const cards = await page.evaluate(() => window.CYOA_GAME.ui.cards.length);
      await page.screenshot({ path: path.join(OUT, B + '-unavailable-chapter-04.png') });
      check(B, 'unavailable', 'when the paper cannot be downloaded (two attempts) the printer is never shown: no partial sheet', views.length === 0 && paperLog(t0).length === 2 && paperLog(t0).every((e) => e.cut), { views, log: paperLog(t0) });
      check(B, 'unavailable', 'the boundary completes as a skip: Chapter 4 opens and can be played; one step', s1.printer === 'unavailable' && s1.art === 'unavailable' && s1.count === 1 && s1.steps === s0.steps + 1
        && s1.chapter === 'chapter-04' && cards > 0, { s0, s1, cards });
      setNet('normal');
      consoleClean('unavailable', true);
    }

    // skip-loading ---------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-door_reverse_end'); await settle(page);
      const s0 = await st(page);
      setNet('slow', { ms: 3000 });
      await page.keyboard.press('Enter');
      await page.waitForTimeout(600);
      const during = await st(page);
      await page.keyboard.press('Escape');
      await settle(page);
      await page.keyboard.press('Escape'); // a second key after completion does nothing
      await page.waitForTimeout(300);
      const s1 = await st(page);
      const views = await seen(page);
      check(B, 'skip-loading', 'Escape while the paper downloads: the printer is never shown; skipped once; one step', during.loading && !during.open && views.length === 0
        && s1.printer === 'skipped' && s1.count === 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04' && s1.phase === 'choosing', { during, s1, views });
      await imagesIdle(page);
      setNet('normal');
      consoleClean('skip-loading', false);
    }

    // skip-shown -----------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-door_reverse_end'); await settle(page);
      const s0 = await st(page);
      setNet('slow', { ms: 2500 });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await opened(page);
      const tOpen = Date.now();
      await page.waitForTimeout(800);
      await page.mouse.click(640, 360);
      await closed(page, 5000);
      await settle(page);
      const s1 = await st(page);
      const log = paperLog(t0);
      check(B, 'skip-shown', 'the slowly loaded printer shows only when complete; a pointer press then completes it at once; one step', log.length === 1 && log[0].last <= tOpen
        && s1.printer === 'skipped' && s1.count === 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04', { log, s1 });
      setNet('normal');
      consoleClean('skip-shown', false);
    }

    // reload ---------------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'ch3-paper_problem_end'); await settle(page);
      const r0 = await st(page);
      setNet('hold');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.CYOA_GAME.chapterTransition.isLoading(), null, { timeout: 10000 });
      await page.waitForTimeout(500);
      const during = await st(page);
      // The held request has sent no bytes, so leaving it is not a truncated image; the page is reloaded mid-wait.
      await page.reload();
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
      await settle(page);
      const r1 = await st(page);
      const views = await seen(page);
      check(B, 'reload', 'a reload while the paper is held lands in Chapter 4: no printer, no second step', during.loading && !during.open && views.length === 0
        && r1.count === 0 && !r1.open && r1.chapter === 'chapter-04' && r1.steps === r0.steps + 1, { during, r0, r1 });
      setNet('normal');
      consoleClean('reload', false);
    }

    // newgame --------------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      setNet('hold');
      const t0 = Date.now();
      await load(page, null, '?new');
      await page.waitForFunction(() => window.CYOA_GAME.chapterTransition.isLoading(), null, { timeout: 15000 });
      await page.waitForTimeout(800);
      const during = await page.evaluate(() => ({ open: !!document.getElementById('printTransition'), art: document.body.dataset.printerArt }));
      release();
      await opened(page);
      const views = await seen(page);
      const np = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
      const menuDecoded = await page.evaluate(() => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i.complete && i.naturalWidth === 1672 && i.naturalHeight === 941); i.onerror = () => ok(false); i.src = document.querySelector('#printTransition .scene-menu') ? getComputedStyle(document.querySelector('#printTransition .scene-menu')).backgroundImage.replace(/^url\("?|"?\)$/g, '') : ''; }));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(OUT, B + '-newgame.png') });
      await page.keyboard.press('Enter');
      await settle(page);
      const n1 = await st(page);
      check(B, 'newgame', 'a new game waits for the held paper: no overlay until it arrives', !during.open && during.art === 'loading' && paperLog(t0).length === 1, { during });
      check(B, 'newgame', 'then only the Prologue row, on the approved menu painting (decoded, 1672x941), in the 7.13 s plan; whole sheet', views.length === 1 && wholeSheets(views[0], 1024, 1536)
        && np.scenario === 0 && np.rows.length === 1 && np.rows[0].title === 'THE LAST GOOD DAY' && Math.abs(np.total - (9.68 - 0.6 - 0.75 - 1.2)) < 0.001 && menuDecoded
        && net.log.some((e) => e.url === MENU && e.at >= t0), { np, views, menuDecoded });
      check(B, 'newgame', 'Enter skips; step 1; Prologue', n1.steps === 1 && n1.count === 1 && n1.printer === 'skipped' && n1.chapter === 'prologue-00', n1);
      setNet('normal');
      consoleClean('newgame', false);
    }

    // repeated -------------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0());
      await load(page, 'prologue-00-end'); await settle(page);
      const s0 = await st(page);
      const t0 = Date.now();
      const replay = JSON.parse(START['chapter-01-end'].save).state.taken.filter((t) => t.n > s0.steps);
      // n = s0.steps + 1 is this node's own CONTINUE into Chapter 1: the first printer.
      const plays = [];
      for (const t of replay) {
        await settle(page);
        while (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) {
          await page.evaluate(() => window.CYOA_GAME.flow.choose(0)); await settle(page);
        }
        const node = await page.evaluate(() => window.CYOA_GAME.state.chapter + ':' + window.CYOA_GAME.state.node);
        if (node !== t.at) { check(B, 'repeated', 'replaying the real playthrough reaches ' + t.at, false, { node, t }); break; }
        const before = await st(page);
        await page.evaluate((id) => { const G = window.CYOA_GAME; G.flow.choose(G.ui.cards.findIndex((c) => c.id === id)); }, t.c);
        await page.waitForTimeout(100);
        const after = await st(page);
        if (after.chapter !== before.chapter) { await opened(page); const tOpen = Date.now(); await closed(page); plays.push({ from: before.chapter, to: after.chapter, dur: (Date.now() - tOpen) / 1000 }); }
      }
      await settle(page);
      while (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) { await page.evaluate(() => window.CYOA_GAME.flow.choose(0)); await settle(page); }
      const atEnd = await st(page);
      const second = await page.evaluate(() => { const G = window.CYOA_GAME; return G.ui.cards.length === 1 ? G.ui.cards[0].id : null; });
      if (second) {
        const before = await st(page);
        await page.evaluate(() => window.CYOA_GAME.flow.choose(0));
        await opened(page); const tOpen = Date.now(); await closed(page); await settle(page);
        const after = await st(page);
        plays.push({ from: before.chapter, to: after.chapter, dur: (Date.now() - tOpen) / 1000 });
      }
      const s1 = await st(page);
      const views = await seen(page);
      const paper = paperLog(t0).length;
      const requested = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /form-27b6-blank-v01\.png|printer-slot-v01\.png/.test(r.name)).map((r) => r.name.replace(/^.*\/art\//, 'art/')));
      check(B, 'repeated', 'one page, two real boundaries: Prologue -> 1 and Chapter 1 -> 2, each printer whole and never shortened (9.68 s plan; the exit already waits for the incoming chapter\'s art)', plays.length === 2 && plays[0].from === 'prologue-00' && plays[0].to === 'chapter-01'
        && plays[1].from === 'chapter-01' && plays[1].to === 'chapter-02' && plays.every((p) => p.dur > 9.6) && plays[0].dur < 11 && views.length === 2 && views.every((v) => wholeSheets(v, 1024, 1536)), { plays, atEnd, views: views.length });
      check(B, 'repeated', 'the paper and the slot are each requested once in the page, then reused', paper === 1 && net.log.filter((e) => e.url === SLOT && e.at >= t0).length === 1, { requested, paper });
      check(B, 'repeated', 'two printers counted, chapter 2 reached', s1.count === 2 && s1.printer === 'done' && s1.chapter === 'chapter-02', s1);
      consoleClean('repeated', false);
    }

    // reduced --------------------------------------------------------------------------------------------
    {
      await ctx.close(); await browser.close(); browser = await pw[name].launch(); ({ ctx, page } = await page0({ reducedMotion: 'reduce' }));
      await load(page, 'ch3-presenter_help_end-pass'); await settle(page);
      const s0 = await st(page);
      setNet('slow', { ms: 2500 });
      const t0 = Date.now();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(800);
      const during = await st(page);
      await opened(page);
      const tOpen = Date.now();
      await closed(page);
      await settle(page);
      const s1 = await st(page);
      const log = paperLog(t0);
      const views = await seen(page);
      check(B, 'reduced', 'reduced motion: the printer still waits for the whole paper, then completes; one step', !during.open && during.loading && log.length === 1 && log[0].last <= tOpen
        && views.length === 1 && wholeSheets(views[0], 1024, 1536) && s1.printer === 'done' && s1.count === 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04', { during, log, s1 });
      setNet('normal');
      consoleClean('reduced', false);
    }

    await imagesIdle(page);
    await ctx.close();
    await browser.close();
  }
  server.close();
  fs.writeFileSync(path.join(__dirname, 'printer_preload_qa_results.json'), JSON.stringify({ results }, null, 2) + '\n');
  const failed = results.filter((r) => !r.ok);
  console.log('printer preload QA ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed') + ' (screenshots: ' + OUT + ')');
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
