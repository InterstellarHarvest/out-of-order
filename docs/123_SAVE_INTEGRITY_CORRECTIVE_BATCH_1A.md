# 123 — Save integrity: Corrective Batch 1A

**Date:** 2026-12-31.

**Authorization:** owner, 2026-12-31 (Final Release Integration brief, section 5). It answers the PMO's independent review of Batch 1, `docs/final-release/BATCH-01-REVIEW.md` on `review/final-release-pmo-20261230` at `ffa128dc6bc699ed96b71d073ae039c6452a1bc9`.

**Branch:** `agent/final-release-save-integrity-1a-20261231`, from the submitted Batch 1 commit `506bbe626dc4b8728ba61b51a0eb6138355f937e`. The submitted branch is unchanged. Review only: no pull request, no merge, no deployment.

**Unchanged:** the storyboard pin (`fa13b6e2`), content `32f44aeb1bb0`, all narrative, artwork, dice, printer behaviour, both surviving endings and the DRAFT PLAYABLE PREVIEW banner. The record format is unchanged, so saves need no conversion in either direction.

**Commits:** `84e703a`, the code and tests (its message says 56 browser cases; the count is 52), and the commit that adds this report.

**Result:** both findings were reproduced first and are fixed. The recovery warning has the approved words and buttons and cannot appear on either surviving ending. A stale tab cannot write over newer progress in any of the PMO's four scenarios, or in the others listed in section 3. This is the focused regression for the correction; the full gate belongs to the combined candidate.

Batch 1's report is [docs/120](120_SAVE_INTEGRITY_CORRECTIVE_BATCH_1.md). Everything it says still holds except where this document says otherwise.

## 1. The two findings, reproduced

**FR78.** The PMO's script was run word for word against the submitted `save-store.js` ([tools/pmo-reproduction.js](123_save_integrity_1a/tools/pmo-reproduction.js), output in [pmo-reproduction.txt](123_save_integrity_1a/pmo-reproduction.txt)):

| Scenario | Submitted Batch 1 | Now |
|---|---|---|
| control | 134 saved, 131 refused, 134 on file | the same |
| abort | both writes report success, 131 on file | the first write reports failure and writes nothing; 131 then replaces 130 |
| reprobe | both report success, 131 on file | 134 saved, 131 refused, 134 on file |
| first-probe | both report success, 131 on file | 134 saved, 131 refused, 134 on file |

In "abort" the simulator fails every transaction of the newer tab's write. That write now stops before any byte is written and says so, so 134 was never on file and nothing newer is lost.

**FR77.** In the real game, with both popup files blocked, the submitted build showed the recovery warning on both surviving endings in Chromium and in Firefox, and again after a reload there. The new browser cases fail on the submitted build for exactly that reason ([before-506bbe6](123_save_integrity_1a/before-506bbe6/)).

## 2. What real browsers do

The PMO asked which of the simulated conditions can occur naturally. Two tabs of one profile were run against each other: one writing a 530,000-character record 1,000 times inside a guarded transaction, the other looking inside its own transaction as fast as it could ([tools/real-tabs-staleness.js](123_save_integrity_1a/tools/real-tabs-staleness.js), [real-tabs-staleness.json](123_save_integrity_1a/real-tabs-staleness.json)).

| | Looks | Looks that saw the committed marker without its bytes |
|---|---|---|
| Chromium, two renderer processes | 78,611 | 0 |
| Firefox | 12,505 | 0 |

