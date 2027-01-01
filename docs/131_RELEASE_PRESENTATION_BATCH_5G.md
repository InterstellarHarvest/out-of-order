# 131. Batch 5G: release presentation

2026-12-31. Register FR06, FR07, FR09, FR69, FR71 to FR73. For the Final Release PMO and the owner.

Instructions: `docs/final-release/PRESENTATION-5G.md` at `0b06837a850033b19f4f6abe14e9314094b3e3de` (PMO branch, read only).
Branch `agent/final-release-presentation-5g-20261231`, based on Batch 4 `1ae33404acaba9851e68dd52dca885537b6d90e4`.
Commits: Credits and descriptions
`1f175d485686635b348a7e649d942195daa5ffc6`; READMEs `e3660eed8484ab2c310cc4f20ebfdc5991dba4a4`; tests
`d67d19aad0926e11022cf8b1096512d13e7f863f`. The report's own commit is the branch head, given in the hand-over message.

**Result.** The approved Credits wording, player guide and descriptions are in. Two mistakes of Batch 4 were found (section 5):
a comment that made an existing check fail, corrected here, and a figure in docs/130 that was labelled wrongly.

## 1. What changed

| File | Change |
|---|---|
| `game/js/main-menu.js` | the spoken text of each Credits page ends with its instruction |
| `README.md` | the approved player guide first; the earlier page below it, marked historical |
| `game/README.md` | presented as the record of the historical reception fixture, with links to the guide and the public game |
| `game/index.html` | the approved description; one Batch 4 comment reworded |
| `tools/pages/site.js` | the same description on the root page |
| `game/qa/run_main_menu_qa.js` | Credits checks extended; `--credits` runs them alone |

**Credits (FR71).** Pages 1 to 3 end with "Press Credits again for the next page.", page 4 with "Press Credits again to close." The
sentence is part of the same single update, so nothing is announced twice.

**Guide (FR06, FR73).** The text is the approved one, character for character. One line was added under the play link, the label
**DRAFT PLAYABLE PREVIEW**, because the instructions ask for the status beside it. No link of either page was lost. The older
part opens with a warning that its documents give away the story.

**Identity (FR07, FR69).** The title was already "Out of Order" on both pages. No byline was added anywhere. Repository names,
addresses, licences and the approved tool acknowledgments remain.

## 2. Checks

One browser and one worker at a time.

| Check | Chromium | Firefox |
|---|---|---|
| Credits, `run_main_menu_qa.js --credits` | 16 of 16 | 16 of 16 |
| Four Credits pages and the status, compared with Batch 4 as pictures | identical | identical |
| Staged copy: root page leads to the game; title, description, UTF-8 | correct | correct |

The Credits checks cover three visitors: returning, first visit, and returning with reduced motion. For each: page numbers and
contents, the right instruction once per page and none on the status, one text change per page, no added live region, the name
"Credits", the focus on every page and after closing, keyboard and mouse, Escape from page 2, and the stored record unchanged.

Without a browser:

- Staged copy, in a new temporary folder: redirect, canonical link and fallback link unchanged; no development switch in it.
- Both READMEs: every relative link exists, the three licence files are tracked, and GitHub's own renderer shows the details block.
- `validate_main_menu.js` 21 of 21 (after the correction in section 5); CI artifact policy 281 of 281; `git diff --check` clean.

## 3. Startup downloads (FR69)

**What was measured.** A list of the files the staged game asks for up to the usable menu, one start in Chromium with reduced
motion, from this computer. No connection was simulated. "Transferred" is an estimate: text files compressed with gzip, as GitHub
Pages is expected to send them; pictures as they are. The public site was not asked.

217 files: 18.3 MB as files, about 14.9 MB transferred.

