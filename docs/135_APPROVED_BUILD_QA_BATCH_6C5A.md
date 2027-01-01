# 135. Approved-build QA and preview protection (Batch 6C.5A: FR85, FR86)

31 December 2026. QA only. The game is still a draft preview: no status, story, generated, production or storyboard file changed.

**Result.** FR85 is corrected. The gate now checks the real game against a channel set by hand, and it works for a preview and for an approved build. FR86 is confirmed, with further promotion dependencies found (section 13). No approved game exists and none has been certified.

## 1. Baseline

`agent/final-release-qa-final-6b1-20261231` at `280e25d3f4f6310feeb30799ed26cf521fb5a95e`, verified locally and on the remote. New branch: `agent/final-release-approved-build-qa-20261231`. Storyboard pin `db9718d305899e8b4908aa4f07fbee4789611ef3`. PMO plan read at `01849490247d9cbe6963bfc9f2969317b3e154d4` with `git show`, not merged.

## 2. Preview assumptions found

| Where | What it assumed | Decision |
|---|---|---|
| `validate_story_import.js`, section 4 | The real manifest starts all draft, then is approved chapter by chapter | Corrected: statuses are written on copies |
| `validate_story_import.js`, sections 4 and 6b | Ten chapter records, each with `status: draft` | Corrected: identity apart from approval |
| `run_story_qa.js`, real page | `dataset.channel === 'preview'`; stamp text; window title | Corrected: follows the required channel |
| `run_story_qa.js`, hand-off to Chapter 1 | The stamp names Chapter 1 `[DRAFT]` | Corrected |
| `run_save_integrity_qa.js`, surviving endings | The draft banner is present | Corrected. It also could not fail: see below |
| `validate_story_import.js`, default builds | `build()` makes a preview | Kept: true whatever the statuses are |
| `validate_presentation_capabilities.js`, fixtures | Fixture builds in preview mode | Kept: deliberate fixtures |
| `run_ch01_art_qa.js` to `run_ch09_qa.js` | The stamp covers part of the scene | Kept: each already handles a hidden or missing stamp |
| `qa-sync.js` | An added Chapter 10 stub is draft | Kept: its own fixture, and it reads no real status |
| `.draft.json`, `.wip.json`, `reboot-candidate` names | None | Kept: file names |
| `surfaces.js`, `main.js`, `convert.js`, `import.js` | None | Production safeguards, untouched |

**A check that could not fail.** The banner test in `run_save_integrity_qa.js` also matched `[data-draft]`. The page body always carries that attribute, as `true` or `false`, so the test passed with or without a banner. It now measures the stamp itself.

## 3 and 4. What needed correction, and what was preserved

The five "Corrected" rows needed it. The rest are intentional. `tools/pages/site.js`, `sync.js` and the chapter validators contain no check of channel or draft status that blocks an approved build.

## 5. The independent expectation

`game/qa/expected-channel.json` holds one value, set by hand: `"channel": "preview"`.

- Nothing generates it or copies it from the game. There is no environment setting, URL parameter or default.
- `game/qa/` is not staged to the public site.
- A missing file, broken JSON, or any value except `preview` or `approved` fails.
- `game/qa/expected_channel.js` compares it with the build record, the manifest and the rendered page.
- **preview** needs channel preview, known chapter statuses and a correct stamp and title. Chapters may be approved, because the runtime still stamps a preview.
- **approved** needs channel approved, every chapter approved, no draft stop, no pending art, no visible stamp and the plain title.
- Both also need the protected identity in section 11.

It is enforced in `validate_final_release.js` (every content run), `validate_story_import.js` and `run_story_qa.js` (every browser run). Results name the required channel, so a green preview gate cannot be read as a release.

## 6. Activating the approved requirement later

1. Change `"preview"` to `"approved"` in `game/qa/expected-channel.json`, in a QA commit of its own, **before** `--promote` (section 12).
2. Nothing else in QA needs to change for the channel. Pins do: section 13.
3. Quick check, seconds: `node game/qa/validate_release_channel.js --require approved`. It must exit 0 on a candidate. Today it exits 1.

