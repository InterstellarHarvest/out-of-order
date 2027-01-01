# 137. Final synchronization, recovery rehearsal and candidate freeze (Batch 6E)

31 December 2026. Local only. Nothing was pushed, published, deployed or tagged.

## 1. Result

The 1.0.0 candidate now names the published storyboard commit, and the game itself is unchanged. The forward-repair rehearsal (FR79) passed in Chromium and Firefox. The recovery runbook is [docs/release/RECOVERY.md](release/RECOVERY.md).

Certification is still to come: the full hosted gate has not run on this candidate.

## 2. Identity

| | |
|---|---|
| Branch | `release/1.0.0-candidate-preparation-20261231` |
| Reviewed candidate before this batch | `0673d562238c90570613a7d8f5023e678bc74e6a` |
| Last commit that affects the game or its tests | `8a2ca8a` |
| Final commit | the newest commit of the branch; recorded in the hand-over message |
| Storyboard pin | `d4c8fd5f938e726aa4def0cd2321de10de8ea4c7`, published `main`, the merge of PR #108 |
| Pin before | `565fcb7054552d110f9fc0328f3bf51099c4b136`, the local rehearsal |
| Content hash | `bda2d36be529b3ca3419ee620abb1e00cffbaec694c7f59e98514beaf5de35b2`, unchanged |
| Internal version | 198847799, unchanged |
| Channel | `approved` |
| Contents | 10 approved chapters, 954 nodes, 2,221 choices, 52 items, 42 fatal ends, 2 surviving endings |
| Art records | 686: 102 approved, 557 integrated, 27 reused, 0 pending |

## 3. Synchronization

- **Source.** Between `565fcb70` and `d4c8fd5f` the storyboard's `story/` and `assets/` folders are the same Git trees. Only the four FR87 test files differ.
- **Sync.** `sync.js pull --rev d4c8fd5f…`, read from GitHub. Two files changed: the revision in `story/canon.lock.json` and twice in `game/content/death-presentations.generated.js`, and the lock's checksum of that second file. All 42 death entries are equal apart from the revision.
- **Verification.** `sync.js verify` and `verify --online` both pass. The online check could not pass before, because the earlier pin was never published.
- **Pins.** Four validators name the new commit. Their comments no longer call it local. No check was changed.

| Check | Result |
|---|---|
| `validate_ch04_redesign.js` | 533 of 533 |
| `validate_ch07.js` | 768 of 768 |
| `validate_ch08.js` | 291 of 291 |
| `validate_ch09.js` | 220 of 220 |
| `import.js --verify` | up to date, approved, `bda2d36be529` |
| `validate_final_release.js` | 145 of 145 |

**No promotion was needed.**

## 4. What changed since `0673d562`

| File | Change |
|---|---|
| `story/canon.lock.json` | revision and one checksum |
| `game/content/death-presentations.generated.js` | revision |
| `game/qa/validate_ch04_redesign.js`, `validate_ch07.js`, `validate_ch08.js`, `validate_ch09.js` | pin line |
| `docs/release/RECOVERY.md`, this report | new |

Everything else is byte-identical. That covers the built story, all game scripts and styles, all artwork, the page heads, icons and sharing image, the README, the three screenshots and the release images. So wording, choices, items, hidden dice, deaths, the hat and antidote corrections and both endings are preserved. They were not replayed on the candidate for that reason, although the rehearsal did play both endings.

## 5. The FR79 rehearsal

A **simulation**, in a throwaway copy with no connection to GitHub, in throwaway browser profiles. The copy branched from `8a2ca8a`.

**The incident.** One harmless later change, then a fault in `game/js/rules.js`. Instead of adding the story marks an older save lacks, the game refused the save. Players of the old preview would see "YOUR VISITOR RECORD COULD NOT BE READ" and no CONTINUE.

**Detection.** `validate_ch09.js`, which is in the hosted gate, failed: none of its 109 older saves opened. After the repair it passed 220 of 220.

**Repair.** A new commit on top of the faulty one, one line long. It kept the harmless change, so it was not a return to an older version. Content hash, version, save code and endings were unchanged.

**Browser run.** One browser profile went through six deployments of four builds at the same address: old public game, candidate, faulty, repaired, old public game again, repaired again. The browser was closed completely between them. **129 of 129 checks in Chromium and 129 of 129 in Firefox.**

