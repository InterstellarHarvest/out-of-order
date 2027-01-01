# 130. Corrective Batch 4: loading message, layout records, shared pictures

2026-12-31. Register FR76, FR05 and the FR03 follow-up. For the Final Release PMO and the owner.

Branch `agent/final-release-loading-layout-20261231`, based on Batch 3A `69bf172e`. Commits: loading and requests
`a42b1484afdabf6442755ae9b7f8bbc742ad4a06`; layout records `87396a8cb8583b3ee45ce1d410584feb78d1b31f`; tests
`2b094f6bba780ec407de15c57381e2485eea9278`. The report's own commit is the branch head, given in the hand-over message.

**Result.** A slow first visit shows the approved message after 0.8 s; before, nothing explained the first 15 s. It also shows
when the stylesheet never comes. All eight layout-lab failures are resolved, and none was a defect a player could see. The extra
picture requests had one cause and are gone. No layout defect was found at four window sizes.

**For visual review:** the look of the loading message (section 2).

## 1. What changed

| File | Change |
|---|---|
| `game/index.html` | the dark cover and the message; the stylesheet link now stands in the body, after the cover |
| `game/js/main-menu.js`, `game/js/main.js` | one line each: the cover goes as the menu, or the game, comes |
| `game/js/pixeltext.js` | a file used under two names is asked for once |
| `tools/layout-lab/data/lab_data.js` | rebuilt with its own script; three lines of metadata |
| `tools/layout-lab/qa/run_qa.js` | two checks brought up to date; `--baseline` runs only the relevant ones |
| `tools/layout-lab/README.md` | the defaults are described as locked, not proposed |
| `game/qa/known_failures/layout-lab.json` | the list is empty |
| `.github/workflows/qa.yml` | a comment and a step's name, which spoke of eight failures; no command changed |
| `game/qa/run_loading_layout_qa.js`, `.gitignore` | the new test and its picture folder |

## 2. The message

> PLEASE STAND BY
> YOUR VISIT IS BEING PROCESSED.

![The message at 1920×1080](130_loading_layout/loading-1920.png)

![The message at 1366×768](130_loading_layout/loading-1366.png)

It uses the recovery notice's paper, border and lettering, but is smaller, has no button and stands on a plain dark ground. It
does not move. The two lines are carried in the page as small pictures of the game's own lettering, so nothing need have arrived
and the lettering never changes while on show. A test compares them with what the game draws, pixel for pixel.

It appears 700 ms after the page starts. A fast start took 0.25 to 0.55 s here, so it never shows then. There is no minimum time:
it goes in the same step that puts the menu on the stage.

## 3. Normal start and stalled stylesheet

- **Order on screen:** dark ground, message (only if slow), menu. The half-built office no longer shows in between.
- **Stylesheet.** Browsers draw nothing while a stylesheet in the page's head is awaited. In the body, what stands before it is
  drawn. The game's scripts still wait for it, so nothing unstyled shows, and it is applied once.

With `game.css` never answered, 1.3 s after opening:

![Stylesheet stalled](130_loading_layout/stylesheet-stalled-1920.png)

- **For assistive technology:** a status region holding the two lines as real text, filled once. It takes no focus. The unfinished
  stage behind it cannot be reached by Tab, key or mouse. NEW GAME or CONTINUE receives the focus as before.

## 4. With the recovery notice

- The message stays up through the retries. If they fail, the notice takes its place; they are never on show together.
- After a stall that ends well, the notice goes and the message returns only if the game is still starting.
- The 45-second limit, the retries, the wording and every RELOAD protection are unchanged.

## 5. The picture asked for five times

`foyer_named_plant_pedestal.png` belongs to two scenes of Chapter 1, the foyer and the public exit, under two names. Images were
tracked by name, so each name made its own three attempts. The browser merged only the first pair: 1 + 2 + 2 = 5.

| Refused | Requests before | Requests now |
|---|---|---|
| every time | 5 | 3 |
| once | 3 | 2 |

The second name now waits for the first, retries included, then takes its own copy from the browser's cache. Failure is still
reported for both scenes, and a later attempt starts afresh.

## 6. The eight layout-lab failures

No player was affected by any of them. The authority is `tools/layout-lab/data/placement.default.json`, which the owner locked on
2026-11-07 (commit `fbe0c736`) as confirmed by an exported layout whose SHA-256 the record names.

