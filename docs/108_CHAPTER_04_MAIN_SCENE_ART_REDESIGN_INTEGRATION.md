# 108 — Chapter 4 approved main-scene artwork redesign: game integration (game issue #32)

**Date:** 2026-12-02. **Branch:** `agent/ch04-art-redesign-integration-20261202`, from game main `f8bb064`. **Status (2026-12-03):** merged (game main `d108834`), published and reconciled (storyboard main `8beb057`); re-pinned in section 13.

**Sources, pinned:** public storyboard `2c0ebc4b276398765db4226e50f575c4f4e6c2e4`, the merge of storyboard PR #60 (QA run 46797439658 passed):
- the integration receipt `docs/chapter-04/art-regeneration/completion/STORYBOARD_INTEGRATION_RECEIPT_20261201.json`, copied byte for byte as [docs/108_ch04_storyboard_integration_receipt_20261201.json](108_ch04_storyboard_integration_receipt_20261201.json) (git blob `f65b791a`);
- the owner signoff `FINAL_MAIN_SCENE_ART_SIGNOFF_20261201.md` and the selection manifest `FINAL_MAIN_SCENE_ART_SELECTION_20261201.json`;
- the exact PNG bytes from the storyboard's `assets/selected/` package.

**Continuity intake (section 12):** re-pinned to storyboard `5f6c255ed9e7b56e6d3a03a9d404de03568b9a79`, the merge of storyboard PR #85. It adds six continuity frames and four quiet aliases and makes one wording change, under the owner approval receipt.

**Not done, by instruction:**
- no artwork generated, recoloured, resampled or edited;
- no narrative change;
- Chapter 5 not enabled;
- no merge into game main.

## 1. Result

| Area | Outcome |
|---|---|
| Frames | All 30 approved frames are installed at their registered game paths and match the receipt byte for byte (SHA-256, git blob, size, decoded 314×206, fully opaque). |
| Bound frames | 24 are bound by their canonical node states at the receipt's 109 nodes. |
| Unbound bases | The 6 empty bases (restroom, ballroom, loading dock, loading lane, service alley, upper salvage) are installed, hash-checked and reported as unbound. They are not shown and not reported as integrated, because every authored node of those scenes uses an action state. |
| Dispatch | One beat-aware layer over the canonical node states (section 4). |
| Masking | No old base image is shown at any redesigned node. The only pre-redesign images a redesigned node can show are the six preserved game-owned states (section 6). |
| Unchanged | Narrative, items, cast, portraits, Focus A, INSPECT, deaths, item art, transitions, saves and every earlier chapter are byte-identical to game main. Every file under `art/` at game main is unchanged; the integration only adds files and rewrites one dispatch file. |

## 2. Re-pin (`sync.js pull --rev 2c0ebc4…`)

| File | Change |
|---|---|
| `story/artwork.draft.json` | The 30 redesign states under the 16 existing scene ids: status `approved`, layer `replace`, `selection` = the receipt nodes, or `null` for the 6 unbound bases. The 16 base records stay `integrated` at their original paths. |
| `story/storyboard-layout.json` | Storyboard timeline layout only; the game never reads it. |
| `story/canon.lock.json` | Revision `2c0ebc4`. `notConsumed.chapters = ["chapter-05"]`, plus Chapter 5's five items. |
| `game/content/death-presentations.generated.js` | Header revision only. Entries unchanged; no Chapter 5 death. |

No `story/chapters/*` file changed. `tools/story-sync/config.json` still consumes only Prologue and Chapters 1–4, so the Chapter 5 storyboard release in this pin is not consumed. The build lists those five chapters only.

The content hash moved from `f36c40e5e9f1` to `ad95a0aaea3d` because of the new scene and art states. Chapters, items, cast, initial state, files and marks hash identically to main (`validate_ch04_redesign.js`, group *unchanged*).

## 3. Installed frames (exact bytes)

