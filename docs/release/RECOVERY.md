# Recovery runbook

For a fault found after Out of Order 1.0.0 is public. Rehearsed on 31 December 2026 ([docs/137](../137_FINAL_SYNC_AND_RECOVERY_BATCH_6E.md)).

## The rule

**Repair forward. Never go back to `7996ae8d`, the public preview before 1.0.0.** It refuses every save made by 1.0.0. CONTINUE is greyed out, and NEW GAME there moves the player's record into a backup the game has no button to restore. Returning to the repaired game later does not bring that progress back by itself.

Any other step that would make the game refuse released saves needs Nate's separate approval and its own recovery plan.

## Steps

1. **Confirm what is live.** Read `main` of this repository and the latest Pages run. Compare the `contentHash` at the top of the public `game/content/story.generated.js` with the release. Write down the symptom, browser and time, and reproduce it in a fresh browser profile.
2. **Protect saves and evidence.** Ask players not to press NEW GAME, not to clear site data, and to close other tabs of the game. Keep screenshots and console messages. Never experiment on a real player's profile.
3. **Find the kind of fault.**

   | Kind | Sign | Where the repair goes |
   |---|---|---|
   | Code | wrong behaviour; content hash as released | this repository, `game/` |
   | Content | wrong words, cards or conditions | the storyboard first, then sync and `import.js --promote` |
   | Artwork | wrong or missing picture | the storyboard record and `art/` |
   | Storage | messages about the visitor record | `save-store.js` and `story-flow.js`; take the most care here |
   | Hosting | files missing or old, other sites affected too | GitHub status; run the Pages workflow again |

4. **Branch from the released commit**, the one that is live. Not from the preview and not from an older branch.
5. **Keep the released content and the save protections.** For a code repair the content hash and save version must not change. Do not rename or remove a story mark, a chapter part, a choice or an item: saves refer to them.
6. **Make the smallest repair**, and add or extend a test that fails without it.
7. **Check saves.** At least: one from the old preview, one early, one in the middle, one late, one at a death (RETRY and CHECKPOINT), both endings, and both backups (`:replaced` and `:refused`). Compare place, items, marks, cards and restore points, then play one more step and check that it was saved.
8. **Run the normal review.** `import.js --verify`, `validate_final_release.js`, `validate_save_store.js`, then a pull request and the full hosted gate. Never a plain `import.js`: it writes a preview build.
9. **Get Nate's approval** to merge and deploy.
10. **Deploy the normal way.** Merging to `main` runs the content checks again, then publishes. With the gate, expect a little over two hours. Running the Pages workflow by hand on `main` publishes without waiting for those checks. That is a separate decision for Nate.
11. **Verify in public.** Check the hash, open a save made before the fault and one made during it, then play on and reload. Players may keep old files for up to ten minutes, and an open tab keeps the old code until it is reloaded.

## Who needs more than the repair

Anyone who pressed NEW GAME while their record was refused is playing a new visit. Their old record is whole, in the browser under `cyoa-save:the-acceptable-error:refused`, but only until another refused record replaces it: there is one such backup. It can be put back with the browser's own tools by copying it over `cyoa-save:the-acceptable-error`, then reloading. The game offers no button for this. Adding one would be a new feature and needs approval.

## When the repair must change the story

A changed sentence gives a new content hash and save version. That is safe if nothing a save refers to is removed: in the rehearsal all 654 review saves opened after one sentence changed. It still needs the storyboard, a promotion, the full gate and Nate's approval.
