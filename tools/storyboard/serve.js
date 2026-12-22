#!/usr/bin/env node
// Serve the canonical public storyboard on localhost (read-only viewer; docs/97).
//
//   node tools/storyboard/serve.js                 serve tools/storyboard/local/, cloning it first if missing
//   node tools/storyboard/serve.js --update        fast-forward that clone to origin/main, then serve
//                                                  (offline: serves the clone as it is, with a warning)
//   node tools/storyboard/serve.js --from <dir>    serve an existing CYOA-storyboard checkout instead
//   node tools/storyboard/serve.js --port 8766     default 8765 (127.0.0.1 only)
//   node tools/storyboard/serve.js --open          also open the viewer in the browser (reuses a server already running on the port)
//   STORYBOARD_DIR=<dir> works like --from.
//
// The clone lives in tools/storyboard/local/ and is git-ignored: it is a viewing copy, never a second
// source of canon. Change the story in the public repo, then pull a pinned revision with
// tools/story-sync/sync.js. A server is needed (file:// cannot fetch the story JSON).
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const REPO = 'https://github.com/InterstellarHarvest/CYOA-storyboard.git';
const LOCAL = path.join(__dirname, 'local');

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf('--' + n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const git = (cwd, a) => cp.execFileSync('git', a, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

let root = opt('from') || process.env.STORYBOARD_DIR;
if (root === true) { console.error('--from needs a directory'); process.exit(2); }
if (root) {
  root = path.resolve(root);
} else {
  root = LOCAL;
  if (!fs.existsSync(path.join(root, '.git'))) {
    console.log('Cloning the public storyboard into tools/storyboard/local/ (one time) ...');
    cp.execFileSync('git', ['clone', '--depth', '1', REPO, root], { stdio: 'inherit' });
  } else if (opt('update')) {
    console.log('Updating tools/storyboard/local/ to origin/main ...');
    try {
      git(root, ['fetch', '--depth', '1', 'origin', 'main']);
      git(root, ['reset', '--hard', 'origin/main']);
    } catch (e) {
      console.warn('Could not update (offline?): serving the copy already in tools/storyboard/local/.');
    }
  }
}
const viewer = path.join(root, 'tools', 'storyboard', 'index.html');
if (!fs.existsSync(viewer)) { console.error('Not a storyboard checkout (missing tools/storyboard/index.html): ' + root); process.exit(2); }
let rev = ''; try { rev = git(root, ['rev-parse', '--short', 'HEAD']); } catch (e) { /* not a git checkout */ }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400).end('bad request'); return; }
  let file = path.normalize(path.join(root, p));
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end('forbidden'); return; }
  if (p.split('/').includes('.git')) { res.writeHead(404).end('not found'); return; }
  fs.stat(file, (e, st) => {
    if (!e && st.isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }).end(); return; } file = path.join(file, 'index.html'); }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(buf);
    });
  });
});
const port = Number(opt('port')) || 8765;
const url = 'http://127.0.0.1:' + port + '/tools/storyboard/';
const openBrowser = () => { if (opt('open')) cp.spawn('open', [url], { stdio: 'ignore', detached: true }).unref(); };
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && opt('open')) { console.log('Already running on port ' + port + ': opening ' + url); openBrowser(); process.exit(0); }
  console.error(e.code === 'EADDRINUSE' ? 'Port ' + port + ' is busy: use --port <n>' : String(e)); process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  console.log('Storyboard ' + (rev ? '@ ' + rev + ' ' : '') + 'from ' + root);
  console.log('  Viewer:      http://127.0.0.1:' + port + '/tools/storyboard/');
  console.log('  Art lab:     http://127.0.0.1:' + port + '/tools/prologue-art-lab/');
  console.log('Close this window (or Ctrl+C) to stop.');
  openBrowser();
});
