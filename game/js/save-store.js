// The saved game on disk (docs/120, docs/123): the only file that reads, backs up or writes it. It knows no story and no rules.
//
// The record is one localStorage string under `key`; a replaced or refused record is kept under `key:replaced` or
// `key:refused` (one copy each, the latest). Its format is unchanged, and builds without this file still read it.
//
// Beside it, in IndexedDB, is the record's MARK: { id, sum, past }. id is new with every write; sum is the fingerprint
// of the bytes that write put on file; past holds the fingerprints of the records replaced before it. localStorage
// cannot be part of a transaction, so the mark is what ties "the version a tab is guarding" to "the bytes it replaces".
// Four promises:
//
//   1. Nothing on file is replaced until its exact bytes have been copied to the backup key and read back. A step that
//      fails leaves the record as it was, puts the earlier backup back, and says why.
//   2. A tab writes only over the record it last read or wrote itself: the bytes compared byte for byte (never by step
//      number) AND the mark still the one it holds. Anything else is `changed`, and is left alone.
//   3. Claim first. A write commits its mark (the new id, naming the new bytes) in one transaction, and only then puts
//      the bytes on file inside a second one, which checks that the mark is still its own. So a transaction that fails
//      can never leave new bytes under an old mark: either the claim failed and nothing was written, or the claim stands
//      and every other tab is refused by it. Nothing is ever turned back to older bytes to tidy up.
//   4. A tab takes a record as its own only when the mark vouches for the bytes it sees. Bytes the mark names: yes. Bytes
//      the mark has never heard of: somebody without a mark wrote them after it (an earlier build, a tool), so they are
//      what is on file: yes, under a new id. Bytes the mark says were REPLACED: this tab's view may be out of date, or
//      somebody may have put an old record back, and the two cannot be told apart from here. That page never writes
//      (access 'unreadable'). Only a later page load that sees the same bytes settles it (SETTLE_MS; probe's `settle`
//      tells the caller how long to wait before loading the page again).
//
// Without IndexedDB there is no safe way to write, so nothing is written (why: 'guard') and the caller tells the player.
// A record with no mark at all (every save made before this file existed) is taken as it is: bytes still have to match.
//
//   probe()                    -> { access: 'none' | 'found' | 'unreadable', raw, settle }   what is on file; becomes the
//                                 record this tab holds. settle > 0: unreadable only until another page load, that many ms on
//   probe({ trust: true })     the same, taking whatever is on file as put there on purpose (development starts only)
//   write(text)                -> { ok } | { ok: false, why, intact }                    over the held record
//   write(text, backupKeyOf)   the same, keeping what it replaces under backupKeyOf(raw) first
//     why: 'changed' | 'unreadable' | 'backup' | 'write' | 'guard'; intact: the record was read back unchanged afterwards
//   changed()                  -> true when the record is visibly not the held one (an early warning, never the guard)
(function () {
  'use strict';
  var G = (window.CYOA_GAME = window.CYOA_GAME || {});
  var DB = 'cyoa-save-guard', STORE = 'heads';
  // Only for a database that never answers: the work is then given up (and can no longer run), never done unguarded.
  var GIVE_UP_MS = 5000;
  var PAST = 64;              // how many replaced records a mark remembers
  var LOOKS = [40, 120, 360]; // ms before looking again at bytes the mark says were replaced (a write may be landing)
  var SETTLE_MS = 2000;       // how much later another page load must see the same bytes for them to be what is on file
  var DOUBTS = 6;             // a doubt asks for the page again only this often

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
  var PAGE = token(); // this page load

  // A record's fingerprint: its length and two 32-bit hashes over every character. '-' is no record.
  function sum(raw) {
    if (raw === null) return '-';
    var a = 0x811c9dc5, b = 0x9e3779b9;
    for (var i = 0; i < raw.length; i++) {
      var c = raw.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13;
    }
    return raw.length.toString(36) + '.' + (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
  }
  // A mark as stored; anything else in its place (none, or an earlier form of it) is no mark.
  function marked(v) { return v && typeof v === 'object' && typeof v.id === 'string' && typeof v.sum === 'string' && Array.isArray(v.past) ? v : null; }
  function mark(id, s, past, doubt) { return { id: id, sum: s, past: past, doubt: doubt || null }; }
  function ring(past, s) { return past.filter(function (x) { return x !== s; }).concat(s).slice(-PAST); }

  // Runs work(mark) alone among all tabs of the origin. work returns { value, mark }; a mark is stored with it.
  // Resolves { value, committed }: committed false means the transaction failed after work ran, so no mark was stored.
  // Rejects only if work never ran.
  function locked(key, work) {
    return new Promise(function (resolve, reject) {
      var db = null, tx = null, ran = null, over = false;
      var timer = setTimeout(function () { end(new Error('save guard: no answer')); }, GIVE_UP_MS);
      function end(err) {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (err && tx) try { tx.abort(); } catch (e) { /* already over */ }
        if (db) db.close();
        if (ran) resolve({ value: ran.value, committed: !err });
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
              var done = work(marked(get.result));
              ran = { value: done.value };
              if (done.mark) store.put(done.mark, key);
            };
          } catch (e) { end(e); }
        };
      } catch (e) { end(e); }
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  G.saveStore = function (key) {
    var held = null;      // { raw, sum, id }: the record this tab may write over, and the mark it saw with it
    var doubted = false;  // the latest probe could not tell what is on file
    var claims = [];      // ids this tab asked to commit without hearing that they were: its own if they turn up

    function probe(opts) {
      var trust = !!(opts && opts.trust), looks = 0;
      var unreadable = function (settle) { return { access: 'unreadable', raw: null, settle: settle || 0 }; };
      var look = function () {
        var fallback = null, sure = true;
        return locked(key, function (m) {
          var r = read(key);
          if (!r.ok) return { value: { see: unreadable(), hold: null } };
          var s = sum(r.raw), see = { access: r.raw === null ? 'none' : 'found', raw: r.raw, settle: 0 };
          var hold = function (id) { return { raw: r.raw, sum: s, id: id }; };
          var take = function () { var id = token(); fallback = hold(m.id); return { value: { see: see, hold: hold(id) }, mark: mark(id, s, ring(m.past, m.sum)) }; };
          // No mark (a record from before there were marks), or the mark names these very bytes.
          if (!m) return { value: { see: see, hold: hold(null) } };
          if (s === m.sum) return m.doubt ? { value: { see: see, hold: hold(m.id) }, mark: mark(m.id, m.sum, m.past) } : { value: { see: see, hold: hold(m.id) } };
          // Bytes the mark has never named: written since by somebody who keeps no mark. They are what is on file.
          if (trust || m.past.indexOf(s) < 0) return take();
          // Bytes the mark says were replaced. A write may be between its claim and its bytes: look again shortly.
          if (looks < LOOKS.length) return { value: { again: LOOKS[looks] } };
          var d = m.doubt && m.doubt.sum === s ? m.doubt : null, now = Date.now();
          // Another page load saw the same bytes long enough ago: they are on file.
          if (d && d.page !== PAGE && now - d.at >= SETTLE_MS) { sure = false; return take(); }
          var next = d ? { sum: s, page: d.page, at: Math.min(d.at, now), n: d.n + 1 } : { sum: s, page: PAGE, at: now, n: 1 };
          var settle = next.n > DOUBTS ? 0 : Math.max(0, SETTLE_MS - (now - next.at)) + 200;
          return { value: { see: unreadable(settle), hold: null, doubt: true }, mark: mark(m.id, m.sum, m.past, next) };
        }).then(function (r) {
          var v = r.value;
          if (v.again) { looks++; return wait(v.again).then(look); }
          // A new mark that was not stored: unseen bytes are still held, under the mark that is there; bytes only
          // another page load had vouched for are not.
          if (!r.committed && fallback) v = sure ? { see: v.see, hold: fallback } : { see: unreadable(), hold: null, doubt: true };
          if (!r.committed && v.doubt) v.see.settle = 0; // the doubt is not on record, so another page load cannot settle it
          held = v.hold;
          doubted = !!v.doubt;
          return v.see;
        });
      };
      // No guard: what is on file can still be read, and nothing will be written.
      return look().catch(function () {
        var r = read(key);
        held = r.ok ? { raw: r.raw, sum: sum(r.raw), id: null } : null;
        doubted = false;
        return r.ok ? { access: r.raw === null ? 'none' : 'found', raw: r.raw, settle: 0 } : unreadable();
      });
    }

    function write(text, backupKeyOf) {
      var no = function (why, intact) { return { ok: false, why: why, intact: !!intact }; };
      var guard = function () { return no('guard', !!held && held.raw !== null && read(key).raw === held.raw); };
      var mine = token(), next = sum(text);
      // 1. The claim: the mark becomes this write's, naming the bytes it is about to put on file. Nothing is written yet.
      return locked(key, function (m) {
        var now = read(key);
        if (!now.ok) return { value: no('unreadable') };
        if (!held) return { value: no(doubted ? 'unreadable' : 'changed', true) };
        var id = m ? m.id : null;
        if (now.raw !== held.raw || (id !== held.id && claims.indexOf(id) < 0)) return { value: no('changed', true) };
        return { value: { claimed: true }, mark: mark(mine, next, ring(m ? m.past : [], held.sum)) };
      }).then(function (c) {
        if (!c.value.claimed) return c.value;
        if (!c.committed) { claims = claims.concat(mine).slice(-8); return guard(); }
        held = { raw: held.raw, sum: held.sum, id: mine };
        // 2. The bytes, alone among the tabs again, and only while the mark is still this write's.
        return locked(key, function (m) {
          if (!m || m.id !== mine) return { value: no('changed', true) };
          var now = read(key);
          if (!now.ok) return { value: no('unreadable') };
          if (now.raw !== held.raw) return { value: no('changed', true) };
          // A write that fails with the record as it was: the mark names that record again.
          var back = function (why, same) { return same ? { value: no(why, true), mark: mark(mine, held.sum, m.past) } : { value: no(why, false) }; };
          var kept = null;
          if (backupKeyOf && now.raw !== null) {
            kept = { key: backupKeyOf(now.raw) };
            var was = read(kept.key);
            if (!was.ok) return back('backup', read(key).raw === now.raw);
            kept.raw = was.raw;
            if (!put(kept.key, now.raw)) {
              if (read(kept.key).raw !== kept.raw) put(kept.key, kept.raw);
              return back('backup', read(key).raw === now.raw);
            }
          }
          if (!put(key, text)) {
            var same = read(key).raw === now.raw || put(key, now.raw);
            // Only with the record itself safe is the backup turned back to what it held.
            if (same && kept) put(kept.key, kept.raw);
            return back('write', same);
          }
          return { value: { ok: true } };
        }).then(function (w) {
          // The bytes were read back and the committed claim names them: that, and not the write returning, is the save.
          if (w.value.ok) held = { raw: text, sum: next, id: mine };
          return w.value;
        }, guard);
      }, guard);
    }

    return {
      probe: probe,
      write: write,
      changed: function () { var r = read(key); return !!held && r.ok && r.raw !== held.raw; }
    };
  };
})();
