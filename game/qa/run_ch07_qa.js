#!/usr/bin/env node
// Browser acceptance of Chapter 7 - Going Nowhere (docs/116), in the real game, Chromium and Firefox. Follows run_ch06_qa.js.
// Every save is a real playthrough (tools/review/build-review-starts-ch07.js: real paths, real dice; a start on the walk's
// full-kit arrival profile says so in its group).
//
//   printer     Chapter 6 -> 7 from each of the four surviving departures (and the public walkway holding all four Chapter 6
//               collectibles): Form 27B-6 plays once after the departure's CONTINUE (eight encountered chapters, 07 GOING
//               NOWHERE typed on the joined second sheet, the selected 9.68 s timing); one committed step; Chapter 7 opens at
//               ch7_arrival with that route's sentence and the belongings sentence for what is carried, each once
//   continuity  the all-four arrival: the strip shows the four Chapter 6 collectibles' approved slot art; a reload resumes
//               holding them
//   noreplay    a reload in Chapter 7, RETRY and CHECKPOINT after a Chapter 7 death never print again
//   play        every Chapter 7 start: the game, given the start's next input, arrives where the engine says
//   art         every Chapter 7 review moment, after its input: the on-screen layers are the engine's own selection (scene,
//               scene state, conditional state and its regions, portrait or whole view, Focus A), each equal to its approved
//               PNG (scenes at exact 4x, portraits / backgrounds / views / Focus A at 1x); conditional states timed to text
//               beats are sampled as the text types
//   coverage    every Chapter 7 story image (scenes, states, portraits, views, Focus) and every bound conditional reference
//               was on screen
//   inventory   SHOW / USE gestures go where the engine says (no echo for a line-less one); each pickup's ITEM RECEIVED notice
//               and approved slot art; each Chapter 7 item's approved inspect art
//   fatal       each of the eight deaths: its popup with its approved art at exact 2x (628x412), RETRY, CHECKPOINT, EXIT
//   exit        ch7_final_exit from each of its three ways in: one CONTINUE (into Chapter 8, docs/117)
//   glyph       the taxi fare sign (cent -> c) and the empty manual toilet (* -> -) are presented with no error
//   console     no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_ch07_qa.js
// Writes game/qa/ch07_qa_results.json and game/qa/ch07_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch07_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const Rules = require('../js/rules.js');
const { story } = require('../content/story.generated.js');
const Strip = require('./inventory_strip.js'); // docs/138
const CH = 'chapter-07';
const N = story.chapters[CH].nodes;
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/transportation.provenance.json'), 'utf8'));
const COND = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/transportation.conditional-art.json'), 'utf8'));
const DEATHS = require('../content/death-presentations.generated.js').entries;
const CH6_ITEMS = ['ch6_educational_wooden_ball', 'ch6_concentrated_emergency_dinner', 'ch6_detachable_selector_handle', 'ch6_complimentary_dinner_voucher'];
const CH7_ITEMS = ['ch7_single_journey_ticket', 'ch7_route27_timetable', 'ch7_flathead_screwdriver', 'ch7_brown_fedora', 'ch7_pocket_periscope'];
const BRIDGES = [['ch6-end-public-walkway', 'public_walkway'], ['ch6-end-exhibition-side', 'exhibition_side'], ['ch6-end-staff-passage', 'staff_passage'], ['ch6-end-dispatch-road', 'dispatch_road'], ['ch6-end-public-walkway-all-four', 'public_walkway']];
// Where the engine says each start's next input goes (the browser must agree).
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m.state; };
const EXPECT = {};
for (const s of box.REVIEW_STARTS.starts.filter((x) => /^ch7-/.test(x.id))) { const t = Rules.step(story, restore(s.id), s.next).state; EXPECT[s.id] = { node: t.node, inv: t.inventory.slice() }; }
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
}
// Pixels on screen vs the source PNGs at an integer scale (run_ch06_qa.js): the shell frame's own alpha and the development
// draft stamp are masked. A layer with `clip` [x, y, w, h] (native pixels) draws only that rectangle (a region state).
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
    for (const l of layers) {
      const im = await load(l.url + '?px');
      if (l.clip) { const [x, y, w, h] = l.clip; ec.drawImage(im, x, y, w, h, l.x + x * l.scale, l.y + y * l.scale, w * l.scale, h * l.scale); }
      else ec.drawImage(im, l.x, l.y, im.naturalWidth * l.scale, im.naturalHeight * l.scale);
    }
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
    // Silent (no audio in this game; every automated browser run is muted anyway).
    const browser = await pw[name].launch(name === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } });
    const errs = [];
    const shown = new Set(); // approved paths shown at rest and pixel-compared in this browser
    const typed = new Set(); // conditional reference paths seen on screen while a text beat typed (sampled)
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
    const ready = (page) => page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    const load = async (page, id) => {
      await imagesIdle(page);
      await page.goto(BASE + SEED);
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, START[id].save]);
      await page.goto(BASE + '/game/index.html?nomenu');
      await ready(page);
    };
    const settle = (page) => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 120000 });
    const take = (page, inp) => page.evaluate((n) => { const G = window.CYOA_GAME; if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, inp);
    const pageOn = async (page, sample) => { for (let i = 0; i < 40 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(page, { choice: '__continue' }); if (sample) await sampleTyping(page); await settle(page); } };
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node,
      printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0) }));
    // Every art layer on screen, as repository paths (the game sets src relative to game/index.html).
    const domArt = () => {
      const rel = (n) => (n && n.getAttribute('src') ? n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, '') : null);
      return Array.from(document.querySelectorAll('#scene img, #portrait img')).filter((n) => n.parentNode && getComputedStyle(n).display !== 'none').map(rel).filter(Boolean);
    };
    // While a passage types, the conditional states timed to its beats come and go: sample what is on screen until it settles.
    async function sampleTyping(page) {
      for (let i = 0; i < 1200; i++) {
        const v = await page.evaluate((f) => ({ art: new Function('return (' + f + ')()')(), phase: document.body.dataset.phase }), domArt.toString());
        v.art.forEach((p) => typed.add(p));
        if (v.phase === 'choosing') break;
        await page.waitForTimeout(40);
      }
    }
    // The engine's own selection for the presented state, as approved file paths, and what is on screen.
    const layers = (page) => page.evaluate(() => {
      const G = window.CYOA_GAME, S = G.story, v = G.flow.view(), a = S.assets, cond = G.rules.artAt(S, G.state);
      const stOf = (sk, id) => (a.artStates[sk] || []).find((x) => x.id === id);
      const want = { mode: v.mode, scene: null, overlay: null, regions: [], focus: null, background: null, pose: null, view: null };
      // The scene aperture shows the scene in every mode (a conversation or close-up has its own aperture).
      {
        const sk = 'scene:' + v.scene, c = cond.scene.id && stOf(sk, cond.scene.id);
        want.scene = c ? c.path : v.sceneArt.replace ? a.sceneStates[v.scene].find((x) => x.id === v.sceneArt.replace).path : a.scenes[v.scene];
        want.overlay = v.sceneArt.overlay ? a.sceneStates[v.scene].find((x) => x.id === v.sceneArt.overlay).path : null;
        want.regions = cond.scene.regions.map((id) => { const s = stOf(sk, id); return { path: s.path, rect: s.region }; });
      }
      if (v.mode === 'focus') { const c = cond.focus.id && stOf('focus:' + v.focus, cond.focus.id); want.focus = c ? c.path : a.focus[v.focus]; }
      if (v.mode === 'dialogue') {
        const p = a.portraits[v.portrait.id];
        if (v.portrait.view) want.view = p.views[v.portrait.view];
        else { const c = cond.background.id && stOf('background:' + v.portrait.background, cond.background.id); want.background = c ? c.path : p.backgrounds[v.portrait.background]; want.pose = p.poses[v.portrait.pose]; }
      }
      const src = (id) => { const n = document.getElementById(id); return n && n.parentNode && n.getAttribute('src') ? n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, '') : null; };
      const regions = Array.from(document.querySelectorAll('#scene [data-region]')).map((n) => ({ path: n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, ''), rect: n.dataset.region.split(',').map(Number) }));
      const sized = Array.from(document.querySelectorAll('#scene img.art, #portrait img.art')).every((i) => i.complete && i.naturalWidth > 0 && i.width === i.naturalWidth * (i.closest('#scene') ? 4 : 1));
      const off = [G.TUNING.portrait.backgroundX, G.TUNING.portrait.backgroundY];
      return { node: G.state.node, want, dom: { scene: src('sceneArt'), overlay: src('sceneOverlay'), regions, focus: src('focusArt'), background: src('portraitBackground'), pose: src('portraitNpc'), view: src('portraitView') }, sized, off };
    });
    async function verifyArt(page, B, label) {
      const L = await layers(page), w = L.want;
      const crop = B === 'chromium' ? path.join(OUT, 'crop-' + label.replace(/[^a-z0-9-]+/gi, '_') + '.png') : null;
      {
        const lay = [{ url: '/' + w.scene, scale: 4, x: 0, y: 0 }].concat(w.overlay ? [{ url: '/' + w.overlay, scale: 4, x: 0, y: 0 }] : [], w.regions.map((r) => ({ url: '/' + r.path, scale: 4, x: 0, y: 0, clip: r.rect })));
        const px = await pixels(page, 'scene', lay, crop && crop.replace(/\.png$/, '-scene.png'));
        check(B, 'art', label + ' (' + L.node + '): scene ' + w.scene + (w.overlay ? ' + ' + w.overlay : '') + (w.regions.length ? ' + ' + w.regions.length + ' region(s)' : '') + ' = the engine\'s selection, approved PNGs at exact 4x NEAREST',
          L.dom.scene === w.scene && L.dom.overlay === w.overlay && JSON.stringify(L.dom.regions) === JSON.stringify(w.regions) && L.sized && px.n > 900000 && px.bad === 0, { dom: L.dom, w, px });
        [w.scene, w.overlay].concat(w.regions.map((r) => r.path)).filter(Boolean).forEach((p) => shown.add(p));
      }
      if (w.mode === 'focus') {
        const px = await pixels(page, 'focusArt', [{ url: '/' + w.focus, scale: 1, x: 0, y: 0 }], crop);
        check(B, 'art', label + ' (' + L.node + '): Focus A ' + w.focus + ' = the engine\'s selection (conditional state included), approved PNG at 1x', L.dom.focus === w.focus && L.sized && px.n > 100000 && px.bad === 0, { dom: L.dom.focus, w: w.focus, px });
        shown.add(w.focus);
      } else if (w.mode === 'dialogue' && w.view) {
        const px = await pixels(page, 'portrait', [{ url: '/' + w.view, scale: 1, x: L.off[0], y: L.off[1] }], crop);
        check(B, 'art', label + ' (' + L.node + '): the whole conversation view ' + w.view + ' = the engine\'s selection, approved PNG at 1x', L.dom.view === w.view && !L.dom.pose && L.sized && px.n > 100000 && px.bad === 0, { dom: L.dom, w, px });
        shown.add(w.view);
      } else if (w.mode === 'dialogue') {
        const px = await pixels(page, 'portrait', [{ url: '/' + w.background, scale: 1, x: L.off[0], y: L.off[1] }, { url: '/' + w.pose, scale: 1, x: L.off[0], y: L.off[1] }], crop);
        check(B, 'art', label + ' (' + L.node + '): conversation background + portrait = the engine\'s selection, approved PNGs at 1x', L.dom.background === w.background && L.dom.pose === w.pose && L.sized && px.n > 100000 && px.bad === 0, { dom: L.dom, w, px });
        shown.add(w.background); shown.add(w.pose);
      }
      return L;
    }
    const strip = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#invWindow .slot[data-item]')).filter((n) => getComputedStyle(n).display !== 'none')
      .map((n) => { const img = n.querySelector('img.item-art'); return { item: n.dataset.item, src: img ? img.getAttribute('src') : null, nw: img ? img.naturalWidth : 0, complete: !!img && img.complete }; }));
    const reveal = async (page, item) => {
      for (const dir of ['#inv-right', '#inv-left']) for (let k = 0; k < 24; k++) {
        const s = await strip(page); if (s.some((x) => x.item === item)) return s;
        if (await Strip.ended(page, dir)) break; // nothing further this way: turn back
        await page.click(dir); await page.waitForFunction(() => !window.CYOA_GAME.inventoryBusy(performance.now()), null, { timeout: 10000 });
      }
      return strip(page);
    };
    const slotOk = (s, item) => { const x = s.find((y) => y.item === item); return !!x && (x.src || '').endsWith(story.items[item].slotArt) && x.complete && x.nw === 96; };
    const B = name;
    const { ctx, page } = await page0();

    // printer + continuity ---------------------------------------------------------------------------------------------
    const arrival = N.ch7_arrival.text;
    for (const [id, route] of BRIDGES) {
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
      check(B, 'printer', id + ': plays once at the Chapter 6 -> 7 boundary after the departure\'s CONTINUE, with one committed step', s0.chapter === 'chapter-06' && s1.steps === s0.steps + 1 && s1.chapter === CH && s1.node === 'ch7_arrival' && s1.count === 1 && s1.printer === 'done', { s0, s1 });
      check(B, 'printer', id + ': eight encountered chapters; 07 GOING NOWHERE typed as the new row on the joined second sheet, in the selected timing',
        /^00 THE LAST GOOD DAY \| 01 HOUSE OF TOMORROW \| .* \| 06 AT YOUR SERVICE \| 07 GOING NOWHERE$/.test(titles) && cur.rows.length === 8 && pages === 2 && Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { titles, pages, dur, total: cur.total });
      const g = await page.evaluate(() => ({ text: window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch7_arrival' && e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).join('\n'),
        inv: window.CYOA_GAME.state.inventory.slice(), bucket: window.CYOA_GAME.state.flags.ch7_inventory_bucket }));
      const mine = arrival.find((r) => r && r.if && r.if.flagIs && r.if.flagIs[0] === 'ch6_exit_route' && r.if.flagIs[1] === route).desc;
      const others = arrival.filter((r) => r && r.if && r.if.flagIs && r.if.flagIs[0] === 'ch6_exit_route' && r.desc !== mine).map((r) => r.desc);
      const bucket = arrival.find((r) => r && r.if && r.if.flagIs && r.if.flagIs[0] === 'ch7_inventory_bucket' && r.if.flagIs[1] === g.bucket);
      check(B, 'printer', id + ': the opening has this route\'s sentence and the belongings sentence for what is carried (' + g.bucket + '), each once', g.text.split(mine).length === 2 && others.every((p) => g.text.indexOf(p) === -1)
        && bucket && g.text.split(bucket.desc).length === 2, { bucket: g.bucket, text: g.text.slice(0, 300) });
      await pageOn(page);
      await verifyArt(page, B, id + ' opening');
      await page.screenshot({ path: path.join(OUT, B + '-opening-' + id + '.png') });
      if (/all-four/.test(id)) {
        let ok = true; const miss = [];
        for (const item of CH6_ITEMS) { const s = await reveal(page, item); if (!slotOk(s, item)) { ok = false; miss.push(item); } }
        check(B, 'continuity', id + ': Chapter 7 opens holding the four Chapter 6 collectibles, each in the strip with its approved slot art', ok && CH6_ITEMS.every((i) => g.inv.filter((x) => x === i).length === 1) && g.bucket === 'many', { miss, inv: g.inv });
        await imagesIdle(page);
        await page.reload(); await ready(page); await settle(page);
        const re = await page.evaluate(() => ({ inv: window.CYOA_GAME.state.inventory.slice(), node: window.CYOA_GAME.state.node, printer: !!document.getElementById('printTransition') }));
        check(B, 'continuity', id + ': a reload in Chapter 7 resumes at ch7_arrival holding them, without the printer', re.node === 'ch7_arrival' && !re.printer && CH6_ITEMS.every((i) => re.inv.filter((x) => x === i).length === 1), re);
      }
    }

    // noreplay ---------------------------------------------------------------------------------------------------------
    {
      const a = await st(page);
      await imagesIdle(page);
      await page.reload(); await ready(page);
      const saw = await page.evaluate(() => !!document.getElementById('printTransition'));
      await settle(page);
      const b = await st(page);
      check(B, 'noreplay', 'a reload in Chapter 7 resumes at the same step without the printer', !saw && b.count === 0 && b.steps === a.steps && b.node === a.node, { a, b, saw });
      const fid = Object.keys(START).find((k) => /^ch7-fatal-/.test(k));
      for (const kind of ['retry', 'checkpoint']) {
        await load(page, fid); await settle(page);
        await take(page, START[fid].next);
        for (let i = 0; i < 80 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
        const c0 = await st(page), open = await page.evaluate((k) => window.CYOA_GAME.endPresentation.isOpen() && window.CYOA_GAME.flow.restoreAvailable(k), kind);
        await page.evaluate((k) => window.CYOA_GAME.flow.restore(k), kind);
        await settle(page);
        const c1 = await st(page), attempt = await page.evaluate(() => window.CYOA_GAME.state.attempt || 0);
        check(B, 'noreplay', kind.toUpperCase() + ' after a Chapter 7 death restores ' + (kind === 'retry' ? 'the deciding state' : 'the Chapter 7 entry') + ' in a new attempt, without the printer',
          open && c1.chapter === CH && (kind === 'retry' ? c1.node === START[fid].node.split(':')[1] : c1.node === 'ch7_arrival') && attempt >= 1 && c1.count === c0.count
          && !(await page.evaluate(() => !!document.getElementById('printTransition'))), { c0, c1, attempt, open });
      }
    }

    // play + art + inventory + exit ---------------------------------------------------------------------------------------
    const moments = Object.keys(START).filter((k) => /^ch7-/.test(k) && !/^ch7-fatal-/.test(k));
    const inspected = new Set();
    for (const id of moments) {
      await load(page, id); await settle(page);
      const s = START[id], inp = s.next;
      const e0 = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
      await take(page, inp);
      await sampleTyping(page);
      await settle(page);
      const now = await page.evaluate(() => ({ node: window.CYOA_GAME.state.node, inv: window.CYOA_GAME.state.inventory.slice(), echoes: window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length,
        notice: Object.assign({}, (document.getElementById('itemNotice') || {}).dataset || {}) }));
      check(B, 'play', id + ': ' + (inp.choice || inp.verb + ' ' + inp.item) + ' arrives where the engine says (' + EXPECT[id].node + ')', now.node === EXPECT[id].node && JSON.stringify(now.inv) === JSON.stringify(EXPECT[id].inv), { now: now.node, want: EXPECT[id] });
      if (/^ch7-(show|use)-/.test(id)) {
        const e = N[s.node.split(':')[1]][inp.verb][inp.item];
        if (e.say === undefined) check(B, 'inventory', id + ': the line-less ' + inp.verb.toUpperCase() + ' echoes nothing', now.echoes === e0, { e0, e1: now.echoes });
      }
      if (/^ch7-take-/.test(id)) {
        const item = EXPECT[id].inv.find((i) => !restore(id).inventory.includes(i));
        check(B, 'inventory', id + ': the ITEM RECEIVED notice names ' + item, now.notice.item === item && now.notice.text === 'ITEM RECEIVED: ' + story.items[item].name, now.notice);
        const sl = await reveal(page, item);
        check(B, 'inventory', id + ': the strip shows ' + item + '\'s approved slot art (96x96, decoded)', slotOk(sl, item), sl);
        if (CH7_ITEMS.includes(item) && !inspected.has(item)) {
          inspected.add(item);
          await page.click('#invWindow [data-item="' + item + '"]');
          await page.waitForFunction((i) => { const G = window.CYOA_GAME; return G.ui.inspector && G.ui.inspector.id === i; }, item, { timeout: 10000 });
          await page.waitForFunction(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'); return a && a.dataset.kind && (!i || (i.complete && i.naturalWidth)); }, null, { timeout: 10000 });
          const ins = await page.evaluate(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'); return { kind: a && a.dataset.kind, src: i && i.getAttribute('src'), nw: i && i.naturalWidth, nh: i && i.naturalHeight }; });
          check(B, 'inventory', item + ': the inspector shows its approved inspect art ' + story.items[item].inspectArt + ' (565x451)', ins.kind === 'art' && (ins.src || '').endsWith(story.items[item].inspectArt) && ins.nw === 565 && ins.nh === 451, ins);
          shown.add(story.items[item].slotArt); shown.add(story.items[item].inspectArt);
          await page.screenshot({ path: path.join(OUT, B + '-inspect-' + item + '.png') });
          await page.evaluate((i) => window.CYOA_GAME.ui.inspector && window.CYOA_GAME.flow.toggleInspect(i), item);
        }
      }
      // Moments whose art the target state names are checked on the presented node (and every following CONTINUE page). A
      // SHOW / USE whose roll is fatal on this playthrough ends in its death popup, which covers the stage: the popup is checked.
      if (DEATHS.some((d) => d.id === CH + ':' + EXPECT[id].node)) {
        for (let i = 0; i < 80 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
        const pop = await page.evaluate(() => ({ open: window.CYOA_GAME.endPresentation.isOpen(), entry: (document.getElementById('endPresentation') || {}).dataset.entry }));
        check(B, 'fatal', id + ': this playthrough\'s roll is fatal: the ' + EXPECT[id].node + ' popup opens', pop.open && pop.entry === CH + ':' + EXPECT[id].node, pop);
        await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
        continue;
      }
      await verifyArt(page, B, id);
      await pageOn(page, true);
      if (/^ch7-exit-via-/.test(id)) {
        const g = await page.evaluate(() => ({ node: window.CYOA_GAME.state.node, cards: window.CYOA_GAME.ui.cards.map((c) => ({ kind: c.kind, text: c.text })),
          text: window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch7_final_exit' && e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).join('\n') }));
        check(B, 'exit', id + ': ch7_final_exit names no chapter and offers only CONTINUE into Chapter 8', g.node === 'ch7_final_exit' && !/END CHAPTER/.test(g.text) && g.cards.length === 1 && g.cards[0].kind === 'continue' && /CONTINUE/.test(g.cards[0].text), g);
      }
      if (EXPECT[id].node === 'ch7_taxi_fare_sign' || EXPECT[id].node === 'ch7_car_manual_empty') {
        // The fare sign is narration; *SIGH* is a spoken card's text on that node.
        const g = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).join('\n') + '\n' + window.CYOA_GAME.ui.cards.map((c) => c.text).join('\n'));
        check(B, 'glyph', id + ': ' + EXPECT[id].node + ' presents its ' + (EXPECT[id].node === 'ch7_taxi_fare_sign' ? '¢ (drawn as c, the fare sign)' : '* (drawn as -, the *SIGH* card)') + ' with no error', (EXPECT[id].node === 'ch7_taxi_fare_sign' ? g.includes('¢') : g.includes('*SIGH*')) && !errs.length, errs.slice(0, 3));
        await page.screenshot({ path: path.join(OUT, B + '-glyph-' + EXPECT[id].node + '.png') });
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    // fatal ------------------------------------------------------------------------------------------------------------
    for (const id of Object.keys(START).filter((k) => /^ch7-fatal-/.test(k))) {
      await load(page, id); await settle(page);
      await take(page, START[id].next);
      for (let i = 0; i < 80 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
      const pop = await page.evaluate(() => {
        const G = window.CYOA_GAME, r = document.getElementById('endPresentation'), img = document.getElementById('endArt');
        return { open: G.endPresentation.isOpen(), node: G.state.node, entry: r && r.dataset.entry, src: img && img.getAttribute('src'), w: img && img.width, h: img && img.height, nw: img && img.naturalWidth,
          controls: Array.from(document.querySelectorAll('#endPresentation button')).map((x) => x.dataset.label + ':' + x.dataset.available) };
      });
      const entry = DEATHS.find((e) => e.id === CH + ':' + pop.node);
      check(B, 'fatal', id + ': its popup opens with its approved art at exact 2x (628x412), RETRY, CHECKPOINT and EXIT', pop.open && entry && pop.node === EXPECT[id].node && pop.entry === entry.id && (pop.src || '').split('?')[0].replace(/^(\.\.\/|\/)+/, '') === entry.art.path
        && pop.nw === 314 && pop.w === 628 && pop.h === 412 && JSON.stringify(pop.controls) === JSON.stringify(['RETRY:true', 'CHECKPOINT:true', 'EXIT:true']), pop);
      if (entry) {
        const px = await pixels(page, 'endArt', [{ url: '/' + entry.art.path, scale: 2, x: 0, y: 0 }], B === 'chromium' ? path.join(OUT, 'crop-' + id + '.png') : null);
        check(B, 'fatal', id + ': ' + entry.art.path + ' on screen = the approved PNG at exactly 2x', px.n === 628 * 412 && px.bad === 0, px);
        shown.add(entry.art.path);
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    // the left hat (docs/121: FR62 and its extension of 2026-12-31) ---------------------------------------------------------
    // The fedora is caught three ways, each with a check of its own; caught and then left with the attendant, it lies on the
    // Lost Property counter, in the close-up and in the wide view of the automobile approach. Every playthrough here is a
    // genuine one (a review start and this playthrough's own dice), except the one step named SYNTHETIC.
    {
      const HAT = 'ch7_brown_fedora', WIDE = 'art/scenes/Ch7_going_nowhere/car/auto_approach', NEAR = 'art/scenes/Ch7_going_nowhere/concourse/lost_property';
      const WAYS = [['REACH', { choice: 'reach' }, 'ch7_hat_retrieval_reach'], ['HOOK', { choice: 'hook' }, 'ch7_hat_retrieval_boathook'], ['USE BOATHOOK', { item: 'park_boathook', verb: 'use' }, 'ch7_hat_retrieval_boathook_hat']]
        .map(([way, input, checkId]) => [way, input, checkId, Object.keys(START).find((k) => /^ch7-take-brown-fedora-at-business-hat/.test(k) && JSON.stringify(START[k].next) === JSON.stringify(input))]);
      check(B, 'hat', 'a genuine start for each of the three ways to catch the fedora', WAYS.every((w) => w[3]), WAYS.map((w) => w[3]));
      const go = async (choice) => {
        if (!await page.evaluate((id) => window.CYOA_GAME.ui.cards.some((c) => c.id === id && !c.locked), choice)) throw new Error('no card ' + choice + ' at ' + (await st(page)).node);
        await take(page, { choice }); await settle(page); await pageOn(page); await settle(page);
      };
      const game = () => page.evaluate(() => { const g = window.CYOA_GAME.state; return { node: g.node, hat: g.inventory.includes('ch7_brown_fedora'), checks: Object.fromEntries(Object.entries(g.checks).filter(([k]) => /hat_retrieval/.test(k)).map(([k, v]) => [k, v.ok])), scope: !!g.flags.ch7_periscope_acquired, wood: !!g.flags.ch7_wood_in_transit }; });
      const reload = async () => { await imagesIdle(page); await page.goto(BASE + '/game/index.html?nomenu'); await ready(page); await settle(page); };
      // What the two pictures show: `hat` on the counter or not, and exactly the other details named.
      const look = async (label, hat, also) => {
        const L = await verifyArt(page, B, 'hat ' + label), base = L.node === 'ch7_auto_approach' ? WIDE : NEAR, got = L.want.regions.map((r) => r.path).sort();
        const want = [hat && base + '_fedora.png'].concat((also || []).map((k) => base + '_' + k + '.png')).filter(Boolean).sort();
        check(B, 'hat', label + ' (' + L.node + '): ' + (hat ? 'the hat is on the counter' : 'no hat is drawn') + ((also || []).length ? ', with ' + also.join(' and ') : ''), L.want.scene === base + '.png' && JSON.stringify(got) === JSON.stringify(want), { got, want });
      };
      for (const [way, input, checkId, id] of WAYS.filter((w) => w[3])) for (const leave of [true, false]) {
        const tag = way + (leave ? ', then left' : ', then carried away');
        await load(page, id); await settle(page);
        await take(page, input); await settle(page); await pageOn(page); await settle(page);
        const g0 = await game();
        check(B, 'hat', tag + ': caught on this playthrough\'s own roll, by ' + checkId + ' alone', g0.node === 'ch7_auto_approach' && g0.hat && JSON.stringify(g0.checks) === JSON.stringify({ [checkId]: true }), g0);
        await look(tag + ': wide view, hat in hand', false);
        await go('lost'); await look(tag + ': close-up, hat in hand', false);
        await go('fedora'); await look(tag + ': showing it to the attendant', false);
        await go(leave ? 'leave' : 'keep');
        const g1 = await game();
        check(B, 'hat', tag + ': ' + (leave ? 'it is no longer carried' : 'it is still carried'), g1.node === 'ch7_lost_property' && g1.hat === !leave, g1);
        await look(tag + ': close-up', leave);
        await go('back'); await look(tag + ': wide view', leave);
        await reload(); await look(tag + ': wide view after a reload', leave);
        await go('lost'); await look(tag + ': close-up on a second visit', leave);
        await reload(); await look(tag + ': close-up after a reload', leave);
        // The periscope on the same playthrough: its own detail goes, and the hat stays as it was.
        await go('unclaimed'); await look(tag + ': the unclaimed shelf', leave);
        await go('take'); const g2 = await game();
        check(B, 'hat', tag + ': the periscope is taken on the same playthrough', g2.scope && !g2.wood, g2);
        await look(tag + ': the unclaimed shelf, periscope taken', leave, ['periscope_taken']);
        await go('leave'); await go('back'); await look(tag + ': wide view, periscope taken', leave, ['periscope_taken']);
        if (!leave) continue;
        // SYNTHETIC, and the only such step: the waiting ball belongs to another errand (the pneumatic post), so its flag is
        // set in this genuine save, to see all three details on the counter at once.
        const raw = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
        raw.state.flags.ch7_wood_in_transit = true;
        await imagesIdle(page); await page.goto(BASE + SEED); await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, JSON.stringify(raw)]);
        await page.goto(BASE + '/game/index.html?nomenu'); await ready(page); await settle(page);
        await look('SYNTHETIC ball flag, ' + tag + ': wide view, ball waiting and periscope taken', true, ['periscope_taken', 'wood']);
        await go('lost'); await look('SYNTHETIC ball flag, ' + tag + ': close-up, ball waiting and periscope taken', true, ['periscope_taken', 'wood']);
      }
      // Never tried.
      await load(page, WAYS[0][3]); await settle(page); await go('decline');
      await look('hat left to its journey: wide view', false); await go('lost'); await look('hat left to its journey: close-up', false);
      // Tried and missed: a playthrough whose own REACH roll fails, found with the game's rules among the review starts.
      const miss = (() => {
        for (const id of Object.keys(START).filter((k) => /^ch7-/.test(k))) {
          const m = Rules.migrate(story, START[id].save); if (!m.ok || m.state.chapter !== CH) continue;
          let q = [{ s: m.state, path: [] }]; const seen = new Set([m.state.node]);
          for (let d = 0; d < 7 && q.length; d++) {
            const nq = [];
            for (const c of q) {
              if (c.s.node === 'ch7_business_hat' && !c.s.flags.ch7_hat_attempted) { const r = Rules.step(story, c.s, { choice: 'reach' }).state; if (!r.checks.ch7_hat_retrieval_reach.ok) return { id, path: c.path }; continue; }
              if (N[c.s.node].end) continue;
              for (const k of Rules.view(story, c.s).cards) { if (k.locked) continue; let r; try { r = Rules.step(story, c.s, { choice: k.id }).state; } catch (e) { continue; } if (r.chapter !== CH || seen.has(r.node)) continue; seen.add(r.node); nq.push({ s: r, path: c.path.concat(k.id) }); }
            }
            q = nq;
          }
        }
        return null;
      })();
      check(B, 'hat', 'a genuine playthrough whose REACH misses exists among the review starts', !!miss, miss);
      if (miss) {
        await load(page, miss.id); await settle(page); await pageOn(page); await settle(page);
        for (const c of miss.path) await go(c);
        await go('reach'); const gm = await game();
        check(B, 'hat', 'REACH missed on this playthrough\'s own roll (' + miss.id + ' + ' + miss.path.join(' > ') + '): nothing is carried', gm.node === 'ch7_auto_approach' && !gm.hat && JSON.stringify(gm.checks) === JSON.stringify({ ch7_hat_retrieval_reach: false }), gm);
        await look('missed: wide view', false); await go('lost'); await look('missed: close-up', false); await reload(); await look('missed: close-up after a reload', false);
      }
    }

    // coverage ---------------------------------------------------------------------------------------------------------
    // The monorail booth and pneumatic dispatch frames show behind their conversations (the scene aperture shows the scene in
    // every mode); the information desk reuses the concourse frame.
    const want = PROV.images.map((i) => i.path);
    const missed = want.filter((p) => !shown.has(p));
    check(B, 'coverage', 'every Chapter 7 image of the provenance (' + want.length + ': scenes, states, portraits, the whole view, Focus, items, deaths) was shown and pixel-compared (items: decoded at native size)', !missed.length, missed);
    const refs = COND.references.filter((r) => !r.unbound).map((r) => r.path)
      .concat(require('./final_release.js').added.filter((r) => r.path.includes('/Ch7_')).map((r) => r.path)); // + the counter details and selector close-ups (docs/121, FR62, FR63)
    const refMissed = refs.filter((p) => !shown.has(p) && !typed.has(p));
    check(B, 'coverage', 'every bound conditional reference (' + refs.length + ') was on screen: ' + refs.filter((p) => shown.has(p)).length + ' at rest (pixel-compared), the rest as their text beat typed', !refMissed.length, refMissed);
    check(B, 'coverage', 'no unbound result cue (owner ruling 4) was ever on screen', COND.references.filter((r) => r.unbound).every((r) => !shown.has(r.path) && !typed.has(r.path)));
    await ctx.close();
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch07_qa_results.json'), JSON.stringify({ suite: 'ch07-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 7 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
