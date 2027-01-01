# 121 — Final release artwork: the 19 approved corrections

**Date:** 2026-12-30.

**Status:** on review branch `agent/final-release-art-integration-20261230`. Not merged, not deployed. The owner approved all 19 artwork decisions; the Final Release PMO decides when they merge.

**Result:** 14 images are replaced at their existing paths and 8 are new. The right picture shows on both sides of every condition. No text, choice, rule, item, roll, ending, save or engine file changes.

| | Before | Now |
|---|---|---|
| Game commit | `7996ae8d` (main) | this branch |
| Storyboard pin | `fa13b6e2` | `78e3bfb6e9ca32ac7dcf71626febe01e7fb98e96` (review branch `integration/final-release-art-20261230`) |
| Story content | `32f44aeb1bb0` (version 53429423) | `a8830b8ba196` (version 176697529) |
| PNG files under `art/` and `game/assets/` | 912 | 920 |

**Approved package:** `art/final-release-polish-20261230` @ `896fb9b76186d7cef98809c800de170c4907d0d8`, folder `docs/artwork-polish`. Its files are copied byte for byte. That branch is not merged here.

**Storyboard record:** storyboard docs/162.

## 1. What changed, and when each picture shows

| Item | Picture | Shows |
|---|---|---|
| FR41 | The foyer pedestal, reused as an overlay | At `exit_named_plant`, only while `plant_registered_as_resident` is set |
| FR42, FR43 | House, dining and lounge conversation views | Wherever each view already showed |
| FR44 | `REST ASSURED` popup | All three ways to that death |
| FR45, FR46, FR47 | Personal effects exit, bathroom pass slot, groundskeeper | As before |
| FR48 | New attendant pose `quiet_printer` | `attendant_honest` only. The next node keeps `quiet` |
| FR50 | Bridal lavatory | As before |
| FR51 to FR54 | Control cabinet, fence mechanism, storage cage, collection bay | As before. Each had reused another scene's picture; now it has its own |
| FR59 | New landing with an empty catch shelf | The five landing nodes, once `ch6_pressure_handle_retrieved` is set and until `ch6_handwasher_restored` |
| FR60 | Dinner voucher close-up | As before |
| FR62 | Automobile approach, and three small regions over it | Ball: `ch7_wood_in_transit`. Periscope gone: `ch7_periscope_acquired`. Hat: a passed hat catch while the hat is not carried. Any combination |
| FR63 | Two new convenience close-ups | `ch7_car_toilet`, following `ch7_car_sanitation_mode`: Manual or Purge. Automatic keeps the original |
| FR64 | New lit street lamp | `ch8_lighting_passed`, only when `ch8_lighting_route` is `band` |
| FR65 | Evening Bulletin sample | As before |

FR49 and FR55 were verification only. FR56 to FR58 are deferred. FR61 is a writing matter, handled elsewhere.

## 2. How it is wired

- **Through the storyboard** (`sync.js pull`, then `import.js`): the pose, the pedestal overlay and the FR59 landing states.
- **As game-owned conditional art** (`art/final_release.conditional-art.json`, the fifth such file): FR62, FR63 and FR64. The engine already supports every condition used. Nothing in it was extended.
- **Provenance:** `art/final_release.provenance.json` names all 22 files, the package file each was copied from, and the 14 images they replace.

## 3. How the earlier records stay true

Each chapter's provenance still names the image approved with that chapter. `game/qa/final_release.js` accepts a changed file only if the record names exactly the replaced bytes, and then expects exactly the approved new ones.

Suites that compare earlier chapters with an earlier game build first undo the recorded binding changes (`game/qa/fixtures/final_release_bindings.json`: seven, and an eighth with section 3a). They stop if the story does not hold exactly those changes. No pin was removed and no allowance was added.

`game/qa/validate_final_release.js` checks the files, the bindings and the picture on both sides of every condition. It is a step of the QA gate.

## 3a. Correction, 2026-12-31: the hat caught with USE BOATHOOK

Owner-approved extension of FR62, on branch `agent/final-release-hat-20261231` (from `4a5e5f1`). Storyboard: the same branch name, commit `3174b4b3`; its docs/162 has the table of the three ways.

