// Cause-specific ending presentation: a FEATURE-GATED REVIEW PROOF (docs/94; death brief docs/93).
//
// Generic: this file knows no chapter, node, choice, art path or prose. Two data sources (docs/98):
//   window.CYOA_DEATH_PRESENTATIONS (content/death-presentations.generated.js): the CANONICAL popup
//     data compiled from the pinned public storyboard export: when (the ending), title, subtitle,
//     body, popup status and the selected art (null while unproduced);
//   window.CYOA_END_PRESENTATIONS (content/end-presentations.review.js): the GAME-OWNED review
//     configuration: gate, which canonical entries are opted in, A1 geometry, palette, controls,
//     notice, backdrop and glyph fallbacks.
// An opted-in entry is usable only when its canonical entry exists and its art is selected. It is
// OFF unless the page is opened with ?<gate>; then, when the game reaches an authored ending,
// js/story-flow.js hands it Rules.endCause, and an entry whose `when` matches every field of that
// cause opens once (the canonical `when` names only the ending, so every cause of it does; the
// cause itself is logged and drives RETRY):
//
//   1. the real rendered frame is captured (G.captureStage, js/stage-capture.js) and frozen;
//   2. the frozen frame becomes the backdrop: hard blocks sampled at each block's centre
//      (nearest neighbour, no smoothing, blur or dithering), each RGB channel multiplied;
//   3. the composition is drawn sharp on top, at canonical stage coordinates: popup frame, the
//      art at an exact integer scale, title, body copy (the game's own bitmap faces) and the
//      control slots.
//
// Everything sits inside #stage, so the game's fit-to-window scale applies to it uniformly; it is
// never re-centred on the physical window.
//
// Controls (owner rulings on PR #11; docs/96): each slot names an `action` from a fixed list, never
// a free behaviour. 'retry' and 'checkpoint' ask the flow to restore that point (G.flow.restore);
// a slot whose action is null, or whose point is not available for this ending, is drawn
// unavailable (muted label, aria-disabled) and activating it only shows its explanation. 'menu' (EXIT,
// game issue #37) returns to the main menu with the save kept, while the game is being saved. Escape (review only) closes the proof and returns to the authored
// ending exactly as it was (its BEGIN AGAIN card still works). Opening or closing never commits a
// rules step, saves, or changes the state; only an available RETRY / CHECKPOINT does, through the
// flow.
//
// While open: every other stage element is `inert` (no pointer or focus); keys other than Tab,
// Shift+Tab, Enter, Space and Escape are swallowed before the game sees them; the flow's own input
// entry points also refuse (G.endPresentation.isOpen()); nothing underneath animates on screen,
// because the backdrop is a frozen image covering the whole stage.
(function () {
  'use strict';

  var G = window.CYOA_GAME;
  // Where each data source is, to ask for it again when it did not load (ensure()).
  var SOURCES = [['CYOA_DEATH_PRESENTATIONS', 'content/death-presentations.generated.js'], ['CYOA_END_PRESENTATIONS', 'content/end-presentations.review.js']];
  var CONFIG, CANON;
  // The popup's own dash fallbacks, plus the game's shared typographic fallbacks (js/glyph-fallback.js, game issue #27):
  // Chapter 5's first popup title is DON’T WHIZ ON THE ELECTRIC FENCE! (docs/109). Any other missing glyph is still an error.
  var FALLBACK;
  var skipped = []; // opted-in entries that cannot be shown, and why (QA, review)
  // Each opted-in config entry with its canonical copy and art (canonical '*' = every canonical
  // entry). Nothing story-authored is kept here. art null = not selected yet: the popup still opens,
  // its picture frame left empty (owner ruling 2026-11-17, docs/99); nothing else is ever drawn there.
  var merge = function (r, c) {
    return Object.assign({}, r, { id: c.id, when: c.when, title: c.title, subtitle: c.subtitle, body: c.body, art: c.art || null, artStatus: c.artStatus,
      copyStatus: c.popupStatus, readyForGameplay: c.readyForGameplay, revision: CANON.storyboard ? CANON.storyboard.revision : null });
  };
  var DATA;
  function usable(d) { return !!d && Array.isArray(d.entries) && d.entries.length > 0; }
  function missing() { return !usable(window.CYOA_END_PRESENTATIONS) || !usable(window.CYOA_DEATH_PRESENTATIONS); }
  function configure() {
    CONFIG = usable(window.CYOA_END_PRESENTATIONS) ? window.CYOA_END_PRESENTATIONS : { entries: [] };
    CANON = usable(window.CYOA_DEATH_PRESENTATIONS) ? window.CYOA_DEATH_PRESENTATIONS : { entries: [] };
    FALLBACK = Object.assign({}, window.CYOA_GLYPH_FALLBACK || {}, CONFIG.glyphFallback || {});
    skipped = [];
    DATA = { entries: [] };
    CONFIG.entries.forEach(function (r) {
      if (r.canonical === '*') { CANON.entries.forEach(function (c) { DATA.entries.push(merge(r, c)); }); return; }
      var c = CANON.entries.filter(function (x) { return x.id === r.canonical; })[0];
      if (!c) skipped.push({ id: r.canonical, why: 'no canonical entry' });
      else DATA.entries.push(merge(r, c));
    });
    enabled = !missing() && (CONFIG.activation === 'always' ? !param(CONFIG.disableWith) : param(CONFIG.gate));
  }
  // Asks for a data source that did not load, at most twice each (docs/120, FR77). Resolves true once both are in.
  function ensure() {
    var again = function (left) {
      if (!missing()) { configure(); publish(); return Promise.resolve(true); }
      if (!left) return Promise.resolve(false);
      return Promise.all(SOURCES.filter(function (s) { return !usable(window[s[0]]); }).map(function (s) {
        return new Promise(function (done) {
          var n = document.createElement('script');
          n.src = s[1] + '?again=' + left;
          n.onload = n.onerror = function () { n.remove(); done(); };
          document.head.appendChild(n);
        });
      })).then(function () { return again(left - 1); });
    };
    return again(2);
  }
  var W = 1920;
  var H = 1080;
  // On in ordinary play when the config says so (owner ruling 2026-11-17, docs/99); ?<disableWith>, a development
  // switch (js/dev-switches.js), turns it off (QA comparison with the authored ending). A config with only a `gate` stays opt-in.
  function param(name) { return !!(name && G.dev && G.dev.has(name)); }
  var enabled;
  var open = null; // { entry, root, buttons, before, key, keyHandler }
  var shownFor = {}; // state step key -> true: an ending opens its presentation once per page
  var log = []; // QA: what opened and closed, and why
  var ACTIONS = ['retry', 'checkpoint', 'menu']; // the only actions a control may name ('menu': EXIT, game issue #37)
  function available(c) {
    return !!c.action && ACTIONS.indexOf(c.action) !== -1 && !!(G.flow && G.flow.restoreAvailable && G.flow.restoreAvailable(c.action));
  }

  function matches(when, cause) {
    return !!cause && Object.keys(when).every(function (k) { return cause[k] === when[k]; });
  }
  function find(cause) {
    return DATA.entries.filter(function (e) { return matches(e.when, cause); })[0] || null;
  }
  function artKey(e) { return 'end:' + e.id; }

  // Images to decode at boot when the gate is on (js/main.js): drawn the instant an ending opens.
  function bootImages() {
    if (!enabled) return [];
    return DATA.entries.filter(function (e) { return e.art; }).map(function (e) { return { name: artKey(e), url: G.url(e.art.path) }; });
  }

  // Drawing ---------------------------------------------------------------------------------------
  function el(tag, attrs, parent) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function place(n, x, y, w, h) {
    n.style.position = 'absolute';
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    n.style.width = w + 'px';
    n.style.height = h + 'px';
  }
  function canvas(id, w, h, parent) {
    var c = el('canvas', { id: id, 'aria-hidden': 'true' }, parent);
    c.width = w;
    c.height = h;
    c.className = 'sprite-abs';
    return c;
  }
  function rect(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  // Bitmap text in one of the game's own faces (the role's face, js/pixeltext.js), at an integer
  // scale, in one ink: glyphs placed at whole pixels with smoothing off, then tinted.
  function face(role) { return G.text.face(role); }
  // The text actually drawn: a character the face lacks becomes its listed fallback (only those).
  function drawn(text, f) {
    var out = '';
    for (var i = 0; i < text.length; i++) out += !f.mapping[text[i]] && FALLBACK[text[i]] && f.mapping[FALLBACK[text[i]]] ? FALLBACK[text[i]] : text[i];
    return out;
  }
  function measure(text, role, scale) {
    var f = face(role);
    var t = drawn(text, f);
    var n = 0;
    for (var i = 0; i < t.length; i++) n += ((f.mapping[t[i]] || f.mapping['?']).advance || 0) * scale;
    return n;
  }
  function wrap(text, width, role, scale) {
    var out = [];
    var line = '';
    text.split(' ').forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (line && measure(next, role, scale) > width) { out.push(line); line = word; } else line = next;
    });
    if (line) out.push(line);
    return out;
  }
  // Draws `lines` ([{ text, x, y }] in canvas coordinates) and tints them `ink`.
  function textCanvas(id, parent, x, y, w, h, lines, role, scale, ink) {
    var c = canvas(id, w, h, parent);
    place(c, x, y, w, h);
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    var f = face(role);
    var atlas = G.image('font:' + f.id);
    if (!atlas) throw new Error('Font not decoded: ' + f.id);
    lines.forEach(function (l) {
      var cx = l.x;
      var t = drawn(l.text, f);
      for (var i = 0; i < t.length; i++) {
        var g = f.mapping[t[i]];
        if (!g) throw new Error('No glyph for ' + JSON.stringify(t[i]) + ' in ' + f.id);
        if (g.w) ctx.drawImage(atlas, g.x, g.y, g.w, g.h, cx + (g.bearingX || 0) * scale, l.y + g.bearingY * scale, g.w * scale, g.h * scale);
        cx += g.advance * scale;
      }
    });
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, w, h);
    c.dataset.text = lines.map(function (l) { return l.text; }).join('\n');
    c.dataset.rendered = lines.map(function (l) { return drawn(l.text, f); }).join('\n');
    return c;
  }

  // The frozen backdrop: centre-sampled blocks, multiplied, enlarged with hard edges. The block
  // values are computed exactly from the captured pixels when the canvas can be read; a page opened
  // from file:// cannot read back its own images, and then the same centre samples come from a
  // nearest-neighbour reduction and the darkening from a multiply fill (within one level per
  // channel; recorded in data-method).
  function backdrop(frame, spec, parent) {
    var b = spec.block;
    var cols = Math.ceil(W / b);
    var rows = Math.ceil(H / b);
    var tiny = document.createElement('canvas');
    tiny.width = cols;
    tiny.height = rows;
    var tc = tiny.getContext('2d');
    var method = 'exact';
    try {
      var src = frame.getContext('2d').getImageData(0, 0, W, H).data;
      var px = tc.createImageData(cols, rows);
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var sx = Math.min(W - 1, x * b + Math.floor(b / 2));
          var sy = Math.min(H - 1, y * b + Math.floor(b / 2));
          var i = (sy * W + sx) * 4;
          var o = (y * cols + x) * 4;
          for (var ch = 0; ch < 3; ch++) px.data[o + ch] = Math.round(src[i + ch] * spec.multiply);
          px.data[o + 3] = 255;
        }
      }
      tc.putImageData(px, 0, 0);
    } catch (e) {
      method = 'reduced';
      tc.imageSmoothingEnabled = false;
      tc.drawImage(frame, 0, 0, cols * b, rows * b, 0, 0, cols, rows);
      tc.globalCompositeOperation = 'multiply';
      var v = Math.round(255 * spec.multiply);
      tc.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      tc.fillRect(0, 0, cols, rows);
    }
    var c = canvas('endBackdrop', W, H, parent);
    place(c, 0, 0, W, H);
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, cols * b, rows * b);
    c.dataset.method = method;
    c.dataset.block = String(b);
    c.dataset.multiply = String(spec.multiply);
    return c;
  }

  function compose(e, root) {
    var L = e.layout;
    var C = e.palette;
    var p = L.popup;
    // Frame, art mat, separator and control boxes: one canvas, exact fills.
    var panel = canvas('endPanel', W, H, root);
    place(panel, 0, 0, W, H);
    var ctx = panel.getContext('2d');
    var x = p[0], y = p[1], w = p[2], h = p[3], s = L.shadow;
    rect(ctx, x + s, y + s, w, h, C.shadow); rect(ctx, x, y, w, h, C.edge);
    rect(ctx, x + 4, y + 4, w - 8, h - 8, C.bevel); rect(ctx, x + 8, y + 8, w - 16, h - 16, C.light);
    rect(ctx, x + 12, y + 12, w - 24, h - 24, C.face); rect(ctx, x + 12, y + h - 16, w - 24, 4, C.lowerBorder);
    var f = L.artFrame, m = L.artMat;
    rect(ctx, f[0], f[1], f[2], f[3], C.artFrame); rect(ctx, m[0], m[1], m[2], m[3], C.artMat);
    var sp = L.separator;
    rect(ctx, sp[0], sp[1], sp[2], 4, C.separator); rect(ctx, sp[0], sp[1] + 4, sp[2], 2, C.separatorLight);
    var K = L.controls;
    e.controls.forEach(function (c, i) {
      var bx = K.x + i * K.step;
      rect(ctx, bx + K.shadow, K.y + K.shadow, K.w, K.h, C.controlShadow); rect(ctx, bx, K.y, K.w, K.h, C.controlEdge);
      rect(ctx, bx + 4, K.y + 4, K.w - 8, K.h - 8, C.controlFace); rect(ctx, bx + 8, K.y + 8, K.w - 16, 4, C.controlHighlight);
    });
    // The art: the decoded native image itself, at its exact integer scale. Not selected yet: the
    // frame and mat stay empty (no placeholder, no unselected art).
    root.dataset.art = e.art ? 'selected' : 'pending';
    if (e.art) {
      var img = G.image(artKey(e));
      if (!img || !img.complete || img.naturalWidth !== e.art.size[0] || img.naturalHeight !== e.art.size[1]) throw new Error('End art not decoded at its native size: ' + e.art.path);
      var art = img.cloneNode(false);
      art.id = 'endArt';
      art.alt = '';
      art.setAttribute('aria-hidden', 'true');
      art.className = 'sprite-abs';
      art.width = e.art.size[0] * e.art.scale;
      art.height = e.art.size[1] * e.art.scale;
      place(art, L.art[0], L.art[1], art.width, art.height);
      root.appendChild(art);
    }
    // Title and body: independent text canvases in the game's faces.
    var T = L.title;
    var tw = measure(e.title, T.role, T.scale);
    textCanvas('endTitle', root, Math.round(W / 2 - tw / 2), T.y, tw, face(T.role).lineHeight * T.scale, [{ text: e.title, x: 0, y: 0 }], T.role, T.scale, C.ink);
    // The same words as real text (docs/128): the dialog's name, and what it says.
    var said = el('div', { id: 'endSaid', class: 'visually-hidden' }, root);
    el('h2', { id: 'endSaidTitle' }, said).textContent = e.title;
    var story = el('div', { id: 'endSaidText' }, said);
    [e.subtitle].concat(e.body).filter(Boolean).forEach(function (t) { el('p', {}, story).textContent = t; });
    // The text column: the canonical subtitle first (when the layout has a slot for it), then the
    // canonical narrative. Its bottom is recorded; past the layout's limit it is flagged, never cut.
    var B = L.body;
    var S = L.subtitle;
    var top = 0;
    if (e.subtitle && S) {
      var sl = wrap(e.subtitle, B.width, S.role, S.scale).map(function (t, i) { return { text: t, x: 0, y: i * S.lineStep }; });
      textCanvas('endSubtitle', root, B.x, B.y, B.width + 32, sl.length * S.lineStep, sl, S.role, S.scale, C.ink);
      top = sl.length * S.lineStep + S.gap;
    }
    var lines = [];
    var by = 0;
    e.body.forEach(function (para) {
      wrap(para, B.width, B.role, B.scale).forEach(function (t) { lines.push({ text: t, x: 0, y: by }); by += B.lineStep; });
      by += B.paragraphGap;
    });
    textCanvas('endBody', root, B.x, B.y + top, B.width + 32, by, lines, B.role, B.scale, C.ink);
    root.dataset.textBottom = String(B.y + top + by - B.paragraphGap);
    root.dataset.textOverflow = B.bottom && B.y + top + by - B.paragraphGap > B.bottom ? 'true' : 'false';
    // Controls: real buttons. An available one restores its point; an unavailable one is drawn
    // in the muted ink and only explains why (never a silent no-op, never a fake action).
    var buttons = e.controls.map(function (c, i) {
      var bx = K.x + i * K.step;
      var ok = available(c);
      var btn = el('button', { type: 'button', id: 'endControl' + i, class: 'hit', 'aria-disabled': ok ? 'false' : 'true',
        'aria-label': c.label + (ok ? '' : ': unavailable. ' + c.unavailable) }, root);
      place(btn, bx, K.y, K.w, K.h);
      btn.style.background = 'none';
      btn.style.border = '0';
      btn.style.padding = '0';
      btn.dataset.label = c.label;
      btn.dataset.action = c.action || '';
      btn.dataset.available = ok ? 'true' : 'false';
      var lw = measure(c.label, K.role, K.scale);
      var lc = textCanvas('endControlLabel' + i, btn, Math.round((K.w - lw) / 2), K.labelY, lw, face(K.role).lineHeight * K.scale, [{ text: c.label, x: 0, y: 0 }], K.role, K.scale, ok ? C.ink : C.inkUnavailable);
      lc.style.pointerEvents = 'none';
      btn.addEventListener('click', function () { activate(i); });
      return btn;
    });
    // The notice plate, on the backdrop above the popup (never inside the approved composition). It
    // shows a standing notice only when the config has one; otherwise it stays hidden until a control
    // needs explaining (note()).
    var N = L.notice;
    var plate = el('div', { id: 'endNotice', role: 'status', 'aria-live': 'polite' }, root);
    plate.style.background = C.noticePlate;
    if (e.notice) {
      var nw = measure(e.notice, N.role, N.scale);
      var lh = face(N.role).lineHeight * N.scale;
      place(plate, N.x, N.y, nw + 20, lh + 16);
      textCanvas('endNoticeText', plate, 10, 8, nw, lh, [{ text: e.notice, x: 0, y: 0 }], N.role, N.scale, C.noticeInk).style.pointerEvents = 'none';
      plate.setAttribute('aria-label', e.notice);
    } else {
      place(plate, N.x, N.y, 0, 0);
      plate.hidden = true;
      plate.setAttribute('aria-label', '');
    }
    return buttons;
  }

  // A control was activated: an available one restores its point through the flow (which closes
  // this presentation); an unavailable one shows its explanation and does nothing else.
  function activate(i) {
    if (!open) return;
    var c = open.entry.controls[i];
    if (available(c)) {
      log.push({ t: 'control', label: c.label, action: c.action });
      if (!G.flow.restore(c.action)) note(c.label + ' FAILED - NOTHING WAS CHANGED');
      return;
    }
    log.push({ t: 'control', label: c.label, action: null });
    note(c.unavailable);
  }
  function note(msg) {
    if (!open) return;
    var plate = open.root.querySelector('#endNotice');
    var N = open.entry.layout.notice;
    var nw = measure(msg, N.role, N.scale);
    var lh = face(N.role).lineHeight * N.scale;
    plate.textContent = '';
    plate.hidden = false;
    place(plate, N.x, N.y, nw + 20, lh + 16);
    textCanvas('endNoticeText', plate, 10, 8, nw, lh, [{ text: msg, x: 0, y: 0 }], N.role, N.scale, open.entry.palette.noticeInk).style.pointerEvents = 'none';
    el('span', { class: 'visually-hidden' }, plate).textContent = msg;
    plate.setAttribute('aria-label', msg);
  }

  // Open / close ---------------------------------------------------------------------------------
  function openFor(entry, key, cause) {
    var stage = document.getElementById('stage');
    var frame = G.captureStage();
    var root = el('div', { id: 'endPresentation', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'endSaidTitle', 'aria-describedby': 'endSaidText', tabindex: '-1' });
    place(root, 0, 0, W, H);
    root.dataset.entry = entry.id;
    root.dataset.copyStatus = entry.copyStatus || '';
    root.dataset.revision = entry.revision || '';
    root.dataset.capture = frame.dataset.capture;
    backdrop(frame, entry.backdrop, root);
    var buttons = compose(entry, root);
    root.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    root.addEventListener('wheel', function (ev) { ev.preventDefault(); ev.stopPropagation(); }, { passive: false });
    var before = document.activeElement;
    stage.appendChild(root);
    var release = G.isolate(root);
    // Keys act on keydown only; their keyup is swallowed too, so the game never sees either half.
    var onKey = function (ev) {
      if (!open) return;
      if (ev.type !== 'keydown') { ev.preventDefault(); ev.stopPropagation(); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close('escape'); return; }
      if (ev.key === 'Tab') {
        ev.preventDefault();
        ev.stopPropagation();
        var i = buttons.indexOf(document.activeElement);
        var n = ev.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
        buttons[n].focus({ preventScroll: true });
        return;
      }
      if ((ev.key === 'Enter' || ev.key === ' ') && buttons.indexOf(document.activeElement) !== -1) {
        ev.preventDefault();
        ev.stopPropagation();
        if (!ev.repeat) activate(buttons.indexOf(document.activeElement));
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    open = { entry: entry, root: root, buttons: buttons, before: before, key: key, keyHandler: onKey, release: release };
    document.body.dataset.endPresentation = entry.id;
    root.focus({ preventScroll: true });
    log.push({ t: 'open', id: entry.id, key: key, cause: cause });
  }
  function close(why) {
    if (!open) return;
    var o = open;
    open = null;
    window.removeEventListener('keydown', o.keyHandler, true);
    window.removeEventListener('keyup', o.keyHandler, true);
    if (o.root.parentNode) o.root.parentNode.removeChild(o.root);
    o.release();
    delete document.body.dataset.endPresentation;
    if (o.before && document.contains(o.before) && o.before.focus) o.before.focus({ preventScroll: true });
    log.push({ t: 'close', id: o.entry.id, why: why });
  }

  // enabled: the popups are on. off: the configuration says they are not (never merely that it did not load).
  function publish() { G.endPresentation.enabled = enabled; G.endPresentation.off = !missing() && !enabled; }
  G.endPresentation = {
    missing: missing,
    ensure: ensure,
    bootImages: bootImages,
    isOpen: function () { return !!open; },
    // js/story-flow.js: the game is at an authored ending, settled, with its cards on show.
    // stepKey identifies the state (its step count and node); an ending opens once per page.
    reached: function (cause, stepKey) {
      if (!enabled || open || !cause) return null;
      var entry = find(cause);
      if (!entry || shownFor[stepKey]) return null;
      shownFor[stepKey] = true;
      openFor(entry, stepKey, JSON.parse(JSON.stringify(cause)));
      return entry.id;
    },
    // Dismissal (Escape does the same, review only): back to the authored ending, unchanged. The
    // flow also closes it, with the action's name, just before a RETRY / CHECKPOINT restore.
    close: function (why) { close(why || 'api'); },
    log: function () { return log.slice(); },
    entries: function () { return DATA.entries.slice(); },
    skipped: function () { return skipped.slice(); }
  };
  configure();
  publish();
})();
