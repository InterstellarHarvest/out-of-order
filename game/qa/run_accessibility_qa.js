#!/usr/bin/env node
// Text for assistive technology, and the keyboard, in the real game (docs/128; final release register FR10 and FR67),
// Chromium and Firefox. No screen reader is run: this looks at the accessibility tree (Chromium's own; for Firefox
// Playwright's reading of roles, names and text, as its own cannot be asked for here), the real text in the page, the keyboard and the focus.
//   NODE_PATH="$(npm root -g)" node game/qa/run_accessibility_qa.js [part of a case name ...]
//   QA_BROWSERS=firefox   one browser      SHOTS=1   also write game/qa/accessibility_screenshots/ (not committed)
//   GAME_ROOT=<checkout>  the same cases against another copy of the game (to see them fail on an earlier one)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const HERE = path.resolve(__dirname, '../..'), ROOT = path.resolve(process.env.GAME_ROOT || HERE);
const pw = require('playwright');
const box = {}; box.window = box;
vm.runInNewContext(fs.readFileSync(path.join(HERE, 'game/content/story.generated.js'), 'utf8'), box);
vm.runInNewContext(fs.readFileSync(path.join(HERE, 'game/content/death-presentations.generated.js'), 'utf8'), box);
const story = box.CYOA_STORY, KEY = 'cyoa-save:' + story.id, Rules = require('../js/rules.js');
const START = Object.fromEntries(require('../../tools/review/review-starts.js').load().starts.map((s) => [s.id, s]));
const OUT = path.join(__dirname, 'accessibility_screenshots'), T = 15000;
const viewOf = (id) => { const m = Rules.migrate(story, START[id].save); return m.ok ? Rules.view(story, m.state) : null; };
const J = JSON.stringify, flat = (t) => String(t).replace(/\s+/g, ' ').trim();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(ROOT, p);
  if (p === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><title>blank</title>'); }
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
});

const phase = (page, p) => page.waitForFunction((p) => document.body.dataset.phase === p, p, { timeout: T });
const active = (page) => page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'body' : a.id || a.dataset.plate || a.dataset.setting || a.dataset.answer || (a.dataset.item && 'item:' + a.dataset.item) || (a.classList.contains('choice') ? (a.classList.contains('locked') ? 'locked' : 'card' + a.dataset.index) : a.className); });
const inMenu = (page) => page.evaluate(() => { const a = document.activeElement; return a === document.body || a === document.documentElement || document.getElementById('mainMenu').contains(a); });
const menuLit = (page) => page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return document.body.dataset.ready === 'menu' && m && m.dataset.lower === 'ready'; }, null, { timeout: T });
const said = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel + ' .visually-hidden p')).map((p) => p.textContent), sel);
// The browser's own tree, flattened: [{ role, name, description ... }].
async function tree(page) {
  const out = [];
  if (page.browserName === 'chromium') {
    const c = await page.context().newCDPSession(page), t = (await c.send('Accessibility.getFullAXTree')).nodes; await c.detach();
    return t.filter((n) => !n.ignored).map((n) => ({ role: n.role && n.role.value, name: (n.name && n.name.value) || '', description: (n.description && n.description.value) || '' }));
  }
  // Firefox's own tree cannot be asked for here: this is Playwright's reading of the page's roles, names and text instead.
  for (const l of (await page.locator('body').ariaSnapshot()).split('\n')) {
    const m = /^\s*- (?:'?)([a-z]+)(?: ("(?:[^"\\]|\\.)*"))?[^:"]*(?::\s*(.*?))?(?:'?)$/.exec(l); if (!m) continue;
    const un = (t) => { try { return JSON.parse(t); } catch (e) { return t; } };
    if (m[1] !== 'text') out.push({ role: m[1], name: m[2] ? un(m[2]) : '', description: '' });
    if (m[3]) out.push({ role: 'text', name: un(m[3]), description: '' });
  }
  return out;
}
// Nothing of the game can be reached or read behind what covers it. Playwright's reading does not know `inert`, so for
// Firefox the attribute itself is looked at.
const hidden = (page, t, names, cover) => page.browserName === 'chromium' ? !t.some((n) => names.test(n.name)) : page.evaluate((c) => Array.from(document.getElementById('stage').children).every((n) => n.inert === (n.id !== c)), cover);
const treeText = (t) => flat(t.filter((n) => /^(StaticText|text leaf|statictext|text)$/i.test(n.role)).map((n) => n.name).join(' '));
async function same(x, page, clip, change) { // how many pixels of `clip` a change of focus alters
  const a = (await page.screenshot({ clip })).toString('base64'); await change(); await page.waitForTimeout(150);
  const b = (await page.screenshot({ clip })).toString('base64');
  return x.blank.evaluate(async ([a, b]) => {
    const px = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const p = await px(a), q = await px(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) n++; return n;
  }, [a, b]);
}
const clipOf = async (page, sel, pad) => { const b = await page.locator(sel).boundingBox(); return { x: Math.floor(b.x - pad), y: Math.floor(b.y - pad), width: Math.ceil(b.width + 2 * pad), height: Math.ceil(b.height + 2 * pad) }; };
const go = (page, q) => page.goto(page.base + '/game/index.html' + (q || ''), { waitUntil: 'commit' });
async function at(x, page, id, q) { // straight to a review start, its choices on show
  await x.put(START[id].save); await go(page, '?nomenu&noprinter' + (q || '')); await phase(page, 'choosing'); await page.waitForTimeout(300);
}
const skipTo = async (page) => { for (const end = Date.now() + 30000; Date.now() < end;) { const p = await page.evaluate(() => { const g = window.CYOA_GAME, b = document.body.dataset; if (g.endPresentation.isOpen()) return 'popup'; if (b.phase === 'typing') g.flow.skip(); if (b.phase !== 'choosing') return ''; if (g.ui.cards.length === 1 && g.ui.cards[0].id === '__continue') { g.flow.choose(0); return ''; } return 'choosing'; }); if (p) return p; await page.waitForTimeout(40); } throw new Error('not settled'); };
const choose = (page, id) => page.evaluate((id) => { const g = window.CYOA_GAME; g.flow.choose(g.ui.cards.findIndex((c) => c.id === id)); }, id);
const shownB = (page) => page.evaluate(() => window.CYOA_GAME.surfaces.info().b.paras);
// Every change to the page's real narration, with the phase it came in.
const record = (page, sel) => page.evaluate((sel) => {
  window.__log = []; const t0 = performance.now();
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 3 && n.textContent) window.__log.push({ t: Math.round(performance.now() - t0), phase: document.body.dataset.phase, text: n.textContent }); }))).observe(document.querySelector(sel), { childList: true, subtree: true });
}, sel);

