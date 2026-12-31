#!/usr/bin/env node
// Save integrity without a browser (docs/120, docs/123; final release register FR68, FR01, FR02, FR78): js/save-store.js
// driven by simulated tabs over one simulated disk, so every order of events and every failure is exact and repeatable.
//   disk    one localStorage for the origin; a tab may be made to see it late, for as long as the test likes (real
//           browsers were never seen to: docs/123), and any single read or write may be made to fail, to lie, or to
//           run out of room;
//   guard   IndexedDB reduced to what the store uses: readwrite transactions run one at a time, in the order they were
//           asked for; it may be missing, silent, or wiped, and any one transaction may be made to fail to commit after
//           its work has run, or never to answer (o.idb as a function of the transaction's number);
//   clock   o.skew moves every tab's clock on, so "a later page load" needs no waiting.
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
  const o = { disk: Object.assign({}, init), writes: [], capacity: Infinity, heads: {}, opens: 0, idb: 'ok', skew: 0, queue: Promise.resolve() };
  o.used = (d) => Object.keys(d).reduce((n, k) => n + k.length + d[k].length, 0);
  // One readwrite transaction at a time: the next waits until the running one has completed or been aborted.
  o.indexedDB = {
    open() {
      const req = {};
      const mode = typeof o.idb === 'function' ? o.idb(++o.opens) || 'ok' : (o.opens++, o.idb);
      if (mode === 'silent') return req;
      if (mode === 'denied') { setTimeout(() => req.onerror && req.onerror(), 0); req.error = new Error('denied'); return req; }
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
                  setTimeout(() => { if (tx.over) return; tx.over = true; if (mode === 'nocommit') { release(); tx.error = new Error('quota'); return tx.onabort(); } Object.assign(o.heads, tx.pending); release(); tx.oncomplete(); }, 0); });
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
  vm.runInNewContext(SRC, { window, setTimeout: (f, ms) => setTimeout(f, ms >= 1000 ? 30 : ms), clearTimeout, Promise, Date: { now: () => Date.now() + o.skew }, Math, Error });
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
    check(g, 'a record on file is read as its exact bytes', r.access === 'found' && r.raw === OLD, r);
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
    const wiped = await t.store.write(B2);
    check(g, 'a wiped guard database: the mark this tab held is gone, so it is refused and nothing is written', wiped.why === 'changed' && wiped.intact && o.disk[KEY] === B1, wiped);
    check(g, 'and looked at again, the record is taken as one from before there were marks: the next write succeeds', (await t.store.probe()).raw === B1 && (await t.store.write(B2)).ok && o.disk[KEY] === B2);
    const c = origin({ [KEY]: OLD }), u = tab(c); await u.store.probe(); c.idb = 'nocommit';
    const w = await u.store.write(B1); c.idb = 'ok';
    check(g, 'a claim that could not be committed: nothing is written and it says so; the same tab goes on once the guard works', w.why === 'guard' && w.intact && c.disk[KEY] === OLD && c.writes.length === 0 && (await u.store.write(B2)).ok && c.disk[KEY] === B2, w);
    // The guard lost between a write's claim and its bytes (transaction 3 of this origin: probe, claim, bytes).
    for (const how of ['denied', 'silent']) {
      const d = origin({ [KEY]: OLD }), v = tab(d); await v.store.probe(); d.idb = (n) => (n === 3 ? how : 'ok');
      const lost = await v.store.write(B1, backupKey);
      check(g, 'IndexedDB ' + how + ' after the claim: no byte is written, no backup made, and the next step is saved', lost.why === 'guard' && lost.intact && d.writes.length === 0 && (await v.store.write(B2)).ok && d.disk[KEY] === B2, lost);
    }
  }
  // Marks and the bytes they name (docs/123; the PMO's review of Batch 1) ----------------------------------
  {
    const g = 'marks';
    // The PMO's reproduction, as it was written: a tab's view of the disk held at 130 while another writes 134.
    const pmo = async (scenario) => {
      const o = origin({ [KEY]: OLD }), a = tab(o), b = tab(o);
      if (scenario !== 'first-probe') await a.store.probe();
      await b.store.probe();
      a.stale = Object.assign({}, o.disk);
      if (scenario === 'abort') o.idb = 'nocommit';
      const first = await b.store.write(B2), between = o.disk[KEY];
      o.idb = 'ok';
      let seen = null;
      if (scenario === 'reprobe' || scenario === 'first-probe') seen = await a.store.probe();
      const second = await a.store.write(B1);
      return { o, a, b, first, between, seen, second, disk: o.disk[KEY] };
    };
    let r = await pmo('control');
    check(g, 'PMO control: 134 is saved, the stale tab\'s 131 is refused as changed', r.first.ok && r.second.why === 'changed' && r.second.intact && r.disk === B2, r.second);
    r = await pmo('abort');
    check(g, 'PMO abort: a write whose transaction fails writes nothing and says so (it does not report success); 131 then replaces 130, not 134', r.first.why === 'guard' && r.first.intact && r.between === OLD && r.second.ok && r.disk === B1, [r.first, r.second]);
    r = await pmo('reprobe');
    check(g, 'PMO reprobe: the stale tab looks again, is told the record cannot be reached, and its 131 is refused; 134 stays', r.first.ok && r.seen.access === 'unreadable' && r.seen.raw === null && !r.second.ok && r.second.why === 'unreadable' && r.second.intact && r.disk === B2, [r.seen, r.second]);
    r = await pmo('first-probe');
    check(g, 'PMO first-probe: the same when the stale tab\'s first look is the stale one', r.first.ok && r.seen.access === 'unreadable' && !r.second.ok && r.second.why === 'unreadable' && r.disk === B2, [r.seen, r.second]);
    {
      const { o, a } = r;
      for (let i = 0; i < 3; i++) await a.store.probe();
      o.skew += 60000;
      const late = await a.store.probe(), again = await a.store.write(B1, backupKey);
      check(g, 'that page never takes the old bytes, however often it looks and however long it waits; nothing is backed up or written', late.access === 'unreadable' && !again.ok && o.disk[KEY] === B2 && !(KEY + ':replaced' in o.disk), [late, again]);
      const fresh = tab(o), f = await fresh.store.probe();
      check(g, 'a page that sees the disk as it is finds 134, and saves on from it', f.access === 'found' && f.raw === B2 && f.settle === 0 && (await fresh.store.write('{"b":135}')).ok && o.disk[KEY] === '{"b":135}', f);
    }
    // The transaction that fails AFTER localStorage was written (the claim is transaction 3; the bytes are 4).
    {
      const o = origin({ [KEY]: OLD }), a = tab(o), b = tab(o); await a.store.probe(); await b.store.probe();
      a.stale = Object.assign({}, o.disk);
      o.idb = (n) => (n === 4 ? 'nocommit' : 'ok');
      const first = await b.store.write(B2);
      o.idb = 'ok';
      const second = await a.store.write(B1);
      check(g, 'bytes written, then their transaction fails: the committed claim names them, so 134 is saved and the stale tab is refused', first.ok && o.disk[KEY] === B2 && second.why === 'changed' && second.intact, [first, second]);
      const seen = await a.store.probe(), third = await a.store.write(B1);
      check(g, 'and refused again after looking again', seen.access === 'unreadable' && !third.ok && o.disk[KEY] === B2, [seen, third]);
      check(g, 'the tab that wrote goes on saving, and a fresh page finds its record', (await b.store.write('{"b":135}')).ok && (await tab(o).store.probe()).raw === '{"b":135}');
    }
    // A write that fails leaves the mark naming the record that is there.
    {
      const o = origin({ [KEY]: OLD, [KEY + ':replaced']: PRIOR }), t = tab(o); await t.store.probe();
      t.failSet = (k) => /:replaced$/.test(k); const w = await t.store.write(NEW, backupKey); t.failSet = null;
      const f = await tab(o).store.probe();
      check(g, 'after a refused replacement a fresh page finds the kept record, with no doubt about it', w.why === 'backup' && f.access === 'found' && f.raw === OLD && f.settle === 0, [w, f]);
    }
    // A page closed between its claim and its bytes (the claim is transaction 2; the bytes never come).
    {
      const o = origin({ [KEY]: OLD }), b = tab(o); await b.store.probe(); o.idb = (n) => (n === 3 ? 'silent' : 'ok');
      const cut = await b.store.write(B2); o.idb = 'ok';
      const p1 = tab(o), s1 = await p1.store.probe(), s1b = await p1.store.probe(), p2 = tab(o), s2 = await p2.store.probe();
      check(g, 'a write cut off after its claim: the record is the old one, whole; the first page to look cannot tell, says so, and asks to be loaded again', !cut.ok && o.disk[KEY] === OLD && s1.access === 'unreadable' && s1.settle > 2000 && s1.settle <= 2200 && s1b.access === 'unreadable', [cut, s1, s1b]);
      check(g, 'another page at once: still too soon', s2.access === 'unreadable' && s2.settle > 0 && s2.settle <= 2200 && !(await p2.store.write(NEW, backupKey)).ok && o.disk[KEY] === OLD, s2);
      o.skew += 2100;
      const p3 = tab(o), s3 = await p3.store.probe();
      check(g, 'a later page load that sees the same bytes takes them as on file', s3.access === 'found' && s3.raw === OLD && s3.settle === 0, s3);
      check(g, 'and replaces them as usual, backup first; the earlier pages stay refused', (await p3.store.write(NEW, backupKey)).ok && o.disk[KEY] === NEW && o.disk[KEY + ':replaced'] === OLD && (await p1.store.write(B1)).ok === false && (await b.store.write(B1)).why === 'changed' && o.disk[KEY] === NEW);
    }
    // An old record put back by hand (the backup copied over the record, say): the same doubt, settled the same way.
    {
      const o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe(); await t.store.write(NEW, backupKey); await t.store.write(B1);
      o.disk = Object.assign({}, o.disk, { [KEY]: o.disk[KEY + ':replaced'] });
      const p1 = tab(o), s1 = await p1.store.probe();
      o.skew += 2100;
      const s1b = await p1.store.probe(), p2 = tab(o), s2 = await p2.store.probe();
      check(g, 'a replaced record put back from outside: the page that saw it first never takes it; a later page load does', s1.access === 'unreadable' && s1.settle > 0 && s1b.access === 'unreadable' && s2.access === 'found' && s2.raw === OLD && (await p2.store.write(B2)).ok && o.disk[KEY] === B2, [s1, s1b, s2]);
      check(g, 'the tab that had been playing is told the record changed', (await t.store.write('{"b":132}')).why === 'changed' && o.disk[KEY] === B2);
    }
    // A record removed from outside and then looked at afresh.
    {
      const o = origin({}), t = tab(o); await t.store.probe(); await t.store.write(NEW); await t.store.write(B1);
      o.disk = {};
      const s1 = await tab(o).store.probe();
      o.skew += 2100;
      const p2 = tab(o), s2 = await p2.store.probe();
      check(g, 'an empty slot where the mark knows a record once began: not taken for no record by the page that sees it first (NEW GAME there would back nothing up)', s1.access === 'unreadable' && s2.access === 'none' && (await p2.store.write(NEW, backupKey)).ok, [s1, s2]);
    }
    // Bytes the mark never named: an earlier build, or a tool, wrote them after the mark. They are on file.
    {
      const o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe(); await t.store.write(B1);
      o.disk = Object.assign({}, o.disk, { [KEY]: '{"foreign":140}' });
      const p = tab(o), s = await p.store.probe();
      check(g, 'a record written since by a build without marks is taken at once, and saved on from', s.access === 'found' && s.raw === '{"foreign":140}' && s.settle === 0 && (await p.store.write('{"foreign":141}', backupKey)).ok && o.disk[KEY + ':replaced'] === '{"foreign":140}', s);
      check(g, 'and the tab it overtook is refused', (await t.store.write(B2)).why === 'changed' && o.disk[KEY] === '{"foreign":141}');
      // The same when the new mark cannot be stored: the bytes are still held, under the mark that is there.
      const q = origin({ [KEY]: OLD }), u = tab(q); await u.store.probe(); await u.store.write(B1);
      q.disk = Object.assign({}, q.disk, { [KEY]: '{"foreign":140}' });
      const v = tab(q); q.idb = 'nocommit'; const sv = await v.store.probe(); q.idb = 'ok';
      check(g, 'the same when that look\'s own transaction fails', sv.raw === '{"foreign":140}' && (await v.store.write(B2)).ok && q.disk[KEY] === B2 && (await u.store.write(B1)).why === 'changed', sv);
    }
    // A look while another tab's write is between its claim and its bytes waits for the bytes.
    {
      const o = origin({ [KEY]: OLD }), b = tab(o), c = tab(o); await b.store.probe();
      const [w, s] = await Promise.all([b.store.write(B2), c.store.probe()]);
      check(g, 'a look that falls between another tab\'s claim and its bytes looks again and finds the new record', w.ok && s.access === 'found' && s.raw === B2 && s.settle === 0, s);
    }
    // Development starts (?nomenu and the like, never on the public site) take what a tool put there.
    {
      const o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe(); await t.store.write(B1);
      o.disk = Object.assign({}, o.disk, { [KEY]: OLD });
      const p = tab(o), s = await p.store.probe({ trust: true });
      check(g, 'probe({ trust }) takes a re-seeded record at once, under a new mark', s.access === 'found' && s.raw === OLD && (await p.store.write(B2)).ok && (await t.store.write(NEW)).why === 'changed' && o.disk[KEY] === B2, s);
    }
    // Same step number, different state, and a mark of an unknown kind.
    {
      const o = origin({ [KEY]: '{"steps":131,"door":"left"}' }), a = tab(o), b = tab(o); await a.store.probe(); await b.store.probe();
      await b.store.write('{"steps":131,"door":"right"}');
      check(g, 'two records with the same step number are two records: the other tab is refused', (await a.store.write('{"steps":132,"door":"left"}')).why === 'changed' && o.disk[KEY] === '{"steps":131,"door":"right"}');
      const e = origin({ [KEY]: OLD }); e.heads[KEY] = 'k3xq-an-earlier-token'; const t = tab(e), s = await t.store.probe();
      check(g, 'a mark of a kind this build does not know counts as none: the record is read, and written over only byte for byte', s.raw === OLD && (await t.store.write(B1)).ok && typeof e.heads[KEY] === 'object' && e.heads[KEY].sum !== undefined);
    }
    // Sixty-five saves on, the mark still knows the record it started from is long replaced.
    {
      const o = origin({ [KEY]: OLD }), t = tab(o); await t.store.probe();
      for (let i = 0; i < 60; i++) await t.store.write('{"b":' + i + '}');
      const a = tab(o); a.stale = { [KEY]: OLD };
      check(g, 'sixty saves on, a view still showing the first record is not taken', (await a.store.probe()).access === 'unreadable' && o.heads[KEY].past.length === 60);
    }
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
