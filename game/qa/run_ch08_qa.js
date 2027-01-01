#!/usr/bin/env node
// Browser acceptance of Chapter 8 - There Goes the Neighborhood (docs/117), in the real game, Chromium and Firefox. Follows
// run_ch07_qa.js. Every save is a real playthrough (tools/review/build-review-starts-ch08.js); a start on the walk's full-kit
// arrival profile says so in its note.
//
//   printer     Chapter 7 -> 8 from each surviving exit route: Form 27B-6 plays once after ch7_final_exit's CONTINUE (nine
//               encountered chapters, 08 THERE GOES THE NEIGHBORHOOD typed as the new row, the selected 9.68 s timing); one
//               committed step; Chapter 8 opens on Chapter 7's own residential street, everything carried
//   walks       four playthroughs from ch7_final_exit to the front door, choosing with the keyboard and reloading
//               along the way: every node, inventory and flag as the engine says
//   noreplay    a reload in Chapter 8, RETRY and CHECKPOINT after a Chapter 8 death never print again
//   play        every Chapter 8 start: the game, given the start's next input, arrives where the engine says; every SHOW / USE
//               is made with real clicks on the item and the inspector's button
//   art         every presented moment: the on-screen scene (exact 4x) and Focus A (1x) are the engine's own selection, pixel for
//               pixel the approved PNGs; the emptied bottle return (B04a) whenever the token has been taken, also after a reload
//   coverage    every one of the 39 approved images, and the residential street, was on screen
//   text        no card is cut off
//   panel       the narration and close-up text: every sign its own paragraph, no line or paragraph beyond the panel, shown to its end
//   inventory   each pickup's ITEM RECEIVED notice, approved slot and inspect art; READ on the evening bulletin; the full kit scrolls
//   fatal       each fatality: its popup with its approved art at exact 2x (628x412), its approved copy, RETRY, CHECKPOINT, EXIT, the
//               darkened frozen backdrop
//   exit        the front door: one CONTINUE, and it enters Chapter 9 through the printer with everything carried
//               (docs/119; BEGIN AGAIN and a new playthrough until Chapter 9 existed)
//   console     no page or console errors, no missing file
//   NODE_PATH=<playwright install> node game/qa/run_ch08_qa.js
//   QA_WORKERS=3   pages playing at once in each browser (default 3)
// Writes game/qa/ch08_qa_results.json and game/qa/ch08_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch08_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const RS = require(path.join(ROOT, 'tools/review/review-starts.js')).load();
const START = Object.fromEntries(RS.starts.map((s) => [s.id, s]));
const N8 = require(path.join(ROOT, 'game/content/story.generated.js')).story.chapters['chapter-08'].nodes;
const Rules = require('../js/rules.js');
const { story } = require('../content/story.generated.js');
const Strip = require('./inventory_strip.js'); // docs/138
const CH = 'chapter-08', C8 = story.chapters[CH], N = C8.nodes;
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/neighborhood.provenance.json'), 'utf8'));
const COND = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/neighborhood.conditional-art.json'), 'utf8'));
const DEATHS = require('../content/death-presentations.generated.js').entries;
const TOKEN = 'ch8_local_service_token', BULLETIN = 'ch8_evening_bulletin', WASHER = 'ch8_household_washer', CH8_ITEMS = [TOKEN, BULLETIN, WASHER];
const STREET = 'art/scenes/Ch7_going_nowhere/street/residential_street.png', B04A = COND.references[0].path;
const IDS = Object.keys(START).filter((k) => /^ch8-/.test(k)), BRIDGES = IDS.filter((k) => /^ch8-bridge-/.test(k)), FATALS = IDS.filter((k) => /^ch8-fatal-/.test(k));
const WORKERS = Math.max(1, Number(process.env.QA_WORKERS || 3));
// Where the engine says each start's next input goes (the browser must agree).
const restore = (id) => { const m = Rules.migrate(story, START[id].save); if (!m.ok) throw new Error(id + ': ' + m.reason); return m.state; };
const EXPECT = {};
for (const id of IDS.filter((k) => START[k].next)) { const t = Rules.step(story, restore(id), START[id].next).state; EXPECT[id] = { node: t.node, inv: t.inventory.slice() }; }
const deathAt = (node) => DEATHS.find((d) => d.id === CH + ':' + node);
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
}
// Pixels on screen vs the source PNGs at an integer scale (run_ch07_qa.js): the shell frame's own alpha and the development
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
  const KEY = 'cyoa-save:' + RS.story;
  const SEED = '/__qa_seed__';
  const INFLIGHT = new WeakMap();
  for (const name of require('./qa-browsers.js')()) {
    const B = name;
    // Silent (no audio in this game; every automated browser run is muted anyway).
    const browser = await pw[name].launch(name === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } });
    const errs = [], shown = new Set(), nodesSeen = new Set();
    const page0 = async () => {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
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
      await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, START[id].save]);
      await page.goto(BASE + '/game/index.html?nomenu');
      await ready(page);
    };
    // A passage is finished as a player finishes it, with a click on it; the whole text is then on screen.
    const settle = async (page) => {
      const done = () => page.evaluate(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'));
      for (const t = Date.now(); !(await done());) {
        if (Date.now() - t > 120000) throw new Error('never settled');
        if (await page.evaluate(() => document.body.dataset.phase === 'typing' && !document.getElementById('printTransition') && !window.CYOA_GAME.endPresentation.isOpen())) await page.click('#speechText', { timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(60);
      }
    };
    const take = (page, inp) => page.evaluate((n) => { const G = window.CYOA_GAME; if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, inp);
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node, inv: window.CYOA_GAME.state.inventory.slice(), flags: window.CYOA_GAME.state.flags,
      printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0), open: window.CYOA_GAME.endPresentation.isOpen() }));
    // The text of the presented page: no card longer than its box, and each page after its CONTINUE.
    const cardsFit = async (page, label) => {
      const cut = await page.evaluate(() => { const G = window.CYOA_GAME, c = G.ui.cards.map((x) => ({ id: x.id, text: x.text })); return G.layoutCards(c).map((l, i) => [c[i].text, l.overflowLines]).filter((x) => x[1] > 0); });
      check(B, 'text', label + ': no card is cut off', cut.length === 0, cut);
    };
    // The text panel (docs/117 section 5): each sign the node always shows is a paragraph of its own; no line is wider than the
    // panel, no paragraph taller than it, and the last page of the passage is on show to its end (nothing cut off or left to scroll).
    const signLines = (id) => { const n = N8[id]; return n ? [].concat(n.text).filter((r) => typeof r === 'string' && /[A-Z]/.test(r) && !/[a-z]/.test(r) && r.trim()[0] !== '"').flatMap((r) => r.split('\n').filter(Boolean)) : []; };
    const panelFits = async (page, label) => {
      const node = await page.evaluate(() => window.CYOA_GAME.state.node);
      const r = await page.evaluate((signs) => {
        const G = window.CYOA_GAME, mode = G.surfaces.mode(), focus = mode === 'focus', t = focus ? G.TUNING.focus : G.TUNING.narrative, d = document.getElementById(focus ? 'focusDescription' : 'narration').dataset, c = document.getElementById(focus ? 'focusText' : 'narrationText');
        const lh = G.text.lineHeight('dialogue'), cap = Math.max(1, Math.floor((t.safeBottom - (t.bottomMargin || 0) - t.y - lh) / t.lineHeight) + 1), paras = (d.text || '').split('\n');
        const rows = paras.map((p) => G.text.wrap(p, t.width, 'dialogue')), total = rows.reduce((a, x) => a + x.length, 0) + rows.length - 1;
        return { mode, cap, total, lines: +d.lines, missing: signs.filter((x) => !paras.includes(x)), wide: rows.flat().filter((x) => G.text.inkWidth(x, 'dialogue') > t.width), tall: focus ? [] : rows.filter((x) => x.length > cap).map((x) => x[0]),
          inside: t.y + c.height <= t.safeBottom, end: focus ? +d.page === +d.pages - 1 && +d.pages === Math.ceil(total / cap) : +d.lines === total && total - +d.scroll <= cap };
      }, signLines(node));
      check(B, 'panel', label + ' (' + node + '): signs stand alone; the text fits its panel to the end', r.missing.length === 0 && r.wide.length === 0 && r.tall.length === 0 && r.inside && r.end, r);
    };
    const pageOn = async (page) => { for (let i = 0; i < 40 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(page, { choice: '__continue' }); await settle(page); } };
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

    async function verifyArt(page, label, shot) {
      const L = await layers(page), w = L.want, crop = shot && B === 'chromium' ? path.join(OUT, 'crop-' + label.replace(/[^a-z0-9-]+/gi, '_') + '.png') : null;
      nodesSeen.add(L.node);
      const px = await pixels(page, 'scene', [{ url: '/' + w.scene, scale: 4, x: 0, y: 0 }], crop && crop.replace(/\.png$/, '-scene.png'));
      check(B, 'art', label + ' (' + L.node + '): scene ' + w.scene + ' = the engine\'s selection, the approved PNG at exact 4x NEAREST', L.dom.scene === w.scene && !L.dom.overlay && !w.overlay && !L.dom.regions.length && L.sized && px.n > 900000 && px.bad === 0, { dom: L.dom, w, px });
      shown.add(w.scene);
      if (w.mode === 'focus') {
        const f = await pixels(page, 'focusArt', [{ url: '/' + w.focus, scale: 1, x: 0, y: 0 }], crop);
        check(B, 'art', label + ' (' + L.node + '): Focus A ' + w.focus + ' = the engine\'s selection, the approved PNG at 1x', L.dom.focus === w.focus && L.sized && f.n > 100000 && f.bad === 0, { dom: L.dom.focus, w: w.focus, f });
        shown.add(w.focus);
        if (L.node === 'ch8_bottle_return') { const taken = await page.evaluate(() => window.CYOA_GAME.state.flags.ch8_service_token_taken === true); check(B, 'art', label + ': the bottle return is ' + (taken ? 'B04a, its token gone' : 'B04, its token in place'), (w.focus === B04A) === taken, { taken, focus: w.focus }); }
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

    // SHOW / USE as a player does it: the item in the strip, then the inspector's button.
    const gesture = async (page, inp) => {
      await reveal(page, inp.item);
      await page.click('#invWindow [data-item="' + inp.item + '"]');
      await page.waitForFunction((x) => window.CYOA_GAME.ui.inspector && window.CYOA_GAME.ui.inspector.id === x, inp.item, { timeout: 10000 });
      await page.click('[data-action="' + inp.verb + '"]');
    };
    const jobs = [];

    // printer + walks ------------------------------------------------------------------------------------------------------
    for (const id of BRIDGES) jobs.push(async (page) => {
      await load(page, id); await settle(page); await pageOn(page);
      const s0 = await st(page);
      let model = Rules.step(story, restore(id), { choice: 'continue_to_chapter_08_ch7_final_exit' }).state;
      check(B, 'printer', id + ': ch7_final_exit offers one CONTINUE', s0.node === 'ch7_final_exit' && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].kind === 'continue'));
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
      const t0 = Date.now(), cur = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
      await page.waitForTimeout(5200);
      await page.screenshot({ path: path.join(OUT, B + '-printer-' + id + '.png') });
      await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 20000 });
      const dur = (Date.now() - t0) / 1000;
      await settle(page);
      const s1 = await st(page), titles = cur.rows.map((r) => r.number + ' ' + r.title).join(' | ');
      check(B, 'printer', id + ': plays once at the Chapter 7 -> 8 boundary, with one committed step, everything carried', s0.chapter === 'chapter-07' && s1.steps === s0.steps + 1 && s1.chapter === CH && s1.node === 'ch8_arrival' && s1.count === 1 && s1.printer === 'done' && JSON.stringify(s1.inv) === JSON.stringify(s0.inv), { s0: s0.inv, s1: s1.inv, node: s1.node, count: s1.count });
      check(B, 'printer', id + ': nine encountered chapters, 08 THERE GOES THE NEIGHBORHOOD typed as the new row, in the selected timing', /^00 THE LAST GOOD DAY \| 01 HOUSE OF TOMORROW \| .* \| 07 GOING NOWHERE \| 08 THERE GOES THE NEIGHBORHOOD$/.test(titles) && cur.rows.length === 9 && Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { titles, dur, total: cur.total });
      await pageOn(page);
      const L = await verifyArt(page, id + ' opening', true);
      check(B, 'printer', id + ': Chapter 8 opens on Chapter 7\'s own residential street', L.want.scene === STREET);
      await page.screenshot({ path: path.join(OUT, B + '-opening-' + id + '.png') });
      // The walk itself, through the real controls.
      const wrong = []; let reloads = 0;
      for (let k = 0; k < START[id].route.length; k++) {
        const inp = START[id].route[k];
        await pageOn(page);
        if (inp.choice) {
          const i = await page.evaluate((c) => { const G = window.CYOA_GAME, j = G.ui.cards.findIndex((x) => x.id === c); if (j >= 0) G.focusCard(j); return j; }, inp.choice);
          if (i < 0) { wrong.push([k, inp, 'card not offered']); break; }
          await page.keyboard.press('Enter');
        } else await gesture(page, inp);
        await page.waitForFunction((n) => window.CYOA_GAME.state.steps > n, model.steps, { timeout: 20000 });
        model = Rules.step(story, model, inp).state;
        await settle(page);
        if (k % 4 === 3) { await imagesIdle(page); await page.reload(); await ready(page); await settle(page); reloads++; }
        const s = await st(page);
        if (s.node !== model.node || JSON.stringify(s.inv) !== JSON.stringify(model.inventory) || JSON.stringify(s.flags) !== JSON.stringify(model.flags) || s.count > (reloads ? 0 : 1)) wrong.push([k, inp, s.node, model.node, s.count]);
        nodesSeen.add(s.node);
      }
      await pageOn(page);
      const end = await st(page);
      check(B, 'walks', id + ': ' + START[id].route.length + ' keyboard inputs, ' + reloads + ' reloads, node, inventory and flags as the engine says at every step, to the closed front door', !wrong.length && end.node === 'ch8_front_door', wrong.slice(0, 3));
      await verifyArt(page, id + ' front door', true);
      await page.screenshot({ path: path.join(OUT, B + '-front-door-' + id + '.png') });
      // exit: the CONTINUE into Chapter 9 (docs/119), standing on the front door ---------------------------------------------------
      const g = await page.evaluate(() => ({ node: window.CYOA_GAME.state.node, cards: window.CYOA_GAME.ui.cards.map((c) => ({ kind: c.kind, text: c.text })), open: window.CYOA_GAME.endPresentation.isOpen(), text: window.CYOA_GAME.state.transcript.filter((e) => e.node === 'ch8_front_door' && e.src === 'text').map((e) => e.runs.map((r) => r.text).join(' ')).join('\n') }));
      check(B, 'exit', id + ': the front door names no chapter and offers only CONTINUE into Chapter 9, no death popup', g.node === 'ch8_front_door' && !/END CHAPTER/.test(g.text) && g.cards.length === 1 && g.cards[0].kind === 'continue' && /CONTINUE/.test(g.cards[0].text) && !g.open, g);
      await page.evaluate(() => window.CYOA_GAME.focusCard(0)); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.CYOA_GAME.state.chapter === 'chapter-09', null, { timeout: 20000 }); await page.waitForFunction((c) => +(document.body.dataset.printerCount || 0) === c + 1 && !document.getElementById('printTransition'), end.count, { timeout: 60000 }); await settle(page);
      const n = await st(page);
      check(B, 'exit', id + ': its CONTINUE enters Chapter 9 at its opening node after the printer: the inventory and every Chapter 8 flag carried, no new playthrough', n.chapter === 'chapter-09' && n.node === story.chapters['chapter-09'].start && n.steps === end.steps + 1 && n.count === end.count + 1 && n.printer === 'done' && JSON.stringify(n.inv) === JSON.stringify(end.inv) && Object.keys(end.flags).filter((f) => /^ch8_/.test(f)).length > 0 && Object.keys(end.flags).filter((f) => /^ch8_/.test(f)).every((f) => JSON.stringify(n.flags[f]) === JSON.stringify(end.flags[f])), { node: n.node, inv: n.inv, was: end.inv, printer: n.printer });
    });

    const openPopup = async (p) => { for (let i = 0; i < 80 && !(await p.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
      // Open, its picture may still be loading: wait for it (an image that never loads still fails, on its size below).
      await p.waitForFunction(() => { const i = document.getElementById('endArt'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 }).catch(() => {}); };
    // noreplay ---------------------------------------------------------------------------------------------------------
    jobs.push(async (page) => {
      await load(page, 'ch8-node-grocer'); await settle(page);
      const a = await st(page);
      await imagesIdle(page); await page.reload(); await ready(page);
      const saw = await page.evaluate(() => !!document.getElementById('printTransition'));
      await settle(page);
      const b = await st(page);
      check(B, 'noreplay', 'a reload in Chapter 8 resumes at the same step without the printer', !saw && b.count === 0 && b.steps === a.steps && b.node === a.node, { a: a.node, b: b.node, saw });
    });
    for (const fid of FATALS) for (const kind of ['retry', 'checkpoint']) jobs.push(async (page) => {
        await load(page, fid); await settle(page);
        await take(page, START[fid].next); await openPopup(page);
        const c0 = await st(page);
        await page.click('#endPresentation button[data-action="' + kind + '"]');
        await page.waitForFunction(() => !window.CYOA_GAME.endPresentation.isOpen(), null, { timeout: 20000 });
        await settle(page);
        const c1 = await st(page), attempt = await page.evaluate(() => window.CYOA_GAME.state.attempt || 0);
        check(B, 'noreplay', fid + ': ' + kind.toUpperCase() + ' restores ' + (kind === 'retry' ? 'the deciding state' : 'the Chapter 8 entry') + ' in a new attempt, without the printer',
          c0.open && c1.chapter === CH && c1.node === (kind === 'retry' ? START[fid].node.split(':')[1] : 'ch8_arrival') && attempt >= 1 && c1.count === c0.count && (kind === 'retry' ? JSON.stringify(c1.inv) === JSON.stringify(restore(fid).inventory) : !c1.inv.some((i) => CH8_ITEMS.includes(i))), { c0: c0.node, c1: c1.node, attempt });
    });

    // play + art + inventory + fatal, over WORKERS pages -------------------------------------------------------------------------
    const inspected = new Set();
    async function inspectItem(p, item, tag) {
      await reveal(p, item);
      await p.click('#invWindow [data-item="' + item + '"]');
      await p.waitForFunction((i) => { const G = window.CYOA_GAME; return G.ui.inspector && G.ui.inspector.id === i; }, item, { timeout: 10000 });
      await p.waitForFunction(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'); return a && a.dataset.kind && (!i || (i.complete && i.naturalWidth)); }, null, { timeout: 10000 });
      const ins = await p.evaluate(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'); return { kind: a && a.dataset.kind, src: i && i.getAttribute('src'), nw: i && i.naturalWidth, nh: i && i.naturalHeight }; });
      check(B, 'inventory', item + ': the inspector shows its approved inspect art ' + story.items[item].inspectArt + ' (565x451)', ins.kind === 'art' && (ins.src || '').endsWith(story.items[item].inspectArt) && ins.nw === 565 && ins.nh === 451, ins);
      shown.add(story.items[item].slotArt); shown.add(story.items[item].inspectArt);
      await p.screenshot({ path: path.join(OUT, B + '-inspect-' + item + (tag || '') + '.png') });
    }
    async function moment(p, id) {
      await load(p, id); await settle(p); await pageOn(p);
      const s = START[id], inp = s.next;
      await (inp.verb ? gesture(p, inp) : take(p, inp));
      const dead = deathAt(EXPECT[id].node);
      if (dead) {
        await openPopup(p);
        const pop = await p.evaluate(() => {
          const G = window.CYOA_GAME, r = document.getElementById('endPresentation'), img = document.getElementById('endArt');
          return { open: G.endPresentation.isOpen(), node: G.state.node, entry: r && r.dataset.entry, overflow: r && r.dataset.textOverflow, title: (document.getElementById('endTitle') || { dataset: {} }).dataset.text, body: Array.from(document.querySelectorAll('#endPresentation canvas')).map((c) => c.dataset.text).filter(Boolean).join(' ').replace(/\s+/g, ' '),
            backdrop: Object.assign({}, (document.getElementById('endBackdrop') || { dataset: {} }).dataset), src: img && img.getAttribute('src'), w: img && img.width, h: img && img.height, nw: img && img.naturalWidth,
            controls: Array.from(document.querySelectorAll('#endPresentation button')).map((x) => x.dataset.label + ':' + x.dataset.available) };
        });
        check(B, 'fatal', id + ': its popup ' + dead.title + ' opens with its approved art at exact 2x (628x412), RETRY, CHECKPOINT and EXIT, its text fitting', pop.open && pop.node === EXPECT[id].node && pop.entry === dead.id && pop.title === dead.title && pop.body.includes(dead.body[0]) && pop.overflow === 'false' && (pop.src || '').split('?')[0].replace(/^(\.\.\/|\/)+/, '') === dead.art.path
          && pop.nw === 314 && pop.w === 628 && pop.h === 412 && JSON.stringify(pop.controls) === JSON.stringify(['RETRY:true', 'CHECKPOINT:true', 'EXIT:true']), pop);
        check(B, 'fatal', id + ': the frozen scene behind it is pixelated and darkened', pop.backdrop.method === 'exact' && +pop.backdrop.block > 1 && +pop.backdrop.multiply > 0 && +pop.backdrop.multiply < 1, pop.backdrop);
        const px = await pixels(p, 'endArt', [{ url: '/' + dead.art.path, scale: 2, x: 0, y: 0 }], B === 'chromium' && /^ch8-fatal-/.test(id) ? path.join(OUT, 'crop-' + id + '.png') : null);
        check(B, 'fatal', id + ': ' + dead.art.path + ' on screen = the approved PNG at exactly 2x', px.n === 628 * 412 && px.bad === 0, px);
        shown.add(dead.art.path); nodesSeen.add(pop.node);
        if (/^ch8-fatal-/.test(id)) await p.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
        return;
      }
      await settle(p);
      const now = await p.evaluate(() => ({ node: window.CYOA_GAME.state.node, inv: window.CYOA_GAME.state.inventory.slice(), notice: Object.assign({}, (document.getElementById('itemNotice') || {}).dataset || {}) }));
      check(B, 'play', id + ': ' + (inp.choice || inp.verb + ' ' + inp.item) + ' arrives where the engine says (' + EXPECT[id].node + ')', now.node === EXPECT[id].node && JSON.stringify(now.inv) === JSON.stringify(EXPECT[id].inv), { now, want: EXPECT[id] });
      const got = EXPECT[id].inv.find((i) => !restore(id).inventory.includes(i));
      if (got) check(B, 'inventory', id + ': the ITEM RECEIVED notice names ' + got, now.notice.item === got && now.notice.text === 'ITEM RECEIVED: ' + story.items[got].name, now.notice);
      await verifyArt(p, id, /^ch8-(node|state)-/.test(id));
      await cardsFit(p, id);
      await p.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      if (B === 'chromium' && /^ch8-node-/.test(id)) for (let i = 2; i < 6 && await p.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(p, { choice: '__continue' }); await settle(p); await p.screenshot({ path: path.join(OUT, B + '-' + id + '-page' + i + '.png') }); }
      await pageOn(p); await cardsFit(p, id + ' (last page)'); await panelFits(p, id);
      if (id === 'ch8-state-bottle-return-empty') {
        await imagesIdle(p); await p.reload(); await ready(p); await settle(p);
        const L = await verifyArt(p, id + ' reloaded');
        check(B, 'art', id + ': the save restores the emptied bottle return', L.want.focus === B04A && L.dom.focus === B04A);
      }
      if (/^ch8-take-/.test(id)) {
        const sl = await reveal(p, got);
        check(B, 'inventory', id + ': the strip shows ' + got + '\'s approved slot art (96x96, decoded)', slotOk(sl, got), sl);
        if (!inspected.has(got)) {
          inspected.add(got);
          await inspectItem(p, got);
          if (got === BULLETIN) {
            const s0 = await p.evaluate((i) => window.CYOA_GAME.rules.describe(window.CYOA_GAME.story, window.CYOA_GAME.state, i), BULLETIN);
            await p.click('[data-action="read"]'); await p.waitForTimeout(600);
            const s1 = await p.evaluate((i) => ({ d: window.CYOA_GAME.rules.describe(window.CYOA_GAME.story, window.CYOA_GAME.state, i), inv: window.CYOA_GAME.state.inventory.includes(i), node: window.CYOA_GAME.state.node }), BULLETIN);
            check(B, 'inventory', 'READ on the evening bulletin opens its front page and keeps it', /TIGHTLY FOLDED/.test(s0) && /HALF A MILLION BEGIN NEW LIFE OF LEISURE!/.test(s1.d) && s1.inv && s1.node === EXPECT[id].node, { s0, s1 });
            await p.screenshot({ path: path.join(OUT, B + '-inspect-' + BULLETIN + '-read.png') });
            await imagesIdle(p); await p.reload(); await ready(p); await settle(p);
            check(B, 'inventory', 'a reload keeps the bulletin read', /HALF A MILLION/.test(await p.evaluate((i) => window.CYOA_GAME.rules.describe(window.CYOA_GAME.story, window.CYOA_GAME.state, i), BULLETIN)));
          }
        }
      }
    }
    // The full kit: every carried item is reachable in the strip with its slot art decoded, one after another.
    async function kitScroll(p) {
      const id = 'ch8-node-pavement-works', prof = IDS.find((k) => START[k].profile && !/^ch8-bridge-/.test(k)) || id;
      await load(p, prof); await settle(p);
      const inv = await p.evaluate(() => window.CYOA_GAME.state.inventory.slice()), miss = [];
      for (const i of inv) { const s = await reveal(p, i); const x = s.find((y) => y.item === i); if (!x || (story.items[i].slotArt && !slotOk(s, i))) miss.push(i); }
      check(B, 'inventory', prof + ': all ' + inv.length + ' carried items scroll into the strip with their slot art', inv.length >= 14 && !miss.length, { miss, n: inv.length });
      await p.screenshot({ path: path.join(OUT, B + '-inventory-full-kit.png') });
    }
    // FR64 (docs/121): the rubber band left on the lever lights the lamp, before and after a reload, and the ball stays carried.
    async function bandRoute(p) {
      const id = 'ch8-node-lighting-band-offer', BAND = 'art/scenes/Ch8_there_goes_the_neighborhood/residential_street/street_lighting_band.png';
      await load(p, id); await settle(p); await pageOn(p); await take(p, START[id].next); await settle(p); await pageOn(p); await take(p, { choice: 'band' }); await settle(p);
      const see = async (tag) => { const L = await verifyArt(p, id + ' then band' + tag); const n = await p.evaluate(() => ({ node: window.CYOA_GAME.state.node, ball: window.CYOA_GAME.state.inventory.includes('rubber_band_ball') }));
        check(B, 'art', 'FR64: ch8_lighting_passed by the rubber band shows the lit lamp and keeps the ball' + tag, n.node === 'ch8_lighting_passed' && n.ball && L.want.scene === BAND && L.dom.scene === BAND, { n, want: L.want.scene, dom: L.dom.scene }); };
      await see(''); await imagesIdle(p); await p.reload(); await ready(p); await settle(p); await see(' (reloaded)');
    }
    jobs.push(bandRoute, kitScroll, ...IDS.filter((k) => START[k].next).map((id) => (p) => moment(p, id)));
    await Promise.all(Array.from({ length: WORKERS }, async () => { const w = await page0(); for (let j = jobs.shift(); j; j = jobs.shift()) await j(w.page); await w.ctx.close(); }));

    // coverage ---------------------------------------------------------------------------------------------------------
    const want = PROV.images.map((i) => i.path).concat([B04A, STREET], require('./final_release.js').added.filter((r) => r.path.includes('/Ch8_')).map((r) => r.path)), missed = want.filter((p) => !shown.has(p));
    check(B, 'coverage', 'all 39 approved Chapter 8 images, the residential street and the FR64 lighting band (docs/121) were shown and compared (items: decoded at native size)', want.length === 41 && !missed.length, missed);
    check(B, 'coverage', 'all 60 nodes were presented', Object.keys(N).every((n) => nodesSeen.has(n)), Object.keys(N).filter((n) => !nodesSeen.has(n)));
    check(B, 'console', 'no page or console errors, no missing file', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch08_qa_results.json'), JSON.stringify({ suite: 'ch08-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 8 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
