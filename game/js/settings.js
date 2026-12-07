// Player settings (game issue #37; owner follow-up 2026-12-06): the two real choices the main menu's SETTINGS
// display offers, each a switch the engine already had and now remembers between visits.
//
//   printer: 'on' | 'off'           the Form 27B-6 chapter printer (Menu -> Prologue and every chapter boundary).
//                                   'off' does what the development switch ?noprinter does; that switch still works.
//   motion:  'system' | 'reduced'   'system' follows the browser's prefers-reduced-motion, as before; 'reduced' asks
//                                   for reduced motion whatever the system says. Read where the game already follows
//                                   reduced motion: the main menu and the chapter printer.
//
// Stored in localStorage under one key, apart from the saved game (a NEW GAME or a refused save never touches it).
// Storage that is missing, blocked or full leaves the defaults in force for this page: never an error.
(function () {
  'use strict';
  var G = window.CYOA_GAME;
  var KEY = 'cyoa-settings';
  var DEFAULTS = { printer: 'on', motion: 'system' };
  var ALLOWED = { printer: ['on', 'off'], motion: ['system', 'reduced'] };
  var current = read();

  function storage() {
    try { return window.localStorage; } catch (e) { return null; }
  }
  // Only known keys with allowed values are kept; anything else falls back to its default.
  function read() {
    var out = { printer: DEFAULTS.printer, motion: DEFAULTS.motion };
    var ls = storage();
    var raw = null;
    try { raw = ls ? ls.getItem(KEY) : null; } catch (e) { raw = null; }
    if (!raw) return out;
    try {
      var v = JSON.parse(raw);
      Object.keys(ALLOWED).forEach(function (k) { if (v && ALLOWED[k].indexOf(v[k]) !== -1) out[k] = v[k]; });
    } catch (e) { /* unreadable: defaults */ }
    return out;
  }
  function set(key, value) {
    if (!ALLOWED[key] || ALLOWED[key].indexOf(value) === -1) return false;
    current[key] = value;
    var ls = storage();
    try { if (ls) ls.setItem(KEY, JSON.stringify(current)); } catch (e) { /* this page only */ }
    document.body.dataset.settingPrinter = current.printer;
    document.body.dataset.settingMotion = current.motion;
    return true;
  }
  function systemReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  G.settings = {
    key: KEY,
    defaults: DEFAULTS,
    allowed: ALLOWED,
    get: function (key) { return current[key]; },
    set: set,
    printer: function () { return current.printer === 'on' && !/[?&]noprinter\b/.test(location.search); },
    reducedMotion: function () { return current.motion === 'reduced' || systemReduced(); }
  };
  if (document.body) {
    document.body.dataset.settingPrinter = current.printer;
    document.body.dataset.settingMotion = current.motion;
  }
})();
