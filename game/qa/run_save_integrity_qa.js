#!/usr/bin/env node
// Save integrity in the real game (docs/120; final release register FR68, FR70, FR01, FR02, FR77, FR78), Chromium and
// Firefox. Runs the STAGED public site (tools/pages/site.js build), where the development switches do not exist, and the
// checkout only for the switches themselves. Every case has its own disposable browser context, so its own storage.
//   native      the browser's own limits: a really full origin, a page the browser denies all storage (a sandboxed
//               document), two real tabs, a file the server really does not deliver
//   simulated   a storage call made to fail by a hook in the page (named *-simulated)
// "The same record" always means byte for byte, read on a blank page of the same origin where no game code runs.
//   node game/qa/run_save_integrity_qa.js [case-name-regex]
//     WORKERS=4, SAVE_QA_OUT=<dir for the results>, SAVE_QA_SITE=<a staged site: another build, named in the summary>
// Writes game/qa/save_integrity_qa_results.json and game/qa/save_integrity_screenshots/ (neither is committed).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), zlib = require('zlib');
const { createRequire } = require('module');
const { execFileSync } = require('child_process');
let pw;
try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const story = require('../content/story.generated.js').story;
const START = Object.fromEntries(require('../../tools/review/review-starts.js').load().starts.map((s) => [s.id, s]));
const BROWSERS = require('./qa-browsers.js')();
const HERE = process.env.SAVE_QA_OUT ? path.resolve(process.env.SAVE_QA_OUT) : __dirname; // where the results go
const OUT = process.env.SAVE_QA_OUT ? path.join(HERE, 'save_integrity_screenshots') : path.join(__dirname, 'save_integrity_screenshots');
const ONLY = new RegExp(process.argv[2] || '.');
const KEY = 'cyoa-save:' + story.id, REPLACED = KEY + ':replaced', REFUSED = KEY + ':refused';
const J = JSON.stringify;
// Values as JSON, whatever order an object's keys (or the origin's records) come in; lists keep their order.
const plain = (v) => (Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, plain(v[k])])) : v);
const same = (a, b) => J(plain(a === undefined ? null : JSON.parse(J(a)))) === J(plain(b === undefined ? null : JSON.parse(J(b))));
const FAST = '{"printer":"off","motion":"reduced"}', PRINTER = '{"printer":"on","motion":"system"}';

const results = [], notes = [];

// Genuine saves ---------------------------------------------------------------------------------------
const step = (id) => { const s = START[id], m = Rules.migrate(story, s.save), r = Rules.step(story, m.state, s.next); return { m, r, points: Rules.trackPoints(story, m.points, m.state, s.next, r) }; };
const save = (state, points, presented) => Rules.serialize(story, state, { presented: presented === undefined ? state.transcript.length : presented, points });
// Chapter 8 with eight items, died and RETRIED: it has a retry point and a checkpoint, and is over half a million characters.
const DEATH = step('ch8-fatal-surface-restored'), DEAD = save(DEATH.r.state, DEATH.points);
const BACK = Rules.restoreFrom(story, DEATH.r.state, DEATH.points, 'retry');
const ADV = save(BACK.state, BACK.points, BACK.cursor.presented);
const LIVE = START['ch8-fatal-surface-restored'].save; // the step before that death: CROSS NOW is fatal here
const OLDER = START['ch6-fatal-pudding'].save;
const WRONG = ADV.replace('"story":"' + story.id + '"', '"story":"another-story"'); // a record of another story: refused
const ENDINGS = ['ch9_ending_private', 'ch9_ending_frustrated'].map((node) => { const id = Object.keys(START).find((k) => /^ch9/.test(k) && START[k].next && (() => { try { return step(k).r.state.node === node; } catch (e) { return false; } })()); return { node, id }; });
const read = (raw) => { const m = Rules.migrate(story, raw); return m.ok ? m.state : null; };
const at = (raw) => { const s = raw && read(raw); return s ? s.node + '#' + s.steps : raw === undefined ? null : 'unreadable'; };

// Server: /site/ = the staged site, /dev/ = the checkout, /denied/ = the staged site as a sandboxed document, which both
// browsers natively refuse localStorage and IndexedDB. faults: [{ match, times }] answered 503.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ooo-save-qa-'));
const SITE = process.env.SAVE_QA_SITE || path.join(TMP, 'site');
if (!process.env.SAVE_QA_SITE) execFileSync('node', [path.join(ROOT, 'tools/pages/site.js'), 'build', SITE], { cwd: ROOT, stdio: 'pipe' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
function serve() {
  const srv = { faults: [], hits: [] };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/blank') { res.writeHead(200, { 'content-type': TYPES['.html'] }); return res.end('<!doctype html><title>blank</title>'); }
    const m = /^\/(site|dev|denied)\/(.*)$/.exec(p);
    const base = m && (m[1] === 'dev' ? ROOT : SITE), file = m && path.normalize(path.join(base, m[2] || 'index.html'));
    if (!m || !file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    const f = srv.faults.find((x) => m[2].includes(x.match) && (x.hits || 0) < (x.times || Infinity));
    if (f) { f.hits = (f.hits || 0) + 1; srv.hits.push(m[2]); res.writeHead(503, { 'cache-control': 'no-store' }); return res.end(); }
    const head = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=600' };
    if (m[1] === 'denied') { head['access-control-allow-origin'] = '*'; if (/\.html$/.test(file)) head['content-security-policy'] = 'sandbox allow-scripts'; }
    res.writeHead(200, head);
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => { srv.base = 'http://127.0.0.1:' + server.address().port; srv.close = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); }; r(srv); }));
}

// Driving the game ------------------------------------------------------------------------------------
const T = 20000;
const ready = (page, v) => page.waitForFunction((v) => v.includes(document.body && document.body.dataset.ready), v || ['menu', 'true', 'error'], { timeout: T });
const settledMenu = (page) => page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return m && m.dataset.phase === 'ready' && m.dataset.lower === 'ready'; }, null, { timeout: T });
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
async function menuAt(page, url) { await page.goto(url); await ready(page, ['menu']); await settledMenu(page); }
const plate = (page, k) => page.click('#mainMenu [data-plate="' + k + '"]');
const menu = (page) => page.evaluate(() => { const m = document.getElementById('mainMenu'); if (!m) return null; const r = m.querySelector('.menu-readout'), a = document.activeElement;
  return { save: m.dataset.save, screen: m.dataset.screen, ask: m.dataset.ask || null, confirm: m.dataset.confirm, text: r.dataset.text, lines: r.dataset.lines, spoken: r.querySelector('.visually-hidden').textContent,
    focus: a && (a.dataset.answer || a.dataset.plate) || null, cont: m.querySelector('[data-plate=continue]').getAttribute('aria-disabled'), answers: Array.from(m.querySelectorAll('[data-answer]')).filter((b) => !b.hidden).map((b) => b.dataset.answer + ':' + b.getAttribute('aria-label')) }; });
