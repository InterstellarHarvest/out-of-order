#!/usr/bin/env node
// The art/ layout (docs/118; owner approval 2026-12-27): art/<type>/ChN_<title>/<location or character>/<image>.png.
//   1. move    every story image that was in art/ before the move is where art/layout-map.json says, with the same git blob
//   2. folders every story image sits in its chapter's folder, at the depth its type uses; names match exactly (case too)
//   3. build   every image the game names is a tracked file at exactly that spelling; no old path is left in what ships
//   4. saves   every review save the last build with the old paths wrote (579 real playthroughs) restores at the same place
// Run: node game/qa/validate_art_layout.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { MAP } = require('./art_layout.js');
const FR = require('./final_release.js'); // docs/121: 14 images were later corrected at their places, each naming the blob it supersedes
const Rules = require('../js/rules.js');
const { story, build } = require('../content/story.generated.js');
const DEATHS = require('../content/death-presentations.generated.js').entries;
const ROOT = path.resolve(__dirname, '../..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 29 });
const blob = (b) => crypto.createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
let pass = 0, fail = 0;
const check = (g, name, ok, detail) => { if (ok) pass++; else { fail++; console.log('FAIL [' + g + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 600))); } };

// 1. The move: same images, same bytes.
const BEFORE = MAP.before.game, STORY = /^art\/(scenes|focus|portraits|items|deaths)\/.+\.png$/;
const old = git('ls-tree', '-r', BEFORE, 'art').trim().split('\n').map((l) => l.split(/\s+/)).filter((x) => STORY.test(x[3])).map((x) => [x[3], x[2]]);
const from = new Map(MAP.moved.map((m) => [m.from, m]));
check('move', 'the map lists exactly the ' + old.length + ' story images of game ' + BEFORE.slice(0, 7) + ', at their blobs', old.length === 712 && MAP.moved.length === 712 && old.every(([p, b]) => from.has(p) && from.get(p).blob === b));
check('move', 'no two images moved to one place, also where capitals do not count', new Set(MAP.moved.map((m) => m.to.toLowerCase())).size === MAP.moved.length);
const bad = MAP.moved.filter((m) => { const f = path.join(ROOT, m.to); return !fs.existsSync(f) || blob(fs.readFileSync(f)) !== FR.gitBlob(m.to, m.blob); });
check('move', 'every image is at its new place, byte for byte the same, apart from the ' + FR.byPath.size + ' approved final release corrections (each at its corrected bytes)', bad.length === 0 && FR.byPath.size === 14 && [...FR.byPath.keys()].every((p) => MAP.moved.some((m) => m.to === p)), bad.slice(0, 5));
const other = (rev) => git('ls-tree', '-r', rev, 'art/ui', 'art/actions');
check('move', 'art/ui and art/actions did not move or change', git('diff', '--name-only', BEFORE, '--', 'art/ui', 'art/actions').trim() === '' && other(BEFORE).length > 0);

// 2. Folders. Later chapters add to MAP.chapters and their own files; every rule below then covers them.
const files = git('ls-files', '--cached', '--others', '--exclude-standard', 'art').trim().split('\n').filter((f) => fs.existsSync(path.join(ROOT, f)));
const images = files.filter((f) => STORY.test(f)), CH = new Set(MAP.chapters);
const DEPTH = { scenes: 5, focus: 5, portraits: 5, items: 4, deaths: 4 };
const misplaced = images.filter((f) => { const p = f.split('/'); return p.length !== DEPTH[p[1]] || !CH.has(p[2]) || (p.length === 5 && !/^[a-z0-9_]+$/.test(p[3])) || !/^[a-z0-9_-]+\.png$/.test(p[p.length - 1]); });
check('folders', 'every story image is at art/<type>/<chapter>/[<location or character>/]<image>.png (' + images.length + ')', images.length >= 712 && misplaced.length === 0, misplaced.slice(0, 5));
check('folders', 'the chapter folders are numbered from Ch0 in order', MAP.chapters.every((c, i) => new RegExp('^Ch' + i + '_[a-z_]+$').test(c)) && MAP.chapters.length === Object.keys(story.chapters).length);
const chOf = (c) => MAP.chapters[Object.keys(story.chapters).indexOf(c)];
check('folders', 'every fatal ending\'s picture is in its own chapter\'s folder (42 with Chapter 9\'s, docs/119)', DEATHS.length === 42 && DEATHS.every((e) => { const c = chOf(e.id.split(':')[0]); return e.art && e.art.path.startsWith('art/deaths/' + c + '/'); }), DEATHS.filter((e) => e.art && !e.art.path.startsWith('art/deaths/' + chOf(e.id.split(':')[0]) + '/')).map((e) => e.id));
const late = []; // a scene may be reused later, never shown before its own chapter
for (const [c, ch] of Object.entries(story.chapters)) for (const [id, n] of Object.entries(ch.nodes)) { const p = story.assets.scenes[n.scene || ch.scene]; if (p && MAP.chapters.indexOf(p.split('/')[2]) > Object.keys(story.chapters).indexOf(c)) late.push(c + ':' + id + ' ' + p); }
check('folders', 'no scene is filed under a chapter later than one that shows it', late.length === 0, late.slice(0, 5));

