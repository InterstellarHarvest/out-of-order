# 117 — Chapter 8 (There Goes the Neighborhood) gameplay integration

**Date:** 2026-12-27.

**Authorization:** owner, 2026-12-27. The Chapter 8 narrative, the artwork and its final revisions, all four fatality popup messages and gameplay integration on review branches are owner-approved (storyboard `58ccbbf1`, `OWNER_APPROVAL_RECEIPT.json`; art source `80d03010`).

**Review outcome:** Chapter 8 PMO review complete, 2026-12-27: approved subject to one final typography correction, the sign paragraphs of section 5. It is applied here. **Merge and deployment authorized by the owner, 2026-12-27:** storyboard PR #100, then this PR, which deploys the public game.

**Not authorized:** starting Chapter 9. The artwork reconciliation PRs (section 11, step 4) need separate approval.

**Branches:**
- **Game:** `agent/ch08-gameplay-integration-20261227`, from `main` `b7a1d00`.
- **Storyboard:** `integration/ch08-gameplay-20261227`, from `main` `eb54bafb`. Its record is storyboard docs/159.
- **Pin:** the game pins storyboard **`4e59bec00ab594b3275c7eeb5f0c156dd3a38a82`**, the merge commit of PR #100 on its `main`. Its `story/` is identical to the reviewed `20586a4`, so only revision stamps changed here.
- **Content:** `f8690faf22d9` (main) → **`4f7d5842133c`** (version 83350917).

**Result:** 60 nodes, 39 approved native files, 3 items, 4 fatalities and 10 hidden checks are playable from Chapter 7's exit to the closed front door. No engine file changed: `game/js/` is identical to main. No owner ruling was needed.

## 1. What was integrated

| Requested | Where it is |
|---|---|
| Chapter 7 street arrival and carryover | `ch7_final_exit` CONTINUE → `ch8_arrival`, on Chapter 7's own residential street image |
| Pavement works, crossing, shortcut | `ch8_pavement_*`, `ch8_crossing`; the timing clicker adds 1 to the plate check |
| Off-screen neighbor, garden, irrigation detector | `ch8_neighbor_*`, `ch8_garden*`; the maintenance cloth gives the dry crossing |
| Local shops, grocer, household account | `ch8_shops_approach`, `ch8_grocer*` |
| Bottle return and token | `ch8_bottle_*`, `ch8_token_recovered`; B04 becomes B04a |
| Post box and property forwarding | `ch8_post_*` |
| Utility bridge: token, selector handle, run, footway | `ch8_bridge_*`, `ch8_service_*`, `ch8_footway_exit` |
| Residential lane and arrival terminal | `ch8_residential_lane`, `ch8_arrival_terminal`, `ch8_arrival_record`, `ch8_arrival_correction` |
| Newspaper distributor and bulletin | `ch8_news_*` |
| Residential houses | `ch8_residential_houses` |
| Household service truck, repair exchange | `ch8_refuse_service`, `ch8_repair_*` |
| Refuse alternatives: stapler, cartridge, bulletin, around | `ch8_refuse_*` |
| Last houses, street lighting, rubber band | `ch8_last_houses`, `ch8_street_lighting`, `ch8_lighting_*` |
| Arrival outside the front door | `ch8_front_door`, END CHAPTER 8., BEGIN AGAIN |

**The neighbor stays off screen:** no conversation mode, portrait or cast entry exists for them.

## 2. Storyboard activation

Storyboard docs/159 has the detail. Two things changed in chapter files, both recorded and reversible:
- `ch7_final_exit`'s one BEGIN AGAIN became one CONTINUE into Chapter 8; its narration is unchanged;
- Chapter 8's metadata is activated and its four popup statuses went from `draft` to `owner-approved`.

No approved wording changed. The later sign paragraphs (section 5) add blank lines only.

## 3. Sync and importer

| Change | Where |
|---|---|
| Chapter 8 is consumed (allowlist, lock) | `tools/story-sync/config.json` |
| Its walk policy (section 5) | `tools/story-import/import.js`, `ch08-arrival-profiles.json` |
| Its artwork is bound pending integration | `story/runtime-settings.json`, `art/neighborhood.provenance.json` |
| B04a's state | `art/neighborhood.conditional-art.json` |

