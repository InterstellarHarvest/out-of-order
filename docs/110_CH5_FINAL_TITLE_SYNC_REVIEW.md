# Chapter 5 — Final title synchronization review (2026-12-05)

**Owner-approved final chapter name:** **For Your Protection**.

This replaces the provisional `Park Security` chapter title; `A Little Privacy` is retained only as an historical working title. The narrative's original `FOR YOUR PROTECTION.` sign is unchanged. This is metadata/title work, not a story rewrite.

## Paired canonical source

- Storyboard draft PR **#89**, `review/ch05-final-title-for-your-protection-20261205`, commit **`63f8a5a06cc7aaa41489f3f0145e7837bb40caeb`**.
- Exact storyboard changes: `story/storyboard-manifest.json` (dropdown title), `story/chapters/chapter-05.draft.json` (chapter title and approval metadata), and historical approval document.
- Base game `main`: `e6e33b5d4e9a69496cc6e0f9df1bc2a97d1ae500`; it pins storyboard `290721f4de57695a0f134e3aba63b3becfd98f8e`.
- No node, choice, item, condition, artwork, scene, fatality or gameplay mechanics should change.

## Game review branch status — generated projection still to be rebuilt

This branch intentionally stages title assertions before running source-first generation:

- `game/qa/validate_ch05.js`: final title instead of provisional.
- `game/qa/validate_story_import.js`: final title in manifest and generated build expectations.
- `game/qa/run_ch05_qa.js`: Form 27B-6 must show `05 FOR YOUR PROTECTION`, on the joined **second sheet**, with the measured **two-line** title layout; the established **9.68s** boundary timing remains unchanged.
- `game/js/chapter-transition.js`: documentation updated. **No logic or approved image changed**: `story-flow.js` supplies printer titles from canonical chapter metadata already.

**Required before review/merge:** Run the actual canonical projection and build scripts in a checked-out game worktree with both repositories accessible. The GitHub content-editing connection used to stage this review cannot run the game/Node tooling, so the game PR is intentionally incomplete until a coding agent performs these deterministic steps. Do **not** hand-edit generated files or skip regeneration.

From the game repository worktree:

```sh
node tools/story-sync/sync.js pull --rev 63f8a5a06cc7aaa41489f3f0145e7837bb40caeb
node tools/story-sync/sync.js verify
node tools/story-sync/sync.js verify --online
node tools/story-import/import.js
node tools/story-import/import.js --check
node tools/review/build-review-starts.js
node tools/ci/run-local-qa.js full
```

Check each command's documented syntax before running; do not bypass any import guard. The title change will legitimately change the source hashes, content hash and story revision; regenerate and test the review-start fixtures and save migration. A title-only change must preserve route, dice, inventory, flags, death popups, and all 83 Chapter 5 art records. Historical old-title references in approvals/provenance need not be rewritten.

## Required acceptance

1. Public storyboard chapter dropdown on **this draft branch**, not public Pages, reads `Chapter 5 — For Your Protection`.
2. Game build chapter display title is `For Your Protection`; draft chapter metadata uses `Chapter 5 — For Your Protection`.
3. Printer's sixth encountered row reads `05 FOR YOUR PROTECTION` across its measured two-line layout on the second sheet.
4. All three Chapter 4 → 5 bridges display the correct new chapter title, with **one** printer transition; skip, reload and reduced motion still work.
5. No narrative body changes or art hash changes; a valid earlier save still migrates/resumes without losing game state.
6. Entire CI-equivalent local QA passes in Chromium and Firefox apart from the pre-existing documented M2 Firefox baseline if still reproducible.
7. No accidental game or Pages deployment; no automatic merge.

## Merge sequence (after owner approval)

1. Normal merge storyboard PR #89, after review/QA.
2. Re-pin the game to the resulting storyboard `main` SHA; rerun `sync.js verify --online`, import check, generated-review-start checks, and the content/browser suite.
3. Normal merge the paired game PR with the exact tested tree.
4. Confirm public storyboard Pages title and live public viewer after the storyboard merge. The public game remains undeployed.

Do not merge before the game branch's generated artifacts have actually been rebuilt and all checks have been reported.

## Completed integration (2026-12-05, Claude Code)

Game branch `review/ch05-final-title-sync-20261205`, pinned to storyboard PR #89 head **`e9a1468ddaa6e28ac01c95c905ad7b669f06cc47`**.

