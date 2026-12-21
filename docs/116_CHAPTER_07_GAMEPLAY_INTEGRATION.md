# 116 — Chapter 7 (Going Nowhere) gameplay integration

**Date:** 2026-12-19 to 2026-12-20.

**Authorization:** owner, 2026-12-19. The Chapter 7 narrative, the artwork and its final revisions, and all eight fatality popups are owner-approved (storyboard `30793533`, art branch `art/ch07-going-nowhere-review-20261216`). Gameplay integration is authorized on review branches only, following the Chapter 6 precedent (docs/114), preserving every approved narrative, artwork, mechanic and ruling.

**Not authorized:** merging either PR, publishing the storyboard, deploying the public game, starting Chapter 8. This is the review package.

**Status (2026-12-21): merged and reconciled** after the owner's approval (section 14). The public game is not deployed; Chapter 8 has not begun.

**Branches:**
- **Game:** `agent/ch07-gameplay-integration-20261219`, draft PR #49, from `main` `86870011cfd5a1f547cc30e49b53a5a81ff3f89f`.
- **Storyboard:** `integration/ch07-gameplay-20261219`, draft PR #97, from `main` `dea106f` (the PR #96 merge). Its record is storyboard docs/158.
- **Pin:** the game pins storyboard **`fb7c63248580a3e32c8cab9f73923252a50134d5`**, the last commit there that changes `story/`. Later storyboard commits change only QA and docs. At merge the game is re-pinned to the storyboard merge commit (section 13), never to a review SHA.
- **Content:** `9dfa3ff17ede` (main) → **`f8690faf22d9`** (version 260477179).

**Sources:**
- **Narrative:** storyboard PR #96, `story/chapters/chapter-07.draft.json` (181 nodes, start `ch7_arrival`).
- **Artwork:** the owner-approved selection of `30793533`, registered on the storyboard branch (`fadf145c`):
  - 166 records (161 distinct files and five owner-resolved reuses);
  - the binding plan `CH7_CANONICAL_BINDINGS_20261219.json`;
  - the installation manifest `CH7_INSTALLATION_MANIFEST_20261219.json`;
  - the conditional-art proposal `CH7_CONDITIONAL_ART_PROPOSAL_20261219.json` (69 references, 133 states).

## 1. Owner rulings (2026-12-19/20)

Asked during the work. The owner chose the recommended option each time.

1. **Glyph fallbacks.** The taxi fare sign (`25¢ / 10¢`, `ch7_taxi_fare_sign`) draws `¢` as `c`; the spoken card `*SIGH*` (`ch7_car_manual_empty`) draws `*` as `-`. Presentation only, as Chapter 6's middle dot. No font art changed.
2. **Line-less SHOW gestures.** The seven SHOW SINGLE-JOURNEY TICKET entries on dialogue nodes (`ch7_taxi_driver`, `ch7_taxi_home`, `ch7_taxi_city`, `ch7_taxi_fares`, `ch7_taxi_pay`, `ch7_taxi_other`, `ch7_mono_booth`) had no line and no kind. They become `kind: action`, Chapter 6's silent-gesture convention (docs/114 ruling 2). Recorded storyboard correction (storyboard docs/158).
3. **Never-obtainable items.** The arrival's belongings tally tests 16 earlier item names that no consumed chapter gives (e.g. the pavilion paperwork). The importer builds such an item name-only, `{ name, unobtainable: true }`, with no art or description. `Rules.validateStory` proves nothing gives it.
4. **Result cues stay unbound.** Five approved references appear only inside a choice's folded result, which the runtime cannot yet time: the expanded taxi service area, the taxi driver's service instructions, both suspensions raised, and the hat test demo present and sent. They are installed and byte-verified, and stay unbound (section 4). **Follow-up:** result-beat art support, an owner decision.
5. **Dead copy removed.** The step card at `ch7_mono_door` carried an unreachable copy of the boathook success line. It was gated by `ch7_mono_escape_hook`, which the step card never sets; this is the Chapter 5 unreachable-content precedent. The line is removed from the step card only; the boathook card and USE BOATHOOK keep it. Recorded storyboard correction.

## 2. Storyboard activation branch (public; storyboard docs/158, draft PR #97)

