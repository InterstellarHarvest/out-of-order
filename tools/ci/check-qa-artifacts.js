#!/usr/bin/env node
// CI artifact policy check (docs/100). Run by the content job; Node only, no dependencies.
//
// Fails when .github/workflows/qa.yml, the browser suites and tools/ci/qa-artifact-index.js drift apart,
// or when an artifact change could hide a test failure:
//   - the job result comes only from QA steps: continue-on-error appears only on the upload steps and
//     on the informational storyboard drift report; no QA step has it; every browser QA step keeps its
//     id, script and run condition;
//   - every upload sets retention-days: 7 for JSON results, 1 for screenshots;
//   - qa-browsers-summary uploads the index plus every JSON results file a browser suite writes, on every run;
//   - qa-browsers-failure-screenshots uploads only the staged PNGs of the failed suites, only on a
//     failed run (never on cancel); qa-browsers-screenshots uploads every PNG, only on a manual
//     visual-review run (boolean input, default false);
//   - no artifact uploads a whole folder (only named files or *.png globs);
//   - each suite's screenshot folders and results files equal what its own source writes, so a new
//     suite or folder that is not uploaded and indexed fails here;
//   - browser shards (game issue #43): every browser suite is in exactly one shard of tools/ci/browser-shards.js and
//     its step runs only in that shard; manual chromium runs only Chromium; every suite takes its browsers from
//     game/qa/qa-browsers.js, which refuses unknown or empty names.
'use strict';
const fs = require('fs');
const path = require('path');
const IDX = require('./qa-artifact-index.js');
const SH = require('./browser-shards.js');
const qaBrowsers = require('../../game/qa/qa-browsers.js');

const ROOT = path.resolve(__dirname, '..', '..');
const WF = '.github/workflows/qa.yml';
const text = fs.readFileSync(path.join(ROOT, WF), 'utf8');
const lines = text.split('\n');
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: ok ? undefined : detail }); }
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// --- Split the workflow into jobs and steps (indentation-based; qa.yml uses 2-space YAML). -------
function jobs() {
  const out = {}; let inJobs = false, cur = null;
  for (const l of lines) {
    if (/^jobs:\s*$/.test(l)) { inJobs = true; continue; }
    if (!inJobs) continue;
    const m = /^  ([A-Za-z0-9_-]+):\s*$/.exec(l);
    if (m) { cur = out[m[1]] = []; continue; }
    if (cur) cur.push(l);
  }
  return out;
}
function steps(jobLines) {
  const out = []; let cur = null;
  for (const l of jobLines) {
    if (/^      - /.test(l)) { cur = []; out.push(cur); }
    if (cur && (/^      /.test(l) || l.trim() === '')) cur.push(l);
  }
  return out.map(block => {
    const body = block.join('\n');
    const get = key => { const m = new RegExp('^\\s{6,8}(?:- )?' + key + ':\\s*(.*)$', 'm').exec(body); return m ? m[1].trim() : null; };
    const pathBlock = /^\s+path: \|\n((?:\s{12}\S.*\n?)+)/m.exec(body);
    return {
      name: get('name'), id: get('id'), if: get('if'), uses: get('uses'), run: get('run'),
      runBlock: (/^\s+run: \|\n((?:\s{10}.*\n?)+)/m.exec(body) || [])[1] || '',
      artifact: (/^\s+name: (.+?)\s*$/m.exec(body.split('\n').filter(x => /^\s{10}name:/.test(x)).join('\n')) || [])[1] || null,
      retention: (/^\s+retention-days: (\d+)/m.exec(body) || [])[1] || null,
      paths: pathBlock ? pathBlock[1].split('\n').map(s => s.trim()).filter(Boolean) : null,
      body
    };
  });
}
const J = jobs();
check('workflow has the scope, content and browsers jobs', J.scope && J.content && J.browsers, Object.keys(J));
const scopeJob = steps(J.scope || []), content = steps(J.content || []), browsers = steps(J.browsers || []);
const uploads = [...content, ...browsers].filter(s => s.uses && s.uses.startsWith('actions/upload-artifact@'));
const checkouts = [scopeJob, content, browsers].map(group => group.find(s => s.uses === 'actions/checkout@v4'));
check('every job uses a full-history partial clone (historical art source byte checks, changed-scope diffs)',
  checkouts.every(s => s && /fetch-depth: 0/.test(s.body) && /filter: blob:none/.test(s.body)));