`story/` and `game/content/` are generated: `sync.js pull --rev 4e59bec`, then `import.js`. No generated file was edited by hand.

**The pending binding is temporary by design.** Each record stays `approved` with `assetPath` null on the storyboard until the game merge exists. The importer binds a record only while the first SHA-256 its canonical notes name equals the installed file. Section 11 removes it.

**One defect was found and fixed during the work.** The first projection ran before the binding existed, so the four death popups had no art. The projection was run again; all four now resolve, and `validate_ch08` checks them.

## 4. Artwork verification (39 files)

Every file is a byte-for-byte copy of its approved native PNG. `validate_ch08` checks each one's SHA-256, git blob, byte count, size and colour type, and that its canonical record names those bytes. `run_ch08_qa` compares each on screen, pixel for pixel, in Chromium and Firefox: scenes at exact 4×, Focus A at 1×, death art at exact 2×. Item images are checked as decoded at native size.

- **C02** is v02. The v01 candidate is not in the repository.
- **B04a** shows whenever `ch8_service_token_taken` is true: with the token held, after a reload, and with the token spent. The last case cannot happen in play, because the bridge is past the point of no return from the grocer. It is proved on a constructed state.
- **E03**, the front door, is installed unchanged as the Chapter 9 exterior reference.
- **The residential street** is Chapter 7's file, used directly (`f4bb8e33…`).
- **No enlargement or preview is installed.** The Chapter 8 art folders hold exactly these 39 files.
- **Every earlier PNG** is identical to game main's.