| Commit | Change |
|---|---|
| `22a74661`, `fadf145c` | The owner-approved art source pinned, then registered as canonical records plus the conditional proposal |
| `2e0ce74a` | Chapter 6 → 7 hand-off: each of the four surviving Chapter 6 departures' BEGIN AGAIN becomes one `continue_to_chapter_07_<node>` CONTINUE (its `ch6_exit_route` effect unchanged). Chapter 7 `notForGameplay` false. Eight popups `owner-approved`. Death export 29 → 37 (earlier entries byte-identical) |
| `6f3ded32` | Per-scene alias references (one approved file drawn on several cabin scenes from one camera). No image or rectangle change |
| `4ba79014` | Ruling 2 |
| `17831548` | One conditional state that can never hold was dropped (`verify_priority_upright`: an URGENT consignment is never upright). No image change |
| `c3253086` | Ruling 5 |
| `fb7c6324` | The five owner-resolved reuses are recorded `reused` (Chapters 4–5 convention). **Pinned here** |
| `8e5d741c`, `8a8101ba`, docs/158 | QA and docs only; storyboard CI now runs the three Chapter 7 suites |

`CH7_ACTIVATION_158.json` records every correction. Undoing them rebuilds both pinned narratives byte for byte: the narrative the Chapter 7 artwork was bound for, and Chapter 6 as on storyboard main.

## 3. Engine, importer and sync

| Change | Where |
|---|---|
| Ruling 1: `¢` → `c`, `*` → `-` (scope pinned by `validate_ch07` rulings) | `game/js/glyph-fallback.js` |
| Ruling 3: never-obtainable, artless items built name-only; the validator proves no effect, scene pickup or start inventory gives one | `tools/story-import/convert.js`, `game/js/rules.js` |
| The Chapter 7 walk policy (section 5) | `game/js/rules.js`, `tools/story-import/import.js`, `ch07-arrival-profiles.json`, `ch07-witness-routes.json` |
| A witness round that re-walks a chapter handing off into another witness chapter no longer throws on re-entry | `game/js/rules.js` |
| An ending reached only by a recorded route counts as reached (56/56) | `game/js/rules.js` |
| A reused scene state is bound by the provenance of the file it reuses, like a reused record | `tools/story-sync/sync.js` |
| Chapter 7 is consumed (allowlist, lock) | `tools/story-sync/config.json` |
| **Stage fix (`9d759c2`, found by `run_ch07_qa`).** `G.image(key)` is one decoded element per image, and every layer attached that element, so one image could not be on stage twice. Chapter 7 is the first chapter to draw one image twice at once: the car suspension's closed curtain is 23 rectangles of one reference, and only the last was drawn; a reference that is a region in one state and the whole frame in the next (`mono_arrival_open_*`) lost its frame when the old region was removed, so the monorail arrival showed no frame. A layer whose element is already on stage now gets its own `<img>` of the same file (same `src`; no pixel made). In Chapters 1–6 every conditional reference holds in one layer at a time (checked over their `artStates`), so their drawing is unchanged | `game/js/stage.js` |

## 4. Art and provenance

**The 166 approved records are installed byte for byte** and bound pending integration by `art/transportation.provenance.json` (listed in `story/runtime-settings.json` `pendingArtBindings`), exactly as Chapters 5 and 6 were before their reconciliation. Each record stays `approved`, with `assetPath` null, on the storyboard. The importer binds it to its own `suggestedFilename` only while the first SHA-256 its notes name equals the file.

**The 161 files.** Each file was copied from the registration at storyboard `c325308` (`assets/selected/pending-integration/`). Each equals:
- its review source at the recorded source commit (`docs/chapter-07/artwork/review/`);
- the installation manifest;
- the first SHA-256 of its record's notes.

Each is at its native size:
- 60 scenes and 63 scene states, 314×206 opaque (exact 4× on screen);
- 8 binary-alpha portrait foregrounds and 8 conversation backgrounds, 564×278 (1×);
- one opaque-complete conversation view (the automatic chauffeur, docs/92 section 1), 564×278;
- 3 Focus A, 564×278 (1×);
- 5 item slots, 96×96 binary alpha, and 5 item inspections, 565×451;
- 8 fatality aftermaths, 314×206 (exact 2× in the death popup).

**Reuses.** Five owner-resolved reuses name their target's file and bytes (`alsoKeys`; the storyboard records them `reused`):
- concourse → information desk;
- promenade → sidewalks, and its economy state;
- the exchange's pneumatic-receiving state → pneumatic receiving;
- residential collection point → pneumatic receiving's residential state.

