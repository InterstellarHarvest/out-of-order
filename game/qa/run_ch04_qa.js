#!/usr/bin/env node
// Browser acceptance of Chapter 4 and the Form 27B-6 chapter transition (game issue #27, docs/107), in the real
// game, Chromium and Firefox. Every save is a real playthrough (tools/review/build-review-starts.js, built from the
// QA route catalogue with real dice): no invented inventory, flags or rolls.
//
//   printer      Chapter 3 -> 4: the printer plays once at the boundary (after the ending's CONTINUE), the five
//                encountered chapters with canonical titles, Chapter 4 on the joined second sheet, ~9.68 s; one step
//   skip         Escape and a pointer press complete it at once, exactly once; nothing is stepped or saved again
//   reload       a reload mid-printer lands in Chapter 4 with its text, no replay and no second step
//   newgame      a new game prints only the Prologue (no cross-out or advance), shorter; Enter skips
//   reduced      prefers-reduced-motion: the printer still completes; one step
//   checkpoint   CHECKPOINT after a Chapter 4 death restores the chapter entry without the printer
//   inspect      the bridal door's INSPECT opens the approved square image; X / Escape return to the same Focus A
//                node, cards, state and save
//   beats        conditional art appears when its authored words are typed: Lot 61, the water, the restroom burst
//   fatal        each of the four Chapter 4 deaths opens its popup with its approved art and RETRY
//   scale        the printer covers exactly the stage at 1920x1080 and 1280x720
//   redesign     game issue #32 (docs/108): every redesigned moment on a real playthrough at 1920x1080: the scene
//                image while the node types (the approved frame before the beat, the next from the beat, nothing
//                else: no actor leak), the settled frame, and its pixels on screen = the native PNG at exact 4x NEAREST
//   NODE_PATH=<playwright install> node game/qa/run_ch04_qa.js
// Writes game/qa/ch04_qa_results.json and game/qa/ch04_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const Layout = require('./art_layout.js'); // docs/118: this suite names images by their path before the art/ move
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch04_screenshots');
fs.mkdirSync(OUT, { recursive: true });
// The committed review starts (tools/review/build-review-starts.js), as every later chapter suite uses them. The content
// job proves them genuine playthroughs of this content (validate_ch04_redesign.js, validate_ch05/06/07.js). This suite
// used to rebuild them first, which since Chapter 7 cost ~25 minutes on CI and rewrote committed files (game issue #43);
// starts built for other content still fail the suite here.
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
{
  const { story } = require(path.join(ROOT, 'game/content/story.generated.js'));
  if (box.REVIEW_STARTS.story !== story.id || box.REVIEW_STARTS.version !== story.version) {
    console.error('FAIL the review starts are built for ' + box.REVIEW_STARTS.story + ' v' + box.REVIEW_STARTS.version + ', the game is ' + story.id + ' v' + story.version + ': run node tools/review/build-review-starts.js');
    process.exit(1);
  }
}
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
}
// Pixels on screen vs the source PNG drawn at its class's integer scale (game/qa/run_ch01_art_qa.js): compared wherever
// nothing is drawn above the art by design (the shell frame's own alpha and the development draft stamp are masked).
async function pixels(page, region, layers) {
  await page.waitForFunction(() => { const n = document.getElementById('itemNotice'); return !n || getComputedStyle(n).display === 'none'; }, null, { timeout: 20000 });
  const box = await page.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, region);
  const shot = await page.screenshot({ clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  return page.evaluate(async ({ b64, layers, box }) => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('load ' + src.slice(0, 60))); i.src = src; });
    const s = await load('data:image/png;base64,' + b64);
    const W = s.naturalWidth, H = s.naturalHeight;
    const a = document.createElement('canvas'); a.width = W; a.height = H;
    const ac = a.getContext('2d'); ac.drawImage(s, 0, 0);
    const e = document.createElement('canvas'); e.width = W; e.height = H;
    const ec = e.getContext('2d'); ec.imageSmoothingEnabled = false;
    for (const l of layers) { const im = await load(l.url + '?px'); ec.drawImage(im, l.x, l.y, im.naturalWidth * l.scale, im.naturalHeight * l.scale); }
    const st = document.getElementById('draftStamp');
    const sr = st && st.style.display !== 'none' ? st.getBoundingClientRect() : null;
    const shell = document.getElementById('shell'), shr = shell.getBoundingClientRect();
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const mc = m.getContext('2d');
    mc.drawImage(await load(shell.currentSrc || shell.src), shr.x - box.x, shr.y - box.y, shr.width, shr.height);
    const M = mc.getImageData(0, 0, W, H).data, A = ac.getImageData(0, 0, W, H).data, E = ec.getImageData(0, 0, W, H).data;
    let n = 0, bad = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (sr && box.x + x >= sr.left - 1 && box.x + x < sr.right + 1 && box.y + y >= sr.top - 1 && box.y + y < sr.bottom + 1) continue;
        const i = (y * W + x) * 4;
        if (M[i + 3] !== 0) continue;
        n++;
        if (Math.abs(A[i] - E[i]) > 3 || Math.abs(A[i + 1] - E[i + 1]) > 3 || Math.abs(A[i + 2] - E[i + 2]) > 3) bad++;
      }
    }
    return { n, bad, W, H };
  }, { b64: shot.toString('base64'), layers, box });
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
  for (const name of require('./qa-browsers.js')()) {
    const browser = await pw[name].launch();
    const errs = [];
    const page0 = async (opts) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opts || {}));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      // Test infrastructure only: count this page's in-flight image requests, and serve a same-origin seed page
      // that does not start the game (see load()).
      INFLIGHT.set(page, 0);
      page.on('request', (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) + 1); });
      const ended = (r) => { if (r.resourceType() === 'image') INFLIGHT.set(page, INFLIGHT.get(page) - 1); };
      page.on('requestfinished', ended);
      page.on('requestfailed', ended);
      await page.route(BASE + SEED, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><title>seed</title>' }));
      return { ctx, page };
    };
    // Firefox logs an image download cut off by navigation as "Image corrupt or truncated" (a console error). The
    // printer's 2.5 MB paper can still be downloading after a skip, or mid-printer, when the test leaves the page; on
    // a slow runner that failed the console check (PR #30 CI). So the test never leaves or reloads a page while an
    // image is still downloading. The game is unchanged and every assertion stands.
    const imagesIdle = async (page) => {
      const t = Date.now();
      while (INFLIGHT.get(page) > 0) {
        if (Date.now() - t > 30000) throw new Error('images still downloading after 30 s (' + INFLIGHT.get(page) + ')');
        await page.waitForTimeout(50);
      }
    };
    const load = async (page, id, query) => {
      await imagesIdle(page);
      // The save is written from the seed page: /game/index.html?nosave would start a new game, whose Menu -> Prologue
      // printer begins downloading its paper only for the next navigation to cut it off.
      await page.goto(BASE + SEED);
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, id ? START[id].save : null]);
      await page.goto(BASE + '/game/index.html' + (query ? query + '&nomenu' : '?nomenu'));
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    };
    const choosing = (page) => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 90000 });
    const settle = async (page) => { await choosing(page); };
    const take = (page, inp) => page.evaluate((n) => { const G = window.CYOA_GAME; if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, inp);
    const st = (page) => page.evaluate(() => ({ steps: window.CYOA_GAME.state.steps, chapter: window.CYOA_GAME.state.chapter, node: window.CYOA_GAME.state.node,
      printer: document.body.dataset.printer || null, count: +(document.body.dataset.printerCount || 0) }));
    const B = name;
    let { ctx, page } = await page0();

    // printer ------------------------------------------------------------------------------------------
    await load(page, 'ch3-presenter_help_end-pass'); await settle(page);
    const s0 = await st(page);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
    const t0 = Date.now();
    const cur = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
    const pages = await page.evaluate(() => document.querySelectorAll('#printTransition .paper-page').length);
    const imgs = await page.evaluate(() => Array.from(document.querySelectorAll('#printTransition img')).map((i) => [i.getAttribute('src').replace(/^.*\/art\//, 'art/'), i.naturalWidth, i.naturalHeight]));
    const mid = await st(page);
    await page.waitForTimeout(5200);
    await page.screenshot({ path: path.join(OUT, B + '-printer-hold.png') });
    await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 20000 });
    const dur = (Date.now() - t0) / 1000;
    const s1 = await st(page);
    const titles = cur.rows.map((r) => r.number + ' ' + r.title).join(' | ');
    check(B, 'printer', 'plays at the Chapter 3 -> 4 boundary after the ending CONTINUE, once, with one committed step', mid.steps === s0.steps + 1 && s1.steps === s0.steps + 1 && s1.chapter === 'chapter-04' && s1.count === 1 && s1.printer === 'done', { s0, mid, s1 });
    check(B, 'printer', 'rows: the five encountered chapters, canonical titles ([..] note stripped, comma omitted)', cur.scenario === 4
      && titles === "00 THE LAST GOOD DAY | 01 HOUSE OF TOMORROW | 02 BIOLOGY PARK - YOUR NATURE IS REQUIRED | 03 THE PEOPLE'S PAVILION - ONE EXPERIENCE PER PERSON | 04 SOMETHING OLD SOMETHING SOLD", titles);
    check(B, 'printer', 'Chapter 4 is typed on a joined second copy of the approved sheet; the approved PNGs at their native sizes', pages === 2
      && imgs.filter((i) => i[0] === 'art/ui/chapter_transition/form-27b6-blank-v01.png' && i[1] === 1024 && i[2] === 1536).length === 2
      && imgs.filter((i) => i[0] === 'art/ui/chapter_transition/printer-slot-v01.png' && i[1] === 2172 && i[2] === 724).length === 2, imgs);
    check(B, 'printer', 'the selected timing: 9.68 s plan, played in 9.6-11 s', Math.abs(cur.total - 9.68) < 0.001 && dur > 9.6 && dur < 11, { plan: cur.total, dur });
    await settle(page);

    // skip -----------------------------------------------------------------------------------------------
    for (const how of ['Escape', 'pointer']) {
      await load(page, 'ch3-door_reverse_end'); await settle(page);
      const a = await st(page);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
      await page.waitForTimeout(800);
      if (how === 'Escape') await page.keyboard.press('Escape'); else await page.mouse.click(640, 360);
      await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 5000 });
      await page.keyboard.press('Escape'); // a second key after completion does nothing
      await settle(page);
      const b = await st(page);
      check(B, 'skip', how + ' completes the printer at once, exactly once, with no further step', b.printer === 'skipped' && b.count === 1 && b.steps === a.steps + 1 && b.chapter === 'chapter-04', { a, b });
    }

    // reload ---------------------------------------------------------------------------------------------
    await load(page, 'ch3-paper_problem_end'); await settle(page);
    const r0 = await st(page);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
    const tPrint = Date.now();
    await page.waitForTimeout(2500);
    await imagesIdle(page);
    // The reload must interrupt a printer still playing: open, not yet complete.
    const atReload = await page.evaluate(() => ({ open: !!document.getElementById('printTransition') && !!window.CYOA_GAME.chapterTransition.current(), printer: document.body.dataset.printer || null }));
    atReload.secondsIn = (Date.now() - tPrint) / 1000;
    await page.reload();
    await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    const sawPrinter = await page.evaluate(() => !!document.getElementById('printTransition'));
    await settle(page);
    const r1 = await st(page);
    check(B, 'reload', 'a reload mid-printer lands in Chapter 4 with its text: no replay, no second step', atReload.open && atReload.printer === 'playing' && atReload.secondsIn < 9.68
      && !sawPrinter && r1.count === 0 && r1.chapter === 'chapter-04' && r1.steps === r0.steps + 1, { atReload, r0, r1, sawPrinter });

    // newgame --------------------------------------------------------------------------------------------
    await load(page, null, '?new');
    await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
    const np = await page.evaluate(() => window.CYOA_GAME.chapterTransition.current());
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, B + '-newgame.png') });
    await page.keyboard.press('Enter');
    await settle(page);
    const n1 = await st(page);
    check(B, 'newgame', 'a new game prints only the Prologue, on the menu painting, without cross-out or advance (shorter); Enter skips; no step', np.scenario === 0 && np.rows.length === 1
      && np.rows[0].title === 'THE LAST GOOD DAY' && Math.abs(np.total - (9.68 - 0.6 - 0.75 - 1.2)) < 0.001 && n1.steps === 1 && n1.count === 1 && n1.chapter === 'prologue-00', { np, n1 });

    // inspect --------------------------------------------------------------------------------------------
    await load(page, 'ch4-bridal-door'); await settle(page);
    await take(page, START['ch4-bridal-door'].next); await settle(page);
    const before = await page.evaluate((k) => ({ s: JSON.stringify(window.CYOA_GAME.state), save: localStorage.getItem(k), cards: window.CYOA_GAME.ui.cards.map((c) => c.id).join(), util: window.CYOA_GAME.utilityActions()[0].action }), KEY);
    for (const close of ['Escape', 'x']) {
      await page.click('#util-0');
      await page.waitForTimeout(300);
      const open = await page.evaluate(() => ({ kind: document.getElementById('inspectArt').dataset.kind, w: document.getElementById('inspectImage').naturalWidth, h: document.getElementById('inspectImage').naturalHeight, cards: window.CYOA_GAME.ui.cards.length }));
      if (close === 'Escape') { await page.screenshot({ path: path.join(OUT, B + '-inspect.png') }); await page.keyboard.press('Escape'); } else await page.click('#inspectClose');
      await page.waitForTimeout(400);
      const after = await page.evaluate((k) => ({ s: JSON.stringify(window.CYOA_GAME.state), save: localStorage.getItem(k), cards: window.CYOA_GAME.ui.cards.map((c) => c.id).join(), open: !!window.CYOA_GAME.ui.inspector, node: document.body.dataset.node }), KEY);
      check(B, 'inspect', 'INSPECT opens the approved 565x451 square image; ' + close + ' returns to the same Focus A node, cards, state and save', before.util === 'inspect-view' && open.kind === 'inspect-view'
        && open.w === 565 && open.h === 451 && after.s === before.s && after.save === before.save && after.cards === before.cards && !after.open && after.node === 'chapter-04:hotel_bridal_door_focus', { open, same: after.s === before.s, save: after.save === before.save });
    }

    // beats ----------------------------------------------------------------------------------------------
    for (const [id, surface, want, beat] of [['ch4-lot61', 'scene', 'lot61_open', 'Two porters'], ['ch4-bixby', 'region', 'water', 'Water creeps'], ['ch4-restroom-burst', 'scene', 'restroom_redesign_active_jet', 'A violent jet']]) {
      await load(page, id); await settle(page);
      await take(page, START[id].next);
      const samples = [];
      for (let i = 0; i < 600; i++) {
        const v = await page.evaluate((sf) => {
          const G = window.CYOA_GAME;
          const art = sf === 'region' ? Array.from(document.querySelectorAll('#portrait [data-region]')).map((n) => n.dataset.art).join() : document.getElementById('scene').dataset.art;
          return { art, typed: G.surfaces.mode() ? G.surfaces.revealedNew() : G.speechRevealedNew(), phase: document.body.dataset.phase };
        }, surface);
        samples.push(v);
        if (v.phase === 'choosing') break;
        await page.waitForTimeout(50);
      }
      const shownAt = samples.findIndex((x) => x.art.indexOf(want) !== -1), beatAt = samples.findIndex((x) => x.typed.replace(/\s+/g, '').indexOf(beat.replace(/\s+/g, '')) !== -1);
      check(B, 'beats', id + ': ' + want + ' appears as "' + beat + '" is typed, never before', shownAt !== -1 && beatAt !== -1 && shownAt >= beatAt && shownAt <= beatAt + 2, { shownAt, beatAt, n: samples.length });
    }

    // fatal + checkpoint ---------------------------------------------------------------------------------
    for (const id of ['ch4-fatal-stall', 'ch4-fatal-boiler', 'ch4-fatal-lot61', 'ch4-fatal-gown']) {
      await load(page, id); await settle(page);
      await take(page, START[id].next);
      for (let i = 0; i < 60 && !(await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(250); }
      const pop = await page.evaluate(() => ({ open: window.CYOA_GAME.endPresentation.isOpen(), node: window.CYOA_GAME.state.chapter + ':' + window.CYOA_GAME.state.node, retry: window.CYOA_GAME.flow.restoreAvailable('retry'), checkpoint: window.CYOA_GAME.flow.restoreAvailable('checkpoint') }));
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
      check(B, 'fatal', id + ': its popup opens over the death with RETRY and CHECKPOINT available', pop.open && /^chapter-04:fatal_/.test(pop.node) && pop.retry && pop.checkpoint, pop);
      if (id === 'ch4-fatal-lot61') {
        const c0 = await st(page);
        await page.evaluate(() => window.CYOA_GAME.flow.restore('checkpoint'));
        await settle(page);
        const c1 = await st(page);
        check(B, 'checkpoint', 'CHECKPOINT restores the Chapter 4 entry without the printer', c1.chapter === 'chapter-04' && c1.node === 'hotel_entry_dispatch' && c1.count === c0.count && !(await page.evaluate(() => !!document.getElementById('printTransition'))), { c0, c1 });
      }
    }
    await ctx.close();

    // redesign (game issue #32, docs/108) -----------------------------------------------------------------
    ({ ctx, page } = await page0({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }));
    const F = (s) => Layout.now('art/scenes/grand_bellevue/states/' + s + '.png');
    // [start, pre-steps (CONTINUE from a Chapter 3 ending, then hotel_entry_dispatch), target node, settled, pre-beat, beat]
    const REDESIGN = [
      ['ch3-locomotion_fail', 2, 'entry_locomotion_fail', F('loading_lane_redesign_20261201_crew')],
      ['ch3-presenter_help_end-pass', 2, 'entry_presenter_help_end', F('service_alley_redesign_20261201_sofa')],
      ['ch3-attendant_honest_end', 2, 'entry_attendant_honest_end', F('service_alley_redesign_20261201_delivery')],
      ['ch3-backstage_exit-pass', 2, 'entry_backstage_exit', F('lobby_redesign_20261201_base')],
      ['ch4-loading-dock', 0, 'hotel_service_arrival', F('loading_dock_redesign_20261201_cake')],
      ['ch4-ballroom', 0, 'hotel_wedding_arrival', F('ballroom_redesign_20261201_organizer_florist')],
      ['ch4-upper-salvage', 0, 'hotel_upper_salvage_arrival', F('upper_salvage_redesign_20261201_clerk')],
      ['ch4-porter-chair', 0, 'hotel_collection_stairs', F('service_passage_redesign_20261201_porter_chair')],
      ['ch4-corridor-walk', 0, 'hotel_stall_public_corridor_walk', F('public_corridor_redesign_20261201_base')],
      ['ch4-valve-flood', 0, 'hotel_valve_flood', F('restroom_redesign_20261201_flooded_eddie')],
      ['ch4-restroom-burst', 0, 'hotel_restroom_plumber', F('restroom_redesign_20261201_active_jet'), F('restroom_redesign_20261201_contained'), 'A violent jet of water erupts'],
      ['ch4-stall-crane', 0, 'hotel_stall_lot_claimed', F('restroom_redesign_20261201_crane'), F('restroom_redesign_20261201_contained'), 'Something shifts overhead.'],
      ['ch4-wheel-return', 0, 'hotel_wheel_return', F('restroom_redesign_20261201_contained'), F('restroom_redesign_20261201_active_jet'), 'One turn. A second.'],
      ['ch4-key-cabinet', 0, 'hotel_key_master_cabinet', F('restroom_redesign_20261201_contained'), F('restroom_redesign_20261201_active_jet'), 'Inside is a single large red lever.'],
      ['ch4-staff-boxes', 0, 'hotel_staff_lavatory_move_boxes', F('staff_lavatory_redesign_20261201_sold'), F('staff_lavatory_redesign_20261201_base'), 'She begins removing boxes.'],
      ['ch4-staff-permit', 0, 'hotel_staff_lavatory_temporary_use_permit', F('staff_lavatory_redesign_20261201_permit'), F('staff_lavatory_redesign_20261201_sold'), 'She places her clipboard on the toilet seat.'],
      // The game-owned lobby / Lot 61 / boiler states at their unchanged beats, now on the approved continuity frames
      // (owner approval 2026-12-02, docs/108 section 12), and the four quiet aliases at their nodes.
      ['ch4-auctioneer-arrival', 0, 'hotel_auctioneer_arrival', F('continuity_20261202_lobby_doors_removed'), F('lobby_redesign_20261201_base'), 'A workman carries away the first restroom door.'],
      ['ch4-lot61', 0, 'hotel_lot61_pod_auction', F('continuity_20261202_lot61_open'), F('lobby_redesign_20261201_base'), 'Two porters wheel out a gleaming metal booth.'],
      ['ch4-lot61-escaped', 0, 'hotel_lot61_pod_escaped', F('continuity_20261202_lot61_packed'), F('continuity_20261202_lot61_open'), 'Behind you, the booth folds inward'],
      ['ch4-boiler-relieved', 0, 'hotel_boiler_pressure_relieved', F('continuity_20261202_boiler_relieved'), F('boiler_room_redesign_20261201_base'), 'He unlocks the passage.'],
      ['ch4-boiler-hold', 0, 'hotel_boiler_dispute_hold', F('continuity_20261202_boiler_inspection_hold'), F('boiler_room_redesign_20261201_base'), 'He hangs a DO NOT OPERATE tag'],
      ['ch4-boiler-access', 0, 'hotel_boiler_staff_access', F('continuity_20261202_boiler_staff_access'), F('boiler_room_redesign_20261201_base'), 'He opens the maintenance gate.'],
      ['ch4-bixby', 0, 'hotel_commodore_bixby', F('refreshment_table_continuity_20261202_quiet')],
      ['ch3-door_reverse_end', 2, 'entry_door_reverse_end', F('wedding_entry_continuity_20261202_quiet')],
      ['ch4-bridal-corridor', 0, 'hotel_bridal_corridor_exit', F('bridal_corridor_continuity_20261202_quiet')],
      ['ch4-freight-lift', 0, 'hotel_freight_wc_misunderstanding', F('freight_lift_continuity_20261202_quiet')]
    ];
    const scenePath = (page) => page.evaluate(() => { const G = window.CYOA_GAME, k = document.getElementById('scene').dataset.art; return { key: k, path: G.ART[k] ? G.ART[k].path : null, node: G.state.chapter + ':' + G.state.node }; });
    for (const [id, pre, node, settled, before, beat] of REDESIGN) {
      await load(page, id); await settle(page);
      // A Chapter 3 ending: CONTINUE until the step stands on hotel_entry_dispatch (the printer between may take its own
      // presentation steps; a fixed count overshot entry_door_reverse_end), then its one card below enters the route.
      for (let i = 0; pre && i < pre + 2 && (await page.evaluate(() => window.CYOA_GAME.state.node)) !== 'hotel_entry_dispatch'; i++) { await take(page, { choice: await page.evaluate(() => window.CYOA_GAME.ui.cards[0].id) }); await settle(page); }
      await take(page, START[id].next || { choice: await page.evaluate(() => window.CYOA_GAME.ui.cards[0].id) });
      const samples = [];
      for (let i = 0; i < 900; i++) {
        const v = await page.evaluate(() => {
          const G = window.CYOA_GAME, k = document.getElementById('scene').dataset.art;
          return { node: G.state.chapter + ':' + G.state.node, path: G.ART[k] ? G.ART[k].path : null, typed: G.surfaces.mode() ? G.surfaces.revealedNew() : G.speechRevealedNew(), phase: document.body.dataset.phase };
        });
        samples.push(v);
        if (v.phase === 'choosing' && v.node === 'chapter-04:' + node) {
          // A passage longer than its panel pauses on a presentation-only CONTINUE (where depends on the browser's
          // text metrics): take it and keep sampling until the node's own choices.
          if (!(await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'))) break;
          await take(page, { choice: '__continue' });
        }
        await page.waitForTimeout(40);
      }
      // Judged from the node's own first typed letter. The step first echoes the chosen card on the previous scene (typing),
      // then cross-fades (transition) when the scene changes; only after that does the node's text start.
      const atNode = (x) => x.node === 'chapter-04:' + node;
      const fade = samples.findIndex((x) => atNode(x) && x.phase === 'transition');
      const startAt = samples.findIndex((x, i) => atNode(x) && x.phase === 'typing' && i > fade);
      const here = startAt === -1 ? [] : samples.slice(startAt).filter((x) => x.node === 'chapter-04:' + node);
      const seenPaths = [...new Set(here.map((x) => x.path))];
      check(B, 'redesign', id + ': arrives at ' + node + ' on a real playthrough', here.length > 0, samples.slice(-1));
      if (!here.length) continue;
      check(B, 'redesign', node + ': only ' + [before, settled].filter(Boolean).map((p) => path.basename(p)).join(' then ') + ' while it is presented (no other art, no actor leak)',
        seenPaths.every((p) => p === settled || p === before) && here[here.length - 1].path === settled, seenPaths);
      if (before) {
        const shownAt = here.findIndex((x) => x.path === settled), beatAt = here.findIndex((x) => x.typed.replace(/\s+/g, '').indexOf(beat.replace(/\s+/g, '').slice(0, 12)) !== -1);
        check(B, 'redesign', node + ': ' + path.basename(before) + ' until "' + beat + '" is typed, then ' + path.basename(settled),
          here[0].path === before && shownAt !== -1 && beatAt !== -1 && shownAt >= beatAt && shownAt <= beatAt + 2, { first: here[0].path, shownAt, beatAt, n: here.length });
      }
      await settle(page);
      const s1 = await scenePath(page);
      const px = await pixels(page, 'scene', [{ url: '/' + settled, scale: 4, x: 0, y: 0 }]);
      check(B, 'redesign', node + ': settled ' + path.basename(settled) + ' on screen = the native PNG at exact 4x NEAREST (' + px.n + ' px)', s1.path === settled && px.n > 900000 && px.bad === 0 && px.W >= 1255 && px.H >= 822, { s1, px });
      await page.screenshot({ path: path.join(OUT, B + '-redesign-' + id + '.png') });
    }
    // Save / reload: a settled redesigned moment comes back with the same frame and no extra step.
    {
      await load(page, 'ch4-stall-crane'); await settle(page);
      await take(page, START['ch4-stall-crane'].next); await settle(page);
      while (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) { await take(page, { choice: '__continue' }); await settle(page); }
      const a = await scenePath(page), sa = await st(page);
      await imagesIdle(page);
      await page.reload();
      await page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
      await settle(page);
      // A reload replays the node's passage from the save cursor (the step), so the art is timed again: before the beat it
      // is the contained frame, and a passage paged by a presentation-only CONTINUE must be read on to reach the beat.
      const b0 = await scenePath(page), cards0 = await page.evaluate(() => window.CYOA_GAME.ui.cards.map((c) => c.id));
      while (await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue')) { await take(page, { choice: '__continue' }); await settle(page); }
      const b = await scenePath(page), sb = await st(page);
      const paged = cards0.length === 1 && cards0[0] === '__continue';
      check(B, 'redesign', 'reload on hotel_stall_lot_claimed replays the passage at the same step and ends on the crane frame (contained before the beat if paged)', a.path === F('restroom_redesign_20261201_crane') && b.path === a.path && sb.steps === sa.steps && sb.node === sa.node
        && (paged ? b0.path === F('restroom_redesign_20261201_contained') : b0.path === a.path), { a, b0, cards0, b, sa, sb });
    }
    await ctx.close();

    // reduced + scale ------------------------------------------------------------------------------------
    for (const [label, opts] of [['reduced motion', { reducedMotion: 'reduce' }], ['1920x1080', { viewport: { width: 1920, height: 1080 } }]]) {
      ({ ctx, page } = await page0(opts));
      await load(page, 'chapter-02-end'); await settle(page);
      const a = await st(page);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: 15000 });
      const geo = await page.evaluate(() => { const o = document.getElementById('printTransition').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return [o.left - s.left, o.top - s.top, o.width - s.width, o.height - s.height]; });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: path.join(OUT, B + '-' + label.replace(/\W+/g, '-') + '.png') });
      await page.waitForFunction(() => !document.getElementById('printTransition'), null, { timeout: 20000 });
      await settle(page);
      const b = await st(page);
      check(B, label === '1920x1080' ? 'scale' : 'reduced', label + ': the Chapter 2 -> 3 printer covers exactly the stage and completes with one step', geo.every((d) => Math.abs(d) <= 1) && b.steps === a.steps + 1 && b.chapter === 'chapter-03' && b.printer === 'done', { geo, a, b });
      await ctx.close();
    }
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch04_qa_results.json'), JSON.stringify({ suite: 'ch04-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 4 + Form 27B-6 browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
