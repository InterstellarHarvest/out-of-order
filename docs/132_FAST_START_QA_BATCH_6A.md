# 132 · Fast-start QA stabilization (Batch 6A, FR81)

**Status: ready for PMO review.** Test-only. No production file differs from Batch 5G.

| | |
|---|---|
| Starting branch and commit | `agent/final-release-presentation-5g-20261231` at `b7dfb9f90ae8ebd346159a9c90b6f24ddda4f325` |
| Review branch | `agent/final-release-fast-start-qa-20261231` |
| Storyboard pin, content | `db9718d305899e8b4908aa4f07fbee4789611ef3`, `bda2d36be529` (not touched) |
| Changed files | `game/qa/run_loading_layout_qa.js`, this report |

## Cause of FR81

The check named `fast` loaded the complete game and required that no loading message appear. The message is scheduled 700 ms after
the page starts, so the check passed only when the computer could load everything in less. On a busy Mac it could not, the message
appeared as designed, and the check failed. Reproduced on purpose: with one picture answered 1.2 s late, the Batch 5G check fails
with `EMPTY C M menu` (cover, message, menu), which is correct behaviour of the game.

## Correction

The old case is now two, and the slow one no longer relies on a delay in milliseconds.

| Case | What decides the order | What it proves |
|---|---|---|
| `fast` | The menu painting is held by the test server until more than 1.2 s have passed. The message timer is held until the menu stands, then let go. | Plain cover, then menu, no message. The late timer adds nothing and does not try again. Credits opens. |
| `ordinary` (new) | Nothing is held or delayed. | The real start. Both orders are accepted, but the message must be there if the cover still was when the timer ran, and must not be if it was gone. |
| `slow` | The painting is held until the message has been examined, then let go. The timer runs untouched. | The approved message, then the menu, once. |

The test wraps `setTimeout` in the test browser and acts only on the callback named `standBy` (`game/index.html`). It does not
go by the 700 ms, which other code could share. The production callback, readiness and clean-up code all run as shipped; the
test never places a message or sets a result.

**Why the computer's speed no longer matters:** each step waits for the one before it, not for a clock. The ordinary 15 s limits for
a page that never answers remain and were not raised.

## Assertions

**Kept:** exact wording; painted, centred and small; status role, nothing to press; unfinished stage unreachable; no bare stage;
no recovery notice; one message at most; cover gone and stage live; NEW GAME focused; no file requested twice; start without the
menu; lettering identical to the game's; both window sizes; no page error.

**Changed:**

| Before | Now | Why |
|---|---|---|
| `fast`: no message in an uncontrolled start | No message when the menu is ready before the timer | That is the product requirement; the rest was the computer's speed. |
| `slow`: message seen between 700 and 1,300 ms after page start | Timer requested with exactly 700 ms, never run early, message present as soon as its callback returns | The upper limit measured scheduling. A changed pause, or a message that lags its timer, still fails. |
| Frame watcher stopped at the menu | It continues | A message that comes back later is now seen. Stricter, and shared by all cases. |

**Added:** the cover is really plain in a picture of the page; the late timer is harmless; the menu responds.

## Results

One browser and one worker at a time. The Mac's load average was about 66 to 157 during this work, from other projects. No
artificial load was created.

| | Chromium | Firefox |
|---|---|---|
| `fast`, three runs | 7/7 each | 7/7 each |
| `ordinary` | 6/6, no message, menu after 515 ms | 6/6, no message, menu after 401 ms |
| `slow`, 1920×1080 and 1366×768 | 8/8 each | 8/8 each |
| `ordinary` with one picture 1.2 s late | 6/6, with the message | 6/6, with the message |
| `stylesheet-stalled`, `stylesheet-late`, `missing` (they share the watcher) | 10/10 | 10/10 |

**Deliberate delay:** every `fast` run was held until at least 1,255 ms, and its menu came after 1,300 to 1,342 ms. All six passed.

**Initial failures:** none. Every corrected case passed on its first run.

## Negative controls (Chromium)

Disposable copies of the game outside the repository, each with a deliberately broken `index.html`. None is committed.

| Broken behaviour | Caught by |
|---|---|
| Message shown at once, always | `fast` (4 checks, among them "no message"); `ordinary` and `slow` (timer: 700 ms, never early) |
| Late timer still places a message after the menu | `fast` ("the timer after the menu"); `ordinary` (sequence, and timer) |
| Message never shown | `slow`, both sizes ("the message comes with the timer") |

`fast`, and an `ordinary` start that is quick, pass when the message never shows; that is right for them. `slow` always catches it.

## Limitations

- If `standBy` is renamed, these cases fail until the name is changed in the test. That is deliberate: they cannot pass unnoticed.
- The slower path of `ordinary` was shown with a late picture, not met by chance.
- Not run, as instructed: the `shared-file` and `screens` cases, the complete suite and the full gate.
- This suite is still not part of the automatic browser gate (carried forward from docs/130).

## Timing terms

700 ms is the pause before the message. About 0.8 s was the observed first feedback. 15.3 s was the throttled *appearance* of the
menu under normal motion (docs/130 calls it "usable"). The nominal `startReadout` delay under normal motion is 3.35 s. About
18.7 s to the first control that can be used is an estimate from those two figures, not a measurement. Nothing was measured again.

## Time

Started 14:39:47. Browser testing took about 2.5 minutes; tests were complete after 3 min 46 s. The final elapsed time, with push and
verification, is in the hand-over message.

## Consolidation and rollback

- **Consolidate:** use this branch as the next game base; it is Batch 5G plus two commits. In the consolidated gate run
  `NODE_PATH="$(npm root -g)" node game/qa/run_loading_layout_qa.js` without arguments: all 8 cases, both browsers.
- **Roll back:** revert the test commit. The game is unaffected either way; the old check would again fail on a busy computer.
