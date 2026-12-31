#!/usr/bin/env node
// Asset loading and recovery in the real staged game (docs/126; final release register FR03), Chromium and Firefox, against
// a local server that refuses, delays, cuts short or never answers chosen files. Nothing is sent to the public site.
//   NODE_PATH="$(npm root -g)" node game/qa/run_asset_recovery_qa.js [part of a case name ...]
//   QA_BROWSERS=firefox   one browser      SHOTS=1   also write game/qa/asset_recovery_screenshots/ (not committed)
// With no case named every case runs, and game/qa/asset_recovery_qa_results.json (not committed) is written; a chosen case
// writes no result file and says so.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const pw = require('playwright');
const box = {}; box.window = box;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'game/content/story.generated.js'), 'utf8'), box);
const story = box.CYOA_STORY, KEY = 'cyoa-save:' + story.id;
const Rules = require('../js/rules.js');
const START = Object.fromEntries(require('../../tools/review/review-starts.js').load().starts.map((s) => [s.id, s]));
const OUT = path.join(__dirname, 'asset_recovery_screenshots');
const T = 12000;
const MATERIALS = 'THE REQUESTED MATERIALS COULD NOT BE DELIVERED. PLEASE RELOAD TO TRY AGAIN.';

// Genuine saves: Chapter 8's front door (its CONTINUE leads into Chapter 9), Chapter 8 mid-way, and a death.
const DOOR = START['ch9-bridge-private-repaired'].save, MID = START['ch8-fatal-surface-restored'].save, OLD = START['ch6-fatal-pudding'].save;
const load = (raw) => { const m = Rules.migrate(story, raw); return m.ok ? m : null; };
const TO9 = 'continue_to_chapter_09_ch8_front_door';
const NEXT = Rules.step(story, load(DOOR).state, { choice: TO9 }).state; // what the engine says that CONTINUE commits
const DEAD = (() => { const m = load(MID), r = Rules.step(story, m.state, START['ch8-fatal-surface-restored'].next); return Rules.serialize(story, r.state, { presented: r.state.transcript.length, points: Rules.trackPoints(story, m.points, m.state, START['ch8-fatal-surface-restored'].next, r) }); })();
const brief = (s) => s && { node: s.node, steps: s.steps, inv: s.inventory.join(), flags: JSON.stringify(s.flags), rolls: JSON.stringify(s.rng || s.seed || null) };
const same = (a, b) => JSON.stringify(brief(a)) === JSON.stringify(brief(b));

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ooo-assets-qa-'));
execFileSync('node', [path.join(ROOT, 'tools/pages/site.js'), 'build', path.join(TMP, 'site')], { cwd: ROOT, stdio: 'pipe' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
// faults: [{ match, times, how }] how: 503 (default), 'cut' (half the file, as if it were all), 'hang' (no answer until
// srv.release()), or a number of ms to answer late. hits: every request, by path.
function serve() {
  const srv = { faults: [], hits: {}, held: [] };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>blank</title>'); }
    const m = /^\/(site|dev)\/(.*)$/.exec(p), base = m && (m[1] === 'dev' ? ROOT : path.join(TMP, 'site')), file = m && path.join(base, m[2]);
    if (!m || !file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    srv.hits[m[2]] = (srv.hits[m[2]] || 0) + 1;
    const f = srv.faults.find((x) => m[2].includes(x.match) && (x.hits || 0) < (x.times || Infinity));
    if (f) f.hits = (f.hits || 0) + 1;
    const how = f ? f.how || 503 : null;
    if (how === 503) { res.writeHead(503, { 'cache-control': 'no-store' }); return res.end(); }
    const send = () => { res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': how === 'cut' ? 'no-store' : 'max-age=600' }); const b = fs.readFileSync(file); res.end(how === 'cut' ? b.subarray(0, b.length >> 1) : b); };
    if (how === 'hang') return srv.held.push(send);
    if (typeof how === 'number') return setTimeout(send, how);
    return send();
  });
  srv.release = () => { srv.faults = []; srv.held.splice(0).forEach((f) => f()); };
  srv.asked = (part) => Object.keys(srv.hits).filter((k) => k.includes(part)).map((k) => srv.hits[k]);
  return new Promise((r) => server.listen(0, '127.0.0.1', () => { srv.base = 'http://127.0.0.1:' + server.address().port; srv.close = () => { server.closeAllConnections(); server.close(); }; r(srv); }));
}

// Driving the game -------------------------------------------------------------------------------------------------
const isReady = (page, v) => page.waitForFunction((v) => document.body && v.includes(document.body.dataset.ready), v, { timeout: T });
async function menuLit(page) { await isReady(page, ['menu']); await page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return m && m.dataset.lower === 'ready'; }, null, { timeout: T }); }
const open = (page, url) => page.goto(url, { waitUntil: 'commit' });
const plate = (page, k) => page.click('#mainMenu [data-plate="' + k + '"]');
const told = (page) => page.waitForSelector('#assetRecovery', { timeout: T });
const recovery = (page) => page.evaluate(() => {
  const n = document.getElementById('assetRecovery'); if (!n) return null;
  const b = n.querySelector('button'), r = b.getBoundingClientRect(), words = (e) => Array.from(e.querySelectorAll('span')).map((s) => s.textContent.trim()).filter(Boolean).join(' ');
  return { kind: n.dataset.kind, count: document.querySelectorAll('#assetRecovery').length, text: words(document.getElementById('assetRecoveryText')), note: words(document.getElementById('assetRecoveryNote')), button: words(b), focused: document.activeElement === b,
    drawn: n.querySelectorAll('canvas').length, role: n.firstChild.getAttribute('role'), onTop: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), edge: b.style.boxShadow, inert: document.getElementById('stageFrame').inert };
});
const seenEver = (page) => page.evaluate(() => window.__recoverySeen || 0);
const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.CYOA_GAME.state || null)));
const disk = (page) => page.evaluate((k) => ({ save: localStorage.getItem(k), keys: Object.keys(localStorage).filter((x) => x.startsWith('cyoa-save')).sort().join() }), KEY);
async function settle(page) { // through typing, the printer and CONTINUE pages, to the next real choice
  for (const end = Date.now() + 40000; Date.now() < end;) {
    const s = await page.evaluate(() => {
      const b = document.body.dataset, g = window.CYOA_GAME;
      if (document.getElementById('assetRecovery')) return 'notice';
      if (g.endPresentation && g.endPresentation.isOpen()) return 'popup';
      if (document.getElementById('printTransition')) return null;
      if (b.phase === 'typing') g.flow.skip();
      if (b.phase !== 'choosing') return null;
      if (g.ui.cards.length === 1 && g.ui.cards[0].id === '__continue') { g.flow.choose(0); return null; }
      return 'choosing';
    });
    if (s) return s;
    await page.waitForTimeout(40);
  }
  throw new Error('did not settle');
}
async function resume(page, url) { if (url) await open(page, url); await menuLit(page); await plate(page, 'continue'); await isReady(page, ['true', 'error']); return settle(page); }
const cont = async (page) => { const b = await page.locator('#choiceViewport button[data-index="0"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const LOST = (r, drawn) => !!r && r.kind === 'lost' && r.count === 1 && r.text === MATERIALS && r.button === 'RELOAD' && r.focused && r.role === 'alertdialog' && r.onTop && r.inert && /244, 239, 218/.test(r.edge) && (drawn === undefined || (r.drawn > 0) === drawn);

const cases = [];
const add = (name, fn, opts) => cases.push(Object.assign({ name, fn, save: null, settings: { printer: 'off', motion: 'reduced' } }, opts));

add('normal', async (x, page) => {
  x.check('CONTINUE and the printed change of chapter work as before', await resume(page, x.site) === 'choosing');
  await cont(page); await page.waitForSelector('#printTransition', { timeout: T });
  const t0 = Date.now(); await page.waitForSelector('#printTransition', { state: 'detached', timeout: 30000 });
  x.check('Chapter 9 opens, committed once', await settle(page) === 'choosing' && same(await state(page), NEXT), { ms: Date.now() - t0, s: brief(await state(page)) });
  x.check('no notice at any moment, no file asked for again, no failed request', await seenEver(page) === 0 && !x.urls.some((u) => /again=/.test(u)) && !x.failed.length && !x.errors.length, { f: x.failed, e: x.errors });
  const twice = Object.entries(x.srv.hits).filter(([, n]) => n > 1);
  x.check('no file is downloaded twice', !twice.length, twice.slice(0, 5));
}, { save: DOOR, settings: { printer: 'on', motion: 'system' } });

add('boot-temporary', async (x, page) => {
  x.srv.faults = [{ match: 'layout-final.png', times: 1 }, { match: 'conference_hall/reception_scene.png', times: 2 }];
  await open(page, x.site); await menuLit(page);
  x.check('a boot image refused once, and another refused twice, still open the menu; nothing is said', await seenEver(page) === 0 && x.srv.asked('layout-final.png')[0] === 2 && x.srv.asked('reception_scene.png')[0] === 3, x.srv.asked('reception_scene.png'));
  await plate(page, 'newGame'); await isReady(page, ['true']);
  x.check('and a new game plays, saved', await settle(page) === 'choosing' && !!(await disk(page)).save);
}, {});
add('boot-persistent', async (x, page) => {
  x.srv.faults = [{ match: 'layout-final.png' }];
  await open(page, x.site); await told(page);
  const r = await recovery(page);
  x.check('a boot image refused every time: the notice, RELOAD focused, after three attempts and no more', LOST(r) && x.srv.asked('layout-final.png')[0] === 3, { r, n: x.srv.asked('layout-final.png') });
  await x.shot(page, 'boot-persistent');
  await page.waitForTimeout(2500);
  x.check('it stays, once, and nothing goes on asking', LOST(await recovery(page)) && x.srv.asked('layout-final.png')[0] === 3);
  x.check('the save on file is untouched', (await disk(page)).save === DOOR);
  x.srv.faults = []; await page.keyboard.press('Enter');
  x.check('RELOAD by keyboard brings the menu, and CONTINUE the saved game', await resume(page) === 'choosing' && same(await state(page), load(DOOR).state));
}, { save: DOOR });
add('boot-fonts', async (x, page) => {
  x.srv.faults = [{ match: 'art/ui/fonts/' }];
  await open(page, x.site); await told(page);
  x.check('without the game\'s own lettering the notice is plain text and still works', LOST(await recovery(page), false), await recovery(page));
  await x.shot(page, 'boot-no-fonts');
  x.srv.faults = []; await page.keyboard.press('Space'); await menuLit(page);
  x.check('RELOAD (Space) recovers', await seenEver(page) === 0);
});
add('menu-temporary', async (x, page) => {
  x.srv.faults = [{ match: 'entrance_plaza.png', times: 1 }];
  await open(page, x.site); await menuLit(page);
  x.check('the menu painting refused once: the menu opens with it, nothing is said', await seenEver(page) === 0 && await page.evaluate(() => { const i = document.querySelector('#mainMenu .menu-layer'); return i.complete && i.naturalWidth === 1672; }));
});
add('menu-persistent', async (x, page) => {
  x.srv.faults = [{ match: 'entrance_plaza.png' }];
  await open(page, x.site); await told(page);
  const r = await recovery(page);
  x.check('the menu painting refused every time: the notice in the game\'s own faces, RELOAD usable', LOST(r, true), r);
  x.srv.faults = []; await page.click('[data-recovery=reload]'); await menuLit(page);
  x.check('RELOAD by mouse recovers the menu', await seenEver(page) === 0);
});
add('continue-temporary', async (x, page) => {
  await open(page, x.site); await menuLit(page);
  x.srv.faults = [{ match: 'art/scenes/Ch8', times: 1 }]; await plate(page, 'continue'); await isReady(page, ['true', 'error']);
  x.check('CONTINUE with a scene refused once resumes the save exactly; nothing is said', await settle(page) === 'choosing' && await seenEver(page) === 0 && same(await state(page), load(MID).state) && x.srv.faults[0].hits === 1);
}, { save: MID });
add('continue-persistent', async (x, page) => {
  await open(page, x.site); await menuLit(page);
  x.srv.faults = [{ match: 'art/scenes/Ch8' }]; await plate(page, 'continue'); await told(page);
  const r = await recovery(page), d = await disk(page);
  x.check('CONTINUE whose scene cannot load: the notice over the menu, nothing written', LOST(r, true) && !r.note && d.save === MID && !/:/.test(d.keys.replace(KEY, '')), { r, keys: d.keys });
  await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); await page.keyboard.press('ArrowDown'); await page.mouse.click(1600, 400);
  x.check('no key or click reaches the menu under it; RELOAD keeps the focus', LOST(await recovery(page)) && (await disk(page)).save === MID);
  x.srv.faults = []; await page.keyboard.press('Enter');
  x.check('RELOAD, then CONTINUE, resumes the save exactly', await resume(page) === 'choosing' && same(await state(page), load(MID).state));
}, { save: MID });

// Chapter 8 to Chapter 9: the change that failed on the public site.
const NINE = { match: 'art/scenes/Ch9' };
async function lostAtNine(x, page, shot) {
  const r = await recovery(page), s = await state(page);
  x.check('the notice; the step is committed once and is on file', LOST(r, true) && !r.note && same(s, NEXT) && same(load((await disk(page)).save).state, NEXT), { r, s: brief(s) });
  if (shot) await x.shot(page, shot);
  await page.mouse.click(1600, 560); await page.mouse.click(300, 300); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Escape'); await page.keyboard.press('Tab');
  await page.waitForTimeout(300);
  x.check('nothing under it answers, and nothing advances', LOST(await recovery(page)) && same(await state(page), NEXT));
  x.srv.faults = []; await page.keyboard.press('Enter');
  x.check('RELOAD, then CONTINUE, opens Chapter 9 on that same step', await resume(page) === 'choosing' && same(await state(page), NEXT) && await seenEver(page) === 0, brief(await state(page)));
}
add('chapter-off-temporary', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [Object.assign({ times: 1 }, NINE)]; await cont(page);
  await page.waitForFunction(() => document.body.dataset.node === 'chapter-09:ch9_front_door', null, { timeout: T });
  x.check('no printer, a picture refused once: Chapter 9 opens, committed once, nothing said', await settle(page) === 'choosing' && await seenEver(page) === 0 && same(await state(page), NEXT) && x.srv.faults[0].hits === 1);
}, { save: DOOR });
add('chapter-off-persistent', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [Object.assign({}, NINE)]; await cont(page); await told(page); await lostAtNine(x, page, 'chapter-persistent');
}, { save: DOOR });
add('chapter-printer-temporary', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [Object.assign({ times: 1 }, NINE)]; await cont(page);
  await page.waitForSelector('#printTransition', { timeout: T }); await page.waitForSelector('#printTransition', { state: 'detached', timeout: 30000 });
  x.check('the printer plays, the refused picture is recovered under it, Chapter 9 opens, committed once', await settle(page) === 'choosing' && await seenEver(page) === 0 && same(await state(page), NEXT) && x.srv.faults[0].hits === 1 && await page.evaluate(() => document.body.dataset.printer) === 'done');
}, { save: DOOR, settings: { printer: 'on', motion: 'system' } });
add('chapter-printer-persistent', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [Object.assign({}, NINE)]; await cont(page); await page.waitForSelector('#printTransition', { timeout: T }); await told(page);
  await page.waitForTimeout(4000); // the printer would have finished by now
  x.check('the printer does not finish into a missing scene', await page.evaluate(() => !!document.getElementById('printTransition') && document.body.dataset.printer === 'playing'));
  await lostAtNine(x, page, 'printer-persistent');
}, { save: DOOR, settings: { printer: 'on', motion: 'system' } });
add('chapter-printer-skipped', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [Object.assign({}, NINE)]; await cont(page); await page.waitForSelector('#printTransition', { timeout: T });
  await page.keyboard.down('Enter'); await told(page); // still held when the notice comes
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.waitForTimeout(300);
  x.check('a key held from skipping the printer does not press RELOAD', LOST(await recovery(page)) && await page.evaluate(() => !!window.CYOA_GAME.state));
  await page.keyboard.up('Enter');
  await lostAtNine(x, page);
}, { save: DOOR, settings: { printer: 'on', motion: 'reduced' } });
add('printer-art', async (x, page) => {
  await resume(page, x.site); x.srv.faults = [{ match: 'chapter_transition/' }]; await cont(page);
  await page.waitForFunction(() => document.body.dataset.printer === 'unavailable', null, { timeout: T });
  x.check('missing printer art is still skipped after its own one retry: Chapter 9 opens, nothing said', await settle(page) === 'choosing' && await seenEver(page) === 0 && same(await state(page), NEXT) && Math.max(...x.srv.asked('form-27b6')) === 2, x.srv.asked('chapter_transition/'));
}, { save: DOOR, settings: { printer: 'on', motion: 'reduced' } });

