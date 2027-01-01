# 122 — Final editorial revision (review branch)

**Date:** 2026-12-30.

**Authority:** the approved package, `docs/final-editorial-implementation-20261230` at `0fb63ac64f62b8d629379fbc2e773506f872b617`: 46 editorial decisions and 30 release corrections, 76 in all. **Not authorized:** merge, release, tag, deployment.

**Branches:**
- **Game:** `review/editorial-game-20261230`, from `main` `7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e`.
- **Storyboard:** `review/editorial-storyboard-20261230`, from `main` `cdc281f6`. Its record, with the decision table and the readings to confirm, is storyboard docs/162.
- **Pin:** `62e8715892178d255feb85becd52d0485c98aa3f`, pulled from that local branch. It is not on the storyboard's `main`. `sync.js publish` was not run.
- **Content:** `32f44aeb1bb0` (main) → **`aeb858467dce`**.

## 1. What changed in the game

- `story/` and the two generated content files, by `sync.js pull` and `import.js` only. No engine, style, art, layout or save-schema file changed.
- 954 nodes, 10 chapters, 42 fatalities and all 147 hidden checks are as before. 11 cards and 11 flags are new; none was removed. Every item given, taken or marked, and every card that existed, is where it was.
- `tools/story-import/ch07-witness-routes.json` gains one real route. Chapter 7 is sampled, not walked in full, and the sample never returned to the toilet from the selector by AUTOMATIC (FR30).

## 2. How it is proved

`game/qa/editorial_revision.json` holds every changed node with its decisions and hash. `editorial_revision.js` checks that nothing else in the game differs from main, and rebuilds the story as it was, so every earlier chapter proof still runs on the text it was approved for. Assertions that quoted replaced wording now quote the approved wording.

`editorial_revision_routes.json` holds a real playthrough to every changed line, conditional line and conditional card: 248 of them (269 with section 3a), all replayed by `--verify`. `run_editorial_revision_qa.js` shows each one in Chromium and Firefox. It is not in CI's browser shards.

## 3. Two things looked at and left alone

- **Staff lavatory, second visit (ED041).** The cleared-room picture waits for "She begins removing boxes.", which the second visit no longer says. The picture still shows, because the game counts the lines already in the transcript.
- **Antidote used straight from the open kit (FR17).** It has no authored line today, before or after the revision. The player returns to the exit and its approved follow-up passage. No copy was added. **Superseded on 2026-12-31: see section 3a.**

## 3a. Correction, 2026-12-31: the antidote used straight from the kit

Owner-approved extension of FR17, on branch `agent/final-release-antidote-20261231` (from `ddb8247`). Storyboard `agent/final-release-antidote-20261231`, commit `65d0ab802c71d9d8e643404fb23feb73391f8c39`, pulled with `sync.js pull --from-git`; storyboard docs/162 section 3a has the table of cards and lines. Content on this branch: `aeb858467dce` → `7d41a0bae12f`.

**What the player sees.** USE ANTIDOTE in the open kit, label read or not, now shows one line before the exit's own follow-up passage:

- infected before the dose and the check passes: the cure line;
- infected and it fails: the no-effect line;
- clean before the dose, either way: "The injector clicks. You feel exactly as you did before, only punctured."

They are the inventory action's lines, copied in the storyboard by program. Nothing else differs: with the six cards' new effects and results taken out, every one of the 48 playthroughs below ends in the same state, roll for roll, with the same exit passage.

**Proof.**