| Check | Count | Expected | Found | Cause | Correction | Now |
|---|---|---|---|---|---|---|
| the sprite package holds no unlisted files | 2 | only the M1 package's files | `sprites/inspect_close.png` | an approved addition missing from the list: the inspector's X (docs/64), pinned by the game's own tests | this one file is listed and pinned by its hash; any other still fails | passes |
| bundled baseline equals placement.default.json | 2 | bundle equal to the record | status, approval flag and note differ | a stale bundle: not rebuilt when the owner locked the record | rebuilt with `build_lab_data.py` | passes |
| placement is marked unapproved | 2 | `approvedForProduction` false, status PROPOSED | true, `OWNER_LOCKED_DEFAULT` | a check from before the owner's approval | now requires the approval, the locked status and the owner's export hash | passes, as "placement is the owner-locked production default" |
| the lab starts on placement.default.json (Chromium) | 1 | lab equal to the record | the same three fields | the stale bundle | as above | passes |
| the lab starts on placement.default.json (Firefox) | 1 | the same | the same | the same | as above | passes |

The known-failure list is empty. The checker accepts a run without failures and rejects one with any old failure (both tried).

## 7. Layout data and the game

The game reads the bundle. Record and old bundle had the same geometry, down to every number; only the three metadata fields
differed, and the game does not read those. Two screens (item inspector; scene with choices) were compared with Batch 3A in both
browsers: the pictures are identical.

## 8. Window sizes

Menu, scene, choices and dialogue, inspector, NOTES, death popup and recovery notice, at 1920×1080, 1366×768, 1280×720 and
1024×768. Every control was on the stage, uncovered, and hit where it is drawn. The last choice could be scrolled into view, the
stage was centred in proportion, and the page never scrolled. No correction was needed.

At 1024×768 the text is small, because the whole stage is scaled to 53 per cent. That follows from the fixed stage and was left.

## 9. What players will notice

The message, and no flash of the empty office before the menu. Nothing else.

## 10. Results

One browser and one worker at a time.

| | Chromium | Firefox |
|---|---|---|
| `run_loading_layout_qa.js` (new; 7 cases) | 67 of 67 | 67 of 67 |
| Asset recovery, 8 of 43 cases | 25 of 25 | 25 of 25 |
| Accessibility, 4 of 32 cases | 13 of 13 | 13 of 13 |

Layout lab, `--baseline` only, both browsers together: 88 of 88. **The complete layout-lab suite was not run.** CI artifact
policy: 281 of 281.

## 11. Before and after

Simulated 10 Mbit/s, first visit, Chromium, one run each:

| | Batch 3A | Now |
|---|---|---|
| First useful feedback | none until the menu | 0.8 s |
| Bare office on show | from 13.0 s | never |
| Menu usable | 15.3 s | 15.3 s |
| Requests, data | 218, 18.3 MB | 218, 18.3 MB |

Downloads are not faster. In a fast local start the menu came after 0.25 s (Chromium) and 0.4 to 0.5 s (Firefox), before and after.

| Before: the empty office while the menu loads | After the message: the menu |
|---|---|
| ![](130_loading_layout/before-office-crop.png) | ![](130_loading_layout/then-menu-crop.png) |

## 12. First failures

- The new test passed at its first run, so three of its cases were run on the Batch 3A code. All three fail there: the empty
  stage shows, the page cannot be drawn without its stylesheet, and the picture is asked for five times.
- Looking at the pictures showed the message off centre on its plate (26 px above, 35 below). Corrected; the message cases were run again in both
  browsers.

## 13. Remaining

- The full layout-lab, asset recovery and accessibility suites belong to the consolidated candidate. The new test is not yet
  part of the browser gate.
- The slow connection was simulated on this computer. The public site was not used, and no screen reader was run.
- 18.3 MB before the menu is the reason for the wait. Reducing it was outside this batch.

## 14. Time

| Work | Time |
|---|---|
| Investigation and implementation | about 5 min |
| Browser and test runs | about 5 min 30 s |
| Report, pictures and commits | about 2 min |

About 12 min 30 s in all when this report was committed. The time of the verified push is in the hand-over message.

## 15 and 16. Files, branch and commits

See section 1 and the top. No pull request, merge, deployment or workflow run.

## 17. Unchanged

Story content `bda2d36be529`, all artwork, the storyboard pin `db9718d3`, the save format, the review starts and the
DRAFT PLAYABLE PREVIEW banner.
