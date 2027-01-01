#!/usr/bin/env node
// How the browser QA is split into parallel CI jobs (game issue #43, docs/105 section 6).
//
// One job used to run every browser suite in Chromium then Firefox, one after the other. Chapter 7 took it past
// any reasonable job limit: run 50868981877 was cut off at 105 minutes inside Chapter 4, with 12 suites never run.
// The suites are now split into shards. A shard runs some suites in ONE browser, on its own runner, at the same
// time as the others, so no job comes near its limit and adding a chapter adds a shard instead of time.
//
//   each       one job per selected browser (QA_BROWSERS=chromium, then QA_BROWSERS=firefox)
//   together   one job with every selected browser: the layout lab compares Chromium with Firefox in one process
//
// `minutes` is a planning estimate for one browser on GitHub's runner, from the step times of runs 47607602939
// and 50868981877 (both browsers) halved, and the local Chapter 6 and 7 runs of docs/116; asset_recovery,
// accessibility, loading_layout and editorial_revision from their local case times (docs/133, docs/134). A shard should stay well
// under TIMEOUT; tools/ci/check-qa-artifacts.js fails if a shard's estimate goes over SHARD_BUDGET, or if a browser
// suite is in no shard, or in two.
//
//   node tools/ci/browser-shards.js [chromium|chromium,firefox]
// prints the job matrix ({ include: [...] }) for the given selection (default: QA_BROWSERS, else both) and
// appends `shards=<json>` to $GITHUB_OUTPUT when set.
'use strict';
const fs = require('fs');
const qaBrowsers = require('../../game/qa/qa-browsers.js');

const TIMEOUT = 90;        // timeout-minutes of each browser job in qa.yml
const SHARD_BUDGET = 60;   // largest estimate a shard may carry: half again of headroom for a slow runner

const SHARDS = [
  { name: 'ch00-ch03', mode: 'each', suites: [
    ['assets_browser', 0.1], ['story', 6.5], ['ch01_routes', 2], ['ch01_art', 2.3], ['end_presentation', 0.7],
    ['death_controls', 0.9], ['save_integrity', 5], ['ch02_art', 5.7], ['ch02_routes', 8.5], ['ch03', 5.2]] },
  { name: 'ch04-ch05', mode: 'each', suites: [
    ['ch04', 13], ['printer_preload', 3.3], ['locked_cards', 0.6], ['main_menu', 1.7], ['ch05', 8.5],
    ['presentation', 0.3], ['m2_reception', 1.2], ['polish_lab', 0.9]] },
  { name: 'ch06', mode: 'each', suites: [['ch06', 28], ['ch06_inventory', 5]] },
  { name: 'ch07', mode: 'each', suites: [['ch07', 48]] },
  { name: 'ch08', mode: 'each', suites: [['ch08', 20], ['asset_recovery', 6]] },
  { name: 'ch09', mode: 'each', suites: [['ch09', 20], ['accessibility', 3], ['loading_layout', 1.5], ['editorial_revision', 12]] },
  { name: 'labs', mode: 'together', suites: [['layout_lab', 6.4]] }
];

const minutes = (shard) => shard.suites.reduce((s, [, m]) => s + m, 0);

// The job matrix for a browser selection. `suites` is space-padded so a step can test ` <id> ` exactly.
function matrix(selection) {
  const browsers = qaBrowsers({ QA_BROWSERS: selection });
  const include = [];
  for (const sh of SHARDS) {
    const groups = sh.mode === 'each' ? browsers.map((b) => [b]) : [browsers];
    for (const g of groups) {
      include.push({
        name: sh.name + ' ' + g.join('+'),
        artifact: sh.name + '-' + g.join('-'),
        browsers: g.join(','),
        suites: ' ' + sh.suites.map(([id]) => id).join(' ') + ' '
      });
    }
  }
  return { include };
}

if (require.main === module) {
  const sel = process.argv[2] || process.env.QA_BROWSERS || qaBrowsers.DEFAULT;
  const m = JSON.stringify(matrix(sel));
  for (const sh of SHARDS) console.log(sh.name.padEnd(10) + ' ' + sh.mode.padEnd(8) + ' ~' + String(Math.round(minutes(sh))).padStart(2) + ' min  ' + sh.suites.map(([id]) => id).join(' '));
  console.log(m);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'shards=' + m + '\n');
}
module.exports = { SHARDS, matrix, minutes, TIMEOUT, SHARD_BUDGET };