**Storyboard PR #89.** Two test-only commits on top of `63f8a5a`; no canon, narrative or art changed.

- `a5919fb`: `qa-ch5-unreachable-removal.mjs` rebuilds earlier versions of `chapter-05.draft.json` byte for byte. The two title fields broke both pinned SHA-256 reconstructions (CI run 47581833289). The removal manifest now records the fields' exact before and after values (`chapterCorrections`). The suite checks the after values, restores the before values in place, and both original hashes hold. Checks went from 37 to 39, with no assertion removed; negative controls fail as expected.
- `e9a1468`: `qa-browser.js` pinned the header dropdown's old Chapter 5 label (CI run 47589811711, 24/26). It now expects the manifest's `Chapter 5 — For Your Protection`; 26/26.

**Game projection.**

- `sync.js pull --rev` changes only `chapter-05.draft.json`'s `title` and the manifest's Chapter 5 label in `story/`. The storyboard-only `titleStatus` is stripped as before.
- `import.js` gives content **`a1b6b0d1e3cf` → `d29c2668e460`**, version `169569038 → 220840551`.
- The `story` object differs from main only in the two titles and the version: 181 Chapter 5 nodes, items, checks, endings and art are unchanged, and no PNG changed.
- `build-review-starts.js`: all 81 real-playthrough saves are identical apart from the version stamp.
- QA pins that moved: `validate_ch04_redesign` `CH5_STORYBOARD` (the pin) and `validate_death_controls`' content pin, both by intentional canon pull.

**Save migration.** All 81 saves made under the old version (169569038) migrate into this build through `Rules.migrate`, with identical state and no migration notes.

**Synchronization.**

- `sync.js verify` and `verify --online` pass at `e9a1468`.
- `status` reports byte-identical.
- All 11 lockfile entries match the local files and the storyboard sources at the pin.

**Form 27B-6.** In both browsers, the Chapter 4 → 5 printer types `05 FOR YOUR PROTECTION` on the joined second sheet, in the 9.68 s plan; one printer, one step. It is the sixth encountered row and uses the *long* row layout: the wider title canvas that can hold two lines. `FOR YOUR PROTECTION` fits on that canvas's first line, so it prints as one line, while `04 SOMETHING OLD SOMETHING SOLD` wraps onto two. No printer code or art changed. The draft stamp reads `CHAPTER 5 - FOR YOUR PROTECTION [DRAFT] - BUILD D29C2668`.

**QA.**

- **Storyboard at PR #89's head:** all 11 content steps pass. Browser suites: dropdown 26/26, timeline 136/136, Chapter 5 28/28, artwork preview 64/64, Pages site 70/70, art lab 106/106. PR CI is green at `e9a1468` after a rerun of the known `qa-ch5-browser` 60 s ready-wait timeout on CI; it passes locally.
- **Game:** full local CI-equivalent QA, 35/35 steps, in Chromium and Firefox at `a0a2c05`, pin `a5919fb`, same projection:
  - story import 107/107;
  - Chapter 5 content 270/270 and browser 130/130 (all three bridges);
  - Chapter 4 224/224, death controls 45/45 content, story browser 136/136;
  - M2 reception 528/528: Firefox 242/242, so the documented 235/242 baseline did not reproduce in this run;
  - layout lab: only the 8 known failures.
- **Content QA after the re-pin to `e9a1468`:** 20/20 steps (story import, Chapter 5 270/270, sync verify and online re-projection at `e9a1468`). The browser suites are unaffected: the story file and review starts are byte-identical.

## Merge (Nate's Gameplay PMO approval, 2026-12-05)

- **Storyboard PR #89** was normal-merged as **`6ed9d516d0c4491c4ea2f4ce85df42ba62a8d564`**. Its parents are main `290721f` and the approved head `e9a1468`; its tree is identical to that head; the branch is kept.
- **This branch is re-pinned** to `6ed9d516d0c4491c4ea2f4ce85df42ba62a8d564` with `sync.js pull --rev`:
  - only the lock revision and the death export's revision stamp change, plus the `validate_ch04_redesign` pin;
  - the content stays **`d29c2668e460`**, and the story file and review starts are unchanged;
  - `status` reports in sync and byte-identical, and `verify --online` passes;
  - all 81 saves made under the old version still migrate unchanged.
- The UI polish workstreams (#29, #31, #37) are not part of this merge.
