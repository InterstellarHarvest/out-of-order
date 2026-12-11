#!/usr/bin/env node
// Browser acceptance of Chapter 5 - For Your Protection (docs/109), in the real game, Chromium and Firefox. Every save is a real
// playthrough (tools/review/build-review-starts.js: real paths, real dice): no invented inventory, flags or rolls.
//
//   printer     Chapter 4 -> 5 from each of the three park exits: the Form 27B-6 printer plays once after the exit's
//               CONTINUE (six encountered chapters, FOR YOUR PROTECTION typed on the joined second sheet, the selected timing);
//               one committed step; Chapter 5 opens at ch5_park_edge with exactly that route's arrival paragraph and the
//               shared opening once; the scene is park_edge at exact 4x
//   noreplay    a reload in Chapter 5, RETRY and CHECKPOINT after a Chapter 5 death never print again
//   scenes      every Chapter 5 review moment: the node's scene on screen = its approved native PNG at exact 4x NEAREST
//   b31         the boathouse: the intact cubicle through the impact, the approved aftermath only once the aftermath node
//               (after its CONTINUE) is presented, never before
//   fatal       each of the twelve deaths: its popup with its approved vignette at exact 2x (628x412), RETRY and CHECKPOINT
//   inventory   seven or more items: six slots visible, the strip scrolls to the rest
//   cards       SHOUT "SIT!". drawn exactly as authored (no added quotes); other spoken cards keep their quotes
//   glyphs      the four signage nodes using '>' / '/' render (dash fallback) with no error; screenshots for review
//   silent      SHOW the examiner badge to the representative: no echo; the badge node narrates it
//   console     no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_ch05_qa.js
// Writes game/qa/ch05_qa_results.json and game/qa/ch05_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch05_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tools/review/review-starts.generated.js'), 'utf8'), { window: box });
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const { story } = require('../content/story.generated.js');
const N = story.chapters['chapter-05'].nodes;
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/security_park.provenance.json'), 'utf8'));
const sceneFile = (sceneId) => (PROV.images.find((i) => i.key === 'scenes:' + sceneId) || {}).path;
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
}
// Pixels on screen vs the source PNG at an integer scale (as game/qa/run_ch04_qa.js): the shell frame's own alpha and the
// development draft stamp are masked.
async function pixels(page, region, layers) {
  await page.waitForFunction(() => { const n = document.getElementById('itemNotice'); return !n || getComputedStyle(n).display === 'none'; }, null, { timeout: 20000 });
  const r = await page.evaluate((id) => { const b = document.getElementById(id).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, region);
  const shot = await page.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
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
    mc.drawImage(await load(shell.currentSrc || shell.src), shr.x - box.x, shr.y - box.y, shr.width, shr.height);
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
  }, { b64: shot.toString('base64'), layers, box: r });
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
  const browsers = (process.env.QA_BROWSERS || 'chromium,firefox').split(',');
  for (const name of browsers) {
    const browser = await pw[name].launch();
    const errs = [];
    const page0 = async (opts) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }, opts || {}));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      // Test infrastructure only (run_ch04_qa.js, PR #30): count in-flight images; a same-origin seed page that starts no game.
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
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node,
      printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0) }));
    const pageOn = async (page) => { while (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) { await take(page, { choice: '__continue' }); await settle(page); } };
    const scenePath = (page) => page.evaluate(() => { const G = window.CYOA_GAME, k = document.getElementById('scene').dataset.art; return G.ART[k] ? G.ART[k].path : null; });
    const B = name;
    let { ctx, page } = await page0();

    // printer -------------------------------------------------------------------------------------------
    const opening = N.ch5_park_edge.text;
    const shared = opening[3].text.split('\n\n');
    for (const [id, route] of [['ch4-exit-service', 'service_loading_dock'], ['ch4-exit-bridal-corridor', 'bridal_corridor_departure'], ['ch4-exit-bridal-lavatory', 'bridal_lavatory_departure']]) {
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
      check(B, 'printer', id + ': plays once at the Chapter 4 -> 5 boundary after the exit CONTINUE, with one committed step', s0.chapter === 'chapter-04' && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-05' && s1.node === 'ch5_park_edge' && s1.count === 1 && s1.printer === 'done', { s0, s1 });
      check(B, 'printer', id + ': six encountered chapters, FOR YOUR PROTECTION (final title, exact second sheet row) typed on the joined second sheet in the selected timing',
        cur.scenario === 5 && /^00 THE LAST GOOD DAY \| 01 HOUSE OF TOMORROW \| .* \| 04 SOMETHING OLD SOMETHING SOLD \| 05 FOR YOUR PROTECTION$/.test(titles) && pages === 2 && cur.rows[5].long === true && Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { titles, pages, dur });
      const shown = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch5_park_edge' && e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).filter((p) => p !== ''));
      const mine = opening.find((v) => v.if && v.if.flagIs[1] === route).text.split('\n\n')[0];
      const others = opening.filter((v) => v.if && v.if.flagIs[1] !== route).map((v) => v.text.split('\n\n')[0]);
      check(B, 'printer', id + ': the opening is this route\'s arrival paragraph and the shared paragraphs, each once (no duplicate)', shown.filter((p) => p === mine).length === 1 && others.every((p) => !shown.includes(p))
        && shared.every((p) => shown.filter((x) => x === p).length === 1) && shown.length === shared.length + 1, shown);
      const px = await pixels(page, 'scene', [{ url: '/' + sceneFile('security_park/park_edge'), scale: 4, x: 0, y: 0 }]);
      check(B, 'printer', id + ': Chapter 5 opens on the approved park edge at exact 4x NEAREST (' + px.n + ' px)', (await scenePath(page)) === sceneFile('security_park/park_edge') && px.n > 900000 && px.bad === 0, px);
      await page.screenshot({ path: path.join(OUT, B + '-opening-' + id + '.png') });
    }

    // noreplay ------------------------------------------------------------------------------------------
    {
      const a = await st(page);
      await imagesIdle(page);
      await page.reload();
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
      const saw = await page.evaluate(() => !!document.getElementById('printTransition'));
      await settle(page);
      const b = await st(page);
      check(B, 'noreplay', 'a reload in Chapter 5 resumes at the same step without the printer', !saw && b.count === 0 && b.steps === a.steps && b.node === a.node, { a, b, saw });
      // Each restore from a fresh load of the real fatal playthrough (a RETRY rolls a new attempt, which need not be fatal).
      for (const kind of ['retry', 'checkpoint']) {
        await load(page, 'ch5-fatal-dont-whiz'); await settle(page);
        await take(page, START['ch5-fatal-dont-whiz'].next);
        for (let i = 0; i < 60 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
        const c0 = await st(page), open = await page.evaluate((k) => window.CYOA_GAME.endPresentation.isOpen() && window.CYOA_GAME.flow.restoreAvailable(k), kind);
        await page.evaluate((k) => window.CYOA_GAME.flow.restore(k), kind);
        await settle(page);
        const c1 = await st(page), attempt = await page.evaluate(() => window.CYOA_GAME.state.attempt || 0);
        check(B, 'noreplay', kind.toUpperCase() + ' after a Chapter 5 death restores ' + (kind === 'retry' ? 'the deciding state' : 'the Chapter 5 entry') + ' in a new attempt, without the printer',
          open && c1.chapter === 'chapter-05' && (kind === 'retry' ? c1.node === START['ch5-fatal-dont-whiz'].node.split(':')[1] : c1.node === 'ch5_park_edge') && attempt >= 1 && c1.count === c0.count
          && !(await page.evaluate(() => !!document.getElementById('printTransition'))), { c0, c1, attempt, open });
      }
    }

    // scenes + b31 + cards + glyphs + silent + inventory --------------------------------------------------
    // ch5-end-* (docs/114) stand on the surviving endings themselves, for the Chapter 6 bridge: run_ch06_qa.js plays them.
    const moments = Object.keys(START).filter((k) => /^ch5-/.test(k) && !/^ch5-fatal-/.test(k) && !/^ch5-end-/.test(k));
    for (const id of moments) {
      await load(page, id); await settle(page);
      const s = START[id], target = s.next;
      const echoesBefore = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
      const samples = [];
      await take(page, target);
      for (let i = 0; i < 900; i++) {
        const v = await page.evaluate(() => { const G = window.CYOA_GAME, k = document.getElementById('scene').dataset.art; return { node: G.state.node, path: G.ART[k] ? G.ART[k].path : null, phase: document.body.dataset.phase }; });
        samples.push(v);
        if (v.phase === 'choosing') { if (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) { await take(page, { choice: '__continue' }); continue; } break; }
        await page.waitForTimeout(40);
      }
      await settle(page);
      const node = await page.evaluate(() => window.CYOA_GAME.state.node), n = N[node];
      const want = n && n.mode !== 'dialogue' ? sceneFile(n.scene) : null;
      if (want) {
        const shownPath = await scenePath(page);
        const px = await pixels(page, 'scene', [{ url: '/' + want, scale: 4, x: 0, y: 0 }]);
        check(B, 'scenes', id + ' -> ' + node + ': ' + path.basename(want) + ' on screen = the approved native PNG at exact 4x NEAREST', shownPath === want && px.n > 900000 && px.bad === 0, { shownPath, px });
      } else if (n) {
        const portraits = await page.evaluate(() => Array.from(document.querySelectorAll('#portrait img')).map((i) => [i.getAttribute('src'), i.naturalWidth, i.naturalHeight]).filter((x) => x[0]));
        check(B, 'scenes', id + ' -> ' + node + ': the speaker\'s approved portrait and conversation background (564x278)', portraits.some((p) => /portraits\/security_park\//.test(p[0]) && p[1] === 564) && portraits.some((p) => /portrait_background\.png/.test(p[0]) && p[1] === 564), portraits);
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      if (id === 'ch5-boathouse-collapse') {
        const intact = sceneFile('security_park/boathouse_restroom'), after = 'art/scenes/security_park/boathouse_restroom/states/collapse_aftermath.png';
        check(B, 'b31', 'the impact node shows the intact cubicle throughout; the aftermath never appears before its own node', node === 'ch5_boathouse_toilet_collapse' && samples.filter((x) => x.node === 'ch5_boathouse_toilet_collapse').every((x) => x.path === intact), [...new Set(samples.map((x) => x.node + ' ' + x.path))]);
        await take(page, { choice: await page.evaluate(() => window.CYOA_GAME.ui.cards[0].id) }); await settle(page); await pageOn(page);
        const px = await pixels(page, 'scene', [{ url: '/' + after, scale: 4, x: 0, y: 0 }]);
        check(B, 'b31', 'after the impact\'s CONTINUE, ch5_boathouse_collapse_aftermath shows the approved aftermath at exact 4x', (await page.evaluate(() => window.CYOA_GAME.state.node)) === 'ch5_boathouse_collapse_aftermath' && (await scenePath(page)) === after && px.bad === 0 && px.n > 900000, px);
        await page.screenshot({ path: path.join(OUT, B + '-b31-aftermath.png') });
      }
      if (id === 'ch5-dog-yard') {
        const cards = await page.evaluate(() => window.CYOA_GAME.ui.cards.map((c) => ({ id: c.id, kind: c.kind, wrapped: c.wrapped.join(' ') })));
        const sit = cards.find((c) => c.id === 'shout_sit');
        check(B, 'cards', 'SHOUT "SIT!". is drawn exactly as authored, quotes once', sit && sit.kind === 'spoken' && sit.wrapped === 'SHOUT "SIT!".', cards);
      }
      if (id === 'ch5-keeper-cloth') {
        const spoken = await page.evaluate(() => window.CYOA_GAME.ui.cards.filter((c) => c.kind === 'spoken').map((c) => [c.text, c.wrapped.join(' ')]));
        check(B, 'cards', id + ': other spoken cards keep their automatic quotation marks', spoken.length > 0 && spoken.every(([t, w]) => w === '"' + t + '"'), spoken);
      }
      if (id === 'ch5-rep-badge') {
        // The same real state, the contextual SHOW of the badge from the inventory (the start itself took the show_badge card).
        await load(page, id); await settle(page);
        const e0 = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
        await take(page, { item: 'expo_examiner_badge', verb: 'show' }); await settle(page); await pageOn(page);
        const echoes = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.src === 'echo').length);
        const said = await page.evaluate(() => window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch5_pav_rep_badge').map((e) => e.runs.map((r) => r.text).join(' ')).join(' | '));
        await page.screenshot({ path: path.join(OUT, B + '-silent-show.png') });
        check(B, 'silent', 'SHOW the examiner badge from the inventory: no echo; the badge node narrates "You show the badge."', echoes === e0 && (await page.evaluate(() => window.CYOA_GAME.state.node)) === 'ch5_pav_rep_badge' && /You show the badge\./.test(said), { echoes, e0, said: said.slice(0, 200) });
      }
      if (id === 'ch5-restroom-lens' || id === 'ch5-fence-switch') {
        check(B, 'glyphs', id + ": the signage with '->' / '/' is presented (dash fallback; screenshot " + B + '-' + id + '.png)', ['ch5_rest_lens', 'fence_building_service_room'].includes(node), node);
      }
      if (id === 'ch5-inventory-seven') {
        const inv = await page.evaluate(() => { const G = window.CYOA_GAME; const vis = () => Array.from(document.querySelectorAll('#invWindow .slot')).filter((s) => s.dataset.item && s.getBoundingClientRect().width > 0 && getComputedStyle(s).visibility !== 'hidden').map((s) => s.dataset.item);
          const a = { n: G.state.inventory.length, start: G.ui.inv.start, visible: vis() }; return a; });
        await page.evaluate(() => window.CYOA_GAME.stepInventory(1)); await page.waitForTimeout(900);
        const inv2 = await page.evaluate(() => ({ start: window.CYOA_GAME.ui.inv.start }));
        await page.screenshot({ path: path.join(OUT, B + '-inventory-scrolled.png') });
        check(B, 'inventory', 'seven or more items: the strip starts at the first, scrolls one to the right (six visible at a time; not a capacity limit)', inv.n >= 7 && inv.start === 0 && inv2.start === 1, { inv, inv2 });
      }
    }

    // fatal ----------------------------------------------------------------------------------------------
    for (const id of Object.keys(START).filter((k) => /^ch5-fatal-/.test(k))) {
      await load(page, id); await settle(page);
      await take(page, START[id].next);
      for (let i = 0; i < 80 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
      const pop = await page.evaluate(() => {
        const G = window.CYOA_GAME, img = Array.from(document.querySelectorAll('img')).find((i) => /art\/deaths\//.test(i.getAttribute('src') || '') && i.getBoundingClientRect().width > 0);
        const r = img && img.getBoundingClientRect();
        return { open: G.endPresentation.isOpen(), node: G.state.node, src: img && img.getAttribute('src'), w: r && Math.round(r.width), h: r && Math.round(r.height), nw: img && img.naturalWidth, retry: G.flow.restoreAvailable('retry'), checkpoint: G.flow.restoreAvailable('checkpoint') };
      });
      const entry = require('../content/death-presentations.generated.js').entries.find((e) => e.id === 'chapter-05:' + pop.node);
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      check(B, 'fatal', id + ': its popup opens with its approved vignette at exact 2x (628x412), RETRY and CHECKPOINT', pop.open && entry && pop.src && pop.src.indexOf(entry.art.path) !== -1 && pop.nw === 314 && pop.w === 628 && pop.h === 412 && pop.retry && pop.checkpoint, pop);
    }
    await ctx.close();
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch05_qa_results.json'), JSON.stringify({ suite: 'ch05-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 5 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