**The fault.** The fedora on the Business sidewalk is caught by the REACH card (`ch7_hat_retrieval_reach`), by the USE BOATHOOK card (`ch7_hat_retrieval_boathook`), or with USE on the boathook from the inventory, which is the same action with a check of its own (`ch7_hat_retrieval_boathook_hat`). The left hat was drawn for the first two. Caught the third way and left with the attendant, it was missing from the counter in the close-up (so since Chapter 7 was integrated) and in the wide view added by FR62.

**The correction.** One more state, `fedora_left_boathook_use`, in each of the two game-owned files:

| Picture | File | Image and rectangle |
|---|---|---|
| Lost Property close-up (three nodes) | `art/transportation.conditional-art.json` (134 states, was 133) | `lost_property_fedora.png`, `[219, 121, 18, 14]`, as the other two |
| Automobile approach | `art/final_release.conditional-art.json` | `auto_approach_fedora.png`, `[226, 125, 21, 15]`, as the other two |

Both files are again exactly the storyboard's proposals. No image was added, changed or re-encoded, and the 22 approved files still hash to the approved set.

**What it changes in the build.** Exactly two bindings: the state lists of those two pictures (recorded in `final_release_bindings.json`, the second as an eighth entry). Every chapter, node, card, check, item and flag is identical to `4a5e5f1`. Conditional art is part of the story build, so the content hash moves: `a8830b8ba196` → `12db51379f11` on this branch.

**Proof.**

| Check | Result |
|---|---|
| `validate_final_release.js` | 93 checks. The three ways are read from the story, not listed. Wide view: every combination of ball, periscope and hat for each way. Close-up at its three nodes: 120 combinations (never tried, missed, carried, left; each way), the hat drawn exactly when caught and left, and the wide view agreeing every time |
| `validate_ch07.js` | The conditional states are the storyboard proposal's 134, and without the new one they are the 133 integrated with Chapter 7, byte for byte |
| `run_ch07_qa.js`, new group `hat` | In Chromium and Firefox, genuine playthroughs from the three review starts that catch the hat (REACH, HOOK, USE BOATHOOK), each on its own roll, each both leaving the hat and carrying it away: wide view and close-up, on a second visit, after a reload, and with the periscope taken on the same playthrough. Then never tried, and a genuine missed REACH. Every picture is compared with the approved PNGs pixel for pixel. One step per way is synthetic and named so: the waiting ball's flag set in the genuine save, to see all three details at once |

**Not done on this branch.** The review starts are not rebuilt (their count does not change: there is one start per conditional image, not per state), so `validate_ch07.js` reports that one check. The chapter suites' pins are as on `4a5e5f1`. Both are done once, on the combined candidate (docs/124).

## 4. Known limit, not changed

A hat caught with USE BOATHOOK records its own check, `ch7_hat_retrieval_boathook_hat`. Neither Lost Property view looks at that check. If that hat is then left at the counter, it is not drawn there. The close view had this gap already, and the approved conditions for the wide view match it.

**Corrected on 2026-12-31 with the owner's approval: section 3a.** Nothing in this section remains open.

## 5. After the storyboard branch merges

1. Pull the story from the merged storyboard `main` commit (`sync.js pull --rev <commit>`), then run `import.js`.
2. Update the pin in `validate_ch04_redesign.js` and `validate_ch07.js`, `validate_ch08.js` and `validate_ch09.js`.
3. Combine with Batch 1 and run the **full QA gate, in both browsers**, on the combined version (owner decision, 2026-12-30). It has not been run on this branch: only the content checks and the Chromium suites of the chapters whose pictures changed. Then merge, and publish from game `main`: `sync.js publish --storyboard <checkout>`.
4. Finish the storyboard steps in storyboard docs/162.

Keep commit `896fb9b7` reachable. The provenance checks compare with it.

Batch 1 (save integrity) is a separate branch and is not included. Both edit `.github/workflows/qa.yml` and `game/qa/validate_ch09.js`, and no other file. The full gate in section 5 covers the two together.

## 6. Rollback

Before merging: drop the branch. After merging: revert its commits. That restores the 14 images, the pin and the story. Saves are not affected in either direction, because no state, flag or item changed.
