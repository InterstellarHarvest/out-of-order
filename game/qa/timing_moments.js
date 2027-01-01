// Three moments the browser suites must catch while they last (docs/125; game issue #42, final release FR04 and FR75).
// Nothing here changes the game: each helper works in one test page, on the game's own objects or by watching the DOM.
//
//   the cards' arrival   held part-way by giving the running motion a clock that stands still, then let go: it runs on
//                        to its end by itself
//   the slip's fade-in   held the same way until a drawn frame shows it, then clicked in that frame
//   the lower display    not held: every change is recorded, in order, from before the menu exists
'use strict';
const fs = require('fs');
const path = require('path');

const HELD_ARRIVAL = 0.6; // of the cards' own movement: they are on show, and still moving
const HELD_FADE_MS = 250; // half-way up the 500 ms fade-in

// Call before the arrival begins. The observer runs between the game's frame that starts the arrival and the next one,
// so however slow the machine is the cards cannot get past the held point.
async function holdArrival(page) {
  await page.evaluate((part) => {
    const G = window.CYOA_GAME;
    const H = window.__arrival = { held: false, clicks: 0, clicksWhileArriving: 0 };
    H.count = (e) => { if (!e.isTrusted || !H.held) return; H.clicks++; if (document.body.dataset.phase === 'arriving') H.clicksWhileArriving++; };
    document.addEventListener('click', H.count, true);
    H.mo = new MutationObserver(() => {
      if (H.held || document.body.dataset.phase !== 'arriving' || !G.ui.motion) return;
      H.held = true;
      H.motion = G.ui.motion;
      H.age = G.layout.choices.feedback.awayMs * part;
      Object.defineProperty(H.motion, 'start', { configurable: true, enumerable: true, get: () => performance.now() - H.age });
    });
    H.mo.observe(document.body, { attributes: true, attributeFilter: ['data-phase'] });
  }, HELD_ARRIVAL);
}

// Waits until the held arrival has been drawn with a card under the pointer, and reports what is on show. If the game has
// left the arrival (a click was accepted) it reports that at once.
async function arrivalSeen(page, x, y) {
  return page.evaluate(([px, py]) => new Promise((res) => {
    const G = window.CYOA_GAME, H = window.__arrival, t0 = performance.now();
    (function look() {
      const el = document.elementFromPoint(px, py);
      const card = el && el.closest('#choiceViewport .choice');
      const lefts = Array.from(document.querySelectorAll('#choiceViewport .choice')).filter((b) => b.style.display !== 'none').map((b) => parseInt(b.style.left));
      const s = { phase: document.body.dataset.phase, kind: G.ui.motion && G.ui.motion.kind, moving: lefts.length > 0 && lefts.every((l) => l > 0), lefts, cardUnderPointer: !!card,
        node: G.state.node, clicks: H.clicks, clicksWhileArriving: H.clicksWhileArriving };
      if ((s.phase === 'arriving' && s.moving && s.cardUnderPointer) || (H.held && s.phase !== 'arriving') || performance.now() - t0 > 10000) return res(s);
      requestAnimationFrame(look);
    })();
  }), [x, y]);
}

async function releaseArrival(page) {
  await page.evaluate(() => {
    const H = window.__arrival;
    H.mo.disconnect();
    document.removeEventListener('click', H.count, true);
    if (H.held) Object.defineProperty(H.motion, 'start', { configurable: true, enumerable: true, writable: true, value: performance.now() - H.age });
  });
}

