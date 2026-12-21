// The browsers a browser QA suite runs in (game issue #43). Every browser suite takes its list from here, so
// one selector governs them all and a CI shard that installed only one browser never launches the other.
//
//   QA_BROWSERS=chromium            Chromium only (manual scope=chromium runs, single-browser CI shards)
//   QA_BROWSERS=firefox             Firefox only (single-browser CI shards)
//   QA_BROWSERS=chromium,firefox    both, in this order
//   unset or empty                  both: the documented default (docs/105)
// BROWSERS is the older name and is still read when QA_BROWSERS is unset.
// Anything else (an unknown name, an empty item such as "chromium,", a repeat) throws: a mistyped
// selector must fail the suite, never quietly drop or add a browser.
'use strict';
const KNOWN = ['chromium', 'firefox'];
const DEFAULT = 'chromium,firefox';

function qaBrowsers(env) {
  const e = env || process.env;
  const raw = e.QA_BROWSERS || e.BROWSERS || DEFAULT;
  const list = String(raw).split(',').map((s) => s.trim());
  const bad = list.filter((b) => !KNOWN.includes(b));
  if (bad.length) throw new Error('QA_BROWSERS="' + raw + '": unknown or empty browser ' + JSON.stringify(bad) + ' (use chromium, firefox or chromium,firefox)');
  if (new Set(list).size !== list.length) throw new Error('QA_BROWSERS="' + raw + '": a browser is named twice');
  return list;
}

module.exports = qaBrowsers;
module.exports.KNOWN = KNOWN;
module.exports.DEFAULT = DEFAULT;