| ID | File (`art/`) | Kind | Size | SHA-256 | Used by |
|---|---|---|---|---|---|
| A01 | `scenes/neighborhood/pavement_works.png` | scene | 314×206 | `0deccde40b47d12113c3eaef41361f34505ccec711d29049d5e62119dcb61d67` | 6 nodes |
| A02 | `scenes/neighborhood/pedestrian_crossing.png` | scene | 314×206 | `f6c75dd2364e80dd0cc6df9e755b938204db1736a66fc7777d8d081008d8fe8c` | 1 nodes |
| A03 | `scenes/neighborhood/neighbor_gate.png` | scene | 314×206 | `06a602af533b690e5eded13299b84966ee28fbe1dbf64feb7c135fb26a25d35e` | 2 nodes |
| A04 | `scenes/neighborhood/neighbor_garden.png` | scene | 314×206 | `d8db8b3230d01965399b571190deb2fc4cad217c67a59707a604cfc962318fb1` | 4 nodes |
| A05 | `focus/neighborhood/pavement_reconditioner.png` | focus | 564×278 | `bec3d2754f24185ef9b4bab25cfc44de36f2676e37fe4d2d2c8eae82f494b76d` | `ch8_pavement_machine` |
| A06 | `focus/neighborhood/irrigation_detector.png` | focus | 564×278 | `1fd4a0727b43517361be850c24f96218e933ef53f887f7dab39658c61ab633ff` | `ch8_garden_detector` |
| B01 | `scenes/neighborhood/local_shops.png` | scene | 314×206 | `5ce7a239d4338b196d7d1346af736d6396721582689fc7c1d3397db5a8ca1399` | 4 nodes |
| B02 | `scenes/neighborhood/automatic_grocer.png` | scene | 314×206 | `dac54d3f01d339faed1d81615995d82d6e4ce7d1dff9615d1c6133f5a2421baf` | 6 nodes |
| B03 | `scenes/neighborhood/next_block.png` | scene | 314×206 | `7da5ac2f51ea773626220fde4305e6649a5df096e9ca33fdc71c4df89fbe7567` | 1 nodes |
| B04 | `focus/neighborhood/bottle_return.png` | focus | 564×278 | `5d3a4a8fe61ec958552bc44dec708e178da00cecc801c52af591805d055c82e5` | `ch8_bottle_return` |
| B04a | `focus/neighborhood/bottle_return/states/bottle_return_empty.png` | focus state | 564×278 | `1dbc4d0f3c6a63916586b4ec3644968e6517e94c776f524a4b959acedb5e9c22` | `ch8_bottle_return` once the token is taken |
| B05 | `focus/neighborhood/post_box.png` | focus | 564×278 | `e9fb1a64441ac06543019409e34b80b47b7c3db8a6e9c35ee2e002bc9e2836fd` | `ch8_post_box` |
| B06 | `items/neighborhood/ch8_local_service_token_slot.png` | item-slot | 96×96 | `0a312c82a9d7049a5703025af613df1891d5a0721409997e1c205a3902641151` | inventory slot |
| B07 | `items/neighborhood/ch8_local_service_token_inspect.png` | item-inspect | 565×451 | `692c35387934e55a37d476f8dee9dd45293a41d51b16b71ed735bd0ca1f5bb56` | inventory inspection |
| C01 | `scenes/neighborhood/utility_crossing.png` | scene | 314×206 | `0f1f9e00dd4ab9a572b779a9a2045f6c9d9c728490a5b26e0494b7324d469143` | 6 nodes |
| C02 | `scenes/neighborhood/service_footway.png` | scene | 314×206 | `fad04a2b371257b895c336581da6ce27b7b86950c453bc2814540bc93bf85729` | 3 nodes |
| C03 | `scenes/neighborhood/residential_lane.png` | scene | 314×206 | `6dc8ae290bb01cf6e020b93c618aba61cb9c89e6408c2c41a0c75a9deb7ded5a` | 1 nodes |
| C04 | `scenes/neighborhood/arrival_terminal.png` | scene | 314×206 | `4158003a1d495b5a29b510a65f3377270e1e1a373eb6e08f3f115f9fe512d180` | 3 nodes |
| C05 | `focus/neighborhood/bridge_control.png` | focus | 564×278 | `99a050d28e193df89949c6355912b63475d2c9b246dec7d40768c9f77e5de88a` | `ch8_bridge_control` |
| C06 | `focus/neighborhood/service_indicators.png` | focus | 564×278 | `e86c4ef0a5777c912a5ffd1c526c8a825685f1efbb708fd469bfacea2456d804` | `ch8_service_indicators` |
| D01 | `scenes/neighborhood/newspaper_distributor.png` | scene | 314×206 | `d0343f66812f815e962922b5ea0ea62149bd2f479099f808ad9901313c34bbc5` | 7 nodes |
| D02 | `scenes/neighborhood/residential_houses.png` | scene | 314×206 | `39a062c71ce254b2415b321612d7855fbad7c7b3be4d65656128309dc2638e7d` | 1 nodes |
| D03 | `scenes/neighborhood/household_service_truck.png` | scene | 314×206 | `3c101690f357dfe4437def466393ad02799764c17c6b5cf45fa80a491c5e1347` | 8 nodes |
| D04 | `focus/neighborhood/news_headline.png` | focus | 564×278 | `b532dd7647f0e04a3e8aabb522ab1e053cd1d378bb232b19fe9321cd1ef4fb55` | `ch8_news_headline` |
| D05 | `focus/neighborhood/news_sample.png` | focus | 564×278 | `13756be12bcfaaa66ac34244d57ebeef3b7fd19a9b0a97cfcc1a89d8b9366b96` | `ch8_news_sample` |
| D06 | `focus/neighborhood/repair_exchange.png` | focus | 564×278 | `cfa9cc3c91c546b9a1f3f4ea9f1366d162b58e9483d301d5a92b4f7acfe6b0a4` | `ch8_repair_window` |
| D07 | `focus/neighborhood/refuse_label.png` | focus | 564×278 | `fe3a3a3475caeb2415d6befdd88a98c0541952473d11c73ff72a2352f0382bf1` | `ch8_refuse_label` |
| D08 | `items/neighborhood/ch8_evening_bulletin_slot.png` | item-slot | 96×96 | `e62b6b62c9b11a9d64aa4a79ffe5acb89fac4129693b1ebcb301fafd0c2ef384` | inventory slot |
| D09 | `items/neighborhood/ch8_evening_bulletin_inspect.png` | item-inspect | 565×451 | `7d19c34b6c78a86be8a26aace32e8b33494ebf0e940b45636c7b9dd5a3af64e7` | inventory inspection |
| D10 | `items/neighborhood/ch8_household_washer_slot.png` | item-slot | 96×96 | `b2691ee17762f05d85c7512b6ae946e6f2738e0db19a41e14d440eb4cba750e5` | inventory slot |
| D11 | `items/neighborhood/ch8_household_washer_inspect.png` | item-inspect | 565×451 | `a96c29d10dbb4ed84dd8f3aa2cb60235a079b52834c247bb487f2f85416d9fad` | inventory inspection |
| E01 | `scenes/neighborhood/last_houses.png` | scene | 314×206 | `ea96185e68ac8825019799299589bfd63a2d12ca79e80f9a528d2fed81f41fd2` | 1 nodes |
| E02 | `scenes/neighborhood/street_lighting.png` | scene | 314×206 | `0b22992c16344b684fd6eccae00636acb851714ed0d54695e5785084fb0edc45` | 4 nodes |
| E03 | `scenes/neighborhood/own_front_door.png` | scene | 314×206 | `f650100fd1b02258d15db04b40edcffb332422afadd386afdb195a387aff4b72` | 1 nodes |
| E04 | `focus/neighborhood/lighting_control.png` | focus | 564×278 | `582d0e550aa70e8a1496ab78001e547475b482d805832081a888b5fa48ed5295` | `ch8_lighting_control`, `ch8_lighting_band_offer` |
| F01 | `deaths/ch8_surface_restored.png` | death-screen | 314×206 | `758725c5bc7219e5266137b2b24c6c8bd3f34da2bf117e360456ee39f6b16e02` | death popup |
| F02 | `deaths/ch8_deposit_received.png` | death-screen | 314×206 | `7d49b124e8449a874f08397242c319158b6803ea83fc64c99461904bb63da252` | death popup |
| F03 | `deaths/ch8_no_interruption.png` | death-screen | 314×206 | `9124063f49d2b9d3d8cf8a0081d4c3b9249000cb54802e82f5ec77037ba63bc4` | death popup |
| F04 | `deaths/ch8_breaking_news.png` | death-screen | 314×206 | `03dafe868e18e8969953ab034388b2fc1bd93d9277ff6d79d2d47c2d6e87034f` | death popup |