// Scripts and the stylesheet.
const playing = (page) => page.evaluate(() => ({ story: document.body.dataset.story || null, stage: !!document.querySelector('#stage > *'), state: !!(window.CYOA_GAME && window.CYOA_GAME.state) }));
add('story-temporary', async (x, page) => {
  x.srv.faults = [{ match: 'story.generated.js', times: 1 }];
  await open(page, x.site); await menuLit(page);
  x.check('the story refused once is asked for again, runs once, and the menu opens', await seenEver(page) === 0 && x.srv.asked('story.generated.js')[0] === 2 && (await playing(page)).story === story.id);
}, { save: DOOR });
add('story-persistent', async (x, page) => {
  x.srv.faults = [{ match: 'story.generated.js' }];
  await open(page, x.site); await told(page);
  const p = await playing(page);
  x.check('no story: the notice, and never the reception fixture', LOST(await recovery(page), false) && x.urls.filter((u) => /story\.generated\.js\?again=/.test(u)).length === 2 && !p.story && !p.stage && !p.state && (await disk(page)).save === DOOR, { n: x.srv.asked('story.generated.js'), u: x.urls.filter((u) => /story\.gen/.test(u)), p, r: await recovery(page) });
  x.srv.faults = []; await page.keyboard.press('Enter');
  x.check('RELOAD brings the game and the save back', await resume(page) === 'choosing' && same(await state(page), load(DOOR).state));
}, { save: DOOR });
add('story-cut', async (x, page) => {
  x.srv.faults = [{ match: 'story.generated.js', how: 'cut' }];
  await open(page, x.site); await told(page);
  x.check('a story cut short is treated as missing', LOST(await recovery(page)) && !(await playing(page)).story);
});
for (const [file, how] of [['js/stage.js'], ['js/main.js'], ['js/save-store.js', 'cut'], ['js/main.js', 'cut'], ['data/lab_data.js']]) add('script-' + path.basename(file, '.js') + (how ? '-' + how : ''), async (x, page) => {
  x.srv.faults = [{ match: file, how }];
  await open(page, x.site); await told(page);
  const p = await playing(page);
  x.check(file + (how ? ' cut short' : ' missing') + ': the notice, nothing half started, the save untouched', LOST(await recovery(page)) && !p.state && (await disk(page)).save === DOOR, { p, r: await recovery(page) });
  x.note(file + (how ? ' cut' : '') + ': ' + x.errors.length + ' console errors');
  x.srv.faults = []; await page.keyboard.press('Enter'); await menuLit(page);
  x.check('RELOAD recovers', await seenEver(page) === 0);
}, { save: DOOR });
add('fixture-script', async (x, page) => {
  x.srv.faults = [{ match: 'content/reception.js' }];
  x.check('the unused reception fixture missing does not stop the public game', await resume(page, x.site) === 'choosing' && await seenEver(page) === 0);
}, { save: MID });
add('stylesheet', async (x, page) => {
  x.srv.faults = [{ match: 'game.css', times: 1 }];
  await open(page, x.site); await menuLit(page);
  x.check('the stylesheet refused once is recovered before anything shows', await seenEver(page) === 0 && await page.evaluate(() => getComputedStyle(document.getElementById('stage')).width === '1920px'));
});