const asks = (page) => page.waitForFunction(() => document.getElementById('mainMenu') && document.getElementById('mainMenu').dataset.screen === 'asking', null, { timeout: T });
const confirms = (page) => page.waitForFunction(() => document.getElementById('mainMenu').dataset.confirm === 'true', null, { timeout: T });
async function settle(page) {
  for (const end = Date.now() + 60000; Date.now() < end;) {
    const s = await page.evaluate(() => {
      const b = document.body.dataset, g = window.CYOA_GAME;
      if (b.ready === 'error') return 'error';
      if (g.endPresentation && g.endPresentation.isOpen()) return 'popup';
      if (document.getElementById('printTransition')) return 'printer';
      if (b.phase === 'typing') g.flow.skip();
      if (b.phase !== 'choosing') return null;
      if (g.ui.cards.length === 1 && g.ui.cards[0].id === '__continue') { g.flow.choose(0); return null; }
      return 'choosing';
    });
    if (s === 'printer') await page.keyboard.press('Escape');
    else if (s) return s;
    await frames(page);
  }
  throw new Error('did not settle');
}
// Saves are written a few milliseconds after a step: wait for the flow's own statement that none is under way.
const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.CYOA_GAME.state)));
async function take(page, id) {
  const n = await page.evaluate((id) => { const g = window.CYOA_GAME, i = id ? g.ui.cards.findIndex((c) => c.id === id) : 0; if (i < 0) throw new Error('no card ' + id); const n = g.state.steps; g.flow.choose(i); return n; }, id);
  await page.waitForFunction((n) => window.CYOA_GAME.state.steps !== n || document.getElementById('saveNotice'), n, { timeout: T });
  return settle(page);
}
async function go(page, url, action) { await menuAt(page, url); await plate(page, action || 'continue'); await ready(page, ['true', 'error']); return settle(page); }
const notice = (page) => page.evaluate(() => { const n = document.getElementById('saveNotice'); if (!n || n.style.visibility === 'hidden') return null; const a = document.activeElement;
  return { kind: n.dataset.kind, role: n.getAttribute('role'), text: n.textContent, buttons: Array.from(n.querySelectorAll('button')).map((b) => b.getAttribute('aria-label')), focus: n.contains(a) ? a.getAttribute('aria-label') : null }; });
const shows = (page, kind) => page.waitForFunction((k) => { const n = document.getElementById('saveNotice'); return n && n.dataset.kind === k && n.style.visibility !== 'hidden'; }, kind, { timeout: T });
const saving = (page) => page.evaluate(() => document.body.dataset.saving);

const cases = [];
const add = (name, fn, opts) => cases.push(Object.assign({ name, fn }, opts));

async function run(browser, name, c) {
  const srv = await serve();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const errors = [];
  const x = { srv, ctx, name, site: srv.base + '/site/game/index.html', dev: srv.base + '/dev/game/index.html', denied: srv.base + '/denied/game/index.html' };
  x.check = (what, ok, detail) => { results.push({ browser: name, case: c.name, name: what, ok: !!ok }); if (!ok) console.error('FAIL [' + name + ' / ' + c.name + '] ' + what + (detail === undefined ? '' : ' ' + J(detail).slice(0, 900))); };
  x.note = (o) => notes.push(Object.assign({ browser: name, case: c.name }, o));
  x.tab = async () => { const p = await ctx.newPage(); p.setDefaultTimeout(T); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); return p; };
  x.shot = (page, f) => page.screenshot({ path: path.join(OUT, name + '-' + f + '.png') });
  // The blank page: seeds, reads, fills and frees the origin's storage without any game code.
  const blank = await ctx.newPage(); await blank.goto(srv.base + '/blank');
  // In two tasks: Firefox gives cleared room back only when the task that cleared it is over.
  x.seed = async (kv) => { await blank.evaluate(() => localStorage.clear()); await blank.evaluate((kv) => { for (const k in kv) localStorage.setItem(k, kv[k]); }, Object.assign({ 'cyoa-settings': FAST }, kv)); };
  x.disk = () => blank.evaluate((K) => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf(K) === 0) o[k] = localStorage.getItem(k); } return o; }, KEY);
  x.set = (k, v) => blank.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)), [k, v]);
  // Fills the origin through the browser's own quota until `free` characters are left.
  x.fill = (free) => blank.evaluate((free) => { let lo = 0, hi = 1 << 24; const ok = (n) => { try { localStorage.setItem('filler', 'x'.repeat(n)); return true; } catch (e) { return false; } };
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ok(m)) lo = m; else hi = m; } ok(lo - free); return lo; }, free);
  // Until the origin's record is what the tab last played (a save is on its way for a few milliseconds).
  x.synced = (page) => page.waitForFunction((k) => { const r = localStorage.getItem(k); return r && JSON.stringify(JSON.parse(r).state) === JSON.stringify(window.CYOA_GAME.state); }, KEY, { timeout: T });
  try {
    await c.fn(x);
    const unexpected = errors.filter((e) => !(c.errors && c.errors.test(e)));
    x.check('no page or console errors' + (c.errors ? ' but the expected ones' : ''), !unexpected.length, unexpected);
  } catch (e) { x.check('case completed', false, String(e && e.stack || e).slice(0, 800)); }
  await ctx.close(); srv.close();
}

