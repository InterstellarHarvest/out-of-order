# 124 — Final release: the combined candidate

**Date:** 2026-12-31.

**Authorization:** owner, 2026-12-31 (Final Release Integration brief). It covers three approved corrections, integration on review branches, one combined regression gate and a report. **Not authorized:** pull request, merge to `main`, deployment, storyboard publication, release tag, removal of the draft banner.

**Branch:** `integration/final-release-combined-20261231`, from game `main` `7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e`. `main` and the public game are unchanged.

**Storyboard:** the branch of the same name, commit `db9718d305899e8b4908aa4f07fbee4789611ef3` (storyboard docs/163).

| | Released `main` | Combined candidate |
|---|---|---|
| Storyboard pin | `fa13b6e2a8a315a0915fd75d422d6d09ba74f7e9` | `db9718d305899e8b4908aa4f07fbee4789611ef3` |
| Story content | `32f44aeb1bb0` | `bda2d36be529` |
| Story version | 53429423 | 198847799 |
| Nodes, chapters, fatalities, surviving endings | 954, 10, 42, 2 | the same |
| Review starting points | 648 | 654 |

Results are in section 6a. The unified acceptance report, the logs of every step and the pictures are on the evidence branch `review/final-release-combined-captures-20261231`.

## 1. What was merged, in this order

| Step | Branch | Commit | Record |
|---|---|---|---|
| 1 | `agent/final-release-save-integrity-20261230` | `506bbe626dc4b8728ba61b51a0eb6138355f937e` | docs/120, technical Batch 1 |
| 2 | `agent/final-release-save-integrity-1a-20261231` | `84e703a` (code), `5832c77` (report) | docs/123, corrective Batch 1A |
| 3 | `agent/final-release-art-integration-20261230` | `4a5e5f14b63c327a7bae5b198cd9eeb60640ee8f` | docs/121, 19 artwork corrections |
| 4 | `agent/final-release-hat-20261231` | `efc14bc1fa6b43e190fa2dd101262ac58a9fcbc6` | docs/121 section 3a, the missing hat |
| 5 | `review/editorial-game-20261230` | `ddb8247d1260deaab941d99cb4cd33bca86533f5` | docs/122, 76 editorial decisions |
| 6 | `agent/final-release-antidote-20261231` | `ffd60d5273001083ab842cb49781dfaa5c2093bc` | docs/122 section 3a, the antidote used straight from the kit |
| 7 | this branch | the commits after the merges | Synchronization with the combined storyboard, regeneration, this record |

Each step is a merge commit. The submitted branches are unchanged.

## 2. Conflicts

| Merge | Files | How it was resolved |
|---|---|---|
| Batch 1, Batch 1A | none | |
| Artwork | `game/qa/validate_ch09.js` | Two branches changed neighbouring lines of one check group. Both changes are kept: earlier pictures are compared through the recorded corrections, and Chapter 9's engine files are read from the commit it was released in |
| Hat | none | |
| Editorial, generated files | `story.generated.js`, `death-presentations.generated.js`, `canon.lock.json`, five `review-starts.generated*.js` | Not edited by hand. Taken whole from one side for the merge commit, then rebuilt with the repository's tools from the combined storyboard |
| Editorial, validators | `validate_ch03`, `ch04_redesign`, `ch06`, `ch07`, `ch08`, `ch09`, `death_controls` | See section 3 |
| Antidote | none | |

`qa.yml` merged without a conflict and holds every step the three workstreams added.

## 3. Two approved revisions, one order

Every chapter keeps a proof that its approved text and pictures are what `main` released. Each workstream made those proofs hold by undoing its own recorded changes before comparing. With both present, both are undone, in a fixed order:

1. the editorial revision (`game/qa/editorial_revision.js`), which is on top;
2. the artwork corrections (`game/qa/final_release.js`).

Every comparison either branch made is kept. Two things had to change for the records to work together:

- **`editorial_revision.js` reads the story with the artwork corrections undone,** both when it builds its record and when it checks it. So each record names its own changes and none of the other's. The two never meet in one node, item or flag.
- **`validate_ch03.js` proves Chapter 3 against both.** With FR48's pose and the eight recorded editorial nodes put back, the projection is the approved narrative's, node for node and key for key.

