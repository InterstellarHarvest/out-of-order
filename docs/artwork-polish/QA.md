# Acceptance checklist

Record the exact storyboard and game commits, hashes, browser versions, viewport, path or fixture, expected result, observed result and evidence for each check. Mark skipped checks explicitly. Earlier focused preview results in REGISTER.md are reference evidence. These are integration tests still to run.

## Before and after

- [ ] Create isolated worktrees and fresh test profiles. Copy old saves for testing. Preserve Claude’s Phase 4 checkout, evidence and all real player storage.
- [ ] Verify the archive, then the clean game with verify.py --baseline. Confirm the storyboard source, active game pin, review register and conditional evidence. Review the current release register for intervening decisions.
- [ ] Verify the staged game with verify.py --staged. Compare the full PNG tree with baseline by path. Expect exactly 14 changes and 8 additions under production art using the supplied names. No removals. Reject accidental comparison files, new duplicate donors, changed transparency, smoothed pixels or unplanned art. Confirm every new record is referenced and every reference resolves.
- [ ] Run the canonical storyboard validations and export checks. Verify the new game pin, content hash, image digests, death export and generated story. Run the game’s full local gate in a clean worktree and keep SUMMARY.txt, per-step logs and failure captures. Explain any online pin check that requires remote availability. Do not bypass a check by changing expectations.
- [ ] In Chromium and Firefox exercise real navigation, saved reloads and transitions at 1920×1080 and 1280×720. Also inspect the notch at 960×540. Compare native PNGs with nearest-neighbor display and final fitted captures. Check reduced motion, printer skip, backtracking, resizing, refresh, missing images and console errors.

## Focused routes

| Done | Test | Expected result |
|---|---|---|
| [ ] | FR41 adopt → transfer → exit → reload → Chapter 2 | Pedestal visible on adoption and named exit after consumption. Both reset exits remain clear. Check callback and item state. |
| [ ] | FR42–43 foyer → dining → lounge → gallery | Only dining and lounge speakers change. Lamps, trim and view selection persist. |
| [ ] | FR44 voluntary rest and both failed escapes | Same corrected popup in all three. Check controls, narration, retry, checkpoint and restore. |
| [ ] | FR45–46 handoff → key → inventory → inspection → use | Plaque legible, key readable at fitted size, inspection unchanged. Include full six-slot inventory, overflow handling and save reload. |
| [ ] | FR47 all five gardener nodes | CLOSED remains legible, dialogue layers and neighboring scenes intact. |
| [ ] | FR48 printer → service exit, save on both sides | Hands intact, vest behind desktop. Full quiet pose returns. Check idle and alarmed. |
| [ ] | FR49 and FR55 evidence only | Capture scanner closure line and both speakers during burst. Compare Phase 4 evidence. Report disagreement without changing images. |
| [ ] | FR50 all seven registered shell visits | Smooth, strongly ribbed, faintly ribbed fans align with unchanged Focus A through inspect, attempts and appeal. |
| [ ] | FR51–52 cabinet return, instructions, failed pull, fence release and band | Correct cabinet, then correct return scene. Lever, spring, hook and channel readable. No premature band in the decision view. |
| [ ] | FR53–54 reach, seal, successful release, dispatch and both walks | Cage perspective inside boat. Release returns to aisle. All three bay nodes converge on the clear exterior before Property Return. |
| [ ] | FR59 step and boathook, leave before switching, restore priority, keep and resume | Handle present initially, gone after retrieval while spray continues. Standby only after restoration. Verify cabinet and tray branches. |
| [ ] | FR60 collect and inspect voucher | No line above paper. Slot, ticket number and fine print unchanged. |
| [ ] | FR62 inspect all eight combinations, both hat methods and reload | Compare [state grid](D/v01/FR62-States.png). Verify keep/leave, ball transit/recovery and periscope acquisition against inventory and close view. |
| [ ] | FR63 handle and screwdriver, success and failure, mode changes and reload | Manual and Purge follow wide angles. Unchanged keeps prior mode. Automatic resets. Socket stays empty. Check lamps, hazard and failure paths. |
| [ ] | FR64 walk, press and release, decline, band, reload each and go home | Only committed band lights the path. The ball stays in inventory. Both approaches reach the identical door. |
| [ ] | FR65 sample on panel, tool cards and inventory use, hand reach and reconsider | Lip legible at fitted size. Button still ineffective. Verify success, failure, paper and delivery-arm fatality. |

## Regression and return

- [ ] Exercise old saves across all available chapters and new saves on both sides of each conditional change. Compare flags, items, chosen modes, turn history, retry and checkpoint targets. Test normal Continue and restore, including chapter transitions. Preserve failing saves.
- [ ] Run the full route and fatality suites, all 42 known fatality screens, and continuous Prologue-to-ending checks for C and D in both browsers. Verify Chapter 9 art, eligibility, final lines, banner and layout stay unchanged.
- [ ] Separate existing release risks from regressions. Q2 lists FR02, FR68 and FR77 as certification holds. Report restore-point or save loss promptly and keep those fixes separate. Retain original failures alongside reruns.
- [ ] Return exact diffs, verification logs, captures, unresolved risks and rollback commits to the Final Release PMO. Stop before merge, public activation or deployment.
