# 118 — Art folders by chapter and location

**Date:** 2026-12-28.

**Authorization:** owner, 2026-12-27: story art goes in properly named chapter folders, with one sub-folder per location inside each. The layout and this build are approved. **Merge and deployment authorized by the owner, 2026-12-28:** storyboard PR #102, then this PR (#57), which redeploys the public game.

**Branches:**
- **Game:** `agent/art-chapter-folders-20261227`, from `main` `bde9565`.
- **Storyboard:** `integration/art-chapter-folders-20261227`, from `main` `487209e2`. Its record is storyboard docs/160.
- **Pin:** storyboard `28b984b34d4ba008cb8d881a2a8efe3c5d8f8a20`, the merge of PR #102 on its `main`. The results in section 6 were taken at its branch head `575dac4b`; only revision stamps changed here.
- **Content:** `4f7d5842133c` (main) → **`6917da6d3c78`** (version 110198183). Image paths are part of the content hash, so it changes although nothing a player sees does.

**Result:** 712 story images moved into 138 folders. No image changed by a single byte. No text, choice, check, item, rule or screen changed.

**File list:** every file's old and new place is in [118_ART_FOLDERS_FILE_LIST.md](118_ART_FOLDERS_FILE_LIST.md). Tools read the same list from [art/layout-map.json](../art/layout-map.json).

## 1. The layout

```
art/scenes/ChN_<title>/<location>/<image>.png
art/focus/ChN_<title>/<location>/<image>.png
art/portraits/ChN_<title>/<character>/<image>.png
art/items/ChN_<title>/<item>_slot.png, <item>_inspect.png
art/deaths/ChN_<title>/<ending>.png
```

| Chapter folder | Scenes | Close-ups | Portraits | Items | Deaths |
|---|---|---|---|---|---|
| `Ch0_the_last_good_day` | 10 | | 5 | 12 | |
| `Ch1_house_of_tomorrow` | 22 | 3 | 4 | 10 | 1 |
| `Ch2_biology_park` | 30 | 3 | 2 | 10 | 5 |
| `Ch3_the_peoples_pavilion` | 22 | | 7 | 2 | |
| `Ch4_something_old_something_sold` | 87 | 15 | 23 | 4 | 4 |
| `Ch5_for_your_protection` | 59 | | 2 | 10 | 12 |
| `Ch6_at_your_service` | 50 | 24 | 6 | 8 | 7 |
| `Ch7_going_nowhere` | 182 | 5 | 9 | 10 | 8 |
| `Ch8_there_goes_the_neighborhood` | 17 | 12 | | 6 | 4 |

- **A location folder holds everything drawn of that place:** the base image, its states and its conversation backgrounds. The old `states/`, `conditional/`, `backgrounds/` and `continuity-vNN/` folders are gone.
- **A close-up uses the same location name as the scene it belongs to.**
- **An item is filed under the chapter that first gives it,** a scene under the first chapter that shows it. Chapter 8 opens on Chapter 7's residential street, so that image stays in Chapter 7.
- **29 files got a clearer name,** because their old folder had been part of the name: `backgrounds/lobby.png` is now `lobby_portrait_background.png`.
- **`art/ui` and `art/actions` did not move.** They belong to no chapter.
- **Ids did not change.** `neighborhood/own_front_door` is still that scene's key; only its file moved.

## 2. New art

Put a new image straight into its chapter and location folder. A new chapter adds its folder name to `chapters` in `art/layout-map.json`, and the same file goes to the storyboard as `tools/sync/art-layout-map.json`. `game/qa/validate_art_layout.js` refuses a story image outside this layout.

## 3. Old names that stay

Documents, approval receipts, `source` fields and other records that describe an earlier commit keep the paths of that commit. `game/qa/art_layout.js` translates in both directions, so the older checks still prove the same approved bytes. Each older provenance file, with its paths translated back, is still byte-identical to the version its check pins.

## 4. Saves

A save stores the chapter, node, inventory and flags, never an image path. All 579 review saves written by the old build restore in this one at the same place with the same inventory, marks and checks.

## 5. Changes outside `art/`

- **Paths only:** `game/js/rules.js` and `game/content/reception.js` (the Prologue reception art), the generated story, and the validators.
- **Capital letters allowed in art paths:** `tools/story-import/convert.js`, `import.js` and `tools/story-sync/sync.js` accepted lower case only.
- **New:** `game/qa/validate_art_layout.js` (in the CI content job), `game/qa/art_layout.js`.

## 6. Validation

| Check | Result |
|---|---|
| `validate_art_layout.js`: the 712 images at their mapped places with the same git blobs, folder rules, exact spelling, no old path left in what ships, 579 old saves | 12/12 |
| The whole story and all 41 fatal endings compared with the live build, old paths translated | equal |
| Content job (26 steps, `sync.js verify --online` included) | all pass |
| Story import acceptance (12 sections) | 110/110 |
| Browser suites, Chromium and Firefox | all 22 suites pass in both. Five first failed on old folder names written into the tests, or, once, on printer timing while the machine was overloaded; each was rerun in full and passes |
| Staged public site (`tools/pages/site.js`) | 848 files; every chapter preloads, 674 image keys decode, no failed request |
| 21 saves from the live build, opened on the staged site in both browsers | all open at their place |

Older suites named images by the old folders in their expectations. Those expectations were moved to the new names, or go through `art_layout.js`; no check was removed or loosened.

## 7. Merge steps (approved 2026-12-28)

1. Merge the storyboard PR normally and check its site.
2. Re-pin this PR to that merge commit, confirm content `6917da6d3c78`, and wait for CI.
3. Merge this PR normally. The deployment follows QA on `main`.
4. Test the public game, including a save made before the change.
