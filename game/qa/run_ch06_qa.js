#!/usr/bin/env node
// Browser acceptance of Chapter 6 - At Your Service (docs/114), in the real game, Chromium and Firefox. Every save is a real
// playthrough (tools/review/build-review-starts.js + build-review-starts-ch06.js: real paths, real dice).
//
//   printer     Chapter 5 -> 6 from each of the five surviving endings (service road launched and walked): Form 27B-6
//               plays once after the ending's CONTINUE (seven encountered chapters, 06 AT YOUR SERVICE typed on the
//               joined second sheet, the selected 9.68 s timing); one committed step; Chapter 6 opens at ch6_arrival with
//               exactly that arrival's paragraph and the shared opening once; the exterior at exact 4x NEAREST
//   noreplay    a reload in Chapter 6, RETRY and CHECKPOINT after a Chapter 6 death never print again
//   art         every Chapter 6 review moment, after its input: the on-screen layers are the engine's own selection
//               (scene state, conditional Focus state, portrait pose and conversation background), each equal to its
//               approved PNG: scenes at exact 4x, portraits / backgrounds / Focus A at 1x
//   coverage    every one of the 76 records' story images and the 7 bound Focus alternates was shown and compared
//   gestures    the seven silent SHOW / USE gestures: no echo, the destination narrates them
//   fatal       each of the seven deaths: its popup with its approved art at exact 2x (628x412), RETRY, CHECKPOINT, EXIT
//   departures  the four surviving departures end with one CONTINUE into Chapter 7 (docs/116)
//   glyph       the facilities sign BREAKFAST · LUNCHEON · DINNER is presented (dash fallback) with no error
//   console     no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_ch06_qa.js
// Writes game/qa/ch06_qa_results.json and game/qa/ch06_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch06_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const { story } = require('../content/story.generated.js');
const N = story.chapters['chapter-06'].nodes;
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/catering.provenance.json'), 'utf8'));
const COND = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/catering.conditional-art.json'), 'utf8'));
const DEATHS = require('../content/death-presentations.generated.js').entries;
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
}
// Pixels on screen vs the source PNGs at an integer scale (as run_ch05_qa.js / run_ch02_art_qa.js): the shell frame's own
// alpha and the development draft stamp are masked.
// crop: also save the compared region, exactly as displayed (review captures at the game's display scale).
async function pixels(page, region, layers, crop) {
  await page.waitForFunction(() => { const n = document.getElementById('itemNotice'); return !n || getComputedStyle(n).display === 'none'; }, null, { timeout: 20000 });
  const r = await page.evaluate((id) => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, region);
  const shot = await page.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
  if (crop) fs.writeFileSync(crop, shot);
  return page.evaluate(async ({ b64, layers, box }) => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('load ' + src.slice(0, 60))); i.src = src; });
    const s = await load('data:image/png;base64,' + b64);
    const W = s.naturalWidth, H = s.naturalHeight;
    const a = document.createElement('canvas'); a.width = W; a.height = H; const ac = a.getContext('2d'); ac.drawImage(s, 0, 0);
    const e = document.createElement('canvas'); e.width = W; e.height = H; const ec = e.getContext('2d'); ec.imageSmoothingEnabled = false;
    for (const l of layers) { const im = await load(l.url + '?px'); ec.drawImage(im, l.x, l.y, im.naturalWidth * l.scale, im.naturalHeight * l.scale); }
    const st = document.getElementById('draftStamp'), sr = st && st.style.display !== 'none' ? st.getBoundingClientRect() : null;
    const shell = document.getElementById('shell'), shr = shell.getBoundingClientRect();
    const m = document.createElement('canvas'); m.width = W; m.height = H; const mc = m.getContext('2d');
    if (box.mask) mc.drawImage(await load(shell.currentSrc || shell.src), shr.x - box.x, shr.y - box.y, shr.width, shr.height);
    const M = mc.getImageData(0, 0, W, H).data, A = ac.getImageData(0, 0, W, H).data, E = ec.getImageData(0, 0, W, H).data;
    let n = 0, bad = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (sr && box.x + x >= sr.left - 1 && box.x + x < sr.right + 1 && box.y + y >= sr.top - 1 && box.y + y < sr.bottom + 1) continue;
      const i = (y * W + x) * 4;
      if (M[i + 3] !== 0) continue;
      n++;
      if (Math.abs(A[i] - E[i]) > 3 || Math.abs(A[i + 1] - E[i + 1]) > 3 || Math.abs(A[i + 2] - E[i + 2]) > 3) bad++;
    }
    return { n, bad, W, H };
  }, { b64: shot.toString('base64'), layers, box: Object.assign(r, { mask: region !== 'endArt' }) });
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + server.address().port;
  const KEY = 'cyoa-save:' + box.REVIEW_STARTS.story;
  const SEED = '/__qa_seed__';
  const INFLIGHT = new WeakMap();
  const browsers = require('./qa-browsers.js')();
  for (const name of browsers) {
    const browser = await pw[name].launch();
    const errs = [];
    const shown = new Set(); // approved paths shown and pixel-compared in this browser
    const page0 = async () => {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      INFLIGHT.set(page, 0);
      page.on('request', (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) + 1); });
      const ended = (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) - 1); };
      page.on('requestfinished', ended); page.on('requestfailed', ended);
      await page.route(BASE + SEED, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><title>seed</title>' }));
      return { ctx, page };
    };
    const imagesIdle = async (page) => { const t = Date.now(); while (INFLIGHT.get(page) > 0) { if (Date.now() - t > 30000) throw new Error('images still downloading'); await page.waitForTimeout(50); } };
    const load = async (page, id) => {
      await imagesIdle(page);
      await page.goto(BASE + SEED);
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, START[id].save]);
      await page.goto(BASE + '/game/index.html?nomenu');
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    };
    const settle = (page) => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 120000 });
    const take = (page, inp) => page.evaluate((n) => { const G = window.CYOA_GAME; if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, inp);
    const pageOn = async (page) => { for (let i = 0; i < 40 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(page, { choice: '__continue' }); await settle(page); } };
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node,
      printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0) }));
    // The engine's own selection for the presented state, as approved file paths, and what is on screen.
    const layers = (page) => page.evaluate(() => {
      const G = window.CYOA_GAME, S = G.story, v = G.flow.view(), a = S.assets, cond = G.rules.artAt(S, G.state);
      const condPath = (sk, id) => id && (a.artStates[sk] || []).find((x) => x.id === id).path;
      const want = { mode: v.mode, scene: null, focus: null, background: null, pose: null };
      if (v.mode === 'narrative') want.scene = v.sceneArt.replace ? a.sceneStates[v.scene].find((x) => x.id === v.sceneArt.replace).path : a.scenes[v.scene];
      if (v.mode === 'focus') want.focus = condPath('focus:' + v.focus, cond.focus.id) || a.focus[v.focus];
      if (v.mode === 'dialogue') { const p = a.portraits[v.portrait.id]; want.background = p.backgrounds[v.portrait.background]; want.pose = p.poses[v.portrait.pose]; }
      // The game sets src relative to game/index.html (../art/...): compare repository paths.
      const src = (id) => { const n = document.getElementById(id); return n && n.parentNode && n.getAttribute('src') ? n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, '') : null; };
      const sized = Array.from(document.querySelectorAll('#scene img.art, #portrait img.art')).every((i) => i.complete && i.naturalWidth > 0 && i.width === i.naturalWidth * (i.closest('#scene') ? 4 : 1));
      const off = [G.TUNING.portrait.backgroundX, G.TUNING.portrait.backgroundY];
      return { node: G.state.node, want, dom: { scene: src('sceneArt'), focus: src('focusArt'), background: src('portraitBackground'), pose: src('portraitNpc') }, sized, off };
    });
    async function verifyArt(page, B, label) {
      const L = await layers(page), w = L.want;
      const crop = B === 'chromium' ? path.join(OUT, 'crop-' + label.replace(/[^a-z0-9-]+/gi, '_') + '.png') : null;
      if (w.mode === 'narrative') {
        const px = await pixels(page, 'scene', [{ url: '/' + w.scene, scale: 4, x: 0, y: 0 }], crop);
        check(B, 'art', label + ' (' + L.node + '): scene ' + w.scene + ' = the engine\'s selection, approved PNG at exact 4x NEAREST', L.dom.scene === w.scene && L.sized && px.n > 900000 && px.bad === 0, { dom: L.dom.scene, w: w.scene, px });
        shown.add(w.scene);
      } else if (w.mode === 'focus') {
        const px = await pixels(page, 'focusArt', [{ url: '/' + w.focus, scale: 1, x: 0, y: 0 }], crop);
        check(B, 'art', label + ' (' + L.node + '): Focus A ' + w.focus + ' = the engine\'s selection (conditional state included), approved PNG at 1x', L.dom.focus === w.focus && L.sized && px.n > 100000 && px.bad === 0, { dom: L.dom.focus, w: w.focus, px });
        shown.add(w.focus);
      } else if (w.mode === 'dialogue') {
        const px = await pixels(page, 'portrait', [{ url: '/' + w.background, scale: 1, x: L.off[0], y: L.off[1] }, { url: '/' + w.pose, scale: 1, x: L.off[0], y: L.off[1] }], crop);
        check(B, 'art', label + ' (' + L.node + '): conversation background + portrait = the engine\'s selection, approved PNGs at 1x', L.dom.background === w.background && L.dom.pose === w.pose && L.sized && px.n > 100000 && px.bad === 0, { dom: L.dom, w, px });
        shown.add(w.background); shown.add(w.pose);
      }
      return L;
    }
    const B = name;
    let { ctx, page } = await page0();

    // printer -----------------------------------------------------------------------------------------------
    const arrival = N.ch6_arrival.text;
    const sharedParas = arrival.filter((r) => typeof r === 'string').join('\n').split('\n').filter((p) => p !== ''); // every newline starts a paragraph (toParas)
    const ENDS = [['ch5-end-service-gate', 'ch5_exit_route', 'service_pedestrian_gate'], ['ch5-end-dispatch-gate', 'ch5_exit_route', 'dispatch_gate'], ['ch5-end-towpath', 'ch5_exit_route', 'canal_towpath'],
      ['ch5-end-road-launched', 'ch5_exit_approach', 'launched'], ['ch5-end-road-walked', 'ch5_exit_approach', 'walked']];
    for (const [id, f, v] of ENDS) {
      await load(page, id); await settle(page);
      const s0 = await st(page);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
      const t0 = Date.now();
      const cur = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
      const pages = await page.evaluate(() => document.querySelectorAll('#printTransition .paper-page').length);
      await page.waitForTimeout(5200);
      await page.screenshot({ path: path.join(OUT, B + '-printer-' + id + '.png') });
      await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 20000 });
      const dur = (Date.now() - t0) / 1000;
      await settle(page);
      const s1 = await st(page);
      const titles = cur.rows.map((r) => r.number + ' ' + r.title).join(' | ');
      check(B, 'printer', id + ': plays once at the Chapter 5 -> 6 boundary after the ending\'s CONTINUE, with one committed step', s0.chapter === 'chapter-05' && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-06' && s1.node === 'ch6_arrival' && s1.count === 1 && s1.printer === 'done', { s0, s1 });
      check(B, 'printer', id + ': seven encountered chapters; 06 AT YOUR SERVICE typed as the new row on the joined second sheet, in the selected timing',
        /^00 THE LAST GOOD DAY \| 01 HOUSE OF TOMORROW \| .* \| 05 FOR YOUR PROTECTION \| 06 AT YOUR SERVICE$/.test(titles) && cur.rows.length === 7 && pages === 2 && Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { titles, pages, dur, total: cur.total });
      const shownParas = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch6_arrival' && e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).filter((p) => p !== ''));
      const mine = arrival.find((r) => r && r.if && r.if.flagIs[0] === f && r.if.flagIs[1] === v).desc;
      const others = arrival.filter((r) => r && r.if && r.desc !== mine).map((r) => r.desc);
      // Runs join into one paragraph unless the text starts a new one (docs/72 section 2.3): the arrival sentence opens the first shared paragraph.
      const want = [mine + ' ' + sharedParas[0]].concat(sharedParas.slice(1));
      check(B, 'printer', id + ': the opening is exactly this arrival\'s sentence (opening the first shared paragraph) and the shared opening, each once', JSON.stringify(shownParas) === JSON.stringify(want)
        && others.every((p) => !shownParas.some((x) => x.indexOf(p) !== -1)), shownParas.slice(0, 2));
      await pageOn(page);
      await verifyArt(page, B, id + ' opening');
      if (id === 'ch5-end-service-gate') check(B, 'glyph', 'the facilities sign (BREAKFAST · LUNCHEON · DINNER) was presented with no error (dash fallback; screenshot ' + B + '-opening-' + id + '.png)',
        sharedParas.some((p) => p.includes('BREAKFAST · LUNCHEON · DINNER')) && shownParas.some((p) => p.includes('BREAKFAST · LUNCHEON · DINNER')) && !errs.length, errs.slice(0, 3));
      await page.screenshot({ path: path.join(OUT, B + '-opening-' + id + '.png') });
    }

    // noreplay ----------------------------------------------------------------------------------------------
    {
      const a = await st(page);
      await imagesIdle(page);
      await page.reload();
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
      const saw = await page.evaluate(() => !!document.getElementById('printTransition'));
      await settle(page);
      const b = await st(page);
      check(B, 'noreplay', 'a reload in Chapter 6 resumes at the same step without the printer', !saw && b.count === 0 && b.steps === a.steps && b.node === a.node, { a, b, saw });
      const fid = Object.keys(START).find((k) => /^ch6-fatal-/.test(k));
      for (const kind of ['retry', 'checkpoint']) {
        await load(page, fid); await settle(page);
        await take(page, START[fid].next);
        for (let i = 0; i < 60 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
        const c0 = await st(page), open = await page.evaluate((k) => window.CYOA_GAME.endPresentation.isOpen() && window.CYOA_GAME.flow.restoreAvailable(k), kind);
        await page.evaluate((k) => window.CYOA_GAME.flow.restore(k), kind);
        await settle(page);
        const c1 = await st(page), attempt = await page.evaluate(() => window.CYOA_GAME.state.attempt || 0);
        check(B, 'noreplay', kind.toUpperCase() + ' after a Chapter 6 death restores ' + (kind === 'retry' ? 'the deciding state' : 'the Chapter 6 entry') + ' in a new attempt, without the printer',
          open && c1.chapter === 'chapter-06' && (kind === 'retry' ? c1.node === START[fid].node.split(':')[1] : c1.node === 'ch6_arrival') && attempt >= 1 && c1.count === c0.count
          && !(await page.evaluate(() => !!document.getElementById('printTransition'))), { c0, c1, attempt, open });
      }
    }

    // art + gestures + departures ---------------------------------------------------------------------------
    // ch6-end-* (docs/116) stand on the surviving departures themselves, for the Chapter 7 bridge: run_ch07_qa.js plays them.
    const moments = Object.keys(START).filter((k) => /^ch6-/.test(k) && !/^ch6-fatal-/.test(k) && !/^ch6-end-/.test(k));
    for (const id of moments) {
      await load(page, id); await settle(page);
      const s = START[id], inp = s.next;
      const e0 = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
      await take(page, inp);
      await settle(page);
      if (/^ch6-(show|use)-/.test(id)) {
        const e1 = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
        const from = N[s.node.split(':')[1]], e = from[inp.verb][inp.item], now = await page.evaluate(() => window.CYOA_GAME.state.node);
        check(B, 'gestures', id + ': ' + inp.verb.toUpperCase() + ' from the inventory echoes nothing and goes to ' + e.to, e1 === e0 && now === e.to, { e0, e1, now });
      }
      // Moments whose art the target state names are checked on the presented node (and every following CONTINUE page).
      await verifyArt(page, B, id);
      await pageOn(page);
      if (/^ch6-exit-/.test(id)) {
        const cards = await page.evaluate(() => window.CYOA_GAME.ui.cards.map((c) => ({ id: c.id, kind: c.kind, text: c.text })));
        const node = await page.evaluate(() => window.CYOA_GAME.state.node);
        // docs/116: the departures hand off into Chapter 7 (BEGIN AGAIN only until Chapter 7 existed).
        check(B, 'departures', id + ': ' + node + ' is a surviving ending offering exactly one CONTINUE into Chapter 7', N[node] && N[node].end && cards.length === 1 && cards[0].kind === 'continue' && cards[0].id === 'continue_to_chapter_07_' + node && /CONTINUE/.test(cards[0].text), { node, cards });
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    // fatal -------------------------------------------------------------------------------------------------
    for (const id of Object.keys(START).filter((k) => /^ch6-fatal-/.test(k))) {
      await load(page, id); await settle(page);
      await take(page, START[id].next);
      for (let i = 0; i < 80 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
      const pop = await page.evaluate(() => {
        const G = window.CYOA_GAME, r = document.getElementById('endPresentation'), img = document.getElementById('endArt');
        return { open: G.endPresentation.isOpen(), node: G.state.node, entry: r && r.dataset.entry, src: img && img.getAttribute('src'), w: img && img.width, h: img && img.height, nw: img && img.naturalWidth,
          controls: Array.from(document.querySelectorAll('#endPresentation button')).map((x) => x.dataset.label + ':' + x.dataset.available) };
      });
      const entry = DEATHS.find((e) => e.id === 'chapter-06:' + pop.node);
      check(B, 'fatal', id + ': its popup opens with its approved art at exact 2x (628x412), RETRY, CHECKPOINT and EXIT', pop.open && entry && pop.entry === entry.id && (pop.src || '').split('?')[0].replace(/^(\.\.\/|\/)+/, '') === entry.art.path
        && pop.nw === 314 && pop.w === 628 && pop.h === 412 && JSON.stringify(pop.controls) === JSON.stringify(['RETRY:true', 'CHECKPOINT:true', 'EXIT:true']), pop);
      if (entry) {
        const px = await pixels(page, 'endArt', [{ url: '/' + entry.art.path, scale: 2, x: 0, y: 0 }], B === 'chromium' ? path.join(OUT, 'crop-' + id + '.png') : null);
        check(B, 'fatal', id + ': ' + entry.art.path + ' on screen = the approved PNG at exactly 2x', px.n === 628 * 412 && px.bad === 0, px);
        shown.add(entry.art.path);
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    // coverage ----------------------------------------------------------------------------------------------
    // The entrance default never shows: its three narrative nodes always show the extended tray (the storyboard binding plan,
    // CH6_STORYBOARD_INTEGRATION section 5); validate_ch06 intake proves its bytes. Asserted here, not assumed.
    const ENTRANCE = 'art/scenes/Ch6_at_your_service/cafeteria/entrance.png';
    const entranceNodes = Object.keys(N).filter((id) => N[id].mode === 'narrative' && N[id].scene === 'catering/entrance');
    const tray = (story.assets.sceneStates['catering/entrance'] || []).find((st) => st.id === 'tray_extended');
    check(B, 'coverage', 'the entrance default is never on screen: every entrance narrative node always shows the extended tray', entranceNodes.length === 3 && tray && !tray.if && entranceNodes.every((id) => tray.at.includes('chapter-06:' + id)), entranceNodes);
    const want = PROV.images.filter((i) => i.path !== ENTRANCE).map((i) => i.path).concat(COND.references.filter((r) => !r.unbound).map((r) => r.path))
      .concat(require('./final_release.js').added.filter((r) => r.path.includes('/Ch6_')).map((r) => r.path)); // + the empty-hook landing (docs/121, FR59)
    const missed = want.filter((p) => !shown.has(p));
    check(B, 'coverage', 'every other Chapter 6 image (75 records + 8 bound Focus alternates + the empty-hook landing) was shown in play and pixel-compared (' + want.length + ')', !missed.length, missed);
    await ctx.close();
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch06_qa_results.json'), JSON.stringify({ suite: 'ch06-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 6 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