const cases = [];
const add = (name, fn, opts) => cases.push(Object.assign({ name, fn, size: [1920, 1080] }, opts));

add('opening-typed', async (x, page) => {
  await go(page, '?new&nosave&noprinter&seed=1'); await page.waitForSelector('#narration', { state: 'attached', timeout: T }); await record(page, '#narration'); await phase(page, 'choosing');
  const paras = await shownB(page), have = await said(page, '#narration'), log = await page.evaluate(() => window.__log), t = await tree(page);
  x.check('the whole opening is real text in order, the six seconds of applause included', paras.length > 1 && J(have) === J(paras) && /six seconds/i.test(have.join(' ')), have);
  x.check('each paragraph came once, whole, as its typing ended: no letters, no repeats', J(log.map((l) => l.text)) === J(paras) && log.every((l, i) => !i || l.t > log[i - 1].t), log);
  x.check('it is a polite log called Narration, and the pointer finds the same surface as before', await page.evaluate(() => { const n = document.getElementById('narration'), r = n.getBoundingClientRect(); return n.getAttribute('role') === 'log' && n.getAttribute('aria-live') === 'polite' && n.getAttribute('aria-label') === 'Narration' && document.elementFromPoint(r.x + 50, r.y + 50) === n; }));
  if (t) { x.check('the browser\'s accessibility tree has every paragraph, once', paras.every((p) => treeText(t).split(flat(p)).length === 2), treeText(t).slice(0, 300)); x.keep('opening tree', t.filter((n) => n.role && n.name && !/InlineTextBox/.test(n.role)).slice(0, 24)); }
  await page.waitForTimeout(600); x.check('and nothing more is said afterwards', await page.evaluate((n) => window.__log.length === n, log.length));
});
add('opening-skipped', async (x, page) => {
  await go(page, '?new&nosave&noprinter&seed=1'); await phase(page, 'typing');
  const early = await said(page, '#narration'); await page.waitForTimeout(200); await page.keyboard.press('Enter'); await phase(page, 'choosing');
  x.check('typing skipped: the whole passage is there; before that, nothing not yet typed was', J(await said(page, '#narration')) === J(await shownB(page)) && early.length < 2, early);
});
add('result-and-scene', async (x, page) => {
  await at(x, page, 'ch6-fatal-pudding'); const before = await shownB(page);
  x.check('a loaded game: the text already on show can be read back, and is not announced', J(await said(page, '#narration')) === J(before) && before.length > 0 && await page.getAttribute('#narration', 'aria-live') === 'off', before);
  await x.put(START['ch9-clock-disputed'].save); await go(page, '?nomenu&noprinter'); await phase(page, 'choosing');
  await choose(page, START['ch9-clock-disputed'].next.choice); await page.waitForTimeout(700); await skipTo(page);
  x.check('after a step: exactly the paragraphs drawn now, nothing left of another scene', J(await said(page, '#narration')) === J(await shownB(page)) && (await shownB(page)).length > 0, await said(page, '#narration'));
});
add('dialogue', async (x, page) => {
  // A conversation in which the player says something and is answered in the same place.
  let id, words; for (const k of Object.keys(START)) { const m = Rules.migrate(story, START[k].save), v = m.ok && Rules.view(story, m.state); if (!v || v.mode !== 'dialogue') continue; const c = v.cards.find((c) => { if (c.kind !== 'spoken') return false; const w = Rules.view(story, Rules.step(story, m.state, { choice: c.id }).state); return w.mode === 'dialogue' && w.scene === v.scene && w.history.dialogue.length > v.history.dialogue.length; }); if (c) { id = k; words = c.id; break; } }
  await at(x, page, id); await choose(page, words); await page.waitForTimeout(700); await skipTo(page);
  const have = await said(page, '#speechText'), parts = await page.evaluate(() => window.CYOA_GAME.ui.speech.parts.filter((p) => p.role !== 'labels').map((p) => p.text)), mode = await page.evaluate(() => document.body.dataset.mode);
  x.check('every line of the conversation, in order, with who says it', mode === 'dialogue' && have.length === parts.length && have.every((h, i) => h.endsWith(parts[i])) && have.some((h) => h.startsWith('YOU: ')) && have.some((h) => /^(?!YOU)[A-Z][^:]{2,40}: /i.test(h)), { have, words });
  x.check('the narration surface is not exposed beside it', await page.evaluate(() => { const n = document.getElementById('narrativeLayer'); return !n || n.style.display === 'none'; }));
});
add('close-up', async (x, page) => {
  const id = Object.keys(START).map((k) => [k, viewOf(k)]).filter(([, v]) => v && v.mode === 'focus' && !v.scenePickup).map(([k, v]) => [k, v.history.focus.length]).sort((a, b) => b[1] - a[1])[0][0];
  await at(x, page, id); const a = await page.evaluate(() => window.CYOA_GAME.surfaces.info().a.paras);
  x.check('a close-up (' + id + '): its whole description, earlier pages included', a.length > 0 && J((await said(page, '#focusDescription')).map(flat)) === J(a.map(flat)), await said(page, '#focusDescription'));
  const r = await page.evaluate(() => {
    const s = window.CYOA_GAME.surfaces, read = () => Array.from(document.querySelectorAll('#focusDescription .visually-hidden p')).map((p) => p.textContent).join(' ');
    s.setA([]); s.appendA(['ALPHA ' + 'word '.repeat(400) + 'OMEGA.', 'LAST PARAGRAPH.']); const typing = read(); s.finish(); const one = read(), more = s.hasMoreA(); let n = 1; while (s.hasMoreA()) { s.nextPageA(); s.finish(); n++; } return { typing, one: [/ALPHA/.test(one), /OMEGA/.test(one)], more, n, all: read() };
  });
  x.check('a description of several pages: a page not yet turned to is not in the text; every page read stays', r.more && r.n > 1 && r.typing === '' && r.one[0] && !r.one[1] && /^ALPHA .* OMEGA\. LAST PARAGRAPH\.$/.test(r.all), { ...r, all: r.all.length });
});

