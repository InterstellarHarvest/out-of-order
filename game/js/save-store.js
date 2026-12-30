// The saved game on disk (docs/120): the only file that reads, backs up or writes it. It knows no story and no rules.
//
// The record is one localStorage string under `key`; a replaced or refused record is kept under `key:replaced` or
// `key:refused` (one copy each, the latest). Three promises:
//
//   1. Nothing on file is replaced until its exact bytes have been copied to the backup key and read back. A step that
//      fails leaves the record as it was, puts the earlier backup back, and says why.
//   2. A tab writes only over the record it last read or wrote itself, compared byte for byte (never by step number).
//      Anything else on file, or nothing where there was something, is `changed`, and is left alone.
//   3. Two tabs never do either at the same time. Every read-compare-write runs inside one IndexedDB readwrite
//      transaction, which the browser runs one at a time for the whole origin. The transaction also carries the `head`, a
//      token new with every write: localStorage may reach another tab a moment late, a committed transaction does not, so
//      a tab whose localStorage has not caught up yet still sees that somebody else has written.
//
// Without IndexedDB there is no safe way to write, so nothing is written (why: 'guard') and the caller tells the player.
//
//   probe()                    -> { access: 'none' | 'record' | 'unreadable', raw }     what is on file; becomes `expected`
//   write(text)                -> { ok } | { ok: false, why, intact }                    over the expected record
//   write(text, backupKeyOf)   the same, keeping what it replaces under backupKeyOf(raw) first
//     why: 'changed' | 'unreadable' | 'backup' | 'write' | 'guard'; intact: the record was read back unchanged afterwards
//   changed()                  -> true when the record is visibly not the expected one (an early warning, never the guard)
(function () {
  'use strict';
  var G = (window.CYOA_GAME = window.CYOA_GAME || {});
  var DB = 'cyoa-save-guard', STORE = 'heads';
  // Only for a database that never answers: the work is then given up (and can no longer run), never done unguarded.
  var GIVE_UP_MS = 5000;

  function disk() { try { return window.localStorage; } catch (e) { return null; } }
  // { ok, raw }: an error is never the same thing as an empty slot.
  function read(key) {
    try { var ls = disk(); return ls ? { ok: true, raw: ls.getItem(key) } : { ok: false }; } catch (e) { return { ok: false }; }
  }
  // True only when the bytes were read back.
  function put(key, text) {
    try {
      if (text === null) disk().removeItem(key); else disk().setItem(key, text);
    } catch (e) { return false; }
    var r = read(key);
    return r.ok && r.raw === text;
  }
  function token() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }

  // Runs work(head) alone among all tabs of the origin. work returns { value, head }; a new head is stored with it.
  // Resolves { value, head } with the head as it really stands; rejects only if work never ran.
  function guarded(key, work) {
    return new Promise(function (resolve, reject) {
      var db = null, tx = null, ran = null, over = false;
      var timer = setTimeout(function () { end(new Error('save guard: no answer')); }, GIVE_UP_MS);
      function end(err) {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (err && tx) try { tx.abort(); } catch (e) { /* already over */ }
        if (db) db.close();
        if (ran) resolve({ value: ran.value, head: err ? ran.before : ran.head });
        else reject(err || new Error('save guard: nothing ran'));
      }
      try {
        var req = window.indexedDB.open(DB, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
        req.onerror = function () { end(req.error || new Error('save guard: not available')); };
        req.onsuccess = function () {
          db = req.result;
          if (over) return db.close();
          try {
            tx = db.transaction(STORE, 'readwrite');
            var store = tx.objectStore(STORE);
            tx.oncomplete = function () { end(null); };
            tx.onabort = tx.onerror = function () { end(tx.error || new Error('save guard: aborted')); };
            var get = store.get(key);
            get.onsuccess = function () {
              if (over) return tx.abort();
              var before = get.result === undefined ? null : get.result;
              var done = work(before);
              ran = { value: done.value, before: before, head: done.head };
              if (done.head !== before) store.put(done.head, key);
            };
          } catch (e) { end(e); }
        };
      } catch (e) { end(e); }
    });
  }

  G.saveStore = function (key) {
    var expected = { raw: null, head: null };

    function probe() {
      var look = function (head) {
        var r = read(key);
        return { value: { access: !r.ok ? 'unreadable' : r.raw === null ? 'none' : 'record', raw: r.ok ? r.raw : null }, head: head };
      };
      return guarded(key, look).catch(function () { return look(null); }).then(function (r) {
        expected = { raw: r.value.raw, head: r.head };
        return r.value;
      });
    }

    function write(text, backupKeyOf) {
      return guarded(key, function (head) {
        var no = function (why, intact) { return { value: { ok: false, why: why, intact: !!intact }, head: head }; };
        var now = read(key);
        if (!now.ok) return no('unreadable');
        // A missing head only means the browser dropped the database: the bytes still have to match.
        if (now.raw !== expected.raw || (head !== null && head !== expected.head)) return no('changed', true);
        var kept = null;
        if (backupKeyOf && now.raw !== null) {
          kept = { key: backupKeyOf(now.raw) };
          var was = read(kept.key);
          if (!was.ok) return no('backup', read(key).raw === now.raw);
          kept.raw = was.raw;
          if (!put(kept.key, now.raw)) {
            if (read(kept.key).raw !== kept.raw) put(kept.key, kept.raw);
            return no('backup', read(key).raw === now.raw);
          }
        }
        if (!put(key, text)) {
          var same = read(key).raw === now.raw || put(key, now.raw);
          // Only with the record itself safe is the backup turned back to what it held.
          if (same && kept) put(kept.key, kept.raw);
          return no('write', same);
        }
        return { value: { ok: true }, head: token() };
      }).then(function (r) {
        if (r.value.ok) expected = { raw: text, head: r.head };
        return r.value;
      }, function () {
        return { ok: false, why: 'guard', intact: expected.raw !== null && read(key).raw === expected.raw };
      });
    }

    return {
      probe: probe,
      write: write,
      changed: function () { var r = read(key); return r.ok && r.raw !== expected.raw; }
    };
  };
})();
