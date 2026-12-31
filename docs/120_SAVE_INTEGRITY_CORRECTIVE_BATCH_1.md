# 120 — Save integrity: Final Release Corrective Batch 1

**Date:** 2026-12-30.

**Authorization:** owner, 2026-12-30, for FR68, FR70, FR01, FR02, FR77 and FR78 only. Specification: `docs/final-release/BATCH-01.md` on `review/final-release-pmo-20261230` at `c8b4394ef28a9b3c6dabd1828121daa82dda4320`.

**Branch:** `agent/final-release-save-integrity-20261230`, from game `main` `7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e`. Review only: no pull request, no merge, no deployment.

**Unchanged:** the storyboard pin (`fa13b6e2`), content `32f44aeb1bb0`, all narrative, artwork, probabilities, printer behaviour, both endings and the DRAFT PLAYABLE PREVIEW banner. No file under `story/`, `art/` or `game/content/` is touched.

**Result:** all six findings are fixed, and the original record survived every tested failure in Chromium and Firefox. Every step of the full gate has passed on the final game code. Four browser suites failed on their first run there and passed when repeated; section 6 lists each one. The new wording in section 4 needs approval.

## 1. Commits

| Commit | What |
|---|---|
| `82a4946` | The six fixes, the new tests and their place in the gate |
| `3aa7351` | An unsaved visit stays unsaved through a death; focus returns after DISMISS; exact updates to existing tests |
| `5a778b5` | A double click on NEW GAME does not confirm itself |
| `c67fbbf` | Internal labels renamed because they matched story ids. **The final game code; the full gate ran on it** |
| `4eb25ac` | The staged-site check waits for a page to finish loading before it leaves. The staged site is byte-identical to `c67fbbf` |

This report and its evidence follow in a last commit that changes only `docs/`. To list every changed file: `git diff --stat 7996ae8d HEAD`.

## 2. What each finding was, and what happens now

"Original record" below is a real Chapter 8 save with eight items, a retry point and a checkpoint: 534,424 characters. "Before" was reproduced on the released build with the unmodified Phase 4 probes, in Chromium and Firefox, with the same outcome in both unless noted. Every case is in [before-after.json](120_save_integrity/before-after.json).

| | Before (`7996ae8`) | Now |
|---|---|---|
| **FR68** no room for the backup | NEW GAME destroyed the record; no copy anywhere | Record unchanged; the menu asks whether to begin without saving |
| **FR68** backup write refused | Record destroyed | Same as above; the earlier backup is unchanged too |
| **FR68** saves cannot be read | Menu said there was no record; the first step overwrote it | Menu says records cannot be reached; nothing is written |
| **FR68** BEGIN AGAIN | The finished record was overwritten with no copy | The finished record goes to the backup first |
| **FR70** incompatible record | "IT HAS BEEN SET ASIDE", said before it was | The approved wording; the bytes move only when NEW GAME succeeds |
| **FR01** storage fills up during play | Silent; progress lost at the next reload | One notice per episode; last good record kept; recovery announced after a verified write |
| **FR02** `?new`, `?new-game=0`, `?utm_campaign=x&new` | Record destroyed by opening the link | Ordinary menu; record unchanged |
| **FR02** `?nomenu`, `?seed=…`, `?qa` | Menu skipped; `?qa` could write a record the game then refused | Ordinary menu; no hook exists |
| **FR77** popup configuration missing | The next save dropped RETRY and CHECKPOINT (in Firefox only when the file stayed missing) | Both kept in every case; the file is requested again |
| **FR78** two tabs, 134 steps and 131 | The older tab rolled the record back to 131 | Record stays at 134; the older tab is told |

## 3. How it works

**One file owns the saved game.** [`game/js/save-store.js`](../game/js/save-store.js) is the only code that reads, backs up or writes it. A test fails if another file does.

**Replacing a record** happens in this order: read it, copy its exact bytes to the backup key, read the backup back, write the new record, read that back. If any step fails the old record is still there, and so is the earlier backup. The menu is not left until this has succeeded.

**Two tabs.** Each write runs inside one IndexedDB transaction, which the browser runs one at a time for the whole site. Inside it, a tab may write only if the record on file is byte for byte the one it last read or wrote. The transaction also stores a token that is new with every write, so a tab whose view of localStorage is a moment behind is refused as well. Step numbers are never compared. Storage and focus events only make the warning appear sooner.

**No coordination, no writing.** If IndexedDB is missing or does not answer in five seconds, the game does not fall back to unguarded writes. It asks the player about an unsaved visit.

