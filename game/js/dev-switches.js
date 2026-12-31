// Development switches in the address (docs/120, FR02): NOT part of the public game.
//
// tools/pages/site.js leaves this file, and its line in game/index.html, out of the staged site, so the published game has
// no switch and no QA hook at all: every other script reads them only through G.dev, which is then undefined. As a second
// guard the switches answer only on a local page (localhost, a loopback address or file://), so a checkout served from a
// public address ignores them too.
//
// Names are matched exactly after URL decoding: ?new-game=0 and ?newsletter=1 are not ?new.
//   new            start a new game without the menu (a save on file is backed up first, exactly as from the menu)
//   nomenu         load the save without the menu
//   nosave         neither read nor write the saved game
//   seed=<x>       a fixed seed for a new game; also skips the menu
//   story=reception  the M2 reception slice, the regression fixture
//   noprinter      no chapter printer
//   nodeathpopups  no death popups and no restore points (comparison with the authored ending)
//   qa             G.debug (reception slice only: js/main.js)
(function () {
  'use strict';
  var G = (window.CYOA_GAME = window.CYOA_GAME || {});
  if (location.protocol !== 'file:' && ['localhost', '127.0.0.1', '[::1]'].indexOf(location.hostname) === -1) return;
  var query = new URLSearchParams(location.search);
  G.dev = {
    has: function (name) { return query.has(name); },
    get: function (name) { return query.get(name); }
  };
})();