**Conditional art** (`art/transportation.conditional-art.json`, game-owned, as Chapters 4 and 6):
- **References:** the 69 approved references, byte for byte, registered at `c325308`.
- **States:** exactly the storyboard proposal (validate_ch07 pins its hash). 133 states over nine scenes: full replacements and regions, some timed to a text beat (`beat` / `until`). One approved file drawn on several cabin scenes carries an alias id per scene.
- **Unbound:** 64 references are bound. The five result cues are unbound (ruling 4), and each says why in the file.

**Cast:** 19 display names (`story/runtime-settings.json`), for the owner's sign-off.
- **Nine portrait speakers** use their canonical portrait titles: INFORMATION ATTENDANT, ELDERLY GENTLEMAN, CAR SALESMAN, AUTOMATIC CHAUFFEUR, TAXI DRIVER, MONORAIL ATTENDANT, DISPATCH ATTENDANT, BAGGAGE ATTENDANT, BUS DRIVER.
- **Ten voices** use the words the text uses for them: ANNOUNCEMENT ×3, ATTENDANT ×4, CLERK, MAINTENANCE ATTENDANT, SPEAKER.

**Not installed:** no review proof and no temporary map. Nothing was regenerated.

## 5. What the Chapter 7 validation proves, and what it does not

- **Prologue–Chapter 6:** exactly the proof of game main. A third barrier keeps Chapter 7's reads out of their keys.
- **Chapter 7 is a second witness chapter** (the docs/114 policy). Every genuine entry the walk carries in is walked, plus nine arrival profiles (`ch07-arrival-profiles.json`):
  - the four arrivals (one per Chapter 6 departure), each itemless and with the full kit of the 28 obtainable earlier items Chapter 7 reads;
  - one partial kit, which reaches the "many" belongings band.

  Each profile re-arrives at `ch7_arrival` with what it carries, so the belongings tally is its own.
- **The coarse key.** In Chapter 7 the key keeps only the items a node itself reads (node-local items). The belongings tally reads every item from three hubs, which would otherwise key every inventory everywhere.
- **Recorded witness routes.** 60 routes (`ch07-witness-routes.json`) are replayed with real steps and their recorded outcomes. They reach what the coarse merge cannot carry: a selector set before boarding, the second taxi ride, the suspension sequences.
- **Witnessed:** every Chapter 7 node, card, SHOW / USE entry, check outcome (pass and fail), text variant and conditional run, scene state, conditional state and ending, each in a genuine state.
- **Proved statically:** no dead end, and an ending is always reachable. Eight nodes the two static patterns cannot prove get a relational cover: an over-approximating walk that keeps their guard variables exact (`build.stats.witness.proofs`).
- **Not proven:** every combination of flags, items and check outcomes in Chapter 7. As in Chapter 6, the static proofs guarantee no dead end and an ending for the combinations the merge skips.

## 6. Chapter 6 → 7 and Form 27B-6

- **The four departures.** `ch6_exit_public_walkway`, `_exhibition_side`, `_staff_passage` and `_dispatch_road` each offer one CONTINUE into `ch7_arrival`. Inventory, item marks, flags, checks and seed are carried unchanged.
- **The opening** shows exactly that route's arrival sentence once. It also shows the belongings sentence for what the player actually carries (none / light / moderate / many / freight), once.
- **The seven fatal Chapter 6 endings** keep BEGIN AGAIN.
- **Inventory continuity.** The four Chapter 6 collectibles (docs/115) arrive in the strip with their approved slot art and count toward the tally: carrying them moves the public-walkway arrival from "moderate" to "many". Chapter 7 reads them:
  - USE the selector handle at the car selector and the automatic car;
  - SHOW the dinner voucher at the car's refreshments;
  - USE the wooden ball in the executive preparation.

  The lost property counter gives the wooden ball back only to a player who lacks it. Every Chapter 7 review state holds each item at most once and no never-obtainable item.
- **Form 27B-6** plays once at the boundary: eight encountered chapters, `07 GOING NOWHERE` typed on the joined second sheet, the selected 9.68 s timing. It never replays after a reload, RETRY or CHECKPOINT.
- **Chapter 7's surviving exit**, `ch7_final_exit` ("END CHAPTER 7."), is reached from the exchange, the residential collection point or the central parcel office. It keeps BEGIN AGAIN; no Chapter 8 destination is invented.

## 7. Prologue–Chapter 6 unchanged

