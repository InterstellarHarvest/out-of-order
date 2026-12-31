// The PMO's reproduction (docs/final-release/BATCH-01-REVIEW.md on review/final-release-pmo-20261230), word for word, on the
// simulator of game/qa/validate_save_store.js.   node docs/123_save_integrity_1a/tools/pmo-reproduction.js <save-store.js>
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
const ROOT = path.resolve(__dirname, '../../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SRC = fs.readFileSync(process.argv[2], 'utf8');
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
for (let scenario of ["control","abort","reprobe","first-probe"]) {
 let o=origin({[KEY]:OLD}), a=tab(o),b=tab(o);
 if(scenario!=="first-probe") await a.store.probe();
 await b.store.probe();
 a.stale={...o.disk}
 if(scenario==="abort")o.idb="nocommit";
 let first=await b.store.write(B2);
 o.idb="ok";
 if(scenario==="reprobe"||scenario==="first-probe") await a.store.probe();
 let second=await a.store.write(B1);
 console.log(scenario,JSON.stringify(first),JSON.stringify(second),o.disk[KEY])
}
})()