No pin was removed and no allowance added.

## 4. What the candidate is, exactly

Compared directly with the branches it was made from:

- **Text and rules of play:** every node, item, flag, cast entry and check equals the editorial and antidote branch, except one value: the pose at `attendant_honest` (FR48).
- **Pictures:** every artwork binding equals the artwork and hat branch. The `art/` folder is identical to it: against `main`, 14 images corrected and 8 added, none re-encoded.
- **Engine:** `game/js/`, the page, its style, the public-site tool and the importer are Batch 1A's, untouched by the other merges.

So nothing in the candidate comes from the act of combining, apart from the re-pinned tests and the rebuilt generated files.

**In step with the released game.** Random playthroughs were run in both builds with the same inputs and dice: 499 playthroughs, 34,284 steps, 362 of them started from saves written by the released build. After every step the state both share was the same: place, inventory, flags, checks and seed. 14 playthroughs stopped early at a card an approved decision replaces with another (FR23, FR29, ED028).

## 5. Review starting points

Rebuilt from scratch with `tools/review/build-review-starts.js` for content `bda2d36be529`: **654**.

| Build | Starts |
|---|---|
| Released `main` | 648 |
| Artwork branch alone | 654 |
| Editorial branch alone | 648 |
| Combined | 654 |

The builder makes one start for each new picture that has a moment of its own to review. The artwork corrections add six: the scullery landing with its empty shelf (FR59), the ball, the taken periscope and the hat at the automobile approach (FR62), and the Manual and Purge selectors (FR63). The editorial revision adds lines and cards, which have their own 269 recorded playthroughs instead. The hat correction adds a condition to pictures that already have a start. So no start of `main` is missing, and the combined list is the artwork branch's, name for name.

All 654 open in the candidate without migration, and each one's next step is accepted by the rules. The searches stop at a number of states, never at a time, so the result does not depend on the speed of the machine. The 654 playthroughs are the artwork branch's, choice for choice; 90 differ from the editorial branch's, because the six extra pictures change the order of the search. A second, independent rebuild in another folder gave the same five files, byte for byte.

## 6. Tests changed by the integration itself

| File | Change | Why |
|---|---|---|
| `validate_ch04_redesign.js`, `validate_ch07.js`, `validate_ch08.js`, `validate_ch09.js` | The storyboard pin | The combined commit |
| `validate_ch03.js` | The pinned source hash of Chapter 3; the check of section 3 | Both revisions are in that file |
| `validate_death_controls.js` | The content hash | `bda2d36be529`; its comment keeps the history |
| `editorial_revision.js`, `editorial_revision.json` | Section 3; content and two file hashes | Rebuilt with `--build` from the combined storyboard's record |
| `editorial_revision_routes.json` | Five of the 269 recorded playthroughs, recorded again | They began at the review start `ch8-node-bottle-commit` and use the boathook. The rebuilt start is another genuine playthrough, without it. The gate's first run found this on `12c3855`; fixed in `7eee55c` |
| `tools/ci/browser-shards.js` | Planning estimates of two suites that grew (Chapter 2 routes 8.5 minutes, Chapter 7 48) | Both shards stay within the 60-minute budget |

## 6a. The combined gate

Every step of `qa.yml`, with the editorial browser suite added, in Chromium and Firefox. The commands were read from the candidate's own `qa.yml`.

| | Steps | Passed first time |
|---|---|---|
| Content | 31 | 30 |
| Browser suites, two browsers | 46 | 43 |
| Layout lab (both browsers in one run) | 1 | 1, with only its 8 known failures |
| Editorial suite, two browsers | 2 | 0 |
| **All** | **80** | **74** |

All six failures are explained, and each passed when repeated:

| Failure | What it was | Repeated |
|---|---|---|
| Editorial playthroughs, content and both browsers | **Test data, fixed in `7eee55c`.** Five recorded playthroughs began at a review start that the rebuild replaced (section 6) | 269 of 269; 592 of 592 in each browser |
| Main menu, one check in each browser | Existing test fault (FR75). The check looks for a 0.75-second flicker after it may have ended; the machine was at load 25 to 31 | 32 of 32, three times in each browser |
| Reception, Firefox, 7 checks | Existing test fault, Issue #42 (FR04) | See below |

**Reception was examined further, because it still fails now and then when repeated.** Over eight Firefox runs of the candidate, five showed Issue #42; of seven on released `main`, three did. The files that run that scene, `flow.js` and `stage.js`, are `main`'s byte for byte. With the arrival animation held still for the five clicks, which takes the timing out, the whole suite passed 286 of 286 three times on both builds: the game ignores every early click, as it should. A second check, a click during a notice's fade-in, failed in two candidate runs; repeated 80 times on each build, it failed 6 times on both.

**Which commit was tested.** The gate ran on `12c385597b1de68eecfe8228076c612cea1c0212`. `7eee55c04294fe91cb1565c09c83660076140731` changes only `game/qa/editorial_revision_routes.json`, which no step but the repeated ones reads. The layout lab and all repeats ran on `7eee55c`. Commits after it change only this document.

The storyboard candidate passed its 23 static steps, the Chapter 3 candidate check, the Artwork Lab's static check, and all 7 browser suites.

## 7. After approval

None of this is done.

1. **Storyboard first.** Merge `integration/final-release-combined-20261231` into storyboard `main` with a merge commit. That publishes the storyboard site.
2. **Re-pin the game.** On this branch: `node tools/story-sync/sync.js pull --rev <storyboard main>`, `node tools/story-import/import.js`. `story/` and the content hash must not change; only the pin does. Update the pin in the four validators of section 6.
3. **Game.** Run the gate on the re-pinned commit, then merge with a merge commit. Pushing `main` runs QA and, if it passes, deploys the public game.
4. **Report back to the storyboard.** From game `main`, `node tools/story-sync/sync.js publish --storyboard <checkout>`, then the post-merge steps in the two storyboard documents numbered 162.
5. **Check the public game:** the content hash in the banner, a new game, CONTINUE from an existing save, both surviving endings and one death with RETRY.

Keep the artwork package commit `896fb9b7` and the editorial package commit `0fb63ac6` reachable: tests compare with the first, and the second is the record of the decisions.

## 8. Rollback, and what it does to saves

**Reverting is safe for the site, not for newer saves.** Tested with the rules of both builds:

| Direction | Result |
|---|---|
| A save from the released build, opened by the candidate | Opens. 362 of 362 review saves, and played on in step (section 4) |
| A save made on the candidate's content, opened by the released build | **Refused**, 2,371 of 2,371: the released build does not know the 11 flags the editorial revision added |

A player in that position sees "your visitor record could not be read". Their record stays on file until they press NEW GAME, which moves it to the `:refused` backup. If the candidate's content comes back before that, CONTINUE works again.

This is how the game has always treated content it does not know, and each earlier content release had the same limit. It matters here because it decides how to roll back:

1. **Preferred: fix forward.** Correct the fault on the new content.
2. **If only the engine is at fault,** revert Batch 1 and 1A together and keep the content. Saves open in both directions (docs/123 section 11). Never revert 1A alone.
3. **If the content must go back,** revert the merge commit on game `main`, then the storyboard's, and accept the table above. Declaring the 11 flags in the old content first would open 1,267 of 1,304 such saves in the same test; the other 37 had taken one of the 11 new cards. That build does not exist and would need its own check.

## Correction, 31 December 2026 (Batch 6B)

Added later; everything above is the report as delivered.

- The combined candidate took in the Batch 1A **implementation**, commit `84e703a`. It was present in the game that was tested here.
- The commit after it, `5832c777f70679d79ab43f89a2418702094e1022`, holds the Batch 1A report and evidence (docs/123, 21 files, no code). It
  was **left out** of this integration, although section 1 names it. References to docs/123 above therefore pointed to files that were not in
  the candidate.
- Batch 6B restored those 21 files, byte for byte, on `agent/final-release-qa-consolidation-20261231` (docs/133). No game file changed with them.
