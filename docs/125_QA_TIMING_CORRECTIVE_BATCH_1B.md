# Corrective Batch 1B: three timing-sensitive browser tests

Final release register FR04 (game issue #42) and FR75. Owner-authorized 2026-12-31, tests only. Branch `agent/final-release-qa-stability-20261231`, from the accepted combined candidate `e8384ed6`. Nothing the game loads has changed.

## 1. Causes and corrections

All three tests assumed the browser would act within a short time. The game was right each time; the test looked too late.

| Test | Cause | Now |
|---|---|---|
| Reception: clicks while cards arrive (`run_qa.js`) | Five real clicks had to finish before the cards did (about a quarter of a second). On a slow run the cards settled first, a click was rightly accepted, and every later check looked at the wrong node. | The running arrival is held part-way by giving that one motion a clock that stands still. The test confirms the cards are moving and one is under the pointer, clicks five times, confirms all five landed during the arrival, then lets the arrival run on to its end by itself. |
| Item slip: dismissed while fading in (`run_qa.js`) | The click was a 90 ms timer. A busy page ran it after the fade-in had finished. | The slip's fade-in is held half-way until a drawn frame shows it there, and it is clicked in that frame. |
| Main menu: SETTINGS flicker (`run_main_menu_qa.js`) | The display was read once, after the status was typed. The flicker lasts 0.74 s and could already be over. | Nothing is held. Every change is recorded in the page, in order, from before the menu exists, including several changes made within one frame. |

The holds act on the game's own objects in the test page. No production timing, file or rule is touched.

## 2. Files

- `game/qa/timing_moments.js` (new): the holds, the recorder and the negative-control helper.
- `game/qa/run_timing_qa.js` (new): repeats only these three moments.
- `game/qa/run_qa.js`, `game/qa/run_main_menu_qa.js`: the corrected checks, moved into functions so both runners use the same code.
- This record.

The two suites have no selector and always run whole. The focused runner is a separate file that CI does not call. It writes no result file or screenshot and ends by saying it is not the gate.

## 3. Assertions

Every existing assertion name is still there, including the scroll, thumb, End key and practical-route checks, which are unchanged. Six checks per browser are new:

- the cards are part-way through their arrival, with a card under the pointer;
- all five early clicks landed during the arrival;
- after the arrival, a real double click takes the card exactly once;
- the slip is on show and part-way through its fade-in when clicked;
- SETTINGS cannot be seen or used at any character while the status is typed;
- the flicker starts after the last character, goes lit, unlit, lit, unlit, lit, and settles no sooner than the last cue (740 ms).

One bound changed form. The slip's removal after an early click was "within 256 ms of the nominal click". It is now: due at exactly 220 ms times the opacity it had, every frame before that on the straight line down to zero (within 0.01; it was 0.06), and gone from the first frame drawn after it. This is stricter about the game and no longer depends on how promptly the browser draws.

## 4. Results

Runs of the final code, one browser and one worker at a time. Odd runs are ordinary; even runs add the delay that used to break the test (200 ms before each early click; the page kept busy 700 ms before the slip's click; the menu first looked at 1.2 s late).

| Moment | Chromium | Firefox |
|---|---|---|
| Cards arriving | 5 of 5 | 5 of 5 |
| Slip fading in | 5 of 5 | 16 of 16 |
| SETTINGS flicker | 5 of 5 | 5 of 5 |

In all ten menu runs the old single look was also taken: with the delay it read "ready", which the old check fails; without it, "flicker".

Negative controls. Each changes one line of a script as served to one test page; no file is altered. All six were caught by the intended check in both browsers.

| Rule broken | Caught by |
|---|---|
| A card can be taken while still arriving | clicks on arriving cards are ignored |
| The click throws the slip back to full brightness | early dismiss during fade-in |
| The frames after the click are drawn from full brightness | early dismiss during fade-in |
| The slip has no fade-in | the slip is part-way through its fade-in when clicked |
| SETTINGS comes on without a flicker | the lower display flickers |
| SETTINGS comes on while the status is being typed | SETTINGS cannot be seen or used while typing |

## 5. Failures on the way

- **First trials:** two wrong field names in the new helper and a click counter that included an earlier click. Fixed.
- **Slip, Firefox, one of the first five runs failed.** After a stall Firefox can stamp its next frame about 7 ms before the click, so the game draws that one frame at 0.53 instead of 0.50. The old test allowed 0.06 for this; the first version of the new one allowed nothing. The frame is now checked against its own time. A log of 14 fresh pages showed it twice. The Firefox runs were then raised to 16, all passing. It is not visible in play and is not reported as a defect.

## 6. Unchanged

Compared with `e8384ed6`, only files under `game/qa/` and this record differ. Content hash `bda2d36be529` and storyboard pin `db9718d3` are as they were. The two full suites were not run, as instructed; their changed parts ran through the focused runner, and both were started directly to confirm that they still run whole by default.

## 7. Remaining concerns

1. The changed suites have not run from end to end. The later consolidated gate should confirm them before Issue #42 is closed.
2. Other slip checks in `run_qa.js` still use wall-clock limits (dismissed in the hold, the queue, the whole 3.6 s life). None has failed in the evidence so far, and they were outside this batch.
3. docs/124 lists the Batch 1A report commit `5832c77` as merged. Only the code commit `84e703a` was. The missing commit holds documents only (docs/123 and its evidence, 21 files), so the tested code is complete, but docs/123 is absent from the candidate and docs/124 refers to it. It should be merged when the release candidate is consolidated.
