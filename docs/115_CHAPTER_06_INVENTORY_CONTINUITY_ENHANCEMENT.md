# 115 — Chapter 6 inventory continuity enhancement

**Date:** 2026-12-11.

**Authorization:** the owner. Add the four approved carry-forward collectibles to the completed Chapter 6 on dedicated enhancement branches, preserving the integrated narrative, artwork, mechanics and save compatibility.

**Not authorized:**
- merging or deploying before the owner has reviewed the completed enhancement, *including its artwork*;
- reopening other Chapter 6 decisions;
- Chapter 7 uses, or consuming the items in Chapter 6.

**Branches:**
- Game `agent/ch06-inventory-continuity-20261211`, from `main` `5a01773` (the PR #45 merge).
- Storyboard `integration/ch06-inventory-continuity-20261211`, from `main` `a89eb9b`; its record is storyboard docs/157.
- The game pins storyboard `1c0185a`, the last commit that changes `story/`. At merge it is re-pinned to the storyboard merge commit.
- Content `f5fc47bc813f` → **`bea45c5aea02`**. The build is the **fixture profile** (labelled DEV PLACEHOLDERs) until the item art is approved: section 5.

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
- **Eleven cards** (501 → 527 player cards with the cards on the new nodes). Each is gated `notFlag <flag>` + `lacks <item>`:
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
| Projection of storyboard `1c0185a` (`sync.js pull --rev`), re-import | `story/`, `game/content/story.generated.js`, `game/content/death-presentations.generated.js` (revision stamp only) |
| No engine, importer or art change | — |
| Review starts: a new group, *Chapter 6 inventory enhancement*. It has every pickup card where it is offered (11), the restored cabinet after keeping the handle, and one real playthrough per surviving departure holding all four (4). The photo and ring registrations use the walk's full-kit arrival profile, as docs/114 section 10 item 3. | `tools/review/build-review-starts-ch06.js`, `tools/review/review-starts.generated.js` |
| `validate_ch06.js` pins restated for the enhancement (the lock; the 16-item kit excludes the items Chapter 6 itself gives; 174 / 527 counts; earlier items unchanged and exactly four added; walk proof over 174 nodes) | `game/qa/validate_ch06.js` |
| **New** `validate_ch06_inventory.js` (engine) and `run_ch06_inventory_qa.js` (browser); both in `qa.yml`, the artifact index and `.gitignore` | `game/qa/`, `.github/workflows/qa.yml`, `tools/ci/qa-artifact-index.js` |
| **New** save fixture: every save game main `5a01773` writes inside Chapter 6 (106) and its five Chapter 5 ending saves, gzip, SHA-256 pinned | `game/qa/fixtures/ch06_inventory_save_compat/` |

## 3. Validation

**Full local run:** `node tools/ci/run-local-qa.js full --restore` at `0d545c5`. It runs every step of `qa.yml`, in Chromium and Firefox, on macOS with Node 20.20.2. The only uncommitted file was this document. No paid CI was used. **41 of 44 steps pass.** The three that fail:

| Step | Result | Why |
|---|---|---|
| Story import acceptance | 107/108 | **Art gate.** "With the first four chapters marked approved, no required artwork is missing": the approved channel refuses exactly the eight pending item images (checked separately: 11 errors = 3 draft statuses + those 8). |
| Chapter 3 (`validate_ch03`) | 452/453 | **Art gate.** "The build has no DEV PLACEHOLDER: production profile": the build is the fixture profile until the item art exists. |
| M2 reception | 521/528 | Firefox 235/242: the pre-existing issue #42 race. The main baseline fails the same way (docs/114 section 9). Chromium 242/242. |

**Results on every other step:**

| Area | Results |
|---|---|
| Generated story, projection, re-projection from GitHub (`verify --online` of `1c0185a`), drift, sync self-test, glyph table | pass |
| Routes v1 / v2, rules | 49, 49, 191 |
| Chapter 1 art, Chapter 2 art, Biology Park routes | 261, 326, 157 |
| Chapter 4 redesign, Chapter 5, **Chapter 6** | 533, 270, **363** |
| **Chapter 6 inventory enhancement (engine, new)** | **209/209** |
| Locked cards, main menu, death controls, presentation, assets, CI artifact policy | 13, 20, 45, 33, 62, **197** (+8 for the new suite's outputs) |

**`validate_ch06_inventory.js` (209):**
- items 9: authored names, descriptions and READ; art pending; the fixture profile;
- acquire 21: five genuine entries over the real bridge from game main's Chapter 5 ending saves, each with the walk's itemless arrival profile; every item from every arrival, carrying nothing;
- once 12: revisits offer no second pickup; the engine refuses the card; the item is held once;
- departures 24: from every arrival, one real playthrough per surviving departure collects all four and leaves holding them; a save at the departure restores them;
- handle 9: no keep card before restoring; both retrieval methods work (step; boathook card and USE); the keep card right after restoring; the empty-socket text and no stale card afterwards; the auxiliary dishwashing unchanged; the Focus is the approved handwasher-priority frame (pending art, section 5);
- voucher 16: no voucher at the unregistered machine; each of ONE / TWO / FOUR / photo / ring offers it (photo and ring carrying only that item); the registered machine offers it again;
- saves 118: section 4.

**Browser results:**

| Suite | Result |
|---|---|
| Assets, story, House, Chapter 1 art, Rest Assured, death controls | 100, 140, 154, 164, pass, 106 |
| Chapter 2 art, Biology Park, Chapter 3 | 224, 346, 248 |
| Chapter 4 + Form 27B-6, printer preload, locked cards, main menu, Chapter 5 | 224, 60, 147, 64, 130 |
| **Chapter 6** | **372/372** (340 + the 16 new review moments in two browsers) |
| **Chapter 6 inventory (new)** | **166/166**: pickup 88, strip 48, inspect 20, departures 8, console 2 |
| Presentation, polish lab, layout lab | 28, 143, pass (only the 8 known failures) |

**Storyboard:** every storyboard-review step passes locally (storyboard docs/157 section 5), including the new `qa-ch6-inventory.mjs` (144/144).

**Timing:**
- Content job: 71 min locally. Story import alone: 66 min (33 min at docs/114). Hence `qa.yml`'s content limit 75 → 120 (section 6, item 3).
- Review-start regeneration: 77 min. It is not a CI step.
- The browsers job was already over its 105-min cap (issue #43); this change adds the inventory suite (~6 min).

## 4. Saves

- **Every save game main `5a01773` writes inside Chapter 6 (106 review starts) migrates into this build** at the same node, with the same inventory, item marks, flags and checks (`validate_ch06_inventory` saves).
- **Each save that stands at a pickup location is offered the pickup exactly when its state allows.** A pre-enhancement save never took one, so the pickup is open where its location allows it.
- **From every live Chapter 6 save, all four pickups are still reachable** with the real rules and dice.
- The registered reception machine offers the voucher to saves made after registering but before this enhancement.
- **Earlier saves:** game main `fe2e9e6`'s 81 still migrate (`validate_ch06` saves 82/82). All Chapter 3–5 save fixtures pass.

## 5. Artwork: the merge gate

- **Nine images are requested** (storyboard `docs/chapter-06/artwork/CH6_INVENTORY_ARTWORK_REQUEST_157.md`; register `CH6_INVENTORY_ARTWORK_REGISTER_157.json`):
  - 4 × (96×96 hard-alpha slot + 565×451 opaque inspect);
  - one targeted Focus state of the approved E06 v02 handwasher-priority frame with the handle removed.

  The handle is drawn installed in the approved restored frame, so after the player keeps it that frame contradicts the text.
- **Until they are approved, nothing is generated into `art/`.**
  - The importer records the eight item images as missing and builds the **fixture profile**.
  - The game draws its labelled runtime stands: the grey slot with the item's name; the inspector's "<NAME> - INSPECT ART NOT YET APPROVED"; the ITEM RECEIVED notice without an image.
  - The kept-handle cabinet shows the approved handwasher-priority frame (validate_ch06_inventory pins this as the known pending state).
- **Expected red until then** (the production art gate, not weakened):
  - `validate_ch03` "the build has no DEV PLACEHOLDER: production profile";
  - `validate_story_import` "with the first four chapters marked approved, no required artwork is missing".
- **When the art is approved:**
  1. register it in the storyboard;
  2. install the cabinet reference with its binding (the variant `if flag ch6_selector_handle_taken`; handwasher priority `notFlag ch6_selector_handle_taken`);
  3. re-pin, re-import (production profile), regenerate the review starts, rerun QA;
  4. move the pins that assert the pending state (validate_ch06_inventory items / handle; run_ch06_inventory_qa stands and placeholders) to the approved art and pixel comparisons.

## 6. Open items for the owner

1. The text additions (storyboard docs/157 section 2).
2. The nine images (section 5).
3. **CI time (for the owner; see section 3).**
- The `lacks` possession gates keep the four items in the Chapter 6 witness walk's key, because each item's own gate stays "ahead" at its revisitable location. So each Chapter 6 walk takes ~151 s instead of ~73 s, measured on the same canon with only the eleven `lacks` removed.
- Two options:
  - (A) keep the gates the brief asks for, with the content limit at 120 min. This is applied; the repo is public, so it costs nothing.
  - (B) drop the eleven `lacks` and keep only the acquisition flags. The flags alone make every pickup once-only (statically proved: storyboard `qa-ch6-inventory` B), and the engine's `give` never duplicates. The time then returns to docs/114's, and the limit can go back to 75 min.
- (A) is implemented. (B) is a one-line-per-card storyboard change if preferred.

## 7. Reviewing

1. Serve the repository root.
2. Open `/tools/review/index.html`.
3. Use the group *Chapter 6 inventory enhancement*:
   - each pickup where it is offered;
   - the cabinet after keeping the handle;
   - each departure holding all four.
4. Captures: Orphan branch `review/ch06-inventory-captures-20261211` (`cf793e0`; README index; never merge), 20 Chromium full frames:
- each pickup just after taking it;
- the kept-handle cabinet (new text over the approved installed-handle frame: the requested variant);
- each departure holding all four (the runtime stands);
- the four inspection placeholders.

The runtime slot stand draws the item's name in 96 px, so long names are cut off ("EMERG…"). That is the engine's existing dev placeholder, replaced by the slot art.

## 8. Merge (after the owner's approval, including the artwork)

1. Section 5, steps 1–4 on both branches.
2. Merge the storyboard PR normally.
3. Re-pin this branch to the merge commit (`sync.js pull --rev <merge>`; content unchanged). Run the content QA.
4. Merge this PR normally.
5. Reconciliation, as for Chapters 4–6: storyboard production paths for the new records, `sync.js publish`, re-pin.

The public game is not deployed.