add('stylesheet-persistent', async (x, page) => {
  x.srv.faults = [{ match: 'game.css' }];
  await open(page, x.site); await told(page);
  x.check('the stylesheet refused every time: the notice, after three attempts', LOST(await recovery(page)) && x.srv.asked('game.css')[0] === 3, await recovery(page));
  x.srv.faults = []; await page.keyboard.press('Enter'); await menuLit(page);
  x.check('RELOAD recovers', await seenEver(page) === 0);
});

// Slow and unanswered requests. The page's clock is moved on, not the game's limits.
add('slow', async (x, page) => {
  x.srv.faults = [{ match: 'layout-final.png', how: 3000 }, { match: 'game/js/rules.js', how: 1500 }];
  await open(page, x.site); await menuLit(page);
  x.check('slow answers are waited for: no notice, each file asked for once', await seenEver(page) === 0 && x.srv.asked('layout-final.png')[0] === 1 && x.srv.asked('js/rules.js')[0] === 1 && !x.urls.some((u) => /again=/.test(u)));
});
add('stalled', async (x, page) => {
  await page.clock.install();
  x.srv.faults = [{ match: 'layout-final.png', how: 'hang' }];
  await open(page, x.site); await page.waitForFunction(() => window.CYOA_GAME && window.CYOA_GAME.storyMode); await page.waitForTimeout(1500);
  await page.clock.runFor(35000);
  x.check('35 s without an answer: nothing is said yet', await recovery(page) === null);
  await page.clock.runFor(12000);
  const r = await recovery(page);
  x.check('over 45 s with nothing arriving: the notice, with RELOAD', !!r && r.kind === 'slow' && r.text === MATERIALS && r.focused, r);
  x.srv.release(); await page.waitForSelector('#assetRecovery', { state: 'detached', timeout: T }); await menuLit(page);
  x.check('the answer comes after all: the notice goes, the game opens, one request', x.srv.asked('layout-final.png')[0] === 1 && await page.evaluate(() => !document.getElementById('stageFrame').inert));
});
add('stalled-script', async (x, page) => {
  await page.clock.install();
  x.srv.faults = [{ match: 'js/rules.js', how: 'hang' }];
  await open(page, x.site); await page.waitForFunction(() => window.CYOA_RECOVERY && document.body && window.CYOA_STORY); await page.waitForTimeout(500);
  await page.clock.runFor(47000);
  const r = await recovery(page);
  x.check('a script nobody answers for: the notice, with RELOAD', !!r && r.kind === 'slow' && r.focused, r);
  x.srv.release(); await menuLit(page);
  x.check('it comes after all: the game starts by itself, once', await recovery(page) === null && x.srv.asked('js/rules.js')[0] === 1);
});
add('stalled-printer', async (x, page) => {
  await page.clock.install(); await resume(page, x.site);
  x.srv.faults = [{ match: 'chapter_transition/', how: 'hang' }]; await cont(page);
  await page.waitForFunction(() => document.body.dataset.printerArt === 'loading', null, { timeout: T });
  await page.clock.runFor(21000);
  x.check('printer art nobody answers for is given up: Chapter 9 opens without it', await settle(page) === 'choosing' && same(await state(page), NEXT) && await page.evaluate(() => document.body.dataset.printer) === 'unavailable' && await seenEver(page) === 0);
}, { save: DOOR, settings: { printer: 'on', motion: 'reduced' } });

