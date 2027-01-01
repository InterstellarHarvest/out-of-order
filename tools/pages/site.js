#!/usr/bin/env node
// The public game's GitHub Pages site (.github/workflows/pages.yml).
//
//   node tools/pages/site.js build <dir>   stage the playable game into <dir> (emptied first)
//   node tools/pages/site.js check <dir>   prove <dir> is complete: every art path the game names exists
//                                          (exact case: Pages is case-sensitive), and in Chromium the game
//                                          boots and decodes every registered image with no failed request;
//                                          the development switches are not in it and a save survives them
//
// The site is the game as it plays from a checkout: game/ (without game/qa/), art/ and the layout lab's
// data bundle, at the same relative paths, plus a root page that opens game/index.html. Only tracked
// files are staged (git ls-files), so local masters and QA output never reach the site. The development
// switches (game/js/dev-switches.js; docs/120) are left out, with their line in game/index.html. `check` needs
// Playwright (NODE_PATH or a local install) with Chromium.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const SOURCES = ['game', 'art', 'tools/layout-lab/data/lab_data.js'];
const DEV = 'game/js/dev-switches.js';
const DEV_LINE = /<!-- Development only:[^\n]*-->\n<script src="js\/dev-switches\.js"><\/script>\n/;
const EXCLUDE = [/^game\/qa\//, /^game\/js\/dev-switches\.js$/, /\.(md|tsv)$/i, /(^|\/)\.DS_Store$/];

const ROOT_PAGE = `<!doctype html>
<meta charset="utf-8">
<title>Out of Order</title>
<meta name="description" content="You’ve lost your job. You still need the restroom. Find a working toilet in a retro-futuristic city built for your convenience.">
<link rel="icon" href="game/site/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="game/site/favicon-16.png" type="image/png" sizes="16x16">
<link rel="icon" href="game/site/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="game/site/favicon-48.png" type="image/png" sizes="48x48">
<link rel="icon" href="game/site/favicon.svg" type="image/svg+xml" sizes="any">
<meta property="og:title" content="Out of Order">
<meta property="og:description" content="You’ve lost your job. You still need the restroom. Find a working toilet in a retro-futuristic city built for your convenience.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://interstellarharvest.github.io/out-of-order/">
<meta property="og:image" content="https://interstellarharvest.github.io/out-of-order/game/site/B-Notice.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A printed notice of discontinuation reads Out of Order. Your position has been discontinued. You still need the restroom. Beside it, a crossed-out toilet.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Out of Order">
<meta name="twitter:description" content="You’ve lost your job. You still need the restroom. Find a working toilet in a retro-futuristic city built for your convenience.">
<meta name="twitter:image" content="https://interstellarharvest.github.io/out-of-order/game/site/B-Notice.png">
<meta name="twitter:image:alt" content="A printed notice of discontinuation reads Out of Order. Your position has been discontinued. You still need the restroom. Beside it, a crossed-out toilet.">
<meta http-equiv="refresh" content="0; url=game/index.html">
<link rel="canonical" href="game/index.html">
<p><a href="game/index.html">Play Out of Order</a></p>
`;

function trackedFiles() {
  return execFileSync('git', ['ls-files', '-z', '--', ...SOURCES], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(Boolean).filter((f) => !EXCLUDE.some((re) => re.test(f)));
}

function build(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  let bytes = 0;
  const files = trackedFiles();
  for (const f of files) {
    const to = path.join(dir, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), to);
    bytes += fs.statSync(to).size;
  }
  const page = fs.readFileSync(path.join(ROOT, 'game/index.html'), 'utf8');
  if (!DEV_LINE.test(page)) throw new Error('game/index.html: the development line to leave out was not found');
  fs.writeFileSync(path.join(dir, 'game/index.html'), page.replace(DEV_LINE, ''));
  fs.writeFileSync(path.join(dir, 'index.html'), ROOT_PAGE);
  fs.writeFileSync(path.join(dir, '.nojekyll'), '');
  console.log('staged ' + files.length + ' files, ' + (bytes / 1048576).toFixed(1) + ' MiB, into ' + dir);
}

// Every file under dir, as forward-slash paths relative to it (exact case, whatever the local file system).
function listing(dir, rel = '', out = new Set()) {
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) listing(dir, r, out); else out.add(r);
  }
  return out;
}

