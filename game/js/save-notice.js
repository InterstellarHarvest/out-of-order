// The visitor-record notice (docs/120): one plate, low on the scene beside the item slip, for the few things a player must
// be told about the saved game while playing. It never pauses the game and never writes anything, and it takes the focus
// only for a question (BEGIN AGAIN when the record cannot be replaced): NO first, and a held key answers nothing.
//
//   show(kind, answers)  one plate at a time; answers: { stay, unsaved } for a question. A plate that matters more takes
//                        the place of the one on show, which comes back when that one is answered; one that matters less
//                        waits its turn (docs/123: a recovery notice never takes the place of a save failure or of a
//                        question nobody has answered). What a new plate makes untrue is taken away with it.
//   drop(kinds)          those kinds are over, on show or waiting
//   clear()              everything taken down
//   tick(now, quiet)     every frame, from the flow; quiet: a held silence, an ending still being told or a popup is on the
//                  stage, so the plate waits out of sight until that is over
//
// Drawn like the death popup's panel (its colours and control boxes) in the game's own bitmap faces, under NOTES / FILES.
(function () {
  'use strict';
  var G = window.CYOA_GAME;
  var BOX = { x: 640, y: 716, w: 636, pad: 20, line: 26, button: 36, gap: 12 };
  var C = { edge: '#19393e', bevel: '#abc3b9', face: '#e8dfc6', control: '#bacdc0', controlEdge: '#244348', light: '#f4efda' };
  var leave = function () { location.assign(G.flow.menuUrl()); };
  // role alert: something is wrong; status: it is right again. ms: taken down by itself (only good news is).
  var KINDS = {
    failed: { role: 'alert', text: 'YOUR VISITOR RECORD COULD NOT BE SAVED.\nPROGRESS MAY BE LOST.', buttons: [['DISMISS']] },
    resumed: { role: 'status', ms: 8000, text: 'YOUR VISITOR RECORD IS BEING SAVED AGAIN.', buttons: [['DISMISS']] },
    changed: { role: 'alert', text: 'YOUR VISITOR RECORD HAS CHANGED SINCE THIS VISIT BEGAN.\nTHIS VISIT IS NO LONGER BEING SAVED.', buttons: [['RETURN TO MENU', leave], ['KEEP PLAYING']] },
    // Owner-approved wording 2026-12-30 (docs/123). norecovery: a visit the player chose not to save has no menu to return to.
    recovery: { role: 'alert', text: 'RECOVERY OPTIONS COULD NOT BE LOADED.', buttons: [['RETURN TO MENU', leave], ['DISMISS']] },
    norecovery: { role: 'alert', text: 'RECOVERY OPTIONS COULD NOT BE LOADED.', buttons: [['DISMISS']] },
    // The menu's question (js/main-menu.js ASK), at an ending.
    kept: { role: 'alertdialog', asks: true, text: 'YOUR VISITOR RECORD CANNOT BE REPLACED.\nYOUR EXISTING RECORD WILL BE KEPT.\nBEGIN WITHOUT SAVING?', buttons: [['NO: GO BACK', 'stay'], ['YES: BEGIN UNSAVED', 'unsaved']] },
    unreachable: { role: 'alertdialog', asks: true, text: 'VISITOR RECORDS CANNOT BE REACHED.\nBEGIN WITHOUT SAVING?', buttons: [['NO: GO BACK', 'stay'], ['YES: BEGIN UNSAVED', 'unsaved']] }
  };
  // Which plate is on show when there are several: a question first, then what stops the saving, then a failure, then the
  // recovery notice, then good news. OVER: what a new plate makes untrue.
  var RANK = { kept: 4, unreachable: 4, changed: 3, failed: 2, recovery: 1, norecovery: 1, resumed: 0 };
  var OVER = { resumed: ['failed'], failed: ['resumed'], changed: ['failed', 'resumed'] };
  var on = null; // { kind, node, until, from: what had the focus before the plate }
  var waiting = []; // { kind, answers } behind the plate on show

  function el(tag, parent, style, attrs) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    n.style.position = 'absolute';
    Object.keys(style).forEach(function (k) { n.style[k] = typeof style[k] === 'number' ? style[k] + 'px' : style[k]; });
    parent.appendChild(n);
    return n;
  }
  function button(parent, x, y, spec, answers) {
    var act = typeof spec[1] === 'string' ? answers[spec[1]] : spec[1];
    var w = G.text.inkWidth(spec[0], 'labels') + 40;
    var b = el('button', parent, { left: x, top: y, width: w, height: BOX.button, padding: '0', border: '0', background: C.control, cursor: 'pointer', outline: 'none' },
      { type: 'button', 'aria-label': spec[0], 'data-notice-button': spec[0] });
    // Focus and hover share one look, as everywhere in the game: the light edge.
    var paint = function (lit) { b.style.boxShadow = 'inset 0 0 0 4px ' + (lit ? C.light : C.controlEdge); b.style.background = lit ? C.controlEdge : C.control; label(lit); };
    var cv = el('canvas', b, { left: 20, top: Math.round((BOX.button - G.text.lineHeight('labels')) / 2), pointerEvents: 'none' }, { 'aria-hidden': 'true' });
    var label = function (lit) { G.text.label(cv, spec[0], lit ? 'light' : 'dark', 'labels'); };
    ['focus', 'pointerenter'].forEach(function (t) { b.addEventListener(t, function () { paint(true); }); });
    ['blur', 'pointerleave'].forEach(function (t) { b.addEventListener(t, function () { paint(document.activeElement === b && t !== 'blur'); }); });
    b.addEventListener('keydown', function (e) { if (e.repeat) e.preventDefault(); });
    // An answer goes where it leads; DISMISS gives the focus back to whatever had it.
    b.addEventListener('click', function () { var to = on && on.from; down(); if (act) act(); else if (to && to.isConnected) to.focus({ preventScroll: true }); next(); });
    paint(false);
    return w;
  }
  function show(kind, answers) {
    drop(OVER[kind] || [], true);
    waiting = waiting.filter(function (w) { return w.kind !== kind; });
    if (on && RANK[on.kind] > RANK[kind]) { waiting.push({ kind: kind, answers: answers }); return; }
    // The plate it takes the place of comes back afterwards, unless it is the same thing said again or passing good news.
    if (on && RANK[on.kind] < RANK[kind] && !on.ms) waiting.push({ kind: on.kind, answers: on.answers });
    down();
    var k = KINDS[kind], stage = document.getElementById('stage');
    var lines = G.text.wrap(k.text, BOX.w - 2 * BOX.pad, 'dialogue');
    var h = 2 * BOX.pad + lines.length * BOX.line + BOX.gap + BOX.button;
    var node = el('div', stage, { left: BOX.x, top: BOX.y + 130 - h, width: BOX.w, height: h, background: C.face, boxShadow: 'inset 0 0 0 4px ' + C.edge + ', inset 0 0 0 8px ' + C.bevel, visibility: 'hidden' }, { id: 'saveNotice', role: k.role, 'data-kind': kind, 'aria-label': 'Visitor record' });
    node.addEventListener('focusin', function (e) { if (on && e.relatedTarget && !node.contains(e.relatedTarget)) on.from = e.relatedTarget; });
    if (k.asks) node.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); down(); answers.stay(); next(); } });
    stage.insertBefore(node, document.getElementById('itemNotice') || null);
    var cv = el('canvas', node, { left: BOX.pad, top: BOX.pad }, { 'aria-hidden': 'true' });
    G.text.draw(cv, lines, 'dark', BOX.line, BOX.w - 2 * BOX.pad, lines.length * BOX.line, undefined, 'dialogue');
    var said = document.createElement('span');
    said.className = 'visually-hidden';
    said.id = 'saveNoticeText';
    node.setAttribute('aria-describedby', said.id);
    node.appendChild(said);
    var x = BOX.pad;
    k.buttons.forEach(function (b) { x += button(node, x, h - BOX.pad - BOX.button, b, answers) + BOX.gap; });
    on = { kind: kind, answers: answers, node: node, said: said, text: k.text.replace(/\n/g, ' '), ms: k.ms, asks: k.asks, until: Infinity };
  }
  function down() {
    if (!on) return;
    on.node.remove();
    on = null;
  }
  // The most important plate still waiting, once nothing is on show.
  function next() {
    if (on || !waiting.length) return;
    var w = waiting.reduce(function (a, b) { return RANK[b.kind] > RANK[a.kind] ? b : a; });
    waiting = waiting.filter(function (x) { return x !== w; });
    show(w.kind, w.answers);
  }
  function drop(kinds, stay) {
    waiting = waiting.filter(function (w) { return kinds.indexOf(w.kind) === -1; });
    if (on && kinds.indexOf(on.kind) !== -1) down();
    if (!stay) next();
  }
  function clear() {
    waiting = [];
    down();
  }
  function tick(now, quiet) {
    if (!on) return;
    if (now >= on.until) { down(); return next(); }
    var shown = on.node.style.visibility !== 'hidden';
    if (shown === !quiet) return;
    on.node.style.visibility = quiet ? 'hidden' : '';
    if (quiet) return;
    if (!on.said.textContent) on.said.textContent = on.text; // spoken when it is first seen, once
    if (on.asks) on.node.querySelector('button').focus({ preventScroll: true });
    if (on.ms && on.until === Infinity) on.until = now + on.ms;
  }

  // The recovery notice (game/index.html, docs/126) in the game's own faces, once they are here; without them it keeps its
  // plain text.
  if (window.CYOA_RECOVERY) window.CYOA_RECOVERY.draw = function (canvas, text, ink, role) {
    var fonts = Object.keys(window.M1_LAB_DATA.fonts);
    if (!fonts.every(function (id) { return G.image('font:' + id); })) return false;
    try { G.text.label(canvas, text, ink, role); return true; } catch (e) { return false; }
  };

  G.saveNotice = { show: show, drop: drop, clear: clear, tick: tick, kinds: KINDS, box: BOX, waiting: function () { return waiting.map(function (w) { return w.kind; }); } };
})();
