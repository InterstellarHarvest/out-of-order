# Chapter 5 — Final title synchronization review (2026-12-05)

**Owner-approved final chapter name:** **For Your Protection**.

This replaces the provisional `Park Security` chapter title; `A Little Privacy` is retained only as an historical working title. The narrative's original `FOR YOUR PROTECTION.` sign is unchanged. This is metadata/title work, not a story rewrite.

## Paired canonical source

- Storyboard draft PR **#89**, `review/ch05-final-title-for-your-protection-20261205`, commit **`493a3f9f2953b0efa2cf92a1718d3b66dc6504ea`**.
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
node tools/story-sync/sync.js pull --rev 493a3f9f2953b0efa2cf92a1718d3b66dc6504ea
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
