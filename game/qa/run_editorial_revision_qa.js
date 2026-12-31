#!/usr/bin/env node
// Browser evidence for the final editorial revision (docs/122), in the real game, Chromium and Firefox, muted.
//
//   lines     every changed node and every conditional line and card, each reached by a real playthrough
//             (editorial_revision_routes.json): the game, given the playthrough's last input, shows exactly the text the rules give,
//             offers exactly their cards, cuts no card off, and reloads to the same page
//   popups    all 42 death popups open on their real deaths with the approved copy inside the text column; the three bodies this
//             revision changed (FR74 twice, ED022) are also opened on the game before it, with the bounds of both
//   terminal  the eleven ways from the residential lane to the final clock (BATCH-E): only a recorded correction offers the
//             suspension, acceptance is always offered; both endings close on their approved line (the hold itself: run_ch09_qa.js)
//   coverage  the popup list, the story and a fixed list of ids (fatalities.js) name the same 42 deaths; a whole popup run opened each
//   console   no page or console error, no missing file
//   NODE_PATH=<playwright install> node game/qa/run_editorial_revision_qa.js [--out <dir>] [--only lines|popups|terminal] [--match <text>]
//   QA_WORKERS=3   pages at once in each browser (default 3)
// A whole run writes game/qa/editorial_qa_results.json (suite-results.js). Chosen cases (--only, --match) write no results file.
// With --out both kinds write into that folder instead, results and pictures. Never committed.
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { execFileSync } = require('child_process'), { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '../..'), arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
let pw; try { pw = createRequire(__filename)('playwright'); } catch (_) { console.error('Playwright required; set NODE_PATH to its installation directory'); process.exit(2); }
const OUT = arg('--out') ? path.resolve(arg('--out')) : path.join(__dirname, 'editorial_screenshots');
fs.mkdirSync(OUT, { recursive: true });
const Rules = require('../js/rules.js'), { story } = require('../content/story.generated.js'), R = require('./ch02_routes.js'), ED = require('./editorial_revision_routes.js'), REV = require('./editorial_revision.js');
const DEATHS = require('../content/death-presentations.generated.js').entries, S = ED.starts(), ONLY = arg('--only'), MATCH = arg('--match'), WORKERS = Math.max(1, +(process.env.QA_WORKERS || 3));
const KEY = 'cyoa-save:' + story.id, SLOW = 240000; // the machine may be shared: a wait is a limit, never a measurement
const F = require('./fatalities.js'), BROWSERS = require('./qa-browsers.js')(), CHOSEN = !!(ONLY || MATCH); let planned = 0, all = 0, failed = 0;
const RES = require('./suite-results.js')('editorial_qa_results.json', { runs: () => planned, browsers: BROWSERS, partial: CHOSEN && !arg('--out'), chosen: CHOSEN, dir: arg('--out') ? OUT : undefined });
const check = (b, g, name, ok, detail) => { all++; if (!ok) failed++; RES.add(b, g, name, ok, detail); if (!ok) console.error('FAIL [' + b + ' / ' + g + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700))); };
const slug = (t) => t.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 90).toLowerCase();
const letters = (t) => String(t).normalize('NFKD').replace(/[^A-Za-z0-9]+/g, ''); // punctuation may draw through the listed glyph fallbacks
const save = (state) => Rules.serialize(story, state, { presented: state.transcript.length });

// The game before the revision: this tree's own page with that commit's two content files.
const OLD = {}; for (const f of ['game/content/story.generated.js', 'game/content/death-presentations.generated.js']) OLD['/' + f] = execFileSync('git', ['show', REV.BASE + ':' + f], { cwd: ROOT, maxBuffer: 1 << 28 });
const oldStory = (() => { const m = { exports: {} }; new Function('module', 'exports', OLD['/game/content/story.generated.js'].toString())(m, m.exports); return m.exports.story; })();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const serve = (old) => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u); if (u === '/__seed__') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><title>seed</title>'); }
  if (old && OLD[u]) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(OLD[u]); }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + s.address().port)); });

// The six deaths of Chapters 1 and 2 come from the shared route catalogue, the other 36 from the review starts.
function fatal(entry) {
  const [ch, node] = entry.id.split(':');
  for (const s of S.filter((x) => x.next && /fatal/.test(x.id))) { const m = Rules.migrate(story, s.save); if (m.state.chapter !== ch) continue; const after = Rules.step(story, m.state, s.next).state; if (after.node === node) return { before: m.state, last: s.next, after }; }
  const last = (from, list) => { let s = from, b = null, i = null; for (const x of list) { b = s; i = typeof x === 'string' ? { choice: x } : x; s = Rules.step(story, s, i).state; } return { before: b, last: i, after: s }; };
  if (ch === 'chapter-01') for (let seed = 1; seed < 200; seed++) { const p = R.HOUSE.chair_fatal; try { const r = last(R.prologue(story, p.item, seed), p.path); if (r.after.node === node) return r; } catch (e) { if (!/not available/i.test(e.message)) throw e; } }
  for (const r of R.ROUTES.filter((x) => x.fatal && x.end === node)) { const f = R.findSeed(story, r); if (f) return last(f.entry, r.steps); }
  return null;
}