## 5. Narrative coverage

- **The importer walks Chapter 8 exhaustively.** Unlike Chapters 6 and 7, it is not a sampled "witness" chapter: every reachable combination of its choices, items and check outcomes is visited from six arrival profiles (each Chapter 7 exit route, with no items and with all 16 earlier items the chapter reads) and from every genuine Chapter 7 ending. Prologue to Chapter 7 is proved exactly as on main.
- **Build totals:** 9 chapters, 914 nodes, 61 of 61 endings reached, 143 checks, no dead end.
- **Chapter 8:** 60 nodes, 140 cards, 19 SHOW / USE entries, 10 checks, 5 endings.
- **Popup copy** equals the approval receipt, character for character.
- **Prologue to Chapter 7** equal game main's build, except `ch7_final_exit`'s one card.

**Sign paragraphs (final typography correction).** Every standalone sign or display text now has its own paragraph: 54 signs, 53 edited runs, in 28 nodes. That covers the 21 places the review named, and the same treatment in action results.
- **Source:** storyboard `20586a4`. Only blank lines at the edges of the sign runs were added. Without them the chapter file is byte for byte the approved text; `validate_ch08` proves it by hash.
- **Kept as written:** line breaks inside a sign, inline mentions of a sign within a sentence, machine speech in quotation marks (`ch8_pavement_information`), and the END CHAPTER 8. line.
- **Fit:** no line or paragraph is larger than its panel. The narration panel holds 16 lines and the close-up panel 6; longer passages use the existing CONTINUE pages. Because of the added blank lines, one narration passage (`ch8_utility_crossing`) and eight close-up passages now take one more page.
- **Page turns in close-ups:** that panel breaks every six lines, as before, so some long signs continue on the next page. The engine was not changed.

| Hidden d6 check | Needs | Pass | Fail |
|---|---|---|---|
| `ch8_pavement_plate` | 4, +1 if timed | `ch8_pavement_success` | SURFACE RESTORED |
| `ch8_bottle_token_reach` | 5, +1 if examined | `ch8_token_recovered` | DEPOSIT RECEIVED |
| `ch8_bridge_handle_card` | 3 | `ch8_bridge_held` | `ch8_service_footway` |
| `ch8_bridge_handle_use` | 3 | `ch8_bridge_held` | `ch8_service_footway` |
| `ch8_bridge_run` | 4 | `ch8_bridge_ran` | NO INTERRUPTION TO SERVICES |
| `ch8_news_screwdriver_card` | 2 | `ch8_news_taken` | `ch8_news_missed` |
| `ch8_news_screwdriver_use` | 2 | `ch8_news_taken` | `ch8_news_missed` |
| `ch8_news_spoon_card` | 4 | `ch8_news_taken` | `ch8_news_missed` |
| `ch8_news_spoon_use` | 4 | `ch8_news_taken` | `ch8_news_missed` |
| `ch8_news_bare_hand` | 5 | `ch8_news_taken` | BREAKING NEWS |

