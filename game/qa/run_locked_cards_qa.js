#!/usr/bin/env node
// Locked cards in the game (game issue #29), Chromium and Firefox. The states are real: each is reached from a real
// review-start save (tools/review/build-review-starts.js) by real Rules.step calls with real dice, then loaded as a save.
//
//   shown        each sample's locked cards are on the stage exactly as Rules.view lists them (ids, reasons), after
//                every open card; the open cards (G.ui.cards) are exactly view().cards, in order
//   look         the approved card sprite (choice_<n>line_<abc>), the words, the reason line; dimmed (.locked)
//   disabled     each is a button with aria-disabled, tabindex -1 and a label of its words and reason
//   inert        clicking every locked card, and Enter / Space on it, changes nothing: node, steps, save, phase
//   keyboard     arrows and Tab move through the open cards only; the first open card still takes Enter
//   scroll       the choice list scrolls to reveal the last locked card
//   console      no page or console errors
//   NODE_PATH=<playwright install> node game/qa/run_locked_cards_qa.js
// Writes game/qa/locked_cards_qa_results.json and game/qa/locked_cards_screenshots/ (not committed).
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const Rules = require('../js/rules.js');
const { story } = require('../content/story.generated.js');
const OUT = path.join(__dirname, 'locked_cards_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const box = {};
box.REVIEW_STARTS = require(path.join(ROOT, 'tools/review/review-starts.js')).load(); // the file and its parts
const results = [];
function check(browser, scenario, name, ok, detail) {
  results.push({ browser, scenario, name, ok: !!ok });
  if (!ok) console.error('FAIL [' + browser + ' / ' + scenario + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 800)));
}

// Real states with locked cards: the first found at each wanted node (both reasons, Chapters 2, 4 and 5).
const WANT = ['chapter-04:hotel_auction_chair_lot31', 'chapter-04:hotel_boiler_groom_encounter', 'chapter-04:hotel_boiler_pressure_intro', 'chapter-04:hotel_stall_lot_claimed',
  'chapter-05:ch5_rest_lens', 'chapter-05:control_hut', 'chapter-02:gardener_choices', 'chapter-05:ch5_bin_inspect'];
