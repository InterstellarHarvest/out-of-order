# 133 · Release consolidation and automatic QA coverage (Batch 6B)

**Status: ready for PMO review.** The Batch 1A evidence is back, and three suites are in the automatic browser gate. No game file
changed. **The new gate has not been run**; only its parts were checked.

| | |
|---|---|
| Starting branch and commit | `agent/final-release-fast-start-qa-20261231` at `45f20d2e2dd588ed5d45fa8dfd11ff486d852367` |
| Review branch | `agent/final-release-qa-consolidation-20261231` |
| Storyboard pin, content | `db9718d305899e8b4908aa4f07fbee4789611ef3`, `bda2d36be529` (not touched) |

## Findings that need a decision

1. **A fourth browser runner is outside the gate:** `run_editorial_revision_qa.js`. It opens all **42 death popups** on their real deaths,
   shows every changed line, and takes every way into the final choice. No gate step does this for all 42. It was not authorized here, so it
   was not added. (`run_timing_qa.js` is also outside, on purpose: it repeats moments that the gate already covers.)
2. **The content job is close to its limit.** It took 61 of its 75 minutes on 30 December, 54 of them in one step (story import).
   Three validators have joined it since. If it passes 75 minutes, the gate fails without any fault in the game.
3. **Lost artwork during RETRY and CHECKPOINT has no automatic check.** `run_asset_recovery_qa.js` covers CONTINUE, chapters, the printer,
   story steps and RELOAD, not those two buttons.

## 1. Batch 1A evidence restored

`5832c777f70679d79ab43f89a2418702094e1022` is the direct child of the implementation `84e703a` and adds exactly 21 files, no code. `84e703a`
was already in the baseline; `5832c777` was not. The 21 paths did not exist here, so nothing was overwritten. They were restored by path.
**All 21 have the original path, mode and blob identity**, in the index and on disk. The historical failures in them are untouched.

docs/124 has a dated correction at its end; its original text is unchanged.

## 2. Changed files

| File | Reason |
|---|---|
| `docs/123_SAVE_INTEGRITY_CORRECTIVE_BATCH_1A.md`, `docs/123_save_integrity_1a/` (20) | Restored |
| `docs/124_FINAL_RELEASE_COMBINED_INTEGRATION.md` | Dated correction appended |
| `.github/workflows/qa.yml` | Three steps, their results files and picture folders |
| `tools/ci/browser-shards.js` | The suites' places and estimates |
| `tools/ci/qa-artifact-index.js` | Three rows; an incomplete results file is marked INCOMPLETE |
| `game/qa/suite-results.js` | New, QA only: one results writer for the three suites |
| `game/qa/run_asset_recovery_qa.js`, `run_accessibility_qa.js`, `run_loading_layout_qa.js` | Use it. No case, check or browser changed |
| `.gitignore` | The two new results files |

`check-qa-artifacts.js`, `run-local-qa.js`, `changed-scope.js`, the triggers, the time limits and `pages.yml` are unchanged.

## 3. Coverage and shards

| | Before | After |
|---|---|---|
| Browser suites | 24 | 27 |
| Suite runs, one browser / both | 24 / 48 | 27 / 54 |
| Jobs, one browser / both | 7 / 13 | 7 / 13 |
| Content steps | 31 | 31, identical |

| Shard, one browser | Hosted, 30 Dec (measured) | Planning estimate before | after | Added |
|---|---|---|---|---|
| `ch08` | 15 min | 20 | 25 | `asset_recovery` 5 |
| `ch09` | 12 min | 20 | 24.5 | `accessibility` 3, `loading_layout` 1.5 |
| `ch07` (longest) | 46 and 51 min | 48 | 48 | none |

The others are unchanged. The estimates for the new suites come from their local case times in earlier batches (about 4 to 5, 2 to 2.5 and
1 minute per browser); these suites have never run on GitHub.

## 4. Results

A whole run writes `total`, `passed`, `failed`, `complete`, browsers, time per case, notes and every check with its browser, case, name and
outcome. Failed checks also keep up to 900 characters of detail. Files are small: no pictures or story objects.

- `asset_recovery` already wrote a file, but only a list, without the totals the index reads. It now has the same format.
- A run with chosen cases, or against another copy of the game, writes nothing and leaves the last whole run's file alone.
- A whole run removes the old file first and writes the new one at the end, so a run cut off leaves none.
- A failed case saves one picture, which the existing failure upload collects. The suites' own pictures are taken in CI only in a manual
  visual-review run, so passing runs do not upload pictures.

## 5. Checks

| Check | Result |
|---|---|
| CI artifact policy, unmodified | 305/305 (281 before; 8 more per suite) |
| JavaScript and workflow syntax | good |
| Shard lists for Chromium, Firefox and both, against the baseline | each new suite once per browser; none lost or doubled |
| Local runner's step list (its own parser, evaluated without running a step) | 24 to 27 browser steps, only the three added; content mode starts no browser |
| Results files and picture folders ignored by Git | all six |
| `git diff --check` | clean |

**Failure handling, SIMULATED.** Real runners in memory, cut to one or two small cases, output to a scratch folder, Chromium only:

| Situation | asset_recovery | accessibility | loading_layout |
|---|---|---|---|
| Passing | exit 0, 4/4 | exit 0, 5/5 | exit 0, 3/3 |
| One check made to fail | exit 1, 4/5, failure and picture kept | exit 1, 5/6, same | exit 1, 3/4, same |
| Chosen cases after a whole run | | | file unchanged |
| Killed in its second case | | | exit 137, no results file |

