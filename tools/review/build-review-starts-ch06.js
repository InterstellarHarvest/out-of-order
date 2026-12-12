// DEVELOPMENT / REVIEW ONLY (game docs/114). Chapter 6 - At Your Service review starts, called by build-review-starts.js.
//
// Every save is a real playthrough: real paths found with the real rules from the real Chapter 5 surviving endings that
// build-review-starts.js found, real dice. Nothing is invented.
//   bridge   each of the five Chapter 5 surviving endings (the service road launched and walked), standing on the ending
//            with its CONTINUE into Chapter 6 not taken: pressing it plays Form 27B-6 and Chapter 6's arrival variant
//   moments  every Chapter 6 Focus A node, the first conversation with each speaker, every Chapter 6 scene state and
//            conditional Focus state at a node where its own condition holds, every SHOW / USE gesture
//   deaths   each of the seven fatal endings, from a playthrough whose real roll (or certain step) is fatal there
//   exits    each of the four surviving departures
// A moment's save stands on the input before it (the arrival is seen live); a death stands on the deciding input.
'use strict';

module.exports = function ch06Starts({ story, Rules, ch5Found, pools, replay, searchIn }) {
  const CH = 'chapter-06';
  const N = story.chapters[CH].nodes;
  const starts = [];
  const big = (s) => s.toUpperCase().replace(/_/g, ' ');
  const inputsOf = (s) => {
    const v = Rules.view(story, s);
    return v.cards.filter((c) => c.kind !== 'system').map((c) => ({ choice: c.id }))
      .concat(...v.items.map((it) => ['show', 'use'].filter((vb) => it[vb]).map((vb) => ({ item: it.id, verb: vb }))));
  };
  const save = (state, entry) => Rules.serialize(story, state, { presented: state.transcript.length,
    points: { checkpoint: { chapter: entry.chapter, state: entry, cursor: { presented: entry.presentFrom } }, retry: null } });

  // 1. Bridge, and the Chapter 6 entry pool ---------------------------------------------------------------------
  const EXITS = [
    ['ch5-exit-service-gate', 'service_gate_exit', null, 'service pedestrian gate'],
    ['ch5-exit-dispatch-gate', 'dispatch_gate_exit', null, 'dispatch gate'],
    ['ch5-exit-towpath', 'ch5_grounds_towpath_exit', null, 'canal towpath'],
    ['ch5-exit-road-launched', 'ch5_grounds_service_road', 'launched', 'service road, launched'],
    ['ch5-exit-road-walked', 'ch5_grounds_service_road', 'walked', 'service road, walked']
  ];
  const pool = []; // { seed, exit, exitState, ch5entry, entry }
  const enter = (exitState) => Rules.step(story, exitState, { choice: Rules.view(story, exitState).cards[0].id }).state;
  for (const [fid, node, approach, label] of EXITS) {
    const f = ch5Found[fid];
    if (!f) throw new Error('no Chapter 5 playthrough for ' + fid);
    const exitState = Rules.step(story, f.state, f.input).state;
    if (exitState.node !== node || (approach && exitState.flags.ch5_exit_approach !== approach)) throw new Error(fid + ' does not stand on ' + node);
    const entry = enter(exitState);
    if (entry.chapter !== CH || entry.node !== 'ch6_arrival') throw new Error(node + ' does not enter Chapter 6 at ch6_arrival');
    const items = exitState.inventory.map((i) => story.items[i].name).join(', ');
    starts.push({ id: fid.replace('ch5-exit-', 'ch5-end-'), group: 'Chapter 5 ending -> Chapter 6 (Form 27B-6, arrival variant)', label: 'CH5 ENDING ' + big(node) + (approach ? ' (' + approach.toUpperCase() + ')' : ''),
      note: 'ch5_exit_route ' + exitState.flags.ch5_exit_route + (approach ? ', ch5_exit_approach ' + approach : '') + ' · press CONTINUE: the printer (06 AT YOUR SERVICE), then Chapter 6 opens with the ' + label + ' arrival paragraph · carries: ' + (items || 'nothing'),
      seed: f.cand.seed, node: 'chapter-05:' + node, save: save(exitState, f.cand.ch5entry) });
    // The same Chapter 5 path on the other seeds of its Chapter 4 pool: more Chapter 6 entries (other dice).
    for (const cand of pools[f.cand.exitId] || []) {
      let s;
      try { s = Rules.step(story, replay(cand.ch5entry, f.path), f.input).state; } catch (e) { continue; }
      if (s.node !== node || (approach && s.flags.ch5_exit_approach !== approach)) continue;
      pool.push({ seed: cand.seed, exit: fid, exitNode: node, entry: enter(s) });
    }
  }

  // 2. Search inside Chapter 6 ----------------------------------------------------------------------------------
  // Key: the node, the opener, the held items, the check outcomes, the once-cards spent here, and only the flags this
  // node reads (plus the flags a target's own condition reads). Every state is genuine; the path found is replayed with
  // the real rules. (The full state does not fit a breadth-first search: Chapter 6's hub sections multiply, docs/114.)
  const reads = {};
  const scan = (v, acc) => { if (Array.isArray(v)) return v.forEach((x) => scan(x, acc)); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { if ((k === 'flag' || k === 'notFlag') && typeof x === 'string') acc.add(x); else if (k === 'flagIs' && Array.isArray(x)) acc.add(x[0]); scan(x, acc); } };
  for (const id of Object.keys(N)) { reads[id] = new Set(); scan(N[id], reads[id]); }
  const artAt = (list) => list.forEach((st) => (st.at || []).forEach((a) => { const [c, n] = a.split(':'); if (c === CH) scan(st.if, reads[n]); }));
  Object.values(story.assets.sceneStates || {}).forEach(artAt);
  Object.values(story.assets.artStates || {}).forEach(artAt);
  const key6 = (s, keep) => JSON.stringify([s.node, s.returnTo, s.inventory.slice().sort(), [...reads[s.node]].concat(keep).sort().map((f) => [f, s.flags[f]]),
    Object.keys(s.checks).sort().map((k) => [k, s.checks[k].ok]), s.taken.filter((t) => t.at === CH + ':' + s.node).map((t) => t.c || t.item + ':' + t.verb).sort()]);
  function search(entry, hit, keep, limit) {
    const seen = new Set(), q = [{ s: Object.assign({}, entry, { transcript: [], presentFrom: 0 }), path: [] }];
    for (let qi = 0; qi < q.length && seen.size < (limit || 120000); qi++) {
      const { s, path } = q[qi]; q[qi] = null;
      if (s.chapter !== CH || N[s.node].end) continue;
      for (const inp of inputsOf(s)) {
        let t; try { t = Rules.step(story, s, inp).state; } catch (e) { continue; }
        if (hit(s, inp, t)) return { path, input: inp };
        t.transcript = []; t.presentFrom = 0;
        const k = key6(t, keep);
        if (!seen.has(k)) { seen.add(k); q.push({ s: t, path: path.concat([inp]) }); }
      }
    }
    return null;
  }
  // Fallback: seeded real playthroughs (choices from a fixed-seed generator; the dice are the playthrough's own).
  function wander(entry, hit, tries) {
    let r = 0x2545f491;
    const rand = (n) => { r = (Math.imul(r ^ (r >>> 13), 0x5bd1e995) + 0x27d4eb2d) >>> 0; return r % n; };
    for (let t = 0; t < (tries || 4000); t++) {
      let s = entry; const path = [];
      for (let i = 0; i < 300 && s.chapter === CH && !N[s.node].end; i++) {
        const ins = inputsOf(s);
        if (!ins.length) break;
        const inp = ins[rand(ins.length)];
        let u; try { u = Rules.step(story, s, inp).state; } catch (e) { break; }
        if (hit(s, inp, u)) return { path, input: inp };
        path.push(inp); s = u;
      }
    }
    return null;
  }

  // 3. Targets --------------------------------------------------------------------------------------------------
  // [id, group, label, hit(before, input, after), keep flags, note, mode] - mode 'decide': the input's outcome is a roll
  // (other seeds are tried for it); otherwise any input that arrives.
  const at = (node, cond) => (b, i, t) => t.chapter === CH && t.node === node && (!cond || Rules.holds(cond, t));
  const condFlags = (c) => { const a = new Set(); scan(c || {}, a); return [...a]; };
  const T = [];
  const firstFocus = {}, firstSpeaker = {};
  for (const [id, n] of Object.entries(N)) {
    if (n.mode === 'focus' && !firstFocus[n.focus]) firstFocus[n.focus] = id;
    if (n.mode === 'dialogue' && !firstSpeaker[n.speaker]) firstSpeaker[n.speaker] = id;
  }
  for (const [focus, id] of Object.entries(firstFocus)) T.push(['ch6-focus-' + focus.split('/').slice(1).join('-').replace(/_/g, '-'), 'Chapter 6 Focus A (real playthroughs)', 'CH6 FOCUS ' + big(focus.split('/').pop()), at(id), [], 'Focus A ' + focus + ' at ' + id, null, null, [id]]);
  for (const [sp, id] of Object.entries(firstSpeaker)) T.push(['ch6-speaker-' + sp.replace(/^ch6_/, '').replace(/_/g, '-'), 'Chapter 6 conversations (real playthroughs)', 'CH6 ' + (story.cast[sp] ? story.cast[sp].name : big(sp)), at(id), [], 'portrait and conversation background of ' + sp + ' at ' + id, null, null, [id]]);
  for (const [scene, list] of Object.entries(story.assets.sceneStates || {})) {
    if (!/^catering\//.test(scene)) continue;
    for (const st of list) T.push(['ch6-state-' + scene.split('/')[1].replace(/_/g, '-') + '-' + st.id.replace(/_/g, '-'), 'Chapter 6 scene states (real playthroughs)', 'CH6 STATE ' + big(scene.split('/')[1]) + ' ' + big(st.id),
      // On a narrative node, where the scene is on screen (a conversation or close-up covers it).
      (b, i, t) => t.chapter === CH && st.at.includes(CH + ':' + t.node) && N[t.node].mode === 'narrative' && (!st.if || Rules.holds(st.if, t)), condFlags(st.if), 'scene state ' + scene + '#' + st.id + (st.if ? ' (' + JSON.stringify(st.if) + ')' : ''), null, null, st.at.map((a) => a.split(':')[1]), st.if]);
  }
  // Each scene's own default frame, on a narrative node where no state replaces it. The entrance default never shows: its
  // three narrative nodes always show the extended tray (storyboard binding plan, CH6_STORYBOARD_INTEGRATION section 5).
  const sceneOfNode = (id) => N[id].scene || story.chapters[CH].scene;
  for (const scene of Object.keys(story.assets.scenes).filter((k) => /^catering\//.test(k))) {
    const always = ((story.assets.sceneStates || {})[scene] || []).filter((st) => !st.if).flatMap((st) => st.at.map((a) => a.split(':')[1]));
    const free = Object.keys(N).filter((id) => N[id].mode === 'narrative' && sceneOfNode(id) === scene && !always.includes(id));
    if (!free.length) continue;
    T.push(['ch6-scene-' + scene.split('/')[1].replace(/_/g, '-'), 'Chapter 6 scenes (real playthroughs)', 'CH6 SCENE ' + big(scene.split('/')[1]),
      (b, i, t) => t.chapter === CH && free.includes(t.node) && !Rules.view(story, t).sceneArt.replace, [], 'the ' + scene + ' default frame', null, null, free]);
  }
  for (const [sk, list] of Object.entries(story.assets.artStates || {})) {
    if (!/catering\//.test(sk)) continue;
    for (const st of list) T.push(['ch6-focus-state-' + st.id.replace(/_/g, '-'), 'Chapter 6 conditional Focus art (real playthroughs)', 'CH6 FOCUS STATE ' + big(st.id),
      (b, i, t) => t.chapter === CH && st.at.includes(CH + ':' + t.node) && (!st.if || Rules.holds(st.if, t)), condFlags(st.if), 'conditional Focus ' + st.ref + ' at ' + st.at.join(', ') + ' (' + JSON.stringify(st.if) + ')', null, null, st.at.map((a) => a.split(':')[1]), st.if]);
  }
  for (const [id, n] of Object.entries(N)) for (const verb of ['show', 'use']) for (const item of Object.keys(n[verb] || {})) {
    const e = n[verb][item];
    if (e.check || e.kind !== 'action' || e.say !== undefined) continue; // the silent gestures (owner ruling 2026-12-09)
    T.push(['ch6-' + verb + '-' + item.replace(/_/g, '-') + '-' + id.replace(/^ch6_/, '').replace(/_/g, '-'), 'Chapter 6 silent SHOW / USE (real playthroughs)', 'CH6 ' + verb.toUpperCase() + ' ' + big(item) + ' AT ' + big(id),
      (b, inp) => b.node === id && inp.item === item && inp.verb === verb, condFlags(e.if), 'stands on ' + id + ' holding ' + item + '; ' + verb.toUpperCase() + ' it from the inventory (no echo; ' + e.to + ' narrates it)', 'gesture']);
  }
  const deaths = Object.keys(N).filter((id) => N[id].end && N[id].choices.every((c) => c.restart) && /_fatal$/.test(id));
  for (const id of deaths) T.push(['ch6-fatal-' + id.replace(/^ch6_/, '').replace(/_fatal$/, '').replace(/_/g, '-'), 'Chapter 6 fatal endings (real playthroughs)', 'CH6 FATAL ' + big(id.replace(/^ch6_|_fatal$/g, '')), at(id), [], 'fatal ending ' + id, 'decide', id, [id]]);
  for (const id of Object.keys(N).filter((x) => /^ch6_exit_/.test(x) && N[x].end)) T.push(['ch6-exit-' + id.replace(/^ch6_exit_/, '').replace(/_/g, '-'), 'Chapter 6 surviving departures (real playthroughs)', 'CH6 DEPARTURE ' + big(id.replace(/^ch6_exit_/, '')), at(id), [], 'surviving departure ' + id + ' (BEGIN AGAIN: no Chapter 7)', null, null, [id]]);

  // Inventory continuity enhancement (docs/115): every pickup card, standing where it is offered (the reviewer takes it),
  // and the restored cabinet after the handle is kept (the empty-socket text).
  const INV_GROUP = 'Chapter 6 inventory enhancement (real playthroughs, docs/115)';
  const INV = { ch6_digestive_ball: 'ch6_educational_wooden_ball', ch6_food_emergency_dinner: 'ch6_concentrated_emergency_dinner', ch6_pressure_handle_keep: 'ch6_detachable_selector_handle', ch6_banquet_voucher: 'ch6_complimentary_dinner_voucher' };
  for (const [pick, item] of Object.entries(INV)) for (const from of Object.keys(N).filter((id) => N[id].choices.some((c) => c.to === pick))) {
    T.push(['ch6-inv-' + pick.replace(/^ch6_/, '').replace(/_/g, '-') + '-at-' + from.replace(/^ch6_/, '').replace(/_/g, '-'), INV_GROUP, 'CH6 TAKE ' + story.items[item].name + ' AT ' + big(from.replace(/^ch6_/, '')),
      (b, i, t) => b.node === from && t.chapter === CH && t.node === pick, [], 'stands on ' + from + ' with the pickup card open; it gives ' + item + ' once', null, null, [from]]);
  }
  T.push(['ch6-inv-cabinet-handle-kept', INV_GROUP, 'CH6 PRESSURE CABINET AFTER KEEPING THE HANDLE', (b, i, t) => t.chapter === CH && t.node === 'ch6_pressure_cabinet' && !!t.flags.ch6_selector_handle_taken,
    ['ch6_selector_handle_taken'], 'the restored cabinet with the handle in your pocket: the empty-socket text (the Focus art variant is requested, docs/115 section 5)', null, null, ['ch6_pressure_cabinet'], { flag: 'ch6_selector_handle_taken' }]);

  // Items a condition needs: when every place that sets one of its positive flags (a node's own effects, or a card / entry
  // / outcome's) is reachable only through a card or entry that needs item X (has X, or SHOW / USE of X), X is needed.
  const edges = [];
  for (const [id, n] of Object.entries(N)) {
    for (const c of n.choices) edges.push({ from: id, e: c, item: c.if && c.if.has });
    for (const v of ['show', 'use']) for (const [it, e] of Object.entries(n[v] || {})) edges.push({ from: id, e, item: it });
  }
  const outsOf = (e) => [e, e.pass, e.fail].filter(Boolean);
  function itemsFor(cond) {
    const pos = Object.entries(cond || {}).filter(([k]) => k === 'flag' || k === 'flagIs').map(([k, v]) => (k === 'flag' ? v : v[0]));
    const need = new Set();
    for (const f of pos) {
      const sets = (fx) => JSON.stringify(fx || {}).includes('"' + f + '"');
      const via = [];
      for (const ed of edges) for (const o of outsOf(ed.e)) {
        if (sets(ed.e.effects) || sets(o.effects)) via.push(ed.item || null);
        else if (o.to && N[o.to] && sets(N[o.to].effects)) via.push(ed.item || null);
      }
      if (via.length && via.every((x) => x && x === via[0])) need.add(via[0]);
    }
    return [...need];
  }
  const needs = (t) => { const m = /^ch6-(show|use)-(.+?)-/.exec(t[0]); return m ? [Object.keys(story.items).find((i) => t[0].indexOf('-' + i.replace(/_/g, '-') + '-') !== -1)] : []; };
  const byExit = {}; pool.forEach((p) => { (byExit[p.exit] = byExit[p.exit] || []).push(p); });
  const tried = {};
  // Chapter 5 playthroughs that end holding the items a target needs (searched from every Chapter 4 pool's first bases).
  // The Prologue property counter stores three of these; Chapter 5's property station returns them when the claim's hidden
  // roll (ch5_property_parcel) passes (ch5_station_intact). A real path to the redeem decision, then every seed of the pool
  // for a passing roll, then on to a surviving ending still holding the item.
  const STORED = ['desk_plant', 'red_stapler', 'rubber_band_ball', 'timing_clicker'];
  const atEnding = (s) => s.chapter === 'chapter-05' && story.chapters['chapter-05'].nodes[s.node].end && Rules.view(story, s).cards.some((c) => c.kind === 'continue');
  let redeemedCache = null;
  function redeemed(want) {
    if (!redeemedCache) redeemedCache = redeemedPool();
    return redeemedCache.filter((p) => want.every((i) => p.entry.inventory.includes(i)));
  }
  // Computed once: real playthroughs that redeem the claim (a passing roll), collect the returned items, and reach a
  // surviving ending still holding at least two of them.
  function redeemedPool() {
    const got = (u) => STORED.filter((i) => u.inventory.includes(i)).length >= 2;
    const out = [];
    for (const exitId of Object.keys(pools)) for (const base of pools[exitId].slice(0, 4)) {
      const r = searchIn('chapter-05', base.ch5entry, (s) => (Rules.view(story, s).cards.some((c) => c.id === 'redeem_claim') ? { choice: 'redeem_claim' } : null), 150000);
      if (!r) continue;
      for (const cand of pools[exitId]) {
        let s; try { s = Rules.step(story, replay(cand.ch5entry, r.path), r.hit).state; } catch (e) { continue; }
        if (s.node !== 'ch5_station_intact') continue; // the stored items are collected by a card here (searched on below)
        const on = searchIn('chapter-05', s, (t) => { for (const inp of inputsOf(t)) { let u; try { u = Rules.step(story, t, inp).state; } catch (e) { continue; } if (atEnding(u) && got(u)) return inp; } return null; }, 150000);
        if (!on) continue;
        let e; try { e = Rules.step(story, replay(s, on.path), on.hit).state; } catch (x) { continue; }
        if (!atEnding(e)) continue;
        out.push({ seed: cand.seed, exit: 'redeemed:' + e.node, exitNode: e.node, entry: enter(e) });
        if (out.length >= 6) break;
      }
      if (out.length) break;
    }
    process.stderr.write('  ch6 redeemed pool: ' + out.length + ' (' + (out[0] ? out[0].entry.inventory.filter((i) => STORED.includes(i)).join(',') : '-') + ')\n');
    return out;
  }
  function richEntries(want) {
    const k = want.join(',');
    if (tried[k]) return tried[k];
    if (want.some((i) => STORED.includes(i))) return (tried[k] = redeemed(want));
    // Items Chapter 5 never gives (earlier chapters' Acting Director badge, photo, ring, ...): no Chapter 5 search can help.
    if (!want.every((i) => CH5_ITEMS.includes(i))) return (tried[k] = []);
    const out = [];
    for (const exitId of Object.keys(pools)) for (const base of pools[exitId].slice(0, 4)) {
      const r = searchIn('chapter-05', base.ch5entry, (s) => {
        for (const inp of inputsOf(s)) { let t; try { t = Rules.step(story, s, inp).state; } catch (e) { continue; }
          if (t.chapter === 'chapter-05' && story.chapters['chapter-05'].nodes[t.node].end && Rules.view(story, t).cards.some((c) => c.kind === 'continue') && want.every((i) => t.inventory.includes(i))) return inp; }
        return null;
      }, 150000);
      if (!r) continue;
      for (const cand of pools[exitId]) {
        let s; try { s = Rules.step(story, replay(cand.ch5entry, r.path), r.hit).state; } catch (e) { continue; }
        if (!want.every((i) => s.inventory.includes(i)) || !story.chapters['chapter-05'].nodes[s.node].end) continue;
        out.push({ seed: cand.seed, exit: 'ch5:' + s.node, exitNode: s.node, entry: enter(s) });
      }
      if (out.length) break;
    }
    return (tried[k] = out);
  }
  // The rich pool: a real Chapter 5 playthrough from each Chapter 4 pool's bases that reaches a surviving ending holding all
  // five Chapter 5 items (cloth, teaspoon, boathook, cartridge, broken property bits), on every seed of its pool.
  // One per Chapter 5 item (they are not all held on any one route): built on first need, then reused.
  const CH5_ITEMS = ['ch5_foam_release_cartridge', 'park_boathook', 'park_maintenance_cloth', 'park_teaspoon', 'broken_property_bits'];
  const richOf = {};
  const richPool = (item) => richOf[item] || (richOf[item] = richEntries([item]).map((p) => Object.assign({}, p, { exit: 'rich-' + item + ':' + p.exit })));
  const rich = [];
  const KIT = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../story-import/ch06-arrival-profiles.json'), 'utf8')).kit;
  let profiles = null;
  const profilePool = () => profiles || (profiles = pool.filter((p, i, a) => a.findIndex((x) => x.exit === p.exit) === i || true).slice(0, 40).map((p) => {
    const e = JSON.parse(JSON.stringify(p.entry)); e.inventory = KIT.slice(); e.items = {};
    return Object.assign({}, p, { exit: 'profile:' + p.exit, profile: true, entry: e });
  }));
  const missing = [];
  for (const t of T) {
    const [id, group, label, hit, keep, note, mode, target, nodes, cond] = t;
    const want = [...new Set(needs(t).concat(itemsFor(cond)))].filter(Boolean);
    if (want.length && !/^ch6-(show|use)-/.test(id)) process.stderr.write('  ch6 ' + id + ' needs ' + want.join(',') + '\n');
    // The rich pool first (it holds every Chapter 5 item), then the plain arrivals, then (for an item no pool holds) a
    // Chapter 5 playthrough that ends holding it.
    let found = null;
    const tryGroups = (candidates) => {
    const groupsOf = {}; candidates.forEach((p) => { (groupsOf[p.exit] = groupsOf[p.exit] || []).push(p); });
    for (const list of Object.values(groupsOf)) for (const base of list.slice(0, 3)) {
      if (found) break;
      // For a death: the deciding input is found structurally (an input whose roll can lead there, or that leads there),
      // then each seed of the same path is tried for a fatal roll.
      // A roll on the way: an input whose check can lead to one of the target's nodes is a hit as well; each seed of the
      // same path is then tried for the roll that goes there (a death is decided the same way).
      const viaRoll = (b, inp) => {
        const n = N[b.node], e = inp.choice ? n.choices.find((c) => c.id === inp.choice) : n[inp.verb] && n[inp.verb][inp.item];
        if (!e || !nodes) return false;
        if (mode === 'decide' && e.to === target) return true;
        return !!e.check && [e.pass, e.fail].some((o) => o && nodes.includes(o.to));
      };
      const anyHit = (b, inp, t) => hit(b, inp, t) || viaRoll(b, inp);
      // Strategies in turn; each path found is tried on every seed of the group before the next strategy runs.
      const trySeeds = (r) => {
        if (!r) return false;
        for (const cand of list) {
          let s; try { s = replay(cand.entry, r.path); } catch (e) { continue; }
          let u; try { u = Rules.step(story, s, r.input).state; } catch (e) { continue; }
          if (hit(s, r.input, u)) { found = { cand, state: s, input: r.input }; return true; }
        }
        return false;
      };
      if (mode === 'decide') { trySeeds(search(base.entry, viaRoll, keep, 60000) || wander(base.entry, viaRoll, 300)); continue; }
      // The roll-aware search finds a superset of the plain one: if it finds nothing, the plain one cannot either.
      const rAny = search(base.entry, anyHit, keep, 60000);
      if (trySeeds(rAny)) continue;
      // Two stages for a state whose own condition is far from its nodes (e.g. the pudding saved, then the banquet): first
      // any state where the condition holds, then on from there to the target's nodes.
      if (cond) {
        const holdsHere = (b, i, u) => u.chapter === CH && Rules.holds(cond, u);
        // Stage 1 may need a roll (the pudding catch): an input whose check can lead to a node that sets one of the
        // condition's flags counts; every seed of the group is then tried for the roll, and stage 2 runs from that state.
        const wantSet = Object.entries(cond).filter(([k]) => k === 'flag' || k === 'flagIs').map(([k, v]) => (k === 'flag' ? v : v[0]));
        const setsWanted = (node) => node && N[node] && wantSet.some((f) => JSON.stringify(N[node].effects || {}).includes('"' + f + '"'));
        const rolls = (b, inp) => { const n = N[b.node], e = inp.choice ? n.choices.find((c) => c.id === inp.choice) : n[inp.verb] && n[inp.verb][inp.item];
          return !!e && !!e.check && [e.pass, e.fail].some((o) => o && (setsWanted(o.to) || wantSet.some((f) => JSON.stringify(o.effects || {}).includes('"' + f + '"')))); };
        const r1 = search(base.entry, (b, i, u) => holdsHere(b, i, u) || rolls(b, i), keep, 60000);
        if (r1) for (const cand of list) {
          let mid = null; try { mid = Rules.step(story, replay(cand.entry, r1.path), r1.input).state; } catch (e) { mid = null; }
          if (!mid || !Rules.holds(cond, mid)) continue;
          const r2 = search(mid, hit, keep, 60000);
          if (r2) { const s2 = replay(mid, r2.path), u2 = Rules.step(story, s2, r2.input).state; if (hit(s2, r2.input, u2)) { found = { cand, state: s2, input: r2.input }; break; } }
        }
        if (found) continue;
      }
      if (rAny && trySeeds(search(base.entry, hit, keep, 60000))) continue;
      trySeeds(wander(base.entry, hit, 200));
      if (found) break;
    }
    };
    // The plain arrivals; then a pool holding each needed item; then each Chapter 5 item's pool in turn; last, the walk's
    // full-kit arrival profile (owner ruling 2026-12-09, tools/story-import/ch06-arrival-profiles.json): a genuine Chapter 6
    // entry with the kit laid over it, for an item no review playthrough carries.
    tryGroups(pool.filter((p) => want.every((i) => p.entry.inventory.includes(i))));
    if (!found && want.length) tryGroups((CH5_ITEMS.includes(want[0]) ? richPool(want[0]) : richEntries(want)).filter((p) => want.every((i) => p.entry.inventory.includes(i))));
    for (const item of CH5_ITEMS) { if (found || want.length) break; tryGroups(richPool(item)); }
    if (!found) tryGroups(profilePool());
    if (!found) { missing.push(id); process.stderr.write('  ch6 MISSING ' + id + '\n'); continue; }
    if (found.cand.profile) process.stderr.write('  ch6 ' + id + ' from the full-kit arrival profile\n');
    process.stderr.write('  ch6 ' + id + ' <- ' + found.state.node + '\n');
    starts.push({ id, group: found.cand.profile ? 'Chapter 6 from the full-kit arrival profile (item no review playthrough carries)' : group, label, profile: found.cand.profile ? 'full-kit' : undefined, note: (found.cand.profile ? 'FULL-KIT ARRIVAL PROFILE (the walk\'s entry: a genuine Chapter 6 entry with the 16 earlier items laid over it) · ' : '') + 'stands on ' + found.state.node + '; ' + (found.input.choice || found.input.verb + ' ' + found.input.item).toUpperCase() + (mode === 'decide' ? ' is fatal on this playthrough' : ' leads to it') + ' (' + note + ') · via CH5 ' + big(found.cand.exitNode),
      next: found.input, seed: found.cand.seed, node: CH + ':' + found.state.node, save: save(found.state, found.cand.entry) });
  }
  // All four collectibles through each surviving departure (docs/115): one real playthrough per departure, chained
  // searches (each pickup in turn, then the departure) from a Chapter 6 entry; the start stands one input before it.
  const ORDERS = [['ch6_food_emergency_dinner', 'ch6_digestive_ball', 'ch6_pressure_handle_keep', 'ch6_banquet_voucher'],
    ['ch6_pressure_handle_keep', 'ch6_banquet_voucher', 'ch6_food_emergency_dinner', 'ch6_digestive_ball']];
  const ALL4 = Object.values(INV);
  for (const dep of Object.keys(N).filter((x) => /^ch6_exit_/.test(x) && N[x].end)) {
    let found = null;
    for (const cand of pool.slice(0, 12)) for (const order of ORDERS) {
      if (found) break;
      let s = cand.entry;
      for (const pick of order) {
        const r = s && search(s, (b, i, t) => t.chapter === CH && t.node === pick, [], 120000);
        s = r ? Rules.step(story, replay(s, r.path), r.input).state : null;
      }
      const r = s && search(s, (b, i, t) => t.chapter === CH && t.node === dep && ALL4.every((x) => t.inventory.includes(x)), [], 120000);
      if (r) found = { cand, state: replay(s, r.path), input: r.input };
    }
    if (!found) { missing.push('ch6-inv-all-four-' + dep); continue; }
    const after = Rules.step(story, found.state, found.input).state;
    if (after.node !== dep || !ALL4.every((x) => after.inventory.includes(x))) throw new Error('all-four start does not reach ' + dep + ' holding the four');
    starts.push({ id: 'ch6-inv-all-four-' + dep.replace(/^ch6_exit_/, '').replace(/_/g, '-'), group: INV_GROUP, label: 'CH6 ALL FOUR -> ' + big(dep.replace(/^ch6_exit_/, '')),
      note: 'holds all four Chapter 6 collectibles; stands on ' + found.state.node + '; ' + (found.input.choice || found.input.verb + ' ' + found.input.item).toUpperCase() + ' leaves by ' + dep + ' with them (docs/115) · via CH5 ' + big(found.cand.exitNode),
      next: found.input, seed: found.cand.seed, node: CH + ':' + found.state.node, save: save(found.state, found.cand.entry) });
    process.stderr.write('  ch6 all four -> ' + dep + ' <- ' + found.state.node + '\n');
  }
  if (missing.length) throw new Error('no review playthrough reaches Chapter 6 target(s): ' + missing.join(', '));
  return starts;
};