**The question.** The kiosk shows it on its own screen, with NO first and focused. The NEW GAME plate does not answer it, a held key does not, and neither does a double click. Escape is NO. BEGIN AGAIN asks the same question on a plate at the ending. After YES the visit writes nothing at all until the page is left, even if space returns.

**Development switches** are in `game/js/dev-switches.js`. `tools/pages/site.js` leaves that file and its line out of the public site, so there is nothing to switch on. As a second guard they answer only on a local address, and names must match exactly.

**Restore points** are now recorded whether or not the popup configuration loaded. A missing file is requested up to twice more at boot, and again at a death. If it is still missing there, the player is told to reload.

## 4. New and changed text

FR70 and the "cannot be replaced" question use the owner's approved words. **The other lines below are new and need PMO or owner approval.**

| Where | Text | Status |
|---|---|---|
| Kiosk, incompatible record | YOUR VISITOR RECORD COULD NOT BE READ. PRESS NEW GAME TO BEGIN A NEW VISIT. | approved |
| Kiosk and ending, question | YOUR VISITOR RECORD CANNOT BE REPLACED. YOUR EXISTING RECORD WILL BE KEPT. BEGIN WITHOUT SAVING? | approved |
| Answers | NO: GO BACK. / YES: BEGIN UNSAVED. | new |
| Kiosk, storage unreadable | VISITOR RECORDS CANNOT BE REACHED. PRESS NEW GAME TO BEGIN YOUR VISIT. | new |
| Its question | VISITOR RECORDS CANNOT BE REACHED. BEGIN WITHOUT SAVING? | new |
| Question, nothing on file | YOUR VISIT CANNOT BE SAVED. BEGIN WITHOUT SAVING? | new |
| Kiosk, changed while the menu was open | THE RECORD ON FILE HAS CHANGED. CONTINUE YOUR VISIT, OR BEGIN A NEW ONE. | new |
| Notice, save failed | YOUR VISITOR RECORD COULD NOT BE SAVED. PROGRESS MAY BE LOST. | new |
| Notice, recovered | YOUR VISITOR RECORD IS BEING SAVED AGAIN. | new |
| Notice, another tab | YOUR VISITOR RECORD HAS CHANGED SINCE THIS VISIT BEGAN. THIS VISIT IS NO LONGER BEING SAVED. (RETURN TO MENU / KEEP PLAYING) | new |
| Notice, recovery missing | RECOVERY OPTIONS COULD NOT BE LOADED. YOUR VISITOR RECORD IS KEPT. RELOAD BEFORE BEGINNING AGAIN. (RELOAD / DISMISS) | new |

## 5. Screenshots

Kiosk messages and questions, Chromium above, Firefox below:

![Kiosk states](120_save_integrity/kiosk-states.jpg)

The question in place, and at an ending:

![Unsaved-visit question on the menu](120_save_integrity/menu-question.jpg)
![The same question at BEGIN AGAIN](120_save_integrity/begin-again-question.jpg)

Notices during play:

![Notices](120_save_integrity/notices.jpg)
![Another tab has written](120_save_integrity/notice-other-tab.jpg)

## 6. Tests

Full results, with every attempt: [results.json](120_save_integrity/results.json). Original logs of everything that failed first: [first-run-failures](120_save_integrity/first-run-failures/).

**New permanent tests**

| Test | Result |
|---|---|
| `node game/qa/validate_save_store.js` | 47 of 47. Nine deliberate breakages of the save code were each caught |
| `node game/qa/run_save_integrity_qa.js` (36 cases, on the staged public site) | 168 of 168 in Chromium, 168 of 168 in Firefox |
| The same browser suite against the released build | 30 of 66 checks pass in Chromium, 33 of 66 in Firefox; 31 and 29 of the 36 cases fail. So the tests do detect the old faults |

**Real storage limits.** The record is 525,602 characters. The test fills the browser's own quota (4,717,193 characters in both browsers) until 200,000 are free, so the backup cannot fit. The browser refuses the write itself; nothing is simulated. Cases that do simulate a failure say so in their names.

**Two tabs.** With 134 steps in one tab and 131 in the other, the record stays at 134 whichever tab writes first. When both write at the same moment, exactly one wins in each of 8 rounds: in Firefox 3 to 5; in Chromium the first tab won all 8, so the opposite order is shown there only by the separate ordered cases.

**Saves from earlier builds.** Eight sets of stored saves load and play on. In the other direction, a record written by this build loads in the released build with the same state and plays on, and this build then continues it. Checked in both browsers.

**The six-second ending hold** measured 6,017 ms in Chromium and 6,009 ms in Firefox while saving was failing.

