# Artwork integration map

Use [manifest.json](manifest.json) for exact paths, dimensions and SHA-256 values. Each reference is the approved source used for comparison. The target is the destination in the game. The eight new sibling filenames are proposed integration names. Preserve the same paths across registration, export and tests. The 22 entries are the complete PNG allowlist. Comparison images, scanner evidence and fixtures stay out of the game.

## Implementation only

**FR41** is the sole binding-only correction. Register the existing transparent foyer_named_plant_pedestal.png as a scene overlay on house_of_tomorrow/public_exit, native origin (0,0), only at chapter-01:exit_named_plant with plant_registered_as_resident true. The transfer consumes desk_plant. Requiring possession here hides the pedestal. Keep the original foyer rule at plant_adoption with desk_plant held and registration false. Never flatten the layer or change either reset exit.

FR49 and FR55 are verification only. The [register](REGISTER.md) records the scanner observation. Phase 4 intake reports no artwork needed for either. Preserve the captures for adjudication. FR56–58 are deferred. FR61 is a separate narrative task. Keep the red car. Coordinate FR23, FR29, FR30, FR32 and FR38 with narrative without editing text here. Keep UI, engine, release fixes and Chapter 9 outside this package.

## Existing paths

| Issue | Keep these bindings |
|---|---|
| FR42–43 | House dialogue views at dinner_arrival and comfort_offer. Leave the foyer, gallery and wide scenes unchanged. |
| FR44 | One shared rest_assured_voluntary.png death illustration for exit_chair_fatal through chair_locked. Preserve all entry paths, popup layout and prose. |
| FR45 | workplace/exit at personal_effects_handoff. |
| FR46 | wc_key slot throughout inventory after reception_directions. Keep the inspection art. |
| FR47 | biology_park/groundskeeper at gardener_arrival, gardener_choices, gardener_review, gardener_review_result and gardener_promotion. |
| FR50 | Replace only the redesigned bridal lavatory base at the seven hotel_seashell nodes listed in the register. Keep the original base and Focus A. |
| FR51 | control_cabinet at ch5_pav_cabinet, ch5_pav_cabinet_cleaning and ch5_pav_cable_fail. Preserve pavilion_lawn. |
| FR52 | fence_mechanism at fence_release and fence_band. Keep rising_fence. |
| FR53 | boathouse_storage_cage at ch5_boathouse_cage and ch5_boathouse_seal_engaged. Return to the aisle on release. |
| FR54 | boathouse_collection_bay at ch5_boathouse_dispatch, ch5_boathouse_dispatch_walk and ch5_boathouse_rear_walk. Keep the Property Return scene. |
| FR60 | ch6_complimentary_dinner_voucher inspection only. Retain its slot. |
| FR62 | Replace only auto_approach with the brass base. Apply the three regions below. |
| FR65 | neighborhood/news_sample Focus A at ch8_news_sample. Preserve the distributor scene. |

FR53 and FR54 started with identical bytes and now have different artwork. Match paths and record IDs. Never replace by digest.

## New paths and conditions

**FR48** — Add a distinct pavilion_attendant pose key quiet_printer for chapter-03:attendant_honest with pavilion_reboot/record_printer. Leave quiet.png in place. Restore the full quiet pose at attendant_honest_end on service_exit. Preserve idle, alarmed and all unrelated backdrops. Check that the pose key refreshes after a save.

**FR59** — Add the full approved active-empty composite as a separate replacement on catering/industrial_scullery. Restrict it to the existing maintenance_landing list in Chapter 6. This includes ch6_scullery_walkway, ch6_pressure_handle_step, ch6_pressure_handle_hook, ch6_scullery_tray and ch6_scullery_tray_success. Preserve all other filters on the existing states.

| State | Scene selection |
|---|---|
| Before retrieval and restoration | Original active landing with red handle |
| ch6_pressure_handle_retrieved true and ch6_handwasher_restored false | FR59 active spray with empty shelf |
| ch6_handwasher_restored true | Existing standby binding on the walkway, even after keeping the handle |

Make these selections mutually exclusive. The 18×13 shelf area in the supplied composite is already copied from standby. Do not apply a second patch.

**FR62** — On scene:transportation/auto_approach at chapter-07:ch7_auto_approach only, copy the predicates from scene:transportation/lost_property. Crop each region from its full opaque 314×206 donor at the same coordinates. Rectangles are zero-based x, y, width, height. Apply independently over Base. No full-frame donor swaps.

| Donor | Rectangle | Predicate |
|---|---|---|
| Ball | 152, 136, 9, 10 | ch7_wood_in_transit |
| Taken | 278, 125, 24, 28 | ch7_periscope_acquired |
| Hat | 226, 125, 21, 15 | passed ch7_hat_retrieval_reach and lacks ch7_brown_fedora |
| Hat | 226, 125, 21, 15 | passed ch7_hat_retrieval_boathook and lacks ch7_brown_fedora |

**FR63** — At chapter-07:ch7_car_toilet on focus:transportation/car_toilet/convenience, use separate full replacements for ch7_car_sanitation_mode equal to manual or purge. Automatic or unset shows the existing horizontal slot. Retain the existing wide scene overlays, including their other nodes. Leave unchanged preserves the prior mode.

**FR64** — At chapter-08:ch8_lighting_passed on scene:neighborhood/street_lighting, use the new full replacement only when ch8_lighting_route equals band. The ordinary route, released test press and declined offer stay dark. Preserve lighting_control, rubber_band_ball ownership and the cut to the original front door.