- **A tab whose view of localStorage stays out of date** (the simulator's "stale" tab): never seen. With the bytes written inside the transaction, neither browser showed a second tab the marker without the bytes even once.
- **A transaction that fails after localStorage was written:** natural, though rare. It happens when the tab is closed or killed in the few milliseconds between the write and the commit, or when IndexedDB itself fails. By itself it was harmless in Batch 1, because the other tab then sees different bytes. It only became a rollback in combination with a stale view.
- **A write cut off part way:** natural for the same reasons, under any design.

So the three failing scenarios need a stale view that neither browser produced. The guard no longer depends on that: it is now safe against all of them.

## 3. FR78: how the guard works now

Everything is in [`game/js/save-store.js`](../game/js/save-store.js); its header states the rules.

**The mark names the bytes.** Beside the record, IndexedDB holds its mark: an id that is new with every write, the fingerprint of the bytes that write put on file, and the fingerprints of the records replaced before it (the last 64). In Batch 1 the mark was only an id, so a tab could pair an old record with a new id. Now a tab can check that what it sees is what the mark names.

**Claim first.** A write commits its mark in one transaction, then puts the bytes on file inside a second one that checks the mark is still its own. A failed transaction can no longer leave new bytes under an old mark: either the claim failed and nothing was written, or the claim stands and every other tab is refused by it. Nothing is turned back to older bytes afterwards. A save is reported as done only when the bytes were read back and the committed claim names them.

**What a tab may take as its own.** When a tab looks at the record:

| It sees | It means | The tab |
|---|---|---|
| the bytes the mark names | the record on file | holds it |
| no mark at all | a save from before marks existed | holds it; bytes must still match at each write |
| bytes the mark has never named | a build without marks, or a tool, wrote them after the mark | holds it, under a new id, so the tab it overtook is refused |
| bytes the mark says were **replaced** | this tab's view is out of date, or somebody put an old record back; from here the two look the same | never writes. The menu says VISITOR RECORDS CANNOT BE REACHED and offers only an unsaved visit |

**The last row is the PMO's reprobe and first-probe cases.** That page never takes the old bytes, however often it looks or however long it waits.

**Not locking anyone out.** The same picture arises honestly: a write cut off after its claim, or a backup copied back over the record by hand (the only way back to a backup, docs/120 section 8). So a later page load that sees the same bytes at least two seconds after the first one takes them as on file. At start-up the game does this by itself: it loads the page again once, before any menu is shown. Measured in the browser cases, the menu then took 3.1 to 4.2 seconds to appear, once.

**Every case in the brief:**

| Case | Outcome |
|---|---|
| Mark and bytes disagree | The four rows above |
| A transaction fails after localStorage was written | The claim was already committed and names those bytes: the save stands, other tabs are refused |
| A transaction fails before | Nothing is written; the write reports `guard` |
| A stale tab probes or reprobes | Refused; nothing written or backed up |
| Another tab replaces, removes or advances the record | `changed`, as in Batch 1 |
| Same step number, different state | Two records: bytes and fingerprints are compared, never step numbers |
| An old save with no mark | Loaded and saved on from; its first write creates the mark |
| IndexedDB missing, silent, or lost between claim and bytes | Nothing is written; the player is told |
| The mark deleted during a visit | That visit is refused (`changed`); back at the menu the record is taken as one without a mark |
| Backup cannot be made or read back | Refused with the record and the earlier backup as they were (Batch 1), and the mark names the kept record again |

**Development starts.** QA and the review-starts page put a save on file and open the game with `?nomenu`. Putting the same save back twice looks exactly like the last row above. A start without the menu on a development address therefore takes what is on file as put there on purpose. The public site has no development addresses and no start without the menu (Batch 1, FR02), so this cannot be reached there.

## 4. FR77: fatalities only

`story-flow.js` used to treat any ending without popup configuration as a death. A chapter's last node and both surviving endings are endings with a cause too.

The game now asks the story build itself. `tools/story-import/import.js` records the canonical death export's 42 endings as `fatalEnds` in the build header of `game/content/story.generated.js`. That file is the game; if it is missing nothing runs. The popup files that may have failed to load are not consulted. Recovery handling runs only when the state is on one of those 42 nodes.

The story itself (`STORY`) is byte for byte as it was, and the content hash is still `32f44aeb1bb0`: only the build header gained the list.

RETRY and CHECKPOINT are still recorded on every step whether or not the popup files loaded (Batch 1), and BEGIN AGAIN on a surviving ending still puts the finished record in the backup before replacing it.

## 5. Wording and the notice plate

The recovery warning is now exactly:

> RECOVERY OPTIONS COULD NOT BE LOADED.

with RETURN TO MENU and DISMISS. A visit the player chose not to save gets DISMISS alone. A visit whose saving has failed, or which another tab has taken over, gets both buttons. The earlier claim that the record "is kept" is gone. All other Batch 1 wording is as approved.

![The warning on a saved visit](123_save_integrity_1a/screens/chromium-notice-recovery-1a.jpg)
![The warning on a deliberately unsaved visit](123_save_integrity_1a/screens/firefox-notice-recovery-unsaved.jpg)

**One plate, in order of importance.** The plate shows one notice at a time. In Batch 1 a new notice replaced the one on show. Now a question outranks a notice that saving has stopped, which outranks a save failure, which outranks the recovery warning. A lower one waits and appears when the higher one is answered or dismissed. So the recovery warning cannot hide a save failure, and BEGIN AGAIN's question is asked over it and gives it back on NO. When the player leaves the ending, a recovery warning about it is taken away.

![The recovery warning shown after the save failure was dismissed](123_save_integrity_1a/screens/chromium-notice-recovery-after-failed.jpg)

## 6. BEGIN AGAIN

No change of behaviour: the single rolling backup, verified before replacement, the unsaved-visit question when that cannot be done, and no question in a normal replay. It now goes through the claim-first write. Checked again on both surviving endings in both browsers, with and without room for the backup.

## 7. Tests

Results with every check: [results.json](123_save_integrity_1a/results.json). Machine load is recorded with each step in [focused-regression.txt](123_save_integrity_1a/focused-regression.txt).

**New and extended permanent tests**

| Test | Result |
|---|---|
| `node game/qa/validate_save_store.js` | 75 of 75 (was 47). New: the PMO's four scenarios as written, the transaction that fails after the bytes, a write cut off after its claim, a record put back or removed from outside, a build without marks, a look that falls inside another tab's write, IndexedDB lost between claim and bytes, a deleted mark, 60 saves on |
| The same new cases against the submitted `save-store.js` | 25 of 75 fail, the PMO's three among them |
| `node game/qa/run_save_integrity_qa.js` (52 cases, 36 before, on the staged public site) | 466 of 466 checks: 233 in Chromium, 233 in Firefox |
| Its 16 new cases against the submitted build | 50 of 102 checks fail across the two browsers |

**The new browser cases.** Cases named `-simulated` inject one fault; the rest use nothing but the browser.

| Case | What it shows |
|---|---|
| `survivor-…-skipped`, `survivor-…-typed` (both endings) | No recovery warning on either surviving ending with the popup files missing, then or after a reload; only BEGIN AGAIN; the final line as approved; ending C's six seconds; the draft banner; BEGIN AGAIN still backs up |
| `chapter-end-no-recovery` | A chapter's last node has an ending cause and shows no warning; CONTINUE crosses into the next chapter |
| `fatality-through-a-reload` | Both files missing at boot and again at the death: the approved warning; restore points on file; said again after a reload; with the files back, RETRY restores exactly |
| `config-…-once`, `config-back-by-the-ending` (Batch 1) | A request that fails once is asked again and the popup opens |
| `fatality-unsaved-visit` | A deliberately unsaved visit across a chapter to a death: DISMISS alone; nothing written |
| `fatality-while-saving-fails` | The save failure stays on show; the recovery warning waits and follows it |
| `fatality-after-another-tab` | The takeover notice stays on show; the recovery warning follows; the other tab's record is untouched |
| `fatality-and-the-question` | BEGIN AGAIN's question is asked over the warning; NO gives the warning back; YES begins unsaved |
| `stale-view-at-continue-simulated` | A tab at the menu, its view held four steps old: CONTINUE does not load the old record, NEW GAME replaces nothing |
| `stale-view-in-play-simulated` | The same in play, with the storage event withheld: its step is refused by the mark |
| `stale-view-at-first-look-simulated` | A first look that shows a replaced record: no menu on it, one reload, then the newest record |
| `write-cut-after-its-claim-simulated` | Claim committed, bytes never written: the last saved record is whole and the next visit is not locked out |
| `backup-put-back-by-hand` | The backup copied over the record with browser tools: offered after one reload, restored exactly |
| `fresh-page-reads-the-same-bytes` | Record and backup byte for byte: in the playing tab, on a page with no game code, after a reload, and from a page opened afterwards |

**Existing suites rerun on this code**

| Suite | Result |
|---|---|
| Story import acceptance (`validate_story_import.js`), story engine, import and sync verification | Pass |
| `validate_main_menu.js`, `validate_death_controls.js`, `validate_ch09.js`, CI artifact policy | 21, 45, 220 and 281, all pass |
| `tools/pages/site.js build` and `check` (the staged public site) | OK |
| Main menu, death controls, ending presentation, imported story, Chapter 9, printer preload (Chromium and Firefox) | 64, 106, all, 152, 952 and 60: all pass |
| Reception (`run_qa.js`) | 520 of 528 on the first run, then 286 of 286 twice in Firefox; see below |

**First failures**

| Failure | Kind | What was found |
|---|---|---|
| Firefox, `fatality-through-a-reload`, first full run (465 of 466) | Fault in the new test, fixed | The test demanded exactly six requests for the missing files at boot. Firefox makes eight. The check now requires at least six and records the count. The game's behaviour was right. Log: [first-run-failures](123_save_integrity_1a/first-run-failures/) |
| Firefox, reception, first run (8 of 528) | Existing test race (FR04, Issue #42) | Seven of the eight are the same checks with the same values as in Batch 1's report. The eighth samples a tooltip's fade 81 ms into it. Run again side by side with released `main`, both builds passed 286 of 286, twice each. The reception scene uses neither the save store nor the recovery notice. Not altered: FR04 is outside this batch. Log: [first-run-failures](123_save_integrity_1a/first-run-failures/) |

**Save speed.** A 530,000-character record, 60 writes each, both builds in one run ([latency.json](123_save_integrity_1a/latency.json)): the median went from 5.2 ms to 7.3 ms in Chromium and from 4 ms to 10 ms in Firefox, because a write is now two transactions. An earlier run on a busier machine gave 7.5 to 10.7 ms and 7 to 16 ms.

## 8. Existing tests that changed

No assertion was removed and no allowance widened.

- `validate_save_store.js`, "a wiped guard database": it used to expect the write to succeed. A mark that has vanished is now a reason to refuse; the test expects that, and that a new look then succeeds.
- `validate_save_store.js`, "a guard that could not note the write": it used to expect the record written with the marker lost. Now nothing is written and the write says so.
- `run_save_integrity_qa.js`, the two `config-…-missing` cases: the approved wording and buttons.
- `run_save_integrity_qa.js`, `x.seed`: a case's starting records now come with no mark, as on a fresh profile. Without it, cases that put the same save back several times took the two-second path each time. They passed either way: 166 of 168 in Chromium before this change, the two failures being the old wording.

## 9. Limits and risks

- **Two page loads that are both out of date.** A view that shows a replaced record on two separate page loads at least two seconds apart is taken as the record on file. Nothing else could tell it from a record somebody put back. Neither browser showed an out-of-date view even once (section 2).
- **Sixty-four records back.** A mark remembers the last 64 replaced records. A view older than that would be taken as bytes the mark never named.
- **A writer without marks cannot be guarded.** A tab still running the released build, or a tool, can overwrite anything; this build notices afterwards and refuses its own stale tabs. As in docs/120.
- **One extra reload** after a write cut off at the wrong moment, or a record restored by hand.
- **A deleted mark stops that visit saving** until the player returns to the menu.
- **Development addresses** take a re-seeded save without the check (section 3). The public site cannot.
- Not tested: Safari, Windows, touch, a real screen reader, a real disk running full. As in docs/120.

## 10. Files

| File | Change |
|---|---|
| `game/js/save-store.js` | The mark, claim first, what a tab may take |
| `game/js/story-flow.js` | Fatalities from the story build; which recovery notice; development starts; notices dropped when the ending is left |
| `game/js/save-notice.js` | Approved wording and buttons; one plate in order of importance |
| `game/js/main.js` | One reload at start-up when the store asks for it |
| `tools/story-import/import.js`, `game/content/story.generated.js` | `fatalEnds` in the build header (regenerated with the tool; story and content hash unchanged) |
| `game/qa/validate_save_store.js`, `game/qa/run_save_integrity_qa.js` | The tests above |

## 11. Rollback

Nothing is merged or deployed. After a merge, roll back Batch 1 and Batch 1A together, to the released build: it ignores the guard database, and saves need no conversion. Do not roll back to Batch 1 alone. Its code cannot read the marks this build writes and would refuse every save in a browser that had run this build.