| # | Scene | State | Game path | SHA-256 | Git blob | Bytes | Nodes |
|---:|---|---|---|---|---|---:|---:|
| 1 | lobby | base | `…/states/lobby_redesign_20261201_base.png` | `c30f9b549dc0ae3756291a1ce2c6f67c83398cb1514426cbf6997a3bb456323d` | `3a5abe9f35df` | 53367 | 29 |
| 2 | restroom | base | `…/states/restroom_redesign_20261201_base.png` | `ed8508459669e3101fd1be0170a9acc875b3eb4a154a1825cf4acfc1fff6c66b` | `e237b9ef772f` | 37533 | unbound |
| 3 | service_passage | base | `…/states/service_passage_redesign_20261201_base.png` | `39691a57e5d12dc4b2e5980c06b55754e77bc25232280593d7a7706e72350b8b` | `3e11a3e774f6` | 53685 | 3 |
| 4 | ballroom | base | `…/states/ballroom_redesign_20261201_base.png` | `8a9319c2d4509a2839f57d04e2e706ccddfce9f49aaae515b26d0a7beb5effb6` | `aec9c6cacc6d` | 63599 | unbound |
| 5 | loading_dock | base | `…/states/loading_dock_redesign_20261201_base.png` | `95800360f4678afe74b77326c9e5a1d4e80c4cfcbbc7c0c25b5c27d67591905a` | `3f1bfa056556` | 62256 | unbound |
| 6 | loading_lane | base | `…/states/loading_lane_redesign_20261201_base.png` | `1c56bf51a0dd5662823f3bd666368f1919462583da643c67eadacdc0ee2ca57e` | `dde0fd550584` | 34373 | unbound |
| 7 | service_alley | base | `…/states/service_alley_redesign_20261201_base.png` | `dfd9d79d4ad369932f7d010d8401a643c96677abd72d2d1507cd5898d3e18d31` | `23493d4f90ae` | 28415 | unbound |
| 8 | staff_lavatory | base | `…/states/staff_lavatory_redesign_20261201_base.png` | `6205b609e561bade91a885bd8bad2275c230fd78f7de0c35d1575a1c6ddeb016` | `3147bb7f27d7` | 29103 | 1 |
| 9 | bridal_lavatory | base | `…/states/bridal_lavatory_redesign_20261201_base.png` | `dd319695373e354bd2574c8a72c1980f15012508efadf35cab6f58a7c4a00e09` | `ec5eb3b65882` | 34488 | 7 |
| 10 | upper_salvage | base | `…/states/upper_salvage_redesign_20261201_base.png` | `8014af6a3cfe8fc916d716c11e65f2b20127f448ec9e5335e13cef5116e63830` | `572f8a990005` | 52924 | unbound |
| 11 | bridal_dressing_room | base | `…/states/bridal_dressing_room_redesign_20261201_base.png` | `6838b99be2afb3ae909cc041e796b649bf24cc158ad2f229ad62c170ea60ede4` | `dca277cc361f` | 42838 | 14 |
| 12 | maintenance | base | `…/states/maintenance_redesign_20261201_base.png` | `0296fb20dfe9fe266facfb6e8318043163cea1b9b840daf798485685353eba6d` | `e6f979cb980b` | 49770 | 9 |
| 13 | public_corridor | base | `…/states/public_corridor_redesign_20261201_base.png` | `b1b0d299fb1e82de6ba007e1747e07fac798b3058a665f0836dbcfe3a04a2ca9` | `1e3d2a3fb797` | 42579 | 1 |
| 14 | service_stairs | base | `…/states/service_stairs_redesign_20261201_base.png` | `3e0801139d73534b0d07027e0057d392591b4c9994532014636439dae488ba79` | `17a8969cddd2` | 45144 | 1 |
| 15 | boiler_access | base | `…/states/boiler_access_redesign_20261201_base.png` | `01bc60ee2176cde40de964d4e1054e738c90d2a1f4de987a57e7b92fd2e2e0b7` | `a99bd0f51055` | 56235 | 2 |
| 16 | boiler_room | base | `…/states/boiler_room_redesign_20261201_base.png` | `ba6faf8bb5b93fad0c24429a5d2730dd3483e3f427bc37baadef3bd22381796f` | `6ad8b2e34b26` | 57783 | 5 |
| 17 | restroom | contained | `…/states/restroom_redesign_20261201_contained.png` | `841378293610080795a136362966d26ed4632a4ee8fca051dbb8e00b43bcb8c7` | `b3ef17504e32` | 25384 | 6 |
| 18 | restroom | active_jet | `…/states/restroom_redesign_20261201_active_jet.png` | `86e56ab0b3eef95bbe2b6ca860f4cf0ff78ab69b9aeadc960d98df08a944287d` | `3c26bf8102b3` | 25438 | 2 |
| 19 | restroom | flooded_eddie | `…/states/restroom_redesign_20261201_flooded_eddie.png` | `cf8c55fb0b6e90c41b4f1b62c7df63cc96d856d8b4807dfcd3c0ff25e5d2ea76` | `2850270b46aa` | 37835 | 1 |
| 20 | restroom | crane | `…/states/restroom_redesign_20261201_crane.png` | `5775df40ff44d8bb4f03dc956cb42697891cce317f1859ed769e2b5777e7c822` | `f942826c8639` | 25246 | 3 |
| 21 | service_passage | porter_chair | `…/states/service_passage_redesign_20261201_porter_chair.png` | `67c77316984f366774c316010bbf89f87e2c8c2e950cfc8373ee26e65d1877c0` | `ceb6acdae5ff` | 56140 | 12 |
| 22 | public_corridor | flooded | `…/states/public_corridor_redesign_20261201_flooded.png` | `f114c280c50b794fc922c03178332693bf297dbd1b0b1789ed59f89a0f2a99e5` | `726deabd8a94` | 50041 | 1 |
| 23 | staff_lavatory | sold | `…/states/staff_lavatory_redesign_20261201_sold.png` | `abf24393c02ceec54eb952bd3097a4127c7b5b9f6a4844703f7901cd45912572` | `b4b2b4a8207a` | 31183 | 1 |
| 24 | staff_lavatory | permit | `…/states/staff_lavatory_redesign_20261201_permit.png` | `0ca027deb47eea7b5c2da1c8ac73897d7d1cc1489376891fd50c78d19a2dc0d6` | `24f97927b6cb` | 31612 | 1 |
| 25 | service_alley | sofa | `…/states/service_alley_redesign_20261201_sofa.png` | `c83cb3a5cb1efd48b9cf170ebd7d0fd3c8e5bf37203463270149c546fa00e572` | `9f5b607d42c5` | 31160 | 1 |
| 26 | service_alley | delivery | `…/states/service_alley_redesign_20261201_delivery.png` | `04e08f415eed4a342d2bb9056f8e2044c276e69ed55f0e0f5bd16702b2ecd4f9` | `ddae63085bda` | 32392 | 1 |
| 27 | loading_lane | crew | `…/states/loading_lane_redesign_20261201_crew.png` | `980b6e8d308095569c319787eba8d8ca221fc76049ce927e5d1dd4e3155d92fa` | `864e84b56146` | 26587 | 1 |
| 28 | loading_dock | cake | `…/states/loading_dock_redesign_20261201_cake.png` | `cd4787b8e3597a9550a34af690e2f3a750cc8773351d17dd314493a643eca531` | `e608f916a866` | 37357 | 3 |
| 29 | ballroom | organizer_florist | `…/states/ballroom_redesign_20261201_organizer_florist.png` | `2c3e9df85a7c375abf93433f2daef15a645f4d7444450d45a82bc2195e376aaf` | `8bd591331045` | 36679 | 2 |
| 30 | upper_salvage | clerk | `…/states/upper_salvage_redesign_20261201_clerk.png` | `4764c97c41c858d82b61051ebc6f33e87d4e3a24b9b58a9a32d4d0bb7d590060` | `0a7fe07c85df` | 31478 | 2 |

## 4. Dispatch: base, canonical node state, game-owned beat state

`js/story-flow.js` draws, in precedence order:
1. the first holding game-owned state (`art/grand_bellevue.conditional-art.json`, beat-aware, `Rules.artAt`);
2. otherwise the canonical scene state the node selects (`assets.sceneStates`, from the storyboard selection);
3. otherwise the scene's base image.

This build uses that precedence as it is; the dispatch contract is unchanged (the one runtime fix, section 10, only reorders a phase update):