async function round(page, key, n) { const out = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); out.push([await active(page), await inMenu(page)]); } return out; }
const MENU = async (x, page, save) => {
  if (save) await x.put(save); await go(page); await menuLit(page);
  const first = await active(page), fwd = await round(page, 'Tab', 24); await page.click('#mainMenu', { position: { x: 5, y: 5 } }); await page.evaluate((k) => document.querySelector('[data-plate="' + k + '"]').focus(), first); const back = await round(page, 'Shift+Tab', 24);
  x.check((save ? 'CONTINUE offered' : 'no saved game') + ': the focus starts on ' + (save ? 'CONTINUE' : 'NEW GAME') + '; Tab and Shift+Tab reach the menu\'s own controls and nothing under it', first === (save ? 'continue' : 'newGame') && fwd.concat(back).every((f) => f[1]) && ['newGame', 'settings', 'credits'].concat(save ? 'continue' : []).every((k) => fwd.concat(back).some((f) => f[0] === k)), { first, fwd: fwd.map((f) => f[0]).join(' '), back: back.map((f) => f[0]).join(' ') });
  x.keep('menu traversal' + (save ? ', saved game' : ', no saved game'), { Tab: fwd.map((f) => f[0]).join(' '), 'Shift+Tab': back.map((f) => f[0]).join(' ') });
};
add('menu-tab', async (x, page) => {
  await MENU(x, page, null); await MENU(x, page, START['ch6-fatal-pudding'].save);
  const t = await tree(page); if (t) x.check('and the accessibility tree has none of the game\'s controls behind the menu', await hidden(page, t, /^(NOTES|FILES|Empty slot|Next inventory item)$/, 'mainMenu') && t.some((n) => n.name === 'New game'));
  await page.evaluate(() => { for (const id of ['util-1', 'util-2']) { const b = document.getElementById(id); b.focus(); for (const type of ['keydown', 'keyup']) b.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true })); } });
  x.check('NOTES and FILES set off behind the menu do nothing, and throw nothing', !x.errors.length && await page.evaluate(() => !window.CYOA_GAME.ui.overlay && !document.activeElement.id.startsWith('util')), x.errors);
});
add('menu-screens', async (x, page) => {
  await x.put(START['ch6-fatal-pudding'].save); await go(page); await menuLit(page);
  await page.focus('[data-plate=newGame]'); await page.keyboard.press('Enter'); const c = await page.getAttribute('#mainMenu', 'data-confirm'); await page.keyboard.press('Escape');
  x.check('NEW GAME asks before replacing; Escape cancels, nothing is changed', c === 'true' && await page.getAttribute('#mainMenu', 'data-confirm') === 'false' && await inMenu(page) && await x.disk() === START['ch6-fatal-pudding'].save, await active(page));
  await page.focus('[data-plate=settings]'); await page.keyboard.press('Enter'); const s = (await round(page, 'Tab', 8)).concat(await round(page, 'Shift+Tab', 8)); await page.focus('[data-setting=printer]'); await page.keyboard.press('Escape');
  x.check('SETTINGS: its switches are reached, nothing behind; Escape goes back to SETTINGS', s.every((f) => f[1]) && ['printer', 'motion'].every((k) => s.some((f) => f[0] === k)) && await active(page) === 'settings', s);
  await page.focus('[data-plate=credits]'); await page.keyboard.press('Enter'); const p = await page.evaluate(() => document.querySelector('#mainMenu .visually-hidden').textContent); await page.keyboard.press('Escape');
  x.check('CREDITS: its page is spoken; Escape leaves the focus on the light', /^Credits, page 1/.test(p) && await active(page) === 'credits', p);
  await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('simulated', 'QuotaExceededError'); }; });
  await page.focus('[data-plate=newGame]'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.waitForSelector('#mainMenu[data-screen=asking]', { timeout: T });
  const a = await active(page), q = (await round(page, 'Tab', 8)).concat(await round(page, 'Shift+Tab', 8)); await page.keyboard.press('Escape');
  x.check('the question before an unsaved visit: NO has the focus, nothing behind is reached, Escape goes back', a === 'stay' && q.every((f) => f[1]) && q.some((f) => f[0] === 'unsaved') && await active(page) === 'continue' && await x.disk() === START['ch6-fatal-pudding'].save, { a, q });
});
add('menu-closes', async (x, page) => {
  await x.put(START['ch6-fatal-pudding'].save, { printer: 'off', motion: 'reduced' }); await go(page); await menuLit(page); await page.keyboard.press('Enter'); await phase(page, 'choosing'); await page.waitForTimeout(300);
  x.check('CONTINUE: the menu is gone, the stage is live again, the first choice has the focus', await page.evaluate(() => !document.getElementById('mainMenu') && !Array.from(document.getElementById('stage').children).some((n) => n.inert)) && await active(page) === 'card0', await active(page));
});
add('printer', async (x, page) => {
  await x.put(null, { printer: 'on', motion: 'system' }); await go(page); await menuLit(page); await page.focus('[data-plate=newGame]'); await page.keyboard.press('Enter'); await page.waitForSelector('#printTransition', { timeout: T }); await page.waitForFunction(() => !document.getElementById('mainMenu'), null, { timeout: T });
  const f = []; for (const k of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(k); f.push(await active(page)); }
  x.check('the menu closes under the printer, and the stage stays out of reach until the printer has gone too', f.every((a) => a === 'printTransition' || a === 'body') && await page.evaluate(() => Array.from(document.getElementById('stage').children).every((n) => n.inert === (n.id !== 'printTransition'))), f);
  await page.keyboard.press('Escape'); await page.waitForSelector('#printTransition', { state: 'detached', timeout: T });
  x.check('then nothing is inert, and the focus is on the story', await page.evaluate(() => !Array.from(document.getElementById('stage').children).some((n) => n.inert)) && await active(page) === 'narration', await active(page));
}, { motion: true });

