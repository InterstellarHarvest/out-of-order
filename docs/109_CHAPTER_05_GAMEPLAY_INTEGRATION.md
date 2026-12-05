# 109 — Chapter 5 (Park Security) gameplay integration

**Date:** 2026-12-04 to 2026-12-05.
**Authorization:** Nate: integrate the approved Chapter 5 on dedicated review branches. **Not authorized:** merge or deploy. This is the review package.

**Branches:**
- Game `agent/ch05-gameplay-integration-20261204`, from `main` `832c6af760100b37f61143cf6592036252de8df1`.
- Storyboard `integration/ch05-gameplay-20261204`, from `main` `8beb057000abe11f890fa5843c1e08ed1259dbf8`. This follows the Chapter 4 precedent (storyboard docs/154, PR #46); its record is storyboard docs/155.
- The game pins the storyboard branch head `ed029eb28d38ffc72ea4f1f50a2f3473aefd7e5f` (storyboard draft PR #87). At merge it is re-pinned to the storyboard merge commit (section 10).
- Content hash `a1b6b0d1e3cf` (main `9da6439f87df`).

**Sources:** the approved Chapter 5 release, storyboard PR #84 (merge `0f9fe0e`): `story/chapters/chapter-05.draft.json` (start `ch5_park_edge`), the B27/B30 selections, B31 boathouse timing and the B32 final visual audit (83 art records, 66 distinct PNGs, 17 intentional reuses).

## 1. Nate's rulings during the work (2026-12-04)

Each was asked mid-task when it could not be decided from the approved sources; all four answers were the recommended option, plus one follow-up.

1. **State-walk validation: barrier + profiles.** The importer's exhaustive whole-game walk cannot include Chapter 5 exactly: Chapter 5 alone costs up to ~49,000 states for one entry (the storyboard's full-kit profile), and the real game carries thousands of distinct combinations of earlier items and Prologue property choices into it (section 5). Ruling: Prologue–Chapter 4 are walked exactly as before; Chapter 5 is walked exhaustively from every genuine state that walk carries into it plus the storyboard's eight owner-approved acceptance profiles, each laid over a genuine entry of its Chapter 4 exit. What this does not prove is reported in section 5.
2. **Six never-available cards and two never-shown runs removed on the storyboard.** The game's validator found Chapter 5 content no route can show (storyboard docs/155 section 3). Removed with a preserved structural proof; player cards 300 → 294.
3. **`>` and `/`**, which no approved bitmap face has, draw as `-` (presentation only, like the em-dash fallback). Canonical text unchanged; no font art changed.
4. **`SHOUT "SIT!".`** (a spoken card that quotes its own words) is drawn exactly as authored; every other spoken card keeps its automatic quotation marks.
5. **`ch5_rest_lens`** set its own flag on arrival, so the approved first-look description could never show (the game applies arrival effects before choosing the text variant, docs/72). The flag-set moves onto the node's nine outgoing choices; no words change.

## 2. Storyboard integration branch (public; storyboard docs/155)

| Commit | Change |
|---|---|
| `2f1627a` | Chapter 4 → 5 hand-off: each park exit's BEGIN AGAIN becomes one `continue_to_chapter_05_<exit>` CONTINUE (its own `ch4_exit_route` effect unchanged). Chapter 5 `notForGameplay` false. The 83 approved Chapter 5 art records' notes cite their approved selection (source commit, path, SHA-256; they still carried the pre-selection "not generated" demand note); the 12 death screens' `suggestedFilename` → `art/deaths/`. Death export regenerated (10 earlier entries byte-identical, 12 added). QA pins. |
| `f1665fa` | `ch5_bin_inspect`: its four `{if, text}` entries become `{desc, if}` runs, words and conditions identical (Chapter 5's own convention; as variants only the first could ever show). |
| `e36ab5e` | Ruling 2: the six cards and two runs removed; `qa-ch5-unreachable-removal.mjs` (storyboard CI) rebuilds the pre-removal chapter byte for byte from the recorded removals, proves each removed element structurally unreachable, and proves nothing else changed. |
| `c8654d0` | Ruling 5: the `ch5_rest_lens` flag move, recorded and proved by the same check. |
| `ed029eb` | storyboard docs/155. |

## 3. Engine and importer

| Change | Where |
|---|---|
| A SHOW explicitly authored as an action gesture may have no `say`: nothing is echoed (the destination narrates it). A spoken SHOW and every USE still need their line (two new mutants). | `game/js/rules.js` |
| A spoken card that quotes its own words passes validation (quotes paired around words, no brackets, never in a dialogue node) and is drawn as authored. | `rules.js`, `stage.js` |
| Glyph fallback `>` and `/` → `-`. Only four Chapter 5 nodes use either character (validate_ch05 pins the scope). | `game/js/glyph-fallback.js` |
| The printer does not print a trailing "(provisional title)" note, as it does not print "[working title]" (ruling of 2026-11-26): the row reads PARK SECURITY. | `game/js/chapter-transition.js` |
| `liveBarrier` + `barrierEntries` (ruling 1). | `rules.js`, `tools/story-import/import.js` |
| `barrierStop` (QA only): the Chapter 1 art mutants walk Prologue–Chapter 4 exactly as before. | `rules.js`, `validate_ch01_art.js` |
| **Fix found by the browser suite:** the death popup used only its own dash fallback, not the shared typographic one. Chapter 5's first popup title, `DON’T WHIZ ON THE ELECTRIC FENCE!`, threw "No glyph for ’" and the popup never opened (RETRY / CHECKPOINT unreachable). It now also uses `js/glyph-fallback.js`; validate_ch05 checks every popup's copy (all chapters) is drawable. | `game/js/end-presentation.js` |
| **Walk speed-up (exact):** a free INSPECT / READ whose only result is a mark nothing tests is not stepped: it would step into a state with exactly the current key, which the walk merges and never processes. Identical errors, observations, usage and state counts on game main's story (74,914 states, 27.7 s → 10.3 s) and on every validate_story fixture and mutant (new harness check). The six-chapter import: about 90 s → 38 s. | `rules.js`, `validate_story.js` |

## 4. Art

The 83 records are installed byte for byte from the registered storyboard selections (`2f1627a`), bound pending integration by `art/security_park.provenance.json` (`story/runtime-settings.json` `pendingArtBindings`), exactly as Chapter 4 was before its reconciliation. Each file equals its preview SHA-256, the first SHA-256 its canonical notes name and the git blob at its immutable review source commit, at its native size: 56 scenes and 1 scene state 314×206 (shown at exact 4×), 2 portraits and 2 conversation backgrounds 564×278, 5 slots 96×96, 5 inspections 565×451, 12 death vignettes 314×206 (exact 2× in the popup). The 17 reused scene records have their own `suggestedFilename`, so each is installed at its own path with exactly its anchor's bytes. Twelve scenes are opaque indexed PNGs (approved bytes; no re-encode).

**B31:** the collapse aftermath is a canonical node-selected state at `ch5_boathouse_collapse_aftermath` only; the far landing and the impact node show the intact cubicle; the impact's CONTINUE leads to the aftermath node. No game-owned beat state is needed.

**Status:** every record stays `approved` (or `reused`) with `assetPath` null until the post-merge reconciliation (section 10).

## 5. What the Chapter 5 walk proves, and what it does not (ruling 1)

- **Prologue–Chapter 4:** exactly the proof of game main (the barrier keeps Chapter 5's reads out of their liveness).
- **Chapter 5:** every state reachable from 26 entries is walked exhaustively: the 18 genuine states the exact walk carries in, and the 8 acceptance profiles (itemless; stored-all full kit; the four stored-three retained items; stapler consumed earlier; donated notice). Every Chapter 5 node, card, SHOW / USE entry, check outcome, text variant and run, scene state, fatal ending and surviving ending is reached; no state reached has a dead end or cannot finish. The whole story: 152,437 states, 36 endings, in about 90 seconds.
- **Not exhaustively proven:** Chapter 5 states reachable only from item / property combinations outside those 26 entries. At the Chapter 4 entry alone the real game carries 480 distinct combinations of the dimensions Chapter 5 reads; the walk does not visit every one of them through Chapter 5. This is **not** an exhaustive proof of every possible whole-game inventory combination.

## 6. Chapter 4 → 5

- The three park exits each offer one CONTINUE into `ch5_park_edge`; inventory, item marks, flags, checks and seed are carried unchanged and `ch4_exit_route` is kept. No fatal ending leaves Chapter 4.
- The opening shows exactly that route's arrival paragraph and the shared paragraphs once (the engine shows the first matching variant). Its unconditional fallback is unreachable in play (reported as an allowed fallback).
- Form 27B-6 plays once at the boundary: six encountered chapters, PARK SECURITY typed on the joined second sheet, the selected 9.68 s timing. Never after a reload, RETRY or CHECKPOINT.

## 7. QA

Run: `node tools/ci/run-local-qa.js full` (every step of `.github/workflows/qa.yml`, Chromium + Firefox, macOS, Node 20.20.2) at `e25d385`. No paid CI was used. 30 of 33 steps passed. The three failures were QA pins this integration had not yet moved; each fix is test-only, and each suite was rerun on its own afterwards:

| Step | Result |
|---|---|
| Generated story up to date / projection of `ed029eb` / re-projection online / drift / sync self-test / glyph table | pass (content `a1b6b0d1e3cf`) |
| Routes v1 / v2, rules (engine, fixtures, mutants; carry-free equivalence + free-action skip harness) | 49/49, 49/49, 181/181 |
| Story import acceptance | pass, 1,042 s (54 distinct builds; main took 573 s; the content job stays under its 45-minute limit) |
| Chapter 1 / 2 / 3 art and routes, Chapter 4 redesign | 261/261, 326/326, 157/157, 453/453, 533/533 |
| **Chapter 5 (`validate_ch05.js`, new)** | **269/269** (intake 89, registry 6, build 76, narrative 8, bridge 17, engine 5, deaths 27, walk 3, saves 38) |
| Death controls, presentation capabilities, assets, CI artifact policy | 45/45, 33/33, 62/62, 158/158 |
| Assets in the browser, House branch, Chapter 1 art, death controls | 100/100, 154/154, 164/164, 102/102 |
| Chapter 2 art, Biology Park routes, Chapter 3 | 224/224, 346/346, 248/248 |
| Chapter 4 + Form 27B-6 | 224/224 |
| **Chapter 5 in the game (`run_ch05_qa.js`, new)** | **130/130**, Chromium + Firefox |
| Presentation capabilities in the game, polish lab, layout lab | 28/28, 143/143, pass (only the 8 known failures) |
| Imported story in the browser | 128/132 in the run → **136/136** after the pin move: a Chapter 4 park exit now offers one CONTINUE into Chapter 5 (it asserted BEGIN AGAIN "until Chapter 5 exists"); the BEGIN AGAIN restart is checked on a Chapter 5 surviving ending instead (real playthrough) |
| Rest Assured death presentation | 125/126 → **126/126**: canonical entries 10 → 22 |
| M2 reception (`run_qa.js`) | 520/528 → **528/528**: its static guard now admits `art/security_park.provenance.json` (as for Chapter 4). In the full run Firefox was 235/242, the known historical baseline (untouched main scored 235/242 the same day, docs/108 section 12); in the rerun 242/242 |

**Baseline (untouched main `832c6af`, the same day, same Mac):** 32/33; the only failure was the M2 Firefox baseline (235/242).

Storyboard: every storyboard-review step passes locally (docs/155 section 5).

**Hash receipt:** `docs/109_ch05_art_hash_receipt.tsv`: all 83 installed files re-hashed: SHA-256, git blob and size equal the provenance and the storyboard preview at `ed029eb` (66 distinct images).

**Captures** (`docs/109_captures/`, from `run_ch05_qa.js`): the printer at the Chapter 4 → 5 boundary (01), the service-gate opening (02), the B31 aftermath (06), the first death popup with its 2× vignette and fallback apostrophe (07), the restroom plate (`->` as `--`) with the restored first-look text (09), the fence switch (`RUN / STOP` as `RUN - STOP`) (10), the `SHOUT "SIT!".` card (11), the scrolled inventory (13).

## 8. Reviewing

1. Serve the repository root: `python3 -m http.server`.
2. Open `/tools/review/index.html` (development only).
3. Each button loads a real playthrough standing one decision before (81 starts; real rules, real dice, nothing invented):
   - each of the three Chapter 4 park exits: press CONTINUE for the Form 27B-6 printer and that route's Chapter 5 opening;
   - 24 Chapter 5 moments: the squirrels, the paper-hat crossing, the representative (SHOW the badge from the inventory for the silent gesture), demonstration mode, the restroom sensor plate (`->`), the keeper and the cloth, the mechanical dog (`SHOUT "SIT!".`), the Public Protector, the park map, the lake boat, the boathook, the boathouse impact then CONTINUE for the B31 aftermath, the teaspoon, the bin on return, the property station, the fence switch (`RUN / STOP`), the foam control hut, the cartridge, the dispatch yard, the walkway boathook stop, the cordon, the quiet garden, the evacuation apron, and seven or more items carried (inventory scrolling);
   - each of the twelve deaths, from a playthrough whose real roll is fatal there;
   - the four surviving endings (the service road both launched and walked).
4. Regenerate the starts after any content change: `node tools/review/build-review-starts.js`.

## 9. Presentation decisions: Nate's rulings (2026-12-05)

Nate's Gameplay PMO approved all five presentation decisions left open at the review gate. Each is recorded as implemented; none changes the approved narrative or artwork, and no code or content changed for them.

1. **Display names approved** exactly as listed, for the 16 Chapter 5 voices (role names, chosen as for Chapter 4's 21): REPRESENTATIVE, PARK KEEPER, RECORDING, VISITOR, OLD MAN, HANDLER, ANNOUNCER, HIRED ACTOR, TECHNICIAN, SECOND TECHNICIAN, PUBLIC PROTECTOR, PASS READER, OCCUPANT (`park_clock_maintainer`; the text never says "clock"), DEMONSTRATOR, MECHANIC, DISPATCH WORKER.
2. **Printer row kept:** Form 27B-6 prints PARK SECURITY, with the "(provisional title)" annotation omitted (as "[working title]" was); the in-game draft stamp keeps the full provisional title.
3. **Silent SHOW kept:** the three contextual SHOWs of the examiner badge echo nothing, because the destination narrates the act ("You show the badge."). No dialogue is added. The separate approved card `show_badge` keeps its own echo.
4. **Reuses kept:** the 17 byte-identical scene reuses stay installed at their canonical individual paths (their own `suggestedFilename`), duplicating their anchors' bytes.
5. **Fence glyphs kept:** with the approved `-` fallback (ruling 3, section 1), the fence signage reads `PERIMETER MOTOR - RUN - STOP.`

**Not done by instruction:** locked REQUIRES / NOT IN INVENTORY cards (game issue #29); the final chapter title; any new art; Chapter 6.

## 10. Merge and reconciliation (after Nate's approval)

1. Merge storyboard PR (normal merge).
2. Re-pin the game to that merge commit (`sync.js pull --rev <sha>`; content hash unchanged), run the content QA.
3. Merge the game PR (normal merge).
4. Reconciliation as for Chapter 4 (docs/107 section 11): storyboard step A (`assetPath` = `suggestedFilename` for the 83 records), death export regenerated, then `sync.js publish` from the merged game commit → `integrated` / `reused`; re-pin the game, drop the pending binding.

## 11. Merge and integration-status reconciliation (2026-12-05)

**Authorization:** Nate's Gameplay PMO, 2026-12-05: merge, re-pin, reconcile, verify. No public game deployment. Normal merges only; nothing squashed, rebased, force-pushed or deleted. On Nate's instruction the merges relied on the local QA rather than waiting for GitHub PR CI (the docs/108 #33/#34 practice was not followed).

### 11.1 Merges
- **Storyboard #87** → storyboard `main` `65649e11f9a2384ca9caed7ac3c31fc4cf2f5ee8`, a normal merge locked to the approved head `ed029eb`, with the same tree. Pages run 47565267238: success; the live site matched `main` byte for byte.
- **Game #35** was re-pinned to `65649e1` (`4b60b2f`; revision stamps only; content `a1b6b0d1e3cf` unchanged; local content QA 20/20 steps) and merged as game `main` **`1e6d5d207ce74c43c2e8e8fb4bf24dd0d12fb78d`**, locked to `4b60b2f`, with the same tree. Main push QA run 47567677802: content success; browsers skipped by policy on a push. The PR's own CI never completed: the run on `8b12cb4` was cancelled when the re-pin was pushed, and the `4b60b2f` run was skipped because the PR was still a draft at push time.

### 11.2 Storyboard reconciliation (#88, branch `integration/ch05-art-reconciliation-20261205`; storyboard docs/155 section 6)
Step A (`assetPath` = `suggestedFilename` for the 83 records; previews out of `pending-integration/`), the death export, `selectedSource` for the twelve popups, then **`sync.js publish` from merged game `main` `1e6d5d2`**: 66 records `integrated`, the 17 intentional reuses stay `reused`. Every one of the 83 is shown in play: 56 node-selected scenes (the walk reaches every node), the B31 state, 2 poses and 2 conversation backgrounds, 5 item slots and 5 views, and the 12 popups. QA pins: approved with no path, or integrated with proof from `game-integration.json`. Merged as storyboard `main` **`290721f4de57695a0f134e3aba63b3becfd98f8e`** (normal merge, same tree as `77cba44`). The PR CI's first run timed out in `qa-ch5-browser` waiting for the page to load (60 s, before any assertion; 28/28 locally on the same commit); a rerun of the failed job passed. Pages run 47568969127: success; the live site serves the moved previews at the approved SHA-256, and the old `pending-integration` copies are gone.

### 11.3 Game re-pin (this branch, `agent/ch05-art-reconciliation-20261205`)
- Re-pin storyboard `main` `290721f`. `pendingArtBindings` is removed (none remain), and `art/security_park.provenance.json` records RECONCILED.
- Content `a1b6b0d1e3cf` is unchanged, and the `story` object is identical to `main`. The only build changes:
  - the 71 story-art entries lose `binding` (same paths, same bytes);
  - 54 of them change `approved` → `integrated`; the 17 reuses stay `reused`;
  - the 12 death screens leave `build.art` and reach the popup through the death runtime from their canonical path, as in Chapters 1, 2 and 4.
- QA pins move to the reconciled state; nothing was loosened:
  - `validate_ch05`: 270 checks.
  - `validate_story_import`: 12 sources; nothing bound. The Chapter 5 images are excluded from the Prologue count and added to the integrated total.
  - `validate_ch03`, `qa-sync`, `validate_ch04_redesign`.
- Verified locally: content QA (every step; story import rerun after its two count pins), Chapter 5 in the browser 130/130, death controls 102/102, end presentation 126/126, `sync.js verify --online` and `status` (in sync with storyboard `main`).