// --- Retention and folder uploads on every artifact. ----------------------------------------------
for (const u of uploads) {
  check(`${u.artifact}: retention-days is set`, u.retention != null, u.name);
  check(`${u.artifact}: continue-on-error (a refused upload never changes the job result)`, /^\s+continue-on-error: true\s*$/m.test(u.body), u.name);
  for (const p of u.paths || []) {
    const abs = path.join(ROOT, p);
    check(`${u.artifact}: uploads files, not a whole folder (${p})`, !p.endsWith('/') && !(fs.existsSync(abs) && fs.statSync(abs).isDirectory()), p);
  }
}
const byName = Object.fromEntries(uploads.map(u => [u.artifact, u]));
// One set of browser artifacts per shard: names must be unique within a run, so each carries the shard (game issue #43).
const PER_SHARD = '-${{ matrix.artifact }}';
check('artifacts are exactly qa-content and, per browser shard, qa-browsers-summary, qa-browsers-failure-screenshots, qa-browsers-screenshots',
  same(Object.keys(byName), ['qa-content', 'qa-browsers-summary' + PER_SHARD, 'qa-browsers-failure-screenshots' + PER_SHARD, 'qa-browsers-screenshots' + PER_SHARD]), Object.keys(byName));
const qc = byName['qa-content'], qs = byName['qa-browsers-summary' + PER_SHARD], qf = byName['qa-browsers-failure-screenshots' + PER_SHARD], qp = byName['qa-browsers-screenshots' + PER_SHARD];
check('qa-content: every run, 7 days', qc && qc.if === 'always()' && qc.retention === '7', qc && [qc.if, qc.retention]);
check('qa-browsers-summary: every run, 7 days', qs && qs.if === 'always()' && qs.retention === '7', qs && [qs.if, qs.retention]);
const VISUAL = "github.event_name == 'workflow_dispatch' && inputs.visual_review";
check('qa-browsers-failure-screenshots: failed run only (not cancel, not visual review), 1 day',
  qf && qf.if === '${{ !cancelled() && failure() && !(' + VISUAL + ') }}' && qf.retention === '1', qf && [qf.if, qf.retention]);
check('qa-browsers-screenshots: manual visual-review run only (not cancel), 1 day',
  qp && qp.if === '${{ !cancelled() && ' + VISUAL + ' }}' && qp.retention === '1', qp && [qp.if, qp.retention]);
check('the three browser uploads are the last steps of the browsers job (they see every suite\'s outcome)',
  browsers.length >= 3 && same(browsers.slice(-3), [qs, qf, qp]));

// --- Nothing can hide a test failure. -------------------------------------------------------------
const coe = [...scopeJob, ...content, ...browsers].filter(s => /^\s+continue-on-error:/m.test(s.body));
const coeAllowed = s => uploads.includes(s) || s.run === 'node tools/story-sync/sync.js status';
check('continue-on-error only on uploads and the informational drift report', coe.every(coeAllowed), coe.filter(s => !coeAllowed(s)).map(s => s.name));
const PW_IF = "(success() || failure()) && steps.pw.outcome == 'success'";
for (const suite of IDX.SUITES) {
  const st = browsers.find(s => s.id === suite.id);
  const cmd = st ? (st.run !== '|' ? st.run : st.runBlock) : '';
  check(`QA step ${suite.id}: present, runs ${suite.script}`, st && cmd.includes('node ' + suite.script), st && cmd);
  // Runs after any earlier suite's failure, once Playwright installed, and only in the shard that owns it (game issue #43).
  check(`QA step ${suite.id}: run condition unchanged, gated to its shard`, st && st.if === PW_IF + " && contains(matrix.suites, ' " + suite.id + " ')", st && st.if);
  // The exit code of the suite is the step's result: no "|| true", "; exit 0" or similar, except the
  // layout lab, whose 8 known failures are then gated by exact name in the same step.
  const lines = cmd.split('\n').map(l => l.trim()).filter(Boolean);
  const plain = new RegExp('^node ' + suite.script.replace(/[.]/g, '\\.') + '( --[\\w-]+)*$');
  const ok = suite.id === 'layout_lab'
    ? lines.length === 3 && lines[1] === 'node ' + suite.script + ' || true' &&
      lines[2] === 'node game/qa/check_known_failures.js tools/layout-lab/qa/qa_results.json game/qa/known_failures/layout-lab.json'
    : lines.length === 1 && plain.test(lines[0]);
  check(`QA step ${suite.id}: its exit code is the step result (nothing swallows a failure)`, st && ok, lines);
}
const qaSteps = browsers.filter(s => /node (?!tools\/ci\/)[\w./-]+\.js/.test((s.run || '') + s.runBlock) && !uploads.includes(s));
check('every browser QA step is a known suite with an id', qaSteps.every(s => IDX.SUITES.some(x => x.id === s.id)), qaSteps.filter(s => !IDX.SUITES.some(x => x.id === s.id)).map(s => s.name));

