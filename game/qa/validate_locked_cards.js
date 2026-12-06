#!/usr/bin/env node
// Locked cards (game issue #29), no browser. Rules.view's `locked` list is presentation only:
//   scope      the eligibility rule, over the whole story: which authored actions can ever show locked, and why
//   real       from every real review-start save, the reachable states (real rules, real dice) up to DEPTH choices:
//              every locked card is exactly an eligible action whose only unmet condition is the item ('missing'), or
//              whose own check was rolled / once taken ('attempted'); a locked card is never also open; anything gated on
//              story state never shows (e.g. ch5_robot_pickup's struggle once jam_stapler was rolled)
//   inert      a locked card cannot be taken: Rules.step refuses it, and the state is unchanged
//   pure       computing the view changes nothing: the state and its save are byte-identical before and after
//   isolated   step(), saves and the validator never read lockedCards (only view() does)
//   owner      the docs/123 cases show locked: Lot 31 (SHOW / USE), the groom's SHOW wedding ring, the boiler's
//              Lot 53 ticket and staff pass
//   node game/qa/validate_locked_cards.js        writes game/qa/locked_cards_results.json (not committed)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const Rules = require('../js/rules.js');
const { story } = require('../content/story.generated.js');
const DEPTH = 7;
const results = [];
const check = (group, name, ok, detail) => { results.push({ group, name, ok: !!ok }); if (!ok) console.error('FAIL [' + group + '] ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700))); };
const box = {};
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tools/review/review-starts.generated.js'), 'utf8'), { window: box });

// scope ----------------------------------------------------------------------------------------------------------
const eligible = [];
for (const [cid, ch] of Object.entries(story.chapters)) for (const [nid, n] of Object.entries(ch.nodes)) {
  for (const c of n.choices) if ((c.if && c.if.has) || c.check || c.once) eligible.push({ at: cid + ':' + nid, id: c.id });
  for (const v of ['show', 'use']) for (const [item, e] of Object.entries(n[v] || {})) if (e.say && (v === 'use' || n.mode === 'dialogue')) eligible.push({ at: cid + ':' + nid, id: v + ':' + item });
}
const eligibleKey = new Set(eligible.map((e) => e.at + '|' + e.id));
check('scope', 'eligible actions: item-gated choices, checked or once choices, and SHOW / USE entries with words (' + eligible.length + ')', eligible.length > 100, eligible.length);

// real -----------------------------------------------------------------------------------------------------------
const seen = new Set();
const found = [];
let states = 0, overlap = [], wrong = [], refusedOk = 0, refusedBad = [], impure = [];
function visit(state, d) {
  const key = state.chapter + ':' + state.node + '|' + state.inventory.join() + '|' + Object.keys(state.checks).sort().join() + '|' + state.steps;
  if (seen.has(key)) return; seen.add(key); states++;
  const before = JSON.stringify(state), saved = Rules.serialize(story, state, { presented: state.transcript.length });
  const v = Rules.view(story, state);
  if (JSON.stringify(state) !== before || Rules.serialize(story, state, { presented: state.transcript.length }) !== saved) impure.push(state.node);
  const n = story.chapters[state.chapter].nodes[state.node];
  for (const l of v.locked) {
    const at = state.chapter + ':' + state.node;
    found.push({ at, id: l.id, why: l.why });
    if (v.cards.some((c) => c.id === l.id)) overlap.push(at + ' ' + l.id);
    if (!eligibleKey.has(at + '|' + l.id)) wrong.push('not eligible ' + at + ' ' + l.id);
    const isEntry = /^(show|use):/.test(l.id);
    if (isEntry) {
      const [verb, item] = l.id.split(':'); const e = n[verb][item];
      if (l.why === 'missing' && state.inventory.includes(item)) wrong.push('carried ' + at + ' ' + l.id);
      if (l.why === 'attempted' && !((e.check && state.checks[e.check.id]) || e.once)) wrong.push('not attempted ' + at + ' ' + l.id);
    } else {
      const c = n.choices.find((x) => x.id === l.id);
      if (l.why === 'missing' && (!c.if || !c.if.has || state.inventory.includes(c.if.has))) wrong.push('item carried / not item-gated ' + at + ' ' + l.id);
      if (l.why === 'attempted' && !((c.check && state.checks[c.check.id]) || c.once)) wrong.push('not attempted ' + at + ' ' + l.id);
      if (c.if && Object.keys(c.if).some((k) => !['has'].includes(k))) {
        // every non-item condition must hold: re-run the view with the item granted; the card must then be open or attempted
        const s2 = JSON.parse(JSON.stringify(state)); if (c.if.has && !s2.inventory.includes(c.if.has)) s2.inventory.push(c.if.has);
        const v2 = Rules.view(story, s2);
        if (l.why === 'missing' && !v2.cards.some((x) => x.id === l.id) && !v2.locked.some((x) => x.id === l.id && x.why === 'attempted')) wrong.push('story-state guard leaked ' + at + ' ' + l.id);
      }
    }
    // inert: the rules refuse the locked action
    const input = isEntry ? { verb: l.id.split(':')[0], item: l.id.split(':')[1] } : { choice: l.id };
    const snap = JSON.stringify(state);
    let threw = false;
    try { Rules.step(story, state, input); } catch (e) { threw = true; }
    if (threw && JSON.stringify(state) === snap) refusedOk++; else refusedBad.push(at + ' ' + l.id);
  }
  if (d >= DEPTH || v.end) return;
  for (const c of v.cards) { try { visit(Rules.step(story, state, { choice: c.id }).state, d + 1); } catch (e) { /* a check's other outcome etc. */ } }
}
for (const s of box.REVIEW_STARTS.starts) { const r = Rules.restore(story, JSON.parse(s.save)); if (r.ok) visit(r.state, 0); }
const nodes = new Set(found.map((f) => f.at));
check('real', 'states walked from all ' + box.REVIEW_STARTS.starts.length + ' review starts (depth ' + DEPTH + '): ' + states + '; locked cards seen at ' + nodes.size + ' nodes', states > 1000 && nodes.size >= 20, { states, nodes: nodes.size });
check('real', 'a locked card is never also an open card', overlap.length === 0, overlap.slice(0, 5));
check('real', 'every locked card is eligible, for its stated reason: missing = item not carried (every other condition holds), attempted = its own check rolled or once taken', wrong.length === 0, wrong.slice(0, 8));
check('real', 'both reasons occur in real play', found.some((f) => f.why === 'missing') && found.some((f) => f.why === 'attempted'), [...new Set(found.map((f) => f.why))]);
check('inert', 'Rules.step refuses every locked card (' + refusedOk + ' tried) and leaves the state unchanged', refusedBad.length === 0 && refusedOk > 0, refusedBad.slice(0, 5));
check('pure', 'computing the view (with locked cards) changes neither the state nor its save', impure.length === 0, impure.slice(0, 5));

// hidden story-state guard (untried of another card's check) ------------------------------------------------------
{
  const n = story.chapters['chapter-05'].nodes.ch5_robot_pickup;
  const struggle = n.choices.find((c) => c.id === 'struggle'), jam = n.choices.find((c) => c.id === 'jam_stapler');
  check('real', 'ch5_robot_pickup: struggle and jam_stapler retire each other through untried (the case the rule hides)', struggle.if.untried === jam.check.id && jam.if.untried === struggle.check.id);
  const r = Rules.restore(story, JSON.parse(box.REVIEW_STARTS.starts.find((s) => s.id === 'ch5-squirrels').save));
  const s = JSON.parse(JSON.stringify(r.state));
  s.chapter = 'chapter-05'; s.node = 'ch5_robot_pickup'; s.checks[jam.check.id] = { ok: false, raw: 1 };
  if (!s.inventory.includes('red_stapler')) s.inventory.push('red_stapler');
  const v = Rules.view(story, s);
  check('real', 'once jam_stapler was rolled, struggle stays hidden (not "ALREADY ATTEMPTED"), and jam_stapler shows ALREADY ATTEMPTED', !v.cards.some((c) => c.id === 'struggle') && !v.locked.some((c) => c.id === 'struggle')
    && v.locked.some((c) => c.id === 'jam_stapler' && c.why === 'attempted' && c.reason === 'ALREADY ATTEMPTED'), { cards: v.cards.map((c) => c.id), locked: v.locked.map((c) => c.id + ':' + c.why) });
}

// isolated -------------------------------------------------------------------------------------------------------
{
  const src = fs.readFileSync(path.join(ROOT, 'game/js/rules.js'), 'utf8');
  const uses = src.split('\n').filter((l) => /lockedCards\(/.test(l) && !/function lockedCards/.test(l));
  check('isolated', 'lockedCards is read by view() only: never by step(), saves, replay or the validator', uses.length === 1 && /locked: lockedCards\(story, state\)/.test(uses[0]), uses);
}

// owner (docs/123) -----------------------------------------------------------------------------------------------
{
  const want = [['chapter-04:hotel_auction_chair_lot31', 'show:acting_director_badge'], ['chapter-04:hotel_auction_chair_lot31', 'use:red_stapler'],
    ['chapter-04:hotel_boiler_groom_encounter', 'groom_show_ring'], ['chapter-04:hotel_boiler_pressure_intro', 'boiler_show_dispute_ticket'],
    ['chapter-04:hotel_boiler_pressure_intro', 'boiler_show_staff_pass']];
  const miss = want.filter(([at, id]) => !found.some((f) => f.at === at && f.id === id && f.why === 'missing'));
  check('owner', 'docs/123: Lot 31 SHOW / USE, the groom\'s SHOW wedding ring, the boiler\'s Lot 53 ticket and staff pass show locked in real play', miss.length === 0, miss);
  const lot31 = found.filter((f) => f.at === 'chapter-04:hotel_auction_chair_lot31');
  const s = Rules.restore(story, JSON.parse(box.REVIEW_STARTS.starts.find((x) => x.id === 'ch4-auctioneer-arrival').save));
  const n = story.chapters['chapter-04'].nodes.hotel_auction_chair_lot31;
  check('owner', 'Lot 31 has four SHOW / USE actions with words, each eligible', ['show:acting_director_badge', 'show:expo_examiner_badge', 'show:pavilion_temporary_staff_pass', 'use:red_stapler'].every((id) => eligibleKey.has('chapter-04:hotel_auction_chair_lot31|' + id)) && !!n && s.ok, lot31);
  const reason = Rules.view(story, (() => { const st = JSON.parse(JSON.stringify(s.state)); st.chapter = 'chapter-04'; st.node = 'hotel_boiler_pressure_intro'; st.inventory = st.inventory.filter((i) => i !== 'lot_53_dispute_ticket'); return st; })()).locked.find((l) => l.id === 'boiler_show_dispute_ticket');
  check('owner', 'reason text: REQUIRES: LOT 53 DISPUTE TICKET — NOT IN INVENTORY (docs/123)', reason && reason.reason === 'REQUIRES: LOT 53 DISPUTE TICKET — NOT IN INVENTORY', reason);
}

fs.writeFileSync(path.join(__dirname, 'locked_cards_results.json'), JSON.stringify({ results }, null, 2) + '\n');
const failed = results.filter((r) => !r.ok);
console.log('locked cards ' + (results.length - failed.length) + '/' + results.length + (failed.length ? ' FAILED' : ' passed'));
process.exit(failed.length ? 1 : 0);