| Save | Made by | After the repair |
|---|---|---|
| Chapter 1 | played in the old public game | opens, plays on |
| Chapter 8 | continued in the old public game | opens, plays on |
| Prologue, NEW GAME pressed while it was refused | played in the old public game | whole in the `:refused` backup; opens when put back by hand |
| Prologue | played in the candidate, then in the faulty build | opens, plays on |
| Chapter 4 | candidate, then the faulty build | opens, plays on |
| Chapter 7, through a card new in the editorial revision | candidate | opens, plays on |
| Chapter 7, an item just taken | candidate | opens, plays on |
| Chapter 8 | candidate | opens, plays on |
| Chapter 8 death, RETRY | candidate | popup returns; RETRY restores exactly |
| Chapter 8 death, CHECKPOINT | candidate | popup returns; CHECKPOINT restores exactly |
| Ending C, finished | candidate | stands at "Nobody applauds.", BEGIN AGAIN only |
| Ending D, finished | candidate | stands at its last line; BEGIN AGAIN keeps the record in the backup |
| Chapter 4, replaced by NEW GAME | candidate | whole in the `:replaced` backup; opens when put back by hand |

Compared each time: chapter, node, step, inventory, marks, checks, decisions, text, cards, version, restore points, popup and buttons. The Prologue and Chapter 1 saves were played from NEW GAME. The later ones began from existing review saves and were continued in the browser. Cards were chosen through the game's own function, not by mouse.

**Other checks of the repaired copy**

| Check | Result |
|---|---|
| Older saves from three earlier public games (Node) | 246 of 246 open exactly as in the candidate |
| Damaged or foreign saves | still refused, for the same reasons |
| Six existing save-protection cases, among them two tabs, a stale tab and both backups | 25 of 25 in each browser |
| `site.js check` on the staged repair | passes |

**Going back instead.** The old public game refused both candidate saves given to it in each browser, and all 8 tried in Node. Looking at the menu changed nothing. NEW GAME there moved the old progress into the backup. After returning to the repaired game, CONTINUE opened the short new visit, not the old progress. This is why going back is not an approved recovery.

**If the repair must change the story.** With one sentence changed in memory, the importer's own rule gave a new version, and all 654 review saves opened with the same state.

**What it does not prove.** One kind of fault was tried. Nothing was deployed, so GitHub's ten-minute file cache and a player's open tab were not exercised. The full gate was not run on the repair. Safari, mobile, touch and Windows were not tested.

**Needs Nate's approval in a real incident:** merging and deploying, publishing without waiting for the checks, any step that refuses released saves, and any button for restoring a backup. The game has none today.

## 6. Failures on the way

| What failed | Cause | Outcome |
|---|---|---|
| `validate_ch04_redesign.js`, 532 of 533 | my script for the pins had stopped on a differently worded comment, and the validators started before the pins were changed | pins corrected, 533 of 533. It also shows the pin check works |

No check found a fault in the game.

## 7. Batch 6F: hosted certification

Read from the workflow files, which were not changed.

| Step | What runs |
|---|---|
| 1. Push the branch exactly as frozen | nothing |
| 2. Open a **draft** pull request to `main` | a QA run appears with every job skipped |
| 3. Mark it ready, **once** | the whole gate |
| 4. No pushes, labels, closing or reopening | each would cancel the run and start it again |
| 5. A failure that is clearly GitHub's | "Re-run failed jobs": the same commit, only the failed jobs |

- **Jobs:** 15. One that decides the scope, one content job, 13 browser jobs. This change qualifies for everything (`story_import=true`, `browser_full=true`).
- **Time, estimated:** 62 to 70 minutes, 425 to 480 runner minutes. The repository is public, and GitHub does not charge for its standard runners there. The last comparable run took 61 minutes and 390 runner minutes, before the newest suites were added.
- **Deployment:** none. The Pages workflow publishes only after a successful QA run of a push to `main`. Merging is therefore the act that publishes, after about another hour of content checks. A `v*` tag would run the whole gate again.

| Required coverage | Where |
|---|---|
| Save integrity | `validate_save_store.js`; suite `save_integrity` |
| Asset recovery, accessibility, loading and layout | suites `asset_recovery`, `accessibility`, `loading_layout` |
| Editorial revision, all 42 death popups | `editorial_revision.js`; suite `editorial_revision` |
| Chapters 8 and 9 | `validate_ch08.js`, `validate_ch09.js`; suites `ch08`, `ch09` |
| Approved channel, production artwork | `validate_final_release.js`, `validate_assets.js`, `validate_art_layout.js`; suite `story` |
| Timing corrections, Issue #42 | inside `m2_reception` and `main_menu`. `run_timing_qa.js` is a separate tool and not in the gate |
| Storyboard pin | `sync.js verify --online` |

**Watch:** accessibility, loading and layout, asset recovery and the editorial suite have never run on GitHub's machines. A first failure there may be a matter of timing. Keep its evidence before running anything again.

## 8. Still open

- The hosted gate, then Nate's manual checks: one continuous playthrough, an older save opened by hand, the README on GitHub, the public tab icon and sharing card.
- Issue #42 stays open until the gate has passed.
- Safari, mobile, touch, Windows and real screen readers remain untested.
- The storyboard README still calls this repository private. Deferred to Batch 6I.

## 9. Time

Target 30 to 40 minutes, limit 50. Checks ran one heavy task and one browser at a time. Elapsed and processing time are in the hand-over message.
