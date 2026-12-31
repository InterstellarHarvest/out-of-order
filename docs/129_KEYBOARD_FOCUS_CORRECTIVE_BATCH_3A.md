# 129. Corrective Batch 3A: keyboard focus and unseen choices

2026-12-31. Register FR80, and the focus marks left open by Batch 3. For the Final Release PMO and the owner.

Branch `agent/final-release-accessibility-3a-20261231`, based on Batch 3 `4a87e0b0`.
Implementation `0b39f19256a56fdc7dcd0e0d385305a56af18ad9`; tests `2aff7f793f84147a6313aab556f9e8082ee22d75`. The report's own commit is
the branch head, given in the hand-over message.

**Result.** FR80 is confirmed and corrected: a choice out of sight could be taken with Enter or Space, a fatal one included. It
was introduced by Batch 3. The approved controls have their keyboard marks; choices have none.

## 1. Controls marked

Filled inventory slots, inventory arrows with something their way, NOTES, FILES, and the inspector's close button. Not marked:
empty slots, arrows with nothing their way, the first action button, and NOTES' and FILES' places when they hold another action.
The Credits light and the popup buttons are untouched.

## 2. Approach

One rule in `game/game.css`, for keyboard focus only: the light edge already approved for the popup buttons (`#f4efda` between
dark lines, contrast 10.7 to 1), thinner (6 px in all instead of 12), along the control's own metal frame. It is drawn inside the
control's box, takes no press and moves nothing. There is no new asset, glow or animation. Some items reach within 3 px of the
slot's edge, so the item is drawn over the mark.

Browsers can keep a keyboard mark on a control that is then clicked. Two listeners in `game/js/stage.js` remove these marks
at any mouse press and allow them again at the next key.

## 3. Before and after

1920×1080, Chromium, native pixels.

| Control | Before | Keyboard focus |
|---|---|---|
| Filled slot | ![](129_keyboard_focus/slot-before.png) | ![](129_keyboard_focus/slot-focus.png) |
| Arrow | ![](129_keyboard_focus/arrow-before.png) | ![](129_keyboard_focus/arrow-focus.png) |
| NOTES | ![](129_keyboard_focus/notes-before.png) | ![](129_keyboard_focus/notes-focus.png) |
| FILES | ![](129_keyboard_focus/files-before.png) | ![](129_keyboard_focus/files-focus.png) |
| Close | ![](129_keyboard_focus/close-before.png) | ![](129_keyboard_focus/close-focus.png) |

## 4. Choices stay unmarked

The first choice has the keyboard focus in the second picture. The two files are identical, byte for byte.

![](129_keyboard_focus/card-before.png) ![](129_keyboard_focus/card-focus.png)

Locked choices are unmarked too, still unavailable, and still reached by scrolling.

## 5. FR80 reproduced

On the Batch 3 code, both browsers, 1920×1080: Tab to the first choice, turn the mouse wheel until it has left the choice window,
press Enter.

| Review start | Focused choice | In view | Result of Enter |
|---|---|---|---|
| `ch4-boiler-access` | `boiler_volunteer_relief` | none of it | step 61 → 62, `fatal_boiler_pressed_and_steamed` |
| `ch5-dog-yard` | `take_lead` | none of it | step 74 → 75, `ch5_yard_lead` |

Space does the same (checked in Chromium).

- **Cause.** Batch 3 kept cards outside the window in the page so that they can be read and reached. Before it (Batch 2A), such a
  card was removed, lost the focus, and the press did nothing.
- **Arrow keys.** All 654 review starts were measured. In 162 the list is long enough for the first choice to leave the window.
  The arrow keys alone never take the focused choice wholly out of sight. In three they leave it cut off: `ch5-bin-teaspoon`,
  `ch6-fatal-food-dinner` and `ch6-inv-food-emergency-dinner-at-food-presenter`. The correction covers these too.

## 6. Correction

In `makeCard`, `game/js/stage.js`. If any part of the focused choice is outside the window, Enter or Space scrolls it fully into
view and does nothing else. After it, same starts:

| Review start | Before the press | After the first press | After a second press |
|---|---|---|---|
| `ch4-boiler-access` | focused, none in view, step 61 | focused, whole in view, step 61, nothing saved | step 62 |
| `ch5-dog-yard` | focused, none in view, step 74 | focused, whole in view, step 74, nothing saved | step 75 |

## 7. Enter and Space

- A choice in full view is still taken with one press.
- A press that brought a choice back is spent until the key is let go: holding it, auto-repeat and letting go choose nothing.
- Space chooses when let go. If the wheel takes the choice away while Space is down, letting go brings it back instead.
- Clicks are not touched, whether from the mouse, a program or an assistive tool.

## 8. Verification

New cases in `game/qa/run_accessibility_qa.js`, one browser and one worker at a time: `inventory-focus`, `inventory-arrow-focus`,
`utility-focus`, `inspector-close-focus`, `card-unmarked`, `offscreen-enter`, `offscreen-space`, `offscreen-held-key`,
`offscreen-partly`; slot, NOTES / FILES and Enter also at 1366×768. Keyboard: reached with Tab, the only control marked, nothing
moves, opens and closes, focus returns. Mouse: no mark while pressing or after, also on a control the keyboard had just marked.

Existing cases rerun because they touch the same code: `inventory`, `notes-files`, `locked-cards`, `card-mouse`, `credits-focus`
(both sizes), `popup-small`.

## 9. Results

| | Chromium | Firefox |
|---|---|---|
| New cases | 104 of 104 | 104 of 104 |
| Existing cases | 35 of 35 | 35 of 35 |

The four Enter, Space and held-key cases, run in Chromium on the Batch 3 code: 31 of 40, the nine failures being the fault itself.

First failures, all in the new tests and none in the game:

- First Chromium run, 50 of 62: a wrong step counter, a start without empty slots, card scrolling counted as movement, and a
  wrong expectation of how locked choices are switched off.
- First Firefox run, 103 of 104: the test tabbed forward past the last control, where Firefox does not start again at the
  first. The Batch 3 code behaves the same. The test now uses Shift+Tab.

## 10. Limitations

- No screen reader was run.
- After a mouse press, any key brings the mark back if the browser still counts that control as focused by keyboard.
- At 1366×768 the whole stage is scaled down, so the lines of the mark are slightly uneven, like the rest of the art.
- No review start has files to show: FILES was opened and closed, but only with its empty page.
- Not run, as instructed: full gate, complete suites, playthroughs, save corpus.

## 11. Files changed

| File | Change |
|---|---|
| `game/game.css` | the marks |
| `game/js/stage.js` | the guard; marks off when the mouse is used |
| `game/qa/run_accessibility_qa.js` | the new cases |
| `docs/129_*` | this report and its pictures |

## 12 and 13. Time

| Work | Time |
|---|---|
| Reproducing FR80 and writing the changes | about 3 min 45 s |
| Writing and running the tests | about 6 min |
| Report, pictures and commits | about 2 min |

Active work was about 10 minutes and the whole batch about 12 when this report was committed. The time of the verified push is in
the hand-over message.

## 14. Branch and commit

See the top. No pull request, merge, deployment or workflow run.

## 15. Unchanged

Story content `bda2d36be529`, all artwork, the storyboard pin `db9718d3`, the save format, the review starts and the
DRAFT PLAYABLE PREVIEW banner.
