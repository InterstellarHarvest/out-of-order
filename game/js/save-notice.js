// The visitor-record notice (docs/120): one plate, low on the scene beside the item slip, for the few things a player must
// be told about the saved game while playing. It never pauses the game and never writes anything, and it takes the focus
// only for a question (BEGIN AGAIN when the record cannot be replaced): NO first, and a held key answers nothing.
//
//   show(kind, answers)  one plate at a time; a new kind replaces the one on show; answers: { no, yes } for a question
//   clear()              taken down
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
    again: { role: 'status', ms: 8000, text: 'YOUR VISITOR RECORD IS BEING SAVED AGAIN.', buttons: [['DISMISS']] },
    changed: { role: 'alert', text: 'YOUR VISITOR RECORD HAS CHANGED SINCE THIS VISIT BEGAN.\nTHIS VISIT IS NO LONGER BEING SAVED.', buttons: [['RETURN TO MENU', leave], ['KEEP PLAYING']] },
    recovery: { role: 'alert', text: 'RECOVERY OPTIONS COULD NOT BE LOADED.\nYOUR VISITOR RECORD IS KEPT.\nRELOAD BEFORE BEGINNING AGAIN.', buttons: [['RELOAD', leave], ['DISMISS']] },
    norecovery: { role: 'alert', text: 'RECOVERY OPTIONS COULD NOT BE LOADED.', buttons: [['DISMISS']] },
    // The menu's question (js/main-menu.js ASK), at an ending.
    kept: { role: 'alertdialog', asks: true, text: 'YOUR VISITOR RECORD CANNOT BE REPLACED.\nYOUR EXISTING RECORD WILL BE KEPT.\nBEGIN WITHOUT SAVING?', buttons: [['NO: GO BACK', 'no'], ['YES: BEGIN UNSAVED', 'yes']] },
    unreachable: { role: 'alertdialog', asks: true, text: 'VISITOR RECORDS CANNOT BE REACHED.\nBEGIN WITHOUT SAVING?', buttons: [['NO: GO BACK', 'no'], ['YES: BEGIN UNSAVED', 'yes']] }
  };
  var on = null; // { kind, node, until, from: what had the focus before the plate }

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
    var b = el('button', parent, { left: x, top: y, width: w, height: BOX.button, padding: '0', border: '0', background: C.control, cursor: 'pointer', outline: 'none', pointerEvents: 'auto' },
      { type: 'button', 'aria-label': spec[0], 'data-notice-button': spec[0] });
    // Focus and hover share one look, as everywhere in the game: the light edge.
    var paint = function (lit) { b.style.boxShadow = 'inset 0 0 0 4px ' + (lit ? C.light : C.controlEdge); b.style.background = lit ? C.controlEdge : C.control; label(lit); };
    var cv = el('canvas', b, { left: 20, top: Math.round((BOX.button - G.text.lineHeight('labels')) / 2), pointerEvents: 'none' }, { 'aria-hidden': 'true' });
    var label = function (lit) { G.text.label(cv, spec[0], lit ? 'light' : 'dark', 'labels'); };
    ['focus', 'pointerenter'].forEach(function (t) { b.addEventListener(t, function () { paint(true); }); });
    ['blur', 'pointerleave'].forEach(function (t) { b.addEventListener(t, function () { paint(document.activeElement === b && t !== 'blur'); }); });
    b.addEventListener('keydown', function (e) { if (e.repeat) e.preventDefault(); });
    // An answer goes where it leads; DISMISS gives the focus back to whatever had it.
    b.addEventListener('click', function () { var to = on && on.from; clear(); if (act) act(); else if (to && to.isConnected) to.focus({ preventScroll: true }); });
    paint(false);
    return w;
  }
  function show(kind, answers) {
    clear();
    var k = KINDS[kind], stage = document.getElementById('stage');
    var lines = G.text.wrap(k.text, BOX.w - 2 * BOX.pad, 'dialogue');
    var h = 2 * BOX.pad + lines.length * BOX.line + BOX.gap + BOX.button;
    var node = el('div', stage, { left: BOX.x, top: BOX.y + 130 - h, width: BOX.w, height: h, background: C.face, boxShadow: 'inset 0 0 0 4px ' + C.edge + ', inset 0 0 0 8px ' + C.bevel, visibility: 'hidden' }, { id: 'saveNotice', role: k.role, 'data-kind': kind, 'aria-label': 'Visitor record' });
    node.addEventListener('focusin', function (e) { if (on && e.relatedTarget && !node.contains(e.relatedTarget)) on.from = e.relatedTarget; });
    if (k.asks) node.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); clear(); answers.no(); } });
    stage.insertBefore(node, document.getElementById('itemNotice') || null);
    var cv = el('canvas', node, { left: BOX.pad, top: BOX.pad }, { 'aria-hidden': 'true' });
    G.text.draw(cv, lines, 'dark', BOX.line, BOX.w - 2 * BOX.pad, lines.length * BOX.line, undefined, 'dialogue');
    var said = document.createElement('span');
    said.className = 'visually-hidden';
    node.appendChild(said);
    var x = BOX.pad;
    k.buttons.forEach(function (b) { x += button(node, x, h - BOX.pad - BOX.button, b, answers) + BOX.gap; });
    on = { kind: kind, node: node, said: said, text: k.text.replace(/\n/g, ' '), ms: k.ms, asks: k.asks, until: Infinity };
  }
  function clear() {
    if (!on) return;
    on.node.remove();
    on = null;
  }
  function tick(now, quiet) {
    if (!on) return;
    if (now >= on.until) return clear();
    var shown = on.node.style.visibility !== 'hidden';
    if (shown === !quiet) return;
    on.node.style.visibility = quiet ? 'hidden' : '';
    if (quiet) return;
    if (!on.said.textContent) on.said.textContent = on.text; // spoken when it is first seen, once
    if (on.asks) on.node.querySelector('button').focus({ preventScroll: true });
    if (on.ms && on.until === Infinity) on.until = now + on.ms;
  }

  G.saveNotice = { show: show, clear: clear, tick: tick, kinds: KINDS, box: BOX };
})();