Until the file says `approved`, a promoted game fails the gate. Once it does, a preview fails the gate.

## 7. Import fixtures

`game/qa/validate_release_channel.js` copies the real story to a temporary folder and writes every status there.

- 0 to 9 chapters approved, in order: refused for exactly the remaining drafts, first one named. Before, this stopped at four.
- Alternating statuses: exactly the drafts are refused.
- All ten approved with one scene unpictured, or one unfinished node: only that blocks.
- The small fixture is really built as a preview, a preview of approved chapters, an approved build, a mixed one and one with a draft stop.

Missing-art, pending-binding, placeholder and DRAFT STOP cases in `validate_story_import.js` are unchanged.

## 8. Browser presentation

| Case | Expected | Chromium | Firefox |
|---|---|---|---|
| Real game, required channel | Stamp, chapter, build and draft title | pass | pass |
| A. Preview, draft chapters | Stamped in both chapters, under the panels, clicks do nothing | pass | pass |
| B. Preview, approved chapters | Still stamped, without `[DRAFT]` | pass | pass |
| C. Approved, approved chapters | No stamp, title "Out of Order", plays normally | pass | pass |
| D. Approved channel, draft chapter | Importer refuses it; a hand-made page still shows the stamp | pass | pass |

22/22 in each browser. Run alone with `run_story_qa.js --channel`, which skips the story walk and writes nothing. The full suite runs the same checks. The real page is always loaded without a fixture.

## 9. Negative controls

| Wrong state | Caught |
|---|---|
| Today's game with approved required, Node | yes, exit 1 |
| Today's game with approved required, Chromium | yes, exit 1: both real-page checks fail, the 20 fixture checks still pass |
| Approved record with preview required | yes, exit 1 |
| Preview of approved chapters supplied for release | yes |
| Approved channel over one draft chapter | yes |
| No channel, unknown channel, no record, no chapters, no status, no draft-stop list | yes |
| Stamp hidden on a preview; stamp shown on an approved build | yes, both browsers |
| Changed hash, version, title, order, or statuses unlike the manifest | yes |

A status-only promotion, pretended in memory, passes `validate_final_release.js` 145/145 with approved required. This shows the QA is ready. It is not evidence about a real approved build.

## 10. The real preview

Passes: channel preview, ten draft chapters matching the manifest, story `the-acceptable-error`, full hash, version, 954 nodes, 2,221 choices and 42 fatal ends. The two surviving endings passed in Chromium and Firefox, 10/10 each, with their draft banner and approved last lines.

## 11. Status-only change, hash and saves

- **Source.** The importer hashes the story object without its version. Chapter status and channel are only in the build record, so they cannot enter the hash. The save version comes from the hash.
- **Real story.** With 0 to 9 chapters approved on copies, the importer computed the same hash `bda2d36b…` and version `198847799` every time.
- **Fixture.** Preview and approved builds have the same story, hash and version, and a preview save opens identically in the approved build. One changed sentence changes both hash and version.

No save-schema change is needed. The real ten-chapter approved build and its hash belong to 6C.5B.

## 12. FR86: confirmed

- `sync.js pull` writes the revision into `death-presentations.generated.js`, in a comment and in the data. A new pin changes that file even when the 42 records do not change.
- `import.js --promote` refuses any uncommitted or untracked file outside `story/` and `story.generated.js`. `--promote --check` refuses too.

Order for the rehearsal:

1. Get the approved storyboard review commit: ten status values changed and nothing else.
2. In a new game worktree, `sync.js pull --rev <commit>`, with `--from-git <clone>` if it is not published.
3. `sync.js verify`. Compare the 42 death entries; only the revision may differ.
4. Update the four pins (section 13). Commit them with the sync output.
5. Set `expected-channel.json` to `approved`. Commit it alone.
6. Confirm `git status --porcelain` is empty.
7. `import.js --promote --check`, then `import.js --promote`.
8. `import.js --verify`, then `validate_release_channel.js --require approved`.
9. Commit `story.generated.js` alone.

Between steps 2 and 9 the game is not a candidate: `--verify` reports STALE, because the manifest is a build source.