async function check(dir) {
  dir = path.resolve(dir);
  const have = listing(dir);
  const fails = [];
  const ok = (name, pass, detail) => { console.log((pass ? 'PASS ' : 'FAIL ') + name + (pass || detail === undefined ? '' : ': ' + JSON.stringify(detail).slice(0, 2000))); if (!pass) fails.push(name); };

  // 1. Static: the art paths the game's scripts name.
  const scripts = [...have].filter((f) => /^(game\/(content|js)\/[^/]+\.js|art\/.+\.js|tools\/layout-lab\/data\/lab_data\.js)$/.test(f));
  const named = new Set();
  for (const f of scripts) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(/["'`](?:\.\.\/)?(art\/[^"'`\s]+?\.(?:png|jpe?g|gif|webp))["'`]/g)) named.add(m[1]);
  }
  const missing = [...named].filter((p) => !have.has(p));
  ok('every art path named by the game scripts is staged (' + named.size + ' paths, ' + scripts.length + ' scripts)', named.size > 0 && missing.length === 0, missing);
  ok('no QA output, Markdown or masters staged', ![...have].some((f) => /^game\/qa\/|\.md$|(^|\/)(source|originals)\/|\.psd$/i.test(f)));
  ok('no development switches staged: neither the file nor any mention of it on the page', !have.has(DEV) && !/dev-switches/.test(fs.readFileSync(path.join(dir, 'game/index.html'), 'utf8')));
  ok('root page opens the game', have.has('index.html') && have.has('game/index.html'));

  // The browser icon and the sharing card (docs/136): the same on the root page and the game page, every file they name staged.
  const head = (f) => { const t = fs.readFileSync(path.join(dir, f), 'utf8'); return { title: (/<title>([^<]*)<\/title>/.exec(t) || [])[1], meta: [...t.matchAll(/<meta (?:name|property)="((?:og|twitter):[^"]+|description)" content="([^"]*)">/g)].map((m) => m[1] + '=' + m[2]),
    icons: [...t.matchAll(/<link rel="icon" href="([^"]+)"/g)].map((m) => path.posix.join(path.posix.dirname(f), m[1])) }; };
  const rootHead = head('index.html'), gameHead = head('game/index.html');
  ok('the root page and the game page carry the same title, description, sharing card and icons, and every icon is staged', rootHead.title === 'Out of Order' && rootHead.meta.length === 15 && rootHead.icons.length === 5 && JSON.stringify(rootHead) === JSON.stringify(gameHead) && rootHead.icons.every((f) => have.has(f)), [rootHead, gameHead]);
  const shared = (rootHead.meta.find((m) => m.startsWith('og:image=')) || '').slice(9).replace('https://interstellarharvest.github.io/out-of-order/', ''), card = have.has(shared) ? fs.readFileSync(path.join(dir, shared)) : Buffer.alloc(24);
  ok('the sharing image is staged at the address the pages give, 1200x630', card.readUInt32BE(16) === 1200 && card.readUInt32BE(20) === 630, shared);

  // 2. Browser: serve the site under a sub-path, as Pages does, and boot it.
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { ok('Playwright available', false, e.message); return finish(fails); }
  const BASE = '/out-of-order';
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!p.startsWith(BASE + '/')) return res.writeHead(404).end();
    let rel = p.slice(BASE.length + 1) || 'index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    if (!have.has(rel)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream' }).end(fs.readFileSync(path.join(dir, rel)));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const bad = [], errors = [];
    page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().replace(origin, '')); });
    page.on('requestfailed', (r) => bad.push('failed ' + r.url().replace(origin, '')));
    // Leaving a page cancels what it is still loading, which would count as a failed request: every page is left only
    // once nothing has been loading for half a second.
    let loading = 0, since = Date.now();
    page.on('request', () => { loading++; });
    ['requestfinished', 'requestfailed'].forEach((t) => page.on(t, () => { loading--; since = Date.now(); }));
    const loaded = async () => {
      for (const end = Date.now() + 60000; loading > 0 || Date.now() - since < 500;) {
        if (Date.now() > end) throw new Error('still loading after a minute');
        await new Promise((d) => setTimeout(d, 50));
      }
    };
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(origin + BASE + '/');
    await page.waitForFunction(() => document.body && document.body.dataset.ready, null, { timeout: 60000 });
    ok('root page lands on the game, at its main menu', /\/game\/index\.html$/.test(new URL(page.url()).pathname) && await page.evaluate(() => document.body.dataset.ready) === 'menu', page.url());
    // NEW GAME from an empty slot, as a visitor starts it.
    const lit = () => page.waitForFunction(() => { const m = document.getElementById('mainMenu'); return m && m.dataset.lower === 'ready'; }, null, { timeout: 60000 });
    await lit();
    await page.click('[data-plate=newGame]');
    await page.waitForFunction(() => document.body.dataset.ready !== 'menu', null, { timeout: 60000 });
    ok('a new game starts from the menu, and is saved', await page.evaluate(() => document.body.dataset.ready === 'true' && document.body.dataset.save === 'new' && !!localStorage.getItem('cyoa-save:' + window.CYOA_GAME.story.id)));
    // No address skips the menu, changes the story or touches the save (docs/120, FR02).
    const saved = await page.evaluate(() => JSON.stringify(localStorage));
    const wrong = [];
    await page.emulateMedia({ reducedMotion: 'reduce' }); // the menu settled at once: only the address matters here
    for (const q of ['new', 'nomenu', 'nosave', 'seed=review', 'story=reception', 'qa', 'noprinter', 'nodeathpopups', 'new-game=0', 'newsletter=1', 'utm_campaign=x&new', '%6eew', 'qa&new&nomenu&seed=a&story=reception', '#new'].map((x) => (x[0] === '#' ? x : '?' + x))) {
      await loaded();
      await page.goto('about:blank');
      await page.goto(origin + BASE + '/game/index.html' + q);
      await lit();
      const s = await page.evaluate(() => ({ ready: document.body.dataset.ready, save: document.getElementById('mainMenu').dataset.save, imported: window.CYOA_GAME.storyMode, dev: !!window.CYOA_GAME.dev || !!window.CYOA_GAME.debug, printer: window.CYOA_GAME.settings.printer(), popups: window.CYOA_GAME.endPresentation.enabled, all: JSON.stringify(localStorage) }));
      if (s.ready !== 'menu' || s.save !== 'ok' || !s.imported || s.dev || !s.printer || !s.popups || s.all !== saved) wrong.push([q, Object.assign(s, { all: s.all === saved })]);
    }
    ok('development switches do nothing on the public site: the menu opens and the save is byte for byte as it was', wrong.length === 0, wrong);

    const r = await page.evaluate(async () => {
      const G = window.CYOA_GAME, chapters = Object.keys((G.story && G.story.chapters) || {}), out = { chapters, chapterFailures: [], keys: Object.keys(G.ART).length };
      for (const c of chapters) { try { await G.preloadChapter(c); } catch (e) { out.chapterFailures.push(c + ': ' + e.message + (e.failures ? ' ' + JSON.stringify(e.failures) : '')); } }
      try { await G.preloadKeys(Object.keys(G.ART)); out.all = true; } catch (e) { out.all = e.message + (e.failures ? ' ' + JSON.stringify(e.failures) : ''); }
      return out;
    });
    ok('every chapter preloads (' + r.chapters.join(', ') + ')', r.chapters.length > 0 && r.chapterFailures.length === 0, r.chapterFailures);
    ok('every registered image decodes (' + r.keys + ' keys)', r.all === true, r.all);
    ok('no failed request', bad.length === 0, bad);
    ok('no script error', errors.length === 0, errors);
  } finally {
    await browser.close();
    server.close();
  }
  return finish(fails);
}

function finish(fails) {
  console.log(fails.length ? fails.length + ' check(s) failed' : 'site OK');
  process.exitCode = fails.length ? 1 : 0;
}

const [cmd, dir] = process.argv.slice(2);
if (!dir || !['build', 'check'].includes(cmd)) { console.error('usage: site.js build|check <dir>'); process.exit(2); }
if (cmd === 'build') build(path.resolve(dir)); else check(dir).catch((e) => { console.error(e); process.exit(1); });