// Saves and the other notices.
add('death-settings', async (x, page) => {
  x.srv.faults = [{ match: 'death-presentations.generated.js' }, { match: 'end-presentations.review.js' }];
  await resume(page, x.site); await page.waitForSelector('#saveNotice[data-kind=recovery]', { timeout: T });
  x.check('death settings missing: the approved plate, not this notice', await seenEver(page) === 0 && /RECOVERY OPTIONS COULD NOT BE LOADED\./.test(await page.textContent('#saveNotice')) && await page.evaluate(() => Array.from(document.querySelectorAll('#saveNotice button')).map((b) => b.getAttribute('aria-label')).join()) === 'RETURN TO MENU,DISMISS');
  x.check('the restore points are still on file', !!load((await disk(page)).save).points);
}, { save: DEAD });
add('other-tab', async (x, page) => {
  await resume(page, x.site);
  await x.blank.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, OLD]); // another tab's game
  await page.waitForSelector('#saveNotice[data-kind=changed]', { timeout: T }); await page.click('#saveNotice button:last-of-type');
  x.srv.faults = [Object.assign({}, NINE)]; await cont(page); await told(page);
  const r = await recovery(page);
  x.check('a visit another tab has overtaken: the notice says it is not being saved; the other record is untouched', LOST(r, true) && r.note === 'THIS VISIT IS NO LONGER BEING SAVED.' && (await disk(page)).save === OLD, r);
  await x.shot(page, 'not-saved');
  x.srv.faults = []; await page.keyboard.press('Enter');
  x.check('RELOAD opens the other tab\'s record, not this one', await resume(page) !== 'notice' && (await state(page)).node === load(OLD).state.node);
}, { save: DOOR });
add('save-failing', async (x, page) => {
  await resume(page, x.site);
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
  x.srv.faults = [Object.assign({}, NINE)]; await cont(page); await told(page);
  await page.waitForFunction(() => document.body.dataset.saving === 'failing', null, { timeout: T });
  const r = await recovery(page);
  x.check('a step that could not be saved: the notice repeats the approved warning; the last good record stands', LOST(r, true) && r.note === 'YOUR VISITOR RECORD COULD NOT BE SAVED. PROGRESS MAY BE LOST.' && same(load((await disk(page)).save).state, load(DOOR).state), r);
}, { save: DOOR });
add('unsaved-visit', async (x, page) => {
  await open(page, x.dev + '?nosave&noprinter'); await isReady(page, ['true']);
  await page.evaluate(() => window.CYOA_GAME.lost(new Error('QA: raised directly')));
  const r = await recovery(page);
  x.check('a visit that is not saved: the notice says so before RELOAD, and nothing is written', LOST(r, true) && r.note === 'THIS VISIT IS NOT BEING SAVED. RELOADING WILL END IT.' && (await disk(page)).keys === '', r);
  await open(page, x.dev + '?story=reception'); await isReady(page, ['true']);
  x.check('?story=reception still plays the fixture on a development address', (await playing(page)).story === 'reception' && await recovery(page) === null);
});