## 13. New promotion dependencies

1. **Four validators pin the storyboard commit:** `validate_ch04_redesign.js:60`, `validate_ch07.js:62`, `validate_ch08.js:57`, `validate_ch09.js:58`. Each fails after any new pin until updated. If the published commit differs from the review commit, pull and update again.
2. **Some QA result files are tracked**, for example `asset_results.json` and `qa_results.json`. Running those suites can dirty the tree and make `--promote` refuse. Promote before running suites.
3. **Storyboard checks that need Chapter 3 to be draft:** `tools/storyboard/qa-ch3-reboot-candidate.mjs:23` and `qa-ch3-artwork-briefs.mjs:25`. Neither is a step of the storyboard workflows. They will fail when run by hand after approval. Read only; nothing there was changed or run.
4. **Storyboard `story/game-integration.json` records `"channel": "preview"`** for the last published game. It should change only when an approved game is published.
5. **The README still says DRAFT PLAYABLE PREVIEW.** It needs its own authorized change.

## 14. Files changed

| File | Reason |
|---|---|
| `game/qa/expected-channel.json` (new) | The requirement |
| `game/qa/expected_channel.js` (new) | Compares builds and pages with it |
| `game/qa/validate_release_channel.js` (new) | Real game, seeded drafts, fixture, controls |
| `game/qa/validate_final_release.js` | Runs it in every content job |
| `game/qa/validate_story_import.js` | Identity apart from approval; draft sequence moved out |
| `game/qa/run_story_qa.js` | Channel-aware real page, presentation matrix, `--channel` |
| `game/qa/run_save_integrity_qa.js` | Banner check that can fail, for either channel |
| `docs/135_APPROVED_BUILD_QA_BATCH_6C5A.md` (new) | This report |

No workflow, shard, timeout, trigger or artifact-policy file changed.

## 15. Failures on the way

No check of the game failed. Three of my own commands were wrong and were redone: one filter matched no save case (0 checks, so it proved nothing), one helper walked the whole story and was stopped, and one simulation replaced the function that seven checks test.

## 16. Checks performed

- **Source inspection:** importer, converter, sync, runtime stamp, all QA scripts by search, storyboard tools by search.
- **Static:** syntax of all changed scripts; CI policy 313/313; `sync.js verify`; `git diff --check`.
- **Real game, Node:** `validate_final_release.js` 145/145, of which 52 are the channel checks (3 seconds).
- **Simulated:** the edited sections of `validate_story_import.js`, 58/58, using the checked-in build in place of a new walk.
- **Browser:** section 8, plus the two surviving endings (typing skipped) in Chromium and Firefox.

## 17. Limits

Not run, and left for the candidate gate: the complete `validate_story_import.js`, `run_story_qa.js` and `run_save_integrity_qa.js`; any real approved build of the ten chapters; GitHub's runners.

## 18. Effect on the full gate (estimate)

Content job: about 6 seconds more. Browser: about 1.5 minutes more per browser in the story suite, from the matrix. The content job still decides the elapsed time, so the 62 to 70 minute forecast stands.

## 19. Time

Started 19:00:26. All checks were finished at about 10 minutes; the push is timed in the hand-over message. Browser testing took about 4.5 minutes, one browser at a time.

## 20. Rollback

Revert this branch's commits, or use `280e25d3f4f6310feeb30799ed26cf521fb5a95e`. Nothing in the game depends on them.

## Requirements for Batch 6C.5B

- Nate's authorization, and an approved storyboard review commit whose only change is ten status values.
- Follow section 12 in order, in a disposable worktree, before running any suite there.
- Update the four pins in the sync commit, and the expected channel in its own commit, both before `--promote`.
- Allow time for three full story walks: `--promote --check`, `--promote` and `--verify`.
- Stop if the hash is not `bda2d36be529b3ca3419ee620abb1e00cffbaec694c7f59e98514beaf5de35b2` or the version is not `198847799`. Never edit either by hand.
- Then check the real promoted page in both browsers: `run_story_qa.js --channel`.
- Older public code refuses newer saves. FR79 stays open.
