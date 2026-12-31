# 128. Corrective Batch 3: accessible text and keyboard navigation

2026-12-31. Register FR10 and FR67. For the Final Release PMO and the owner.

Branch `agent/final-release-accessibility-20261231`, based on Batch 2A `877f3068`.
Implementation `4db1cad6014b2555e4456500f35497cd7e6f64ad`; tests `60ea48b91f156c19c9a5d448c3e564b1c98478dc`. The report's own commit is the branch head, given in the hand-over message.

## 1. Findings, reproduced

The new cases were run in Chromium against the accepted 2A code. They fail there on the narration, NOTES, the inspector, the
popup's name and text, off-screen locked cards, the controls behind the menu, the NOTES / FILES errors, and the Credits light
and popup buttons (0 pixels change on focus). This matches Phase 4.

Found in addition, and corrected:

- **NOTES gave away Ending C.** Opened during the six seconds, the visible NOTES already showed "Nobody applauds.".
- Locked cards could come before the open ones in reading order.
- After closing NOTES, FILES or an item, the focus was not on what had opened it.

## 2. Approach

The drawings are untouched. Beside each one is the same text as real, visually hidden paragraphs, taken from the same data, so
there is no second copy of any wording. One helper does this (`G.readable`, `stage.js`) and one isolates the stage
(`G.isolate`, `stage.js`).

| File | Change |
|---|---|
| `game/js/surfaces.js` | narration and close-up descriptions |
| `game/js/stage.js` | the two helpers; dialogue, NOTES, FILES, inspector, inventory, buttons, cards |
| `game/js/story-flow.js` | speaker names, focus return, NOTES during the held silence, no NOTES / FILES before a game exists |
| `game/js/end-presentation.js` | popup name, text and notices |
| `game/js/main-menu.js`, `chapter-transition.js` | isolate the stage while they cover it |
| `game/js/save-notice.js` | the notice's question is tied to its dialog |
| `game/game.css` | hidden-text rule; the two focus marks |
| `game/qa/run_accessibility_qa.js` | new: 20 cases, each selectable by name |
| `run_ch01_art_qa.js`, `run_locked_cards_qa.js` | one line each: they read labels that changed |

## 3. Narration, dialogue and close-ups

- Each is a polite log. A paragraph is added once it has been typed in full, or at once when typing is skipped. Letters and
  repeated drawing add nothing. Text not yet typed, or waiting behind a CONTINUE, is not there.
- Everything on the surface stays readable afterwards. A new scene replaces it.
- Text shown again after a load is readable but marked not to be announced.
- Dialogue lines carry the names NOTES already uses (the speaker, or YOU). As in NOTES, a narrated direction inside a
  conversation comes under the speaker's name.
- A close-up keeps every page already read, and never a later one.

## 4. Inventory, NOTES, FILES and buttons

- An open item is a dialog named by the item, with its complete description. That description also goes with the button that
  gets the focus.
- An action that cannot be taken gives the tooltip's reason.
- Empty slots, and arrows with nothing further to show, are not keyboard stops.
- NOTES and FILES hold their whole text, not only the rows on show.
- Closing any of them returns the focus to the item or button. If the choices change, the new choices get it.

## 5. Menu, printer and popup

While one covers the stage, everything else on the stage is `inert`. If two overlap (the menu closing under the printer), the
stage comes back only after the last. Then the focus goes to the choices or the text. NO is still the first answer to the
unsaved question, and Escape works as before.

The popup is named by its title and described by its subtitle and message, exactly as approved. EXIT, when unavailable, says so
and gives its reason as text.

## 6. Locked choices

- They are in the page and the accessibility tree without scrolling, still locked, with the doubled full stop gone.
- Tab now reaches open cards below the window and scrolls them in. Before, it skipped them.
- The down arrow goes on past the last open card to show the locked ones; the up arrow comes back. As approved earlier, a locked
  card never takes the focus.

## 7. Visible focus, for the owner's acceptance

Only with the keyboard, never with the mouse. No size, position or lettering changes.

| | Before | After |
|---|---|---|
| Credits light: its metal rim lights up | ![](128_accessibility/credits-before.png) | ![](128_accessibility/credits-after.png) |
| Popup buttons: a light line inside the dark edge (RETRY here) | ![](128_accessibility/popup-before.png) | ![](128_accessibility/popup-after.png) |

**Left without a mark on purpose:** choice cards, inventory slots, NOTES / FILES and the item's close button. The owner ruled
that choices show no focus marker (docs/53), and the stage's controls follow the same rule in `game.css`. A sighted keyboard
player therefore cannot see which card has the focus. That is a gap only the owner can decide on.

## 8. Ending C

Timing and words are unchanged. In both browsers, during the silence the text ends with "Six seconds pass."; the last line is
nowhere in the page, NOTES included. It is added after the six seconds, once, as the last thing said. In NOTES, the words
after the silence now appear when the silence ends; this is the one change to what a sighted player can see there.
Ending D was not touched and not replayed.

## 9. Results

One browser and one worker at a time.

| | Chromium | Firefox |
|---|---|---|
| New accessibility cases, one complete run on the final code | 82/82 | 82/82 |
| Locked cards suite | 74/74 | not run |
| Asset recovery: normal, chapter-printer-skipped, other-tab, reload-failed | 14/14 | not run |
| Save integrity: two fatality cases with notices | 16/16 in both together | |
| Reception fixture: three exchanges | no errors | no errors |

Most cases ran at 1920x1080. The Credits light and popup also ran at 1366x768, and the locked cards only at that size.

**First failures.** In the game: the reading order above, and a first popup mark that was too faint and was strengthened. In the
tests: a fixture with no reply from the player, a FILES fixture with no files, a wait during RELOAD, and Playwright's reading for
Firefox, which ignores `inert`.

**What kind of evidence this is**

- Direct: the keyboard, the focus and the pixels, in both browsers.
- Accessibility tree: Chromium's own. Firefox's own could not be read here; its results are Playwright's reading of roles, names
  and text, plus the `inert` attribute itself.
- Page text: read from the page in both.
- Inferred: what a screen reader would say, and when.
- **Not tested: any real screen reader** (VoiceOver, NVDA, JAWS). No WCAG conformance is claimed.

## 10. Remaining gaps

- Scene, portrait and close-up pictures are labelled with internal names such as `workplace/applause_station`. Real
  descriptions need writing and are for the PMO.
- No review start has any FILES, so only its empty state was checked.
- The item-received slip and the objective still announce through a label only.
- The Chapter 1 art suite reads a renamed field and was not run. Nor were the full main-menu, popup and save suites, the full
  gate, touch, Safari or Windows.
- In the menu, Tab still goes on to the browser's own controls after Credits, as on any page.

## 11. Unchanged

Story and generated content (hash `bda2d36be529`), storyboard pin `db9718d3`, artwork, save schema, choice rules, ending timing
and the draft banner.

## 12. Time

Started 11:41:48. Code, tests and final runs were done after about 17 minutes, roughly half of it running tests. Writing, commit and transfer times are in
the hand-over message.

Text evidence: [128_accessibility/text-evidence.md](128_accessibility/text-evidence.md)
