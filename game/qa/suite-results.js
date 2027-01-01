// The results file of a browser suite (docs/133), for the CI artifact index (tools/ci/qa-artifact-index.js).
//   const R = require('./suite-results.js')('x_qa_results.json', { runs, browsers, partial });
//   R.add(browser, case, check, ok, detail)   one assertion      R.note(browser, case, text)
//   R.ran(browser, case, seconds)             a case is over     R.finish()   true: everything ran, nothing failed
// `runs`: how many cases there are, or a function asked at the end. R.finish(extra): more fields for the file.
// `chosen`: a run of chosen cases that still writes, into a folder of its own (`dir`); its file never says `complete`.
// Only a whole run of this checkout writes the file. A partial one (`partial`: chosen cases, or another copy of the game)
// writes nothing and leaves the file of the last whole run alone. A whole run takes the old file away first and writes the
// new one at the very end, so a run that is cut off leaves none; `complete` says that all `runs` cases ran.
'use strict';
const fs = require('fs'), path = require('path');
const text = (d) => { let t; try { t = JSON.stringify(d); } catch (e) { t = String(d); } return String(t).slice(0, 900); };

module.exports = function (file, { runs, browsers, partial, chosen, dir }) {
  const out = path.join(dir || __dirname, file), results = [], notes = [], cases = [];
  if (!partial) fs.rmSync(out, { force: true });
  return {
    add: (browser, c, name, ok, detail) => { results.push(Object.assign({ browser, case: c, name, ok: !!ok }, ok || detail === undefined ? {} : { detail: text(detail) })); },
    note: (browser, c, t) => { notes.push({ browser, case: c, note: String(t).slice(0, 900) }); },
    ran: (browser, c, seconds, checks) => { const own = results.filter((r) => r.browser === browser && r.case === c); cases.push(Object.assign({ browser, case: c }, checks === null ? {} : { checks: own.length, failed: own.filter((r) => !r.ok).length }, { seconds: Math.round(seconds * 10) / 10 })); }, // checks null: cases run side by side, not counted one by one
    // A picture of the page a case failed on. Best effort: the failure is recorded either way.
    picture: async (ctx, folder, name) => { const page = ctx.pages().pop(); if (page) try { fs.mkdirSync(folder, { recursive: true }); await page.screenshot({ path: path.join(folder, 'failed-' + name.replace(/[^\w.-]+/g, '-') + '.png'), timeout: 5000 }); } catch (e) { console.log('  no picture of the failure: ' + String(e.message).split('\n')[0]); } },
    finish: (extra) => {
      if (typeof runs === 'function') runs = runs();
      const failed = results.filter((r) => !r.ok).length, complete = cases.length === runs && cases.every((c) => c.checks !== 0);
      if (!complete) console.log('INCOMPLETE: ' + cases.filter((c) => c.checks !== 0).length + ' of ' + runs + ' cases ran');
      if (!partial) fs.writeFileSync(out, JSON.stringify({ total: results.length, passed: results.length - failed, failed, complete: complete && !chosen, browsers, ...extra, cases, notes, results }, null, 2) + '\n');
      return complete && !failed;
    }
  };
};