const CREDITS = async (x, page) => {
  await go(page); await menuLit(page); const clip = await clipOf(page, '[data-plate=credits]', 30); await page.focus('[data-plate=settings]'); await x.shot(page, 'credits-before', clip);
  const n = await same(x, page, clip, () => page.keyboard.press('Tab')); x.check('the Credits light, reached with Tab, is plainly marked (' + n + ' pixels)', n > 150 && await active(page) === 'credits'); await x.shot(page, 'credits-after', clip);
  await page.evaluate(() => document.activeElement.blur()); await page.mouse.click(clip.x + 30, clip.y + 30);
  const m = await page.evaluate(() => { const b = document.querySelector('[data-plate=credits]'); return b.matches(':focus-visible') ? 'marked' : getComputedStyle(b).backgroundImage; }); x.check('a mouse press marks nothing', m === 'none', m);
};
add('credits-focus', CREDITS); add('credits-focus-small', CREDITS, { size: [1366, 768] });
const POPUP = async (x, page) => {
  await at(x, page, 'ch6-fatal-pudding'); await choose(page, START['ch6-fatal-pudding'].next.choice); await skipTo(page); await page.waitForTimeout(200);
  const e = await page.evaluate(() => { const id = document.getElementById('endPresentation').dataset.entry; const e = window.CYOA_GAME.endPresentation.entries().find((k) => k.id === id); return { title: e.title, subtitle: e.subtitle, body: e.body, status: document.getElementById('endPresentation').getAttribute('role') }; });
  const texts = [e.subtitle].concat(e.body).filter(Boolean);
  x.check('the popup is a dialog named by its title, with its subtitle and whole message as approved', await page.evaluate(() => { const r = document.getElementById('endPresentation'); const n = document.getElementById(r.getAttribute('aria-labelledby')); return n.getAttribute('aria-hidden') !== 'true' && n.textContent; }) === e.title && J(await said(page, '#endPresentation')) === J(texts), e);
  const t = await tree(page), d = t && t.find((n) => n.role === 'dialog'); if (t) { x.check('the accessibility tree has the name and the message, and nothing under the popup', !!d && d.name === e.title && texts.every((p) => treeText(t).includes(flat(p))) && await hidden(page, t, /^(NOTES|FILES|BEGIN AGAIN)$/, 'endPresentation'), d); x.keep('popup tree', t.filter((n) => n.name && n.role !== 'InlineTextBox')); }
  const seen = []; for (let i = 0; i < 3; i++) { const clip = await clipOf(page, '#endControl' + i, 6); if (!i) await x.shot(page, 'popup-before', { ...clip, width: clip.width * 3 }); seen.push(await same(x, page, clip, () => page.keyboard.press('Tab'))); if (!i) await x.shot(page, 'popup-after', { ...clip, width: clip.width * 3 }); }
  x.check('RETRY, CHECKPOINT and EXIT each show the focus (' + seen.join(', ') + ' pixels)', seen.every((n) => n > 300) && await active(page) === 'endControl2');
  await page.keyboard.press('Tab'); const names = await page.evaluate(() => [0, 1, 2].map((i) => { const b = document.getElementById('endControl' + i); return [b.getAttribute('aria-label'), b.getAttribute('aria-disabled'), b.dataset.available]; }));
  x.check('Tab stays inside; each button\'s name says whether it can be used', await active(page) === 'endControl0' && names.every((n) => (n[1] === 'false') === (n[2] === 'true') && (n[2] === 'true' || /: unavailable\. /.test(n[0]))), names);
  await page.keyboard.press('Enter'); await page.waitForFunction(() => !window.CYOA_GAME.endPresentation.isOpen(), null, { timeout: T }); await skipTo(page); await page.waitForTimeout(400);
  x.check('RETRY: the stage is live again and the first choice has the focus', await active(page) === 'card0' && await page.evaluate(() => !Array.from(document.getElementById('stage').children).some((n) => n.inert)), await active(page));
};
add('popup', POPUP); add('popup-small', POPUP, { size: [1366, 768] });
add('popup-unavailable', async (x, page) => {
  await x.put(null); await page.goto(page.base + '/blank'); await at(x, page, 'ch6-fatal-pudding', '&nosave'.replace('&nosave', '')); await page.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('simulated', 'QuotaExceededError'); }; });
  await choose(page, START['ch6-fatal-pudding'].next.choice); await skipTo(page); await page.waitForTimeout(200); const l = await page.getAttribute('#endControl2', 'aria-label'); await page.focus('#endControl2'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  const why = await page.evaluate(() => { const n = document.getElementById('endNotice'), s = n.querySelector('.visually-hidden'); return [n.getAttribute('role'), s && s.textContent]; });
  x.check('EXIT while nothing can be saved: named unavailable, and pressing it says why as real text', /^EXIT: unavailable\. /.test(l) && why[0] === 'status' && !!why[1] && l.endsWith(why[1]), { l, why });
});