| Check | Result |
|---|---|
| `validate_ch02_routes.js`, new group `kit feedback` | 58 checks. 48 genuine playthroughs from the shared route catalogue (`KIT_FEEDBACK_ROUTES`): three kits, label unread and read, clean / spores / thorn / both before the dose, the check passing and failing. Each: the right line, once, first; then the exit's passage exactly as before; the card's own check with this playthrough's roll; infection cleared on a pass and unchanged on a fail; the kit spent; the rest of the state identical to the story without the change |
| The same group on the story before the correction | 54 of 58 fail (the screen said only the exit's passage) |
| `run_ch02_routes_qa.js`, new `feedback_…` scenarios | The same 48 in Chromium and Firefox through the kit's own USE ANTIDOTE button: the line is on the screen once, before the exit's passage; the game stands where the rules do; a reload repeats nothing |
| `editorial_revision.json` | 146 nodes (143 + the three unread kit nodes, under FR17); the flag `ch2_dosed_while_infected` is read at six more nodes; every dice check, item and card is still unchanged |
| `editorial_revision_routes.json` | 269 playthroughs (248 + the three kit nodes + 18 result lines that must come from the open kit, not from the inventory) |

No test uses a made-up state: every playthrough is a new game on a fixed seed with its own rolls.

**Not done on this branch.** The review starts are not rebuilt, and the chapter suites still pin the earlier storyboard commit and content. That belongs to the combined candidate (docs/124), where both are rebuilt once.

## 4. Results

Run on this branch, 2026-12-30. These are source and local browser checks. Nothing was checked on the published game.

**Content checks (Node), all pass:** import (valid, with the six allowed unreachable-fallback warnings) and `--verify`; story sync `verify` offline and its self-test; story import 111/111; story validation 195/195; routes v1 and v2 49/49; Chapter 1 art 261/261; Chapter 2 art 326/326 and routes; Chapter 3 453/453; Chapter 4 533/533; Chapter 5 270/270; Chapter 6 389/389 and inventory 233/233; Chapter 7 767/767; Chapter 8 291/291; Chapter 9 220/220; locked cards 13/13; death controls 45/45; presentation 33/33; assets 62/62; art layout 12/12; artifact policy 272/272; main menu 20/20; glyph ink; editorial revision 10/10; playthroughs 248/248.

**Lockstep against main:** 1,261 playthroughs, 79,678 steps, played in both builds side by side: no difference in state. Saves from main load.

**Browsers (Chromium and Firefox, muted):**

| Suite | Result |
|---|---|
| Chapter 1 routes | 154/154 |
| Chapter 2 routes | 346/346 |
| Chapter 3 | 248/248 |
| Chapter 4 and Form 27B-6 | 224/224 |
| Chapter 5 | 130/130 |
| Chapter 6 | 374/374 |
| Chapter 6 inventory | 166/166 |
| Chapter 7 | 1,260/1,260 |
| Chapter 8 | **1,219/1,220**, see below |
| Chapter 9, with the 6000 ms hold typed and skipped | 952/952 |
| End presentation | 130/130 |
| Death controls | 106/106 |
| Editorial: all 42 popups | 92/92 |
| Editorial: the final clock after each of the eleven ways from the lane, and endings C and D to the last line | 58/58 |
| Editorial: every changed line and card | 942/954, then the 12 repeated and passing, see below |

- **Chapter 8, one failure.** In Chromium, one of the eight chapter-title printer plays (`ch8-bridge-footway-around`) timed at 9.22 seconds; the check wants more than 9.6. The titles, their order and the programmed length (9.68 seconds) were correct, and the Mac was heavily loaded, so the likely cause is a stopwatch that started late. All 32 printer checks were then repeated in both browsers, one page at a time, and passed. The full Chapter 8 suite was not repeated.
- **Editorial lines, 12 failures.** All twelve were the antidote kits, six scenarios in each browser. The suite pressed the kits' hidden cards instead of READ LABEL and USE ANTIDOTE. The suite was corrected (`81a89a1`), the game was not, and the six scenarios pass in both browsers.

**The full gate was not run on this branch** (owner, 2026-12-30): the merged build is new, so it runs there once. Not covered here for that reason: the main menu, printer preload, locked cards in the browser, presentation capabilities in the browser, the Chapter 1 and 2 artwork suites, the general game and story browser suites, and the two layout labs.

## 5. The three popup bodies

Approved text only; no style, size or art changed. Chromium and Firefox measure the same (window text box, 1920 x 1080 stage):

| Popup | Before | After |
|---|---|---|
| FINAL OCCUPANCY (FR74) | 11 lines, runs past the panel | 6 lines, fits |
| FOLDED FOR CONVENIENCE (FR74) | 12 lines, runs past the panel | 7 lines, fits |
| PLEASE REMAIN DISPERSED (ED022) | 3 lines, fits | 4 lines, fits |

Screenshots of these, of every changed line and of the endings: branch `review/editorial-captures-20261230` (pictures only, never merged).

## 6. Dependencies and proposed order

Trial merges against the branches as pushed on 2026-12-30, in a throwaway index, writing no branch:

| This revision with | Conflicts |
|---|---|
| Storyboard artwork (`integration/final-release-art-20261230`, `ee9be301`) | Three QA scripts: `qa-ch3-reboot-candidate.mjs`, `qa-ch8.mjs`, `qa-smoke.mjs`. Every story file merges cleanly. |
| Game technical batch (`agent/final-release-save-integrity-20261230`, `506bbe62`) | None. |
| Game artwork (`agent/final-release-art-integration-20261230`, `4a5e5f14`) | 15 files. Eight are generated and are rebuilt, never merged by hand: the two content files, `story/canon.lock.json` and the five review-start files. Seven are validators that both branches re-pin: `validate_ch03`, `ch04_redesign`, `ch06`, `ch07`, `ch08`, `ch09` and `death_controls`. |

1. **Storyboard:** artwork, then this branch. Rebuild the editorial record (`editorial-record.mjs --build`), because the artwork also changes one pose in Chapter 3 and one picture in the death export. Rebuild the death export. Then publish.
2. **Game:** technical batch, then artwork, then this branch. Pull the published storyboard commit, import, rebuild `editorial_revision.json` and the review starts, and run the full gate once on the result.
3. `sync.js verify --online` needs the pinned commit on the public repository. `sync.js status` will report this pin as not published until the storyboard is merged.
4. Two storyboard branches number a record 162. The file names differ, so nothing collides; one could be renumbered at the merge.
