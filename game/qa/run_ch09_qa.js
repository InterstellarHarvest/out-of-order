#!/usr/bin/env node
// Browser acceptance of Chapter 9 - Home, Sweet Home (docs/119), in the real game, Chromium and Firefox. Follows run_ch08_qa.js
// (its page, pixel and inventory helpers are used unchanged). Every save is a real playthrough
// (tools/review/build-review-starts-ch09.js); a start on one of the walk's arrival profiles says so in its note.
//
//   printer     Chapter 8 -> 9 from the front door: Form 27B-6 plays once after ch8_front_door's CONTINUE (ten encountered
//               chapters, 09 HOME SWEET HOME typed as the new row (the form prints titles without commas, as Chapter 4's), the selected
//               9.68 s timing; one committed step; Chapter 9
//               opens on Chapter 8's own front door, everything carried
//   walks       four playthroughs from ch8_front_door to an ending, choosing with the keyboard and reloading along the way:
//               every node, inventory and flag as the engine says; both surviving endings
//   noreplay    a reload in Chapter 9, RETRY and CHECKPOINT after the Chapter 9 death never print again
//   play        every Chapter 9 start: the game, given the start's next input, arrives where the engine says; every SHOW / USE
//               is made with real clicks on the item and the inspector's button
//   art         every presented moment: the on-screen scene (exact 4x) and Focus A (1x) are the engine's own selection and the
//               approved picture for that node, pixel for pixel the approved PNGs; both bathroom states, also after a reload
//   hold        ending C: after "Six seconds pass." nothing moves and nothing takes input for six seconds (typed, and with the
//               typing skipped), the hall stays on screen, then the rest types on; a reload during or after it is not held again
//   endings     ending C and ending D: the approved last line, BEGIN AGAIN only, no popup; ending D on the flooded bathroom;
//               the final clock's cards and conditional lines with and without the dispute, also after a reload
//   coverage    every one of the 12 approved images, and the front door, was on screen; all 40 nodes
//   text        no card is cut off
//   panel       the narration and close-up text: every sign its own paragraph, no line or paragraph beyond the panel, shown to its end
//   inventory   returned belongings: the ITEM RECEIVED notice and the slot art; the full kit scrolls
//   fatal       the fatality: its popup with its approved art at exact 2x (628x412), its approved copy, RETRY, CHECKPOINT, EXIT, the
//               darkened frozen backdrop; the drained bathroom with the cylinder stays behind it, the flooded one never returns
//   exit        BEGIN AGAIN at each ending starts a new playthrough
//   console     no page or console errors, no missing file
//   NODE_PATH=<playwright install> node game/qa/run_ch09_qa.js
//   QA_WORKERS=3   pages playing at once in each browser (default 3)
// Writes game/qa/ch09_qa_results.json and game/qa/ch09_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch09_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const RS = require(path.join(ROOT, 'tools/review/review-starts.js')).load();
const START = Object.fromEntries(RS.starts.map((s) => [s.id, s]));
const Rules = require('../js/rules.js');
const { story } = require('../content/story.generated.js');
const Strip = require('./inventory_strip.js'); // docs/138
const CH = 'chapter-09', CH8 = 'chapter-08', C9 = story.chapters[CH], N = C9.nodes, N8 = N;
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/home.provenance.json'), 'utf8'));
const DEATHS = require('../content/death-presentations.generated.js').entries;
const P = (key) => PROV.images.find((i) => i.key === key).path;
const DOOR = 'art/scenes/Ch8_there_goes_the_neighborhood/own_street/own_front_door.png', HALL = P('scenes:home/entrance_hall'), FLOODED = P('scenes:home/bathroom'), CYLINDER = P('scenes:home/bathroom#states:capsule'), CLEARED = P('scenes:home/bathroom#states:clear');
const EXIT8 = 'ch8_front_door', FIRST = 'ch9_front_door', FATAL = 'ch9_f01', GOOD = 'ch9_ending_private', BAD = 'ch9_ending_frustrated', CLOCK = 'ch9_final_clock', UNLOCK = 'ch8_arrival_disputed', CONTINUE = 'continue_to_chapter_09_ch8_front_door';
const HELD = 'You go back to the bathroom. You step inside and close the door behind you. Six seconds pass.', ENDING_C = HELD + ' No bells. No instructions. Nobody applauds.', ENDING_D_LAST = 'You no longer have a place of employment.';
// The approved per-node pictures (CH9_APPROVED_ART_BINDINGS.json byNode, with the owner's ruling for the fatal node), kept apart
// from the engine's own selection: the screen must show both.
const CAPSULE_AT = ['ch9_capsule', 'ch9_capsule_focus', 'ch9_capsule_commit', FATAL], CLEAR_AT = ['ch9_cistern_empty', 'ch9_refill_focus', 'ch9_refill_repaired', 'ch9_refill_manual', 'ch9_jug_refill', 'ch9_cistern_ready'];
const approvedScene = (node) => (!N[node] ? null : node === FIRST ? DOOR : CAPSULE_AT.includes(node) ? CYLINDER : CLEAR_AT.includes(node) ? CLEARED : P('scenes:' + N[node].scene));
const IDS = Object.keys(START).filter((k) => /^ch9-/.test(k)), BRIDGES = IDS.filter((k) => /^ch9-bridge-/.test(k)), FATALS = IDS.filter((k) => /^ch9-fatal-/.test(k));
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
    // The text panel (docs/117 section 5, kept for Chapter 9): each sign the node always shows is a paragraph of its own; no line is wider than the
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
      check(B, 'art', label + ' (' + L.node + '): scene ' + w.scene + ' = the engine\'s selection and the approved picture for this node, the approved PNG at exact 4x NEAREST', w.scene === approvedScene(L.node) && L.dom.scene === w.scene && !L.dom.overlay && !w.overlay && !L.dom.regions.length && L.sized && px.n > 900000 && px.bad === 0, { dom: L.dom, w, px });
      shown.add(w.scene);
      if (w.mode === 'focus') {
        const f = await pixels(page, 'focusArt', [{ url: '/' + w.focus, scale: 1, x: 0, y: 0 }], crop);
        check(B, 'art', label + ' (' + L.node + '): Focus A ' + w.focus + ' = the engine\'s selection, the approved PNG at 1x', L.dom.focus === w.focus && L.sized && f.n > 100000 && f.bad === 0, { dom: L.dom.focus, w: w.focus, f });
        shown.add(w.focus);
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
    // The strip with an item in view and its slot picture loaded (several can arrive at once from the parcel hatch): the picture is
    // waited for, then read. One that never loads still fails the check that reads it.
    const revealLoaded = async (page, item) => { await reveal(page, item);
      await page.waitForFunction((it) => { const i = document.querySelector('#invWindow .slot[data-item="' + it + '"] img.item-art'); return !!i && i.complete && i.naturalWidth > 0; }, item, { timeout: 10000 }).catch(() => {});
      return strip(page); };
    const slotOk = (s, item) => { const x = s.find((y) => y.item === item); return !!x && (x.src || '').endsWith(story.items[item].slotArt) && x.complete && x.nw === 96; };

    // SHOW / USE as a player does it: the item in the strip, then the inspector's button.
    const gesture = async (page, inp) => {
      await reveal(page, inp.item);
      await page.click('#invWindow [data-item="' + inp.item + '"]');
      await page.waitForFunction((x) => window.CYOA_GAME.ui.inspector && window.CYOA_GAME.ui.inspector.id === x, inp.item, { timeout: 10000 });
      await page.click('[data-action="' + inp.verb + '"]');
    };
    const jobs = [];
    const scenePath = (page) => page.evaluate(() => { const n = document.getElementById('sceneArt'); return n && n.getAttribute('src') ? n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, '') : null; });
    // Every scene picture on show from now until read: a picture that only flashes is still seen.
    const watchScene = (page) => page.evaluate(() => { window.__scenes = []; clearInterval(window.__sceneTimer); window.__sceneTimer = setInterval(() => { const n = document.getElementById('sceneArt'), s = n && n.parentNode && n.getAttribute('src') ? n.getAttribute('src').split('?')[0].replace(/^(\.\.\/|\/)+/, '') : null; if (s && window.__scenes[window.__scenes.length - 1] !== s) window.__scenes.push(s); }, 8); });
    const scenesSeen = (page) => page.evaluate(() => { clearInterval(window.__sceneTimer); return window.__scenes || []; });
    // Every phase from now until read, with its time and the narration on show when it began.
    const watchPhases = (page) => page.evaluate(() => { window.__phases = [[document.body.dataset.phase, performance.now(), '']]; if (window.__phaseObs) window.__phaseObs.disconnect();
      window.__phaseObs = new MutationObserver(() => { const d = document.getElementById('narration'); window.__phases.push([document.body.dataset.phase, performance.now(), d ? d.dataset.text || '' : '', d ? d.dataset.typing : '']); }); window.__phaseObs.observe(document.body, { attributes: true, attributeFilter: ['data-phase'] }); });
    const phases = (page) => page.evaluate(() => window.__phases || []);
    const narration = (page) => page.evaluate(() => { const d = document.getElementById('narration'); return d ? d.dataset.text || '' : ''; });
    const endState = (page) => page.evaluate(() => { const G = window.CYOA_GAME; return { node: G.state.node, phase: document.body.dataset.phase, cards: G.ui.cards.map((c) => c.text), open: G.endPresentation.isOpen(), steps: G.state.steps, suspended: G.state.flags.ch9_automatic_services_suspended, ending: G.state.flags.ch9_ending }; });
    // A real mouse click in the middle of the narration panel (what a player clicks to finish the typing).
    const poke = async (page) => { const c = await page.evaluate(() => { const b = document.getElementById('narration').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await page.mouse.click(c[0], c[1]); };
    // Play on (finishing typing, turning presentation pages) until the predicate holds.
    const until = async (page, pred, arg, ms) => {
      for (const t = Date.now(); !(await page.evaluate(pred, arg));) {
        if (Date.now() - t > (ms || 60000)) throw new Error('never reached: ' + String(pred).slice(0, 80));
        const s = await page.evaluate(() => ({ phase: document.body.dataset.phase, cont: window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue', printing: !!document.getElementById('printTransition'), keep: !!window.__keepNarration && window.CYOA_GAME.surfaces.mode() === 'narrative' }));
        if (!s.printing && s.phase === 'typing' && !s.keep) await page.click('#speechText', { timeout: 2000 }).catch(() => {});
        else if (!s.printing && s.phase === 'choosing' && s.cont) await take(page, { choice: '__continue' });
        await page.waitForTimeout(40);
      }
    };

    // printer + walks ------------------------------------------------------------------------------------------------------
    for (const id of BRIDGES) jobs.push(async (page) => {
      await load(page, id); await settle(page); await pageOn(page);
      const s0 = await st(page);
      let model = Rules.step(story, restore(id), { choice: CONTINUE }).state;
      check(B, 'printer', id + ': ch8_front_door offers one CONTINUE, on the front door picture', s0.node === EXIT8 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].kind === 'continue') && await scenePath(page) === DOOR);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
      const t0 = Date.now(), cur = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
      await page.waitForTimeout(5200);
      await page.screenshot({ path: path.join(OUT, B + '-printer-' + id + '.png') });
      await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 20000 });
      const dur = (Date.now() - t0) / 1000;
      await settle(page);
      const s1 = await st(page), titles = cur.rows.map((r) => r.number + ' ' + r.title).join(' | ');
      check(B, 'printer', id + ': plays once at the Chapter 8 -> 9 boundary, with one committed step, everything carried', s0.chapter === CH8 && s1.steps === s0.steps + 1 && s1.chapter === CH && s1.node === FIRST && s1.count === 1 && s1.printer === 'done' && JSON.stringify(s1.inv) === JSON.stringify(s0.inv)
        && Object.keys(s0.flags).every((f) => JSON.stringify(s1.flags[f]) === JSON.stringify(s0.flags[f])), { s0: s0.inv, s1: s1.inv, node: s1.node, count: s1.count });
      check(B, 'printer', id + ': ten encountered chapters, 09 HOME SWEET HOME typed as the new row (titles print without commas, as 04 SOMETHING OLD SOMETHING SOLD), in the selected timing', /^00 THE LAST GOOD DAY \| 01 HOUSE OF TOMORROW \| .* \| 04 SOMETHING OLD SOMETHING SOLD \| .* \| 08 THERE GOES THE NEIGHBORHOOD \| 09 HOME SWEET HOME$/.test(titles) && cur.rows.length === 10 && Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { titles, dur, total: cur.total });
      await pageOn(page);
      const L = await verifyArt(page, id + ' opening', true);
      check(B, 'printer', id + ': Chapter 9 opens on Chapter 8\'s own front door, the same picture as before the printer', L.want.scene === DOOR);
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
        if (k % 3 === 0 && !N[s.node].end) { await pageOn(page); await verifyArt(page, id + ' step ' + (k + 1)); }
      }
      await pageOn(page);
      const end = await st(page), good = model.node === GOOD;
      check(B, 'walks', id + ': ' + START[id].route.length + ' keyboard inputs, ' + reloads + ' reloads, node, inventory and flags as the engine says at every step, to ' + model.node, !wrong.length && end.node === model.node && (good || model.node === BAD), wrong.slice(0, 3));
      const Lend = await verifyArt(page, id + ' ending', true);
      check(B, 'endings', id + ': ' + (good ? 'ending C stays in the hall, the bathroom door closed' : 'ending D shows the flooded bathroom again, after the cleared one'), Lend.want.scene === (good ? HALL : FLOODED) && Lend.dom.scene === (good ? HALL : FLOODED));
      await page.screenshot({ path: path.join(OUT, B + '-ending-' + id + '.png') });
      const g = await endState(page), text = await narration(page);
      check(B, 'endings', id + ': its approved last line, only BEGIN AGAIN, no popup', (good ? text.split('\n').pop() === ENDING_C : text.split('\n').pop().endsWith(ENDING_D_LAST)) && g.cards.length === 1 && /BEGIN AGAIN/.test(g.cards[0]) && !g.open && (good ? g.suspended === true && g.ending === 'private' : !g.suspended && g.ending === 'frustrated'), { g, text: text.slice(-160) });
      await page.evaluate(() => window.CYOA_GAME.focusCard(0)); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.CYOA_GAME.state.chapter === 'prologue-00', null, { timeout: 20000 }); await settle(page);
      const n = await st(page);
      check(B, 'exit', id + ': BEGIN AGAIN starts a new playthrough at the Prologue: empty inventory, no Chapter 8 or 9 flag, no printer replay of the old chapters', n.chapter === 'prologue-00' && n.inv.length === 0 && Object.keys(n.flags).filter((f) => /^ch[89]_/.test(f)).every((f) => JSON.stringify(n.flags[f]) === JSON.stringify(story.initialState.flags[f])), { node: n.node, inv: n.inv });
    });

    // hold: ending C ---------------------------------------------------------------------------------------------------------------
    const toEndingC = async (page) => {
      await load(page, 'ch9-ending-private'); await settle(page); await pageOn(page);
      const before = await endState(page);
      await watchScene(page);
      await page.evaluate(() => { window.__keepNarration = true; }); // the ending's own typing is left alone
      await take(page, START['ch9-ending-private'].next);
      // The suspension notice at the clock, then the hall: stop as the ending itself begins to type.
      await until(page, (G) => window.CYOA_GAME.state.node === G && window.CYOA_GAME.surfaces.mode() === 'narrative' && ['typing', 'holding'].includes(document.body.dataset.phase) && (document.getElementById('narration').dataset.text || '').indexOf('You go back') !== -1, GOOD);
      return before;
    };
    for (const how of ['typed', 'skipped']) jobs.push(async (page) => {
      const before = await toEndingC(page);
      await watchPhases(page);
      if (how === 'skipped') await poke(page);
      await page.waitForFunction(() => document.body.dataset.phase === 'holding', null, { timeout: 20000 });
      const held = await narration(page), s1 = await endState(page), ink = () => page.evaluate(() => document.getElementById('narrationText').toDataURL()), ink0 = await ink();
      check(B, 'hold', how + ': when "Six seconds pass." has been ' + (how === 'typed' ? 'typed' : 'shown by skipping the typing') + ' the game holds: nothing after it is on screen, and no card', held.split('\n').pop() === HELD && s1.phase === 'holding' && s1.cards.length === 0 && s1.node === GOOD && s1.steps === before.steps + 1, { held: held.slice(-120), s1 });
      // Nothing takes input while it holds (all of this happens within its first two seconds).
      await page.waitForTimeout(500);
      await poke(page); await page.keyboard.press('Enter'); await page.keyboard.press(' ');
      await page.evaluate(() => { const G = window.CYOA_GAME; G.flow.skip(); G.flow.choose(0); });
      await page.waitForTimeout(400);
      const mid = await endState(page), midText = await narration(page), ink1 = await ink(), behind = await scenePath(page);
      await page.screenshot({ path: path.join(OUT, B + '-ending-c-hold-' + how + '.png') });
      check(B, 'hold', how + ': the hall is the picture on screen while it holds', behind === HALL, behind);
      check(B, 'hold', how + ': a click, Enter, Space, skip and choose during the hold change nothing', mid.phase === 'holding' && midText === held && mid.steps === s1.steps && mid.cards.length === 0, { mid });
      await page.waitForFunction(() => document.body.dataset.phase !== 'holding', null, { timeout: 15000 });
      const ph = await phases(page), i = ph.findIndex((p) => p[0] === 'holding'), ms = i >= 0 && ph[i + 1] ? ph[i + 1][1] - ph[i][1] : -1;
      check(B, 'hold', how + ': it holds once, for six seconds (' + Math.round(ms) + ' ms), then goes on typing', ph.filter((p) => p[0] === 'holding').length === 1 && ms >= 5990 && ms < 6400 && ph[i][2].split('\n').pop() === HELD && ph[i][3] === 'false' && ph[i + 1][0] === 'typing' && ph[i + 1][2].split('\n').pop() === ENDING_C && ph[i + 1][3] === 'true', ph.map((p) => [p[0], Math.round(p[1]), p[3]]));
      await settle(page);
      const end = await endState(page), text = await narration(page), seen = await scenesSeen(page), ink2 = await ink();
      check(B, 'hold', how + ': the narration drawn on screen does not change while it holds, and has grown when it ends', ink0 === ink1 && ink2 !== ink0 && ink0.length > 2000);
      check(B, 'hold', how + ': the rest is typed on at the end of the same paragraph: the approved ending, word for word, then BEGIN AGAIN and no popup', text.split('\n').pop() === ENDING_C && text.split('\n').length === held.split('\n').length && end.node === GOOD && end.cards.length === 1 && /BEGIN AGAIN/.test(end.cards[0]) && !end.open && end.steps === s1.steps, { text: text.slice(-200), end });
      check(B, 'hold', how + ': the hall, its bathroom door closed, is on screen from the door closing to the end; nothing else is shown after it', seen[seen.length - 1] === HALL && seen.every((p) => p === HALL || p === P('scenes:home/utility_cupboard')), seen);
      await verifyArt(page, 'ending C, complete (' + how + ')', how === 'typed'); await cardsFit(page, 'ending C'); await panelFits(page, 'ending C');
      await page.screenshot({ path: path.join(OUT, B + '-ending-c-' + how + '.png') });
      // A reload on the settled ending: the whole text at once, never held again.
      await imagesIdle(page); await page.reload(); await ready(page); await watchPhases(page); await settle(page);
      const again = await endState(page), ph2 = await phases(page), text2 = await narration(page);
      check(B, 'hold', how + ': a reload on ending C restores it whole and is not held again', again.node === GOOD && again.steps === end.steps && text2.split('\n').pop() === ENDING_C && !ph2.some((p) => p[0] === 'holding') && again.cards.length === 1 && !again.open && await scenePath(page) === HALL, { again, ph2: ph2.map((p) => p[0]) });
    });
    jobs.push(async (page) => {
      await toEndingC(page);
      await poke(page);
      await page.waitForFunction(() => document.body.dataset.phase === 'holding', null, { timeout: 20000 });
      await page.waitForTimeout(2000);
      await imagesIdle(page); await page.reload(); await ready(page); await watchPhases(page); await settle(page);
      const end = await endState(page), ph = await phases(page), text = await narration(page);
      check(B, 'hold', 'a reload in the middle of the hold lands on ending C, whole, with BEGIN AGAIN: the step was already saved', end.node === GOOD && text.split('\n').pop() === ENDING_C && !ph.some((p) => p[0] === 'holding') && end.cards.length === 1 && /BEGIN AGAIN/.test(end.cards[0]) && !end.open && end.suspended === true, { end, text: text.slice(-120) });
    });

    // endings: the final clock and ending D -------------------------------------------------------------------------------------------
    for (const [id, cards] of [['ch9-clock-disputed', ['SUSPEND AUTOMATIC SERVICES PENDING CORRECTION.', 'ACCEPT THE RECORDED ARRIVAL.']], ['ch9-clock-undisputed', ['ACCEPT THE RECORDED ARRIVAL.']]]) jobs.push(async (page) => {
      await load(page, id); await settle(page); await pageOn(page);
      await take(page, START[id].next); await settle(page);
      const read = async () => { let text = await page.evaluate(() => document.getElementById('focusDescription').dataset.text || ''); for (let i = 0; i < 12 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(page, { choice: '__continue' }); await settle(page); text += '\n' + await page.evaluate(() => document.getElementById('focusDescription').dataset.text || ''); } return text; };
      const text = await read(), g = await endState(page), dis = id === 'ch9-clock-disputed';
      const lockedShown = await page.evaluate(() => (window.CYOA_GAME.flow.view().locked || []).length);
      check(B, 'endings', id + ': the final clock offers ' + cards.length + ' card' + (cards.length > 1 ? 's: SUSPEND and ACCEPT' : ': ACCEPT alone, nothing shown as locked'), g.node === CLOCK && JSON.stringify(g.cards) === JSON.stringify(cards) && lockedShown === 0 && await page.evaluate((f) => window.CYOA_GAME.state.flags[f] === true, UNLOCK) === dis, g);
      check(B, 'endings', id + ': its conditional lines: ' + (dis ? 'CORRECTION REQUESTED, and not that no discrepancy is registered' : 'no discrepancy is registered, and no correction line'), /RESIDENTIAL ARRIVAL: COMPLETE/.test(text) && /CORRECTION REQUESTED/.test(text) === dis && /No discrepancy is registered/.test(text) === !dis, text.slice(0, 600));
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '-last-page.png') });
      await imagesIdle(page); await page.reload(); await ready(page); await settle(page); await pageOn(page);
      const r = await endState(page);
      check(B, 'endings', id + ': a reload at the clock offers the same card' + (cards.length > 1 ? 's' : ''), r.node === CLOCK && JSON.stringify(r.cards) === JSON.stringify(cards), r);
    });
    for (const id of ['ch9-ending-frustrated-disputed', 'ch9-ending-frustrated-undisputed']) jobs.push(async (page) => {
      await load(page, id); await settle(page); await pageOn(page);
      await watchScene(page); await watchPhases(page);
      await take(page, START[id].next); await settle(page); await pageOn(page);
      const g = await endState(page), text = await narration(page), seen = await scenesSeen(page), ph = await phases(page);
      check(B, 'endings', id + ': ACCEPT ends at ending D: "' + ENDING_D_LAST + '", BEGIN AGAIN only, no popup, never held', g.node === BAD && text.split('\n').pop().endsWith(ENDING_D_LAST) && /ALTERNATIVE SANITARY FACILITIES AVAILABLE/.test(text) && g.cards.length === 1 && /BEGIN AGAIN/.test(g.cards[0]) && !g.open && g.ending === 'frustrated' && !g.suspended && !ph.some((p) => p[0] === 'holding'), { g, text: text.slice(-160) });
      check(B, 'endings', id + ': the flooded bathroom returns (the cleared one is not shown at the ending)', seen[seen.length - 1] === FLOODED && !seen.includes(CLEARED) && !seen.includes(CYLINDER), seen);
      await verifyArt(page, id, true); await cardsFit(page, id); await panelFits(page, id);
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      await imagesIdle(page); await page.reload(); await ready(page); await settle(page);
      check(B, 'endings', id + ': a reload stays on ending D with the flooded bathroom', (await endState(page)).node === BAD && await scenePath(page) === FLOODED);
    });

    const openPopup = async (p) => { for (let i = 0; i < 80 && !(await p.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
      // Open, its picture may still be loading: wait for it (an image that never loads still fails, on its size below).
      await p.waitForFunction(() => { const i = document.getElementById('endArt'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 10000 }).catch(() => {}); };
    // noreplay ---------------------------------------------------------------------------------------------------------
    jobs.push(async (page) => {
      await load(page, 'ch9-node-cupboard'); await settle(page);
      const a = await st(page);
      await imagesIdle(page); await page.reload(); await ready(page);
      const saw = await page.evaluate(() => !!document.getElementById('printTransition'));
      await settle(page);
      const b = await st(page);
      check(B, 'noreplay', 'a reload in Chapter 9 resumes at the same step without the printer', !saw && b.count === 0 && b.steps === a.steps && b.node === a.node, { a: a.node, b: b.node, saw });
    });
    for (const fid of FATALS) for (const kind of ['retry', 'checkpoint']) jobs.push(async (page) => {
        await load(page, fid); await settle(page);
        await take(page, START[fid].next); await openPopup(page);
        const c0 = await st(page);
        await page.click('#endPresentation button[data-action="' + kind + '"]');
        await page.waitForFunction(() => !window.CYOA_GAME.endPresentation.isOpen(), null, { timeout: 20000 });
        await settle(page);
        const c1 = await st(page), attempt = await page.evaluate(() => window.CYOA_GAME.state.attempt || 0);
        check(B, 'noreplay', fid + ': ' + kind.toUpperCase() + ' restores ' + (kind === 'retry' ? 'the deciding state' : 'the Chapter 9 entry at the front door') + ' in a new attempt, without the printer',
          c0.open && c1.chapter === CH && c1.node === (kind === 'retry' ? START[fid].node.split(':')[1] : FIRST) && attempt >= 1 && c1.count === c0.count && (kind === 'retry' ? JSON.stringify(c1.inv) === JSON.stringify(restore(fid).inventory) : Object.keys(c1.flags).filter((f) => /^ch9_/.test(f)).every((f) => JSON.stringify(c1.flags[f]) === JSON.stringify(story.initialState.flags[f]))), { c0: c0.node, c1: c1.node, attempt });
        await verifyArt(page, fid + ' after ' + kind);
    });

    // play + art + inventory + fatal, over WORKERS pages -------------------------------------------------------------------------
    async function moment(p, id) {
      await load(p, id); await settle(p); await pageOn(p);
      const s = START[id], inp = s.next;
      const dead = deathAt(EXPECT[id].node);
      if (dead) await watchScene(p);
      await (inp.verb ? gesture(p, inp) : take(p, inp));
      if (dead) {
        await openPopup(p);
        const pop = await p.evaluate(() => {
          const G = window.CYOA_GAME, r = document.getElementById('endPresentation'), img = document.getElementById('endArt');
          return { open: G.endPresentation.isOpen(), node: G.state.node, entry: r && r.dataset.entry, overflow: r && r.dataset.textOverflow, title: (document.getElementById('endTitle') || { dataset: {} }).dataset.text, body: Array.from(document.querySelectorAll('#endPresentation canvas')).map((c) => c.dataset.text).filter(Boolean).join(' ').replace(/\s+/g, ' '),
            backdrop: Object.assign({}, (document.getElementById('endBackdrop') || { dataset: {} }).dataset), src: img && img.getAttribute('src'), w: img && img.width, h: img && img.height, nw: img && img.naturalWidth,
            controls: Array.from(document.querySelectorAll('#endPresentation button')).map((x) => x.dataset.label + ':' + x.dataset.available) };
        });
        check(B, 'fatal', id + ': its popup ' + dead.title + ' opens with its approved art at exact 2x (628x412), RETRY, CHECKPOINT and EXIT, its text fitting', pop.open && pop.node === EXPECT[id].node && pop.entry === dead.id && pop.title === dead.title && pop.title === 'SIGNED FOR' && pop.body.includes(dead.body[0]) && pop.body.includes('Your delivery has reached the correct address.') && pop.overflow === 'false' && (pop.src || '').split('?')[0].replace(/^(\.\.\/|\/)+/, '') === dead.art.path
          && pop.nw === 314 && pop.w === 628 && pop.h === 412 && JSON.stringify(pop.controls) === JSON.stringify(['RETRY:true', 'CHECKPOINT:true', 'EXIT:true']), pop);
        check(B, 'fatal', id + ': the frozen scene behind it is pixelated and darkened', pop.backdrop.method === 'exact' && +pop.backdrop.block > 1 && +pop.backdrop.multiply > 0 && +pop.backdrop.multiply < 1, pop.backdrop);
        const px = await pixels(p, 'endArt', [{ url: '/' + dead.art.path, scale: 2, x: 0, y: 0 }], B === 'chromium' && /^ch9-fatal-/.test(id) ? path.join(OUT, 'crop-' + id + '.png') : null);
        check(B, 'fatal', id + ': ' + dead.art.path + ' on screen = the approved PNG at exactly 2x', px.n === 628 * 412 && px.bad === 0, px);
        const seen = await scenesSeen(p), behind = await scenePath(p);
        check(B, 'fatal', id + ': the drained bathroom with the cylinder stays behind the fatal text and the popup; the flooded bathroom never returns, not even for a frame', behind === CYLINDER && seen.length > 0 && seen.every((x) => x === CYLINDER), { behind, seen });
        shown.add(dead.art.path); nodesSeen.add(pop.node);
        if (/^ch9-fatal-/.test(id)) await p.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
        return;
      }
      await settle(p);
      const now = await p.evaluate(() => ({ node: window.CYOA_GAME.state.node, inv: window.CYOA_GAME.state.inventory.slice(), notice: Object.assign({}, (document.getElementById('itemNotice') || {}).dataset || {}) }));
      check(B, 'play', id + ': ' + (inp.choice || inp.verb + ' ' + inp.item) + ' arrives where the engine says (' + EXPECT[id].node + ')', now.node === EXPECT[id].node && JSON.stringify(now.inv) === JSON.stringify(EXPECT[id].inv), { now, want: EXPECT[id] });
      // REDEEM's one result line is conditional: with a ticket never folded the passage is empty and the game goes straight on.
      if (id === 'ch9-redeem-folded-ticket' || id === 'ch9-node-home-parcel-intact') { const text = await narration(p), folded = id === 'ch9-redeem-folded-ticket';
        check(B, 'play', id + ': ' + (folded ? 'the folded ticket is unfolded first, then the parcel arrives' : 'no unfolding line for a ticket that was never folded; the parcel arrives at once'), text.includes('You unfold the little paper hat and smooth it flat.') === folded && text.includes('The ticket disappears into the slot.'), text.slice(-260)); }
      const got = EXPECT[id].inv.filter((i) => !restore(id).inventory.includes(i));
      if (got.length) check(B, 'inventory', id + ': an ITEM RECEIVED notice names a returned item (' + got.join(', ') + ')', got.includes(now.notice.item) && now.notice.text === 'ITEM RECEIVED: ' + story.items[now.notice.item].name, now.notice);
      await verifyArt(p, id, /^ch9-(node|clock|ending)-/.test(id));
      await cardsFit(p, id);
      await p.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      if (B === 'chromium' && /^ch9-node-/.test(id)) for (let i = 2; i < 6 && await p.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take(p, { choice: '__continue' }); await settle(p); await p.screenshot({ path: path.join(OUT, B + '-' + id + '-page' + i + '.png') }); }
      await pageOn(p); await cardsFit(p, id + ' (last page)'); await panelFits(p, id);
      if (id === 'ch9-node-capsule' || id === 'ch9-node-cistern-empty') {
        await imagesIdle(p); await p.reload(); await ready(p); await settle(p);
        const L = await verifyArt(p, id + ' reloaded'), want = id === 'ch9-node-capsule' ? CYLINDER : CLEARED;
        check(B, 'art', id + ': the save restores the ' + (id === 'ch9-node-capsule' ? 'cylinder' : 'cleared') + ' bathroom', L.want.scene === want && L.dom.scene === want);
      }
      if (/^ch9-take-/.test(id)) for (const item of got) {
        const sl = await revealLoaded(p, item);
        check(B, 'inventory', id + ': the strip shows ' + item + '\'s approved slot art (96x96, decoded)', slotOk(sl, item), sl.filter((x) => x.item === item));
      }
    }
    // The full kit: every carried item is reachable in the strip with its slot art decoded, one after another.
    async function kitScroll(p) {
      const prof = IDS.find((k) => /^full-kit/.test(START[k].profile || '') && !/^ch9-bridge-/.test(k));
      await load(p, prof); await settle(p);
      const inv = await p.evaluate(() => window.CYOA_GAME.state.inventory.slice()), miss = [];
      for (const i of inv) { const s = await revealLoaded(p, i); const x = s.find((y) => y.item === i); if (!x || (story.items[i].slotArt && !slotOk(s, i))) miss.push(i); }
      check(B, 'inventory', prof + ': all ' + inv.length + ' carried items scroll into the strip with their slot art', inv.length >= 10 && !miss.length, { miss, n: inv.length });
      await p.screenshot({ path: path.join(OUT, B + '-inventory-full-kit.png') });
    }
    jobs.push(kitScroll, ...IDS.filter((k) => START[k].next && k !== 'ch9-ending-private').map((id) => Object.assign((p) => moment(p, id), { label: id })));
    // A scenario that throws fails by name and the others go on, on a fresh page.
    await Promise.all(Array.from({ length: WORKERS }, async () => { let w = await page0();
      for (let j = jobs.shift(); j; j = jobs.shift()) { try { await j(w.page); } catch (e) { check(B, 'run', (j.label || 'a scenario') + ' did not finish: ' + String(e && e.message).split('\n')[0], false, String(e && e.stack).slice(0, 500)); await w.ctx.close().catch(() => {}); w = await page0(); } }
      await w.ctx.close(); }));

    // coverage ---------------------------------------------------------------------------------------------------------
    const want = PROV.images.map((i) => i.path).concat([DOOR]), missed = want.filter((p) => !shown.has(p));
    check(B, 'coverage', 'all 12 approved Chapter 9 images and the front door were shown and compared', want.length === 13 && !missed.length, missed);
    check(B, 'coverage', 'all 40 nodes were presented', Object.keys(N).every((n) => nodesSeen.has(n)), Object.keys(N).filter((n) => !nodesSeen.has(n)));
    check(B, 'console', 'no page or console errors, no missing file', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch09_qa_results.json'), JSON.stringify({ suite: 'ch09-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 9 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
