#!/usr/bin/env node
// Repeats only the three timing-sensitive moments of the browser suites (docs/125). NOT a gate and not part of CI: the
// suites themselves (run_qa.js, run_main_menu_qa.js) have no selector and always run whole; this file writes no result
// file and no screenshot, and says so at the end.
//   NODE_PATH="$(npm root -g)" node game/qa/run_timing_qa.js [arrival|notice|menu ...]
//   QA_BROWSERS=firefox   one browser (default: both, one after the other)
//   REPEAT=5              runs per moment: odd runs as they come, even runs with the delay that used to break the test
//   CONTROLS=0            leave out the negative controls
'use strict';
const path = require('path');
const pw = require('playwright');
const M = require('./timing_moments.js');
const R = require('./run_qa.js');
const Menu = require('./run_main_menu_qa.js');
const ROOT = path.resolve(__dirname, '../..');
const REPEAT = Number(process.env.REPEAT || 5);
if (!Number.isInteger(REPEAT) || REPEAT < 1) { console.error('REPEAT must be a whole number, 1 or more'); process.exit(2); }

const moments = {
  arrival: { delay: 200, run: async (browser, base, c, o) => {
    const { page, context, errors } = await R.openGame(browser, base, { mutate: o.mutate });
    try {
      page.setDefaultTimeout(8000);
      await R.skipToChoices(page);
      await page.click('#choiceViewport button[data-index="0"]');
      await R.waitPhase(page, 'typing');
      const before = await page.evaluate(() => window.CYOA_GAME.state.transcript.length) - 1; // the reply is in already
      await R.arrivalChecks(page, c, before, { noShots: true, delay: o.delay });
      await R.genuineClickChecks(page, c);
      c('no console errors', errors.length === 0, errors);
    } finally { await context.close(); }
  } },
  notice: { delay: 700, run: async (browser, base, c, o) => {
    const { page, context, errors } = await R.openGame(browser, base, { mutate: o.mutate });
    try {
      await R.skipToChoices(page);
      await R.noticeDismissChecks(page, c, { delay: o.delay });
      c('no console errors', errors.length === 0, errors);
    } finally { await context.close(); }
  } },
  menu: { delay: 1200, run: async (browser, base, c, o) => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      if (o.mutate) await M.mutate(page, ROOT, o.mutate);
      await M.recordLower(page);
      await page.goto(base + '/game/index.html');
      await page.waitForFunction(() => { const s = document.querySelector('#mainMenu .menu-readout'); return s && s.dataset.typing === 'done'; }, null, { timeout: 30000 });
      if (o.delay) await page.waitForTimeout(o.delay);
      o.note('the old late look would have read "' + await page.evaluate(() => document.getElementById('mainMenu').dataset.lower) + '"');
      await Menu.lowerReady(page);
      Menu.lowerChecks(c, await M.lowerSequence(page), await Menu.readLower(page));
      c('no page errors', errors.length === 0, errors);
    } finally { await context.close(); }
  } }
};

// Each control breaks the rule in this page only; `fails` is the check that must notice.
const controls = [
  { moment: 'arrival', name: 'a card can be taken while it is still arriving', fails: 'clicks on arriving cards are ignored',
    mutate: { file: 'game/js/flow.js', find: "    if (F.phase !== 'choosing' || G.ui.inspector) return;\n    var card", put: '    if (G.ui.inspector) return;\n    var card' } },
  { moment: 'notice', name: 'the click throws the slip back to full brightness', fails: 'early dismiss during fade-in',
    mutate: { file: 'game/js/stage.js', find: 'var from = noticeOpacity(n, now);', put: 'var from = 1;' } },
  { moment: 'notice', name: 'the frames after the click are drawn from full brightness', fails: 'early dismiss during fade-in',
    mutate: { file: 'game/js/stage.js', find: '(n.out.from * (n.until - now))', put: '(1 * (n.until - now))' } },
  { moment: 'notice', name: 'the slip has no fade-in', fails: 'early dismiss: the slip is on show and part-way',
    mutate: { file: 'game/js/stage.js', find: 'fadeIn: TU.notice.fadeInMs,', put: 'fadeIn: 0,' } },
  { moment: 'menu', name: 'SETTINGS comes on without a flicker', fails: 'the lower display flickers',
    mutate: { file: 'game/js/main-menu.js', find: 'if (instant || reduced) return ready();', put: 'return ready();' } },
  { moment: 'menu', name: 'SETTINGS comes on while the status is still being typed', fails: 'SETTINGS cannot be seen or used while',
    mutate: { file: 'game/js/main-menu.js', find: "      screen.dataset.typing = 'typing';\n", put: "      screen.dataset.typing = 'typing'; lowerOn(false);\n" } }
];

(async () => {
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(moments);
  const unknown = wanted.filter((w) => !moments[w]);
  if (unknown.length) throw new Error('unknown moment ' + unknown.join() + ' (use ' + Object.keys(moments).join(', ') + ')');
  const server = await R.startServer([]);
  const base = 'http://127.0.0.1:' + server.address().port;
  let bad = 0;
  const attempt = async (browser, moment, opts) => {
    const got = [];
    try { await moments[moment].run(browser, base, (name, ok, detail) => got.push({ name, ok: !!ok, detail }), opts); }
    catch (e) { got.push({ name: 'stopped: ' + String(e.message).split('\n')[0], ok: false }); }
    return got;
  };
  for (const name of require('./qa-browsers.js')()) {
    const browser = await pw[name].launch();
    for (const moment of wanted) {
      for (let i = 1; i <= REPEAT; i++) {
        const delay = i % 2 ? 0 : moments[moment].delay;
        let note = '';
        const got = await attempt(browser, moment, { delay, note: (t) => { note = t; } });
        const failed = got.filter((x) => !x.ok);
        if (failed.length) bad++;
        console.log(`${name} ${moment} ${i}/${REPEAT} ${delay ? 'delayed ' + delay + ' ms' : 'ordinary'}: ${got.length - failed.length}/${got.length}${note ? ' (' + note + ')' : ''}`);
        failed.forEach((x) => console.log('  FAIL ' + x.name, x.detail === undefined ? '' : JSON.stringify(x.detail).slice(0, 500)));
      }
      for (const k of process.env.CONTROLS === '0' ? [] : controls.filter((x) => x.moment === moment)) {
        const got = await attempt(browser, moment, { delay: 0, note: () => {}, mutate: k.mutate });
        const first = got.find((x) => !x.ok);
        const right = !!first && first.name.startsWith(k.fails);
        if (!right) bad++;
        console.log(`${name} ${moment} control "${k.name}": ${right ? 'caught by' : 'NOT CAUGHT AS EXPECTED, first failure'} "${first ? first.name : 'none'}" ${first ? JSON.stringify(first.detail || '').slice(0, 220) : ''}`);
      }
    }
    await browser.close();
  }
  server.close();
  console.log((bad ? bad + ' PROBLEM(S). ' : 'As expected. ') + 'FOCUSED RUN of ' + wanted.join(', ') + ' only: this is NOT the regression gate and no result file was written.');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