| Group | Files | File size | Transferred (est.) |
|---|---|---|---|
| Item pictures, all chapters | 72 | 4.5 MB | 4.5 MB |
| Main menu | 19 | 2.8 MB | 2.8 MB |
| Death pictures, all chapters | 42 | 2.2 MB | 2.2 MB |
| Frame (`art/ui/shell`) | 3 | 1.6 MB | 1.6 MB |
| NOTES, FILES and item slip panels | 3 | 1.6 MB | 1.6 MB |
| Prologue scenes and portraits | 13 | 1.0 MB | 1.0 MB |
| Interface sprites, glyphs, lettering | 38 | 0.7 MB | 0.7 MB |
| Story data | 1 | 3.2 MB | 0.35 MB |
| Code, page, layout data | 26 | 0.7 MB | 0.2 MB |

Largest single files: the menu painting (2.6 MB), the frame (1.2 MB), the FILES and NOTES panels (0.8 MB each). The story data is the
largest file on disk but not in transfer.

**Ready is not the same as usable.** The game marks itself ready when the menu is on the stage. With reduced motion NEW GAME can
be pressed at that moment. With normal motion the lamps come on first: ready at 1.3 s, usable at 4.7 s in this trace, 3.4 s later
by design (`startReadout`, 3350 ms).

**Possible savings, not made:**

1. **Load item and death pictures of later chapters with their chapter.** Up to about 5.5 MB, over a third of the transfer.
   Risk: today they are certain to be there. Later, a failure would show in play, so the recovery notice, RETRY, CHECKPOINT and
   inspection of a carried item would need new tests.
2. **Smaller PNG files with identical pixels** for the painting, the frame and the panels. The saving is unknown until tried. Risk:
   the files are pinned by hash and approved byte for byte, so it needs the owner's consent and new pins.

## 4. Discrepancies looked for

The guide's control descriptions were compared with the code and none disagrees. A printout can also be skipped with Enter or
Escape; the guide names only click and Space, which is correct but not complete.

## 5. Failures

- **A check broken by Batch 4, now corrected.** `validate_main_menu.js` was 20 of 21: "settings.js loads before the printer and the
  menu". It passed on Batch 3A. The loading order was and is right; a comment written in Batch 4 named `js/main-menu.js` earlier in
  the page, and the check looks for the first mention. The comment was reworded and the check left as it is. Batch 4 did not run
  this script, so its report missed this. The full gate would have failed on it.
- **A wrong label in docs/130.** Section 11 gives "Menu usable, 15.3 s" at a simulated 10 Mbit/s. That was the moment the menu was
  *ready*, with normal motion; the plates could be pressed about 3.4 s later, before and after Batch 4 alike. The PMO's
  instructions describe the figure as the reduced-motion menu, which it was not. docs/130 was left as delivered.
- **The fast-start check of Batch 4 depends on the computer.** It failed in three of four Chromium runs here, with a system load
  above 145 from other programs. The start took 1.2 and 1.5 s in the two runs whose time was kept, so the message was right to appear. It passed once the start was
  quicker, here and on the Batch 4 code. The check should allow the message when the start is slower than 700 ms. Not changed here.

## 6. Limits

- No screen reader was run; the page's text and structure were checked.
- The full main menu suite was not run, only its Credits part. Its other parts are unchanged.
- Whether GitHub Pages really compresses the files as estimated was not checked.

## 7. For consolidation

- Run the full main menu, loading, recovery, accessibility and layout-lab suites and the full gate.
- Make the fast-start check independent of the computer's speed.
- Recheck Endings C and D; nothing here touches them.
- The repository description, share artwork and release number remain held.

## 8. Time

| Work | Time |
|---|---|
| Reading the instructions, base checks and edits | about 1 min 30 s |
| Checks, startup trace and finding the failures | about 4 min 30 s |
| Report and commits | about 1 min |

The time of the verified push is in the hand-over message.

## 9. Rollback

Leave this branch out of the integration, or revert its commits. Nothing else depends on them. If it is left out, the comment in
`game/index.html` (section 5) still needs its correction.

## 10. Unchanged

Story content `bda2d36be529`, storyboard pin `db9718d3`, all artwork, gameplay, save format, workflows, and the DRAFT PLAYABLE PREVIEW
banner. No sound was added. No pull request, merge, deployment, tag or workflow run.
