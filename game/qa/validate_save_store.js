#!/usr/bin/env node
// Save integrity without a browser (docs/120; final release register FR68, FR01, FR02, FR78): js/save-store.js driven by
// two simulated tabs over one simulated disk, so every order of events and every failure is exact and repeatable.
//   disk    one localStorage for the origin; a tab may be made to see it late (as separate browser processes do), and any
//           single read or write may be made to fail, to lie, or to run out of room;
//   guard   IndexedDB reduced to what the store uses: readwrite transactions run one at a time, in the order they were
//           asked for; it may be missing, silent, or wiped.
// Also: nothing but js/save-store.js touches the saved game, nothing but js/dev-switches.js reads switches from the
// address, and the staged site has neither the switches nor their line.
// The same behaviour in real browsers, with their own quota and their own tabs: game/qa/run_save_integrity_qa.js.
//   node game/qa/validate_save_store.js        writes game/qa/save_store_results.json (not committed)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SRC = read('game/js/save-store.js');
const KEY = 'cyoa-save:t';
const results = [];
const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok }); if (!ok) console.error('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700))); };
const backupKey = (raw) => KEY + (raw[0] === '{' ? ':replaced' : ':refused');

// The simulated origin.
function origin(init) {
  const o = { disk: Object.assign({}, init), writes: [], capacity: Infinity, heads: {}, opens: 0, idb: 'ok', queue: Promise.resolve() };
  o.used = (d) => Object.keys(d).reduce((n, k) => n + k.length + d[k].length, 0);
  // One readwrite transaction at a time: the next waits until the running one has completed or been aborted.
  o.indexedDB = {
    open() {
      const req = {};
      o.opens++;
      if (o.idb === 'silent') return req;
      if (o.idb === 'denied') { setTimeout(() => req.onerror && req.onerror(), 0); req.error = new Error('denied'); return req; }
      setTimeout(() => {
        req.result = {
          createObjectStore() {}, close() {},
          transaction() {
            let release; const turn = o.queue; o.queue = new Promise((r) => { release = r; });
            const tx = { pending: {}, over: false, abort() { if (tx.over) return; tx.over = true; release(); if (tx.onabort) setTimeout(tx.onabort, 0); } };
            tx.objectStore = () => ({
              get(k) {
                const g = {};
                turn.then(() => { if (tx.over) return; g.result = o.heads[k]; g.onsuccess();
                  setTimeout(() => { if (tx.over) return; tx.over = true; if (o.idb === 'nocommit') { release(); tx.error = new Error('quota'); return tx.onabort(); } Object.assign(o.heads, tx.pending); release(); tx.oncomplete(); }, 0); });
                return g;
              },
              put(v, k) { tx.pending[k] = v; }
            });
            return tx;
          }
        };
        if (req.onupgradeneeded) req.onupgradeneeded();
        req.onsuccess();
      }, 0);
      return req;
    }
  };
  return o;
}
// One tab: its own script, its own view of the disk. t.stale = a snapshot it still sees (cleared when it catches up).
function tab(o) {
  const t = { stale: null, failGet: null, failSet: null, lie: null };
  const ls = {
    getItem(k) { if (t.failGet && t.failGet(k)) throw new Error('read'); const d = t.stale || o.disk; if (t.lie && t.lie(k)) return 'garbled'; return k in d ? d[k] : null; },
    setItem(k, v) { if (t.failSet && t.failSet(k, v)) throw new Error('quota'); const next = Object.assign({}, o.disk, { [k]: v }); if (o.used(next) > o.capacity) throw new Error('quota'); o.disk = next; if (t.stale) t.stale = Object.assign({}, t.stale, { [k]: v }); o.writes.push([k, v]); },
    removeItem(k) { if (t.failSet && t.failSet(k, null)) throw new Error('remove'); o.disk = Object.assign({}, o.disk); delete o.disk[k]; o.writes.push([k, null]); }
  };
  const window = { CYOA_GAME: {}, indexedDB: o.indexedDB };
  Object.defineProperty(window, 'localStorage', { get() { if (t.denied) throw new Error('denied'); return ls; } });
  vm.runInNewContext(SRC, { window, setTimeout: (f, ms) => setTimeout(f, ms >= 1000 ? 30 : ms), clearTimeout, Promise, Date, Math, Error });
  t.store = window.CYOA_GAME.saveStore(KEY);
  return t;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const OLD = '{"old":"visit 130"}', PRIOR = '{"prior":"backup"}', NEW = '{"new":"visit 1"}', B1 = '{"b":131}', B2 = '{"b":134}';

(async () => {
  // Reading -----------------------------------------------------------------------------------------
  {
    const g = 'reading', o = origin({ [KEY]: OLD });
    const t = tab(o), r = await t.store.probe();
    check(g, 'a record on file is read as its exact bytes', r.access === 'record' && r.raw === OLD, r);
    check(g, 'an empty slot is none', (await tab(origin({})).store.probe()).access === 'none');
    const f = tab(o); f.failGet = () => true;
    const d = tab(o); d.denied = true;
    check(g, 'a failed read and denied storage are unreadable, never none', (await f.store.probe()).access === 'unreadable' && (await d.store.probe()).access === 'unreadable');
    check(g, 'reading writes nothing', o.writes.length === 0);
    const once = tab(o); let n = 0; once.failGet = () => n++ === 0; await once.store.probe(); once.failGet = null;
    const w = await once.store.write(NEW, backupKey);
    check(g, 'a record that could not be read at first is not replaced once it can be: the write is refused as changed', w.why === 'changed' && w.intact && o.disk[KEY] === OLD && o.writes.length === 0, w);
  }
  // Replacing ---------------------------------------------------------------------------------------
  {
    const g = 'replacing', o = origin({ [KEY]: OLD, [KEY + ':replaced']: PRIOR }), t = tab(o);
    await t.store.probe();
    const w = await t.store.write(NEW, backupKey);
    check(g, 'the record goes to the backup byte for byte before it is replaced; the earlier backup rotates out; nothing is ever removed', w.ok && o.disk[KEY] === NEW && o.disk[KEY + ':replaced'] === OLD && same(o.writes, [[KEY + ':replaced', OLD], [KEY, NEW]]), o.writes);
    const w2 = await t.store.write(B1);
    check(g, 'an ordinary save writes the record only', w2.ok && o.disk[KEY] === B1 && o.disk[KEY + ':replaced'] === OLD && o.writes.length === 3);
    const bad = origin({ [KEY]: 'not json', [KEY + ':replaced']: PRIOR }), u = tab(bad); await u.store.probe(); await u.store.write(NEW, backupKey);
    check(g, 'an incompatible record goes to :refused and leaves :replaced alone', bad.disk[KEY + ':refused'] === 'not json' && bad.disk[KEY + ':replaced'] === PRIOR && bad.disk[KEY] === NEW);
    const e = origin({}), v = tab(e); await v.store.probe();
    check(g, 'with nothing on file nothing is backed up', (await v.store.write(NEW, backupKey)).ok && same(Object.keys(e.disk), [KEY]));
  }
  // Failures: after each one the record is exactly as it was, and so is the earlier backup ---------------
  const failures = {
    'the backup cannot be written': (t) => { t.failSet = (k) => /:replaced$/.test(k); },
    'the backup reads back wrong': (t, o) => { t.lie = (k) => /:replaced$/.test(k) && o.disk[k] === OLD; },
    'the backup cannot be read back': (t, o) => { t.failGet = (k) => /:replaced$/.test(k) && o.disk[k] === OLD; },
    'the earlier backup cannot be read': (t) => { t.failGet = (k) => /:replaced$/.test(k); },
    'the new record cannot be written': (t) => { t.failSet = (k, v) => k === KEY && v === NEW; },
    'the new record reads back wrong': (t, o) => { t.lie = (k) => k === KEY && o.disk[k] === NEW; },
    'nothing can be written': (t) => { t.failSet = () => true; },
    'there is no room for a second copy': (t, o) => { o.capacity = o.used(o.disk) + 5; }
  };
  for (const name of Object.keys(failures)) {
    const o = origin({ [KEY]: OLD + ' '.repeat(40), [KEY + ':replaced']: PRIOR }), t = tab(o), was = o.disk;
    if (name !== 'there is no room for a second copy') o.disk = was; else o.disk[KEY] = OLD + 'x'.repeat(400);
    if (/reads back|read back/.test(name)) o.disk[KEY] = OLD;
    const before = Object.assign({}, o.disk);
    await t.store.probe();
    failures[name](t, o);
    const w = await t.store.write(NEW, backupKey);
    t.failSet = t.failGet = t.lie = null;
    check('failures', name + ': refused, the record and the earlier backup are byte for byte as they were, and it says so', !w.ok && /^(backup|write)$/.test(w.why) && w.intact && same(o.disk, before), { w, disk: Object.keys(o.disk).map((k) => [k, o.disk[k].slice(0, 30)]) });
    o.capacity = Infinity;
    const again = await t.store.write(NEW, backupKey);
    check('failures', name + ': once the cause is gone the same write succeeds, backup first', again.ok && o.disk[KEY] === NEW && o.disk[KEY + ':replaced'] === before[KEY], again);
  }
  {
    const g = 'failures', o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe();
    t.failSet = () => true; const bad = await t.store.write(B1); t.failSet = null;
    const good = await t.store.write(B2);
    check(g, 'an ordinary save that fails leaves the last good record, and the next step is saved again over it', bad.why === 'write' && bad.intact && good.ok && o.disk[KEY] === B2);
    t.failGet = () => true; const blind = await t.store.write(B1); t.failGet = null;
    check(g, 'a record that cannot be read is never written over', blind.why === 'unreadable' && o.disk[KEY] === B2, blind);
  }
  // Two tabs ----------------------------------------------------------------------------------------
  const two = async () => { const o = origin({ [KEY]: OLD }), a = tab(o), b = tab(o); await a.store.probe(); await b.store.probe(); return { o, a, b }; };
  {
    const g = 'two tabs';
    let { o, a, b } = await two();
    await b.store.write(B1); await b.store.write(B2);
    const late = await a.store.write('{"a":131}');
    check(g, 'the observed rollback (134 -> 131): the older tab is refused, the newer record stays', late.why === 'changed' && late.intact && o.disk[KEY] === B2);
    check(g, 'and it stays refused, whatever it tries', (await a.store.write(NEW, backupKey)).why === 'changed' && o.disk[KEY] === B2 && !(KEY + ':replaced' in o.disk));
    ({ o, a, b } = await two());
    const both = await Promise.all([a.store.write('{"steps":131,"door":"left"}'), b.store.write('{"steps":131,"door":"right"}')]);
    check(g, 'two steps at the same moment with the same step number: one is written, the other refused, never both', both.filter((w) => w.ok).length === 1 && both.filter((w) => w.why === 'changed').length === 1 && o.disk[KEY] === (both[0].ok ? '{"steps":131,"door":"left"}' : '{"steps":131,"door":"right"}'), both);
    ({ o, a, b } = await two());
    const race = await Promise.all([a.store.write(NEW, backupKey), b.store.write(B1)]);
    check(g, 'NEW GAME against a step in the other tab: the first is kept whole, the second refused; the replaced record is in the backup', race[0].ok && race[1].why === 'changed' && o.disk[KEY] === NEW && o.disk[KEY + ':replaced'] === OLD, race);
    ({ o, a, b } = await two());
    const race2 = await Promise.all([b.store.write(B1), a.store.write(NEW, backupKey)]);
    check(g, 'and in the other order: the step is kept, NEW GAME is refused and has backed nothing up', race2[0].ok && race2[1].why === 'changed' && o.disk[KEY] === B1 && !(KEY + ':replaced' in o.disk), race2);
    ({ o, a, b } = await two());
    a.stale = Object.assign({}, o.disk);
    await b.store.write(B2);
    const lag = await a.store.write(B1);
    check(g, 'a tab whose localStorage has not caught up yet is still refused (the guard\'s head has moved)', lag.why === 'changed' && o.disk[KEY] === B2, lag);
    ({ o, a, b } = await two());
    delete o.disk[KEY];
    const gone = await a.store.write(B1);
    check(g, 'a record removed from outside is changed too: it is not written back', gone.why === 'changed' && !(KEY in o.disk) && a.store.changed(), gone);
    o.disk[KEY] = B2;
    check(g, 'changed() tells a visit early, and only when the record is another one', a.store.changed() && !(await two()).a.store.changed());
    ({ o, a, b } = await two());
    await b.store.write(B1); await b.store.write(OLD);
    check(g, 'the same bytes written back by another tab (changed there and back) are still another tab\'s record', (await a.store.write(B2)).why === 'changed' && o.disk[KEY] === OLD);
  }
  // The guard itself --------------------------------------------------------------------------------
  {
    const g = 'guard';
    for (const how of ['denied', 'silent']) {
      const o = origin({ [KEY]: OLD }); o.idb = how; const t = tab(o), r = await t.store.probe(), w = await t.store.write(NEW, backupKey);
      check(g, 'IndexedDB ' + how + ': the record can still be read, and nothing is written unguarded', r.raw === OLD && w.why === 'guard' && w.intact && o.writes.length === 0, w);
    }
    const none = origin({ [KEY]: OLD }); none.indexedDB = undefined; const n = tab(none); await n.store.probe();
    check(g, 'no IndexedDB at all: the same', (await n.store.write(NEW)).why === 'guard' && none.disk[KEY] === OLD);
    const o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe(); await t.store.write(B1); o.heads = {};
    check(g, 'a wiped guard database: a record that is byte for byte the expected one may still be written', (await t.store.write(B2)).ok && o.disk[KEY] === B2);
    const c = origin({ [KEY]: OLD }), u = tab(c); await u.store.probe(); c.idb = 'nocommit';
    const w = await u.store.write(B1); c.idb = 'ok';
    check(g, 'a guard that could not note the write: the record is written and the same tab goes on', w.ok && c.disk[KEY] === B1 && (await u.store.write(B2)).ok && c.disk[KEY] === B2, w);
  }
  // Nobody goes round the store or the switches ------------------------------------------------------------
  {
    const g = 'source';
    const js = fs.readdirSync(path.join(ROOT, 'game/js')).filter((f) => f.endsWith('.js'));
    const using = (re) => js.filter((f) => re.test(read('game/js/' + f).replace(/^\s*\/\/.*$/gm, ''))).sort();
    check(g, 'only save-store.js and settings.js (its own key) write or remove stored data', same(using(/\.(setItem|removeItem|clear)\((?!\))/), ['save-store.js', 'settings.js']), using(/\.(setItem|removeItem|clear)\((?!\))/));
    check(g, 'only save-store.js uses IndexedDB', same(using(/indexedDB/), ['save-store.js']));
    check(g, 'only dev-switches.js reads the address for switches (story-flow.js reads it once more, to leave them out of the menu address)', same(using(/location\.(search|href|hash)/), ['dev-switches.js', 'story-flow.js'])
      && (read('game/js/story-flow.js').match(/location\.search/g) || []).length === 1);
    const dev = (search, hostname, protocol) => { const w = { CYOA_GAME: {} }; vm.runInNewContext(read('game/js/dev-switches.js'), { window: w, location: { search, hostname, protocol: protocol || 'https:' }, URLSearchParams }); return w.CYOA_GAME.dev; };
    check(g, 'the switches exist on a local page only', !!dev('?new', 'localhost') && !!dev('?new', '127.0.0.1') && !!dev('?new', '[::1]') && !!dev('?new', '', 'file:') && dev('?new', 'interstellarharvest.github.io') === undefined && dev('?new', 'localhost.example.org') === undefined);
    const odd = ['?new-game=0', '?newsletter=1', '?renew', '?utm_new=1', '?utm_campaign=new', '?x=new&y=seed'];
    check(g, 'names are exact: ' + odd.join(' ') + ' are no switch; ?new, ?a=b&new and ?%6eew are', odd.every((q) => !['new', 'seed', 'nosave', 'nomenu'].some((n) => dev(q, 'localhost').has(n))) && ['?new', '?a=b&new', '?%6eew'].every((q) => dev(q, 'localhost').has('new')));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ooo-site-'));
    try {
      execFileSync('node', [path.join(ROOT, 'tools/pages/site.js'), 'build', path.join(dir, 'site')], { cwd: ROOT, stdio: 'pipe' });
      const page = fs.readFileSync(path.join(dir, 'site/game/index.html'), 'utf8');
      check(g, 'the staged site has neither the switches nor a mention of them, and is otherwise the same page', !fs.existsSync(path.join(dir, 'site/game/js/dev-switches.js')) && !/dev-switches|Development only/.test(page)
        && read('game/index.html').replace(/<!-- Development only:[^\n]*\n[^\n]*\n/, '') === page);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  const failed = results.filter((r) => !r.ok);
  fs.writeFileSync(path.join(__dirname, 'save_store_results.json'), JSON.stringify({ total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2) + '\n');
  console.log('Save store: ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed'));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
