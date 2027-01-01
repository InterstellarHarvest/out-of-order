# 134 · Final QA corrections (Batch 6B.1: FR82, FR83, FR84)

**Status: ready for PMO review.** All three are in. No game defect was found and no game file changed. The full gate has not been run.

| | |
|---|---|
| Starting branch and commit | `agent/final-release-qa-consolidation-20261231` at `8b7d77fe33015924fa45d6bdcc163ab8ced9edb9` |
| Review branch | `agent/final-release-qa-final-6b1-20261231` |
| Storyboard pin, content | `db9718d305899e8b4908aa4f07fbee4789611ef3`, `bda2d36be529` (not touched) |

**One brief item could not be done as written:** RETRY cannot lose its artwork at the moment it is pressed. Section 3 says why, and what is
tested instead.

## 1. FR82: the editorial suite and all 42 deaths

`run_editorial_revision_qa.js` is now in the gate as `editorial_revision`, whole, once per selected browser, in the Chapter 9 shard.

**Three separate sources must name the same 42 deaths**, checked in each browser:

| Source | Where |
|---|---|
| A fixed list of ids | `game/qa/fixtures/expected-fatalities.json`, taken from the approved baseline |
| The story itself | nodes that end the game and offer only BEGIN AGAIN: 44, less the two surviving endings |
| The popup list | what the game shows |

A whole popup run also records the node each popup really opened on, and those must be the same 42, once each.

| SIMULATED list | Entries | Result |
|---|---|---|
| One id missing | 41 | caught: missing |
| One duplicated in its place | 42 | caught: missing and twice |
| One replaced by another id | 42 | caught: missing and unexpected |
| A surviving ending in its place | 42 | caught: missing and unexpected |
| The real runner with a list of two, Chromium | 2 | exit 1; both coverage checks fail; the file says `complete: false` |

**Results:** the suite now uses the shared writer of docs/133, and still records popup bounds before and after, plus the deaths opened in each
browser. A filtered run writes no results file and leaves the last one alone (checked). A run that is cut off leaves none. With `--out`, results
go to that folder as `editorial_qa_results.json` (before: `results.json`).

**Historical content:** the old popups come from commit `7996ae8d`, an ancestor of this branch. The gate's checkout has full history and fetches
old file contents when asked, as this local clone does; the two changed popups opened from it. The content job already reads the same
commit. No extra checkout is needed.

## 2. FR83: content job limit

`content`: **75 to 90 minutes.** `scope` (10), `browsers` (90), the Pages workflow and all commands are unchanged.

## 3. FR84: lost artwork during RETRY and CHECKPOINT

**Route:** "Folded for Convenience" (`chapter-04:fatal_lot61_folded`), from its review start, by the real decision and the real buttons.

| | Place | Step | Items | Attempt |
|---|---|---|---|---|
| RETRY | the auction, `hotel_lot61_pod_auction` | 71 | 7, with the wedding ring | 1 |
| CHECKPOINT | start of Chapter 4, `hotel_entry_dispatch` | 56 | 6, without it | 1 |

**What each button can lose:**
- **CHECKPOINT** has one real case. The start of Chapter 4 still shows Chapter 3's last scene, and a visit continued inside Chapter 4 has not
  loaded it. The test server refuses that file; the request count was 0 before the button was pressed.
- **RETRY has none.** The decision before each of the 42 deaths is in the death's own chapter, in a scene with its own picture, and
  that chapter's art is loaded before the death can be reached. A test now holds this for all 42. RETRY was also pressed with every
  picture refused: it asked for nothing. Its artwork can be lost on the **next visit**, so the RETRY failures are tested there: the saved record in a
  new browser context, with nothing cached.

**Compared exactly, no field left out:** the whole state and both restore points, in the game and on file, against what the rules give; then the
cards and the picture. Undisturbed runs match the same reference.

| Case | What happened | Chromium | Firefox |
|---|---|---|---|
| `restore-retry-healthy`, `restore-checkpoint-healthy` | match the rules | 4/4, 4/4 | 4/4, 4/4 |
| `restore-retry-temporary` | double click, all art refused: restored once, no request; next visit, refused once: recovers silently | 4/4 | 4/4 |
| `restore-retry-persistent` | next visit, refused every time: the notice, record untouched; RELOAD and CONTINUE return to the same place | 3/3 | 3/3 |
| `restore-checkpoint-temporary` | double click, refused once: asked again, restored once, silent | 2/2 | 2/2 |
| `restore-checkpoint-persistent` | three attempts, then the notice; restore on file once; RELOAD while still lost says so again; then recovers | 5/5 | 5/5 |

In every case the next real step then counts once and is saved. **No production defect was found.**

## 4. Checks

| Check | Result |
|---|---|
| CI artifact policy, unmodified | 313/313 (305 before; 8 for the new suite) |
| Suite lists: Chromium, Firefox, both | 27 to 28, 27 to 28, 54 to 56; only `editorial_revision` added, none lost or doubled |
| Jobs | 7 or 13, as before |
| Local runner's step list, read without running it | 27 to 28 browser steps; 31 content steps, identical; content mode starts no browser |
| Real filtered popup, Firefox ("Folded for Convenience") | 5/5 |
| Both changed Chapter 4 popups, Chromium (in the simulated short run) | all their own checks passed |
| `git diff --check` | clean |

**Failures on the way:** none in the tests. The results file at first said `complete` when deaths were missing (the run failed all the same); corrected and repeated.

## 5. Changed files

`.github/workflows/qa.yml`, `tools/ci/browser-shards.js`, `tools/ci/qa-artifact-index.js`, `game/qa/run_editorial_revision_qa.js`,
`game/qa/run_asset_recovery_qa.js`, `game/qa/suite-results.js`; new: `game/qa/fatalities.js`, `game/qa/fixtures/expected-fatalities.json`, this report.

## 6. Not verified

- The whole editorial suite, including all 42 popups in one run, has not run since docs/122. It waits for the candidate gate.
- None of the added suites has run on GitHub's Linux runners.
- Lost artwork at CHECKPOINT is tested in Chapter 4, the only chapter whose start holds an earlier scene.

## 7. Forecast (estimates)

| | docs/133 | Now |
|---|---|---|
| Hosted elapsed time | 62 to 70 min | **unchanged**; the content job still decides it |
| Hosted runner minutes | 410 to 450 | **about 425 to 480** |
| Local, one step at a time | 5 to 7 h | about 5.5 to 7.5 h |
| Longest browser shard | Chapter 7, 46 to 51 min (measured 30 Dec) | the same |
| Chapter 9 shard, planning figure | 24.5 min | 36.5 min |
| Chapter 8 shard, planning figure | 25 min | 26 min |

The editorial suite is planned at 12 minutes per browser: about 330 short cases, three at a time, at 3 to 6 seconds each here. The six recovery cases
took 47 s in Chromium and 66 s in Firefox (measured).

## 8. Time and rollback

Started 15:28:44; about 3 minutes of browser time, one browser and one worker. The final elapsed time is in the hand-over message.

FR82, FR83 and FR84 are one commit each and can be reverted separately, newest first. The game is the same either way.