const samples = new Map();
{
  const seen = new Set();
  const visit = (state, d) => {
    const key = state.chapter + ':' + state.node + '|' + state.inventory.join() + '|' + Object.keys(state.checks).length;
    if (seen.has(key)) return; seen.add(key);
    const v = Rules.view(story, state);
    const at = state.chapter + ':' + state.node;
    if (v.locked.length && WANT.includes(at) && !samples.has(at)) samples.set(at, Rules.serialize(story, state, { presented: state.transcript.length }));
    if (d >= 5 || v.end) return;
    for (const c of v.cards) { try { visit(Rules.step(story, state, { choice: c.id }).state, d + 1); } catch (e) { /* skip */ } }
  };
  for (const s of box.REVIEW_STARTS.starts) { const r = Rules.restore(story, JSON.parse(s.save)); if (r.ok) visit(r.state, 0); }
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
  const KEY = 'cyoa-save:' + story.id;
  check('node', 'samples', 'a real state with locked cards was found at each of the ' + WANT.length + ' sample nodes', samples.size === WANT.length, WANT.filter((w) => !samples.has(w)));
  for (const name of require('./qa-browsers.js')()) {
    const browser = await pw[name].launch();
    const B = name;
    const errs = [];
    for (const [at, save] of samples) {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(BASE + '/__qa_seed__');
      await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, save]);
      await page.goto(BASE + '/game/index.html?noprinter&nomenu');
      await page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 60000 });
      await page.waitForFunction(() => document.body.dataset.phase === 'choosing', null, { timeout: 60000 });
      await page.waitForTimeout(1500); // the cards have slid in
      const tag = at.replace(':', '_');
      const ui = await page.evaluate(() => {
        const G = window.CYOA_GAME, v = G.rules.view(G.story, G.state);
        const btns = Array.from(document.querySelectorAll('#choiceViewport button.choice.locked'));
        const open = Array.from(document.querySelectorAll('#choiceViewport button.choice:not(.locked)')).filter((b) => b.style.display !== 'none');
        return {
          view: { cards: v.cards.map((c) => c.id), locked: v.locked.map((l) => ({ id: l.id, why: l.why, reason: l.reason })) },
          ui: { cards: G.ui.cards.map((c) => c.id), locked: (G.ui.locked || []).map((c) => ({ id: c.id, why: c.why, y: c.y, sprite: c.sprite, fits: c.fits, reason: c.reasonLines.join(' ') })) },
          lastOpenBottom: G.ui.cards.length ? G.ui.cards[G.ui.cards.length - 1].y + G.ui.cards[G.ui.cards.length - 1].height : 0,
          dom: btns.map((b) => ({ id: b.dataset.choice, why: b.dataset.locked, dis: b.getAttribute('aria-disabled'), tab: b.tabIndex, label: b.getAttribute('aria-label'), cls: b.className, sprite: b.dataset.sprite, filter: getComputedStyle(b).filter })),
          openTabs: open.map((b) => b.tabIndex)
        };
      });
      await page.screenshot({ path: path.join(OUT, B + '-' + tag + '.png') });
      const v = ui.view, u = ui.ui;
      check(B, 'shown', at + ': the locked cards on the stage are exactly Rules.view\'s (ids, reasons, order), after every open card', JSON.stringify(u.locked.map((l) => l.id + ':' + l.why)) === JSON.stringify(v.locked.map((l) => l.id + ':' + l.why))
        && JSON.stringify(ui.dom.map((d) => d.id)) === JSON.stringify(v.locked.map((l) => l.id)) && u.locked.every((l) => l.y >= ui.lastOpenBottom), ui);
      check(B, 'shown', at + ': the open cards are exactly view().cards, in order (indices unchanged)', JSON.stringify(u.cards) === JSON.stringify(v.cards), { ui: u.cards, view: v.cards });
      check(B, 'look', at + ': approved card sprites, the full words and reason fit, dimmed', ui.dom.every((d) => /^choice_[1-4]line_[abc]$/.test(d.sprite) && /grayscale/.test(d.filter)) && u.locked.every((l) => l.fits)
        && u.locked.every((l, i) => l.reason === v.locked[i].reason.replace('—', '—') || l.reason.replace(/\s+/g, ' ') === v.locked[i].reason), ui.dom);
      check(B, 'disabled', at + ': each locked card is aria-disabled, never in the tab order, labelled with its words and reason', ui.dom.every((d, i) => d.dis === 'true' && d.tab === -1 && /[.!?…]["'”’)]* Unavailable: /.test(d.label) && !/\.\./.test(d.label) && d.label.includes(' Unavailable: ' + v.locked[i].reason.toLowerCase())), ui.dom);
      // inert
      const before = await page.evaluate((k) => ({ node: window.CYOA_GAME.state.node, steps: window.CYOA_GAME.state.steps, save: localStorage.getItem(k), phase: document.body.dataset.phase }), KEY);
      const n = ui.dom.length;
      const focused = [];
      for (let j = 0; j < n; j++) {
        // Scroll the card into view first: an off-screen card is not displayed, and focus would stay on an open card.
        focused.push(await page.evaluate((j) => { const G = window.CYOA_GAME; G.setChoiceScroll(G.ui.locked[j].y); const b = document.querySelectorAll('#choiceViewport button.choice.locked')[j]; b.click(); b.focus(); return document.activeElement === b; }, j));
        if (focused[j]) { await page.keyboard.press('Enter'); await page.keyboard.press('Space'); }
      }
      check(B, 'inert', at + ': each locked card, scrolled into view, can hold focus for the test (so Enter / Space reach it)', focused.every(Boolean), focused);
      await page.waitForTimeout(500);
      const after = await page.evaluate((k) => ({ node: window.CYOA_GAME.state.node, steps: window.CYOA_GAME.state.steps, save: localStorage.getItem(k), phase: document.body.dataset.phase }), KEY);
      check(B, 'inert', at + ': clicking, Enter and Space on every locked card change nothing (node, steps, save, phase)', JSON.stringify(before) === JSON.stringify(after), { before: { node: before.node, steps: before.steps }, after: { node: after.node, steps: after.steps, phase: after.phase } });
      // keyboard: arrows and Tab never land on a locked card
      await page.evaluate(() => window.CYOA_GAME.focusCard(0));
      const visits = [];
      for (let k = 0; k < u.cards.length + u.locked.length + 2; k++) { await page.keyboard.press('ArrowDown'); visits.push(await page.evaluate(() => document.activeElement && document.activeElement.className)); }
      await page.evaluate(() => window.CYOA_GAME.focusCard(0));
      for (let k = 0; k < 4; k++) { await page.keyboard.press('Tab'); visits.push(await page.evaluate(() => document.activeElement && document.activeElement.className)); }
      check(B, 'keyboard', at + ': arrows and Tab never focus a locked card', visits.every((c) => !/locked/.test(c || '')), visits);
      // scroll reveals the last locked card
      const sc = await page.evaluate(() => { const G = window.CYOA_GAME; G.setChoiceScroll(G.choiceMaxScroll()); const bs = document.querySelectorAll('#choiceViewport button.choice.locked'); const b = bs[bs.length - 1]; const vp = document.getElementById('choiceViewport').getBoundingClientRect(); const r = b.getBoundingClientRect(); return { shown: b.style.display !== 'none', inside: r.top >= vp.top - 1 && r.bottom <= vp.bottom + 1 }; });
      await page.screenshot({ path: path.join(OUT, B + '-' + tag + '-scrolled.png') });
      check(B, 'scroll', at + ': the choice list scrolls to reveal the last locked card whole', sc.shown && sc.inside, sc);
      // the first open card still takes Enter
      await page.evaluate(() => { const G = window.CYOA_GAME; G.setChoiceScroll(0); G.focusCard(0); });
      const s0 = await page.evaluate(() => window.CYOA_GAME.state.steps);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(800);
      const s1 = await page.evaluate(() => window.CYOA_GAME.state.steps);
      check(B, 'keyboard', at + ': the first open card still takes Enter (one step)', s1 === s0 + 1, { s0, s1 });
      await ctx.close();
    }
    check(B, 'console', 'no page or console errors', errs.length === 0, errs.slice(0, 5));
    await browser.close();
  }
  server.close();
  fs.writeFileSync(path.join(__dirname, 'locked_cards_qa_results.json'), JSON.stringify({ results }, null, 2) + '\n');
  const failed = results.filter((r) => !r.ok);
  console.log('locked cards QA ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed') + ' (screenshots: ' + OUT + ')');
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
