// Main menu (game issue #37): the owner-approved v06 "Exposition Entrance Plaza" kiosk, before gameplay.
//
// Art: art/ui/main_menu/ (the locked 1672x941 painting and 19 v06 sprites, byte-exact; manifest.json lists every
// SHA-256). Geometry and startup timing are the manifest's own (layoutPercentOfCanvas, startupTimingMs); the whole
// kiosk is drawn on one 1672x941 canvas-sized layer scaled to cover the 1920x1080 stage exactly as the Form 27B-6
// printer's menu backdrop is (game.css .scene-menu: center / cover), so Menu -> Prologue is seamless.
//
// Behaviour (docs/104, design/main_menu_out_of_order.lock.json):
//   - the lamp flickers on (lampPulses: [ms, fluorescent-off opacity, fluorescent-on opacity]; it settles lit);
//   - CONTINUE and NEW GAME are separate physical plates whose lettering comes online one after the other
//     (continueCircuitStart / newGameCircuitStart + buttonCircuitOffsets);
//   - the kiosk screen types its status slowly (startReadout, defaultTypewriterCharacterInterval);
//   - prefers-reduced-motion skips the sequence (reducedMotionSkipsSequence): everything is shown settled at once.
// SETTINGS (the narrow lower display) and CREDITS (the red light) are not shown or wired: what they offer has not been
// decided (docs/111). No sound.
//
// open({ save }) -> Promise<{ action: 'continue' | 'new' }>; body data-ready is 'menu' once it shows. save: 'none' | 'ok' | 'refused' (from a read-only probe).
// CONTINUE resolves only for a loadable save; NEW GAME over a save asks once on the kiosk screen (NEW GAME again to
// confirm; CONTINUE or Escape keeps the save). close() removes the layer (after the printer has covered it).
(function () {
  'use strict';
  var G = window.CYOA_GAME;
  var DIR = 'art/ui/main_menu/';
  var W = 1672, H = 941;
  var LAYOUT = {
    continue: [79.95, 37.66, 13.3, 8.93],
    newGame: [80.06, 46.36, 13.15, 7.97],
    readout: [79.95, 54.8, 12.82, 27]
  };
  var TIMING = {
    lampPulses: [[110, 0.08, 0.8], [160, 1, 0], [308, 0.3, 0.46], [356, 1, 0], [525, 0.1, 0.98], [597, 0.67, 0.22], [738, 0, 1]],
    continueCircuitStart: 1050,
    newGameCircuitStart: 2120,
    buttonCircuitOffsets: [0, 190, 330, 540, 680, 940],
    startReadout: 3350,
    charMs: 50
  };
  // The kiosk's status lines. PROVISIONAL wording (docs/111): the approved prototype's own text is not in the
  // repository; Nate to confirm or replace. Each is a real state, never decoration.
  var TEXT = {
    ok: 'VISITOR RECORD ON FILE.\nCONTINUE YOUR VISIT,\nOR BEGIN A NEW ONE.',
    none: 'NO VISITOR RECORD ON FILE.\nPRESS NEW GAME\nTO BEGIN YOUR VISIT.',
    refused: 'YOUR VISITOR RECORD\nCOULD NOT BE READ.\nIT HAS BEEN SET ASIDE.\nPRESS NEW GAME.',
    confirm: 'A NEW VISIT REPLACES\nTHE RECORD ON FILE.\nNEW GAME: CONFIRM.\nCONTINUE: KEEP IT.'
  };
  var SPRITES = ['continue-blank', 'continue-unlit', 'continue-lit', 'continue-hover', 'continue-pressed', 'continue-disabled',
    'new-game-blank', 'new-game-unlit', 'new-game-lit', 'new-game-hover', 'new-game-pressed',
    'fluorescent-off-fullframe', 'fluorescent-on-fullframe'];
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = null;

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

  function open(opts) {
    var save = (opts && opts.save) || 'none';
    return G.decodeImages(images()).then(function () {
      return new Promise(function (resolve) { build(save, resolve); });
    });
  }

  function build(save, resolve) {
    var stage = document.getElementById('stage');
    root = el('div', 'main-menu', stage, { id: 'mainMenu', role: 'dialog', 'aria-label': 'Out of Order' });
    var kiosk = el('div', 'menu-canvas', root);
    var s = Math.max(1920 / W, 1080 / H);
    kiosk.style.transform = 'translate(' + ((1920 - W * s) / 2) + 'px,' + ((1080 - H * s) / 2) + 'px) scale(' + s + ')';
    var paint = el('img', 'menu-layer', kiosk, { alt: '', src: G.url(DIR + 'entrance_plaza.png') });
    paint.draggable = false;
    var off = el('img', 'menu-layer', kiosk, { alt: '', src: url('fluorescent-off-fullframe') });
    var on = el('img', 'menu-layer', kiosk, { alt: '', src: url('fluorescent-on-fullframe') });
    off.style.opacity = '1'; on.style.opacity = '0';

    var state = { phase: 'starting', confirm: false, done: false };
    var buttons = {};
    function plate(key, base, label) {
      var b = el('button', 'menu-plate', kiosk, { type: 'button', 'aria-label': label, 'data-plate': key });
      rect(b, LAYOUT[key]);
      var img = el('img', '', b, { alt: '', src: url(base + '-blank') });
      img.draggable = false;
      var p = { node: b, img: img, base: base, look: 'blank', hover: false, down: false, enabled: false, lit: false };
      p.set = function (look) { p.look = look; paintPlate(p); };
      b.addEventListener('pointerenter', function () { p.hover = true; paintPlate(p); });
      b.addEventListener('pointerleave', function () { p.hover = false; p.down = false; paintPlate(p); });
      b.addEventListener('focus', function () { p.hover = true; paintPlate(p); });
      b.addEventListener('blur', function () { p.hover = false; p.down = false; paintPlate(p); });
      b.addEventListener('pointerdown', function () { if (p.enabled) { p.down = true; paintPlate(p); } });
      b.addEventListener('pointerup', function () { p.down = false; paintPlate(p); });
      b.addEventListener('click', function () { if (p.enabled) press(key); });
      buttons[key] = p;
      paintPlate(p); // blank, not focusable, until its circuit lights it
      return p;
    }
    // A plate shows its circuit state while starting; once lit, pressed / hover (focus) / lit; CONTINUE without a
    // loadable save stays disabled. Focus is shown by the plate's own approved hover light (no outline).
    function paintPlate(p) {
      var look = p.look;
      if (p.lit && p.enabled) look = p.down ? 'pressed' : p.hover ? 'hover' : 'lit';
      else if (p.lit && !p.enabled) look = 'disabled';
      var src = url(p.base + '-' + look);
      if (p.img.getAttribute('src') !== src) p.img.setAttribute('src', src);
      p.node.dataset.look = look;
      p.node.setAttribute('aria-disabled', p.lit && p.enabled ? 'false' : 'true');
      p.node.tabIndex = p.lit && p.enabled ? 0 : -1;
    }
    var cont = plate('continue', 'continue', save === 'ok' ? 'Continue' : 'Continue (no saved game)');
    var neu = plate('newGame', 'new-game', 'New game');

    var screen = el('div', 'menu-readout', kiosk, { role: 'status', 'aria-live': 'polite' });
    rect(screen, LAYOUT.readout);
    var canvas = el('canvas', '', screen, { 'aria-hidden': 'true' });
    var spoken = el('span', 'visually-hidden', screen);
    var typing = null;
    function type(text, instant) {
      if (typing) clearInterval(typing);
      var w = Math.round(LAYOUT.readout[2] * W / 100) - 20, lh = G.text.face('dialogue').lineHeight;
      var lines = text.split('\n').reduce(function (a, l) { return a.concat(G.text.wrap(l, w, 'dialogue')); }, []);
      var total = lines.join('').length;
      spoken.textContent = text.replace(/\n/g, ' ');
      screen.dataset.text = text;
      var draw = function (n) {
        var left = n, out = lines.map(function (l) { var k = Math.max(0, Math.min(l.length, left)); left -= k; return l.slice(0, k); });
        G.text.draw(canvas, out, 'light', lh, w, lines.length * lh + 6, undefined, 'dialogue');
        screen.dataset.typed = String(n);
      };
      if (instant || reduced) { draw(total); screen.dataset.typing = 'done'; return; }
      var n = 0;
      screen.dataset.typing = 'typing';
      draw(0);
      typing = setInterval(function () {
        n++;
        draw(n);
        if (n >= total) { clearInterval(typing); typing = null; screen.dataset.typing = 'done'; }
      }, TIMING.charMs);
    }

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
    function press(key) {
      if (state.done || state.phase !== 'ready') return;
      if (key === 'continue') {
        if (state.confirm) { state.confirm = false; root.dataset.confirm = 'false'; type(TEXT[save]); (neu.node).focus({ preventScroll: true }); return; }
        if (save !== 'ok') return;
        return finish('continue');
      }
      if (save === 'ok' && !state.confirm) { state.confirm = true; root.dataset.confirm = 'true'; type(TEXT.confirm); return; }
      finish('new');
    }
    function finish(action) {
      state.done = true;
      root.dataset.choice = action;
      document.removeEventListener('keydown', onKey, true);
      [cont, neu].forEach(function (p) { p.node.tabIndex = -1; });
      resolve({ action: action });
    }
    function onKey(e) {
      if (state.done) return;
      if (e.key === 'Escape' && state.confirm) { e.preventDefault(); press('continue'); }
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && state.phase === 'ready') {
        e.preventDefault();
        var order = [cont, neu].filter(function (p) { return p.enabled; });
        var i = order.map(function (p) { return p.node; }).indexOf(document.activeElement);
        var next = order[(i + (e.key === 'ArrowDown' ? 1 : order.length - 1)) % order.length];
        if (next) next.node.focus({ preventScroll: true });
      }
    }
    document.addEventListener('keydown', onKey, true);

    root.dataset.phase = 'starting';
    root.dataset.save = save;
    document.body.dataset.ready = 'menu'; // the menu is on the stage, decoded (the game itself is not started yet)
    if (reduced) {
      settleAll();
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
      type(TEXT[save]);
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
  }

  G.mainMenu = { open: open, close: close, isOpen: function () { return !!root; }, text: TEXT, images: images };
})();