**The full gate.** The steps of `node tools/ci/run-local-qa.js full` were run as parallel streams, with each command read from `qa.yml`: 29 content steps, 23 suites in each browser, and the layout lab (which passes with its 8 already listed failures, unchanged).

| Run | First attempts | What failed |
|---|---|---|
| First, on `5a778b5` | 74 of 76 passed | Story import (110 of 111), Firefox reception |
| Second, on `c67fbbf` | 72 of 76 passed | Chromium chapters 6 and 7, Firefox chapter 8, Firefox main menu |

| Failure | Kind | What was found |
|---|---|---|
| Story import, first gate | **Defect in this batch, fixed** | Seven internal labels (`yes`, `no`, `record` and others) were also story ids, which game code may not name. They were renamed; the check was not changed. It passes, 111 of 111 |
| Staged-site check, "failed request" | **Defect in this batch's test, fixed** | The new address checks left pages that were still loading. The check now waits; a failed request still fails it. 4 of 4 runs passed since |
| Chromium chapters 6 and 7, second gate | Overloaded machine | 6 of 817 checks: a death popup's picture had not loaded yet. The load average was 200 to 400, from other work on the same machine. Both passed in the first gate and when repeated |
| Firefox chapter 8, second gate | Overloaded machine | 3 of 610 checks: the chapter printer took 11 to 14 s instead of 9.7. Passed in the first gate and when repeated |
| Firefox main menu, second gate | Existing test race | The test looks after SETTINGS has already lit. Phase 4 recorded the same failure on the released build, in Chromium. Passed in the first gate and in two repeats |
| Firefox reception, first gate | Existing test race (FR04, Issue #42) | See below |

**Firefox reception, in detail.** This suite fails now and then on the released build too. Over all runs it failed 11 of 59 on the released build and 18 of 62 on this one. That looked uneven, so the two builds were run side by side 18 times each, then again with their folders exchanged. This build failed 9 of 18 and then 0 of 18; the released build 4 of 18 and then 3 of 18, so 9 of 36 against 7 of 36. No difference between the builds was shown, and the reception scene's own code is unchanged, but 36 runs each cannot rule out a small one. The test was not altered, because FR04 is outside this batch.

## 7. Existing tests that changed

No allowance was widened and no assertion removed. Four expectations changed because the behaviour was meant to change:

- `validate_main_menu.js` and `run_main_menu_qa.js`: the approved FR70 text and its line breaks. The new strings are checked too, and `?noprinter` must now do nothing on a public address.
- `run_story_qa.js`: `?new` used to destroy the save it replaced. The test now expects exactly one save and its one backup.
- `validate_ch09.js`: "Chapter 9 changed exactly four engine files" compared the working tree, so any later engine work would fail it. It now compares Chapter 9's released commit `7c857d18`, which is what it describes.
- `tools/pages/site.js check` used `?new` to start a game. It now goes through the menu's NEW GAME, checks that the visit is saved, and tries 14 development addresses.

## 8. Decisions for the PMO

1. **BEGIN AGAIN and the single backup.** BEGIN AGAIN now stores the finished playthrough in the one rolling backup, as BATCH-01 requires for any replacement. That pushes out whatever the backup held, which may be an earlier, unfinished playthrough the player replaced by mistake. The policy is unchanged and there is still one copy; the point is only that replaying now uses it.
2. **The backup has no way back in the game.** The player's old record is safe but only reachable with browser tools. That was already so, and adding a control was out of scope.
3. **The new wording** in section 4.

## 9. Limits and risks

- **A save completes a few milliseconds after a step,** where it used to be immediate. A page closed inside that moment loses that one step, never the record.
- **A tab still running the previous build** does not know the new rules and can overwrite a newer record. This can only happen to someone with the game open while a new version is released.
- **Without IndexedDB nothing is saved,** and the player is asked first. Current Chromium and Firefox have it.
- **A notice never covers a death popup or an ending being told.** If saving fails at that point, it appears afterwards.
- **Changing or deleting site data by hand** during a visit counts as another tab's change: that visit stops saving.
- **Not tested:** Safari, Windows, touch, a real screen reader, a real disk running full. Accessible names, roles and focus were checked in the page.
- Denied storage was tested with a page the browser itself refuses storage to. The Chromium preference used in Phase 4 turned out not to deny anything, so the Phase 4 `denied-native` result for Chromium shows nothing about denial. Firefox's did.

## 10. Rollback

Nothing is merged or deployed, so there is nothing to undo now. After a merge, `git revert` the commits in section 1, newest first; no other work depends on them. Saves need no conversion in either direction: the record format is unchanged and the previous build reads records written by this one. The small `cyoa-save-guard` IndexedDB database is left behind and is ignored by the previous build.
