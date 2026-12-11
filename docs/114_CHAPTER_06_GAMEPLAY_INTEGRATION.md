# 114 — Chapter 6 (At Your Service) gameplay integration

**Date:** 2026-12-09 to 2026-12-10.
**Authorization:** the owner: implement the complete Chapter 6 gameplay integration on dedicated review branches, and stage the minimum canonical activation on a separate storyboard draft PR. **Not authorized:** merging either PR, publishing storyboard changes, deploying the public game. This is the review package.

**Branches:**
- Game `agent/ch06-gameplay-integration-20261209`, from `main` `fe2e9e6d38532b8d8ca27b351abe03548af1317c`.
- Storyboard `integration/ch06-gameplay-20261209`, from `main` `5e99640d0b7e5d069ea2ac1cc76aa1be495b1792` (the PR #91 merge). Its record is storyboard docs/156.
- The game pins the storyboard branch head `ca540c473bcf3f2095ebd748aaac6a894cad4606` (the last commit that changes `story/`; later storyboard commits are QA and docs only). At merge it is re-pinned to the storyboard merge commit (section 12), never to a review SHA.
- Content `d29c2668e460` (main) → **`f5fc47bc813f`** (version 257934460).

**Sources:** the merged canon. Narrative: storyboard PR #90, `story/chapters/chapter-06.draft.json` (170 nodes, start `ch6_arrival`). Artwork: PR #91 (merge `5e99640`): 76 approved records and 10 conditional Focus references, the binding plan `CH6_CANONICAL_BINDINGS_20261209.json` (11 state-binding decisions, 3 presentation exceptions, all approved as built), the installation manifest and the conditional-art proposal.

## 1. Owner rulings during the work (2026-12-09)

Asked mid-task, each with the recommended option chosen:

1. **Validation policy.** Chapter 6 cannot be walked exhaustively: 46 route-deciding flags and 18 hidden checks spread over independent, revisitable hub sections multiply into millions of states (1.8 million after 13 minutes from only 46 entry states, 30+ GB, still climbing; the story-import suite builds about 50 times). Ruling: Prologue–Chapter 5 are walked exactly as on main; Chapter 6 is a **witness chapter** (section 5).
2. **Silent gestures.** Chapter 6 authors six SHOW entries on narrative / Focus A nodes and one USE without a line in a dialogue node; each duplicates a card already on its node. Ruling: the engine accepts a SHOW or USE explicitly authored as `kind: action` with no `say` (no echo; the destination narrates it), and such a SHOW may be offered on narrative / Focus A nodes. No canon change.
3. **Middle dot.** The facilities sign BREAKFAST · LUNCHEON · DINNER: `·` draws as `-` (presentation-only glyph fallback, like the em dash, `>` and `/`).
4. **Popup copy.** The seven Chapter 6 death popups were authored `draft-review`; the owner approved the copy as authored. The storyboard branch sets them `owner-approved` (storyboard docs/156 section 2).

## 2. Storyboard activation branch (public; storyboard docs/156, draft PR)

| Commit | Change |
|---|---|
| `ad9fcaa` | Chapter 5 → 6 hand-off: each of the four surviving endings' BEGIN AGAIN becomes one `continue_to_chapter_06_<node>` CONTINUE (its own `ch5_exit_route` effect unchanged). Chapter 6 `notForGameplay` false. Death export 22 → 29 (earlier entries byte-identical). Recorded, undoable corrections keep the Chapter 5 removal proof and the Chapter 6 art narrative pin exact. QA pins. |
| `206739b` | `qa-ch5-browser`: the surviving endings are drawn as chapter exits. |
| `ca540c4` | Ruling 4: the seven popups `owner-approved`. |
| `f9fb214` | storyboard docs/156. |

## 3. Engine, importer and sync

| Change | Where |
|---|---|
| Ruling 2: `silentGesture` (a SHOW / USE with `kind: action` and no `say`): no echo; a dialogue node may author it without a line; a narrative / Focus A node may offer it as a SHOW. A spoken SHOW off a dialogue node, a SHOW there with a line, an implicit-kind SHOW there, and a spoken USE without its line are still refused (validator mutants narrowed, not removed; accepted cases added). | `game/js/rules.js`, `game/qa/validate_story.js` |
| Ruling 3: `·` → `-`. Only `ch6_arrival` uses it (validate_ch06 pins the scope). | `game/js/glyph-fallback.js` |
| Ruling 1: `witnessChapters` (section 5). | `game/js/rules.js`, `tools/story-import/import.js`, `tools/story-import/ch06-arrival-profiles.json` |
| An approved death picture whose canonical selection only names its storyboard source (the Chapter 6 records carry `selectedSource` = the review PNG) has no production path in this game: pending integration, bound by the game's provenance like Chapter 5's. Integrated / reused art, an `assetPath`, or a selection in this game stay strict. | `tools/story-sync/sync.js` |

## 4. Art

The 76 approved records are installed byte for byte from the registered storyboard selections at storyboard `main` `5e99640` (the PR #91 merge; the integration branch does not change them) and bound pending integration by `art/catering.provenance.json` (`story/runtime-settings.json` `pendingArtBindings`), exactly as Chapter 5 was before its reconciliation. Each file equals the installation-manifest SHA-256, the storyboard preview, the first SHA-256 its canonical notes name, and its review source bytes at the recorded source commit, at its native size:
- 18 scenes and 26 scene states, 314×206 opaque (exact 4× on screen);
- 6 binary-alpha portrait foregrounds (alpha only 0 / 255, no hidden colour) and 6 independently authored conversation backgrounds, 564×278 (1×);
- 13 Focus A, 564×278 (1×);
- 7 fatality aftermaths, 314×206 (exact 2× in the death popup).

The canonical node-level selections (the 26 states with the binding plan's 11 extended decisions and 3 presentation exceptions: the CLOSED-sign restroom default, C06b–d unbound, the D05 reuse) are imported as authored; none is re-decided here.

**Conditional Focus art** (`art/catering.conditional-art.json`, game-owned, as Chapter 4's): the 10 approved references copied byte for byte; the states are exactly the storyboard proposal (validate_ch06 pins its hash). Seven are bound: the washer on standby, the pressure cabinet with the handle installed and on handwasher priority, the reception machine registering 1, 2 and 4, the printed delivery terminal. The three six-second-dinner alternates (expanded, slumped, deflated) stay installed, verified and **unbound**, as PR #91 resolved (O-2): `ch6_food_dinner_focus` is reachable only before the demonstration ends, and those states show in the main scene through `dinner_expanded`, `dinner_slumped` and `dinner_deflated`.

**Cast:** 15 display names (`story/runtime-settings.json`). The six portrait speakers use their canonical portrait titles: CATERING SUPERVISOR, RESTROOM ATTENDANT, DINER, BEVERAGE REPRESENTATIVE, FOOD PRESENTER, DIGESTIVE DEMONSTRATOR. The nine voice-only speakers use the words the text uses for them: RECORDING (`ch6_recording`, `ch6_banquet_recording`, `ch6_dinner_recording`, `ch6_cooking_recording`, `ch6_scullery_recording`, `ch6_dispatch_recording`; the Chapter 5 precedent `park_recording`), HANDWASHER, ANALYSER ("The analyser rotates it slowly"), ATTENDANT ("You show the attendant your temporary staff pass"). For the owner's sign-off.

**Hash receipt:** `docs/114_ch06_art_hash_receipt.tsv`: all 86 installed files re-hashed (SHA-256, git blob, size, native dimensions) and matched to their provenance and review source: 86/86.

## 5. What the Chapter 6 validation proves, and what it does not (ruling 1)

- **Prologue–Chapter 5:** exactly the proof of game main. A second barrier (`liveBarrier` `chapter-06`) keeps Chapter 6's reads out of their keys; their walk reaches 152,437 states, the same as main.
- **Chapter 6 entries:** every genuine state the walk carries in (36) plus ten arrival profiles (`ch06-arrival-profiles.json`): the five arrivals (four routes, the service road launched and walked), each itemless and with the full kit of the 16 earlier items Chapter 6 reads, laid over a genuine entry of its Chapter 5 route.
- **Witnessed:** a coarse-key walk of genuine states (the node, opener, held items and marks, once-cards spent there, and only the flags and checks that node reads), 60 seeded real playthroughs per entry whose states seed a second round, and targeted rounds for anything still unwitnessed (adding the flags its conditions read). Every Chapter 6 node, card, SHOW / USE entry, check outcome (pass and fail), text variant and conditional run, scene state, conditional Focus state and ending is reached in a genuine state; anything not witnessed would be an error (a merge can hide an observation, never invent one). 17,110 Chapter 6 states; the whole import takes about 70 s.
- **Proved statically** (sound over every reachable state, conditions never assumed to hold): no dead end (every nonterminal node offers an always-open card, or a `flag F` / `notFlag F` pair); an ending is always reachable (from every node such cards lead to an ending; a back card through every opener it can have).
- **Not proven:** every combination of flags, items and check outcomes in Chapter 6. The coarse merge does not visit every combination; for the combinations it skips, the static proofs, not the walk, guarantee no dead end and an ending.
- The engine harness (`validate_story.js`, witness group) proves the witness walk observes exactly what the exact walk observes on the fixture, and that its proofs and its error reporting refuse what they should.

## 6. Chapter 5 → 6 and Form 27B-6

- The four surviving Chapter 5 endings each offer one CONTINUE into `ch6_arrival`; inventory, item marks, flags, checks and seed are carried unchanged. The opening shows exactly that route's (or, on the service road, that approach's) arrival paragraph once and the shared opening once. The twelve fatal Chapter 5 endings keep BEGIN AGAIN.
- Chapter 6's four surviving departures (`public_walkway`, `exhibition_side`, `staff_passage`, `dispatch_road`) record `ch6_exit_route` and keep BEGIN AGAIN: no Chapter 7 destination is invented.
- Form 27B-6 plays once at the boundary: seven encountered chapters, `06 AT YOUR SERVICE` typed on the joined second sheet, the selected 9.68 s timing; never after a reload, RETRY or CHECKPOINT. The printer itself is unchanged.

## 7. Chapters 0–5 unchanged

`validate_ch06.js` compares this build with game main's: Prologue and Chapters 1–4 identical node for node; in Chapter 5 only the four surviving endings changed, each exactly one BEGIN AGAIN → one CONTINUE with narration and effects unchanged; every earlier asset (scenes, states, portraits, Focus, conditional art), the items, the earlier cast and initial flags unchanged.

## 8. Saves

All 81 review-start saves written by game main `fe2e9e6` (`game/qa/fixtures/ch06_save_compat/`) migrate into this build at the same node with their inventory, item marks, flags and checks.

## 9. QA

**Full local run:** `node tools/ci/run-local-qa.js full` (every step of `.github/workflows/qa.yml`, Chromium + Firefox, macOS, Node 20.20.2), at `6b6fb09`, kept awake (`caffeinate`). No paid CI was used. **37 of 42 steps passed.** The five failures were QA pins this integration had not yet moved; each fix is test-only (`48dc6bb`) and each suite was rerun on its own:

| Step | Result |
|---|---|
| Generated story up to date / projection of `ca540c4` / re-projection from GitHub / drift / sync self-test / glyph table | pass (content `f5fc47bc813f`) |
| Routes v1 / v2; rules (engine, fixtures, mutants, witness harness) | 49/49, 49/49, **191/191** |
| Story import acceptance | 98/107 in the run → **108/108** after the pin moves (1,978 s; 54 distinct builds) |
| Chapter 1 / 2 / 3 art and routes, Chapter 4 redesign, **Chapter 5** | 261, 326, 157, 453, 533, **270/270** |
| **Chapter 6 (`validate_ch06.js`, new)** | **363/363** (intake 80, conditional 13, registry 6, build 93, narrative 5, earlier 10, bridge 27, engine 29, deaths 16, walk 2, saves 82) |
| Locked cards, main menu, death controls, presentation capabilities, assets, CI artifact policy | 13, 20, 45, 33, 62, 189 |
| Assets in the browser, House branch, Chapter 1 art, death controls | 100, 154, 164, 106 |
| Chapter 2 art, Biology Park routes, Chapter 3 | 224, 346, 248 |
| Chapter 4 + Form 27B-6, printer preload, locked cards, main menu | 224, 60, 147, 64 |
| Imported story in the browser | 132/136 → **140/140** (a Chapter 5 ending now hands off into Chapter 6; BEGIN AGAIN is checked on a Chapter 6 departure) |
| Rest Assured death presentation | → **130/130** (canonical entries 22 → 29) |
| Chapter 5 in the game | crashed on the new `ch5-end-*` starts → **130/130** (they are Chapter 6's) |
| **Chapter 6 in the game (`run_ch06_qa.js`, new)** | **340/340** (printer 30, art 208, glyph 2, no-replay 6, gestures 52, departures 8, fatal 28, coverage 4, console 2) |
| Presentation capabilities, polish lab, layout lab | 28, 143, pass (only the 8 known failures) |
| M2 reception (`run_qa.js`) | 520/528 → **528/528**: the static guard admits the Chapter 6 provenance by hash; Firefox 235/242 in the run was the issue #42 race (242/242 in the rerun) |

**Baseline (untouched main `fe2e9e6`, the same day, same Mac):** every step passed except the M2 Firefox race (234/242, issue #42). Its Chapter 4 + printer and printer-preload suites first failed after the Mac slept overnight and passed on an awake rerun (224/224, 60/60).

**Content-job time:** the Chapter 6 witness walk adds about 30 s to each import; story import took 1,978 s and the whole content job about 36 minutes locally. `qa.yml`'s content job limit moves 45 → 75 minutes (no check skipped or weakened).

**Storyboard:** every storyboard-review step passes locally (storyboard docs/156 section 5).

**Negative controls:** a one-byte change to an installed Chapter 6 PNG fails `validate_ch06`; the witness harness refuses a dead-end node, a node that cannot finish and an unwitnessed card; the narrowed gesture mutants refuse a spoken USE without its line and a SHOW off a dialogue node that carries a line or is spoken.

**Review captures** (orphan branch `review/ch06-gameplay-captures-20261210`, `0604fbc`; README index; never merge): the printer at all five boundaries, the five openings, every scene default and state at 4×, every Focus A and conditional Focus state at 1×, all six conversations at 1×, the silent gestures, the seven death vignettes at 2× and popups, the four departures. Crops are lossless PNG exactly as displayed and were pixel-compared with the approved PNGs in the same run (0 differing pixels).

## 10. Open items for the owner

1. **Cast names** (section 4): 6 portrait titles and 9 voices (RECORDING ×6, HANDWASHER, ANALYSER, ATTENDANT), for sign-off.
2. **Run paragraphs.** The engine joins consecutive runs into one paragraph unless the authored text starts a new one (docs/72 section 2.3). Chapter 6's arrival sentence therefore opens the first shared paragraph ("…You decide against it. The smell reaches you before the building does."), as Chapter 5's endings already join their runs. No change was made; if separate paragraphs are wanted, it is a storyboard text change (a newline in the arrival runs) or an engine change for all chapters.
3. **Review starts from the full-kit profile.** Nine gesture starts (the staff pass at the backstage passage, delivery intake and dispatch loading; the examiner badge at the restroom cloth; the photo and ring at the reception machine; the Acting Director badge and seed canister at the food presenter; the property bits at the analyser) need an item no review playthrough carries. They stand on the walk's full-kit arrival profile (a genuine Chapter 6 entry with the kit laid over it) and say so in their group; every other start is a pure playthrough.
4. **Entrance default.** The entrance base frame is installed and verified but never on screen: its three narrative nodes always show the extended tray (the storyboard binding plan records this).
5. **Stale storyboard note.** The seven Chapter 6 death records' notes still say "Chapter 6 stays notForGameplay, so the death-popup export does not list it yet" (generated by the art-integration tool). Left unchanged as the minimum canonical change; the reconciliation rewrites them. **Resolved** in section 14 (storyboard PR #93).

## 11. Reviewing

1. Serve the repository root: `python3 -m http.server`.
2. Open `/tools/review/index.html` (development only).
3. The Chapter 6 groups: the five Chapter 5 endings (press CONTINUE for the printer and that arrival); every Focus A node; each speaker's first conversation; every scene state and conditional Focus state where it shows; every silent SHOW / USE; each of the seven deaths; the four departures. Regenerate after any content change: `node tools/review/build-review-starts.js` (Chapter 6: `tools/review/build-review-starts-ch06.js`).

## 12. Merge and reconciliation (after the owner's approval)

1. Merge the storyboard PR (normal merge).
2. Re-pin the game to that merge commit (`sync.js pull --rev <merge>`; content hash unchanged), regenerate nothing else, run the content QA.
3. Merge the game PR (normal merge).
4. Reconciliation, as for Chapters 4 and 5 (docs/107 section 11, docs/109 section 10): storyboard step A (`assetPath` = `suggestedFilename` for the 76 records), death export, then `sync.js publish` from the merged game commit → `integrated`; re-pin the game, drop the pending binding.

## 13. Re-pin to the merged storyboard (2026-12-10)

**Authorization:** Gameplay PMO acceptance on PR #44 (2026-12-10): merge storyboard #92, re-pin to its merge, run the final checks, then merge #44 normally if the re-pin is mechanical.

- Storyboard #92 merged as `af6aeb92120f272a6984c52e69a2c964ff589cc1` (parents `5e99640` + `f9fb214`; its tree equals the reviewed head `f9fb214`).
- `cc66934`: `node tools/story-sync/sync.js pull --rev af6aeb92120f272a6984c52e69a2c964ff589cc1` (from GitHub). Revision stamps only (`story/canon.lock.json`, the death runtime's header / revision); no `story/` file, generated story, review start, art or engine change. `validate_ch04_redesign`'s projection pin moves to the merge.
- Content **`f5fc47bc813f`** (version 257934460), unchanged; `import.js --verify`, `sync.js verify` and `verify --online` pass.
- Final checks on `cc66934`: the content job (every `qa.yml` content step) **23/23**, including story import (2,055 s), Chapter 4 533/533, Chapter 5 270/270, Chapter 6 363/363 (all 81 main saves migrate); the Chapter 6 browser suite **340/340** (Form 27B-6 at all five boundaries, the five arrival variants, the seven fatal popups, the four departures); the art hash receipt 86/86; no existing art file modified or removed since main.

## 14. Artwork reconciliation (2026-12-10)

**Authorization:** Gameplay PMO acceptance on PR #44: after the normal merge of #44, a mechanical artwork reconciliation in separately tracked PRs (storyboard production paths for the 76 records, death export, note cleanup, then the game re-pin that removes the temporary binding), verifying approved bytes, status changes, the conditional Focus references and both repo pins after each merge. **Not authorized:** deploying the public game.

- Game PR #44 merged normally as `679f889f26466ed5719f3f570d9c985e7550af66` (parents `fe2e9e6` + `6ab10bd`); its main QA run passed.
- Storyboard PR #93 (`integration/ch06-art-reconciliation-20261210`, storyboard docs/156 section 7) merged normally as `a89eb9ba3e0be331605c9abb1a22a23346202f56` (parents `af6aeb9` + `cae760a`; its tree equals the reviewed head). Step A gave the 76 records `assetPath` = `suggestedFilename` and the seven death records' `selectedSource` the game file; `sync.js publish --storyboard` from game `main` `679f889` marked them `integrated` and wrote `story/game-integration.json` (game main `679f889`: 400 images, 30 conditional references); the death export carries `integrated`; the seven stale notes (section 10, item 5) were replaced. The storyboard Pages publish of `a89eb9b` succeeded.
- This branch (`agent/ch06-art-reconciliation-20261210`, from `679f889`): `node tools/story-sync/sync.js pull --rev a89eb9ba3e0be331605c9abb1a22a23346202f56`; `pendingArtBindings` removed from `story/runtime-settings.json`; `art/catering.provenance.json` records the reconciliation (`RECONCILED …`, as Chapters 4 and 5); the story re-imported.
- **What changed in the projection**, checked record by record against `679f889`: exactly the 76 Chapter 6 records go from `approved` / `assetPath: null` to `integrated` at their `suggestedFilename` (18 scenes, 6 poses, 6 conversation backgrounds, 13 Focus A, 7 deaths, and the 26 states inside 13 scenes), with their notes replaced. Each record's first noted SHA-256 is unchanged and equals the installed file. No other record changed. The seven death popups changed `artStatus` / `binding` only; text, rules and art bytes are identical.
- **Build:** content **`f5fc47bc813f`** (version 257934460), unchanged; the story object is identical. The 69 Chapter 6 story images are now `integrated` with no binding; the seven death screens left `build.art` (the death runtime shows them, as for Chapters 1, 2, 4 and 5); build sources 15 → 14 (the provenance file is no longer one). No PNG was added, removed or modified; the 10 conditional Focus references and their seven bound states are unchanged (three still unbound).
- **QA pins moved to the reconciled state** (no check weakened, each now asserts the reconciled form): `validate_ch06` (intake integrated at path; no pending binding; lock = `a89eb9b`; build unbound; deaths integrated, out of `build.art`), `validate_story_import` (14 sources; 69 integrated, nothing bound, no death screen in `build.art`; the 28-image Prologue partition excludes Chapter 6 as it excludes every other chapter, and the integrated total adds its 69), `validate_ch05` and `validate_ch03` (no pending binding; the Chapter 6 provenance is reconciled), `qa-sync` (Chapter 6 deaths integrated, unbound, with a SHA-256), `validate_ch04_redesign` (projection pin → `a89eb9b`).
- **Checks on this branch:** the content job (every `qa.yml` content step) **23/23**, including story import 108/108 (1,967 s), Chapter 3 453/453, Chapter 4 533/533, Chapter 5 270/270, Chapter 6 363/363 (all 81 main saves migrate), the story-sync self-test 33/33 and the drift report (in sync with `a89eb9b`); the Chapter 6 browser suite **340/340**; the art hash receipt 86/86; no PNG changed. The first content run failed one story-import check (the 28-image Prologue partition counted Chapter 6's newly integrated images); it was corrected as above and the whole job rerun.
- **Pins after this PR merges:** game `story/canon.lock.json` → storyboard `a89eb9b`; storyboard `story/game-integration.json` → game `main` `679f889` (the commit it was published from; this PR changes no image, so no republish is needed). The public game is not deployed.