- **Canonical node states carry the receipt's mapping.** All 109 node assignments come from the storyboard registry unchanged.
- **The game-owned file adds only what a node-level state cannot express:** a different approved frame before or after an authored text beat inside one node. Those references point at the same approved redesign files (`source.record` names the canonical state), so a beat state never shows anything the storyboard did not select for that scene. One file therefore has two registry keys (`scene:<S>#<state>` and `cond:scene:<S>#<ref>`). `validate_assets.js` EF-A1 allows exactly that pair, in the same scene, when the reference's `source.record` names that state; a third key, another scene, or a reference naming a different state is still a duplicate (two new negative controls). The file is installed once.
- **No new state is conditioned on a flag, item or check.** The validator proves every beat text begins exactly one paragraph or run of its node.
- **Node-entry effects are not used as cues.** `hotel_wheel_return` and `hotel_key_master_cabinet` set `ch4_restroom_leak: contained` on entry, so the leak flag cannot mark "before shutoff". The beat does.

### Timed states (the receipt's runtime open issue 1 and issue step 3)

| Node | Before the beat | Beat (first words typed) | From the beat |
|---|---|---|---|
| `hotel_restroom_plumber` | restroom · contained (canonical) | "A violent jet of water erupts" | restroom · active jet |
| `hotel_stall_lot_claimed` | restroom · contained (canonical) | "Something shifts overhead." | restroom · crane |
| `hotel_wheel_return` | restroom · active jet | "One turn. A second." (`until`) | restroom · contained (canonical) |
| `hotel_key_master_cabinet` | restroom · active jet | "Inside is a single large red lever." (`until`) | restroom · contained (canonical) |
| `hotel_staff_lavatory_move_boxes` | staff lavatory · base (boxes) | "She begins removing boxes." (`until`) | staff lavatory · SOLD (canonical) |
| `hotel_staff_lavatory_temporary_use_permit` | staff lavatory · SOLD | "She places her clipboard on the toilet seat." (`until`) | staff lavatory · permit (canonical) |

**"Active or flood before shutoff":** I added candidate states showing the flooded-Eddie frame at both shutoff nodes after a failed valve grip (`failed: ch4_restroom_valve_grip`). The exhaustive reachable-state walk refused both as never shown: once the grip fails (`hotel_valve_flood`), neither shutoff node can be reached. So before shutoff is always the active jet, and the flooded frame belongs only to `hotel_valve_flood`, where the canonical state shows it for the whole node. The candidates were removed; nothing is left unreachable.

**Static map reviewed against timing.** Every other node's canonical state is correct for the whole node:
- the plumber's restroom before the burst is the contained (dry) frame;
- `hotel_lot_receipt_study` is reached only from `hotel_wheel_buyer_lead` with the leak uncontained, so the active jet there is correct. The old build showed the base there.
- the crane frame at `hotel_stall_porter_protest`, `hotel_stall_crane_success` and `fatal_stall_final_occupancy` follows the lift.

The fatal vignette and popup for Final Occupancy are unchanged.

### Effective image at every redesigned node

Every node in the receipt, in reading order of its beats. Lobby nodes are shown for a first visit and for a visit after the doors have been removed. ⚠ OLD marks a preserved game-owned image on an old background (section 6).