// Grants an item, holds the slip part-way through its fade-in, waits for a drawn frame that shows it there, clicks it in
// that frame, then logs every frame (f: the frame's own time, which is what the game draws by) until a little after it has gone.
// `stall`: keep the page busy that long before the click (run_timing_qa.js).
async function dismissDuringFadeIn(page, stall) {
  return page.evaluate(([age, busy]) => new Promise((res) => {
    const G = window.CYOA_GAME, n = document.getElementById('itemNotice');
    const out = { fadeIn: G.TUNING.notice.fadeInMs, seen: null, click: null, after: [] };
    const t0 = performance.now();
    G.notifyItem('wc_key');
    const slip = G.ui.notice;
    Object.defineProperty(slip, 'start', { configurable: true, enumerable: true, get: () => performance.now() - age });
    if (busy) while (performance.now() - t0 < busy) { /* a page too busy to draw */ }
    const shown = () => Number(n.style.opacity);
    requestAnimationFrame(function frame(f) {
      if (!out.click) {
        const s = { o: shown(), display: n.style.display, age: f - slip.start, leaving: !!slip.out, waited: Math.round(performance.now() - t0) };
        const rising = s.display !== 'none' && s.o > 0 && s.o < 1 && s.age > 0 && s.age < out.fadeIn;
        if (rising) {
          out.seen = s;
          const current = G.noticeOpacity();
          n.click();
          out.click = { current, leaving: !!slip.out, from: slip.out && slip.out.from, at: slip.out && slip.out.at, due: slip.until, shown: shown() };
        } else if (performance.now() - t0 > 3000) { out.seen = s; G.clearNotices(); return res(out); }
      } else {
        out.after.push({ f, o: n.style.display === 'none' ? null : shown() });
        if (out.after.filter((x) => x.o === null).length >= 5 || performance.now() - t0 > 8000) return res(out);
      }
      requestAnimationFrame(frame);
    });
  }), [HELD_FADE_MS, stall]);
}

// Call before the page is opened. A mutation record keeps the value it replaced, so the full run of values is known even
// when a busy page makes several changes in one frame.
async function recordLower(page) {
  await page.addInitScript(() => {
    const WHAT = { 'data-typing': 'typing', 'data-lower': 'lower', 'data-look': 'look' };
    const R = window.__lower = { raw: [], whileTyping: [] };
    const wanted = (e, a) => (a === 'data-typing' ? e.matches('#mainMenu .menu-readout') : a === 'data-lower' ? e.id === 'mainMenu' : a === 'data-look' && e.matches('#mainMenu [data-plate=settings]'));
    new MutationObserver((list) => {
      const t = performance.now();
      let typed = false;
      list.forEach((m) => {
        if (m.attributeName === 'data-typed') typed = true;
        else if (wanted(m.target, m.attributeName)) R.raw.push({ t, what: WHAT[m.attributeName], from: m.oldValue, el: m.target, attr: m.attributeName });
      });
      const menu = document.getElementById('mainMenu');
      const screen = menu && menu.querySelector('.menu-readout');
      if (typed && screen && screen.dataset.typing === 'typing') {
        const s = menu.querySelector('[data-plate=settings]'), l = menu.querySelector('[data-plate=credits]');
        R.whileTyping.push({ lower: menu.dataset.lower, vis: getComputedStyle(s).visibility, tab: s.tabIndex, disabled: s.getAttribute('aria-disabled'), light: l.getAttribute('aria-disabled') });
      }
    }).observe(document, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: Object.keys(WHAT).concat('data-typed') });
  });
}

// The recorded changes, oldest first: { t, what, to }. A change's new value is the next one's old value, or today's.
async function lowerSequence(page) {
  return page.evaluate(() => {
    const R = window.__lower;
    const changes = R.raw.map((m, i) => {
      const next = R.raw.slice(i + 1).find((x) => x.el === m.el && x.attr === m.attr);
      return { t: Math.round(m.t), what: m.what, from: m.from, to: next ? next.from : m.el.getAttribute(m.attr) };
    });
    return { changes, whileTyping: R.whileTyping };
  });
}

// Negative controls: serve one script with one line changed, to this page only. The file on disk is never touched, and a
// control whose line is no longer there throws instead of proving nothing.
async function mutate(page, root, m) {
  const src = fs.readFileSync(path.join(root, m.file), 'utf8');
  if (src.split(m.find).length !== 2) throw new Error('negative control: expected once in ' + m.file + ': ' + m.find);
  await page.route('**/' + m.file, (route) => route.fulfill({ contentType: 'text/javascript', body: src.replace(m.find, () => m.put) }));
}

module.exports = { holdArrival, arrivalSeen, releaseArrival, dismissDuringFadeIn, recordLower, lowerSequence, mutate };