**Four full walks** go from `ch7_final_exit` to the front door and together take every value of the four route flags:

| Walk | Opening | Bridge | Refuse | Lighting |
|---|---|---|---|---|
| `token-stapler` | crossing | token | stapler | ordinary |
| `handle-cartridge-band` | garden, dry | selector handle | cartridge | rubber band |
| `dash-bulletin` | pavement shortcut | run | bulletin | ordinary |
| `footway-around` | garden, wet | service footway | around | ordinary |

## 6. Inventory coverage

`validate_ch08` visits 177,809 states from the full kit and from no items, on six dice seeds that make every check both pass and fail. In every state, each item is held at most once, gained only where it is given and lost only where it is consumed.

| New item | Gained | Lost | READ |
|---|---|---|---|
| LOCAL SERVICE TOKEN | bottle return: boathook, or a reach | spent at the bridge | no |
| EVENING BULLETIN | news sample: screwdriver, teaspoon, or a pull | attached to the refuse label | yes: the front page opens, the item stays |
| HOUSEHOLD REPAIR WASHER | repair window, for the broken bits | never | no |

Each is given once. Standing at the source again, nothing offers it.

| Carried item | In Chapter 8 | Afterwards |
|---|---|---|
| Boathook | recovers the token | kept |
| Pocket periscope | examines the bottle return (+1) | kept |
| Selector handle | holds the bridge, or fails toward the footway | kept either way |
| Property claim ticket | requests forwarding | kept |
| Examiner badge | opens the terminal's diagnostic | kept |
| Family portrait | is verified at the terminal | kept |
| Flathead screwdriver, teaspoon | free the bulletin | kept, pass or fail |
| Red stapler | origin check; fixes the refuse label | kept |
| Rubber-band ball | one band holds the lighting control | kept; only the band is used |
| Named desk plant | is watered in the garden | kept |
| Timing clicker, maintenance cloth, termination notice | time the plate, wet the detector, are shown to the neighbor | kept |
| Broken property bits | are exchanged for the washer | consumed |
| Foam-release cartridge | clears the refuse foam | consumed |

## 7. Fatalities

SURFACE RESTORED, DEPOSIT RECEIVED, NO INTERRUPTION TO SERVICES and BREAKING NEWS use the existing popup unchanged: frozen pixelated backdrop, darkening, 628×412 art, RETRY, CHECKPOINT and EXIT. RETRY restores the deciding state. CHECKPOINT restores the arrival with the inventory carried in. Both start a new attempt with new dice, and neither replays the printer.

## 8. Transitions and saves

- **Form 27B-6** plays once at the boundary, with nine chapters and `08 THERE GOES THE NEIGHBORHOOD` typed as the new row.
- **All three Chapter 7 exit routes** cross with inventory, item marks, flags, checks and seed unchanged. The eight Chapter 7 fatal endings do not.
- **The front door** offers only BEGIN AGAIN until Chapter 9 exists. No home interior or Chapter 9 content was added.
- **Saves from main.** 65 Chapter 7 saves written by game main `b7a1d00` migrate at the same node with everything kept, and its exit saves cross into Chapter 8. A save resting on main's last screen now offers CONTINUE.

## 9. QA

All runs were local: macOS, Node 20.20.2, Chromium + Firefox, muted. No paid CI was used; CI skips draft PRs.

| Rerun on the corrected text (content `4f7d5842133c`) | Result |
|---|---|
| **`run_ch08_qa` (new)** | **Chromium 610/610, Firefox 610/610** |
| **`validate_ch08` (new)** | **291/291** |
| `run_ch07_qa` | 1260/1260 (630 per browser) |
| `run_ch04_qa` | 224/224 |
| `run_story_qa`, `run_death_controls_qa`, `run_locked_cards_qa` | 148/148, 106/106, 147/147 |
| `run_printer_preload_qa`, `run_main_menu_qa`, `run_presentation_qa` | 60/60, 64/64, 28/28 |
| `run_end_presentation_qa`, `validate_assets` with browsers | pass, 100/100 |
| Every other content suite in `qa.yml` (24 steps) | all pass |
| Story import suite | 110/110 |
| Import, `sync.js verify`, `verify --online`, storyboard drift | pass |
| Review starts: full rebuild compared with the committed files | byte-identical, all 5 files |

