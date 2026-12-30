# Out of Order · Artwork polish
Game 7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e · Storyboard cdc281f6ec6e58d0927509841bb89bc8958af78a · Release review 91330ae6a5266633db2f14ab955f4cf2d566835b. See [release register](https://github.com/InterstellarHarvest/out-of-order/blob/91330ae6a5266633db2f14ab955f4cf2d566835b/docs/final-release/REGISTER.md). Review only. Keep all source files immutable. Nate decides each finished image. No activation, merge or deployment.

|Batch|Work approved|Status|
|---|---|---|
|A|FR41 existing layer, FR42 dining, FR43 lounge, FR44 shared fatality|v01 approved by Nate|
|B|FR45–48, runtime overlap confirmed|v01 approved by Nate|
|C|FR50–54|v01 approved by Nate|
|D|FR59 binding, FR60, FR62, FR63 subject to browser evidence|Queued|
|E|FR64, FR65 subject to fitted review|Queued|

FR49 and FR55 verification only. FR56–58 deferred. FR61 belongs to narrative. Keep the automobile red and Chapter 9 unchanged.

## Batch A · Chapter 1 · v01

Opened 3687fe2d32d3c0bb465fc3da844d2021de025f78. Source game lock fa13b6e2, preview 32f44aeb1bb0. All twelve source PNGs inspected match story/game-integration.json SHA-256. See game docs/54, storyboard docs/102, 103, 105 and story/artwork.draft.json, story/chapters/chapter-01.draft.json and Final Release ART-01 through ART-05. Candidate paths are relative to this register. Commit of record is the introducing commit for A/v01. No replacement is active.

|Issue|Node|Native PNG|Decision|
|---|---|---|---|
|FR41|exit_named_plant|314×206 layer on 314×206 base|Composite approved by Nate|
|FR42|dinner_arrival|564×278 RGB|Approved by Nate|
|FR43|comfort_offer|564×278 RGB|Approved by Nate|
|FR44|exit_chair_fatal via chair_locked|314×206 RGB|Approved by Nate|

### FR41 · [Open door at 4×](A/v01/Exit-4x.png)

Left is current and remains correct for showroom_reset and exit_showroom_reset. Right uses the existing transparent pedestal at (0,0), unchanged. The base and rug align. Only 2,110 pixels differ. This preview must never replace public_exit. Keep plant_adoption with desk_plant held and plant_registered_as_resident false. After give_named_plant_to_house consumes it, show that same layer only on exit_named_plant with plant_registered_as_resident true. No ownership test there. Verify adoption, transfer, restored exit, both reset nodes and Chapter 2 callback in Chromium and Firefox. Static proof only.

### FR42 and FR43 · [Four portraits](A/v01/four.png) · [4× detail](A/v01/Speakers-4x.png)

Foyer and gallery above dining and lounge. Originals left, candidates right in the two comparison rows. Remapped each existing woven pattern to a bounded warm ramp inside the rounded opening. Inspected at native and 4×. Green lamps, switches, cases and room pixels outside the masks unchanged. FR42 changes 18,085 pixels and FR43 changes 18,193. Retain both scene-specific House dialogue bindings and leave narrative scenes alone.

### FR44 · [Popup at 2×](A/v01/Rest-2x.png)

Compared to living_quarters/chair at native and checked the popup pair at 2×. Local edge contrast on garden, cabinet and chair surfaces changes 8,396 pixels. Retained the drape and folds. Zero differences in both protected tread and control rectangles (58×46 at 77,142 and 33×20 at 215,132). Keep one shared deathScreens:house_of_tomorrow/rest_assured illustration for voluntary rest and both failed escape paths. Verify all three and restore after integration.

### SHA-256 inventory

- FR41 · `art/scenes/Ch1_house_of_tomorrow/utility_exit/public_exit.png` · `0ad83a23a5ee0a52ccd2e53e00c19727f8f51153eb666143714646686f97d034` · reuse unchanged
- FR41 · `art/scenes/Ch1_house_of_tomorrow/foyer/foyer_named_plant_pedestal.png` · `e1c42ce00d5fe2ad95d98f74529abb3796be4e2be8ecd9f023844851afa4b4d2` · reuse unchanged
- FR42 · `art/portraits/Ch1_house_of_tomorrow/house/dining_conversation.png` · `33d7ed46c679bfbf9708edf84608cdf256a1eb22a213b55dd57825b9b6ec1f7a` → [FR42.png](A/v01/FR42.png) · `0e3aa7ad8a0fe628ffc1b80638abeea6e9b7f9e834a97b9b5dea32eeff519a78`
- FR43 · `art/portraits/Ch1_house_of_tomorrow/house/lounge_conversation.png` · `a3d55c565d98fa92a8829100e3f0d255b72ff2963b30dd505be687df3a358bbb` → [FR43.png](A/v01/FR43.png) · `8421714949c65cf6746fc231706a3589aec9a578a9bff9abab9fa876dc467115`
- FR44 · `art/deaths/Ch1_house_of_tomorrow/rest_assured_voluntary.png` · `7f469efa40548568af5dfe3c11602b9c6293282d9574caa5f36fc37113e72d9c` → [FR44.png](A/v01/FR44.png) · `ff3fe764d998506f5618f0833d6257f53dbe8fdd79158b654d46e0564e57609d`

Nate approved FR41–44 at 6d611ed6d91ecc115a80f2b037074cd9d99ca0b0. Preserve v01. Coordinate future registration, export, pin and browser checks with Final Release PMO and Claude. No browser verification claimed here.

## Batch B · v01

Batch A approval commit 02bfe44367b1f085f04177ea7c96994998785e5a. Baseline and release review unchanged. All 24 reference PNGs match story/game-integration.json. Consulted storyboard artwork.draft.json and prologue-00.draft, chapter-02.draft, chapter-03.reboot-candidate plus production story.generated.js. SHA-256 values below refer to PNG bytes.

|Issue|Chapter and target|Native canvas|Review|
|---|---|---|---|
|FR45|Prologue personal_effects_handoff|314×206 RGB|Approved by Nate|
|FR46|Prologue reception_directions gives wc_key, all later slots|96×96 RGBA|Approved by Nate|
|FR47|Ch2 gardener_arrival, gardener_choices, gardener_review, gardener_review_result, gardener_promotion|314×206 RGB|Approved by Nate|
|FR48|Ch3 attendant_honest only|564×278 RGBA|Approved by Nate|
|FR49|Ch3 record_scanner → record_scanner_result|Verification only|Discrepancy reproduced, no art authorized|

- [FR45 at 4×](B/v01/Handoff-4x.png) · Painted a two-line plaque above the box. 772 pixels within x135–177 y85–102. EXIT, hooks and anonymous label preserved.
- [FR46 at 4×](B/v01/Key-4x.png) · [Inventory wells at native scale](B/v01/keys.png) · Rebuilt ring, metal bow, shaft and teeth with discrete highlights. 1,242 changed pixels. WC and tag remain readable. Last two wells show current and proposed. Preserve the inspection image, paper tag and all item data.
- [FR47 at 4×](B/v01/Bureau-4x.png) · Matched conveniences_bureau lettering, sparse rules and seal in the narrower perspective. 892 pixels within x61–100 y111–137. Keep destruction, machine and separate portrait assets intact. FR45–47 checked statically at native and enlarged size. Retain current bindings for all three.
- [FR48 native](B/v01/desk.png) · [Reduced browser comparisons](B/v01/Printer.png) · Chromium above Firefox. Current, proposed, original service exit. The quiet vest covers the desktop below the hands. Removed 1,932 pixels in x253–377 y262–277, following the folded fingers. Register as a **new** printer-only pose, suggested sibling quiet_printer.png. Select it at attendant_honest with record_printer only. Never replace quiet.png. Ensure a distinct pose key forces the foreground to refresh on transition to attendant_honest_end and after save restoration. Idle and alarmed remain unchanged.
- [FR49 scanner](B/v01/Scanner.png) · Chromium above Firefox. Scanner and result respectively. The foreground changes from alarmed to idle. The ajar door, reader and slip persist after the closing line. Wide captures are pixel-identical across the two nodes in each browser. Refer to Final Release PMO. No replacement generated.

### Browser evidence and limitations

Isolated Playwright sessions, production profile 32f44aeb1bb0, Chromium and Firefox, 1920×1080 and 1280×720. Used the actual game scripts, stage, UI and relevant Chapter 3 layers. A temporary in-memory start at record_choices bypassed earlier chapters. Unrelated preload images outside these views used stand-ins. Used normal choice flow and advanced typing. Viewed 564×278 portrait aperture at native and 377×186 captured bounds at reduced fit. Reproduced FR48 before creating art. Swapped only the foreground for browser preview and explicitly restored the original before the service exit. All four exit captures match baseline exactly. A single persistent image swap leaks into the service exit. Integration must test real node bindings and saves separately. This is a focused local check, independent of Claude’s full QA.

### Batch B source and candidate inventory

- FR45 · `art/scenes/Ch0_the_last_good_day/workplace/personal_effects_exit.png` · `ecf8f4af9d76304c2404be1de7e9e5713662675f9b13baab0bc15afd2e3dbc04` → [FR45.png](B/v01/FR45.png) · `7092610d593d4c998f286fc0a9ef409e3d58384c669160891f22d8f33bdce704`
- FR46 · `art/items/Ch0_the_last_good_day/bathroom_pass_slot.png` · `5ad9b6f94328d645173b4f0476f4bdde0bac07d4415ab2c7afcba36e8494355d` → [FR46.png](B/v01/FR46.png) · `586cd7fe45df4a9e0e563ec9b2f500cc1000001c974a732bb7c0176abdc9b8db`
- FR47 · `art/scenes/Ch2_biology_park/planting/groundskeeper.png` · `5f3ff412dff5b710bfbbe7a33c6f4b4de0ee815208b7854c393b546212371e95` → [FR47.png](B/v01/FR47.png) · `b1419c4c929eef9ba6a3b051b0edda3ccb2683b7e323672d67ea3c99a0499af7`
- FR48 · `art/portraits/Ch3_the_peoples_pavilion/pavilion_attendant/quiet.png` · `7f00208a3a96628f18fd23f079913dcb706e0e220db081d4cb438107f15bdf90` → [FR48.png](B/v01/FR48.png) · `25bf408b5ce26bb8c86270eb2d6098fbc53a9db43d4397c6780236d2aaafccb3`
- FR49 unchanged · `art/scenes/Ch3_the_peoples_pavilion/restroom/record_scanner.png` · `4afe7d0b1898c1e29443d45aba20614b14951bbf91c40e9508a62dc607fcd1b3` and `art/scenes/Ch3_the_peoples_pavilion/restroom/record_scanner_portrait_background.png` · `9099383613c587c3e2e10bcc33d839f75d2aaf685f20de7e47acc21e04c877ea`

Nate approved FR45–48 at a9c7f733192ed5f4161e5e9ea0879e9ce0d9236f. FR49 remains verification only.

## Batch C · Chapters 4–5 · v01

Parent f143abcb1f2096d2e671f538150c11b0100cd944 records Batch B approval. All five are opaque 314×206 PNGs in the original RGB or indexed format. Source SHA-256 values match the integration manifest. Review images show production on the left and candidate on the right. Each decision is pending. Only after acceptance, replace the corresponding scene at its own path through the canonical artwork pipeline. Never replace equivalent images by digest.

Local Chromium preview with candidate request overrides at 1920×1080 and 1280×720 loaded the expected scene at all 17 direct node starts, with pixelated scaling. Unrelated missing assets were stubbed. This checks scene selection and sizing only. Verify full transitions, overlays and restored saves on integration. FR55 remains with Claude for dialogue visibility testing.

### FR50 · Chapter 4 · [4× comparison](C/v01/FR50-4x.png)

`hotel_seashell_room`, `hotel_seashell_inspect`, `hotel_seashell_first_attempt`, `hotel_seashell_instructions`, `hotel_seashell_complaint`, `hotel_seashell_second_attempt`, `hotel_seashell_assessment_appeal`

Matched the three fans to Focus A using the earlier bridal_lavatory.png shapes recolored in the current palette. Smooth, pronounced ribs, faint ribs. All 1,793 changed pixels lie within the three shell and contact-shadow areas. Keep three_seashells.png and all logic intact. 

- Original `art/scenes/Ch4_something_old_something_sold/bridal_suite/bridal_lavatory_redesign_20261201_base.png` · `dd319695373e354bd2574c8a72c1980f15012508efadf35cab6f58a7c4a00e09`
- [FR50.png](C/v01/FR50.png) · `a67cafda954bc7aacee6f15ea5f983f09d28d0c8b61c5a70537c1f0b4662ae26` · 40 colors · approved by Nate

### FR51 · Chapter 5 · [4× comparison](C/v01/FR51-4x.png)

`ch5_pav_cabinet`, `ch5_pav_cabinet_cleaning`, `ch5_pav_cable_fail`

New scene based on lawn and restroom. The brick supports the door. Three toggles, taped red guard and gauge remain clear above two distinct cable gauges. Keep warning in prose. Use the open view at entry to the failed pull, then leave with the representative's intervention. Check cleaning and repeat visits. Leave lawn and stand intact. Reference-guided generation reduced to native pixels with an undithered palette.

- Original `art/scenes/Ch5_for_your_protection/pavilion/control_cabinet.png` · `f0ef5d8547902fa39777ea53337dfaf6995c7b1c6232a3c5dea19ef5775db1e0`
- [FR51.png](C/v01/FR51.png) · `9cab5b1f153e02915e254e9bf08ad7eadbf1a23b5dc7833f0ffa62ba63320b46` · 44 colors · approved by Nate

### FR52 · Chapter 5 · [4× comparison](C/v01/FR52-4x.png)

`fence_release`, `fence_band`

New close view based on rising_fence. Yellow handle, spring, bare hook and wet channel read separately. The visible fence is the fixed side. Shared decision frame depicts the moment before the action even on the band route. Keep the wide fence unchanged. Reference-guided generation reduced to native pixels with an undithered palette.

- Original `art/scenes/Ch5_for_your_protection/fence/fence_mechanism.png` · `5101cbccc608de86fe9b101b231c6836dccf102c6ff84f40649640f1aab123c3`
- [FR52.png](C/v01/FR52.png) · `23652e6846b00fc6a5795e7ad83a735cbfae4f637da80f3119aece57cb0313fa` · 44 colors · approved by Nate

### FR53 · Chapter 5 · [4× comparison](C/v01/FR53-4x.png)

`ch5_boathouse_cage`, `ch5_boathouse_seal_engaged`

New inside view based on storage. Gunwale, bars, tag, back ledge and recessed catch visible. The shutter face leaves the seal state ambiguous. Retain boathouse_storage on ch5_boathouse_cage_released and verify both outcomes. Reference-guided generation reduced to native pixels with an undithered palette.

- Original `art/scenes/Ch5_for_your_protection/boathouse/boathouse_storage_cage.png` · `f9949e08030ed0455d9f203ef13a7cf3f7931cc13e3e24937037e0b9cce608fa`
- [FR53.png](C/v01/FR53.png) · `5f7458506ce3e06b022ce5804fbb58ed964c7904265effda7ad9afe3d5470ab4` · 36 colors · approved by Nate

### FR54 · Chapter 5 · [4× comparison](C/v01/FR54-4x.png)

`ch5_boathouse_dispatch`, `ch5_boathouse_dispatch_walk`, `ch5_boathouse_rear_walk`

New exterior based on boathouse, fence and Property Return. The carriage is absent, the rectangle clear and the pipe leads toward the awning. Check both walking paths and dispatch into the unchanged property_return_station. Reference-guided generation reduced to native pixels with an undithered palette.

- Original `art/scenes/Ch5_for_your_protection/boathouse/boathouse_collection_bay.png` · `f9949e08030ed0455d9f203ef13a7cf3f7931cc13e3e24937037e0b9cce608fa`
- [FR54.png](C/v01/FR54.png) · `8847afddb182a2df7d7e354ebcc863f4d83aefdd1ece7a1fda819661b1761759` · 44 colors · approved by Nate

Nate approved all five FR50–54 candidates at f8ab7a73591f06106de76e9869405003ae2ddda5.