add('inventory', async (x, page) => {
  const id = 'ch6-show-park-maintenance-cloth-wc-compromise'; await at(x, page, id); const inv = await page.evaluate(() => window.CYOA_GAME.state.inventory.map((i) => [i, window.CYOA_GAME.story.items[i].name]));
  const slots = await page.evaluate(() => Array.from(document.querySelectorAll('#invWindow button')).filter((b) => b.style.display !== 'none').map((b) => [b.dataset.item, b.getAttribute('aria-label'), b.tabIndex]));
  x.check('each slot on show is named by its item, in order, and only filled ones are keyboard stops', slots.length > 0 && slots.every((s, i) => s[0] ? s[0] === inv[i][0] && s[1] === inv[i][1] && s[2] === 0 : s[1] === 'Empty slot' && s[2] === -1), slots);
  const ends = () => page.evaluate(() => ['inv-left', 'inv-right'].map((i) => document.getElementById(i).tabIndex).join()); const e0 = await ends();
  x.check('the arrows are stops only while there is more that way', e0 === '-1,0', e0);
  const item = slots[1][0]; await page.focus('#invWindow button[data-item="' + item + '"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const want = await page.evaluate((i) => [window.CYOA_GAME.story.items[i].name, window.CYOA_GAME.port.description(i)], item), t = await tree(page);
  x.check('inspecting: the name and the complete description are real text, and go with the button that has the focus', J(await said(page, '#inspector')) === J(want) && await page.evaluate(() => (document.activeElement.getAttribute('aria-describedby') || '').split(' ').includes('inspectSaid')), { want, f: await active(page) });
  if (t) { x.check('the accessibility tree has them, READ and SHOW or USE with the reason when they cannot be used, and the way out', treeText(t).includes(flat(want[1])) && t.some((n) => n.role === 'dialog' && n.name === want[0]) && t.some((n) => n.name === 'READ') && t.some((n) => n.name === 'Close the item'), t.filter((n) => /button/.test(n.role)).map((n) => [n.name, n.description.slice(-60)])); x.keep('inspector tree', t.filter((n) => /button|dialog/i.test(n.role) || flat(want.join(' ')).includes(flat(n.name || '-'))).filter((n) => n.role !== 'InlineTextBox')); }
  const off = await page.evaluate(() => [0, 1].map((i) => document.getElementById('util-' + i)).map((b) => [b.getAttribute('aria-disabled'), (document.getElementById(b.id + '-why') || {}).textContent]));
  x.check('an action that cannot be taken says why, as its tooltip does; one that can says nothing', off.every((o) => (o[0] === 'true') === !!o[1]), off);
  await page.keyboard.press('Escape'); x.check('Escape closes it, back on the item', await active(page) === 'item:' + item, await active(page));
});
add('notes-files', async (x, page) => {
  const files = Object.keys(START).find((k) => { const v = viewOf(k); return v && v.files.length; }); if (!files) x.note('no review start has any files'); await at(x, page, files || 'ch4-bixby');
  for (const [b, name] of [['util-1', 'Notes: transcript'], ['util-2', 'Files: your files']]) {
    await page.focus('#' + b); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    const drawn = flat(await page.evaluate(() => document.getElementById('overlayCanvas').dataset.text)), have = await said(page, '#overlay'), t = await tree(page);
    x.check(name + ': everything drawn on it, whole and not only the rows on show, is real text; it has the focus', have.length > (b === 'util-1' || files ? 1 : 0) && flat(have.join(' ')) === drawn && await active(page) === 'overlay', { have: have.slice(0, 4), drawn: drawn.slice(0, 200) });
    if (t) x.check('and it is in the accessibility tree', t.some((n) => n.name === name) && treeText(t).includes(flat(have[have.length - 1]))); if (b === 'util-1') x.keep('NOTES text, first entries', have.slice(0, 6));
    await page.keyboard.press('Escape'); x.check('Escape closes it, back on its button', await active(page) === b && await page.evaluate(() => !window.CYOA_GAME.ui.overlay), await active(page));
  }
});
add('locked-cards', async (x, page) => {
  await at(x, page, 'ch4-boiler-access'); await page.waitForTimeout(500);
  const v = viewOf('ch4-boiler-access'), dom = () => page.evaluate(() => Array.from(document.querySelectorAll('#choiceViewport button.choice')).filter((b) => b.style.display !== 'none').map((b) => [b.dataset.choice, b.getAttribute('aria-label'), b.classList.contains('locked'), b.tabIndex, b.getAttribute('aria-disabled')])), d = await dom(), max = await page.evaluate(() => window.CYOA_GAME.choiceMaxScroll());
  x.check('open and locked cards are all in the page although the list is longer than its window; a locked one gives its reason, once stopped', max > 0 && J(d.map((c) => c[0])) === J(v.cards.concat(v.locked).map((c) => c.id)) && d.filter((c) => c[2]).every((c) => c[3] === -1 && c[4] === 'true' && c[1].includes('Unavailable: ') && !/\.\.|[.!?]["']?\. /.test(c[1])), d);
  const t = await tree(page); if (t) x.check('the accessibility tree has them too, without scrolling', v.locked.every((l) => t.some((n) => n.role === 'button' && n.name.toLowerCase().includes(l.reason.toLowerCase()))));
  await page.evaluate(() => window.CYOA_GAME.focusCard(0)); const stops = [await active(page)]; for (let i = 1; i < v.cards.length; i++) { await page.keyboard.press('Tab'); stops.push(await active(page)); }
  const inView = () => page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), w = document.getElementById('choiceViewport').getBoundingClientRect(); return r.top >= w.top - 1 && r.bottom <= w.bottom + 1; });
  x.check('Tab goes through every open card, and brings it into view', J(stops) === J(v.cards.map((c, i) => 'card' + i)) && await inView(), stops);
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown'); const down = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.choice.locked')).pop().getBoundingClientRect(), w = document.getElementById('choiceViewport').getBoundingClientRect(); return b.bottom <= w.bottom + 1 && b.top >= w.top - 1; });
  x.check('the down arrow goes on to show the locked cards, which never take the focus', down && await active(page) === 'card' + (v.cards.length - 1), await active(page));
  const s0 = await page.evaluate(() => window.CYOA_GAME.state.steps); for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowUp'); x.check('and the up arrow comes back to the first card', await active(page) === 'card0' && await inView()); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  x.check('Enter takes the card once', await page.evaluate(() => window.CYOA_GAME.state.steps) === s0 + 1);
}, { size: [1366, 768] });
add('card-mouse', async (x, page) => {
  const most = Object.keys(START).map((k) => [k, viewOf(k)]).filter(([, v]) => v && !v.scenePickup).sort((a, b) => b[1].cards.length - a[1].cards.length)[0][0];
  await at(x, page, most); await page.waitForTimeout(500); const r = await page.evaluate(() => { const w = document.getElementById('choiceViewport').getBoundingClientRect(); const c = Array.from(document.querySelectorAll('#choiceViewport button.choice:not(.locked)')).map((b) => [b.dataset.choice, b.getBoundingClientRect()]).filter(([, b]) => b.top < w.bottom - 4 && b.bottom > w.bottom).pop() || null; return c && { id: c[0], x: c[1].x + 60, y: c[1].y + 3 }; });
  if (!r) return x.note('no half-shown open card here'); await page.mouse.move(r.x, r.y); await page.mouse.down(); const moved = await page.evaluate(() => window.CYOA_GAME.ui.choiceScroll); await page.mouse.up(); await page.waitForTimeout(200);
  x.check('a card half in view does not move under a mouse press, and is the one taken', moved === 0 && await page.evaluate(() => document.body.dataset.phase) !== 'choosing', { r, moved });
});
add('ending-c', async (x, page) => {
  await at(x, page, 'ch9-ending-private'); await record(page, '#narration'); await choose(page, 'suspend');
  await phase(page, 'holding'); const t0 = Date.now(); await page.waitForTimeout(3000); const during = await said(page, '#narration'), before = during.join(' ');
  await page.focus('#util-1'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); const notes = [await said(page, '#overlay'), await page.evaluate(() => document.getElementById('overlayCanvas').dataset.text)];
  x.check('in the silence: the text ends with "Six seconds pass."; the last line is nowhere, NOTES included', /Six seconds pass\.$/.test(before) && !/Nobody|No bells/.test(before + J(notes)) && await page.evaluate(() => !/Nobody applauds/.test(document.getElementById('stage').textContent)), { during, n: notes[1].slice(-120) });
  await page.waitForFunction(() => document.body.dataset.phase !== 'holding', null, { timeout: T }); const held = Date.now() - t0; await phase(page, 'choosing'); const log = await page.evaluate(() => window.__log), end = log.findIndex((l) => /Nobody applauds\./.test(l.text)), six = log.findIndex((l) => /Six seconds pass\./.test(l.text));
  x.check('the last line comes after the six seconds (' + held + ' ms), once, and is the last thing said', held >= 5900 && held < 6600 && end === log.length - 1 && log[end].t - log[six].t >= 6000 && (await said(page, '#narration')).pop().endsWith('Nobody applauds.'), log);
  x.check('and the open NOTES have it then', (await said(page, '#overlay')).pop().endsWith('Nobody applauds.')); await page.keyboard.press('Escape');
});
add('recovery-over-menu', async (x, page) => {
  await go(page); await menuLit(page); await page.evaluate(() => window.CYOA_RECOVERY.fail()); const f = []; for (const k of ['Tab', 'Shift+Tab', 'Tab']) { await page.keyboard.press(k); f.push(await active(page) === 'hit' ? '?' : await page.evaluate(() => document.activeElement.dataset.recovery || 'other')); }
  x.check('the recovery notice over the menu keeps the focus on RELOAD', f.every((k) => k === 'reload'), f); await Promise.all([page.waitForEvent('framenavigated'), page.keyboard.press('Enter')]); await page.waitForLoadState(); await menuLit(page); x.check('and RELOAD still works', await page.evaluate(() => !document.getElementById('assetRecovery')));
});

