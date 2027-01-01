// Main menu (game issue #37): the owner-approved v06 "Exposition Entrance Plaza" kiosk, before gameplay.
//
// Art: art/ui/main_menu/ (the locked 1672x941 painting and 19 v06 sprites, byte-exact; manifest.json lists every
// SHA-256). Geometry and startup timing are the manifest's own (layoutPercentOfCanvas, startupTimingMs); the whole
// kiosk is drawn on one 1672x941 canvas-sized layer scaled to cover the 1920x1080 stage exactly as the Form 27B-6
// printer's menu backdrop is (game.css .scene-menu: center / cover), so Menu -> Prologue is seamless.
//
// Behaviour (docs/113, design/main_menu_out_of_order.lock.json; owner follow-up on PR #41, 2026-12-06):
//   - the lamp flickers on (lampPulses: [ms, fluorescent-off opacity, fluorescent-on opacity]; it settles lit);
//   - CONTINUE and NEW GAME are separate physical plates whose lettering comes online one after the other
//     (continueCircuitStart / newGameCircuitStart + buttonCircuitOffsets);
//   - the kiosk screen types its status slowly (startReadout, defaultTypewriterCharacterInterval) in the approved
//     v06 screen letterforms (sprites/bitmap-letterforms.png), on the manifest's 428x506 readout canvas;
//   - once the status is typed, SETTINGS comes on in the narrow lower display (settingsFlickerAfterTyping) and the
//     red light beside it (creditsHitTarget) offers CREDITS;
//   - reduced motion (the system's, or the SETTINGS motion switch) skips the sequence: everything shown settled.
// SETTINGS shows the two real switches of js/settings.js on the kiosk screen (chapter printer on / off; motion
// follow system / reduced), saved at once. CREDITS pages through verified attribution only. No sound.
//
// open({ save, prepare, ask }) -> Promise<{ action: 'continue' | 'new' }>; body data-ready is 'menu' once it shows. save:
// 'none' | 'ok' | 'refused' | 'unreadable' (from a read-only probe). CONTINUE resolves only for a loadable save; NEW GAME
// over a save asks once on the kiosk screen (NEW GAME again to confirm, not by a double click; CONTINUE or Escape keeps the save). close()
// removes the layer.
// prepare(action, { unsaved }) -> Promise<{ ok } | { ok: false, why, status }> gets the visit ready (js/story-flow.js
// F.prepare; docs/120), and the menu is only left once it has. When the record changed meanwhile the menu shows what is
// there now. When the new visit cannot be saved the screen asks a question of its own (ask: opens on it): two lines of the
// screen answer it, NO first and focused. The plates do not answer it, and a held key answers nothing, so neither a
// repeated press of NEW GAME nor its earlier confirmation is ever taken for consent.
(function () {
  'use strict';
  var G = window.CYOA_GAME;
  var DIR = 'art/ui/main_menu/';
  var W = 1672, H = 941;
  var LAYOUT = {
    continue: [79.95, 37.66, 13.3, 8.93],
    newGame: [80.06, 46.36, 13.15, 7.97],
    readout: [79.95, 54.8, 12.82, 27],
    settings: [80.93, 76.72, 8.45, 4.24],
    credits: [90.28, 74.98, 3, 5]
  };
  var READOUT_CANVAS = [428, 506];
  var TIMING = {
    lampPulses: [[110, 0.08, 0.8], [160, 1, 0], [308, 0.3, 0.46], [356, 1, 0], [525, 0.1, 0.98], [597, 0.67, 0.22], [738, 0, 1]],
    continueCircuitStart: 1050,
    newGameCircuitStart: 2120,
    buttonCircuitOffsets: [0, 190, 330, 540, 680, 940],
    startReadout: 3350,
    charMs: 50,
    settingsFlickerAfterTyping: [170, 260, 440, 520, 740]
  };
  // The kiosk's status lines: the owner's working approved wording (PR #41, 2026-12-06). Each is a real state.
  var TEXT = {
    // ok / none / refused: one blank line after the opening statement (owner 2026-12-06; PMO visual review on #41).
    // The replacement confirmation stays compact.
    ok: 'VISITOR RECORD ON FILE.\n\nCONTINUE YOUR VISIT,\nOR BEGIN A NEW ONE.',
    none: 'NO VISITOR RECORD ON FILE.\n\nPRESS NEW GAME\nTO BEGIN YOUR VISIT.',
    // refused: owner-approved wording 2026-12-30 (final release register FR70).
    refused: 'YOUR VISITOR RECORD\nCOULD NOT BE READ.\n\nPRESS NEW GAME\nTO BEGIN A NEW VISIT.',
    confirm: 'A NEW VISIT REPLACES\nTHE RECORD ON FILE.\nNEW GAME: CONFIRM.\nCONTINUE: KEEP IT.',
    // docs/120. unreadable: the browser does not let records be read, so nothing is said about what they hold.
    unreadable: 'VISITOR RECORDS\nCANNOT BE REACHED.\n\nPRESS NEW GAME\nTO BEGIN YOUR VISIT.',
    changed: 'THE RECORD ON FILE\nHAS CHANGED.\n\nCONTINUE YOUR VISIT,\nOR BEGIN A NEW ONE.'
  };
  // The separate question before a visit that will not be saved, by why it cannot be (F.prepare). kept: owner-approved.
  var ASK = {
    kept: 'YOUR VISITOR RECORD\nCANNOT BE REPLACED.\nYOUR EXISTING RECORD WILL BE KEPT.\nBEGIN WITHOUT SAVING?',
    unreadable: 'VISITOR RECORDS\nCANNOT BE REACHED.\n\nBEGIN WITHOUT SAVING?',
    nofile: 'YOUR VISIT\nCANNOT BE SAVED.\n\nBEGIN WITHOUT SAVING?'
  };
  var ANSWERS = [
    { key: 'stay', text: 'NO: GO BACK.', aria: 'No, go back' },
    { key: 'unsaved', text: 'YES: BEGIN UNSAVED.', aria: 'Yes, begin without saving' }
  ];
  // CREDITS: verified attribution only. The three typefaces the game draws with, from their committed SIL OFL 1.1
  // licence files (art/ui/fonts/licenses). No author, studio or contributor is named that the repository does not
  // record (docs/113). [heading, body, ...]; the screen's letterforms have no quotation marks or parentheses.
  var CREDITS = [
    ['CREDITS', 'THE GAME IS SET IN THREE TYPEFACES, EACH UNDER THE SIL OPEN FONT LICENSE, VERSION 1.1.'],
    ['JERSEY 15', 'COPYRIGHT 2023 THE SOFT TYPE PROJECT AUTHORS.'],
    ['PRESS START 2P', 'COPYRIGHT 2012 THE PRESS START 2P PROJECT AUTHORS.', 'RESERVED FONT NAME PRESS START 2P.'],
    ['TINY5', 'COPYRIGHT 2022-2024 THE TINY5 PROJECT AUTHORS.']
  ];
  var SPRITES = ['continue-blank', 'continue-unlit', 'continue-lit', 'continue-hover', 'continue-pressed', 'continue-disabled',
    'new-game-blank', 'new-game-unlit', 'new-game-lit', 'new-game-hover', 'new-game-pressed',
    'settings-unlit', 'settings-lit', 'settings-hover', 'settings-pressed',
    'fluorescent-off-fullframe', 'fluorescent-on-fullframe', 'bitmap-letterforms'];

  // The approved screen letterforms: 44 characters, each in two alternate frames (a, b) of 32x42, in three inks
  // (rows: 0 dim, 1 cream, 2 pale green). INK[i] = [left, width] of the character's ink in its cell (both frames,
  // all three inks), measured from the PNG; game/qa/validate_main_menu.js checks the table against the sprite.
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ .:-'?,";
  var INK = [[6, 20], [9, 17], [6, 20], [9, 17], [7, 18], [8, 16], [6, 20], [8, 16], [13, 7], [8, 15], [7, 20], [8, 17], [5, 20],
    [8, 16], [6, 21], [7, 18], [6, 21], [9, 17], [7, 18], [9, 15], [7, 18], [6, 20], [3, 26], [6, 20], [6, 20], [7, 18],
    [8, 16], [10, 11], [8, 16], [8, 16], [8, 15], [8, 16], [8, 16], [9, 15], [8, 16], [8, 16], [10, 12], [0, 0], [13, 7],
    [14, 6], [10, 12], [14, 6], [8, 16], [13, 7]];
  var CELL = [32, 42], INK_TOP = 10, GAP = 4, SPACE = 12;
  var INKS = { dim: 0, cream: 1, green: 2 };
  // The kiosk screen inside the readout canvas: the upper part of its L-shaped glass (the narrow lower part holds
  // SETTINGS). Ten lines of text at most.
  var SCREEN = { x: 24, width: 384, top: 22, pitch: 34, lines: 10 };

  var reduced = false;
  var root = null;
  var release = null; // gives the stage back (js/stage.js, G.isolate)

  function url(name) { return G.url(DIR + 'sprites/' + name + '.png'); }
  // Everything the menu shows is decoded before it appears (G.decodeImages; one request per url).
  function images() {
    return [{ name: 'menu:painting', url: G.url(DIR + 'entrance_plaza.png') }]
      .concat(SPRITES.map(function (n) { return { name: 'menu:' + n, url: url(n) }; }));
  }
  function el(tag, cls, parent, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function rect(node, r) {
    node.style.left = (r[0] * W / 100) + 'px'; node.style.top = (r[1] * H / 100) + 'px';
    node.style.width = (r[2] * W / 100) + 'px'; node.style.height = (r[3] * H / 100) + 'px';
  }

  // Letterform text. A character the letterforms lack is folded to one they have (lower case, dashes) or omitted,
  // never invented.
  function printable(text) {
    return Array.from(String(text).toUpperCase().replace(/[‒-―−]/g, '-').replace(/[‘’]/g, '\''))
      .filter(function (ch) { return ch === '\n' || GLYPHS.indexOf(ch) !== -1; }).join('');
  }
  function advance(ch) { var i = GLYPHS.indexOf(ch); return ch === ' ' ? SPACE : INK[i][1] + GAP; }
  function measure(s) { var w = 0; Array.from(s).forEach(function (ch) { w += advance(ch); }); return Math.max(0, w - GAP); }
  function wrap(text) {
    var out = [];
    printable(text).split('\n').forEach(function (para) {
      var line = '';
      para.split(' ').forEach(function (word) {
        var next = line ? line + ' ' + word : word;
        if (line && measure(next) > SCREEN.width) { out.push(line); line = word; } else line = next;
      });
      out.push(line);
    });
    return out;
  }

  function open(opts) {
    var save = (opts && opts.save) || 'none';
    reduced = G.settings ? G.settings.reducedMotion() : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    return G.watch(G.decodeImages(images())).then(function () {
      return new Promise(function (resolve, reject) { build(save, resolve, reject, (opts && opts.prepare) || null, (opts && opts.ask) || null); });
    });
  }

  function build(save, resolve, fail, prepare, ask) {
    var stage = document.getElementById('stage');
    root = el('div', 'main-menu', stage, { id: 'mainMenu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Out of Order' });
    release = G.isolate ? G.isolate(root) : null; // the game is already on the stage under it (docs/128)
    var kiosk = el('div', 'menu-canvas', root);
    var s = Math.max(1920 / W, 1080 / H);
    kiosk.style.transform = 'translate(' + ((1920 - W * s) / 2) + 'px,' + ((1080 - H * s) / 2) + 'px) scale(' + s + ')';
    var paint = el('img', 'menu-layer', kiosk, { alt: '', src: G.url(DIR + 'entrance_plaza.png') });
    paint.draggable = false;
    var off = el('img', 'menu-layer', kiosk, { alt: '', src: url('fluorescent-off-fullframe') });
    var on = el('img', 'menu-layer', kiosk, { alt: '', src: url('fluorescent-on-fullframe') });
    off.style.opacity = '1'; on.style.opacity = '0';
    var letters = G.image('menu:bitmap-letterforms'); // decoded by open(): drawn at once

    var state = { phase: 'starting', confirm: false, busy: false, done: false, mode: 'status', page: 0, settingsShown: false };
    var buttons = {};
    // A physical plate: its own approved sprites for every look (hover and keyboard focus share the hover light; no
    // outline). base: sprite prefix; looks it lacks (SETTINGS has no blank or disabled) are never asked of it.
    function plate(key, base, label, parent) {
      var b = el('button', 'menu-plate', parent || kiosk, { type: 'button', 'aria-label': label, 'data-plate': key });
      rect(b, LAYOUT[key]);
      var img = el('img', '', b, { alt: '', src: url(base + (key === 'settings' ? '-unlit' : '-blank')) });
      img.draggable = false;
      var p = { key: key, node: b, img: img, base: base, look: key === 'settings' ? 'unlit' : 'blank', hover: false, down: false, enabled: false, lit: false };
      p.set = function (look) { p.look = look; paintPlate(p); };
      b.addEventListener('pointerenter', function () { p.hover = true; paintPlate(p); });
      b.addEventListener('pointerleave', function () { p.hover = false; p.down = false; paintPlate(p); });
      b.addEventListener('focus', function () { p.hover = true; paintPlate(p); });
      b.addEventListener('blur', function () { p.hover = false; p.down = false; paintPlate(p); });
      b.addEventListener('pointerdown', function () { if (p.enabled) { p.down = true; paintPlate(p); } });
      b.addEventListener('pointerup', function () { p.down = false; paintPlate(p); });
      // The second half of a double click (the browser's own count) confirms nothing.
      b.addEventListener('click', function (e) { if (p.enabled && !p.held && !(state.confirm && e.detail > 1)) press(key); });
      buttons[key] = p;
      paintPlate(p); // not focusable until its circuit lights it
      return p;
    }
    // While starting a plate shows its circuit state; once lit, pressed / hover (focus) / lit; CONTINUE without a
    // loadable save stays disabled.
    function paintPlate(p) {
      var look = p.look;
      if (p.lit && p.held) look = 'lit'; // the screen is asking; this plate does not answer
      else if (p.lit && p.enabled) look = p.down ? 'pressed' : p.hover ? 'hover' : 'lit';
      else if (p.lit && !p.enabled) look = 'disabled';
      var src = url(p.base + '-' + look);
      if (p.img.getAttribute('src') !== src) p.img.setAttribute('src', src);
      p.node.dataset.look = look;
      p.node.setAttribute('aria-disabled', p.lit && p.enabled && !p.held ? 'false' : 'true');
      p.node.tabIndex = p.lit && p.enabled && !p.held ? 0 : -1;
    }
    var contLabel = function () { return save === 'ok' ? 'Continue' : save === 'unreadable' ? 'Continue (saved games cannot be read)' : 'Continue (no saved game)'; };
    var cont = plate('continue', 'continue', contLabel());
    var neu = plate('newGame', 'new-game', 'New game');

    // The kiosk screen: the manifest's 428x506 readout canvas over the readout rectangle.
    var screen = el('div', 'menu-readout', kiosk, { role: 'status', 'aria-live': 'polite' });
    rect(screen, LAYOUT.readout);
    var canvas = el('canvas', '', screen, { 'aria-hidden': 'true', width: String(READOUT_CANVAS[0]), height: String(READOUT_CANVAS[1]) });
    var spoken = el('span', 'visually-hidden', screen);
    var cx = canvas.getContext('2d');
    // lines: [{ text, ink }] (already wrapped); n: characters to show (typewriter), all when undefined.
    function paintScreen(lines, n) {
      cx.clearRect(0, 0, canvas.width, canvas.height);
      var left = n === undefined ? Infinity : n;
      lines.slice(0, SCREEN.lines).forEach(function (line, row) {
        var x = SCREEN.x, y = SCREEN.top + row * SCREEN.pitch - INK_TOP;
        Array.from(line.text).forEach(function (ch, k) {
          if (left <= 0) return;
          left--;
          var i = GLYPHS.indexOf(ch);
          if (ch !== ' ') cx.drawImage(letters, i * 2 * CELL[0] + (k % 2) * CELL[0], INKS[line.ink || 'cream'] * CELL[1], CELL[0], CELL[1], x - INK[i][0], y, CELL[0], CELL[1]);
          x += advance(ch);
        });
      });
      screen.dataset.lines = lines.map(function (l) { return l.text; }).join('|');
    }
    var typing = null;
    function stopTyping() { if (typing) { clearInterval(typing); typing = null; } }
    // The status (or the replace confirmation), typed at the manifest's character interval. Once a status is on the
    // screen in full, the lower display comes on (once).
    function type(text, instant) {
      stopTyping();
      state.mode = 'status';
      root.dataset.screen = 'status';
      var lines = wrap(text).map(function (t) { return { text: t, ink: 'cream' }; });
      var total = lines.reduce(function (a, l) { return a + l.text.length; }, 0);
      spoken.textContent = text.replace(/\n+/g, ' ');
      screen.dataset.text = text;
      var draw = function (n) { paintScreen(lines, n); screen.dataset.typed = String(n); };
      if (instant || reduced) { draw(total); screen.dataset.typing = 'done'; lowerOn(instant || reduced); return; }
      var n = 0;
      screen.dataset.typing = 'typing';
      draw(0);
      typing = setInterval(function () {
        n++;
        draw(n);
        if (n >= total) { stopTyping(); screen.dataset.typing = 'done'; lowerOn(false); }
      }, TIMING.charMs);
    }
    function showStatus() { type(state.confirm ? TEXT.confirm : TEXT[save], true); }

    // SETTINGS: two switches over their rows of the screen (real buttons; the focused row is drawn in cream, the
    // others in dim and green: the screen's own inks, no outline).
    var switches = [
      { key: 'printer', label: 'CHAPTER PRINTER:', value: function (v) { return v === 'on' ? 'ON' : 'OFF'; }, row: 2,
        aria: 'Chapter printer', checked: function (v) { return v === 'on'; }, next: function (v) { return v === 'on' ? 'off' : 'on'; } },
      { key: 'motion', label: 'MOTION:', value: function (v) { return v === 'reduced' ? 'REDUCED' : 'FOLLOW SYSTEM'; }, row: 5,
        aria: 'Reduced motion (off: follow the system setting)', checked: function (v) { return v === 'reduced'; }, next: function (v) { return v === 'reduced' ? 'system' : 'reduced'; } }
    ];
    var focusedSwitch = -1;
    switches.forEach(function (sw, i) {
      var b = el('button', 'menu-switch', screen, { type: 'button', role: 'switch', 'data-setting': sw.key });
      // Two screen rows (label, value), in readout-rectangle pixels (the canvas is drawn at half scale).
      b.style.left = (SCREEN.x / 2 - 4) + 'px';
      b.style.top = ((SCREEN.top + sw.row * SCREEN.pitch - 8) / 2) + 'px';
      b.style.width = (SCREEN.width / 2 + 8) + 'px';
      b.style.height = ((2 * SCREEN.pitch) / 2) + 'px';
      b.hidden = true;
      b.tabIndex = -1;
      b.addEventListener('click', function () {
        if (state.mode !== 'settings' || !G.settings) return;
        G.settings.set(sw.key, sw.next(G.settings.get(sw.key)));
        if (sw.key === 'motion') reduced = G.settings.reducedMotion();
        showSettings();
      });
      b.addEventListener('focus', function () { focusedSwitch = i; if (state.mode === 'settings') showSettings(); });
      b.addEventListener('blur', function () { if (focusedSwitch === i) focusedSwitch = -1; if (state.mode === 'settings') showSettings(); });
      sw.node = b;
    });
    function showSettings() {
      stopTyping();
      state.mode = 'settings';
      root.dataset.screen = 'settings';
      var lines = [{ text: 'SETTINGS', ink: 'green' }, { text: '' }];
      var said = [];
      switches.forEach(function (sw, i) {
        var v = G.settings.get(sw.key);
        var on = focusedSwitch === i;
        if (i) lines.push({ text: '' });
        lines.push({ text: sw.label, ink: on ? 'cream' : 'dim' });
        lines.push({ text: sw.value(v), ink: on ? 'cream' : 'green' });
        sw.node.hidden = false;
        sw.node.tabIndex = 0;
        sw.node.setAttribute('aria-checked', sw.checked(v) ? 'true' : 'false');
        sw.node.setAttribute('aria-label', sw.aria);
        sw.node.dataset.value = v;
        said.push(sw.label.replace(':', '') + ' ' + sw.value(v));
      });
      lines.push({ text: '' }, { text: 'SETTINGS: BACK', ink: 'dim' });
      paintScreen(lines);
      screen.dataset.text = 'SETTINGS';
      spoken.textContent = 'Settings. ' + said.join('. ').toLowerCase() + '.';
    }
    // Leaving SETTINGS: the mode changes first, because hiding a focused switch blurs it at once (its blur handler
    // must not draw the settings again).
    function hideSwitches() {
      if (state.mode === 'settings') state.mode = 'leaving';
      switches.forEach(function (sw) { sw.node.hidden = true; sw.node.tabIndex = -1; });
      hideAsk();
    }

    // The question before an unsaved visit: its text, then NO and YES as two rows of the screen (real buttons, drawn as
    // the SETTINGS switches are).
    var answers = ANSWERS.map(function (a, i) {
      var b = el('button', 'menu-answer', screen, { type: 'button', 'aria-label': a.aria, 'data-answer': a.key });
      b.style.left = (SCREEN.x / 2 - 4) + 'px';
      b.style.top = ((SCREEN.top + (SCREEN.lines - 2 + i) * SCREEN.pitch - 8) / 2) + 'px';
      b.style.width = (SCREEN.width / 2 + 8) + 'px';
      b.style.height = (SCREEN.pitch / 2) + 'px';
      b.hidden = true;
      b.tabIndex = -1;
      b.addEventListener('focus', paintAsk);
      b.addEventListener('blur', paintAsk);
      b.addEventListener('click', function () {
        if (state.mode !== 'asking' || state.busy || state.done) return;
        hideAsk();
        if (a.key === 'unsaved') return begin('new', true);
        rest();
      });
      return b;
    });
    function paintAsk() {
      if (state.mode !== 'asking') return;
      var lines = wrap(ASK[state.ask]).map(function (t) { return { text: t, ink: 'cream' }; });
      while (lines.length < SCREEN.lines - ANSWERS.length) lines.push({ text: '' });
      ANSWERS.forEach(function (a, i) { lines.push({ text: a.text, ink: document.activeElement === answers[i] ? 'cream' : 'dim' }); });
      paintScreen(lines);
    }
    function showAsk(why) {
      stopTyping();
      state.mode = 'asking';
      state.ask = why;
      state.confirm = false; root.dataset.confirm = 'false';
      root.dataset.screen = 'asking';
      root.dataset.ask = why;
      screen.dataset.text = ASK[why];
      spoken.textContent = ASK[why].replace(/\n+/g, ' ');
      neu.held = true; paintPlate(neu);
      answers.forEach(function (b) { b.hidden = false; b.tabIndex = 0; });
      lowerOn(true);
      answers[0].focus({ preventScroll: true });
      paintAsk();
    }
    function hideAsk() {
      if (state.mode === 'asking') state.mode = 'leaving';
      delete root.dataset.ask;
      neu.held = false; paintPlate(neu);
      answers.forEach(function (b) { b.hidden = true; b.tabIndex = -1; });
    }
    // Back at the status, on the plate it offers.
    function rest() { showStatus(); (save === 'ok' ? cont : neu).node.focus({ preventScroll: true }); }

    // Leaves the menu once the visit is ready; otherwise nothing has been replaced, and the screen says what stands.
    function begin(action, unsaved) {
      if (!prepare) return finish(action);
      state.busy = true;
      prepare(action, { unsaved: !!unsaved }).then(function (r) {
        state.busy = false;
        if (r.ok) return finish(action);
        var could = save !== 'unreadable'; // what the player was told a moment ago
        save = r.status;
        root.dataset.save = save;
        cont.node.setAttribute('aria-label', contLabel());
        cont.enabled = save === 'ok'; paintPlate(cont);
        state.confirm = false; root.dataset.confirm = 'false';
        if (r.why !== 'changed') return showAsk(r.why);
        type(save === 'ok' && could ? TEXT.changed : TEXT[save]);
        (save === 'ok' ? cont : neu).node.focus({ preventScroll: true });
      }, function (err) { state.done = true; fail(err); });
    }

    // CREDITS behind the red light: one page per press, then back to the status.
    function showCredits(page) {
      stopTyping();
      state.mode = 'credits';
      state.page = page;
      root.dataset.screen = 'credits';
      root.dataset.creditsPage = String(page + 1);
      var p = CREDITS[page];
      var lines = [{ text: p[0], ink: 'cream' }, { text: '' }];
      p.slice(1).forEach(function (para, k) {
        if (k) lines.push({ text: '' });
        wrap(para).forEach(function (t) { lines.push({ text: t, ink: 'green' }); });
      });
      while (lines.length < SCREEN.lines - 1) lines.push({ text: '' });
      lines.length = SCREEN.lines - 1;
      lines.push({ text: (page + 1) + '/' + CREDITS.length + '  RED LIGHT: ' + (page + 1 < CREDITS.length ? 'NEXT' : 'CLOSE'), ink: 'dim' });
      paintScreen(lines);
      screen.dataset.text = 'CREDITS ' + (page + 1);
      spoken.textContent = 'Credits, page ' + (page + 1) + ' of ' + CREDITS.length + '. ' + p.join(' ').toLowerCase()
        + (page + 1 < CREDITS.length ? ' Press Credits again for the next page.' : ' Press Credits again to close.'); // what the footer's drawing says (docs/131)
    }

    // The narrow lower display (SETTINGS) and the red light (CREDITS): shown once the status is typed.
    var lower = plate('settings', 'settings', 'Settings');
    lower.node.style.visibility = 'hidden';
    var light = el('button', 'menu-light', kiosk, { type: 'button', 'aria-label': 'Credits', 'data-plate': 'credits', 'aria-disabled': 'true' });
    rect(light, LAYOUT.credits);
    light.tabIndex = -1;
    var lightOn = false;
    light.addEventListener('click', function () { if (lightOn) press('credits'); });

    function enable() {
      cont.enabled = save === 'ok';
      neu.enabled = true;
      paintPlate(cont); paintPlate(neu);
    }
    function settleAll() {
      off.style.opacity = '0'; on.style.opacity = '1';
      cont.lit = true; neu.lit = true; enable();
      state.phase = 'ready'; root.dataset.phase = 'ready';
    }
    // After the status is typed: SETTINGS flickers on (settingsFlickerAfterTyping, alternating lit / unlit from
    // the first cue, settling lit), then it and the red light can be used.
    function lowerOn(instant) {
      if (state.settingsShown) return;
      state.settingsShown = true;
      var ready = function () {
        lower.node.style.visibility = '';
        lower.lit = true; lower.enabled = true; paintPlate(lower);
        lightOn = true; light.tabIndex = 0; light.setAttribute('aria-disabled', 'false');
        root.dataset.lower = 'ready';
      };
      if (instant || reduced) return ready();
      root.dataset.lower = 'flicker';
      var t0 = performance.now();
      var cues = TIMING.settingsFlickerAfterTyping.map(function (ms, i, all) {
        return [ms, i === all.length - 1 ? ready : function () { lower.node.style.visibility = ''; lower.set(i % 2 === 0 ? 'lit' : 'unlit'); }];
      });
      (function tick() {
        if (!root || state.done) return;
        var t = performance.now() - t0;
        while (cues.length && cues[0][0] <= t) cues.shift()[1]();
        if (cues.length) requestAnimationFrame(tick);
      })();
    }

    function press(key) {
      if (state.done || state.busy || state.phase !== 'ready') return;
      if (key === 'settings') {
        hideAsk();
        if (state.mode === 'settings') { hideSwitches(); showStatus(); lower.node.focus({ preventScroll: true }); return; }
        state.confirm = false; root.dataset.confirm = 'false';
        return showSettings();
      }
      if (key === 'credits') {
        hideSwitches();
        if (state.mode === 'credits' && state.page + 1 < CREDITS.length) return showCredits(state.page + 1);
        if (state.mode === 'credits') { showStatus(); return; }
        state.confirm = false; root.dataset.confirm = 'false';
        return showCredits(0);
      }
      var asking = state.mode === 'asking';
      hideSwitches();
      if (key === 'continue') {
        if (asking) return rest(); // keep it
        if (state.confirm) { state.confirm = false; root.dataset.confirm = 'false'; type(TEXT[save]); neu.node.focus({ preventScroll: true }); return; }
        if (save !== 'ok') return;
        return begin('continue');
      }
      if (save === 'ok' && !state.confirm) { state.confirm = true; root.dataset.confirm = 'true'; type(TEXT.confirm); return; }
      begin('new');
    }
    function finish(action) {
      state.done = true;
      stopTyping();
      root.dataset.choice = action;
      document.removeEventListener('keydown', onKey, true);
      [cont, neu, lower].forEach(function (p) { p.node.tabIndex = -1; });
      light.tabIndex = -1;
      hideSwitches();
      resolve({ action: action });
    }
    // Keyboard: the arrows move through what can be used, in screen order; Enter and Space press (native buttons);
    // Escape cancels the replace confirmation, or leaves SETTINGS / CREDITS for the status.
    function focusables() {
      var list = [cont, neu].filter(function (p) { return p.enabled; }).map(function (p) { return p.node; });
      if (state.mode === 'asking') list = (cont.enabled ? [cont.node] : []).concat(answers);
      if (state.mode === 'settings') switches.forEach(function (sw) { list.push(sw.node); });
      if (lower.enabled) list.push(lower.node);
      if (lightOn) list.push(light);
      return list;
    }
    function onKey(e) {
      if (state.done) return;
      // A key held down presses once.
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }
      if (state.busy) return;
      if (e.key === 'Escape') {
        if (state.mode === 'asking') { e.preventDefault(); hideAsk(); rest(); }
        else if (state.confirm) { e.preventDefault(); press('continue'); }
        else if (state.mode === 'settings') { e.preventDefault(); hideSwitches(); showStatus(); lower.node.focus({ preventScroll: true }); }
        else if (state.mode === 'credits') { e.preventDefault(); showStatus(); light.focus({ preventScroll: true }); }
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && state.phase === 'ready') {
        e.preventDefault();
        var order = focusables();
        var i = order.indexOf(document.activeElement);
        var next = order[(i + (e.key === 'ArrowDown' ? 1 : order.length - 1) + (i === -1 && e.key === 'ArrowUp' ? 1 : 0)) % order.length];
        if (next) next.focus({ preventScroll: true });
      }
    }
    document.addEventListener('keydown', onKey, true);

    root.dataset.phase = 'starting';
    root.dataset.save = save;
    root.dataset.screen = 'status';
    root.dataset.lower = 'off';
    if (window.CYOA_RECOVERY) window.CYOA_RECOVERY.ready(); // the loading cover goes as the menu comes (game/index.html)
    document.body.dataset.ready = 'menu'; // the menu is on the stage, decoded (the game itself is not started yet)
    if (reduced) {
      settleAll();
      if (ask && ASK[ask]) return showAsk(ask);
      type(TEXT[save], true);
      (save === 'ok' ? cont : neu).node.focus({ preventScroll: true });
      return;
    }
    var t0 = performance.now();
    var cues = [];
    TIMING.lampPulses.forEach(function (p) { cues.push([p[0], function () { off.style.opacity = String(p[1]); on.style.opacity = String(p[2]); }]); });
    [[cont, TIMING.continueCircuitStart], [neu, TIMING.newGameCircuitStart]].forEach(function (pair) {
      var p = pair[0];
      TIMING.buttonCircuitOffsets.forEach(function (o, i) {
        var last = i === TIMING.buttonCircuitOffsets.length - 1;
        cues.push([pair[1] + o, function () {
          if (last) { p.lit = true; paintPlate(p); } else p.set(i % 2 === 0 ? 'lit' : 'unlit');
        }]);
      });
    });
    cues.push([TIMING.startReadout, function () {
      settleAll();
      if (ask && ASK[ask]) return showAsk(ask);
      type(TEXT[save], false);
      (save === 'ok' ? cont : neu).node.focus({ preventScroll: true });
    }]);
    cues.sort(function (a, b) { return a[0] - b[0]; });
    (function tick() {
      if (!root || state.done) return;
      var t = performance.now() - t0;
      while (cues.length && cues[0][0] <= t) cues.shift()[1]();
      if (cues.length) requestAnimationFrame(tick);
    })();
  }

  function close() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
    if (release) release();
    release = null;
  }

  G.mainMenu = {
    open: open, close: close, isOpen: function () { return !!root; }, images: images,
    text: TEXT, ask: ASK, answers: ANSWERS, credits: CREDITS, layout: LAYOUT, timing: TIMING, glyphs: { order: GLYPHS, ink: INK, cell: CELL }, wrap: wrap, screen: SCREEN
  };
})();