| Passed on `6609368f313a`, not repeated | Result |
|---|---|
| `run_ch06_qa`, `run_ch06_inventory_qa` | 374/374, 166/166 |
| `run_ch05_qa`, `run_ch03_qa` | 130/130, 248/248 |
| `run_ch02_routes_qa`, `run_ch02_art_qa` | 346/346, 224/224 |
| `run_ch01_routes_qa`, `run_ch01_art_qa` | 154/154, 164/164 |
| M2 reception fixture, polish lab | 528/528, 143/143 |
| Layout lab | only its 8 known failures, as on main |

- **Negative controls.** In a throwaway copy, one changed byte in C02, one in B04a, one changed popup word and a changed END CHAPTER 8. were each caught by the check meant for it, and nothing else failed.
- **Why some suites were not repeated.** They play Prologue to Chapter 6 or fixtures that do not use the story. The correction changes only Chapter 8 text, and no engine file or image changed.
- **One timing miss, fixed in the suite.** In the first run on the corrected text, Chromium's check of one death popup read its picture's size before the picture had loaded. The pixel comparison of that same popup passed. The suite now waits for the picture; the size and pixel checks are unchanged.
- **New checks for the sign paragraphs.** Signs stand alone in the authored text, in the transcript and on screen. No line or paragraph is larger than its panel, and each passage is shown to its end.
- **How the runs were split.** Independent suites, browsers and importer sections ran at the same time. No check was skipped or shortened for speed.
- **Updated expectations in older suites.** Chapter 7's exit now leads into Chapter 8, and chapter lists, totals and pins include Chapter 8. No check was removed. Two named exceptions were added, in the form earlier chapters use: the card id `control` in the engine-vocabulary check, and `/` in `ch8_bridge_control`'s text in the glyph check.

## 10. Reviewing

1. Check out this branch and serve the repository root: `python3 -m http.server`.
2. Open `http://localhost:8000/tools/review/index.html` (development only) and pick a start:
   - **Chapter 7 exit -> Chapter 8 (Form 27B-6):** four starts. Press CONTINUE for the printer, then play. Each note lists the inputs of a full walk to the front door.
   - **Chapter 8 nodes / Focus A / artwork state:** every node, and the emptied bottle return.
   - **Chapter 8 inventory**, **hidden rolls** (each check, passing and failing) and **fatal endings**.