(async () => {
  const BASE = await serve(false), BEFORE = await serve(true), W = ED.load(), bounds = {}, coverage = {};
  for (const B of BROWSERS) {
    const browser = await pw[B].launch(B === 'chromium' ? { args: ['--mute-audio'] } : { firefoxUserPrefs: { 'media.volume_scale': '0.0' } }), errs = [], jobs = [];
    const newPage = async () => { const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }), page = await ctx.newPage(); page.setDefaultTimeout(SLOW);
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); }); return { ctx, page }; };
    const load = async (page, base, raw) => { await page.goto(base + '/__seed__'); await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, raw]); await page.goto(base + '/game/index.html?nomenu'); await page.waitForFunction(() => document.body.dataset.ready === 'true'); };
    // Finishes the typing and turns presentation pages, keeping all the text that was on show since `shown` was last read.
    const settle = async (page) => { const seen = []; const read = async () => { const t = await page.evaluate(() => { const G = window.CYOA_GAME, d = (id) => { const n = document.getElementById(id); return n && getComputedStyle(n).display !== 'none' ? n.dataset.text || '' : ''; }; const k = G.ui.inspector && G.ui.inspector.scenePickup; return [k ? k.description : '', d('narration'), d('focusDescription'), G.ui.speech.parts.map((p) => p.text || (p.runs || []).map((r) => r.text).join(' ') || '').join('\n'), G.ui.speech.lines.map((l) => (typeof l === 'string' ? l : l.text || (l.runs || []).map((r) => r.text).join(''))).join(' ')].join('\n'); }); if (seen[seen.length - 1] !== t) seen.push(t); };
      for (const t = Date.now(); ;) { const s = await page.evaluate(() => ({ phase: document.body.dataset.phase, open: window.CYOA_GAME.endPresentation.isOpen(), print: !!document.getElementById('printTransition'), cont: !(window.CYOA_GAME.ui.inspector && window.CYOA_GAME.ui.inspector.scenePickup) && window.CYOA_GAME.ui.cards.length === 1 && window.CYOA_GAME.ui.cards[0].id === '__continue' }));
        if (s.open) { await read(); return seen.join('\n'); }
        if (!s.print && s.phase === 'typing') await page.evaluate(() => { if (document.body.dataset.phase === 'typing') window.CYOA_GAME.flow.skip(); });
        if (!s.print && s.phase === 'choosing') { await read(); if (!s.cont) return seen.join('\n'); await page.evaluate(() => { const G = window.CYOA_GAME; if (G.ui.cards.length === 1 && G.ui.cards[0].id === '__continue') G.flow.choose(0); }); }
        if (Date.now() - t > SLOW) throw new Error('never settled: ' + JSON.stringify(s)); await page.waitForTimeout(50); } };
    const take = (page, i) => page.evaluate((n) => { const G = window.CYOA_GAME, k = G.ui.inspector && G.ui.inspector.scenePickup; if (k) return n.choice === k.closeChoice ? G.flow.closeInspector() : G.flow.utility(n.choice === k.readChoice ? 'pickup-read' : 'pickup-use'); if (n.choice) G.flow.choose(G.ui.cards.findIndex((c) => c.id === n.choice)); else { G.flow.toggleInspect(n.item); G.flow.utility(n.verb); } }, i);
    const at = (page) => page.evaluate(() => { const G = window.CYOA_GAME; return { node: G.state.node, flags: JSON.stringify(G.state.flags), inv: G.state.inventory.join(), cards: G.ui.inspector && G.ui.inspector.scenePickup ? [['readChoice', 'READ LABEL'], ['useChoice', 'USE ANTIDOTE'], ['closeChoice', 'CLOSE']].filter(([k]) => G.flow.view().cards.some((c) => c.id === G.ui.inspector.scenePickup[k])).map(([k, t]) => [G.ui.inspector.scenePickup[k], t]) : G.ui.cards.map((c) => [c.id, c.text]), cut: G.layoutCards(G.ui.cards.map((x) => ({ id: x.id, text: x.text }))).filter((l) => l.overflowLines > 0).length }; });

    const opened = coverage[B] = [], listed = F.compare(DEATHS.map((d) => d.id)), told = F.fromStory(story), own = F.compare(told.fatalities);
    check(B, 'coverage', 'the popup list has the 42 approved deaths, each once and no other', listed.ok, listed);
    check(B, 'coverage', 'so has the story itself, besides its two surviving endings', own.ok && told.survivors.length === 2, { own, survivors: told.survivors });

    if (!ONLY || ONLY === 'lines') for (const g of ED.LIST) { const name = g.id + ' ' + ED.keyOf(g); if (MATCH && !name.includes(MATCH)) continue;
      jobs.push([name, async (page) => {
        const w = W[ED.keyOf(g)]; if (!w) return check(B, 'lines', name + ': has a playthrough', false);
        const r = ED.replay(w, S), view = Rules.view(story, r.after); await load(page, BASE, save(r.before)); await settle(page); await take(page, r.last);
        const text = letters(await settle(page)), s = await at(page), fresh = r.after.transcript.slice(r.before.transcript.length).filter((e) => e.src === 'text'), missing = fresh.flatMap((e) => e.runs.map((x) => x.text)).filter((t) => letters(t) && !text.includes(letters(t)));
        check(B, 'lines', name + ': the page is the engine\'s: its text, its cards in order, nothing cut off', s.node === g.node && !missing.length && JSON.stringify(s.cards.map((c) => c[0])) === JSON.stringify(view.cards.map((c) => c.id)) && s.flags === JSON.stringify(r.after.flags) && s.inv === r.after.inventory.join() && s.cut === 0 && ED.matches(g, r.before, r.after, s.cards.map((c) => c[0])), { node: s.node, missing: missing.slice(0, 2), cards: s.cards, cut: s.cut });
        await page.screenshot({ path: path.join(OUT, B + '-' + slug(name) + '.png') });
        if (!view.end) { await page.reload(); await page.waitForFunction(() => document.body.dataset.ready === 'true'); await settle(page); const q = await at(page); check(B, 'lines', name + ': a reload brings the same page', q.node === s.node && q.flags === s.flags && JSON.stringify(q.cards) === JSON.stringify(s.cards), q); }
      }]); }

    const CHANGED = DEATHS.filter((d) => { const o = JSON.parse(REV.fileBefore('story/death-presentations.export.json')).entries.find((x) => x.id === d.id); return JSON.stringify(o.body) !== JSON.stringify(d.body); });
    const box = (page) => page.evaluate(() => { const q = (id) => document.getElementById(id), r = (id) => { const b = q(id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }, root = q('endPresentation'); return { title: q('endTitle').dataset.text, body: q('endBody').dataset.text, bodyBox: r('endBody'), lines: q('endBody').dataset.text.split('\n').length, bottom: +root.dataset.textBottom, overflow: root.dataset.textOverflow, art: (q('endArt') || {}).naturalWidth || 0, controls: [0, 1, 2].map((i) => q('endControl' + i).dataset.label) }; });
    if (!ONLY || ONLY === 'popups') for (const d of DEATHS) { if (MATCH && !(d.id + d.title).includes(MATCH)) continue; const changed = CHANGED.includes(d);
      jobs.push([d.id, async (page) => {
        const f = fatal(d); if (!f) return check(B, 'popups', d.title + ' (' + d.id + '): has a real death', false);
        const open = async (base, raw, label) => { await load(page, base, raw); await settle(page); await take(page, f.last); await settle(page); await page.waitForFunction(() => window.CYOA_GAME.endPresentation.isOpen()); await page.waitForTimeout(400); const x = await box(page); x.node = await page.evaluate(() => window.CYOA_GAME.state.chapter + ':' + window.CYOA_GAME.state.node); await page.screenshot({ path: path.join(OUT, B + '-popup-' + slug(d.title) + label + '.png') }); return x; };
        const now = await open(BASE, save(f.before), changed ? '-after' : ''); opened.push(now.node);
        check(B, 'popups', d.title + ' (' + d.id + '): opens on its real death with the approved copy, inside the text column, its picture, RETRY / CHECKPOINT / EXIT', now.node === d.id && now.title === d.title && letters(now.body) === letters(d.body.join(' ')) && now.overflow === 'false' && now.bottom <= 615 && now.art === 314 && now.controls.join() === 'RETRY,CHECKPOINT,EXIT', now);
        if (changed) { const env = JSON.parse(save(f.before)); env.version = oldStory.version; const known = new Set(Object.keys(oldStory.initialState.flags)); Object.keys(env.state.flags).forEach((k) => { if (!known.has(k)) delete env.state.flags[k]; });
          const was = await open(BEFORE, JSON.stringify(env), '-before'); (bounds[d.id] = bounds[d.id] || { title: d.title })[B] = { before: { box: was.bodyBox, lines: was.lines, bottom: was.bottom, overflow: was.overflow }, after: { box: now.bodyBox, lines: now.lines, bottom: now.bottom, overflow: now.overflow } };
          check(B, 'popups', d.title + ': only its body changed; title, picture, column and controls stand where they did', was.title === now.title && was.bodyBox[0] === now.bodyBox[0] && was.bodyBox[1] === now.bodyBox[1] && was.body !== now.body, { was, now }); }
      }]); }

    if (!ONLY || ONLY === 'terminal') { // BATCH-E: eleven ways from the lane, fourteen terminal states
      const from = ED.laneState(S);
      const onward = from && ED.toClock(Rules.step(story, from, { choice: 'continue' }).state);
      const rec = ['arrival', 'record'], WAYS = { 'street bypass': [['continue']], 'cabinet bypass': [['arrival', 'leave']], 'record alone': [[...rec, 'leave']], 'NOT YET': [[...rec, 'not_arrived', 'leave']], badge: [[...rec, 'badge', 'leave']], photograph: [[...rec, 'photo', 'leave']], forwarding: [[...rec, 'forward', 'leave']], 'all inquiries': [[...rec, 'not_arrived', 'badge', 'photo', 'forward', 'leave']],
        'correction, then away': [[...rec, 'correct', 'leave'], true], 'correction before inquiries': [[...rec, 'correct', 'back', 'not_arrived', 'badge', 'photo', 'forward', 'leave'], true], 'correction after inquiries': [[...rec, 'not_arrived', 'badge', 'photo', 'forward', 'correct', 'leave'], true] };
      if (!from) check(B, 'terminal', 'a playthrough stands on the residential lane with the badge, the photograph and a forwarding request', false);
      else for (const [way, [steps, corrected]] of Object.entries(WAYS)) { if (MATCH && !way.includes(MATCH)) continue; jobs.push([way, async (page) => {
        let s = from; for (const c of steps) s = Rules.step(story, s, { choice: c }).state;
        // The same way on from the lane every time (the seed's rolls are the same, so only the record differs).
        const clock = onward && onward.reduce((x, c) => Rules.step(story, x, { choice: c }).state, s);
        if (!clock || clock.node !== 'ch9_final_clock') return check(B, 'terminal', way + ': reaches the final clock', false);
        for (const end of corrected ? ['accept', 'suspend'] : ['accept']) { await load(page, BASE, save(clock)); await settle(page); const a = await at(page); check(B, 'terminal', way + ': the final clock offers ' + (corrected ? 'the suspension and acceptance' : 'acceptance only'), a.cards.map((c) => c[0]).join() === (corrected ? 'suspend,accept' : 'accept'), a.cards);
          if (end === 'accept') await page.screenshot({ path: path.join(OUT, B + '-terminal-' + slug(way) + '.png') });
          await take(page, { choice: end }); await settle(page); const e = await at(page), t = (await page.evaluate(() => document.getElementById('narration').dataset.text || '')).trim();
          check(B, 'terminal', way + ' / ' + end + ': ' + (end === 'suspend' ? 'ending C closes on "Nobody applauds."' : 'ending D closes on "You no longer have a place of employment."') + ' and offers only BEGIN AGAIN', e.node === (end === 'suspend' ? 'ch9_ending_private' : 'ch9_ending_frustrated') && t.endsWith(end === 'suspend' ? 'Nobody applauds.' : 'You no longer have a place of employment.') && e.cards.length === 1 && e.cards[0][1] === 'BEGIN AGAIN', { node: e.node, tail: t.slice(-80), cards: e.cards }); }
      }]); } }

    planned += jobs.length; let n = 0; const work = async () => { const { ctx, page } = await newPage(); while (jobs.length) { const [name, job] = jobs.shift(), t0 = Date.now(); try { await job(page); } catch (e) { check(B, 'run', name + ': completed', false, e.message); } RES.ran(B, name, (Date.now() - t0) / 1000, null); if (++n % 25 === 0) console.log(B + ' ' + n + ' done, ' + jobs.length + ' left'); } await ctx.close(); };
    await Promise.all(Array.from({ length: WORKERS }, work));
    if ((!ONLY || ONLY === 'popups') && !MATCH) { const c = F.compare(opened); check(B, 'coverage', 'every one of the 42 deaths was opened in this browser, once', c.ok, c); }
    check(B, 'console', 'no page or console error, no missing file', !errs.length, errs.slice(0, 5)); await browser.close();
  }
  const good = RES.finish({ content: story.version, chosen: CHOSEN ? { only: ONLY, match: MATCH } : undefined, bounds, deathsOpened: coverage, ...(CHOSEN || BROWSERS.every((b) => F.compare(coverage[b] || []).ok) ? {} : { complete: false }) });
  console.log('Editorial revision browser QA: ' + (all - failed) + '/' + all + ' passed; ' + JSON.stringify(bounds) + (CHOSEN ? ' (chosen cases only)' : '')); process.exit(good ? 0 : 1);
})();
