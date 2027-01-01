# Corrective Batch 2: asset loading, failure recovery and public-site resilience

Final release register FR03. Owner-authorized 2026-12-31. Branch `agent/final-release-asset-recovery-20261231`, from the accepted Batch 1B commit `ca9b87ea`. **The notice's wording and look are provisional until Nate accepts them.**

A file that fails is now asked for again quietly. If it still cannot be had, the player gets a notice with a working RELOAD button, and the saved game is untouched.

## 1. Root causes

- **One failed image was final.** The image loader (`G.decodeImages`) asked once. Its callers then only recorded the error in a page attribute that no player sees. An image that arrived but could not be decoded counted as loaded.
- **The printer hid the failure.** If the next chapter's art failed while the printer played, the printer finished anyway and opened a scene that was not there.
- **A missing story started another game.** The page chose the reception fixture whenever the story was absent, without asking whether it should have been there.
- **Two pictures were outside the loader altogether:** the game's own frame (`layout-final.png`) and the inspector's frame (`item-overlay.png`). Their failure was never noticed. Found in this batch.

## 2. Files changed

| File | Change |
|---|---|
| `game/index.html` | The recovery notice, written into the page itself so no missing file can remove it. Watches the page's own scripts and stylesheet. |
| `game/js/pixeltext.js` | Retries in the one image loader |
| `game/js/main.js` | Story asked for again; never replaced by the fixture; the two frames are now required |
| `game/js/story-flow.js` | Failures reach the notice; the printer waits instead of finishing into nothing; what RELOAD must say and wait for |
| `game/js/chapter-transition.js` | Printer art that nobody answers for is given up after 20 s |
| `game/js/main-menu.js` | Its loading is watched for stalls |
| `game/js/save-notice.js` | Lets the notice use the game's own lettering |
| `game/qa/run_asset_recovery_qa.js`, `.gitignore` | New fault-injection suite; its output is not committed |

## 3. What is required and what is not

| Class | Files | When it cannot be had |
|---|---|---|
| Required | Everything decoded at boot (frames, lettering, interface and item art, opening scenes, death-popup pictures), the menu's art, a chapter's art, the story, the stylesheet, every engine script | Notice with RELOAD |
| Optional, existing fallback kept | Printer art | Skipped, as before, after its own single retry |
| Optional, existing fallback kept | Death-popup settings | Batch 1A's approved plate, as before |
| Not needed by the public game | The reception fixture script | Ignored |

## 4. Retry and time limits

- **Images, story, stylesheet:** two more attempts, after 0.6 s and 1.8 s. Three in all, then no more.
- **Engine scripts:** no automatic retry. Scripts depend on the ones before them and must not run twice, so loading stops at the missing one and the notice appears at once.
- **Image retries** bypass a cached refusal and leave the good file in the cache. A failed attempt is never remembered. A normal load is unchanged and nothing is downloaded twice.
- **Requests that never answer:** the notice appears after 45 s in which nothing at all has arrived. This is not treated as a failure: the request is still waited for, and if it comes the notice goes and the game carries on. Slow answers that keep arriving never trigger it.
- **Printer:** keeps its own retry; the loader's is switched off for it.

## 5. The notice

> THE REQUESTED MATERIALS
> COULD NOT BE DELIVERED.
>
> PLEASE RELOAD TO TRY AGAIN.
>
> **RELOAD**

It uses the save notice's colours and button, in the game's lettering when that has loaded and plain type when it has not. RELOAD is a real button, focused at once, usable with Enter, Space or the mouse. Nothing underneath receives a key or click. A key still held from skipping the printer does not press it. There is only ever one.

If the visit is not being saved, one more line is shown, because RELOAD would lose progress:

| Situation | Extra line | Wording |
|---|---|---|
| The last step could not be saved | YOUR VISITOR RECORD COULD NOT BE SAVED. PROGRESS MAY BE LOST. | Already approved |
| Another tab has taken over the record | THIS VISIT IS NO LONGER BEING SAVED. | Already approved (part of the longer plate) |
| The player chose not to save | THIS VISIT IS NOT BEING SAVED. RELOADING WILL END IT. | **New, for Nate's review** |