// --- The manual visual-review input and the index step. -------------------------------------------
check('workflow_dispatch has a boolean visual_review input, default false',
  /workflow_dispatch:\n    inputs:\n      visual_review:\n(?:        .*\n)*?        type: boolean\n        default: false\n/.test(text));
// --- Triggers (docs/100 section 9): drafts skip QA; manual, ready-for-review, non-draft PRs and main run it.
check('pull_request runs on opened/synchronize/reopened/ready and label changes',
  /\n  pull_request:\n    types: \[opened, synchronize, reopened, ready_for_review, labeled, unlabeled\]\n/.test(text));
// --- Minutes policy (docs/105): documentation-only changes run nothing; routine PRs and main pushes
// run quick content checks; gameplay-sensitive PRs and release tags run the full browser job.
// A full-browser-qa label can escalate an otherwise routine PR. Manual chromium/full stays available.
const IGNORE = "    paths-ignore: ['docs/**', '**/*.md', '**/*.tsv']\n";
check('pull_request and push to main ignore documentation-only changes (docs/105)',
  text.includes("\n  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, labeled, unlabeled]\n    # Documentation-only changes run nothing (docs/105).\n" + IGNORE)
  && text.includes("\n  push:\n    branches: [main]\n    tags: ['v*']\n" + IGNORE + '  workflow_dispatch:\n'));
check('workflow_dispatch has a scope input: quick | chromium | full, default quick',
  /\n      scope:\n        description: .*\n        type: choice\n        options: \[quick, chromium, full\]\n        default: quick\n/.test(text));
const SKIP_IF = "    if: github.event_name != 'pull_request' || !github.event.pull_request.draft";
for (const job of ['scope', 'content']) {
  check(`${job} job skips only draft PRs (exact condition)`,
    (J[job] || []).filter(l => /^    if:/.test(l)).length === 1 && (J[job] || []).includes(SKIP_IF), (J[job] || []).filter(l => /^    if:/.test(l)));
}
check('content waits only for the scope job (it runs beside the browser shards; game issue #43)', (J.content || []).includes('    needs: scope'));
check('scope exposes story_import, browser_full and the browser shards',
  (J.scope || []).includes('    outputs:') && ['story_import: ${{ steps.scope.outputs.story_import }}', 'browser_full: ${{ steps.scope.outputs.browser_full }}', 'shards: ${{ steps.shards.outputs.shards }}']
    .every(o => (J.scope || []).includes('      ' + o)));
const BROWSER_IF = `    if: >-
      (github.event_name == 'pull_request' && !github.event.pull_request.draft &&
       (needs.scope.outputs.browser_full == 'true' || contains(github.event.pull_request.labels.*.name, 'full-browser-qa')))
      || (github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v'))
      || (github.event_name == 'workflow_dispatch' && inputs.scope != 'quick')`;
check('browsers run only for sensitive PRs, full-browser-qa label, version tags or manual chromium/full',
  (J.browsers || []).includes('    needs: scope') && (J.browsers || []).join('\n').includes(BROWSER_IF) &&
  (J.browsers || []).filter(l => /^    if:/.test(l)).length === 1);
// Browser shards (game issue #43, docs/105 section 6). The one job that ran every suite in both browsers grew past its
// 105-minute limit with Chapter 7 (run 50868981877 lost 12 suites). Each shard is a job of its own with the same limit,
// sized by tools/ci/browser-shards.js so a timeout can never silently drop suites again.
const BJ = (J.browsers || []).join('\n');
check('browser jobs are the shard matrix from the scope job, and one failing shard does not cancel the others',
  BJ.includes('    strategy:\n      fail-fast: false\n      matrix: ${{ fromJSON(needs.scope.outputs.shards) }}\n') && BJ.includes('    name: browsers ${{ matrix.name }}\n'));
check(`each browser job allows ${SH.TIMEOUT} minutes (tools/ci/browser-shards.js TIMEOUT)`,
  (J.browsers || []).filter(l => /^    timeout-minutes:/.test(l)).join() === '    timeout-minutes: ' + SH.TIMEOUT, (J.browsers || []).filter(l => /timeout-minutes/.test(l)));