// 3. The build and everything that ships.
const tracked = new Set(files), named = new Set();
const scan = (v) => { if (typeof v === 'string') { if (/^art\/.+\.png$/.test(v)) named.add(v); } else if (v && typeof v === 'object') Object.values(v).forEach(scan); };
scan(story); scan(build.art); scan(DEATHS);
const missing = [...named].filter((p) => !tracked.has(p));
check('build', 'every image the build names is a file at exactly that spelling (' + named.size + ')', named.size > 600 && missing.length === 0, missing.slice(0, 5));
const ship = git('ls-files', 'game/js', 'game/content', 'game/index.html', 'story', 'art/*.json').trim().split('\n').filter((f) => f !== 'art/layout-map.json' && fs.existsSync(path.join(ROOT, f)));
const stale = []; // "source" fields pin files of other commits; prose (notes) may tell an image's history
const walkJson = (f, v, key) => { if (typeof v === 'string') { if (from.has(v) && key !== 'source') stale.push(f + ' ' + v); } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walkJson(f, x, Array.isArray(v) ? key : k)); };
for (const f of ship) {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (f.endsWith('.json')) walkJson(f, JSON.parse(t), null);
  else for (const m of t.matchAll(/["'`](art\/[^"'`\s]+\.png)["'`]/g)) if (from.has(m[1])) stale.push(f + ' ' + m[1]);
}
check('build', 'no file the game ships or builds from still names an old place (' + ship.length + ' files)', stale.length === 0, stale.slice(0, 5));

// 4. Saves of the last build with the old paths.
const box = {}, ctx = vm.createContext({ window: box });
const part = (f) => vm.runInContext(git('show', BEFORE + ':tools/review/' + f), ctx);
part('review-starts.generated.js');
const RS = box.REVIEW_STARTS;
RS.parts.forEach(part);
const lost = []; let n = 0;
for (const s of RS.starts) {
  const was = JSON.parse(s.save), m = Rules.migrate(story, s.save); n++;
  const ok = m.ok && m.state.chapter === was.state.chapter && m.state.node === was.state.node && JSON.stringify(m.state.inventory) === JSON.stringify(was.state.inventory)
    && Object.keys(was.state.flags).every((k) => JSON.stringify(m.state.flags[k]) === JSON.stringify(was.state.flags[k])) && JSON.stringify(m.state.checks) === JSON.stringify(was.state.checks)
    && Rules.view(story, m.state).cards.length > 0;
  if (!ok) lost.push(s.id + (m.ok ? '' : ': ' + m.reason));
}
check('saves', 'those saves carry the old build\'s version, not this one\'s', RS.version !== story.version, [RS.version, story.version]);
check('saves', 'all ' + n + ' of its saves restore in this build: same place, inventory, marks and checks, ready to go on', n === 579 && lost.length === 0, lost.slice(0, 5));

console.log('Art layout (docs/118): ' + pass + '/' + (pass + fail) + ' passed');
if (fail) process.exitCode = 1;