| Scene | Node | Receipt frame | Effective image (and when it changes) |
|---|---|---|---|
| lobby | `entry_backstage_exit` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_lobby_view` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auctioneer_arrival` | lobby·base | lobby·base → ⚠ OLD lobby_doors_removed ← "A workman carries away the first restroom door." |
| lobby | `hotel_auction_reopen_53` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auction_testimonial` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auction_bride_ally` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auction_dispute_ticket` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auction_chair_lot31` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_vegetation_inspection` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_examiner_inspection` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_stapler_stealth` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_stapler_caught` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_staff_escort` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_chair_ring_focus` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_ring_retrieved` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_ring_slips` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_ring_in_pocket` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_ring_show_bride` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_bride_ring_handover` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_bride_ring_bathroom` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_collection_ring_to_bride` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_lot61_pod_auction` | lobby·base | first visit: lobby·base → ⚠ OLD lot61_open ← "Two porters wheel out a gleaming metal booth."<br>after doors removed: ⚠ OLD lobby_doors_removed → ⚠ OLD lot61_open ← "Two porters wheel out a gleaming metal booth." |
| lobby | `hotel_lot61_pod_escaped` | lobby·base | first visit: ⚠ OLD lot61_open → ⚠ OLD lot61_packed ← "Behind you, the booth folds inward"<br>after doors removed: ⚠ OLD lot61_open → ⚠ OLD lot61_packed ← "Behind you, the booth folds inward" |
| lobby | `fatal_lot61_folded` | lobby·base | first visit: ⚠ OLD lot61_open<br>after doors removed: ⚠ OLD lot61_open |
| lobby | `hotel_lot61_pod_declined` | lobby·base | first visit: ⚠ OLD lot61_open<br>after doors removed: ⚠ OLD lot61_open |
| lobby | `hotel_ring_inspect_inscription` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auctioneer_restroom_inventory` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auctioneer_lot14_dispute` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| lobby | `hotel_auctioneer_lot14_recall` | lobby·base | first visit: lobby·base<br>after doors removed: ⚠ OLD lobby_doors_removed |
| service_passage | `hotel_bride_service_shortcut` | service_passage·base | service_passage·base |
| service_passage | `hotel_wedding_service_shortcut` | service_passage·base | service_passage·base |
| service_passage | `hotel_water_outage_confirmation` | service_passage·base | service_passage·base |
| staff_lavatory | `hotel_staff_lavatory_storage` | staff_lavatory·base | staff_lavatory·base |
| bridal_lavatory | `hotel_seashell_room` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_inspect` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_first_attempt` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_instructions` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_complaint` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_second_attempt` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_lavatory | `hotel_seashell_assessment_appeal` | bridal_lavatory·base | bridal_lavatory·base |
| bridal_dressing_room | `hotel_bridal_room` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_door_knock` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_door_focus` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_criteria` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_false_claim` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_emergency_override` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_ring_argument` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_gown_focus` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_gown_motor` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_gown_camera` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_gown_try` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `fatal_bridal_made_to_measure` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_autofit_survived` | bridal_dressing_room·base | bridal_dressing_room·base |
| bridal_dressing_room | `hotel_bridal_door_options` | bridal_dressing_room·base | bridal_dressing_room·base |
| maintenance | `hotel_pipe_tunnel` | maintenance·base | maintenance·base |
| maintenance | `hotel_isolator_panel` | maintenance·base | maintenance·base |
| maintenance | `hotel_isolator_restrooms` | maintenance·base | maintenance·base |
| maintenance | `hotel_isolator_entire` | maintenance·base | maintenance·base |
| maintenance | `hotel_boiler_groom_encounter` | maintenance·base | maintenance·base |
| maintenance | `hotel_groom_show_ring` | maintenance·base | maintenance·base |
| maintenance | `hotel_groom_directions_to_lavatory` | maintenance·base | maintenance·base |
| maintenance | `hotel_groom_leave_behind` | maintenance·base | maintenance·base |
| maintenance | `hotel_boiler_service_passage` | maintenance·base | maintenance·base |
| public_corridor | `hotel_stall_public_corridor_walk` | public_corridor·base | public_corridor·base |
| service_stairs | `hotel_maintenance_dock_exit` | service_stairs·base | service_stairs·base |
| boiler_access | `hotel_collection_slip_unnoticed` | boiler_access·base | boiler_access·base |
| boiler_access | `hotel_collection_slip_spotted` | boiler_access·base | boiler_access·base |
| boiler_room | `hotel_boiler_pressure_intro` | boiler_room·base | boiler_room·base |
| boiler_room | `hotel_boiler_pressure_relieved` | boiler_room·base | boiler_room·base → ⚠ OLD boiler_relieved ← "He unlocks the passage." |
| boiler_room | `fatal_boiler_pressed_and_steamed` | boiler_room·base | boiler_room·base |
| boiler_room | `hotel_boiler_dispute_hold` | boiler_room·base | boiler_room·base → ⚠ OLD boiler_inspection_hold ← "He hangs a DO NOT OPERATE tag" |
| boiler_room | `hotel_boiler_staff_access` | boiler_room·base | boiler_room·base → ⚠ OLD boiler_staff_access ← "He opens the maintenance gate." |
| restroom | `hotel_restroom_entry` | restroom·contained | restroom·contained |
| restroom | `hotel_restroom_plumber` | restroom·contained | restroom·contained → restroom·active_jet ← "A violent jet of water erupts" |
| restroom | `hotel_valve_braced` | restroom·contained | restroom·contained |
| restroom | `hotel_stall_lot_claimed` | restroom·contained | restroom·contained → restroom·crane ← "Something shifts overhead." |
| restroom | `hotel_wheel_return` | restroom·contained | restroom·active_jet → restroom·contained ← "One turn. A second." |
| restroom | `hotel_key_master_cabinet` | restroom·contained | restroom·active_jet → restroom·contained ← "Inside is a single large red lever." |
| restroom | `hotel_wheel_buyer_lead` | restroom·active_jet | restroom·active_jet |
| restroom | `hotel_lot_receipt_study` | restroom·active_jet | restroom·active_jet |
| restroom | `hotel_valve_flood` | restroom·flooded_eddie | restroom·flooded_eddie |
| restroom | `hotel_stall_porter_protest` | restroom·crane | restroom·crane |
| restroom | `hotel_stall_crane_success` | restroom·crane | restroom·crane |
| restroom | `fatal_stall_final_occupancy` | restroom·crane | restroom·crane |
| service_passage | `hotel_chair_follow_collection` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_chair_staff_escort_loading` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_stairs` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_ring_focus` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_ring_porter_recovery` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_ring_stapler_recovery` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_ring_in_pocket` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_porters_groom_clue` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_staff_pass` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_staff_pass_first` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_staff_pass_recognized` | service_passage·porter_chair | service_passage·porter_chair |
| service_passage | `hotel_collection_staff_pass_authorized` | service_passage·porter_chair | service_passage·porter_chair |
| public_corridor | `hotel_flooded_public_corridor` | public_corridor·flooded | public_corridor·flooded |
| staff_lavatory | `hotel_staff_lavatory_move_boxes` | staff_lavatory·sold | staff_lavatory·base → staff_lavatory·sold ← "She begins removing boxes." |
| staff_lavatory | `hotel_staff_lavatory_temporary_use_permit` | staff_lavatory·permit | staff_lavatory·sold → staff_lavatory·permit ← "She places her clipboard on the toilet seat." |
| service_alley | `entry_presenter_help_end` | service_alley·sofa | service_alley·sofa |
| service_alley | `entry_attendant_honest_end` | service_alley·delivery | service_alley·delivery |
| loading_lane | `entry_locomotion_fail` | loading_lane·crew | loading_lane·crew |
| loading_dock | `hotel_service_arrival` | loading_dock·cake | loading_dock·cake |
| loading_dock | `hotel_service_foreman` | loading_dock·cake | loading_dock·cake |
| loading_dock | `hotel_service_park_exit` | loading_dock·cake | loading_dock·cake |
| ballroom | `hotel_bridal_organizer` | ballroom·organizer_florist | ballroom·organizer_florist |
| ballroom | `hotel_wedding_arrival` | ballroom·organizer_florist | ballroom·organizer_florist |
| upper_salvage | `hotel_upper_salvage_arrival` | upper_salvage·clerk | upper_salvage·clerk |
| upper_salvage | `hotel_upper_salvage_clerk_directions` | upper_salvage·clerk | upper_salvage·clerk |

## 5. Old conditional-reference dispositions

`art/grand_bellevue.conditional-art.json` now has 34 references: 23 bound and 11 unbound. Every file stays installed and is verified at its approved SHA-256 by the importer.

