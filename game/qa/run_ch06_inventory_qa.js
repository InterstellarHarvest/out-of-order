#!/usr/bin/env node
// Browser acceptance of the Chapter 6 inventory continuity enhancement (docs/115), in the real game, Chromium and Firefox.
// Every save is a real playthrough (tools/review/build-review-starts-ch06.js, group "Chapter 6 inventory enhancement").
//
//   pickup      each pickup card where it is offered: taking it adds the item once (ITEM RECEIVED notice), the strip
//               shows its owner-approved 96x96 slot art, and a reload resumes holding it
//   strip       at each surviving departure, holding all four: never more than six visible slots; the arrows scroll the
//               strip to every held item; each of the four shows its approved slot art (no runtime stand)
//   inspect     each of the four opens in the inspector with its name, description and approved 565x451 inspect art
//               (no DEV PLACEHOLDER); READ marks the two printed items; the two plain objects offer no READ
//   departures  the departure offers one CONTINUE into Chapter 7 (docs/116), with the four still held
//   console     no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_ch06_inventory_qa.js
// Writes game/qa/ch06_inventory_qa_results.json and game/qa/ch06_inventory_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = path.join(__dirname, 'ch06_inventory_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const START = Object.fromEntries(box.REVIEW_STARTS.starts.map((s) => [s.id, s]));
const { story } = require('../content/story.generated.js');
const Strip = require('./inventory_strip.js'); // docs/138: working arrows are clicked, an arrow at its end is pressed
const N = story.chapters['chapter-06'].nodes;
const ITEMS = { ch6_educational_wooden_ball: 'ch6_digestive_ball', ch6_concentrated_emergency_dinner: 'ch6_food_emergency_dinner', ch6_detachable_selector_handle: 'ch6_pressure_handle_keep', ch6_complimentary_dinner_voucher: 'ch6_banquet_voucher' };
const itemOf = (pickNode) => Object.keys(ITEMS).find((i) => ITEMS[i] === pickNode);
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)));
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
  const pickups = Object.keys(START).filter((k) => /^ch6-inv-/.test(k) && !/^ch6-inv-(all-four|cabinet)/.test(k));
  const allFour = Object.keys(START).filter((k) => /^ch6-inv-all-four-/.test(k));
  if (pickups.length !== 11 || allFour.length !== 4) throw new Error('review starts: expected 11 pickup and 4 all-four starts, got ' + pickups.length + ' / ' + allFour.length);
  for (const B of require('./qa-browsers.js')()) {
    const browser = await pw[B].launch();
    const errs = [];
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.route(BASE + SEED, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><title>seed</title>' }));
    const ready = () => page.waitForFunction(() => ['true', 'error'].includes(document.body.dataset.ready), null, { timeout: 60000 });
    const load = async (id) => {
      await page.goto(BASE + SEED);
      await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, v); }, [KEY, START[id].save]);
      await page.goto(BASE + '/game/index.html?nomenu');
      await ready();
    };
    const settle = () => page.waitForFunction(() => document.body.dataset.phase === 'choosing' && !document.getElementById('printTransition'), null, { timeout: 120000 });
    const take = (inp) => page.evaluate((n) => { const G = window.CYOA_GAME; if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, inp);
    const pageOn = async () => { for (let i = 0; i < 40 && await page.evaluate(() => window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue'); i++) { await take({ choice: '__continue' }); await settle(); } };
    const strip = () => page.evaluate(() => {
      const G = window.CYOA_GAME;
      // Visible = displayed and inside the strip window's clip (the spare slots that carry the slide sit outside it).
      const W = document.getElementById('invWindow').getBoundingClientRect();
      const shown = Array.from(document.querySelectorAll('#invWindow .slot[data-item]')).filter((n) => { if (!n.dataset.item || getComputedStyle(n).display === 'none' || !n.getClientRects().length) return false;
        const r = n.getBoundingClientRect(); return r.left >= W.left - 1 && r.right <= W.right + 1; })
        .map((n) => { const stand = n.querySelector('canvas.item-art'), img = n.querySelector('img.item-art');
          return { index: Number(n.dataset.index), item: n.dataset.item, stand: !!stand && getComputedStyle(stand).display !== 'none' && stand.dataset.item === n.dataset.item,
            img: !!img && getComputedStyle(img).display !== 'none', src: img ? img.getAttribute('src') : null, nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0, complete: !!img && img.complete }; })
        .sort((a, b) => a.index - b.index);
      return { start: G.ui.inv.start, inv: G.state.inventory.slice(), shown };
    });
    // The approved slot art in a visible strip slot: the item's own 96x96 PNG, decoded, and no runtime stand drawn.
    const slotArt = (slot, item) => !!slot && slot.img && !slot.stand && (slot.src || '').endsWith(story.items[item].slotArt) && slot.complete && slot.nw === 96 && slot.nh === 96;
    const settleStrip = () => page.waitForFunction(() => !window.CYOA_GAME.inventoryBusy(performance.now()), null, { timeout: 10000 });
    // Scroll until `id` is visible (right first, then left); returns the strip.
    const reveal = async (id) => {
      for (const dir of ['#inv-right', '#inv-left']) for (let k = 0; k < 24; k++) {
        const s = await strip(); if (s.shown.some((x) => x.item === id)) return s;
        if (await Strip.ended(page, dir)) break;
        await page.click(dir); await settleStrip();
      }
      return strip();
    };

    // pickup -------------------------------------------------------------------------------------------------------
    for (const id of pickups) {
      const s = START[id], item = itemOf(id.replace(/^ch6-inv-(.+)-at-.+$/, 'ch6_$1').replace(/-/g, '_'));
      await load(id); await settle();
      const before = await page.evaluate(() => window.CYOA_GAME.state.inventory.slice());
      await take(s.next); await settle();
      const after = await page.evaluate(() => ({ node: window.CYOA_GAME.state.node, inv: window.CYOA_GAME.state.inventory.slice(),
        notice: (document.getElementById('itemNotice') || {}).dataset || {} }));
      check(B, 'pickup', id + ': taking it adds ' + item + ' once (it was not held)', item && !before.includes(item) && after.inv.filter((x) => x === item).length === 1 && after.node === ITEMS[item], { item, before, after: after.inv, node: after.node });
      check(B, 'pickup', id + ': the ITEM RECEIVED notice names it', after.notice.item === item && after.notice.text === 'ITEM RECEIVED: ' + story.items[item].name, after.notice);
      const st = await reveal(item), slot = st.shown.find((x) => x.item === item);
      check(B, 'pickup', id + ': the strip shows its approved slot art ' + story.items[item].slotArt + ' (96x96, decoded, no runtime stand), within six visible slots', slotArt(slot, item) && st.shown.length <= 6, st);
      await pageOn();
      await page.reload(); await ready(); await settle();
      const re = await page.evaluate(() => window.CYOA_GAME.state.inventory.slice());
      check(B, 'pickup', id + ': a reload resumes holding it', re.filter((x) => x === item).length === 1, re);
      if (id === pickups[0]) await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    // strip + inspect + departures ----------------------------------------------------------------------------------
    for (const id of allFour) {
      await load(id); await settle();
      await take(START[id].next); await settle(); await pageOn();
      const node = await page.evaluate(() => window.CYOA_GAME.state.node);
      const cards = await page.evaluate(() => window.CYOA_GAME.ui.cards.map((c) => ({ kind: c.kind, text: c.text })));
      let st = await strip();
      check(B, 'departures', id + ': ' + node + ' is a surviving departure offering one CONTINUE into Chapter 7 (docs/116), holding all four', /^ch6_exit_/.test(node) && N[node].end && cards.length === 1 && cards[0].kind === 'continue' && /CONTINUE/.test(cards[0].text)
        && Object.keys(ITEMS).every((i) => st.inv.includes(i)), { node, cards, inv: st.inv });
      check(B, 'strip', id + ': at most six slots visible, six when six or more are held (' + st.inv.length + ' held)', st.shown.length === Math.min(6, st.inv.length), st.shown.length);
      const right = await Strip.walk(page, 'right'), pastEnd = await Strip.pressAtEnd(page, 'right');
      st = await strip();
      check(B, 'strip', id + ': the arrows scroll the strip to every held item; the end still shows six (or all)', st.inv.every((i) => right.seen.includes(i)) && st.shown.length === Math.min(6, st.inv.length), { inv: st.inv, seen: right.seen });
      const left = await Strip.walk(page, 'left'), pastStart = await Strip.pressAtEnd(page, 'left');
      check(B, 'strip', id + ': each press moves one item both ways, an arrow is unavailable only at its end, and a press there moves nothing', right.wrong.length + left.wrong.length === 0
        && right.steps === Math.max(0, st.inv.length - 6) && left.steps === right.steps && pastEnd.ok && pastStart.ok, { right, left, pastEnd, pastStart });
      for (const item of Object.keys(ITEMS)) {
        st = await reveal(item);
        const slot = st.shown.find((x) => x.item === item);
        check(B, 'strip', id + ': ' + item + ' shows its approved slot art (96x96, decoded, no runtime stand)', slotArt(slot, item), slot);
        if (id !== allFour[0]) continue;
        await page.click('#invWindow [data-item="' + item + '"]');
        await page.waitForFunction((i) => { const G = window.CYOA_GAME; return G.ui.inspector && G.ui.inspector.id === i; }, item, { timeout: 10000 });
        await page.waitForFunction(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'); return a && a.dataset.kind && (!i || (i.complete && i.naturalWidth)); }, null, { timeout: 10000 });
        const ins = await page.evaluate(() => { const a = document.getElementById('inspectArt'), i = a && a.querySelector('img'), c = a && a.querySelector('canvas');
          return { kind: a && a.dataset.kind, src: i && i.getAttribute('src'), nw: i && i.naturalWidth, nh: i && i.naturalHeight, complete: !!i && i.complete, placeholder: !!(c && c.dataset.placeholder) }; });
        check(B, 'inspect', item + ': the inspector shows its approved inspect art ' + story.items[item].inspectArt + ' (565x451, decoded, not a placeholder)', ins.kind === 'art' && (ins.src || '').endsWith(story.items[item].inspectArt)
          && ins.complete && ins.nw === 565 && ins.nh === 451 && !ins.placeholder, ins);
        await page.screenshot({ path: path.join(OUT, B + '-inspect-' + item + '.png') });
        const readable = !!story.items[item].read;
        const can = await page.evaluate((i) => { const v = window.CYOA_GAME.rules.view(window.CYOA_GAME.story, window.CYOA_GAME.state); return (v.items.find((x) => x.id === i) || {}).read; }, item);
        check(B, 'inspect', item + ': READ ' + (readable ? 'offered (printed item)' : 'not offered (plain object)'), can === readable, can);
        if (readable) {
          await page.evaluate(() => window.CYOA_GAME.flow.utility('read'));
          const marks = await page.evaluate((i) => (window.CYOA_GAME.state.items[i] || {}), item);
          check(B, 'inspect', item + ': READ marks it read', marks && (marks.read === true || (Array.isArray(marks) && marks.includes('read'))), marks);
        }
        await page.evaluate((i) => window.CYOA_GAME.ui.inspector && window.CYOA_GAME.flow.toggleInspect(i), item);
      }
      await page.screenshot({ path: path.join(OUT, B + '-' + id + '.png') });
    }

    await ctx.close();
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  const failed = results.filter((r) => !r.ok), by = {};
  results.forEach((r) => { by[r.scenario] = by[r.scenario] || { total: 0, passed: 0 }; by[r.scenario].total++; if (r.ok) by[r.scenario].passed++; });
  fs.writeFileSync(path.join(__dirname, 'ch06_inventory_qa_results.json'), JSON.stringify({ suite: 'ch06-inventory-browser', passed: results.length - failed.length, total: results.length, groups: by, results }, null, 1) + '\n');
  console.log('Chapter 6 inventory browser QA: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED ' : ' passed ') + JSON.stringify(by));
  process.exitCode = failed.length ? 1 : 0;
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