Pictures: [boot failure, RELOAD focused](126_asset_recovery/1-boot-failure.jpg) · [without the game's lettering](126_asset_recovery/2-without-the-games-lettering.jpg) · [Chapter 9 failure](126_asset_recovery/3-chapter-9-failure.jpg) · [during the printer](126_asset_recovery/4-printer-failure.jpg) · [visit not saved](126_asset_recovery/5-visit-not-saved.jpg)

## 6. Boot and missing scripts

A page that names the story plays that story or nothing. `?story=reception` on a development address and the polish lab still play the fixture. A script that arrives cut short is caught too: if everything has arrived and the game has not started, the notice appears. Opening the game from disk still works.

## 7. Chapter changes

The step is committed and saved before the art is asked for, as before. On failure it stays committed, once. RELOAD and CONTINUE then open the new chapter on that same step. With the printer playing or skipped, the printer now stays in place under the notice; with it off, the old scene does.

## 8. Saves

Nothing here writes or removes a record. RELOAD first lets a write already under way finish (1.5 s at most). The Batch 1 and 1A notices, questions, restore points and tab protection are unchanged.

## 9. Results

Local server and staged public build only; one browser and one worker at a time. The new suite has 33 cases and 65 checks per browser. All pass in Chromium and Firefox.

| Area | Covered |
|---|---|
| Boot, menu, CONTINUE | Refused once or twice, refused always, RELOAD by keyboard and mouse, exact save resumed |
| Chapter 8 to 9 | Printer on, skipped and off; recovered and lost; one commit; same step, inventory and flags after RELOAD |
| Scripts | Story refused, cut short, never replaced; three engine scripts missing and two cut short; stylesheet |
| Slow and stalled | A 3 s answer, a 45 s stall of an image and of a script, stalled printer art |
| Saves and notices | Death settings missing, another tab's record, failing storage, unsaved visit |
| Normal path | CONTINUE and a full printed change of chapter: no notice, no repeat request, no failed request |

Existing checks run again: save-store validator 75/75; main-menu validator 21/21; loader contract 81/81 (Chromium); public-site check, all 694 images; five related save-integrity cases, 32/32 in both browsers.

The suite was run in groups, not as one continuous run. Two one-line corrections came after most groups (section 10, items 3 and 4). The checks that exposed them and the cases they touch were run again.

## 10. First failures and corrections

1. **Boot frame refused, no notice:** the two pictures outside the loader (section 1). Fixed.
2. **Test set-up, five failures in Chromium:** cut-short files served as cacheable, a stylesheet already cached, a wait for something created later, and one wrong expectation. The tests were corrected.
3. **The public page named the development-switch file:** my new inline script mentioned it. The save-store validator caught it. Removed.
4. **The loader contract test stopped:** `main.js` looked for the story's tag on a page without one. It now looks only on the game's own page.
5. **Firefox asks twice by itself for a failed page script,** so the test now counts the game's own two retries.

## 11. Limits

- If `game/index.html` itself never arrives, the browser's own error page is all there is.
- A stylesheet that never answers (rather than failing) blocks all drawing, so the notice may not be visible. Not tested.
- A temporary failure of an engine script needs the player to press RELOAD.
- A picture cut short without any network error can still pass as whole on its first attempt in Firefox. Retries check only that the download completed.
- Death-popup pictures are loaded at boot, as before, so one that stays missing stops the game from starting.

## 12. Not tested

- The full regression gate and the complete existing suites, as instructed.
- The two surviving endings were not played. Their art is part of Chapter 9's, which is covered, and nothing in their timing, text or eligibility changed. The save suite's check that they show no recovery plate passed.
- RETRY and CHECKPOINT with failing art (same code path as an ordinary change).
- The unsaved-visit line was shown by raising the notice directly, not through a real failure.
- Safari, Windows, touch and real screen readers.
- The new suite is not in CI. That is a decision for consolidation.

## 13. Unchanged

Story, artwork, generated content, storyboard pin `db9718d3` and content hash `bda2d36be529`. DRAFT PLAYABLE PREVIEW stays.

## 14. Commits and time

- Implementation: `6ec816ddde5a38571fdeeb488815edfbe937ff7d`
- Tests: `bc5bc4265f87a377f85a779b962e4ef8edd9e0e3`
- This report is the commit after them, the head of the branch.
- Elapsed: about 19 minutes, 10:31 to 10:50 on 2026-12-31, including set-up and this report.