| Reference | Surface | Disposition |
|---|---|---|
| `restroom_active_leak` | scene | **Superseded → unbound.** Replaced from the same beat by the approved active-jet frame. |
| `restroom_contained` | scene | **Superseded → unbound.** The canonical contained state covers its nodes; the shutoff beats end the active jet with `until`. |
| `restroom_flood_onset` | scene | **Superseded → unbound.** The canonical flooded-Eddie state at `hotel_valve_flood`. |
| `restroom_stall_lifting` | scene | **Superseded → unbound.** Replaced from the same beat by the approved crane frame; the canonical crane state covers the following nodes. |
| `staff_lavatory_cleared` | scene | **Superseded → unbound.** The approved SOLD frame (the cleared, ribbon-tied toilet) from the same beat. |
| `staff_lavatory_permit` | scene | **Superseded → unbound.** The approved permit frame from the same beat. |
| `public_corridor_flood` | scene | **Superseded → unbound.** The canonical flooded frame at the same node. The old state had no beat, so its timing is unchanged. |
| `lobby_doors_removed`, `lot61_open`, `lot61_packed` | scene | **Preserved, bound, unchanged.** Not newly approved replacements (issue step 4). See section 6. |
| `boiler_relieved`, `boiler_inspection_hold`, `boiler_staff_access` | scene | **Preserved, bound, unchanged.** Same reason. |
| `restroom_active_leak_close`, `staff_lavatory_cleared_close`, `staff_lavatory_permit_close`, the three `boiler_*_close` and the four `threshold_*` backgrounds | portrait background | **Preserved, bound, unchanged.** Separate portrait surfaces. |
| `chair_seam_open`, `collection_ring_slipped`, bridal panel INSPECT | Focus A / inspect | **Preserved, bound, unchanged.** |
| `collection_ring_recovered`, `bridal_panel_provisional`, `autofit_manual_slack`, `bridal_panel_inspect_provisional` | Focus A / inspect | **Unbound as before** (game #27 reasons). |
| `restroom_redesign_active_jet`, `restroom_redesign_crane`, `staff_lavatory_redesign_base`, `staff_lavatory_redesign_sold` | scene | **New.** The approved redesign files, used only for the timed states in section 4. |

## 6. Unresolved visual continuity (for targeted review; nothing invented or removed)

> **Update 2026-12-02 (section 12):** the owner approved continuity corrections for items 1–4. Items 1–3 are now resolved in this build and item 4's wording is changed. Items 5 and 6 stay open: no portrait changes and no new art were approved.

1. **Lobby door removal and Lot 61 sit on the old lobby background.**
   - `lobby_doors_removed` shows from "A workman carries away the first restroom door." in `hotel_auctioneer_arrival`. From then on it covers every lobby node visited in that playthrough.
   - The three Lot 61 nodes show `lot61_open` / `lot61_packed` throughout.
   - In practice the redesigned lobby is seen until that beat, and then the old lobby returns for the rest of the chapter.
   - The issue keeps their authored behaviour. Resolving this needs either native variants of these three states on the approved lobby, or an owner ruling to retire the states. (Screens: `chromium-redesign-ch4-auctioneer-arrival.png`.)
2. **Boiler room states sit on the old boiler background.** `boiler_relieved`, `boiler_inspection_hold` and `boiler_staff_access` replace the redesigned boiler room from their beats (relieved: "He unlocks the passage."). (Screen: `…-redesign-ch4-boiler-relieved.png`.)
3. **Reused scene records still show the old bases.** These are canonical `reused` records, not part of the redesign; the receipt does not remap them:
   - `refreshment_table` → old `ballroom.png` (`hotel_commodore_bixby`, `hotel_bixby_emergency`, `hotel_bixby_trade`);
   - `wedding_entry` → old `ballroom.png` (`entry_door_reverse_end`);
   - `bridal_corridor` → old `service_passage.png` (`hotel_bridal_corridor_exit`);
   - `freight_lift` → old `upper_salvage.png` (`hotel_freight_wc_misunderstanding`).
   - Re-pointing them is a storyboard registry decision.
4. **Service Alley delivery.** `entry_attendant_honest_end` reads "arguing with a man carrying an enormous flower arrangement"; the approved frame shows a woman. Text and art are unchanged, pending owner direction. (Screen: `…-redesign-ch3-attendant_honest_end.png`.)
5. **Portrait close views next to redesigned scenes.** The restroom, staff lavatory and boiler portrait backgrounds are earlier approved art (separate surfaces, preserved by instruction). Their palette now differs from the scene above them.
6. **Staff lavatory attendant.** The old cleared/permit scene frames showed the attendant in the room; the approved redesign frames show the room only. The text beats still name her actions ("She begins removing boxes."). Behaviour is unchanged; noted for the owner's eye only.

## 7. Saves

Real saves written by game main `f8bb064` migrate into this build at the same node and continue normally: its review-start saves for every Chapter 3 ending and the eight Chapter 4 moments, all real playthroughs with real dice (`game/qa/fixtures/ch04_save_compat/`). The story version changed with the content hash, and migration is the game's ordinary path for that. The browser suite also reloads a settled redesigned moment (the crane) and gets the same frame at the same step.

## 8. QA

| Suite | Result |
|---|---|
| Story sync: up to date, projection, re-projection from the public storyboard, drift, self-test | PASS (content `ad95a0aaea3d`, storyboard `2c0ebc4`) |
| Route validation v1 / v2 | 49/49 · 49/49 |
| Rules (engine, fixtures, mutants) | 178/178 |
| Story import acceptance | 107/107 |
| Biology Park routes (engine) | 157/157 |
| Chapter 1 / Chapter 2 production art (Node) | 261/261 · 326/326 |
| Chapter 3 Pavilion (Node) | 453/453 |
| **Chapter 4 main-scene redesign (`validate_ch04_redesign.js`, new)** | **449/449** (intake 93, legacy 11, registry 32, build 31, dispatch 206, routes 45, unchanged 7, saves 24) |
| Death controls (Node) | 45/45 |
| Presentation capabilities (Node) | 33/33 |
| Assets (static / in the browser) | 62/62 · 100/100 |
| CI artifact policy | 150/150 |
| Imported story in the browser | 132/132 |
| House of Tomorrow full branch | 154/154 |
| Chapter 1 art in the browser | 164/164 |
| Rest Assured death presentation | PASS |
| Death controls in the browser | 102/102 |
| Chapter 2 art in the browser | 224/224 |
| Biology Park full routes + Inspector | 346/346 |
| Chapter 3 Pavilion in the browser | 248/248 |
| **Chapter 4 + Form 27B-6 in the browser (`run_ch04_qa.js`, with the redesign routes)** | **168/168** (Chromium + Firefox; redesign 126/126: 18 real-playthrough moments, beat timing, exact-4× pixel match, reload) |
| Presentation capabilities in the browser | 28/28 |
| M2 reception (`run_qa.js`) | 521/528. Static 44/44, Chromium 242/242. **Firefox 235/242: pre-existing.** The same choice-box scroll/thumb checks fail on untouched game main `f8bb064` (234/242 there, run the same day on this Mac). The reception plays on the v1 flow; nothing here touches it. |
| Polish lab | 143/143 |
| Layout lab | PASS (only the 8 known failures) |

Run: `node tools/ci/run-local-qa.js full` (Chromium + Firefox, macOS, Node 20.20.2), every step of `.github/workflows/qa.yml`, at `b9f980f`. The last commit adds only the receipt-pinned admission in `run_qa.js` (section 11), rerun on its own: static 44/44. Redesign screenshots, two browsers, at exact 4×: `game/qa/ch04_screenshots/{chromium,firefox}-redesign-*.png` (QA output, not committed).

New review starts (`tools/review/build-review-starts.js`, real playthroughs) cover every redesigned moment:
- auctioneer arrival, stall crane, valve flood (roll), wheel return, key cabinet, staff boxes, staff permit;
- corridor walk, loading dock, ballroom, upper salvage, porter/chair;
- boiler relieved (roll).

The Chapter 3 ending starts reach the four `entry_*` scenes.

## 9. Integration report and storyboard reconciliation (after review)

`node tools/story-sync/sync.js report` on this branch lists the 24 bound redesign frames under their canonical keys. Their four beat references are listed separately as references, and the 6 unbound bases are not listed, so they cannot be marked integrated. Its output for the branch head is attached to the PR.

`sync.js publish` writes integration evidence and `integrated` statuses to the public storyboard. Following the #27 order (game merge, then reconciliation PR), it is **not run** from this draft: the build awaits playable review and owner signoff. After approval:
1. merge;
2. `sync.js publish --storyboard <worktree>` from the merged commit;
3. `check-canon`;
4. a storyboard reconciliation PR.

The old base records stay `integrated` with their current game report until then.

## 10. One runtime fix: Focus A beat timing (`game/js/story-flow.js`)

The browser suite found a pre-existing ordering fault, which is browser- and timing-dependent:
- When a Focus A passage starts, `present()` added the passage to the presented count and refreshed the art *before* setting the phase to `typing`, and `takeContinue()` did the same for each later Focus A page.
- During that refresh, `presented()` counts every paragraph of the new passage as already presented, so any `beat` / `until` state on a Focus A node flipped at the first letter instead of at its words.

Observed in Firefox at `hotel_key_master_cabinet`: the contained frame appeared from the first letter instead of at "Inside is a single large red lever.". Main's old `restroom_contained_lever` beat had the same exposure.

The fix only reorders: the phase is set first, then the art refreshes. Nothing else in the flow changes. Narrative B and dialogue passages already set the phase first. After the fix, both browsers show the active jet until the lever words are typed. Every browser suite was rerun because of this change (section 8).

## 11. Earlier suites: what moved and why

Each change below follows from the re-pin or this integration and is written into the suite with its reason. No check was dropped or loosened beyond its stated scope.

| Suite | Change | Why |
|---|---|---|
| `validate_death_controls.js` | Content pin `f36c40e5e9f1` → `ad95a0aaea3d` | The pin's own rule: move only for an intentional canon pull. This is one: storyboard `2c0ebc4` plus the #32 dispatch. Only `assets.sceneStates` / `artStates` differ (section 2). |
| `validate_ch02_art.js` (scope) | `notConsumed.chapters` must be `["chapter-05"]`, and the story must have no Chapter 5 | The storyboard now contains Chapter 5. The lock records it as not consumed, which is what the issue requires. The check used to require an empty list. |
| `validate_ch01_art.js` (registry) | House-record counts and the House scene-state list now look only at `house_of_tomorrow/` scenes | The checks collected every scene's states. Before this pin only House scenes had any, so the 30 Grand Bellevue redesign states were miscounted as House records. |
| `validate_story_import.js` (baseline, art-status) | +24 shown redesign frames at `approved`, pinned to the receipt bytes; 23 shown conditional references (was 26: −7 superseded, +4 beat references) | Same shape as the #27 `CH4_STATUS` switch. `REDESIGN_STATUS` stays `approved` until `sync.js publish` records integration evidence (section 9), never before it. |
| `validate_assets.js` (EF-A1) | The re-timed-state exception, with two negative controls | Section 4. |
| `run_qa.js` (M2 static guard) | The 6 canonically unbound redesign bases are admitted by exact path and the SHA-256 in the storyboard receipt | They are installed but shown by no state, so neither the build's art list nor an `art/` provenance file names them. They are admitted the way the other pinned art is admitted, with no folder wildcard. |
| `run_ch04_qa.js` (reload) | After a reload, the check reads through a page-break CONTINUE before comparing frames | A reload replays the node's text from the save cursor, so the beat state times again. The crane beat sits on the second page. The check still requires the same step and node, the contained frame before the beat, and the crane after it. |
| `run_ch04_qa.js` (redesign) | Judging starts at the node's own text, after the chosen card's echo and any cross-fade | Probe: the card echo types over the previous scene, then the scene fades. That is the engine's normal step, not an actor leak. |

## 12. Owner continuity approval (2026-12-02): intake

**Source:** storyboard PR #85 (`art/ch04-final-continuity-review-20261202`, head `86ea315`, QA run `review` passed), merged 2026-12-03 as storyboard main `5f6c255` (merge commit; tree identical to the PR head; the storyboard publish run on main succeeded). Pinned: `5f6c255ed9e7b56e6d3a03a9d404de03568b9a79`. The owner replied "approve" to the consolidated review `f321f69`. Receipt: `docs/chapter-04/art-regeneration/completion/continuity_20261202/OWNER_APPROVAL_RECEIPT.json`, copied byte for byte as [docs/108_ch04_continuity_owner_approval_receipt_20261202.json](108_ch04_continuity_owner_approval_receipt_20261202.json) (git blob `69eb3837`). Handoff: `OWNER_APPROVAL_AND_HANDOFF.md` in the same folder.

Order followed, as the handoff requires: storyboard QA, then the storyboard merge (owner instruction to merge, 2026-12-02), then game intake. The intake was first verified against the PR head. It was then re-pinned to the merge with `sync.js pull --rev 5f6c255…`, and the two other pins that name the revision moved with it: the `source.revision` of the six new references and `STORYBOARD` in `validate_ch04_redesign.js`. The content hash was unchanged by the re-pin. All QA below is at the re-pinned build.

### What changed

| Item | Change |
|---|---|
| **6 continuity frames** | Six native edits of the approved masters: lobby doors removed, Lot 61 open, Lot 61 packed, boiler relieved, boiler inspection hold, boiler staff access. They are installed at `art/scenes/grand_bellevue/states/continuity_20261202_*.png`, byte-identical to the receipt (SHA-256, git blob, 314×206, opaque) and to the reviewed 1× sources. They are canonical states with `selection: null`, so the build never selects them by node. |
| **Game-owned dispatch** | The seven existing lobby / Lot 61 / boiler states (Lot 61 open has two) now name six new references, `continuity_<id>`, each with `source.record` = its canonical state. Ids, nodes, `beat`, `after` and precedence are unchanged. With each new reference mapped back to the one it supersedes, that dispatch is byte-identical to game main `f8bb064` (`validate_ch04_redesign.js`, *unchanged*). Nothing is advanced: the pod packed, the door removal, the boiler relief, the hold and the gate all switch at the same words. |
| **Earlier frames** | The six earlier references stay installed at their approved bytes and are unbound, with "superseded by the approved continuity …" naming the replacement. None can be shown any more. |
| **4 quiet aliases** | `refreshment_table` and `wedding_entry` → quiet ballroom; `bridal_corridor` → quiet service passage; `freight_lift` → quiet upper salvage. Each is a byte reuse of an approved redesign frame at its own path. They are node-selected states at exactly the six approved nodes, and no game-owned state masks them. The four `reused` base records are unchanged, and their old bases are no longer shown at any node. |
| **Wording** | `entry_attendant_honest_end`: "a man carrying an enormous flower arrangement" → "someone carrying an enormous flower arrangement". This is the only narrative change. With that phrase reverted, the whole narrative hashes to game main's. |
| **Not changed** | Portraits, including the staff lavatory's `hotel_wedding_assistant` *apologetic* views; Focus A; INSPECT; deaths; every earlier chapter; scope (Prologue–4, Chapter 5 not consumed). No art was generated. |

Content hash: `ad95a0aaea3d` → `9da6439f87df`.

### Before / after (playable, exact 4×)

Captured from real-playthrough review saves, the same save on both builds. *Before* is this PR's previous head `2c5a2c1`; *after* is this build. Each image is the scene aperture (1255×822 of the 1256×824 exact-4× frame). The masked pixel-exact proof against the native PNG is `run_ch04_qa.js`'s redesign group, in both browsers.

| Moment | Node | Capture |
|---|---|---|
| Late lobby (door removal) | `hotel_auctioneer_arrival` | [01](108_continuity_captures/01_late_lobby_doors_removed_before_after.png) |
| Lot 61 open | `hotel_lot61_pod_auction` | [02](108_continuity_captures/02_lot61_open_before_after.png) |
| Lot 61 packed | `hotel_lot61_pod_escaped` | [03](108_continuity_captures/03_lot61_packed_before_after.png) |
| Boiler relieved | `hotel_boiler_pressure_relieved` | [04](108_continuity_captures/04_boiler_relieved_before_after.png) |
| Boiler inspection hold | `hotel_boiler_dispute_hold` | [05](108_continuity_captures/05_boiler_inspection_hold_before_after.png) |
| Boiler staff access | `hotel_boiler_staff_access` | [06](108_continuity_captures/06_boiler_staff_access_before_after.png) |
| Alias: refreshment table | `hotel_commodore_bixby` | [07](108_continuity_captures/07_alias_refreshment_table_before_after.png) |
| Alias: wedding entry | `entry_door_reverse_end` | [08](108_continuity_captures/08_alias_wedding_entry_before_after.png) |
| Alias: bridal corridor | `hotel_bridal_corridor_exit` | [09](108_continuity_captures/09_alias_bridal_corridor_before_after.png) |
| Alias: freight lift | `hotel_freight_wc_misunderstanding` | [10](108_continuity_captures/10_alias_freight_lift_before_after.png) |
| Staff lavatory, boxes (full stage, apologetic portrait) | `hotel_staff_lavatory_move_boxes` | [11](108_continuity_captures/11_staff_lavatory_boxes_after_stage.png) |
| Staff lavatory, permit (full stage) | `hotel_staff_lavatory_temporary_use_permit` | [12](108_continuity_captures/12_staff_lavatory_permit_after_stage.png) |

The staff lavatory is unchanged by this intake. Its before and after differ only in the build stamp, so only the after stage is kept. The scene shows the room without the attendant, and the portrait carries her in the apologetic pose. New art for it was deferred by the owner (REVIEW.md).

### Timing preserved (the handoff's list)

| State | Beat / rule (unchanged) | Shown frame |
|---|---|---|
| `lobby_doors_removed` | after `hotel_auctioneer_arrival` "A workman carries away the first restroom door.", at the 29 lobby nodes | continuity lobby, doors removed |
| `lot61_open` | `hotel_lot61_pod_auction` from "Two porters wheel out a gleaming metal booth." | continuity Lot 61 open |
| `lot61_open_demonstration` | whole node at `hotel_lot61_pod_declined`, `hotel_lot61_pod_escaped`, `fatal_lot61_folded` | continuity Lot 61 open |
| `lot61_packed` | `hotel_lot61_pod_escaped` from "Behind you, the booth folds inward" | continuity Lot 61 packed |
| `boiler_relieved` | from "He unlocks the passage." | continuity boiler relieved |
| `boiler_inspection_hold` | from "He hangs a DO NOT OPERATE tag" | continuity inspection hold |
| `boiler_staff_access` | from "He opens the maintenance gate." | continuity staff access |

The importer's reachable-state walk proves each state is shown. The redesign suite proves each beat begins exactly one paragraph of its node. The browser suite proves the switch happens as each beat's words are typed, never before, in Chromium and Firefox.

### Firefox M2 reception: a historical baseline, not weakened

`run_qa.js` (M2 reception, `?story=reception`) has a historical Firefox baseline of choice-box failures that predates this work:

| Build | Firefox M2 |
|---|---|
| untouched game main `f8bb064` (same day, this Mac) | 234/242 |
| this PR at `b9f980f` (section 8) | 235/242 |
| this PR at the continuity intake (below) | **242/242** |

The checks that fail when it occurs are:
- thumb hidden while cards arrive;
- clicks on arriving cards ignored;
- three choices overflow;
- wheel scrolls;
- thumb tracks;
- End scrolls into view;
- the practical route and its send-off.

They are timing-sensitive scroll and arrival checks. They failed on main without this PR and passed in the final run below, so they are intermittent on Firefox, not caused or fixed by either intake. The reception plays on the v1 flow, which neither intake touches, and `run_qa.js` changed only by the receipt-pinned admission in section 11. No check was removed, skipped, retried or loosened. A future Firefox M2 failure of these checks alone is this baseline, not a regression from Chapter 4.

### QA for this intake

Run: `node tools/ci/run-local-qa.js full` at `f3a39d3`, which is every step of `.github/workflows/qa.yml`. It ran on macOS with Node 20.20.2, in Chromium and Firefox, at the re-pinned build (storyboard `5f6c255`, content `9da6439f87df`). Result: **all 33 steps passed.** QA output files (results JSON, screenshots) are not committed.

| Step | Result |
|---|---|
| Generated story up to date / story = projection of pinned revision / re-projection byte for byte / drift vs storyboard main | pass; `5f6c255ed9e7`, in sync |
| Story sync self-test, glyph table | pass |
| Routes v1 / v2, rules (engine, fixtures, mutants) | 49/49, 49/49, 178/178 |
| Story import acceptance (`validate_story_import.js`) | 107/107 (art-status 3/3, pending-binding 13/13, saves 9/9) |
| Chapter 1 / 2 / 3 art and routes | 261/261, 326/326, 157/157 routes, 453/453 |
| **Chapter 4 redesign + continuity (`validate_ch04_redesign.js`)** | **529/529** (intake 93, legacy 11, registry 32, build 31, **continuity 49**, dispatch 215, routes 65, unchanged 9, saves 24) |
| Death controls, presentation capabilities | 45/45, 33/33 |
| Assets static / in the browser | 62/62, 100/100 |
| CI artifact policy | 150/150 |
| Story in the browser, House branch acceptance | 132/132, 154/154 |
| Chapter 1 / 2 / 3 in the browser | 164/164, 224/224, 248/248 |
| Biology Park routes in the browser, death presentation, death controls in the browser | 346/346, pass, 102/102 |
| **Chapter 4 + Form 27B-6 in the browser (`run_ch04_qa.js`)** | **224/224**, Chromium + Firefox. Redesign group 182/182: 26 real-playthrough moments, including Lot 61, Lot 61 packed, the three boiler outcomes and the four aliases; beat timing; exact-4× masked pixel match against the native PNG; reload. |
| Presentation capabilities in the game | 28/28 |
| M2 reception (`run_qa.js`) | 528/528 (static 44, Chromium 242, Firefox 242; see the baseline above) |
| Polish lab, layout lab | 143/143; pass (only the 8 known failures) |

`sync.js verify` and `verify --online` both report story/ = canonical `5f6c255`.

**CI time limit:** PR run 47198139594 passed the content job. Its browser job was cut off at the 75-minute limit, 21 minutes into the Chapter 4 suite, after every earlier suite had passed in both browsers. The suite now plays 26 redesign moments per browser. The browser job limit is raised to 105 minutes, pinned by `check-qa-artifacts.js` (docs/105). No suite was skipped or loosened.

`sync.js publish` is not run, so the storyboard's game-integration report stays historical. As the handoff requires, it waits until an actual merged game build is verified (section 9). The branch's `sync.js report` output is attached to the PR.


## 13. Final synchronization: re-pin to the published reconciliation (2026-12-03)

**Order followed (section 9):**
1. Game PR #33 was normal-merged as main `d1088349fd69`, after PR CI run 47213968332 (content + Chromium/Firefox) and main push QA 47229853484.
2. `sync.js publish` ran from that merged commit.
3. `check-canon` passed.
4. Storyboard PR #86 (head `eb89ffb`, CI 47235683500) was normal-merged as storyboard main `8beb057000abe11f890fa5843c1e08ed1259dbf8`; its tree is identical to the PR head.
5. This branch re-pins to that merge with `sync.js pull --rev 8beb057…`.

**What the re-pin changes:**
- In the projection: only the 28 statuses (approved → integrated) and the revision headers. The rest of `story/` is byte-identical.
- In the generated story: the 28 `build.art` statuses and the hash of `story/artwork.draft.json` under `sources`. The content hash is unchanged at `9da6439f87df`.

**Identical to main `d108834`:**
- no PNG or other `art/` file changed;
- `game/js`, `game/css` and `index.html` are unchanged;
- the `story` object (narrative, choices, items, cast, portraits) is identical;
- `sceneStates` and the game-owned `artStates` are identical, so every conditional timing is the same;
- `build.art` is identical apart from the 28 statuses.

**Classification (the published report):**

| Records | Status |
|---|---|
| 24 bound redesign states + 4 quiet aliases (node-selected) | **integrated** (28) |
| 6 unbound redesign bases + 6 continuity frames (never node-selected; the continuity frames are shown only as game-owned references) | **approved** (12) |

**QA pins moved:**
- `validate_story_import.js`: `REDESIGN_STATUS` is now `integrated`.
- `validate_ch04_redesign.js`:
  - the pinned projection is `8beb057`;
  - the approval receipt and the six continuity references keep their approval provenance `5f6c255` (`CONT_STORYBOARD`; nothing rewritten);
  - each record's status follows its node selection;
  - a new check fixes exactly 28 integrated and 12 approved. Negative control: an alias set to `approved` and a continuity frame set to `integrated` each fail.
- Redesign suite: 530/530.

**Full local QA at `b24e62e`** (`run-local-qa.js full`, Chromium + Firefox): 32 of 33 steps passed.
- Story import: 107/107.
- Chapter 4 redesign: 530/530.
- Chapter 4 in the browser: 224/224.
- M2 reception: 521/528, with Firefox 235/242. The failing checks are the section 12 baseline (choice-box arrival/scroll/thumb/End and the practical route). This run reproduces the baseline; the earlier intake run passed 242/242. No check was changed.

`sync.js verify --online` and `status` report story/ = canonical `8beb057`, in sync with storyboard main.
