# Out of Order · Artwork polish
Game 7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e · Storyboard cdc281f6ec6e58d0927509841bb89bc8958af78a · Release review 91330ae6a5266633db2f14ab955f4cf2d566835b. See [release register](https://github.com/InterstellarHarvest/out-of-order/blob/91330ae6a5266633db2f14ab955f4cf2d566835b/docs/final-release/REGISTER.md). Review only. Keep all source files immutable. Nate decides each finished image. No activation, merge or deployment.

|Batch|Work approved|Status|
|---|---|---|
|A|FR41 existing layer, FR42 dining, FR43 lounge, FR44 shared fatality|v01 approved by Nate|
|B|FR45–47, FR48 only after runtime confirmation|Queued|
|C|FR50–54|Queued|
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