for (const sh of SH.SHARDS) check(`shard ${sh.name}: estimate ${SH.minutes(sh).toFixed(1)} min within the ${SH.SHARD_BUDGET}-minute budget (limit ${SH.TIMEOUT})`, SH.minutes(sh) <= SH.SHARD_BUDGET && SH.SHARD_BUDGET < SH.TIMEOUT);
const owner = {};
for (const sh of SH.SHARDS) for (const [id] of sh.suites) (owner[id] = owner[id] || []).push(sh.name);
check('every browser suite is in exactly one shard, and every shard suite is a browser suite',
  IDX.SUITES.every(x => (owner[x.id] || []).length === 1) && Object.keys(owner).every(id => IDX.SUITES.some(x => x.id === id)),
  { unassigned: IDX.SUITES.filter(x => !owner[x.id]).map(x => x.id), twice: Object.keys(owner).filter(id => owner[id].length > 1), unknown: Object.keys(owner).filter(id => !IDX.SUITES.some(x => x.id === id)) });
check('each browser job runs only its shard\'s browsers (QA_BROWSERS = matrix.browsers) and installs only those',
  (J.browsers || []).includes('      QA_BROWSERS: ${{ matrix.browsers }}') && /playwright" install --with-deps \$\{QA_BROWSERS\/\/,\/ \}/.test(BJ));
const shardsStep = scopeJob.find(s => s.id === 'shards');
check('the shard matrix is Chromium only for manual chromium; automated and full runs use both browsers',
  shardsStep && shardsStep.run === `node tools/ci/browser-shards.js "\${{ github.event_name == 'workflow_dispatch' && inputs.scope == 'chromium' && 'chromium' || 'chromium,firefox' }}"`, shardsStep && shardsStep.run);
{
  const chromium = SH.matrix('chromium').include, full = SH.matrix('chromium,firefox').include;
  const suitesIn = (m, b) => m.filter(e => e.browsers.split(',').includes(b)).flatMap(e => e.suites.trim().split(' '));
  check('scope=chromium: no job selects Firefox, and every suite runs in Chromium', chromium.every(e => e.browsers === 'chromium') && same(suitesIn(chromium, 'chromium'), IDX.SUITES.map(x => x.id)), chromium.map(e => e.name));
  check('scope=full: every suite runs in Chromium and in Firefox, once each', same(suitesIn(full, 'chromium'), IDX.SUITES.map(x => x.id)) && same(suitesIn(full, 'firefox'), IDX.SUITES.map(x => x.id)), full.map(e => e.name));
  check('scope=full: one browser per job, except the layout lab\'s cross-browser shard', full.every(e => e.browsers.split(',').length === 1 || e.suites === ' layout_lab '), full.map(e => e.name + ':' + e.browsers));
  check('shard matrix names and artifact suffixes are unique', new Set(full.map(e => e.name)).size === full.length && new Set(full.map(e => e.artifact)).size === full.length && full.every(e => /^[\w-]+$/.test(e.artifact)));
}
// The browser selector (game/qa/qa-browsers.js): one contract for every suite (game issue #43).
{
  const sel = (v) => { try { return qaBrowsers(v); } catch (e) { return 'throws'; } };
  check('QA_BROWSERS=chromium selects Chromium only', JSON.stringify(sel({ QA_BROWSERS: 'chromium' })) === '["chromium"]');
  check('QA_BROWSERS=firefox selects Firefox only', JSON.stringify(sel({ QA_BROWSERS: 'firefox' })) === '["firefox"]');
  check('QA_BROWSERS=chromium,firefox selects both', JSON.stringify(sel({ QA_BROWSERS: 'chromium,firefox' })) === '["chromium","firefox"]');
  check('QA_BROWSERS unset or empty: the documented default, both browsers', JSON.stringify(sel({})) === '["chromium","firefox"]' && JSON.stringify(sel({ QA_BROWSERS: '' })) === '["chromium","firefox"]');
  check('legacy BROWSERS is read when QA_BROWSERS is unset', JSON.stringify(sel({ BROWSERS: 'firefox' })) === '["firefox"]');
  for (const bad of ['webkit', 'chromium,', 'Chromium', 'chromium firefox', 'chromium,chromium', ','])
    check(`QA_BROWSERS="${bad}" fails explicitly`, sel({ QA_BROWSERS: bad }) === 'throws');
  for (const suite of IDX.SUITES) {
    const src = fs.readFileSync(path.join(ROOT, suite.script), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
    check(`${suite.id}: browsers come from game/qa/qa-browsers.js, never hard-coded or read from the environment directly`,
      /require\('[./]*(?:game\/qa\/)?qa-browsers\.js'\)\(\)/.test(src) && !/process\.env\.(?:QA_)?BROWSERS/.test(src) && !/\[\s*'chromium'\s*,\s*'firefox'\s*\]/.test(src));
  }
}
const scopeRules = require('./changed-scope.js');
const scopeCases = [
  { files: ['docs/105_CI_MINUTES_POLICY.md'], import: false, browser: false },
  { files: ['tools/ci/run-local-qa.js'], import: true, browser: true },
  { files: ['.github/workflows/qa.yml'], import: true, browser: true },
  { files: ['game/js/stage.js'], import: false, browser: true },
  { files: ['story/chapters/chapter-03.reboot-candidate.json'], import: true, browser: true },
  { files: ['art/scenes/Ch3_the_peoples_pavilion/arrival/arrival.png'], import: false, browser: true },
  { files: ['tools/layout-lab/js/stage.js'], import: false, browser: true },
  { files: ['tools/story-import/import.js'], import: true, browser: true },
  { files: ['game/qa/qa-browsers.js'], import: false, browser: true },
  { files: ['.github/workflows/other.yml'], import: false, browser: false }
];
for (const c of scopeCases) {
  const actual = scopeRules.scope(c.files);
  check(`changed-scope ${c.files[0]} (import=${c.import}, browser=${c.browser})`,
    actual.story_import === c.import && actual.browser_full === c.browser, actual);
}
const scopeStep = scopeJob.find(s => s.id === 'scope'), siStep = content.find(s => s.run === 'node game/qa/validate_story_import.js');
check('the story-import acceptance suite runs exactly when changed-scope (scope job) says so, or on a manual chromium/full run',
  scopeStep && /^node tools\/ci\/changed-scope\.js /.test(scopeStep.run) && siStep
  && siStep.if === "(github.event_name != 'workflow_dispatch' && needs.scope.outputs.story_import == 'true') || (github.event_name == 'workflow_dispatch' && inputs.scope != 'quick')",
  siStep && siStep.if);

const idxStep = browsers.find(s => s.run === 'node tools/ci/qa-artifact-index.js');
check('artifact index runs on every run before the uploads, with job status, visual_review and step outcomes',
  idxStep && idxStep.if === 'always()' && browsers.indexOf(idxStep) < browsers.indexOf(qs) &&
  !/continue-on-error/.test(idxStep.body) &&
  /JOB_STATUS: \$\{\{ job\.status \}\}/.test(idxStep.body) &&
  /VISUAL_REVIEW: \$\{\{ github\.event_name == 'workflow_dispatch' && inputs\.visual_review \}\}/.test(idxStep.body) &&
  /STEP_OUTCOMES: \$\{\{ toJSON\(steps\) \}\}/.test(idxStep.body) &&
  /SHARD: \$\{\{ matrix\.name \}\}/.test(idxStep.body) && /SHARD_SUITES: \$\{\{ matrix\.suites \}\}/.test(idxStep.body));
const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
check('.gitignore covers the index and the staging folder', /^game\/qa\/ci_artifact_index_\*\.json$/m.test(ignore) && new RegExp('^' + IDX.STAGE + '/$', 'm').test(ignore));

// --- What each browser suite actually writes (read from its own source). -------------------------
for (const suite of IDX.SUITES) {
  const src = fs.readFileSync(path.join(ROOT, suite.script), 'utf8'), dir = path.dirname(suite.script);
  const shots = [...src.matchAll(/path\.join\(__dirname,\s*'([\w-]*screenshots)'\)/g)].map(m => dir + '/' + m[1]);
  const res = [...src.matchAll(/'([\w-]*results[\w-]*\.json)'/g)].map(m => dir + '/' + m[1]);
  check(`${suite.id}: screenshot folders = what ${suite.script} writes`, same(new Set(shots), suite.screenshots), { source: [...new Set(shots)], index: suite.screenshots });
  check(`${suite.id}: results files = what ${suite.script} writes`, same(new Set(res), suite.results), { source: [...new Set(res)], index: suite.results });
}
check('qa-browsers-summary uploads the index plus exactly the suites\' results', qs && same(qs.paths, [IDX.OUT, ...IDX.RESULTS]), qs && qs.paths);
check('qa-browsers-failure-screenshots uploads only the staged PNGs', qf && same(qf.paths, [IDX.STAGE + '/**/*.png']), qf && qf.paths);
check('qa-browsers-screenshots uploads exactly the PNGs of every suite folder', qp && same(qp.paths, IDX.SCREENSHOTS.map(d => d + '/*.png')), qp && qp.paths);

const failed = results.filter(r => !r.ok);
for (const r of results) console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.ok ? '' : '  ' + JSON.stringify(r.detail)));
console.log(`CI artifact policy ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
