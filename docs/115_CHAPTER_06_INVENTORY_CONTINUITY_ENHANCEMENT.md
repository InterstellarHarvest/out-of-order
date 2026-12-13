# 115 — Chapter 6 inventory continuity enhancement

**Date:** 2026-12-11. **Artwork integrated:** 2026-12-12 (section 5). **Accepted by the owner, option B:** 2026-12-12; applied 2026-12-13 (section 6).

**Authorization:** the owner. Add the four approved carry-forward collectibles to the completed Chapter 6 on dedicated enhancement branches, preserving the integrated narrative, artwork, mechanics and save compatibility.

**Not authorized:**
- merging or deploying before the owner has reviewed the completed enhancement, *including its artwork*;
- reopening other Chapter 6 decisions;
- Chapter 7 uses, or consuming the items in Chapter 6.

**Branches:**
- Game `agent/ch06-inventory-continuity-20261211`, from `main` `5a01773` (the PR #45 merge).
- Storyboard `integration/ch06-inventory-continuity-20261211`, from `main` `a89eb9b`; its record is storyboard docs/157.
- The game pins storyboard main **`8c1546b`**, the merge of storyboard PR #94 (its `story/` is the branch's last change, `8f46803`, option B; before it the game pinned the art registration `0d98b91` and `1c0185a`).
- Content `f5fc47bc813f` → `bea45c5aea02` (the canon, fixture profile) → `6e9db3978df2` (the owner-approved art, **production profile**: no DEV PLACEHOLDER; section 5) → **`9dfa3ff17ede`** (option B: flag-only acquisition gates; section 6).

## 1. What changed in the canon (storyboard docs/157)

- **Four items** (existing schema; READ on the two printed ones, as the Chapter 5 cartridge; none on the two plain objects, as the teaspoon):
  - `ch6_educational_wooden_ball`;
  - `ch6_concentrated_emergency_dinner`;
  - `ch6_detachable_selector_handle`;
  - `ch6_complimentary_dinner_voucher`.
- **Four pickup nodes**, 170 → 174:
  - `ch6_digestive_ball`;
  - `ch6_food_emergency_dinner`;
  - `ch6_pressure_handle_keep`;
  - `ch6_banquet_voucher`.

  Each gives its item and sets `ch6_wooden_ball_taken` / `ch6_emergency_dinner_taken` / `ch6_selector_handle_taken` / `ch6_dinner_voucher_taken` on entry.
- **Eleven cards** (501 → 527 player cards with the cards on the new nodes). Each is gated by its acquisition flag, `notFlag <flag>` (option B, section 6; the first build also had `lacks <item>`), plus its location's other requirements:
  - the ball at the toilet Focus and after watching;
  - the dinner at the presenter;
  - the handle right after restoring and at the restored cabinet;
  - the voucher at the five registrations and at the registered machine.
- **Text runs:**
  - the presenter offers the edible sample, distinct from the display simulant;
  - the restored cabinet says the socket is empty once the handle is kept.

  The owner reviews the three additions to the suggested text: storyboard docs/157 section 2.
- **Art binding plan:** each new node joins its sibling nodes' scene-state `at` lists. No image, hash or status changed.
- **Unchanged:**
  - 7 fatalities, 18 check ids in 10 families, 30 SHOW / USE entries, 4 surviving departures;
  - both retrieval methods for the handle;
  - the auxiliary dishwashing and the independently supplied toilet;
  - Chapters 0–5.

## 2. Game changes

| Change | Where |
|---|---|
| Projection of storyboard `8f46803` (`sync.js pull --rev`), re-import | `story/`, `game/content/story.generated.js`, `game/content/death-presentations.generated.js` (revision stamp only) |
| The nine owner-approved images, byte for byte from the storyboard's registered copies (section 5) | `art/items/catering/ch6_*_{slot,inspect}.png`, `art/focus/catering/industrial_scullery/pressure_cabinet/states/pressure_cabinet_handle_removed.png` |
| **New** pending binding for the eight item images (the Chapter 5 and 6 precedent), listed in `pendingArtBindings` | `art/catering.inventory.provenance.json`, `story/runtime-settings.json` |
| The handle-removed cabinet: an eleventh conditional reference and its state; handwasher priority narrowed (exactly the storyboard proposal) | `art/catering.conditional-art.json` |
| No engine or importer change | — |
| Review starts: a new group, *Chapter 6 inventory enhancement*. It has every pickup card where it is offered (11), the restored cabinet after keeping the handle, and one real playthrough per surviving departure holding all four (4). The photo and ring registrations use the walk's full-kit arrival profile, as docs/114 section 10 item 3. | `tools/review/build-review-starts-ch06.js`, `tools/review/review-starts.generated.js` |
| `validate_ch06.js` pins restated for the enhancement (the lock; the 16-item kit excludes the items Chapter 6 itself gives; 174 / 527 counts; earlier items unchanged and exactly four added; walk proof over 174 nodes). For the art: a new *inventory-art* group (the eight images byte for byte, approved records, the pending binding, the production profile); eleven conditional references and eight bound states, and undoing the enhancement's binding change gives exactly the registration pin's states | `game/qa/validate_ch06.js` |
| The "no pending binding" checks of `validate_ch03` and `validate_ch05` restated: the only pending binding is the inventory file, binding exactly the eight `items:ch6_*` images. Content pin (`validate_death_controls`) and storyboard pin (`validate_ch04_redesign`) moved | `game/qa/` |
| `validate_ch06.js` pins: the lock at `8f46803`; the art registration (`registered.revision`, the enhancement record's source) stays `0d98b91`. `validate_ch04_redesign` storyboard pin and `validate_death_controls` content pin moved | `game/qa/` |
| **New** `validate_ch06_inventory.js` (engine) and `run_ch06_inventory_qa.js` (browser); both in `qa.yml`, the artifact index and `.gitignore` | `game/qa/`, `.github/workflows/qa.yml`, `tools/ci/qa-artifact-index.js` |
| **New** save fixture: every save game main `5a01773` writes inside Chapter 6 (106) and its five Chapter 5 ending saves, gzip, SHA-256 pinned | `game/qa/fixtures/ch06_inventory_save_compat/` |

## 3. Validation

**Option B rerun (2026-12-13), at `7c507c1`** (storyboard pin `8f46803`, content `9dfa3ff17ede`; review starts rebuilt for it):
- **Content job** (`run-local-qa.js content --restore`): **all 24 steps pass**. Story import 108/108; Chapter 3 453, Chapter 4 redesign 533, Chapter 5 270, Chapter 6 389, **Chapter 6 inventory 229/229** (the new `invariant` group 18/18), locked cards 13, death controls 45, presentation 33, assets 62, CI artifact policy 197; the projection, the re-projection from GitHub, drift and the sync self-test pass.
- **Browser suites the change can affect**, Chromium and Firefox: story 140/140, death controls 106/106, locked cards 147/147, **Chapter 6 374/374**, **Chapter 6 inventory 166/166**. No new failure. Issues #42 and #43 are pre-existing, outside this change, and stay separately tracked.
- **Storyboard** at `8f46803`: all 13 static gates; `qa-ch6-inventory` 186/186 (B now asserts flag-only gates); `qa-ch6-artwork` 1658/1658; the seven browser suites pass.

The tables below are the first build's full run (`lacks` gates, `0d98b91`).

**Full local run:** `node tools/ci/run-local-qa.js full --restore` at `4cf374e` (production art, content `6e9db3978df2`, storyboard pin `0d98b91`). It runs every step of `qa.yml`, in Chromium and Firefox, on macOS with Node 20.20.2. No paid CI was used. **41 of 44 steps passed**; the three that failed were rerun after the fixes below:

| Step | Full run | Cause | After the fix |
|---|---|---|---|
| Story import acceptance | 104/108 | Four assertions still said "no pending binding" and the Chapter 6 counts before the enhancement. Restated: the only binding is the 8 inventory images (approved, at their provenance bytes); 15 build sources; 31 conditional references; 39 approved. | **108/108** |
| M2 reception | 527/528 | Static: the new `art/catering.inventory.provenance.json` was not in the list of hash-pinned art data files (`run_qa.js` `PROVENANCE`). Added. | static **44/44**, Chromium 242/242; Firefox 235/242 on the rerun (242/242 in the full run): the pre-existing issue #42 race, which fails the same way on main |
| Layout lab | 1 new Firefox failure | "Slide starts one pitch away from rest", a timing check. This branch changes no engine, UI or lab file. | **pass** (only the 8 known failures) |

The two art-gate failures of the fixture-profile run (story import's approved channel, `validate_ch03`'s production profile) now pass: the build has no DEV PLACEHOLDER.

**Results on every other step:**

| Area | Results |
|---|---|
| Generated story, projection, re-projection from GitHub (`verify --online` of `0d98b91`), drift, sync self-test, glyph table | pass |
| Routes v1 / v2, rules | 49, 49, 191 |
| Chapter 1 art, Chapter 2 art, Biology Park routes, Chapter 3 | 261, 326, 157, **453** |
| Chapter 4 redesign, Chapter 5, **Chapter 6** | 533, 270, **389** (+ `inventory-art` 23: the eight files and the cabinet reference at their approved bytes; the binding is exactly the storyboard proposal) |
| **Chapter 6 inventory enhancement (engine)** | **211/211** |
| Locked cards, main menu, death controls, presentation, assets, CI artifact policy | 13, 20, 45, 33, 62, 197 |

**`validate_ch06_inventory.js` (211):**
- items 9: authored names, descriptions and READ; the real slot and inspect files exist; the production profile;
- acquire 21: five genuine entries over the real bridge from game main's Chapter 5 ending saves, each with the walk's itemless arrival profile; every item from every arrival, carrying nothing;
- once 12: revisits offer no second pickup; the engine refuses the card; the item is held once;
- departures 24: from every arrival, one real playthrough per surviving departure collects all four and leaves holding them; a save at the departure restores them;
- handle 11: no keep card before restoring; both retrieval methods work (step; boathook card and USE); the keep card right after restoring; the empty-socket text and no stale card afterwards; the auxiliary dishwashing unchanged; the cabinet Focus is handle-removed once the handle is kept, handwasher priority when restored and not kept, handle-installed when retrieved;
- voucher 16: no voucher at the unregistered machine; each of ONE / TWO / FOUR / photo / ring offers it (photo and ring carrying only that item); the registered machine offers it again;
- saves 118: section 4.

**Browser results:**

| Suite | Result |
|---|---|
| Assets, story, House, Chapter 1 art, Rest Assured, death controls | 100, 140, 154, 164, pass, 106 |
| Chapter 2 art, Biology Park, Chapter 3 | 224, 346, 248 |
| Chapter 4 + Form 27B-6, printer preload, locked cards, main menu, Chapter 5 | 224, 60, 147, 64, 130 |
| **Chapter 6** | **374/374** |
| **Chapter 6 inventory** | **166/166**: pickup 88, strip 48 and inspect 20 now assert the approved art (each slot is the item's own 96×96 PNG, decoded, with no runtime stand; each inspector is its 565×451 PNG, no placeholder), departures 8, console 2 |
| Presentation, polish lab, layout lab | 28, 143, pass (only the 8 known failures) |

**Storyboard:** every storyboard-review step passes locally at `0d98b91` (storyboard docs/157 section 5): `qa-ch6-inventory` 186/186, `qa-ch6-artwork` 1658/1658.

**Timing:**
- Story import alone: **33.3 min with option B** (`caffeinate`, the development Mac), the same as docs/114's 33 min. With the `lacks` gates it was 68 min, which had raised `qa.yml`'s content limit 75 → 120. **The limit is restored to 75.**
- Review-start regeneration: 78 min. It is not a CI step.
- The browsers job was already over its 105-min cap (issue #43); this change adds the inventory suite (~6 min).

## 4. Saves

- **Every save game main `5a01773` writes inside Chapter 6 (106 review starts) migrates into this build** at the same node, with the same inventory, item marks, flags and checks (`validate_ch06_inventory` saves).
- **Each save that stands at a pickup location is offered the pickup exactly when its state allows.** A pre-enhancement save never took one, so the pickup is open where its location allows it.
- **From every live Chapter 6 save, all four pickups are still reachable** with the real rules and dice.
- The registered reception machine offers the voucher to saves made after registering but before this enhancement.
- **No save can duplicate an item (option B).** `validate_ch06_inventory` invariant: every main save and every Chapter 6 review start migrates holding each item at most once and only with its acquisition flag set; the `all four` starts hold exactly four.
- **Earlier saves:** game main `fe2e9e6`'s 81 still migrate (`validate_ch06` saves 82/82). All Chapter 3–5 save fixtures pass.

## 5. Artwork

**All nine images are owner-approved (2026-12-12) and installed.** The v02 voucher slot was selected; v01 for every other image. Storyboard: committed to PR #94 (`cc02a53`, `0bf3a41`, `ce0d2dd`), registered at `0d98b91` (storyboard docs/157 section 4).

| Image | Game path | SHA-256 |
|---|---|---|
| Wooden ball slot / inspect | `art/items/catering/ch6_educational_wooden_ball_{slot,inspect}.png` | `fa9eb6a2e0d4…` / `028b2bd40ec1…` |
| Emergency dinner slot / inspect | `art/items/catering/ch6_concentrated_emergency_dinner_{slot,inspect}.png` | `ed1bc651284b…` / `4da0ad839859…` |
| Selector handle slot / inspect | `art/items/catering/ch6_detachable_selector_handle_{slot,inspect}.png` | `4181fac11bcf…` / `c91591a8b149…` |
| Dinner voucher slot (**v02**) / inspect | `art/items/catering/ch6_complimentary_dinner_voucher_{slot,inspect}.png` | `7ccd9fb864b8…` / `b945c29050eb…` |
| Cabinet, handle removed (E06 v01) | `art/focus/catering/industrial_scullery/pressure_cabinet/states/pressure_cabinet_handle_removed.png` | `efd0b9272820…` |

- **Byte for byte.** Each file is the git blob of the storyboard's registered copy at `0d98b91`. It equals the review PNG at its approval commit, the register SHA-256, the storyboard preview and the first SHA-256 of its record's notes. No decode, re-encode or resize.
- **Items: bound pending integration.** The storyboard keeps the eight records `approved` with `assetPath` null until the post-merge reconciliation (docs/105). `art/catering.inventory.provenance.json` (in `pendingArtBindings`) binds each to its own `suggestedFilename` while its notes name that SHA-256 first. This is the Chapter 5 and 6 precedent.
- **The build is the production profile.** No item lacks art, and no DEV PLACEHOLDER is drawn: the strip shows the 96×96 slot art, the inspector the 565×451 art. The two art-gate failures of the earlier run now pass (section 3).
- **The cabinet.** The handle-removed frame is an edit of the approved handwasher-priority frame. 533 pixels changed, all inside x303–338, y141–178; every other pixel is the approved frame. Binding (game-owned, exactly the storyboard proposal):
  - `pressure_cabinet_handle_removed` at `ch6_pressure_cabinet` if `flag ch6_selector_handle_taken`;
  - `pressure_cabinet_handwasher_priority` narrowed to `flag ch6_handwasher_restored` + `notFlag ch6_selector_handle_taken`.

  So the cabinet shows: nothing done → handle missing; handle back in place → installed; restored → handwasher priority; handle kept → handle removed. The earlier contradiction is gone; `validate_ch06_inventory` handle checks all three alternates on real playthroughs.
- **Unchanged:** every other image, reference, state and binding. `validate_ch06` proves that undoing the binding change gives exactly the registration pin's states (hash `8657f33a…`).

## 6. Owner decisions (2026-12-12)

1. **Accepted:** the enhancement, the four collectibles, the nine approved images and the three text additions (storyboard docs/157 section 2).
2. **Option B: flag-only acquisition gates.**
   - The question: the first build gated each pickup card with `notFlag <flag>` and `lacks <item>`. The `lacks` gate kept the four items in the Chapter 6 witness walk's key, so each Chapter 6 walk took ~151 s instead of ~73 s, and CI's content limit went 75 → 120 min.
   - The decision: drop the eleven redundant `lacks` and keep the persistent acquisition flags and every other requirement. Storyboard `8f46803`, content `9dfa3ff17ede`.
   - **Why duplicates cannot happen,** proved by `validate_ch06_inventory` `invariant` (18) and storyboard `qa-ch6-inventory` B:
     - each item has exactly one giver, its pickup node, whose entry effect sets the flag in the same step;
     - nothing in any chapter takes the item or clears the flag, so holding it implies its flag;
     - every edge into a pickup node (cards, pass / fail, SHOW / USE) is gated by `notFlag` alone;
     - the engine's `give` never adds a held item twice, even from a forged state (item held, flag cleared) at each pickup location;
     - every reached playthrough state, every main save (111) and every Chapter 6 review start holds each item at most once and only with its flag.
   - Timing: section 3.
3. Issues #42 (Firefox M2 race) and #43 (browsers job over its cap) are pre-existing, not blockers, and stay separately tracked.

## 7. Reviewing

1. Serve the repository root.
2. Open `/tools/review/index.html`.
3. Use the group *Chapter 6 inventory enhancement*:
   - each pickup where it is offered;
   - the cabinet after keeping the handle;
   - each departure holding all four.
4. Captures: orphan branch `review/ch06-inventory-captures-20261211` (`f51d45c`; README index; never merge). 21 Chromium full frames of game `4cf374e`, with the production art:
   - each of the 11 pickups just after taking it (the strip shows the new slot art);
   - the scullery after keeping the handle, then the cabinet Focus: the handle-removed frame, its socket empty, under the new text;
   - each departure holding all four;
   - the four inspection images.

   These replace the earlier placeholder captures (`cf793e0`).

## 8. Merge (after the owner's approval)

1. ~~Section 5 on both branches.~~ Done: the art is approved, registered, installed and QA'd.
2. ~~Merge the storyboard PR normally.~~ Storyboard PR #94 → `main` `8c1546b`.
3. ~~Re-pin this branch to the merge commit; run the content QA.~~ `664449f`; content unchanged; content job 24/24.
4. ~~Merge this PR normally.~~ Game PR #47 → `main` `df7a734`.
5. ~~Reconciliation, as for Chapters 4–6.~~ Section 9.

The public game is not deployed.

## 9. Merge and artwork reconciliation record (2026-12-13)

**Authorization:** the owner's acceptance (section 6). No public game deployment; no Chapter 7 work.

| Step | Result |
|---|---|
| Storyboard PR #94 merged normally | `main` **`8c1546b3d155afd7ec0f228bc0d9950ea815db58`** (parents `a89eb9b` + `8f46803`; same tree as `8f46803`). Pages publish succeeded. |
| Game re-pinned to `8c1546b` | `664449f`: the lock revision, the death-presentation revision stamp and two QA pins only. Content `9dfa3ff17ede` unchanged; `verify --online` OK; local content job 24/24 in 37 min. |
| Game PR #47 merged normally | `main` **`df7a73485606a4fe248f75853e7904575ac0256b`** (same tree as `664449f`). |
| Storyboard reconciliation, PR #95 | Step A (`8d51c4c`): `assetPath` = `suggestedFilename` for the eight `items:ch6_*` records, each verified byte for byte against game `main` `df7a734`; previews moved out of `pending-integration/items/` through `register-art` (8 R100 renames). Notes made true in both states (`a1c9d90`). `sync.js publish` **from game `main` `df7a734`** (`6ed5f42`): the eight records `integrated`, `game-integration.json` = 408 images + 31 references. The register stamps `integratedByGame`; `qa-ch6-inventory` accepts approved-with-no-path or integrated-as-reported (194/194, negative controls fail) (`ac4f680`). Storyboard CI and every local gate pass. Merged: `main` **`e295e8540a7900fe14b6a5abb931822a1ec30c37`**. |
| Game re-pin to the reconciled storyboard (this branch) | `sync.js pull --rev e295e85`. `story/runtime-settings.json` no longer has `pendingArtBindings`; `art/catering.inventory.provenance.json` records RECONCILED. Re-imported: **content `9dfa3ff17ede` unchanged**; the eight images are `integrated` at the same SHA-256 with no binding; build sources 15 → 14. No PNG changed. |

**QA pins moved to the reconciled state:**
- `validate_ch06`: inventory-art, and the registry pin `INV_RECONCILED` (no pending binding);
- `validate_story_import`: the eight images integrated and unbound; 14 sources; 31 approved; the real build binds nothing;
- `validate_ch05` and `validate_ch03`: no pending binding; every provenance file RECONCILED;
- the `validate_ch04_redesign` projection pin;
- a `run_qa.js` comment.

Each restates the Chapter 6 precedent (docs/114 section 14); none is loosened.
