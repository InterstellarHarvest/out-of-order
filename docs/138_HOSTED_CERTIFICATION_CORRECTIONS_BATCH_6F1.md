# Hosted certification corrections (Batch 6F.1)

Final release QA, 1 January 2027. The first complete hosted run of the frozen candidate `013bcfca` failed: [run 53081487258](https://github.com/InterstellarHarvest/out-of-order/actions/runs/53081487258) on pull request 62. The cause was four outdated test expectations and limits, FR88 to FR91. No game defect was found. This batch corrects the tests and the workflow. No game, story, artwork or release file changes, so the content hash, save version and approved channel stay as they were.

The corrected candidate has not been certified by this document. That needs a complete hosted run of its own.

## 1. Corrections

**FR88, inventory arrows.** Since docs/128 an arrow with nothing further its way is announced unavailable. It still takes a press, which moves nothing. Three suites clicked it past the end, and Playwright's click waits for an unavailable control until it times out.

- `game/qa/inventory_strip.js` is new and used only by tests. It turns the strip one ordinary click at a time, with Playwright's own checks on. After each press it requires the strip to have moved by one item, to show exactly the held items of that place in order, and each arrow to be available exactly while there is more its way.
- The expected end comes from the number of items held, not from the arrow or the game's own limit. An arrow that goes off too soon is therefore a failure, not an early finish.
- At each end a bare mouse press must change nothing: place, items, node or transcript.
- Chapter 3, Chapter 6 inventory and the reception use it in both directions. The reception also keeps its ten quick presses, made with the mouse.
- The search loops of Chapters 6 to 9 turn back at an end instead of pressing on. Where they passed before, they do exactly what they did.

**FR89, NOTES and FILES, and the X.** Both are approved accessibility changes (docs/128, docs/129).

- NOTES and FILES must each consist of exactly three layers: the panel image, the canvas above it, and one unseen text layer. That layer must say exactly what the canvas draws, never be visible, and not be hidden from assistive technology. Nothing in the window can be pressed.
- While Enter is held on the X, the only change allowed is the approved focus mark, compared pixel by pixel with the mark as it looks at rest. The mark may touch only the button's outer 6 pixels.
- The item stays open and the game state stays the same until release. Release closes it exactly once and returns the focus. This is checked after the mouse, and by keyboard alone with Enter and with Space.

**FR90, the word "lost".** It is the id of two Chapter 7 cards, and no node, item, flag, mark, cast or asset has that id. In `game/index.html` it names the state of the loading notice when a file is gone for good, which only offers RELOAD. It joins the reviewed list of Chapter 7 card words in `validate_story_import.js`. The checks that limit that list now cover it too.

**FR91, the content job.** The approved story has 357,945 reachable states, against 179,540 before, and the story import check repeats the whole walk many times. The job limit goes from 90 to 150 minutes, for an estimated 120 to 130. The story import check moves to the end of the job's checks, so it can no longer keep the others from running. Its command and conditions are unchanged, and every other step keeps its order. The early `import.js --verify` stays first.

One consequence: if an earlier content check fails, the story import check does not start.

## 2. Local checks

All in a disposable copy, one browser at a time.

| Check | Chromium | Firefox |
|---|---|---|
| Reception, complete | 297/297 | 297/297 |
| Chapter 3, nine items | all passed | all passed |
| Chapter 6 inventory | 87/87 | 51/51, with two of the eleven pickups |
| The search loops of Chapters 7, 8 and 9 alone, from the far end | 3/3 | 3/3 |

The 15 content checks that had no recorded pass on the approved story all passed: Chapter 2 routes 215, Chapter 1 art 265, Chapter 2 art 326, Chapter 3 454, Chapter 5 270, Chapter 6 391, Chapter 6 inventory 233, editorial 10 and 269 playthroughs, locked cards 13, main menu 21, save store 75, death controls 45, presentation 33, assets 62, art folders 12. The artifact policy passed 313.

The story import check was also run with its long walk answered from the committed build: 156 of 157. The one failure needs the real walk ("an edit that leaves authored text unreachable is reported"). This was a search for other outdated expectations, not a pass of the suite.

## 3. Faults planted to test the tests

| Fault | Result |
|---|---|
| The old word list | refused: `game/index.html: id lost` |
| Another Chapter 7 id in game code | refused |
| A line of the story in game code | refused |
| An arrow that goes off one item too soon | caught, both directions |
| A strip that can go one place past its end | caught, both directions |
| No text layer in NOTES and FILES | caught in both windows |
| A visible text layer | caught in both windows |
| The X closing on the key press instead of the release | caught, mouse and keyboard |
| The item's window darkening slightly while the key is held | caught, mouse and keyboard |

## 4. Left for the hosted run

- The complete story import check with its real walk.
- The complete Chapter 3, 7, 8 and 9 suites, and Chapter 6 inventory in Firefox.
- Everything that passed in the first run, again.

Issue #42 stays open.