// Running ------------------------------------------------------------------------------------------------------------
const results = [];
(async () => {
  const wanted = process.argv.slice(2), chosen = cases.filter((c) => !wanted.length || wanted.some((w) => c.name.includes(w)));
  if (!chosen.length) throw new Error('no such case; there are: ' + cases.map((c) => c.name).join(', '));
  if (process.env.SHOTS) fs.mkdirSync(OUT, { recursive: true });
  for (const name of require('./qa-browsers.js')()) {
    const browser = await pw[name].launch(name === 'firefox' ? { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } : { args: ['--mute-audio'] });
    for (const c of chosen) {
      const t0 = Date.now(), srv = await serve(), ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: c.settings.motion === 'reduced' ? 'reduce' : 'no-preference' });
      const x = { srv, site: srv.base + '/site/game/index.html', dev: srv.base + '/dev/game/index.html', errors: [], failed: [], urls: [], note: (t) => console.log('  note [' + name + '] ' + t) };
      let bad = 0, n = 0;
      x.check = (what, ok, detail) => { n++; if (!ok) bad++; results.push({ browser: name, case: c.name, name: what, ok: !!ok }); if (!ok) console.log('FAIL [' + name + ' / ' + c.name + '] ' + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 900))); };
      x.shot = async (page, f) => { if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, name + '-' + f + '.png') }); };
      await ctx.addInitScript(() => { new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((a) => { if (a.id === 'assetRecovery') window.__recoverySeen = (window.__recoverySeen || 0) + 1; }))).observe(document, { childList: true, subtree: true }); });
      x.blank = await ctx.newPage(); await x.blank.goto(srv.base + '/blank');
      await x.blank.evaluate(([k, v, s]) => { if (v) localStorage.setItem(k, v); localStorage.setItem('cyoa-settings', s); }, [KEY, c.save, JSON.stringify(c.settings)]);
      x.fresh = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(T); p.on('pageerror', (e) => x.errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') x.errors.push(m.text()); }); p.on('request', (r) => x.urls.push(r.url())); p.on('requestfailed', (r) => x.failed.push(r.url())); return p; };
      try { await c.fn(x, await x.fresh()); } catch (e) { x.check('ran to its end', false, String(e.message).split('\n')[0]); }
      await ctx.close(); srv.close();
      console.log(name + ' ' + c.name + ': ' + (n - bad) + '/' + n + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    }
    await browser.close();
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  const failed = results.filter((r) => !r.ok).length;
  if (!wanted.length) fs.writeFileSync(path.join(__dirname, 'asset_recovery_qa_results.json'), JSON.stringify({ results }, null, 2) + '\n');
  console.log('asset recovery QA ' + (results.length - failed) + '/' + results.length + (failed ? ' FAILED' : ' passed') + (wanted.length ? ' (chosen cases only: ' + chosen.length + ' of ' + cases.length + '; no result file written)' : ''));
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
