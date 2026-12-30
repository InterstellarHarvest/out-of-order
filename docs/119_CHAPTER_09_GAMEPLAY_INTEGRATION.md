# 119 — Chapter 9 (Home, Sweet Home) gameplay integration

**Date:** 2026-12-29.

**Authorization:** owner, 2026-12-29. The Chapter 9 narrative, all 12 images, the SIGNED FOR popup and gameplay integration on review branches in both repositories are owner-approved (storyboard art branch `614588ca`, `CH9_APPROVED_ART_BINDINGS.json`; storyboard main `ef2e7cd0`, PR #104).

**Merge and deployment authorized by the owner, 2026-12-29:** storyboard PR #105, then this PR, which deploys the public game, then the artwork reconciliation (section 12). The owner accepted every implementation decision of this record, and ruled that the DRAFT PLAYABLE PREVIEW banner stays exactly as it is: final release preparation is a separate phase.

**Branches:**
- **Game:** `agent/ch09-gameplay-integration-20261229`, from `main` `7961a19`.
- **Storyboard:** `integration/ch09-gameplay-20261229`, from `main` `ef2e7cd0`, draft PR #105. Its record is storyboard docs/161.
- **Pin:** the game pins storyboard **`d2776eef7552d324ced51dccc6af7058e1f8c122`**, the merge commit of PR #105 on its `main` (owner approval 2026-12-29). Its `story/` is identical to the reviewed `9a4186e5`, so only revision stamps changed here.
- **Content:** `6917da6d3c78` (main) → **`32f44aeb1bb0`** (version 53429423).

**Result:** Chapter 9 is the final chapter. Its 40 nodes, 12 approved native files, three hidden checks, one fatality and two surviving endings are playable from Chapter 8's front door. The game now runs from the Prologue to an ending.

## 1. What was integrated

| Requested | Where it is |
|---|---|
| Chapter 8 transition | `ch8_front_door` CONTINUE → `ch9_front_door`, on Chapter 8's own front door image |
| Entry, hall, household notice | `ch9_entry`, `ch9_hall`, `ch9_hall_notice`, `ch9_bathroom_door` |
| The welcome bath | `ch9_bathroom`, `ch9_lid`, `ch9_bath`, `ch9_plug`; the boathook saves a wet sleeve |
| Utility cupboard and service clock | `ch9_cupboard`, `ch9_roll`, `ch9_clock`, `ch9_finished`, `ch9_decline`, `ch9_token_offer`, `ch9_drain` |
| Pneumatic document cylinder | `ch9_capsule`, `ch9_capsule_focus`, `ch9_capsule_commit`; the timing clicker adds 1 to the pull |
| Optional fatality | `ch9_f01`, SIGNED FOR |
| Post routing and forwarded property | `ch9_post_clock`, `ch9_capsule_returned`, `ch9_capsule_read`, `ch9_home_claim_offer`, `ch9_home_parcel_intact`, `ch9_home_parcel_broken`, `ch9_post_clear`, `ch9_post_boundary` |
| Cistern refill: washer, selector handle, screwdriver, jug | `ch9_cistern_empty`, `ch9_refill_focus`, `ch9_refill_repaired`, `ch9_refill_manual`, `ch9_kitchen*`, `ch9_jug_refill`, `ch9_cistern_ready` |
| Final service clock | `ch9_final_clock` |
| Ending C | `ch9_ending_private` |
| Ending D | `ch9_ending_frustrated` |

**Nobody else is home.** Chapter 9 has no conversation, portrait or cast entry, and adds no item.

## 2. Owner rulings, 2026-12-29

The Gameplay PMO asked before changing anything. Each ruling is recorded, and reversible, in storyboard `docs/chapter-09/integration/CH9_ACTIVATION_161.json`.

| Question | Ruling | What changed |
|---|---|---|
| The approved pictures show the cylinder upright; two approved lines said it lay "across" the bowl. | Minimal fix. | Two words in each of two lines: "lodges **upright in** the bowl" (`ch9_capsule`) and "It is caught **upright in** the white porcelain." (`ch9_capsule_focus`). |
| The game has no sound. How are ending C's six seconds of silence shown? | A real six-second hold. | Section 5. One small engine addition. |
| The fatal node had no bathroom state, so the flooded bathroom would return behind the fatal text although the bath had drained. | Keep the drained bathroom with the cylinder. | `ch9_f01` joins the cylinder state's node list. No pixel changes. |

## 3. Sync, importer and engine

| Change | Where |
|---|---|
| Chapter 9 is consumed (allowlist, lock) | `tools/story-sync/config.json` |
| Its walk policy (section 6) | `tools/story-import/import.js`, `ch09-arrival-profiles.json` |
| Its artwork is bound pending integration | `story/runtime-settings.json`, `art/home.provenance.json` |
| Its art folder | `art/layout-map.json` (`Ch9_home_sweet_home`), the same file as the storyboard's |
| The hold (section 5) | `game/js/rules.js`, `story-flow.js`, `surfaces.js`; `tools/story-import/convert.js` |
| An empty passage no longer stalls the text (below) | `game/js/story-flow.js` |
| Curly quotation marks | `game/js/glyph-fallback.js` |

`story/` and `game/content/` are generated: `sync.js pull --rev 9a4186e5`, then `import.js`. No generated file was edited by hand.

**The pending binding is temporary by design**, as for Chapters 5 to 8. Each record stays `approved` with `assetPath` null on the storyboard until the game merge exists. Section 12 removes it.

**Three things the first validating build refused.** None needed a wording change.
- **A check id used twice.** The USE FLATHEAD SCREWDRIVER gesture shared its card's check id. On the storyboard it now has its own, `ch9_refill_screw_turn_use`, in the Chapter 8 form. Only one of the two can be rolled.
- **A result beside a check.** REDEEM YOUR CLAIM TICKET carried its one conditional result line next to its check. On the storyboard the same line now sits inside both outcomes.
- **Curly quotation marks.** The cards WRITE “ALREADY WET.” and WRITE “PERSONAL.” use characters no face has. The text keeps them; the glyph fallback draws the straight mark, as it already does for the curly apostrophe.

**One sign paragraph.** The three status lines of the household notice (`ch9_hall_notice`) ended without a blank line, so the last one, REVISED DOMESTIC SERVICE ALLOCATION: PENDING, ran into the narration after it. This is the case the owner ruled on for Chapter 8 (docs/117 section 5: a standalone sign is its own paragraph). On the storyboard two line breaks were added at the end of that sign; no word, capital, punctuation mark or line break inside it changed. It was the only one of the chapter's 32 signs not already set apart, and `validate_ch09` and `run_ch09_qa` now check them all.

**One engine defect found and fixed.** REDEEM YOUR CLAIM TICKET's only result line is conditional (the ticket unfolded from a paper hat). With a ticket that was never folded the result is a passage with nothing in it, and the text flow stopped on it: the game hung at the parcel hatch. No earlier chapter has a result made only of conditional lines, so the fault had never been reached. The flow now passes over a passage with nothing to show (`story-flow.js`, six lines). `run_ch09_qa` plays both cases in both browsers.

**One importer addition.** A walk entry may omit `match`. Chapter 9's profiles set every earlier flag and item the chapter reads, so each is laid over the first genuine arrival whatever it holds.

## 4. Artwork verification (12 files, and the front door)

Every file is a byte-for-byte copy of its approved native PNG. `validate_ch09` checks each one's SHA-256, git blob, byte count, size and colour type, and that its canonical record names those bytes. `run_ch09_qa` compares each on screen, pixel for pixel, in Chromium and Firefox: scenes at exact 4×, Focus A at 1×, the fatality at exact 2×.

- **The front door** is Chapter 8's E03 file, used directly at `ch9_front_door`. Nothing was copied or redrawn.
- **The two bathroom states** replace the base at their own nodes only. They follow the node, not the history.
- **Ending D** shows the flooded base again, whatever was cleared before. **Ending C** stays in the hall.
- **The cylinder** is the static upright B02 v02. No motion is installed, and the review GIF is not in the repository.
- **No enlargement, reference or preview is installed.** The Chapter 9 art folders hold exactly these 12 files.
- **Every earlier PNG** is identical to game main's.

| ID | File (`art/`) | Kind | Size | SHA-256 | Used at |
|---|---|---|---|---|---|
| A01 v02 | `scenes/Ch9_home_sweet_home/entrance_hall/entrance_hall.png` | scene | 314×206 | `fe131f22dec1a5225fbf2731ec05e9675cb66ee488198a604551c3f5e877fbd7` | 6 nodes, with ending C |
| A02 v01 | `scenes/Ch9_home_sweet_home/bathroom/bathroom.png` | scene | 314×206 | `8c19dc045f7796b846702e693b5a76779993e07ffe95b89e0a2a8674606020ae` | 5 nodes, with ending D |
| A03 v01 | `scenes/Ch9_home_sweet_home/utility_cupboard/utility_cupboard.png` | scene | 314×206 | `63fb7e8005654a68c105d149df5f3428bbc117e000d1d38ace29c971cd13bb77` | 15 nodes |
| B01 v01 | `focus/Ch9_home_sweet_home/utility_cupboard/service_clock.png` | focus | 564×278 | `dc5cd7bf28cf35a39d61d92b90c6a1002f06d2f6c8d9589078d4d8231b98428b` | `ch9_clock`, `ch9_finished` |
| B02 v02 | `scenes/Ch9_home_sweet_home/bathroom/bathroom_capsule.png` | scene state | 314×206 | `3afa9d790ef85b2fb25ab2b1f18359151c9bae6d6da9f6897afcdd4b8f8f0fed` | 4 nodes, with the fatality |
| B03 v01 | `focus/Ch9_home_sweet_home/bathroom/property_capsule.png` | focus | 564×278 | `abe3a9a1ba63684a1c08283e92ca4f9eceef257e00c2ad5088f19db5218b74ea` | `ch9_capsule_focus` |
| B04 v01 | `focus/Ch9_home_sweet_home/utility_cupboard/service_clock_post.png` | focus | 564×278 | `7e9158ca624ab69c8456e92213af672bf7bd717759a7aeef5c62d8d3dd5b1ff7` | `ch9_post_clock` |
| C01 v02 | `scenes/Ch9_home_sweet_home/bathroom/bathroom_clear.png` | scene state | 314×206 | `1737b3ba9f84ca4525fb9ae68b03d7ee016c370f3d49d7a4c6045554370ce03c` | 6 nodes |
| C02 v01 | `focus/Ch9_home_sweet_home/bathroom/cistern_refill_attachment.png` | focus | 564×278 | `f279e22c13dd3a9ee2344c9906371dd3fdae2e3729a79b974a2ffb533161d845` | `ch9_refill_focus` |
| C03 v01 | `scenes/Ch9_home_sweet_home/kitchen/kitchen.png` | scene | 314×206 | `c2a9e851c8b10a5e053db0642341cdb7d4a877afa2c91ae57db04128ba004813` | 3 nodes |
| D01 v01 | `focus/Ch9_home_sweet_home/utility_cupboard/service_clock_final.png` | focus | 564×278 | `80c7b1d32ec79f85521750b01b1ee9371ed694a772f98f04c3ead9ec980a61ab` | `ch9_final_clock` |
| D02 v01 | `deaths/Ch9_home_sweet_home/ch9_signed_for.png` | death screen | 314×206 | `0339b47c3eecb0360cd43951f32b2e8e682811fb4f018aab0a44eba8aaeb0d08` | SIGNED FOR popup |

## 5. The endings

**Eligibility.** At `ch9_final_clock`, SUSPEND AUTOMATIC SERVICES PENDING CORRECTION is offered exactly when `ch8_arrival_disputed` is true. ACCEPT THE RECORDED ARRIVAL is always offered and always leads to ending D.
- Only Chapter 8's correction request (`ch8_arrival_correction`) sets that flag. Nothing in Chapter 9 sets or clears it.
- Seeing the terminal, pressing NOT YET, the diagnostic, the verified photograph, any item, either route, any refill method and any roll give no substitute. A missing, false or null flag gives ACCEPT alone.
- Without the dispute the SUSPEND card is absent, not shown as locked: the clock's own text says no discrepancy is registered.
- `validate_ch09` checks this in every reachable state of the chapter (section 6), and the rules refuse SUSPEND itself without the flag.

**Ending C (`ch9_ending_private`).** The hall stays on screen, the bathroom door closed. The approved five lines are one paragraph:

> You go back to the bathroom. You step inside and close the door behind you. Six seconds pass. No bells. No instructions. Nobody applauds.

After "Six seconds pass." has been typed, nothing moves and nothing takes input for six seconds. Then "No bells. No instructions. Nobody applauds." is typed on at the end of the same paragraph, and BEGIN AGAIN is offered. There is no flush, confirmation, interruption, popup or epilogue.

**Ending D (`ch9_ending_frustrated`).** The flooded bathroom returns. The text ends "You no longer have a place of employment." BEGIN AGAIN only, no popup.

**How the hold works.**
- The storyboard node carries `"hold": { "after": "Six seconds pass.", "ms": 6000 }`. The importer and the rules accept a hold only on a narrative node, after exactly one plain line of its own text, with text following it, for a whole number of milliseconds up to 15 seconds.
- The rules name the hold on the ending's text event. The state, the transcript and the save know nothing of it.
- The flow types the paragraph up to the held line, enters a `holding` phase for the hold's length, then types the rest onto the same paragraph.
- Skipping (click, Enter, Space) finishes the typing before the hold. It never shortens the hold.
- The step is saved before the text is shown. A reload during or after the hold lands on the finished ending and is not held again.
- No other chapter has a hold, and nothing else about typing changed.

## 6. Narrative and inventory coverage

- **The importer walks Chapter 9 exhaustively**, like Chapter 8: every reachable combination of its choices, items and check outcomes, from the genuine Chapter 8 arrivals and from 30 arrival profiles. Each profile sets all ten earlier flags and all thirteen earlier items the chapter reads, once with the arrival dispute registered and once without. Prologue to Chapter 8 are proved exactly as on main.
- **Build totals:** 10 chapters, 954 nodes, 64 of 64 endings reached, 147 checks, no dead end.
- **Chapter 9:** 40 nodes, 66 cards, 9 SHOW / USE entries, 3 endings.
- **Popup copy** equals the approved bindings, character for character.
- **Prologue to Chapter 8** equal game main's build, except `ch8_front_door`'s one card.

| Hidden d6 check | Needs | Pass | Fail |
|---|---|---|---|
| `ch9_capsule_pull` | 4, +1 if timed | `ch9_capsule_read` | SIGNED FOR |
| `ch9_forwarded_parcel` | 3 | `ch9_home_parcel_intact` | `ch9_home_parcel_broken` |
| `ch9_refill_screw_turn` (card) | 4 | `ch9_refill_manual` | back to the attachment, attempt closed |
| `ch9_refill_screw_turn_use` (USE) | 4 | `ch9_refill_manual` | back to the attachment, attempt closed |

**Four full walks** go from `ch8_front_door` to an ending. Together they reach both surviving endings and take every refill, bath and cylinder route:

| Walk | Ending | Refill | Bath | Cylinder |
|---|---|---|---|---|
| `private-repaired` | C | washer | token | pulled by hand |
| `frustrated-handle` | D | selector handle | already wet | redirected |
| `private-jug` | C | jug | personal | returned to sender |
| `frustrated-screwdriver` | D | screwdriver | already wet | redirected |

**Inventory.** `validate_ch09` visits every state of the chapter from all 30 profiles, on dice seeds that make every check both pass and fail. In every state each item is held at most once, gained only at the parcel hatch and lost only where it is consumed.

| Carried item | In Chapter 9 | Afterwards |
|---|---|---|
| Boathook | lifts the bath plug | kept |
| Local service token | buys one manual drain, after a confirmation | consumed |
| Timing clicker | times the cylinder (+1) | kept |
| Property claim ticket | redeems forwarded property | consumed on redemption only |
| Household washer | repairs the refill attachment | consumed |
| Selector handle | one manual refill | kept |
| Flathead screwdriver | one attempt at the selector | kept, pass or fail |
| Desk plant | can be put on the kitchen sill | leaves the inventory only if placed |
| Evening bulletin | its headline, once more | kept |
| Emergency dinner | a line in the kitchen | kept |

**Forwarded property.** The claim is offered only with the ticket held, forwarding requested in Chapter 8, the original deposit recorded and the claim not already resolved in Chapter 5. An intact parcel returns only the deposited articles that are not the retained item and not already held. A broken parcel gives the broken bits once, or nothing if they are already held. A ticket folded into a paper hat is unfolded on redemption.

## 7. The fatality

SIGNED FOR uses the existing popup unchanged: frozen pixelated backdrop, darkening, 628×412 art, RETRY, CHECKPOINT and EXIT. RETRY restores the deciding state at `ch9_capsule_commit`. CHECKPOINT restores the arrival at the front door with the inventory carried in. Both start a new attempt with new dice, and neither replays the printer. The drained bathroom with the cylinder stays behind the fatal text and the popup.

The two surviving endings are not deaths. They have no popup and no restore points.

## 8. Transitions and saves

- **Form 27B-6** plays once at the boundary, with ten chapters and `09 HOME SWEET HOME` typed as the new row (the form prints titles without commas).
- **The front door** crosses with inventory, item marks, flags, checks and seed unchanged. The four Chapter 8 fatal endings do not lead on.
- **Saves from main.** 109 Chapter 8 saves written by game main `7961a19` migrate at the same node with everything kept. Its four recorded walks still reach the front door, which now continues into Chapter 9. A save resting on main's last screen, the front door with BEGIN AGAIN, now offers CONTINUE.
- **BEGIN AGAIN** at any Chapter 9 ending starts a new playthrough at the Prologue.

## 9. QA

All runs were local: macOS, Node 20.20.2, Chromium + Firefox, muted. No paid CI was used; CI skips draft PRs. Every result below is on the final build, content `32f44aeb1bb0`.

| Chapter 9 | Result |
|---|---|
| **`validate_ch09` (new)** | **220/220**: 8,234 states of the chapter from 30 arrival profiles, 644 final clocks, 1,000 endings |
| **`run_ch09_qa` (new)** | **Chromium 476/476, Firefox 476/476** |
| The hold, measured in the browser | one hold per ending C, six seconds (6.0 to 6.4 s allowed), typed and with the typing skipped; a click, Enter, Space, skip and choose during it change nothing; a reload during or after it is not held again |

| Content job (every step of `qa.yml`) | Result |
|---|---|
| Import, `sync.js verify`, `verify --online`, glyph ink | pass |
| Story import suite | 111/111 |
| `validate_ch08`, `validate_ch07`, `validate_ch06`, `validate_ch06_inventory` | 291/291, 767/767, 389/389, 233/233 |
| `validate_ch05`, `validate_ch04_redesign`, `validate_ch03` | 270/270, 533/533, 453/453 |
| `validate_story`, `validate_route` (v1 and v2), `validate_ch02_routes` | 195/195, 49/49 and 49/49, 157/157 |
| `validate_ch01_art`, `validate_ch02_art`, `validate_art_layout` | 261/261, 326/326, 12/12 |
| `validate_locked_cards`, `validate_main_menu`, `validate_death_controls` | 13/13, 20/20, 45/45 |
| `validate_presentation_capabilities`, `validate_assets`, `qa-sync`, CI artifact policy | 33/33, 62/62, pass, 272/272 |

| Earlier chapters in the browser (Chromium + Firefox) | Result |
|---|---|
| `run_ch08_qa` | 610/610 in each (it now crosses the front door into Chapter 9) |
| `run_ch07_qa` | 630/630 in each |
| `run_ch06_qa`, `run_ch06_inventory_qa` | 187/187 in each, 166/166 |
| `run_ch05_qa`, `run_ch04_qa` | 65/65 in each, 112/112 in each |
| `run_ch03_qa`, `run_ch02_routes_qa`, `run_ch02_art_qa` | 248/248, 346/346, 224/224 |
| `run_ch01_routes_qa`, `run_ch01_art_qa` | 154/154, 164/164 |
| `run_story_qa` (the whole story, now to a Chapter 9 ending) | 76/76 in each |
| `run_death_controls_qa`, `run_end_presentation_qa`, `run_presentation_qa` | 106/106, pass, 28/28 |
| `run_printer_preload_qa`, `run_locked_cards_qa`, `run_main_menu_qa` | 60/60, 147/147, 64/64 |
| `validate_assets` with browsers, M2 reception fixture, polish lab | 100/100, 528/528, 143/143 |
| Layout lab | only its 8 known failures, as on main |

| Other | Result |
|---|---|
| Review starts: full rebuild | 648 starts, 69 of them Chapter 9 |
| Public site rehearsal (`tools/pages/site.js build` and `check`; nothing deployed) | pass: 861 files, all ten chapters preload, 685 images decode |
| Storyboard PR #105 | all 29 review steps pass locally and in its CI |

- **How the runs were split.** Independent suites ran at the same time. For the long suites Chromium and Firefox ran as separate processes. No check was skipped or shortened.
- **Updated expectations in older suites.** Chapter 8's front door now leads into Chapter 9, and chapter lists, totals and pins include Chapter 9. The one pending art binding is Chapter 9's. No check was removed. One named exception was added in the form earlier chapters use: the card id `done` in the engine-vocabulary check.
- **`qa-sync`** used a made-up Chapter 9 as its unauthorized chapter. It now uses a made-up Chapter 10.
- **Faults found by the new suites during the work**, both fixed and described in section 3: the empty passage that stalled the game at the parcel hatch, and the sign that ran into the narration.

## 10. Reviewing

1. Check out this branch and serve the repository root: `python3 -m http.server`.
2. Open `http://localhost:8000/tools/review/index.html` (development only) and pick a start:
   - **Chapter 8 front door -> Chapter 9 (Form 27B-6):** four starts. Press CONTINUE for the printer, then play. Each note lists the inputs of a full walk to its ending.
   - **Chapter 9 final clock and endings:** the clock with and without the dispute, ending C (the hold), and ending D from both.
   - **Chapter 9 nodes / Focus A:** every node, with both bathroom states.
   - **Chapter 9 inventory**, **hidden rolls** (each check, passing and failing) and the **fatal ending**.
3. Each start stands one input before its moment, and its note names that input. Twelve starts use one of the walk's arrival profiles, because no genuine review playthrough carries that item or flag; they say so.
4. To play from the beginning, open `/game/index.html`.
5. Screenshots: branch [`review/ch09-gameplay-captures-20261229`](https://github.com/InterstellarHarvest/out-of-order/tree/review/ch09-gameplay-captures-20261229), screenshots only, never merged. Sections 4 to 7 there show the final clock, the hold, both endings and the fatality.

## 11. Remaining issues

None of these blocks the merge. Items 1 to 3 are for the owner to confirm.

1. **Applied without a ruling, in the form of earlier rulings.** The sign paragraph in the household notice, the two importer-contract corrections, the curly quotation marks and the empty-passage fix (section 3). Each is recorded and reversible.
2. **The suspension notice is read in the hall.** A choice's result is typed after the move to the next scene, as everywhere in the game. So AUTOMATIC SERVICES SUSPENDED and the line after it appear in the hall, above the ending's own paragraph, not at the clock.
3. **The form prints `09 HOME SWEET HOME`.** Form 27B-6 prints titles without commas, as it does for Chapter 4.
4. **A sign's own line breaks are paragraph breaks.** Each line of a multi-line sign stands alone with a blank line between, as in Chapter 8.
5. **Rooms do not change after small actions.** The plant on the sill, the jug, the boathook and the opened parcel hatch are told in text. This follows the approved artwork plan, whose only variants are the two bathroom states.
6. **The preview banner.** The game still shows "DRAFT PLAYABLE PREVIEW - NOT APPROVED CANON" (owner's ruling of 2026-12-27: until final release preparation). Chapter 9 completes the story, so that decision is now due.
7. **No end screen.** Each ending offers BEGIN AGAIN, as authored. There are no credits or closing card.
8. **Older open items, unrelated to Chapter 9:** issue #42 (a Firefox timing race in the M2 fixture; it passed in this run) and the layout lab's 8 known failures. Both exist on main.

## 12. Merge and reconciliation (after the owner's approval)

1. Merge storyboard PR #105 normally (never squash or rebase). Its `main` publishes to Pages.
2. Re-pin this branch to the storyboard merge commit: `node tools/story-sync/sync.js pull --rev <merge>`. Only revision stamps may change; the content hash stays `32f44aeb1bb0`. Move the suites' storyboard pins, then rerun the content job and `run_ch09_qa.js`.
3. Merge the game PR normally. **This deploys the public game**, so it needs the owner's explicit go-ahead.
4. Reconcile in separate PRs, as for Chapters 5–8:
   - storyboard: `sync.js publish --storyboard` from the merged game commit, then `ch9-art-integration.mjs --apply` (`assetPath` = `suggestedFilename` for the 12 records, the death source, the previews moved) and the death export;
   - game: re-pin, drop `pendingArtBindings`, mark `art/home.provenance.json` RECONCILED, and move the QA pins to the reconciled form. The death then leaves `build.art`, as for earlier chapters.

## 13. Merge and artwork reconciliation (2026-12-29)

**Authorization:** on 2026-12-29 the owner approved merging storyboard PR #105 and game PR #58, including publication of the storyboard and deployment of Chapter 9 to the public game, and the artwork reconciliation in both repositories. The owner accepted every implementation decision of this record. **Owner's ruling:** the DRAFT PLAYABLE PREVIEW banner stays exactly as it is; final release preparation is a separate phase. No credits, end screen or new gameplay were added.

- **Storyboard:** PR #105 merged as `main` `d2776eef7552d324ced51dccc6af7058e1f8c122` and published (Pages run 52661373946). The live story files and the 12 Chapter 9 images match it byte for byte.
- **Game:** PR #58 was re-pinned to `d2776ee` (revision stamps only; content `32f44aeb1bb0` unchanged) and merged as `main` `272fc6a4a38eab6905a3f0e609ee01707851b8be`, with the same tree as its tested head `838f1d0` (CI run 52662075096, all 15 jobs).
- **Storyboard reconciliation:** PR #106 merged as `main` `fa13b6e2a8a315a0915fd75d422d6d09ba74f7e9` (parents `d2776ee` + `d387ca5`) and published by Pages run 52672418175. Record: storyboard docs/161 section 7.

**This branch**, `agent/ch09-art-reconciliation-20261229` (from `272fc6a`), follows the Chapter 7 and 8 precedents (docs/116 section 14, docs/117 section 13):

- **Pin:** `sync.js pull --rev fa13b6e2a8a315a0915fd75d422d6d09ba74f7e9`, the merge of storyboard PR #106. There the 12 records are `integrated` at their production paths, published from game main `272fc6a`.
- **Binding:** `story/runtime-settings.json` no longer has `pendingArtBindings`. `art/home.provenance.json` is marked RECONCILED and keeps its earlier text.
- **Build:** content `32f44aeb1bb0` is unchanged and the built story object is identical to main's, so saves are unaffected. The 11 story images are built from their canonical paths with no binding. The death screen leaves `build.art` and reaches the popup through the death runtime, as in earlier chapters. Build sources go from 20 to 19.
- **Images:** no PNG changed. Both bathroom states keep their node lists and the five close-ups their nodes. The front door is still Chapter 8's own file, byte for byte. Both art layout maps name `Ch9_home_sweet_home`.
- **QA expectations** now assert the reconciled form in `validate_ch03`, `ch05`, `ch06`, `ch07`, `ch08`, `ch09`, `validate_story_import`, `qa-sync` and `validate_ch04_redesign`. No check was removed.

| Check on this branch, on the merged pin | Result |
|---|---|
| `validate_ch09`, `validate_ch08`, `validate_ch07`, `validate_ch06`, `validate_ch06_inventory` | 220/220, 291/291, 767/767, 389/389, 233/233 |
| `validate_ch05`, `validate_ch04_redesign`, `validate_ch03`, `validate_ch02_art` | 270/270, 533/533, 453/453, 326/326 |
| `validate_death_controls`, `validate_art_layout`, `qa-sync` | 45/45, 12/12, pass |
| Import, `sync.js verify`, `verify --online` | pass |
| Story import suite and every browser suite | this PR's CI (the complete QA workflow) |

**The preview banner** is unchanged, as the owner ruled.

**Chapter 9 is complete.** Merging this PR redeploys the public game with the same story and images. The story is playable from the Prologue to either ending.

## 14. Closeout: deployment and final live verification (2026-12-30)

**Final revisions.** Storyboard `main` `fa13b6e2a8a315a0915fd75d422d6d09ba74f7e9`. Game `main` `7c857d18fd2dc973dbf57e3f91c5dab9e6b8c96c` (reconciliation PR #59, parents `272fc6a` + `0c7acdb`). Game content `32f44aeb1bb0`. The game pins storyboard `fa13b6e2`. This section is a documents-only change on top of `7c857d1`; it runs no QA and deploys nothing.

| Step | Result |
|---|---|
| Storyboard PR #105 | merged `d2776eef`; Pages run 52661373946 |
| Game PR #58 | CI run 52662075096, 15/15 jobs; merged `272fc6a4`; main QA run 52669860501; Pages run 52676480257 |
| Storyboard PR #106 (reconciliation) | CI green; merged `fa13b6e2`; Pages run 52672418175 |
| Game PR #59 (reconciliation) | CI run 52683154934, 15/15 jobs on `0c7acdb`; merged `7c857d18`; main QA run 52691335275; Pages run 52699829068 |

**Two things CI found on the reconciliation branch, both in the suites, neither in the game.**
- `run_ch09_qa` read an inventory slot picture a moment before it had loaded (475/476 in Chromium on the first run). It now waits for the picture, then reads it.
- `validate_story_import` still counted Chapter 9's 11 story images as bound. They are counted among the integrated now.

**Artwork after reconciliation.** All 12 Chapter 9 records are `integrated` on the storyboard at their production paths, each proved byte for byte against the merged game. The 12 live previews hash to the approved files. The Chapter 8 front door is unchanged (`f650100f…`). Both art layout maps name `Ch9_home_sweet_home`. The game has no pending art binding.

**Final live verification**, on the public sites, one stream at a time:

| Check | Result |
|---|---|
| Storyboard: live files against `fa13b6e2` | 39 of 39 checked files identical; Chromium and Firefox: 10 chapters, all 40 Chapter 9 nodes with decoded artwork, 12 records integrated, both bathroom states, the hold, the approved fatality, no error |
| Game: every published file against `7c857d18` | 863 of 863 identical |
| Game: live content | `32f44aeb1bb0` |
| Old saves on the live game (18 saves written by the previous public build: one each from the Prologue and Chapters 1 and 2, two each from Chapters 3 to 6, three from Chapter 7, four from Chapter 8) | Chromium 54/54, Firefox 54/54: each loads at its node with inventory, marks and flags; an old front-door save crosses into Chapter 9 after the printer with everything intact; the preview banner is on screen at every one |
| `run_ch09_qa` driven against the live game | Chromium 476/476, Firefox 476/476 |

The live Chapter 9 run covers: the printer hand-off; four whole walks to both surviving endings; every item interaction and roll; both bathroom states; SIGNED FOR with its approved picture, RETRY and CHECKPOINT; ending C only with the dispute, its six-second hold and "Nobody applauds."; ending D with and without the dispute, on the flooded bathroom; BEGIN AGAIN from both endings; no console error or failed request.

**One transient fault, not in the game.** On the first Chromium pass of the old saves, minutes after the deploy, GitHub Pages answered 503 for one image and the game stopped at its loading error. The file was on the site and identical; the pass was repeated and passed 54/54. A reload recovers.

**Unchanged by owner's ruling:** the DRAFT PLAYABLE PREVIEW banner. No credits, end screen, ending redesign or new gameplay were added. Final release preparation is a separate phase.

**Kept:** the review screenshots branch `review/ch09-gameplay-captures-20261229`, the merged integration branches on both remotes, and every approval record.

**Open, unrelated to Chapter 9:** issue #42 (a Firefox timing race in the M2 fixture) and the layout lab's 8 known failures.

**The story is publicly playable from the Prologue to either Chapter 9 ending.**
