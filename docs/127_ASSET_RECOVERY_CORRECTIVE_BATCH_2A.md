# 127. Corrective Batch 2A: RELOAD protection and asset recovery closeout

2026-12-31. Follow-up to docs/126 (register FR03). For the Final Release PMO and the owner.

Branch `agent/final-release-asset-recovery-2a-20261231`, based on Batch 2 commit `6981067d`. Implementation and tests:
`7315fbe13f6b2bf5361c234f8afa56a36292dce0`. The commits after it change only this report; the head is in the hand-over message.

## 1. What changed

| File | Change |
|---|---|
| `game/index.html` | RELOAD decides by what became of the step, not by the wait being over; safeguards on the press; a stalled stylesheet no longer hides the notice; the warning line is announced (`aria-live`) |
| `game/js/story-flow.js` | tells the notice whether a step is still being saved, looks for another tab first, and supplies the "not confirmed" line |
| `game/qa/run_asset_recovery_qa.js` | ten new cases (43 in all) |

The notice's look, size, place and approved wording are as they were.

## 2. How a pending save is judged

`CYOA_RECOVERY.saving()` is true while a write is under way or queued. When it becomes false that only means the writing is
over. Whether it worked is read from the visit's own state, which changes to "saved" only after the save store has read the
bytes back. RELOAD goes on only if no new warning has come up since the press.

| After RELOAD is pressed | Result |
|---|---|
| Nothing outstanding | Reloads at once |
| The step is saved | Reloads by itself; one press is enough |
| No answer in 1.5 s | Stays; "not confirmed" warning; RELOAD usable again |
| The step fails | Stays; approved save-failure warning |
| Another tab takes over | Stays; "THIS VISIT IS NO LONGER BEING SAVED."; the newer record is not touched |
| The warning was already on show | Reloads, as before |

**Late answers.** After the 1.5 s the waiting is cancelled and cannot navigate. If the step is then saved, the warning goes and
the page stays. If the save guard gives it up (its own five seconds), the warning becomes the save-failure one. If the player
presses again while there is still no answer, the page reloads at once: they have been told.

## 3. Press safeguards

- While RELOAD waits, further presses do nothing, the button keeps the focus, and nothing under the notice answers.
- A press counts for a warning only if it *began* with that warning on show, at least 0.7 s after it came up. So the original
  click, a double click, a held Enter, and a Space pressed before and let go after confirm nothing.
- A warning there when the notice opened needs no such pause.
- If the notice goes away by itself (a slow file arrives), a waiting RELOAD is cancelled with it.

## 4. Wording for the owner

Provisional, new: **YOUR VISITOR RECORD HAS NOT BEEN CONFIRMED. / RECENT PROGRESS MAY BE LOST.** (the PMO's proposal, unchanged).
Picture: `127_asset_recovery_2a/2-not-confirmed-provisional.jpg`.

## 5. The deliberately unsaved visit, for real

The test loads a finished visit, makes its backup fail, and answers YES: BEGIN UNSAVED. It then plays the prologue unsaved, and
Chapter 1's art is refused until the retries run out. (The opening's own art is already in memory, so Chapter 1's is the first
that can fail.) The approved warning shows, RELOAD works at the first press, nothing is written, and CONTINUE opens the old record.
Picture: `127_asset_recovery_2a/1-deliberately-unsaved.jpg`. Picture 5 of docs/126 shows the other-tab notice and is kept as it is.

To reach this quickly, the death popups' two settings files are also refused, which puts BEGIN AGAIN on the stage.

## 6. The stalled stylesheet

**Confirmed on Batch 2's code in Chromium:** the notice was in the page and focused, but nothing was drawn. Firefox drew it.

**Corrected:** when the notice comes up and the stylesheet has not answered, its link is removed and the file is asked for again
from a script, which does not hold up drawing. The game does not start until it arrives. Both browsers now paint the notice
(checked by pixel colours in a picture), RELOAD works by keyboard and mouse, and if the file comes the menu opens, styled,
without a reload. Ordinary loading takes the same path as before. Picture: `127_asset_recovery_2a/3-stalled-stylesheet.jpg`.

## 7. Results

One browser and one worker at a time, chosen cases only.

| Cases | Chromium | Firefox |
|---|---|---|
| Eight RELOAD cases | 26/26 | 26/26 |
| Deliberately unsaved visit | 5/5 | 5/5 |
| Stalled stylesheet | 5/5 | 5/5 |
| Six earlier cases: normal, other-tab, save-failing, unsaved-visit, stylesheet-persistent, script-stage | 13/13 | 13/13 |

The writes are really held up: another page of the same origin keeps a transaction open on the save guard's database. Failures
come from the browser's storage refusing the write. No test sets the save status. Test timing: the pauses between image attempts
are shortened in the RELOAD cases, and the 45 s stall uses a moved clock.

**Negative control (Chromium).** Against Batch 2's page and flow (plus one line so the test can ask whether a write is pending),
the timeout, failure, takeover and stylesheet cases all fail.

**First failures, all in the tests:** the unsaved case first refused the opening's art, which is already in memory; it then
expected exactly three requests for each file, and one is asked for five times (section 8); and Playwright's picture waited for
fonts that a hanging stylesheet holds back, which is now switched off for this runner.

## 8. Remaining uncertainties

- `foyer_named_plant_pedestal.png` was asked for five times, not three, when refused in Chapter 1. The cause was not looked into.
  The retries still end and the notice still comes.
- A stalled stylesheet is noticed only after the usual 45 s; until then the page is blank.
- A stylesheet pending together with a *missing engine script* was not tested.
- Not run: the other 27 earlier cases, the validators, the full gate. Safari, Windows, touch and screen readers were not tested.
- RETRY and CHECKPOINT with failing art are still for the consolidated regression.

## 9. Unchanged

Generated content (hash `bda2d36be529`), storyboard pin `db9718d3`, artwork, save schema, endings and the draft banner.

## 10. For consolidation

The owner has approved adding `game/qa/run_asset_recovery_qa.js` to the comprehensive automatic browser gate. It is **not** wired
into CI here.

Elapsed: implementation, tests and this report were ready at 13 min 22 s; the push was verified at 24 min 40 s, past the 15-minute
maximum. No testing was done in between.
