// The inventory strip, worked as a player works it (docs/138, FR88). Shared by the browser suites; QA only.
// An arrow with nothing further its way is announced unavailable (aria-disabled, docs/128) and still takes a press that
// moves nothing. Playwright's click waits for such a control to become available, so a loop that clicks past the end hangs.
// Here an arrow that works is clicked with all of Playwright's own checks on, and only the press at an end is a bare mouse
// press. How far the strip should go comes from the items held, never from the game's own limit or the arrows' state.
'use strict';

const ARROW = { right: '#inv-right', left: '#inv-left' };
const VISIBLE = 6;

const settled = (page) => page.waitForFunction(() => !window.CYOA_GAME.inventoryBusy(performance.now()), null, { timeout: 10000 });

const read = (page) => page.evaluate(() => {
  const G = window.CYOA_GAME, W = document.getElementById('invWindow').getBoundingClientRect();
  // Visible = displayed and inside the strip window (the spare slots that carry the slide sit outside it).
  const shown = Array.from(document.querySelectorAll('#invWindow .slot[data-item]')).filter((n) => {
    const r = n.getBoundingClientRect();
    return n.dataset.item && getComputedStyle(n).display !== 'none' && r.width && r.left >= W.left - 1 && r.right <= W.right + 1;
  }).sort((a, b) => a.dataset.index - b.dataset.index).map((n) => n.dataset.item);
  const arrow = (id) => { const b = document.getElementById(id); return { off: b.getAttribute('aria-disabled') === 'true', tab: b.tabIndex }; };
  return { start: G.ui.inv.start, held: G.state.inventory.slice(), shown, left: arrow('inv-left'), right: arrow('inv-right'), node: G.state.node, said: G.state.transcript.length };
});

const last = (s) => Math.max(0, s.held.length - VISIBLE);

// What is wrong with the strip at rest: it must show exactly the held items of its place, in order, and each arrow must be
// available (and a keyboard stop) exactly while there is more its way.
function faults(s) {
  const out = [], at = 'at ' + s.start + ': ';
  if (s.start < 0 || s.start > last(s)) out.push(at + 'outside 0-' + last(s));
  if (JSON.stringify(s.shown) !== JSON.stringify(s.held.slice(s.start, s.start + VISIBLE))) out.push(at + 'shows ' + s.shown.join());
  [['left', s.start > 0], ['right', s.start < last(s)]].forEach(([dir, more]) => {
    if (s[dir].off === more || s[dir].tab !== (more ? 0 : -1)) out.push(at + 'the ' + dir + ' arrow is ' + JSON.stringify(s[dir]) + (more ? ' with more that way' : ' at its end'));
  });
  return out;
}

// One press at a time to the end that way. wrong is empty only if every press moved one item and the end was truly reached.
async function walk(page, dir) {
  await settled(page);
  let s = await read(page), steps = 0;
  const wrong = faults(s), seen = new Set(s.shown), held = JSON.stringify(s.held), end = dir === 'right' ? last(s) : 0;
  while (s.start !== end && steps < last(s)) {
    if (s[dir].off) break;
    await page.click(ARROW[dir]);
    await settled(page);
    const n = await read(page);
    steps++;
    wrong.push(...faults(n));
    if (n.start !== s.start + (dir === 'right' ? 1 : -1)) wrong.push('press ' + steps + ' went from ' + s.start + ' to ' + n.start);
    if (JSON.stringify(n.held) !== held) wrong.push('press ' + steps + ' changed what is held');
    n.shown.forEach((i) => seen.add(i));
    s = n;
  }
  if (s.start !== end) wrong.push('stopped at ' + s.start + ', not ' + end);
  return { steps, seen: [...seen], start: s.start, wrong };
}

// A mouse press on an arrow at its end: announced unavailable, and nothing at all changes.
async function pressAtEnd(page, dir) {
  await settled(page);
  const before = await read(page), b = await page.locator(ARROW[dir]).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await settled(page);
  const after = await read(page);
  return { ok: before[dir].off && before.start === (dir === 'right' ? last(before) : 0) && JSON.stringify(after) === JSON.stringify(before), before, after };
}

// For a search that turns the strip until an item shows: nothing further this way. The caller still checks that it showed.
const ended = (page, dir) => page.$eval(ARROW[dir] || dir, (b) => b.getAttribute('aria-disabled') === 'true');

module.exports = { ended, pressAtEnd, read, walk };