The shared writer, given one case of two, reports INCOMPLETE and does not pass. An unknown browser or case name exits with 2. The index, on a
simulated failed shard, lists the failure, marks the incomplete file and collects only the failed suite's picture.

**Mistakes on the way, none in the delivered files:** my first edits went into the Batch 6A worktree instead of the new one. They were
uncommitted; they were moved, compared byte for byte, and that worktree is clean at `45f20d2e` again. The first simulation used a wrong
shell loop and was repeated.

**Not executed until the candidate gate:** whole runs of the three suites through the workflow, their first time on GitHub's Linux runners,
real uploads, and the Firefox side of the new results code.

## 6. Outstanding verification

"Gate" means automatic coverage exists. It does **not** mean it has passed on this commit.

| Area | Automatic coverage | Still needed |
|---|---|---|
| Complete content validation | Gate, content job | Run on the candidate |
| Storyboard sync, commit and content hash | Gate: `sync.js verify`, also online; `import.js --verify` | Pin must be on published storyboard `main` before release |
| Artwork paths and integrity | Gate: assets, art folders, final artwork, chapters | Run |
| Save compatibility and backups | Gate: save store, save integrity | Older saves by hand once |
| Stale tab, failed save | Gate: save integrity; **new:** asset recovery | Run |
| Asset recovery during RETRY, CHECKPOINT | **None** | Focused check or small batch |
| Accessibility and keyboard | **New** | Screen reader never used; NVDA, JAWS, VoiceOver untested |
| Loading and layout | **New** | Run |
| Layout lab | Gate, known-failure list empty | First hosted run with the rebuilt records |
| Main menu | Gate | Full suite not run since 5G |
| Reception and Issue #42 | Gate: `m2_reception` | Watch Firefox; the issue stays open |
| Chapter 8 | Gate: `ch08` | Run |
| Prologue to Chapter 9 | Gate: engine and browser suites | One continuous playthrough by hand |
| All 42 fatalities | Rules and chapter suites; the all-42 popup runner is **not in the gate** | Decide on finding 1 |
| Both endings, replay | Gate: `ch09`; BEGIN AGAIN in save integrity | Look at both once |
| Ending C: six seconds, no early reveal | Gate: `ch09`, save integrity; **new:** accessibility | Run |
| Ending D in both eligibility states | Gate: `validate_ch09`, `ch09`; more in the editorial runner | Decide on finding 1 |
| Older saves and fresh games | Gate: fixtures, chapter suites | Included above |
| Preview against approved build | None; every record so far is preview | Plan the `--promote` step and what then changes |
| Public site staging, live rehearsal | Pages workflow checks the staged copy before upload | Live rehearsal after an authorized deployment |
| Rollback and forward repair (FR79) | None | Rehearsal; the released build refuses saves made on the new content |

Known limits: no Safari, touch, phone or Windows checks; hosted runs are Linux only.

## 7. Forecast

Measured on GitHub, pull request run 52683154934, 30 December: **61 minutes** from first job to last, **390 runner minutes** (329 in browser jobs).
All 14 long jobs started within a second or two. The longest was the content job (61), then Chapter 7 in Firefox (51).

| Estimate | |
|---|---|
| Added by this batch | about 17 to 19 runner minutes, both browsers |
| Hosted elapsed time | about 62 to 70 minutes; **not changed by this batch**, the content job decides it |
| Longest browser shard | Chapter 7, about 46 to 51 minutes, as before |
| Hosted runner minutes | about 410 to 450 (also counts save integrity, added since that run) |
| Local full run | about 5 to 7 hours, one step at a time; the runner's own "1 h 15 min" is out of date |

**Unknown:** speed of the new suites on GitHub, time of the validators added since 30 December, queueing. A run needs 14 runners at once;
fewer would lengthen it. The repository is public; confirm that its runner minutes cost nothing before the run.

**What runs by itself:**

| Event | What runs |
|---|---|
| Push of a review branch | Nothing |
| Draft PR | Nothing |
| Non-draft PR with this change, **each push, reopening and label change** | Everything; a newer run cancels the older |
| Merge to `main` | Content job again (about 61 min), then **Pages deploys** |
| Tag `v*` | Everything again |

**Suggested order, each step on its own approval:**
1. Decide the three findings; make any last change now, including the draft wording and approved-build step, since each later change repeats the gate.
2. Freeze the candidate. Publish the storyboard pin first.
3. Open the PR as a **draft**, review it, then mark it ready **once**. That one hosted run is the certification. Add no labels afterwards.
4. Do the hand checks while it runs. Merge the unchanged commit; `main` repeats only the content job and deploys.
5. Live rehearsal. A `v*` tag repeats the whole gate (about 420 runner minutes): tag last, or agree on a tag name without the leading `v`.

A local full run is not needed as well.

## 8. Time and rollback

Started 14:52:59. About 2 minutes of browser time, one Chromium at a time; the final elapsed time is in the hand-over message.

Roll back the gate change by reverting its one commit; the evidence commit can stay. The game is the same either way: nothing under
`game/js`, `game/content`, `game/index.html`, `game/game.css`, `art/` or `story/` differs from `45f20d2e`.