(async () => {
  const wanted = process.argv.slice(2), chosen = cases.filter((c) => !wanted.length || wanted.some((w) => c.name.includes(w)));
  if (!chosen.length) throw new Error('no such case; there are: ' + cases.map((c) => c.name).join(', '));
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  if (process.env.SHOTS) fs.mkdirSync(OUT, { recursive: true });
  let all = 0, failed = 0; const kept = {};
  for (const name of require('./qa-browsers.js')()) {
    const browser = await pw[name].launch(name === 'firefox' ? { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } : { args: ['--mute-audio'] });
    for (const c of chosen) {
      const t0 = Date.now(), ctx = await browser.newContext({ viewport: { width: c.size[0], height: c.size[1] }, reducedMotion: c.motion ? 'no-preference' : 'reduce' }), x = { errors: [] }; let n = 0, bad = 0;
      x.blank = await ctx.newPage(); await x.blank.goto(base + '/blank');
      x.put = (save, settings) => x.blank.evaluate(([k, v, s]) => new Promise((done) => { localStorage.clear(); if (v) localStorage.setItem(k, v); localStorage.setItem('cyoa-settings', s); const q = indexedDB.deleteDatabase('cyoa-save-guard'); q.onsuccess = q.onerror = q.onblocked = () => done(); }), [KEY, save, J(settings || { printer: 'off', motion: 'reduced' })]);
      x.disk = () => x.blank.evaluate((k) => localStorage.getItem(k), KEY);
      x.note = (t) => console.log('  note [' + name + '] ' + t); x.keep = (k, v) => { kept[name + ': ' + k] = v; };
      x.check = (what, ok, detail) => { n++; all++; if (!ok) { bad++; failed++; console.log('FAIL [' + name + ' / ' + c.name + '] ' + what + (detail === undefined ? '' : ' ' + J(detail).slice(0, 700))); } };
      x.shot = async (page, f, clip) => { if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, name + '-' + c.size[0] + '-' + f + '.png'), clip }); };
      const page = await ctx.newPage(); page.base = base; page.browserName = name; page.setDefaultTimeout(T); page.on('pageerror', (e) => x.errors.push(String(e)));
      try { await x.put(null); await c.fn(x, page); x.check('no error was thrown', !x.errors.length, x.errors); } catch (e) { x.check('ran to its end', false, String(e.message).split('\n')[0]); }
      await ctx.close(); console.log(name + ' ' + c.name + ': ' + (n - bad) + '/' + n + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    }
    await browser.close();
  }
  server.close(); if (process.env.SHOTS) fs.writeFileSync(path.join(OUT, 'text-' + Object.keys(kept).map((k) => k.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i).join('-') + '.json'), JSON.stringify(kept, null, 1));
  console.log('accessibility QA ' + (all - failed) + '/' + all + (failed ? ' FAILED' : ' passed') + ' (' + chosen.length + ' of ' + cases.length + ' cases)'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