3. Each start stands one input before its moment, and its note names that input. Nine starts use the full-kit arrival profile, because no genuine review playthrough carries that item; they say so.
4. To play from the beginning, open `/game/index.html`.
5. Screenshots: branch [`review/ch08-gameplay-captures-20261227`](https://github.com/InterstellarHarvest/out-of-order/tree/review/ch08-gameplay-captures-20261227), screenshots only, never merged. Section 8 shows the sign paragraphs.

## 11. Merge and reconciliation (after the owner's approval)

1. Merge the storyboard PR normally (never squash or rebase). Its `main` publishes to Pages.
2. Re-pin this branch to the storyboard merge commit: `node tools/story-sync/sync.js pull --rev <merge>`. Only revision stamps may change; the content hash stays `4f7d5842133c`. Move the suites' storyboard pins, then rerun the content job and `run_ch08_qa.js`.
3. Merge the game PR normally. **This deploys the public game**, so it needs the owner's explicit go-ahead.
4. Reconcile in separate PRs, as for Chapters 5–7:
   - storyboard: `assetPath` = `suggestedFilename` for the 38 records; the four death sources and the death export; `sync.js publish --storyboard` from the merged game commit;
   - game: re-pin, drop `pendingArtBindings`, mark `art/neighborhood.provenance.json` RECONCILED, and move the QA pins to the reconciled form. The four deaths then leave `build.art`, as for earlier chapters.

## 12. Remaining issues

The owner has accepted items 1 to 3. None of these blocks the merge.

1. **Some scenes stay the same after an action.** The news sample is still in its slot once taken, and the service truck and refuse bin do not change. This follows the approved artwork plan, whose only extra variant is B04a.
2. **`/` draws as `-`** in the bridge control's text. This is the existing glyph ruling, as in Chapter 5.
3. **B04a with the token already spent** cannot be reached in play; it is proved on a constructed state only.
4. **Some long signs in close-ups cross a page turn.** The close-up panel shows six lines at a time, as before. The most visible case is the repair window, where a wrapped sign line leaves "MATERIAL" at the top of the second page. Avoiding it would need a wording or engine change.
5. **Older open items, unrelated to Chapter 8:** issue #42 (a Firefox timing race in the M2 fixture) and the layout lab's 8 known failures. Both exist on main.

## 13. Merge and artwork reconciliation (2026-12-27)

**Authorization:** on 2026-12-27 the owner approved merging storyboard PR #100 and game PR #55, including publication of the storyboard and deployment of Chapter 8 to the public game. The owner then approved the reconciliation (storyboard PR #101, this game PR #56) the same day. **Not authorized:** Chapter 9 production.

- **Storyboard:** PR #100 merged as `main` `4e59bec00ab594b3275c7eeb5f0c156dd3a38a82` and published.
- **Game:** PR #55 was re-pinned to `4e59bec` (revision stamps only) and merged as `main` `d109b73e4e6179db25985f2e2aa453bb18a13b1b`, with the same tree as its tested head `a756cbe` (CI run 52206153033, all 13 jobs).
- **Deployment:** main's QA run 52212438885 passed, and Pages run 52215817184 deployed `d109b73`. All published files match that commit byte for byte.
- **Storyboard reconciliation:** PR #101 merged as `main` `487209e2e2225934f88716878096caac67b61142` (parents `4e59bec` + `d0d3998`) and published by Pages run 52218403202; the live story files match it byte for byte.

**This branch**, `agent/ch08-art-reconciliation-20261227` (from `d109b73`), follows the Chapter 7 precedent (docs/116 section 14):

- **Pin:** `sync.js pull --rev 487209e2e2225934f88716878096caac67b61142`, the merge of storyboard PR [#101](https://github.com/InterstellarHarvest/CYOA-storyboard/pull/101). The branch was first tested on `8c953a4`, that PR's last `story/` commit; the re-pin moved only revision stamps. There the 38 records are `integrated` at their production paths, published from game main `d109b73`.
- **Binding:** `story/runtime-settings.json` no longer has `pendingArtBindings`. `art/neighborhood.provenance.json` is marked RECONCILED and keeps its earlier text.
- **Build:** content `4f7d5842133c` is unchanged and the built story object is identical to main's, so saves are unaffected. The 34 story images are built from their canonical paths with no binding. The four death screens leave `build.art` and reach the popup through the death runtime, as in earlier chapters. Build sources go from 19 to 18.
- **Images:** no PNG changed. B04a stays a conditional reference.
- **QA expectations** now assert the reconciled form in `validate_ch03`, `ch05`, `ch06`, `ch07`, `ch08`, `validate_story_import`, `qa-sync` and `validate_ch04_redesign`. No check was removed.

| Check on this branch, rerun on the merged pin except where noted | Result |
|---|---|
| Content job (25 steps, all but the import suite, run in parallel) | all pass |
| `validate_ch08`, `validate_ch07`, `validate_ch06`, `validate_ch05`, `validate_ch03` | 291/291, 767/767, 389/389, 270/270, 453/453 |
| `qa-sync` | 33/33 |
| Story import suite | 110/110 on `8c953a4` (12 sections, run in parallel); CI reruns it on the merged pin |
| `run_ch08_qa` | Chromium 610/610, Firefox 610/610 |
| `run_death_controls_qa`, `run_presentation_qa`, `run_end_presentation_qa` | 106/106, 28/28, pass on `8c953a4`; CI reruns them |

**Preview banner.** The public game keeps its "DRAFT PLAYABLE PREVIEW - NOT APPROVED CANON" banner until final release preparation (owner's ruling, 2026-12-27).

**Chapter 8 is complete.** Merging PR #56 redeploys the public game with the same story and images. Next is the Chapter 9 narrative, which starts outside the closed front door.