// The question before an unsaved visit -------------------------------------------------------------------
const ASKED = { kept: 'YOUR VISITOR RECORD CANNOT BE REPLACED. YOUR EXISTING RECORD WILL BE KEPT. BEGIN WITHOUT SAVING?', unreadable: 'VISITOR RECORDS CANNOT BE REACHED. BEGIN WITHOUT SAVING?', nofile: 'YOUR VISIT CANNOT BE SAVED. BEGIN WITHOUT SAVING?' };
const flat = (t) => t.replace(/[|\s]+/g, ' ').trim();
// From the menu to the question, every way of not answering it, then YES and a whole unsaved visit.
async function askAndPlay(x, page, before, why, presses, free) {
  const press = async () => { for (let i = 0; i < presses; i++) { await plate(page, 'newGame'); if (i < presses - 1) await confirms(page); } await asks(page); };
  await press();
  const m = await menu(page);
  await x.shot(page, 'ask-' + why + (presses === 1 ? '-refused' : ''));
  x.check('the screen asks its own question: ' + why + ', NO first and focused, both answers named', m.ask === why && flat(m.text) === ASKED[why] && flat(m.lines) === ASKED[why] + ' NO: GO BACK. YES: BEGIN UNSAVED.' && m.focus === 'stay' && same(m.answers, ['stay:No, go back', 'unsaved:Yes, begin without saving']) && flat(m.spoken) === ASKED[why], m);
  // Repeats of the earlier press: the NEW GAME plate again (mouse), and Enter held down.
  await page.evaluate(() => { const b = document.querySelector('#mainMenu [data-plate=newGame]'); b.click(); b.click(); });
  await page.focus('[data-answer=unsaved]');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })); });
  await frames(page);
  const still = await menu(page);
  x.check('pressing NEW GAME again, twice, and a held Enter on YES answer nothing', still && still.ask === why && still.screen === 'asking', still);
  await page.keyboard.press('Escape');
  const esc = await menu(page);
  x.check('Escape goes back to the status; nothing on file has changed', esc.screen === 'status' && !esc.ask && esc.answers.length === 0 && same(await x.disk(), before), esc);
  await press(); await page.keyboard.press('Enter');
  const no = await menu(page);
  x.check('Enter on the focused answer is NO', no.screen === 'status' && same(await x.disk(), before), no);
  await press(); await page.click('[data-answer=unsaved]');
  await ready(page, ['true', 'error']); await settle(page);
  x.check('YES begins the visit unsaved, with nothing written', (await state(page)).chapter === story.start && await saving(page) === 'unsaved' && same(await x.disk(), before), await saving(page));
  await take(page);
  if (free) await free();
  for (let i = 0; i < 3; i++) await take(page);
  x.check('it stays unsaved after storage works again: four steps on, every byte on file is as before', same(await x.disk(), before) && await saving(page) === 'unsaved' && !await notice(page));
}

add('quota-new-game', async (x) => {
  await x.seed({ [KEY]: ADV });
  const room = await x.fill(200000), page = await x.tab();
  x.note({ saveCharacters: ADV.length, charactersFreeBesideTheSave: 200000, capacityMeasured: room });
  await menuAt(page, x.site);
  await askAndPlay(x, page, { [KEY]: ADV }, 'kept', 2, () => x.set('filler', null));
  await go(page, x.site);
  const want = read(ADV), s = await state(page), pts = await page.evaluate(() => window.CYOA_GAME.flow.points());
  x.check('a reload still finds the protected record: the same state, flags, items in order, seed and restore points', same(s, want) && same(pts, JSON.parse(ADV).points), { node: s.node, steps: s.steps });
  await take(page, 'reconsider'); await x.synced(page);
  x.check('and it is saved again from there', await saving(page) === 'saved' && read((await x.disk())[KEY]).steps === want.steps + 1);
});
add('quota-incompatible', async (x) => {
  await x.seed({ [KEY]: WRONG }); await x.fill(200000);
  const page = await x.tab(); await menuAt(page, x.site);
  const m = await menu(page); await x.shot(page, 'status-refused');
  x.check('the approved FR70 message, with its blank line; nothing on file is said or made to have moved', m.save === 'refused' && m.text === 'YOUR VISITOR RECORD\nCOULD NOT BE READ.\n\nPRESS NEW GAME\nTO BEGIN A NEW VISIT.' && m.cont === 'true' && same(await x.disk(), { [KEY]: WRONG }), m);
  await askAndPlay(x, page, { [KEY]: WRONG }, 'kept', 1, () => x.set('filler', null));
});
add('incompatible', async (x) => {
  await x.seed({ [KEY]: WRONG, [REPLACED]: OLDER, [REFUSED]: '{"older":"refused"}' });
  const page = await x.tab(); await menuAt(page, x.site);
  x.check('looking at the menu changes nothing', same(await x.disk(), { [KEY]: WRONG, [REPLACED]: OLDER, [REFUSED]: '{"older":"refused"}' }));
  await plate(page, 'newGame'); await ready(page, ['true']); await settle(page);
  const d = await x.disk();
  x.check('NEW GAME keeps the incompatible bytes under :refused, leaves :replaced alone and saves the new visit', d[REFUSED] === WRONG && d[REPLACED] === OLDER && read(d[KEY]).steps === 1);
});
add('quota-during-play', async (x) => {
  await x.seed({ [KEY]: ADV }); await x.fill(50);
  const page = await x.tab(); await go(page, x.site);
  await take(page, 'reconsider'); await shows(page, 'failed');
  const n = await notice(page); await x.shot(page, 'notice-failed');
  x.check('the first step that is not saved says so, once, without taking the focus', n.role === 'alert' && n.text === 'YOUR VISITOR RECORD COULD NOT BE SAVED. PROGRESS MAY BE LOST.' && same(n.buttons, ['DISMISS']) && n.focus === null, n);
  const card = await page.evaluate(() => document.activeElement.className);
  await page.focus('#saveNotice button'); await page.keyboard.press('Enter');
  x.check('DISMISS by keyboard gives the focus back to the card that had it', /choice/.test(card) && await page.evaluate(() => /choice/.test(document.activeElement.className)));
  for (let i = 0; i < 3; i++) await take(page);
  x.check('dismissed, it does not return with every step; the last good record is untouched', !await notice(page) && same(await x.disk(), { [KEY]: ADV }) && await saving(page) === 'failing');
  await x.set('filler', null); await take(page); await shows(page, 'resumed'); await x.synced(page);
  const a = await notice(page); await x.shot(page, 'notice-again');
  x.check('with room again the next step is saved and only then is it said', a.role === 'status' && a.text === 'YOUR VISITOR RECORD IS BEING SAVED AGAIN.' && await saving(page) === 'saved', a);
  await page.waitForFunction(() => !document.getElementById('saveNotice'), null, { timeout: T });
  x.check('good news goes by itself', true);
  const s = await state(page); await go(page, x.site);
  x.check('a reload continues from the recovered record', same(await state(page), s));
  await x.fill(50); await take(page); await shows(page, 'failed');
  x.check('a new episode is announced again', true);
});
add('denied-native', async (x) => {
  const page = await x.tab(); await menuAt(page, x.denied);
  const denied = await page.evaluate(() => { try { return !window.localStorage; } catch (e) { return e.name; } });
  const m = await menu(page); await x.shot(page, 'status-unreadable');
  x.check('the browser itself denies storage; the menu does not call that an empty record', denied === 'SecurityError' && m.save === 'unreadable' && m.text === 'VISITOR RECORDS\nCANNOT BE REACHED.\n\nPRESS NEW GAME\nTO BEGIN YOUR VISIT.' && m.cont === 'true', { denied, m });
  await askAndPlay(x, page, {}, 'unreadable', 1);
}, { errors: /sandbox|SecurityError|denied/i });
const HOOK = {
  getFails: (K) => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (!window.__heal && k.indexOf(K) === 0) throw new DOMException('simulated', 'InvalidStateError'); return g.call(this, k); }; },
  getFailsOnce: (K) => { const g = Storage.prototype.getItem; let n = 0; Storage.prototype.getItem = function (k) { if (k === K && n++ === 0) throw new DOMException('simulated', 'InvalidStateError'); return g.call(this, k); }; },
  backupFails: () => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!window.__heal && /:(replaced|refused)$/.test(k)) throw new DOMException('simulated', 'QuotaExceededError'); return s.call(this, k, v); }; },
  backupLies: () => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { return s.call(this, k, !window.__heal && /:(replaced|refused)$/.test(k) && v.length > 1000 ? v.slice(0, -1) : v); }; },
  setFails: (K) => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!window.__heal && k === K) throw new DOMException('simulated', 'QuotaExceededError'); return s.call(this, k, v); }; },
  noGuard: () => { Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined }); }
};
const heal = (page) => () => page.evaluate(() => { window.__heal = true; });
for (const [name, hook, why, seedOf, presses] of [
  ['read-fails-simulated', 'getFails', 'unreadable', { [KEY]: ADV }, 1], ['backup-write-fails-simulated', 'backupFails', 'kept', { [KEY]: ADV, [REPLACED]: OLDER }, 2],
  ['backup-readback-differs-simulated', 'backupLies', 'kept', { [KEY]: ADV, [REPLACED]: '{"small":"older backup"}' }, 2], ['replacement-write-fails-simulated', 'setFails', 'kept', { [KEY]: ADV, [REPLACED]: OLDER }, 2],
  ['nothing-can-be-saved-simulated', 'setFails', 'nofile', {}, 1], ['no-coordination-simulated', 'noGuard', 'kept', { [KEY]: ADV }, 2]])
  add(name, async (x) => { await x.seed(seedOf); const page = await x.tab(); await page.addInitScript(HOOK[hook], KEY); await menuAt(page, x.site); await askAndPlay(x, page, seedOf, why, presses, heal(page)); });
