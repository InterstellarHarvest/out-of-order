# 105 — CI minutes policy: local-first QA, a small automatic CI

**Date:** 2026-11-22; amended 2026-11-23 following Chapter 3 integration.
**Owner direction (Nate):** "we still want anything like what cost minutes to be way reduced, it was a ridiculous cost for what we were doing before". This applies even now the repository is public and its Actions minutes are free.
**Supersedes:** docs/100 section 9 (draft PRs skip QA), which is kept and extended here.

## 1. What it cost

From 1–22 November 2026 this repository used about **1,983 billable minutes**, which exhausted the account's included 2,000.

**By job:**
- QA browser job: 1,353 minutes.
- QA content job: 547 minutes.
- Everything else: under 100 minutes.

The peak was the PR #2–#18 stack: 404, 607, 457 and 263 minutes on 15–18 November.

**One full QA run cost about 70 minutes:**
- **Content job, about 27 minutes.** About 19 of those were the story-import acceptance suite: every case re-walks every reachable state, about 262k with Chapter 3.
- **Browser job, about 45 minutes.** Twelve suites, each in Chromium and Firefox.

The full run happened on every push to a non-draft PR and on every push to `main`.

## 2. The policy (`.github/workflows/qa.yml`, enforced by `tools/ci/check-qa-artifacts.js`)

| What happens | What runs | Expected CI minutes |
|---|---|---|
| Documentation-only change (`docs/**`, `*.md`, `*.tsv`) | nothing (`paths-ignore`) | **0** |
| Push to a draft PR | nothing (unchanged since docs/100) | **0** |
| Non-draft routine PR push, or push to `main`, not touching the importer | content job, quick | **~5** |
| ... touching the importer or what it imports | quick + the story-import acceptance suite | **~17–25** |
| Non-draft gameplay/story/art/QA PR | content + full Chromium and Firefox browser suites | **~90**, only on the reviewed PR |
| Non-draft PR with `full-browser-qa` label | content + full Chromium and Firefox browser suites | **~90** |
| Version-tag push (`v*`) | content + full Chromium and Firefox browser suites | **~90**, release verification |
| Actions → QA → Run workflow, scope `quick` | content job, quick | **~5** |
| ... scope `chromium` | everything, browser suites in Chromium only | **~40** |
| ... scope `full` (the old run) | everything, Chromium and Firefox | **~90** |

The old policy charged about 70 minutes for every row except the first two. The amended policy
keeps the substantial savings for routine/tooling/docs changes and avoids repeating the browser
suite on the merge push to `main`, but **deliberately spends the full QA time** when playable
content, game UI/engine, artwork, test code or QA controls changed. Those PRs should remain draft
while being iterated, then be marked ready once for full verification.