`validate_ch07.js` compares this build with game main `8687001`'s:
- Prologue and Chapters 1–5 are identical node for node.
- In Chapter 6 only the four departures changed: each one BEGIN AGAIN became one CONTINUE, with narration and effects unchanged.
- Every earlier asset, item, cast name and initial flag is unchanged. Chapter 7 only adds its own: 238 flags, 19 cast names, 5 items, and the 16 never-obtainable names.

## 8. Saves

- **Game main's saves.** Every save game main `8687001` writes inside Chapter 6 (123 review starts; `game/qa/fixtures/ch07_save_compat/`, gzip, SHA-256 pinned) migrates into this build. Each lands at the same node with the same inventory, item marks, flags and checks.
- **The departure saves cross.** The eight of those saves that stand one input before a departure (four plain, four holding all four collectibles) now continue into Chapter 7, carrying their inventory and marks unchanged.
- **Save and resume in Chapter 7.** Every Chapter 7 review save restores; after its next input the state saves and resumes to the identical state. In the browser, a reload in Chapter 7 resumes at the same step without the printer, holding the Chapter 6 collectibles.
- **Earlier saves:** the Chapter 3–6 save fixtures still pass.

## 9. Review starts (`tools/review/`)

The existing 209 starts are unchanged. **`build-review-starts-ch07.js`** adds **five bridge starts and 256 Chapter 7 starts**, all real playthroughs; **none needs the full-kit profile**:

| Group | Starts |
|---|---|
| Chapter 6 departure -> Chapter 7 (Form 27B-6, arrival variant): the four departures, and the public walkway holding all four Chapter 6 collectibles | 5 |
| Transportation systems and scenes: every scene frame that has a narrative node of its own | 60 |
| Focus A / conversations (each speaker's first) | 3 / 9 |
| Scene states (every one, where its condition holds) | 65 |
| Conditional artwork (one per bound reference) | 64 |
| Inventory: pickups (every giving card or entry) / SHOW and USE (all 33 entries) | 9 / 33 |
| Fatal endings / surviving exit (its three ways in) / glyph fallbacks | 8 / 3 / 2 |

**How it builds them.**
- **Entries.** The Chapter 6 review playthroughs are continued with the real rules to a surviving departure and across its CONTINUE. Taking one per distinct (seed, held items) gives 19 genuine Chapter 7 entries on six dice seeds, carrying 4 to 8 earlier items.
- **Paths.** Real paths inside Chapter 7 use the real dice of that seed:
  - a breadth-first harvest of every target from every entry;
  - the 60 recorded witness routes replayed with real dice;
  - relays from the deep states already found;
  - a best-first search toward what is left;
  - seeded wandering.
- **Only what the engine draws counts.** A conditional-artwork target is reached only at a moment where the engine would draw that reference. A region state always draws when it holds; a full-frame state draws only when no earlier full-frame state in its list also holds there (`Rules.artAt`). Example: after HOLD succeeds, the stable-washed window wins over the plain washed one. So each plain washed window start takes CONTRAST, then BACK, with no hold attempted.
- **One second attempt.** DISPLAY MODEL ONLY (`ch7_f03`) needs the executive boarding roll to pass and the tyre roll to fail. No first attempt on these six seeds does both. Its start is a real **second attempt**: the same playthrough died at EXECUTIVE SPEED, pressed CHECKPOINT, and its new attempt rolls anew (docs/96). The start's note says so.

**Frames behind conversations.** Three scene frames have no narrative node of their own:
- the information desk, which reuses the concourse image;
- the monorail booth;
- the pneumatic dispatch, whose one narrative node always shows its returned state.

The scene aperture shows the scene in every mode, so these frames appear behind their conversations; the conversation starts stand there.

**The full-kit fallback.** A target that needs an item no review playthrough carries would stand on the walk's full-kit arrival profile, and say so (docs/114 section 10 item 3). None does.

**Running it.**
- `node tools/review/build-review-starts-ch07.js` keeps every earlier start and rebuilds only Chapter 7's (~37 min).
- `build-review-starts.js` calls it after Chapter 6, and both give the same file, so the full rebuild is needed only when Prologue–Chapter 6 change.
- `CH7_DEV_CACHE` is a development-only cache and is never set for committed starts.

## 10. QA

All runs were local: macOS, Node 20.20.2, Chromium + Firefox, kept awake with `caffeinate`, browsers muted. No paid CI was used; this PR's CI skips while it is a draft.

**What was run.** The suites below were run on the final head, because their inputs changed:
- new suites;
- suites that read the review starts;
- suites whose files changed.

Every other suite has identical inputs to its last run, so it was not repeated (the second table).

**Inputs since the last full run.** Between `14afbcb` and the final head, only QA tooling, fixtures and review starts changed. No engine, content, story, art or game file changed: content stays `f8690faf22d9`, version 260477179. All 209 earlier review starts are byte-identical, in the same order; 261 Chapter 7 starts follow them.

**Run on the final code (2026-12-20/21):**

- **The review starts on disk.** The starts are written across `review-starts.generated.js` and numbered parts, each at most 45 MB (`tools/review/review-starts.js`). With Chapter 7's 261 saves, one file would be 142 MB, and GitHub refuses any file over 100 MB.
  - Each save carries its whole transcript and restore points (about 365 KB per Chapter 7 start), so the size is real.
  - `load()` gives every suite the same object as the single file did: same 470 starts, same order.
  - `review-starts.generated.js` writes the parts' `<script>` tags in a page, so the review page is unchanged.
  - The suites below ran on the single file, before the five unpushed commits were rewritten with the split. The split changes only how the starts are read. Checked after it:
    - `load()` equals the tested file;
    - the review page lists all 470 starts in the same 41 sections, in Chromium and Firefox, with no errors;
    - the six node suites that read the starts were rerun at `5f4b15c` with the same results: `validate_ch07` 767, `validate_ch06` 389, `validate_ch06_inventory` 233, `validate_ch05` 270, `validate_ch04_redesign` 533, `validate_locked_cards` 13.
- **Commits.** `922f515` is the final code:
  - `5baead1` (the node suites ran here);
  - `9d759c2`: the `stage.js` fix;
  - `922f515`: the review starts follow the engine's full-frame priority (section 9). Only Chapter 7 starts and the builder and `validate_ch07` changed.
- **Node suites rerun after.** `validate_assets` and `validate_story` (read `stage.js`) at `9d759c2`, and `validate_ch07` at `922f515`. The other node suites read only earlier starts, which are byte-identical.
- **Browser suites.** `run_ch07_qa` and `run_locked_cards_qa` ran at `922f515`. The other browser suites ran at `9d759c2`: they read no Chapter 7 start.

| Suite | Result |
|---|---|
| **`validate_ch07.js` (new), at `922f515`** | **767/767**: intake 171, conditional 74, registry 7, build 241, narrative 4, rulings 6, earlier 11, bridge 32, continuity 9, starts 11, inventory 42, deaths 18, exit 4, walk 3, saves 134 |
| **`run_ch07_qa.js` (new), Chromium + Firefox** | **1260/1260 at `922f515`** (Chromium + Firefox, 90 min): printer 30, art 562, continuity 4, noreplay 6, play 496, inventory 112, exit 6, glyph 4, fatal 32, coverage 6, console 2. An earlier run at `9d759c2` lost its Firefox browser mid-run ("Target page, context or browser has been closed") after a power cut. A Firefox-only rerun finished every check without a crash |
| `validate_ch06` / `validate_ch06_inventory` / `validate_ch05` / `validate_ch04_redesign` / `validate_locked_cards` (read the review starts) | 389/389, 233/233, 270/270, 533/533, 13/13 |
| `validate_assets`, `validate_story` (read `stage.js`), at `9d759c2` | 62/62, 191/191 |
| `run_ch06_qa.js` (skips the new `ch6-end-*` bridges) | 373/374 in the full run, both browsers. The one failure: a Chromium death popup read its cloned image before decode (`nw` 0) while four heavy jobs shared the machine. That code is unchanged since main. Rerun on its own: death popups 28/28 in both browsers |
| `run_story_qa.js` (every chapter in the game, after the stage fix) | 144/144 |
| `run_locked_cards_qa.js` (walks from every start) | 147/147 at `922f515` (also 147/147 at `9d759c2`) |
| `run_ch04_qa.js` (rebuilds every review start with `build-review-starts.js`, Chapter 7 included) | 224/224 at `9d759c2` (4 h 07 min, of which the full rebuild is most). The rebuilt starts file was byte-identical to the committed one (`git status` clean after the run), so the full rebuild and `build-review-starts-ch07.js` alone agree |
| CI artifact policy (`qa.yml` and the artifact index name the new suites) | 205/205 |
| `import.js --verify`, `sync.js verify` | OK (content `f8690faf22d9`; `story/` = storyboard `fb7c632`) |
| Storyboard at `9a030c3` (docs/158 + CI steps) | CI run 50719586492: success, incl. the three Chapter 7 suites |

**Negative controls:**
- a one-byte change to an installed Chapter 7 PNG fails `validate_ch07` intake;
- a Chapter 7 review save forged to hold a never-obtainable item fails `validate_ch07` continuity;
- `run_ch07_qa` found the stage bug (section 3): before `9d759c2`, the curtain and monorail-arrival starts failed their pixel checks in both browsers; after it, they pass.
- `run_ch07_qa` failed coverage of the four plain washed monorail windows at `9d759c2`, in both browsers. The starts stood where the stable-washed frame draws. Fixed in `922f515`, and `validate_ch07` now checks every artwork start's moment with `Rules.artAt` (it fails exactly those four starts on the `9d759c2` file).
- `run_ch07_qa` fails a moment whose stage is covered (the first build's executive-sidewalk start, which stood before a death; fixed in `5baead1`).

**Not repeated (inputs identical since the run cited, apart from the guarded `stage.js` fix):**

| Suite | Last result (2026-12-20) |
|---|---|
| Story import acceptance (`validate_story_import`, ~68 min) | 109/109 at `011826c` |
| Generated story, projection, re-projection from GitHub (`verify --online`), drift, sync self-test, glyph table, routes v1 / v2, rules (`validate_story`), Chapters 1–3 art and routes, death controls, presentation, assets, main menu | pass at `011826c` / `14afbcb` |
| Browser: assets, Chapter 1 art and routes, death controls, Chapter 2, Chapter 3, Chapter 5, Chapter 6 inventory, printer preload, main menu, presentation, polish lab, end presentation, layout lab (only the 8 known failures) | pass at `14afbcb`; story 144/144. Each suite that reads the review starts reads only earlier starts, by id: byte-identical. The `stage.js` fix changes nothing they draw: no image of Chapters 1–6 is ever on stage twice at once (section 3) |
| M2 reception (`run_qa.js`) | static 44/44, Chromium pass; Firefox: issue #42 (section 11) |

**Timing:**
- `build-review-starts-ch07.js`: about 40 min on its own.
- `run_ch04_qa.js`: adds it to the full rebuild it runs each time (section 11a).
- `qa.yml`'s content limit: stays at 120 min. `validate_ch07` takes about 10 s.
- Browsers job: adds `run_ch07_qa`, which is over the job's existing cap (issue #43).


## 11. Known pre-existing issues (not this change)

- **Firefox M2 reception (`run_qa.js`, issue #42).** Seven Firefox checks of the legacy M2 reception fixture are a known test-sequencing race:
  - clicks on arriving cards are ignored;
  - three choices overflow the box;
  - wheel / thumb / End;
  - the practical route.

  Issue #42 documents it on unchanged main since docs/108, and Chapter 6's run met it too (docs/114 section 9). On this Mac on 2026-12-20:
  - `run_qa.js` passed in both browsers on this branch;
  - a later run failed exactly those seven Firefox checks;
  - a clean worktree of **unmodified game main `8687001`** failed the same seven on the same machine the same day.

  This PR touches neither the M2 fixture nor its v1 flow, except `run_qa.js` `PROVENANCE`, which now hash-pins the two Chapter 7 art data files as Chapter 6's are pinned. No test was weakened; the fix stays with issue #42.
- **Browsers job over its cap (issue #43):** pre-existing. This change adds the Chapter 7 browser suite.

## 11a. Performance (engine maintenance, issue #50)

Every committed step copies the whole state (`Tx` → `clone`, a JSON round trip), and Chapter 7's 238 flags roughly double it:
- the story-import suite went from ~33 to ~68–70 min;
- the full review-start rebuild went from 78 min to ~1 h 40 min, and `run_ch04_qa.js` repeats that rebuild on every run;
- a profile put ~86 % of the review-start build in `clone`.

`qa.yml`'s content-job limit moves 75 → 120 min, with no check skipped. The fix (`Tx` defaulting to the existing `copyJson`, proved by unchanged content and review starts) is **recorded as issue #50 and deliberately not implemented in these PRs**.

## 12. Reviewing (pinned)

1. Check out game PR #49 at its head (section 13 lists the SHAs). Serve the repository root: `python3 -m http.server`.
2. Play from the start at `/game/index.html`, or open `/tools/review/index.html` (development only) and pick a start:
   - **Chapter 6 departure -> Chapter 7:** the four departures, plus the public walkway holding all four Chapter 6 collectibles. Press CONTINUE for the printer and that arrival.
   - **Chapter 7 transportation systems and scenes**, Focus A, conversations, scene states, conditional artwork.
   - **Chapter 7 inventory:** pickups and SHOW / USE.
   - **Chapter 7 glyph fallbacks**, fatal endings, and the surviving exit.
   - **Chapter 7 from the full-kit arrival profile.**
3. Each start stands one input before its moment; its note names the input.
4. Storyboard: PR #97 at its head (storyboard docs/158). The game pins its `fb7c632`.

## 13. Merge and reconciliation (after the owner's approval)

1. Merge storyboard PR #97 normally (never squash or rebase).
2. Re-pin this branch to the storyboard merge commit: `node tools/story-sync/sync.js pull --rev <merge>`. Expect revision stamps only; the content hash `f8690faf22d9` must not move. Then:
   - move `validate_ch07`'s `LOCK_PIN` and the other suites' storyboard pins to the merge;
   - run the content job and `run_ch07_qa.js`;
   - merge game PR #49 normally.
3. **Reconciliation**, as for Chapters 4–6 (docs/114 section 14), in separately tracked PRs:
   - storyboard step A: `assetPath` = `suggestedFilename` for the 161 file records (the reuses point at their target);
   - the death export, then `sync.js publish --storyboard` from the merged game commit, which marks the records `integrated`;
   - re-pin the game, drop `pendingArtBindings`, and record `RECONCILED` in `art/transportation.provenance.json`;
   - move the QA pins to the reconciled form.
4. **Separately authorized only:** storyboard Pages publication and any public game deployment.

**Follow-ups (owner decisions or separate tasks):**
- result-cue art support (ruling 4);
- the cast names (section 4);
- issue #50 (state-copy performance);
- issue #42 (Firefox M2 race);
- issue #43 (browsers job cap).

## 14. Merge and artwork reconciliation (2026-12-21)

**Owner approval (2026-12-21):** Chapter 7 — Going Nowhere is approved for merge and reconciliation. The approval covers:
- the gameplay integration;
- all the artwork and the fatalities;
- all 19 cast display names (section 4).

Accepted candidates: storyboard #97 `9a030c3`, game #49 `32d80bc`, content `f8690faf22d9`. The approval asks for:
- the normal merges and the Chapter 6 reconciliation procedure;
- the public storyboard published after validation;
- the five result-cue images kept as an approved, deferred engine enhancement;
- issues #50, #42 and #43 kept for a separate engine maintenance phase.

**Not authorized:** deploying the public game, Chapter 8 production, or unrelated engine changes.

**Approval receipts:**
- the art and narrative approval: storyboard `30793533`, `OWNER_APPROVAL_RECEIPT.json`, 2026-12-19;
- the owner rulings 1–5 (section 1);
- the merge approval of 2026-12-21 (above).

**1. Storyboard #97.**
- Before the merge: head `9a030c3`; CI run 50719586492 succeeded.
- Merged normally as storyboard `main` **`424c22ae80f4845f43cfab55528da92b74133ef1`** (parents `dea106f` + `9a030c3`; tree = `9a030c3`).
- Pages publish of `424c22a`: success.

**2. Game #49.**
- `136314d` re-pins to `424c22a`: revision stamps only (lock revision, death runtime header); content `f8690faf22d9` unchanged. `validate_ch07`'s `LOCK_PIN` and `validate_ch04_redesign`'s projection pin moved to the merge.
- Checks at `136314d`:
  - every `qa.yml` content step, **25/25**: story import 109/109 (4,558 s), `validate_ch07` 767/767, every earlier validator, `sync.js verify --online` against `424c22a`;
  - `run_ch07_qa` **1260/1260** in Chromium and Firefox.
- Merged normally as game `main` **`0d1011b67dd4edbe7c254b481d29244ce8200c05`** (parents `8687001` + `136314d`; tree = `136314d`).

**3. Storyboard reconciliation** (PR #98, `integration/ch07-art-reconciliation-20261221`; storyboard docs/158 section 6). Its commits:
- **Step A.** The 166 records take their `suggestedFilename` as `assetPath`, each verified byte for byte against the file in game `main` `0d1011b`. The previews move to their production paths: 161 R100 renames; the five reuses share their target's file.
- **Deaths.** The eight death records' `selectedSource` is the game file; the death export is regenerated.
- **Publish.** `sync.js publish` from game `main` `0d1011b`, run on a checkout of the local `main` branch:
  - 161 records are `integrated`; the five reuses stay `reused`;
  - `story/game-integration.json` names `0d1011b`: 574 images + 95 conditional references;
  - the death export's eight statuses are `integrated`.
- **Manifest.** The installation manifest's destinations follow the moved previews (`ch7-art-integration --check` OK).
- **Chapter 6 inventory register.** `integratedByGame` is re-stamped to the build the report now names (its rule since docs/157 section 7).
- **QA.** `qa-ch7-artwork` accepts approved or reused with no path, or the record at its path as the report proves. It now also requires the SHA-256. Negative controls each fail.

Verification of PR #98:
- every `storyboard-review.yml` step passed locally (Chromium + Firefox);
- PR CI passed (run 50847634664);
- merged normally as storyboard `main` **`b9d4a8e65bf99a760166d7c3a1d592c4b3588c5f`** (parents `424c22a` + `fa8bc8c`; tree = `fa8bc8c`);
- **Pages publish of `b9d4a8e`: success.** The live site serves all 161 distinct Chapter 7 previews byte-identical at their production paths; its `game-integration.json` names `0d1011b`; the old `pending-integration` paths are gone (404).

**4. Game reconciliation** (`agent/ch07-art-reconciliation-20261221`, from `0d1011b`).

`2e6fafa` runs `sync.js pull --rev b9d4a8e`, drops `art/transportation.provenance.json` from `pendingArtBindings` (the key is gone: no pending binding remains in any chapter), and records `RECONCILED` in that file. Re-imported:
- content `f8690faf22d9` unchanged;
- the 158 Chapter 7 story images are built from their canonical paths with no binding (153 integrated, 5 reused);
- the eight death screens left `build.art` (the death runtime shows them, integrated), as for Chapters 1, 2, 4, 5 and 6;
- build sources 17 -> 16;
- no PNG changed;
- the 64 bound conditional references and the five unbound result cues are unchanged.

**QA pins moved to the reconciled state.** No check was removed; each now asserts the reconciled form:

| Suite | Pin now asserts |
|---|---|
| `validate_ch07` | intake integrated (or reused) at the path; no pending binding; lock `b9d4a8e`; build unbound; deaths integrated, out of `build.art` |
| `validate_story_import` | 16 sources; Chapter 7's 153 integrated + 5 reused, unbound; no death screen in `build.art`; the 28-image Prologue partition excludes Chapter 7; the integrated total adds its 153 |
| `validate_ch03`, `validate_ch05`, `validate_ch06` | no pending binding; Chapter 7's provenance reconciled |
| `qa-sync` | Chapter 7 deaths integrated and unbound |
| `validate_ch04_redesign` | projection pin `b9d4a8e` |

Checks at `2e6fafa`:

| Check | Result |
|---|---|
| The content job (every `qa.yml` content step) | **25/25** |
| Story import (in it) | **109/109** (4,489 s) |
| `validate_ch07` | 767/767 |
| Chapters 3 / 4 / 5 / 6 / 6 inventory | 453 / 533 / 270 / 389 / 233 |
| `sync.js verify` and `verify --online` | in sync with `b9d4a8e` |
| `qa-sync` | pass |
| The Chapter 7 browser suite | **1260/1260** (Chromium + Firefox) |
| PNGs changed | none |
| Game `main` QA run 50845094769 (`0d1011b`) | content success; browsers skipped on a push by design |

**5. Pins after the reconciliation PR merges:**
- game `story/canon.lock.json` -> storyboard `b9d4a8e`;
- storyboard `story/game-integration.json` -> game `main` `0d1011b`, the commit it was published from. The reconciliation changes no image, so no republish is needed.

Both repositories are then fully synchronized. Production artwork paths, the death exports and provenance are reconciled, and no temporary binding remains.

**Preserved for later (not done here):**
- **Result-cue art (owner ruling 4).** The five result-cue images stay installed, verified and unbound in `art/transportation.conditional-art.json`: an approved, deferred engine enhancement (result-beat art support).
- **Engine maintenance phase:** #50 (per-step state copying), #42 (Firefox M2 reception race) and #43 (browsers job over its cap). Recommended order: section 11a and the closeout report.
- **Not authorized:** the public game is not deployed, and Chapter 8 production has not begun.