add('read-fails-once-simulated', async (x) => {
  await x.seed({ [KEY]: ADV }); const page = await x.tab(); await page.addInitScript(HOOK.getFailsOnce, KEY); await menuAt(page, x.site);
  const m = await menu(page); await plate(page, 'newGame');
  await page.waitForFunction(() => document.getElementById('mainMenu').dataset.save === 'ok', null, { timeout: T });
  const now = await menu(page);
  x.check('a record found after an earlier read failure is not replaced: the menu shows it and the player decides again', m.save === 'unreadable' && now.focus === 'continue' && now.cont === 'false' && now.confirm === 'false' && same(await x.disk(), { [KEY]: ADV }), now);
  await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame'); await ready(page, ['true']); await settle(page);
  x.check('then the ordinary confirmation applies, with its backup', (await x.disk())[REPLACED] === ADV);
});
// New games --------------------------------------------------------------------------------------------
add('new-game-rotation', async (x) => {
  await x.seed({ [KEY]: ADV, [REPLACED]: OLDER, [REFUSED]: 'x' });
  const page = await x.tab(); await menuAt(page, x.site);
  await plate(page, 'newGame'); await confirms(page); await plate(page, 'continue');
  x.check('cancelled at the confirmation: nothing has changed', same(await x.disk(), { [KEY]: ADV, [REPLACED]: OLDER, [REFUSED]: 'x' }) && (await menu(page)).confirm === 'false');
  await page.dblclick('#mainMenu [data-plate=newGame]'); await confirms(page); await frames(page);
  x.check('a double click on NEW GAME only asks: it does not confirm itself', (await menu(page)).screen === 'status' && await page.evaluate(() => document.body.dataset.ready) === 'menu' && same(await x.disk(), { [KEY]: ADV, [REPLACED]: OLDER, [REFUSED]: 'x' }));
  await plate(page, 'newGame'); await ready(page, ['true']); await settle(page);
  const d = await x.disk(), first = await state(page);
  x.check('confirmed: one new visit, the old record whole in the backup, the older backup rotated out, :refused untouched', d[REPLACED] === ADV && d[REFUSED] === 'x' && read(d[KEY]).steps === 1 && read(d[KEY]).seed === first.seed);
  await take(page); await x.synced(page); const second = (await x.disk())[KEY];
  await menuAt(page, x.site); await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame'); await ready(page, ['true']); await settle(page);
  const e = await x.disk();
  x.check('a second confirmed NEW GAME rotates the one backup again; no further copies', e[REPLACED] === second && Object.keys(e).length === 3 && read(e[KEY]).seed !== first.seed);
});
add('interrupted-start', async (x) => {
  await x.seed({ [KEY]: ADV, 'cyoa-settings': PRINTER }); const page = await x.tab(); await menuAt(page, x.site);
  await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame');
  await page.waitForFunction(() => !!document.getElementById('printTransition'), null, { timeout: T });
  await menuAt(page, x.site);
  const d = await x.disk();
  x.check('reloaded while the opening printer runs: the new visit is on file and loadable, the old record in the backup', (await menu(page)).save === 'ok' && read(d[KEY]).steps === 1 && d[REPLACED] === ADV);
  await plate(page, 'continue'); await ready(page, ['true']); await settle(page);
  x.check('CONTINUE resumes the new visit at its first step', (await state(page)).steps === 1);
});
add('failed-preload', async (x) => {
  await x.seed({ [KEY]: ADV }); const page = await x.tab(); await menuAt(page, x.site);
  await page.evaluate(() => { window.CYOA_GAME.preloadChapter = () => Promise.reject(new Error('art did not load')); });
  await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame'); await ready(page, ['error']);
  x.check('NEW GAME whose opening cannot be shown replaces nothing', same(await x.disk(), { [KEY]: ADV }));
  x.srv.faults = [{ match: 'art/scenes/Ch8' }]; await menuAt(page, x.site); await plate(page, 'continue'); await ready(page, ['error']);
  x.check('CONTINUE whose scene cannot load writes nothing', same(await x.disk(), { [KEY]: ADV }));
}, { errors: /503|did not load|could not|failed|Error|image/i });
// Two tabs ----------------------------------------------------------------------------------------------
for (const [name, first] of [['two-tabs-older-writes', 0], ['two-tabs-other-order', 1]]) add(name, async (x) => {
  await x.seed({ [KEY]: ADV }); const tabs = [await x.tab(), await x.tab()];
  await go(tabs[0], x.site); await go(tabs[1], x.site);
  const newer = tabs[1 - first], older = tabs[first];
  await take(newer, 'reconsider'); for (let i = 0; i < 3; i++) await take(newer);
  await x.synced(newer); const kept = await x.disk(), s = await state(newer);
  await take(older, 'reconsider'); await shows(older, 'changed');
  const n = await notice(older); if (!first) await x.shot(older, 'notice-changed');
  x.note({ newerTabSteps: s.steps, olderTabSteps: (await state(older)).steps, onFileAfterwards: at((await x.disk())[KEY]) });
  x.check('the older tab cannot roll the record back; it is told, and offered the menu', same(await x.disk(), kept) && n.role === 'alert' && n.text === 'YOUR VISITOR RECORD HAS CHANGED SINCE THIS VISIT BEGAN. THIS VISIT IS NO LONGER BEING SAVED.' && same(n.buttons, ['RETURN TO MENU', 'KEEP PLAYING']), n);
  await older.click('#saveNotice button:nth-of-type(2)'); await take(older); await older.bringToFront(); await take(older);
  x.check('KEEP PLAYING goes on without saving for good, and is not told again', same(await x.disk(), kept) && await saving(older) === 'stale' && !await notice(older));
  await take(newer); await x.synced(newer);
  x.check('the newer tab goes on saving', await saving(newer) === 'saved' && !await notice(newer));
  await go(older, x.site);
  x.check('and the older tab, back through the menu, continues from the newest record', same(await state(older), await state(newer)));
});
add('two-tabs-same-moment', async (x) => {
  const wins = [0, 0], bad = [];
  for (let round = 0; round < 8; round++) {
    await x.seed({ [KEY]: ADV }); const a = await x.tab(), b = await x.tab();
    await go(a, x.site); await go(b, x.site); await take(a, 'reconsider').catch(() => {}); await x.synced(a);
    await go(b, x.site); // both now stand on the same record, at the same step
    const start = await state(a), cards = await a.evaluate(() => window.CYOA_GAME.ui.cards.map((c) => c.id)), when = Date.now() + 400;
    const act = (p, id) => p.evaluate(([id, when]) => new Promise((r) => { const g = window.CYOA_GAME; const f = () => { while (Date.now() < when) { /* both tabs act in the same millisecond */ } g.flow.choose(g.ui.cards.findIndex((c) => c.id === id)); r(); }; setTimeout(f, when - Date.now() - 20); }), [id, when]);
    await Promise.all([act(a, cards[0]), act(b, cards[1])]);
    await Promise.all([a, b].map((p) => p.waitForFunction(() => document.body.dataset.saving !== 'saved' || document.hidden !== undefined, null, { timeout: T })));
    await Promise.race([shows(a, 'changed'), shows(b, 'changed')]);
    const said = [await notice(a), await notice(b)].map((n) => n && n.kind), won = said[0] ? 1 : 0, s = [await state(a), await state(b)], file = read((await x.disk())[KEY]);
    wins[won]++;
    if (said.filter(Boolean).length !== 1 || s[0].steps !== s[1].steps || s[0].steps !== start.steps + 1 || same(s[0], s[1]) || !same(file, s[won])) bad.push({ round, said, steps: s.map((y) => y.steps), file: file && file.steps });
    await a.close(); await b.close();
  }
  x.note({ rounds: 8, wonBy: { firstTab: wins[0], secondTab: wins[1] } });
  x.check('eight rounds of two different choices at the same step and moment: exactly one is on file, whole, and only the other tab is told', !bad.length && wins[0] + wins[1] === 8, { bad, wins });
});
add('two-tabs-replaced-and-removed', async (x) => {
  await x.seed({ [KEY]: ADV }); const a = await x.tab(), b = await x.tab();
  await go(a, x.site); await menuAt(b, x.site); await plate(b, 'newGame'); await confirms(b); await plate(b, 'newGame'); await ready(b, ['true']); await settle(b); await x.synced(b);
  await shows(a, 'changed'); const kept = await x.disk();
  x.check('NEW GAME in another tab: this one says so before anything more is played (a storage event)', kept[REPLACED] === ADV);
  await a.click('#saveNotice button:nth-of-type(2)'); await take(a, 'reconsider');
  x.check('and does not write over the new visit', same(await x.disk(), kept));
  await a.close(); await take(b); await x.synced(b); await x.set(KEY, null); await shows(b, 'changed'); await take(b);
  x.check('a record removed from outside is not written back', !(KEY in await x.disk()));
  await b.click('#saveNotice button:nth-of-type(1)'); await ready(b, ['menu']); await settledMenu(b);
  x.check('RETURN TO MENU shows what is really there: no record', (await menu(b)).save === 'none');
});
add('tab-back-in-focus-simulated', async (x) => {
  await x.seed({ [KEY]: ADV }); const a = await x.tab(); await a.addInitScript(() => window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true));
  await go(a, x.site); const b = await x.tab(); await go(b, x.site); await take(b, 'reconsider'); await x.synced(b);
  x.check('with the storage event withheld the tab has not heard yet', !await notice(a));
  await a.evaluate(() => window.dispatchEvent(new Event('focus'))); await shows(a, 'changed');
  x.check('coming back to it is enough to be told', same(read((await x.disk())[KEY]), await state(b)));
});
add('menu-while-record-changes', async (x) => {
  await x.seed({ [KEY]: ADV }); const a = await x.tab(); await menuAt(a, x.site); await plate(a, 'newGame'); await confirms(a);
  await x.set(KEY, OLDER); await plate(a, 'newGame');
  await a.waitForFunction(() => document.getElementById('mainMenu').dataset.confirm === 'false', null, { timeout: T });
  await a.waitForFunction(() => document.querySelector('#mainMenu .menu-readout').dataset.typing === 'done', null, { timeout: T });
  const m = await menu(a); await x.shot(a, 'status-changed');
  x.check('a confirmation given for another record does not count: the menu says the record has changed and asks again', m.text === 'THE RECORD ON FILE\nHAS CHANGED.\n\nCONTINUE YOUR VISIT,\nOR BEGIN A NEW ONE.' && m.focus === 'continue' && same(await x.disk(), { [KEY]: OLDER }), m);
});
// Addresses ---------------------------------------------------------------------------------------------
add('public-addresses', async (x) => {
  const kv = { [KEY]: ADV, [REPLACED]: OLDER, [REFUSED]: 'x' }, page = await x.tab(), bad = [];
  const list = ['?new', '?new-game=0', '?new=1', '?%6eew', '?%6Eew=1', '?NEW', '?utm_campaign=x&new', '?newsletter=1', '?nomenu', '?nosave', '?seed=review', '?a=1&seed=x&nosave&nomenu&new', '?story=reception', '?qa', '?qa&story=reception', '?noprinter', '?nodeathpopups', '?deathproof', '?review', '#new', ''];
  for (const q of list) for (const base of [x.site, x.srv.base + '/site/']) {
    await x.seed(kv); await page.goto(base + q); await page.waitForFunction(() => /game\/index\.html/.test(location.pathname) && document.body && ['menu', 'true', 'error'].includes(document.body.dataset.ready), null, { timeout: T });
    const s = await page.evaluate(() => ({ ready: document.body.dataset.ready, story: document.body.dataset.story, dev: typeof window.CYOA_GAME.dev, debug: typeof window.CYOA_GAME.debug, popups: window.CYOA_GAME.endPresentation.enabled, printer: window.CYOA_GAME.settings.get('printer') }));
    if (s.ready !== 'menu' || s.story !== story.id || s.dev !== 'undefined' || s.debug !== 'undefined' || !s.popups || !same(await x.disk(), kv)) bad.push([base === x.site ? 'game' : 'root', q, s]);
  }
  x.check(list.length + ' addresses, at the game and at the root: always the menu of the released story, no hook, no switch, every record as it was', !bad.length, bad);
});
add('dev-switches', async (x) => {
  await x.seed({ [KEY]: ADV }); const page = await x.tab(), open = async (q) => { await page.goto(x.dev + q); await ready(page); };
  await open('?nomenu'); await settle(page); x.check('?nomenu loads the save', same(await state(page), read(ADV)));
  await open('?nosave&seed=qa'); await settle(page); await take(page); x.check('?nosave neither reads nor writes', (await state(page)).seed === 'qa' && same(await x.disk(), { [KEY]: ADV }));
  await open('?new'); await settle(page); x.check('?new keeps the save as NEW GAME does', (await x.disk())[REPLACED] === ADV);
  await x.seed({ [KEY]: ADV }); await x.fill(200000); await open('?new'); await settledMenu(page); await asks(page);
  x.check('?new without room for the backup opens the menu on the question and replaces nothing', (await menu(page)).ask === 'kept' && same(await x.disk(), { [KEY]: ADV }));
  await x.seed({ [KEY]: WRONG }); await x.fill(200000); await open('?nomenu'); await asks(page); x.check('nor does ?nomenu with an incompatible record', same(await x.disk(), { [KEY]: WRONG }));
  await x.seed({ [KEY]: ADV }); await open('?story=reception'); x.check('?story=reception is the fixture, and leaves the saved game alone', await page.evaluate(() => document.body.dataset.story) === 'reception' && same(await x.disk(), { [KEY]: ADV }));
  await open('?new-game=0'); x.check('?new-game=0 is no switch here either', await page.evaluate(() => document.body.dataset.ready) === 'menu' && same(await x.disk(), { [KEY]: ADV }));
}, { errors: /Saved game not loaded/ });
// The death popups' configuration ---------------------------------------------------------------------------
const retryRestores = async (x, page, kind) => {
  await page.waitForFunction(() => window.CYOA_GAME.endPresentation.isOpen(), null, { timeout: T });
  const want = Rules.restoreFrom(story, DEATH.r.state, DEATH.points, kind);
  await page.click('#endPresentation button:nth-of-type(' + (kind === 'retry' ? 1 : 2) + ')'); await settle(page); await x.synced(page);
  const s = await state(page);
  return same(s, JSON.parse(J(want.state))) && same(JSON.parse((await x.disk())[KEY]).points, JSON.parse(J(want.points)));
};
for (const [short, file] of [['end-presentations', 'end-presentations.review.js'], ['death-presentations', 'death-presentations.generated.js']]) {
  add('config-' + short + '-once', async (x) => {
    await x.seed({ [KEY]: LIVE }); x.srv.faults = [{ match: file, times: 1 }]; const page = await x.tab(); await go(page, x.site);
    x.check('one failed request at boot: asked for again, and the popups are on', x.srv.hits.length === 1 && await page.evaluate(() => window.CYOA_GAME.endPresentation.enabled));
    await take(page, 'cross_now');
    x.check('the death that follows has its popup; RETRY returns to exactly the state before it', await retryRestores(x, page, 'retry').catch((e) => String(e)) === true);
  }, { errors: /503|Loading failed/i });
  add('config-' + short + '-missing', async (x) => {
    await x.seed({ [KEY]: LIVE }); x.srv.faults = [{ match: file }]; const page = await x.tab(); await go(page, x.site);
    x.check('missing for good: CONTINUE still plays', await page.evaluate(() => window.CYOA_GAME.endPresentation.enabled) === false);
    await take(page, 'cross_now'); await x.synced(page);
    const p = JSON.parse((await x.disk())[KEY]).points;
    x.check('the record keeps its restore points through a step', !!p.retry && !!p.checkpoint && same(p.checkpoint, JSON.parse(LIVE).points.checkpoint), Object.keys(p || {}));
    await shows(page, 'recovery'); const n = await notice(page); if (short === 'end-presentations') await x.shot(page, 'notice-recovery');
    x.check('at the death it says the recovery options did not load, and offers a reload', n.text === 'RECOVERY OPTIONS COULD NOT BE LOADED. YOUR VISITOR RECORD IS KEPT. RELOAD BEFORE BEGINNING AGAIN.' && same(n.buttons, ['RELOAD', 'DISMISS']), n);
    x.srv.faults = []; await page.click('#saveNotice button'); await ready(page, ['menu']); await settledMenu(page); await plate(page, 'continue'); await ready(page, ['true']);
    x.check('the reload brings the popup back, and CHECKPOINT returns to the chapter as it was entered: items, flags and all', await retryRestores(x, page, 'checkpoint').catch((e) => String(e)) === true);
  }, { errors: /503|Loading failed/i });
}
add('config-back-by-the-ending', async (x) => {
  await x.seed({ [KEY]: DEAD }); x.srv.faults = [{ match: 'end-presentations.review.js', times: 3 }]; const page = await x.tab(); await menuAt(page, x.site); await plate(page, 'continue'); await ready(page, ['true']);
  x.check('missing at boot, there again by the time a death is on the stage: the popup opens after all', await retryRestores(x, page, 'retry').catch((e) => String(e)) === true);
}, { errors: /503|Loading failed/i });
// The shortest way from the opening to a death with both restore points, found with the game's own rules, for a visit whose
// seed the browser's random numbers are made to give (the public site takes no ?seed=).
function wayToADeath(seed) {
  const b = Rules.begin(story, { seed }), q = [{ s: b.state, p: Rules.trackPoints(story, null, null, null, b), path: [] }], seen = new Set();
  for (let c; (c = q.shift());) for (const k of Rules.view(story, c.s).cards) {
    let r; try { r = Rules.step(story, c.s, { choice: k.id }); } catch (e) { continue; }
    const p = Rules.trackPoints(story, c.p, c.s, { choice: k.id }, r), path = c.path.concat(k.id), s = r.state;
    if (story.chapters[s.chapter].nodes[s.node].end) { const why = Rules.endCause(story, s); if (['retry', 'checkpoint'].every((w) => Rules.canRestore(story, s, p, w, why))) return { path, s, p }; }
    const key = s.node + J(s.flags) + s.inventory.join(); if (!seen.has(key)) { seen.add(key); q.push({ s, p, path }); }
  }
}
add('unsaved-death', async (x) => {
  await x.seed({ [KEY]: ADV }); await x.fill(200000); const page = await x.tab(), way = wayToADeath('qa0');
  await page.addInitScript(() => { const r = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = (a) => { r(a); if (a instanceof Uint32Array && a.length === 2) { a[0] = 946; a[1] = 0; } return a; }; });
  await menuAt(page, x.site); await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame'); await asks(page); await page.click('[data-answer=unsaved]'); await ready(page, ['true']); await settle(page);
  await x.set('filler', null);
  for (const id of way.path) await take(page, id);
  const popup = () => page.waitForFunction(() => window.CYOA_GAME.endPresentation.isOpen(), null, { timeout: T }).then(() => page.evaluate(() => Array.from(document.querySelectorAll('#endPresentation button')).map((b) => b.dataset.label + ':' + b.dataset.available)));
  const had = await popup();
  x.check('an unsaved visit played across a chapter to a death (' + way.path.length + ' steps): RETRY and CHECKPOINT work, EXIT is not offered (there is nothing to come back to)', same(await state(page), way.s) && same(had, ['RETRY:true', 'CHECKPOINT:true', 'EXIT:false']), had);
  const to = (kind) => Rules.restoreFrom(story, way.s, way.p, kind).state;
  await page.click('#endPresentation button:nth-of-type(1)'); await settle(page);
  const retried = same(await state(page), to('retry')); const last = way.path[way.path.length - 1];
  await take(page, last).catch(() => {}); const again = await page.evaluate(() => window.CYOA_GAME.endPresentation.isOpen());
  if (again) { await page.click('#endPresentation button:nth-of-type(2)'); await settle(page); }
  const s = await state(page); await take(page);
  x.check('RETRY and CHECKPOINT go where they should', retried && (!again || (s.chapter === way.s.chapter && s.node === to('checkpoint').node && same(s.inventory, to('checkpoint').inventory))), { retried, again, node: s.node });
  x.check('through all of it, with free storage, not one byte on file has changed; it is still unsaved', same(await x.disk(), { [KEY]: ADV }) && await saving(page) === 'unsaved');
  await go(page, x.site); x.check('and a reload finds the kept record', same(await state(page), read(ADV)));
});
add('death-exit', async (x) => {
  await x.seed({ [KEY]: DEAD }); const page = await x.tab(); await menuAt(page, x.site); await plate(page, 'continue'); await ready(page, ['true']); await settle(page);
  const b = () => page.evaluate(() => Array.from(document.querySelectorAll('#endPresentation button')).map((b) => b.dataset.label + ':' + b.dataset.available));
  x.check('RETRY, CHECKPOINT and EXIT on a saved death', same(await b(), ['RETRY:true', 'CHECKPOINT:true', 'EXIT:true']), await b());
  await page.click('#endPresentation button:nth-of-type(3)'); await ready(page, ['menu']); await settledMenu(page);
  x.check('EXIT goes to the menu, the record byte for byte as it was', (await menu(page)).save === 'ok' && same(await x.disk(), { [KEY]: DEAD }));
});
// Beginning again -----------------------------------------------------------------------------------------
for (const e of ENDINGS) {
  add('begin-again-' + e.node, async (x) => {
    const S = step(e.id), done = save(S.r.state, S.points); await x.seed({ [KEY]: done, [REPLACED]: OLDER });
    const page = await x.tab(); await go(page, x.site); await take(page); await x.synced(page);
    const d = await x.disk(), s = await state(page), want = Rules.step(story, read(done), { choice: Rules.view(story, read(done)).cards[0].id }).state;
    x.check('BEGIN AGAIN: exactly the new playthrough the rules begin; the finished one whole in the backup', same(s, JSON.parse(J(want))) && d[REPLACED] === done && await saving(page) === 'saved', { node: s.node, steps: s.steps });
  });
  add('begin-again-quota-' + e.node, async (x) => {
    const S = step(e.id), done = save(S.r.state, S.points); await x.seed({ [KEY]: done }); await x.fill(1000);
    const page = await x.tab(); await go(page, x.site); const again = () => page.evaluate(() => window.CYOA_GAME.flow.choose(0));
    await again(); await shows(page, 'kept'); const n = await notice(page); if (e === ENDINGS[0]) await x.shot(page, 'begin-again-kept');
    x.check('no room to keep the finished record: the ending stays and the plate asks, NO focused', (await state(page)).node === e.node && n.text === ASKED.kept && n.focus === 'NO: GO BACK' && same(n.buttons, ['NO: GO BACK', 'YES: BEGIN UNSAVED']) && same(await x.disk(), { [KEY]: done }), n);
    await page.keyboard.press('Escape');
    const back = await page.evaluate(() => [!!document.getElementById('saveNotice'), document.body.dataset.phase, document.activeElement.dataset.index]);
    x.check('Escape is NO: the ending and its card again', same(back, [false, 'choosing', '0']), back);
    await again(); await shows(page, 'kept'); await again(); await shows(page, 'kept');
    x.check('pressing BEGIN AGAIN again is not an answer', (await state(page)).node === e.node && same(await x.disk(), { [KEY]: done }));
    await page.click('#saveNotice button:nth-of-type(2)'); await page.waitForFunction((n) => window.CYOA_GAME.state.node !== n, e.node, { timeout: T }); await settle(page);
    await x.set('filler', null); await take(page); await take(page);
    x.check('YES begins again unsaved, for good, with the finished record on file', await saving(page) === 'unsaved' && same(await x.disk(), { [KEY]: done }) && !await notice(page));
  });
}
add('hold-while-saving-fails', async (x) => {
  const e = ENDINGS[0], S = START[e.id]; await x.seed({ [KEY]: S.save }); await x.fill(20);
  const page = await x.tab(); await go(page, x.site);
  await page.evaluate(() => { const l = window.__log = []; const look = () => { const n = document.getElementById('saveNotice'), p = document.body.dataset.phase, v = n && n.style.visibility !== 'hidden' ? n.dataset.kind : null, last = l[l.length - 1]; if (!last || last[1] !== p || last[2] !== v) l.push([performance.now(), p, v]); requestAnimationFrame(look); }; look(); });
  await page.evaluate((id) => { const g = window.CYOA_GAME; g.flow.choose(g.ui.cards.findIndex((c) => c.id === id)); }, S.next.choice);
  await shows(page, 'failed'); const log = await page.evaluate(() => window.__log), h = log.findIndex((r) => r[1] === 'holding'), held = h < 0 ? 0 : log.find((r, i) => i > h && r[1] !== 'holding')[0] - log[h][0];
  x.note({ holdMs: Math.round(held) });
  x.check('the six-second silence is kept (' + Math.round(held) + ' ms) and nothing appears over it: the notice waits until the ending is told', held >= 5950 && held < 6500 && log.filter((r) => r[2]).every((r) => r[1] === 'choosing') && same(await x.disk(), { [KEY]: S.save }), log);
});
// Records written by the builds before this one -------------------------------------------------------------
add('earlier-builds', async (x) => {
  const F = path.join(__dirname, 'fixtures'), page = await x.tab(), bad = []; let n = 0;
  for (const dir of fs.readdirSync(F).filter((d) => /save_compat$/.test(d)).sort()) {
    const D = path.join(F, dir), gz = fs.readdirSync(D).find((f) => /\.gz$/.test(f)); let saves = {};
    if (gz) saves = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(D, gz))));
    else for (const f of fs.readdirSync(D).filter((f) => /\.json$/.test(f) && f !== 'index.json')) { const t = fs.readFileSync(path.join(D, f), 'utf8'), o = JSON.parse(t); saves[f] = typeof o === 'string' ? o : o.save || t; }
    const id = Object.keys(saves).filter((k) => { const s = read(saves[k]); return s && !Rules.view(story, s).end; }).pop(); if (!id) continue;
    const raw = typeof saves[id] === 'string' ? saves[id] : J(saves[id]), want = read(raw); n++;
    await x.seed({ [KEY]: raw }); await menuAt(page, x.site); const untouched = same(await x.disk(), { [KEY]: raw });
    await plate(page, 'continue'); await ready(page, ['true', 'error']); await settle(page); const s = await state(page), quiet = same(await x.disk(), { [KEY]: raw });
    await take(page); await x.synced(page); const after = await state(page); await go(page, x.site); const again = await state(page);
    await x.seed({ [KEY]: raw }); await menuAt(page, x.site); await plate(page, 'newGame'); await confirms(page); await plate(page, 'newGame'); await ready(page, ['true']); await settle(page);
    const kept = (await x.disk())[REPLACED] === raw;
    if (!untouched || !quiet || !same(s, JSON.parse(J(want))) || !same(after, again) || after.steps !== want.steps + 1 || !kept) bad.push({ dir, id, untouched, quiet, loaded: same(s, JSON.parse(J(want))), again: same(after, again), kept });
  }
  x.note({ fixtureSetsTried: n });
  x.check(n + ' records from earlier builds, one per kept set: read without a write, CONTINUE restores them, the next step is saved and reloaded, and NEW GAME keeps their exact bytes', n >= 7 && !bad.length, bad);
});

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const t0 = Date.now(), workers = Number(process.env.WORKERS) || 4;
  for (const name of BROWSERS) {
    const browser = await pw[name].launch(name === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } });
    const todo = cases.filter((c) => ONLY.test(c.name)); let i = 0;
    await Promise.all(Array.from({ length: workers }, async () => { while (i < todo.length) await run(browser, name, todo[i++]); }));
    await browser.close();
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  const failed = results.filter((r) => !r.ok);
  fs.writeFileSync(path.join(HERE, 'save_integrity_qa_results.json'), J({ total: results.length, passed: results.length - failed.length, failed: failed.length, content: story.version, browsers: BROWSERS, notes, results }, null, 2) + '\n');
  console.log('Save integrity: ' + (results.length - failed.length) + '/' + results.length + ' checks in ' + BROWSERS.join(' + ') + (failed.length ? ' FAILED' : ' passed') + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)' + (process.env.SAVE_QA_SITE ? ' AGAINST ANOTHER BUILD: ' + SITE : ''));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