**When the story-import suite runs.** `tools/ci/changed-scope.js` compares the change with its base (a PR's base commit, or the previous `main` for a push). The suite runs if anything under these paths changed:
- `tools/story-import/`
- `game/js/rules.js`
- `story/`
- `art/*.provenance.json` (the pending art bindings)
- the font charsets
- the suite itself or its fixtures
- `qa.yml` / `tools/ci/`

If the base can't be resolved, the answer is "run it".

**Browser suites are an automatic major-change gate.** `tools/ci/changed-scope.js` requests full
Chromium and Firefox testing for any non-draft PR touching `game/`, `art/`, `story/`,
`tools/story-import/`, `tools/story-sync/`, `tools/glyph-ink/`, `tools/layout-lab/`,
`tools/m2-reception-polish-lab/`, `tools/ci/` or `qa.yml`. Other PRs can opt in with the
`full-browser-qa` label; adding or removing the label re-evaluates the gate. A `v*` tag push also
runs the full suite. On ordinary merges to `main`, the fast content job runs but browser QA does
not run a second time. Unknown diff bases conservatively request both expensive gates.

**Release procedure:** run a manual `full` job on the exact release commit before publishing,
then push its `v*` version tag to independently recheck it. A passing browser run does not by
itself enforce GitHub branch protections or prevent manual release publishing; reviewers must
verify the check on the intended SHA. Existing layout-lab known-failure rules remain unchanged.

**Historical art object availability:** the Chapter 3 merge's first GitHub Actions content run
failed the Chapter 2 provenance check at 0/50 historical source comparisons, even though all
50 installed images passed their recorded hash and Git-blob checks. A standard checkout did not
have the historical art commits locally. Both jobs now use full-history **partial checkout**
(`filter: blob:none`), allowing Git to retrieve the exact pinned source commits and PNG blobs
on demand. The unchanged Chapter 2 validator passed 326/326 in a clean partial clone locally.
**Confirmed on GitHub's runner** (run 45313464297, PR head `e06d73c`): Chapter 2 art 326/326, including
the strict 50/50 source comparison, and Chapter 1 art 261/261 with no skipped source comparison
(260/260 plus a SKIP on `main`). The 9 source commits are reachable from no branch, tag or pull-request
ref; GitHub still serves them by SHA, so they could disappear if GitHub ever prunes unreachable
objects. Anchoring them with a ref is an owner decision (none of them contains originals or source masters).

**Browser job time limit:** the same run cut the browser job off at its 45-minute limit after 9 of
12 suites had passed in both browsers (Playwright install ~12 min; the suites through Chapter 3
~32 min). `main`'s run 45262294661 was cut off the same way. The limit became 75 minutes, pinned by
the policy check. Nothing else changed, and no suite was skipped or loosened.

On 2026-12-03 (game issue #32, docs/108), PR run 47198139594 was cut off at 75 minutes. It was 21 minutes into the
Chapter 4 suite, which now plays 26 redesign moments per browser, and every earlier suite had passed. The complete run is
~90 minutes, so the limit is now 105, pinned by the policy check. No suite was skipped or loosened.

**Other changes:**
- `import --check` was dropped from CI. `import --verify` already builds `story/` (the same import and reachability walk) and fails on a build error, so the second walk was pure duplication.
- Every browser suite now honours `QA_BROWSERS=chromium`. Five suites used to read `BROWSERS` and three hard-coded both browsers; `BROWSERS` still works.
- The browser job installs only the browsers its scope uses.

## 3. The primary gate is local and free

```
node tools/ci/run-local-qa.js [content|chromium|full] [--out <dir>] [--restore]
```

**What it does:**
- It reads its step list from `qa.yml` itself (both jobs; CI plumbing skipped), so a local run and CI can never drift apart.
- It writes one log per step and a `SUMMARY.txt`. Paste that summary into the PR as its QA evidence.
- `--restore` afterwards puts back the run output the suites write into the checkout. It touches only paths the artifact index names as QA output.

**Measured 2026-11-22 on this Mac in `chromium` mode: all 29 steps pass.**
- Content job: about 15 minutes, of which the story-import suite took 717 s.
- Chromium browser suites: about 21.5 minutes.
- Both browsers took about 43 minutes in the earlier full run.

**Known local-only difference.** The M2 reception suite's Firefox run fails 7 timing/scroll checks on macOS 12. It fails identically on untouched `main` `9a0ca4a`, so it is environmental. It passes in Chromium.

## 4. A faster story-import suite

`game/qa/validate_story_import.js` builds the story about 60 times, and each build walks every reachable state. Identical builds are now built once per run and handed out as deep copies, so a case can never see another case's mutations. "Identical" means byte-identical sources in the **same folder**, the same mode and the same bindings. The folder is part of the key because a build records its source paths.

The first version keyed only on content and failed one check: `verify accepts output built from the current source`. A fixture in a different temporary folder reused another folder's build. The folder-keyed version passes 105/105.

Measured once: 717 s, against 1,132–1,149 s in the two previous full runs. The suite now also prints how many builds it reused.

## 5. Not changed

- Every test still exists and still runs automatically on high-risk PRs, version tags, a manual
  `full` run and in `run-local-qa.js full`. No assertion was loosened.
- Artifact retention (docs/100) is unchanged. The policy check now pins the new triggers, conditions, scopes, the partial-clone checkout and the browser job's time limit: 135 checks.
- The negative control passes: `main`'s `qa.yml` (`3a8e07a`) fails 9 of the new rules.
- **CYOA-storyboard** (public) is untouched. Its review workflow takes about 2.5 minutes per PR push, and Pages runs only on `main`.

## 6. Browser shards (game issue #43, 2026-12-21)

**Why.** The browser job ran every suite in Chromium, then Firefox, in one job. With Chapter 7 that needed over three
hours. PR run 50868981877 (`b9a24ff`) reached its 105-minute limit 48 minutes into Chapter 4, and 12 suites (Chapter 7
among them) never ran. Every Chapter 6 and 7 PR run since 2026-12-11 had been cut off the same way. Raising the limit
again would only postpone this to the next chapter.

**What changed.**
- **A `scope` job** (seconds) now runs `changed-scope.js` and `tools/ci/browser-shards.js`. The content job and the
  browser shards wait only for it, so they run at the same time. Before, the browsers waited for the content job
  (~80 minutes when the story-import suite runs).
- **The browser job is a matrix of shards** (`browser-shards.js`). Each shard runs a few suites in **one** browser on
  its own runner. The layout lab is the exception: it compares Chromium with Firefox in one process, so its shard runs
  with every selected browser. `fail-fast: false`: a failing shard does not cancel the others.

  | Shard | Suites | Estimate per browser |
  |---|---|---|
  | `ch00-ch03` | assets, story, Chapter 1 routes and art, end presentation, death controls, Chapter 2 art and routes, Chapter 3 | ~28 min |
  | `ch04-ch05` | Chapter 4, printer preload, locked cards, main menu, Chapter 5, presentation, M2 reception, polish lab | ~30 min |
  | `ch06` | Chapter 6, Chapter 6 inventory | ~33 min |
  | `ch07` | Chapter 7 | ~45 min |
  | `labs` | layout lab (both browsers together) | ~6 min |

  Each job's limit is 90 minutes. A full run is 9 jobs; a manual `chromium` run is 5, none of which installs Firefox.
- **Artifacts** are per shard (`qa-browsers-summary-<shard>` and so on), because artifact names must be unique within a
  run. Retention and conditions are unchanged. Each shard's index covers only its own suites.
- **One browser selector.** Every browser suite takes its browsers from `game/qa/qa-browsers.js`. Unset or empty means
  both browsers, the documented default; `BROWSERS` is still read. An unknown name, an empty item (`chromium,`) or a
  repeat fails the suite. Chapter 4 and the presentation suite still hard-coded both browsers, which is why the manual
  Chromium-only run 47756633556 failed them at launch: a Chromium-only shard would hit the same failure. The layout
  lab's 2x-display check is a Chromium check and now runs only when Chromium is selected.
- **Chapter 4 no longer rebuilds the review starts.** It now loads the committed starts like every later chapter suite,
  and fails if they were built for other content. The content job's chapter validators already prove the starts are
  genuine playthroughs. The rebuild had grown to ~25 minutes of CI time with Chapter 7, and it rewrote committed files
  in local runs.

**Guarded by `check-qa-artifacts.js`:**
- every browser suite is in exactly one shard, and its step runs only in that shard;
- `scope=chromium` gives no job Firefox, and `scope=full` runs every suite once in each browser;
- each shard's estimate stays within a 60-minute budget (limit 90);
- the matrix comes from the scope job and `fail-fast` is off;
- the selector's accepted and refused values;
- no suite hard-codes its browsers or reads the variable directly.

Eleven negative controls each fail the check. `run-local-qa.js` is unchanged: locally every suite still runs in one
process, in the browsers of its mode.

## 7. A cheaper state copy (game issue #50, 2026-12-21)

**Why.** Every rules step copied the whole game state. Chapter 7 brought the flags to 608, most of a state. A CPU
profile of one story build put 63% of its time in the copy (the importer's walk already used `copyJson`, not the JSON
round trip). The story-import suite had grown from ~33 to ~75 minutes, so the content job's limit had moved from 75 to
120 minutes.

**What changed (`game/js/rules.js`).**
- **`copyState`, every step's working copy.** It copies every field as before except the flags. The copy starts out
  sharing the input's flags object. The first effect that sets a flag copies the object, then writes. A step that sets
  no flag no longer copies them.
  - The input state is still never changed, and no write reaches a shared flags object: the rules write flags only in
    `apply`.
  - Code outside the rules that edits a state's flags must edit a copy (`Rules.clone`). The QA suites already did.
  - The game's own steps used the JSON round trip and now use this copy too.
- **`copyJson` now equals the JSON round trip for any value:** NaN and the infinities become `null`, `-0` becomes `0`,
  symbols are dropped, and a `Date` or a BigInt goes through JSON.

**Proof of no change.**
- The rules suite passes 195/195. It has four new checks:
  - `copyJson` matches the JSON round trip on edge values;
  - every played state's copy has the JSON round trip's JSON;
  - a step never changes its input;
  - after a whole playthrough every earlier state is exactly what its step returned.

  Without the copy before a write, that last check and the reception walk both fail.
- `import --verify`: same content hash `f8690faf22d9`.
- The review starts rebuilt byte-identical.
- The whole content job passes 25/25.

**Measured on the development Mac.** The two long runs ran at the same time, so each time is an upper bound.

| | Before | After |
|---|---|---|
| One story build (`import.js --verify`) | 120 s | 72–75 s |
| Story-import acceptance suite | ~75 min | 40 min (2,408 s) |
| Whole content job | ~80 min | 44.5 min |
| Review-start rebuild (`build-review-starts.js`) | ~1 h 40 min | 33 min |

The content job's limit returns to 75 minutes. `run_ch04_qa.js` already stopped rebuilding the review starts (section
6), so issue #50's question about that rebuild is settled.

## 8. The public game on Pages (2026-12-21)

Owner-authorized: Chapter 7 playable on Pages. `.github/workflows/pages.yml` deploys `main` to <https://interstellarharvest.github.io/out-of-order/> after the QA workflow succeeds on a push to `main`, or when run by hand on `main`. It never runs for pull requests.

- `tools/pages/site.js build` stages tracked files only: `game/` without `game/qa/`, `art/`, and `tools/layout-lab/data/lab_data.js` (about 60 MiB).
- `tools/pages/site.js check` runs before upload:
  - every art path the scripts name exists, with exact case;
  - the root page reaches the main menu, and a new game starts;
  - every chapter preloads, and every registered image decodes in Chromium;
  - no request fails.
- Negative controls: one deleted image, and one image with its name's case changed. Each fails five checks.
- The job takes a few minutes and is free, because the repository is public. `tools/pages/` is outside `tools/ci/`, so changing it runs only the quick QA.
