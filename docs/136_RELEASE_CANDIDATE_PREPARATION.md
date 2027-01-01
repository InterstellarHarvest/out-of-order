# 136. Release candidate preparation (Batches 6C.5B, 6C.5C and 6C.6)

31 December 2026. Local only. Nothing was pushed, published, deployed or tagged.

## 1. Verdict

**READY WITH DOCUMENTED LIMITATIONS.**

The ten chapters are approved on a local storyboard branch, and the game was promoted from it with its own importer. The approved game has the same content hash and version as the accepted preview. The draft banner is gone because the build is approved; its code is unchanged.

This is a provisional freeze for review, not certification. Nate settled the three open points of the first delivery the same evening, and they are done:

1. **FR87, storyboard tests.** They now expect the ten approved chapters, so they no longer stop publication (section 6).
2. **Screenshots.** The gallery keeps three pictures (section 11).
3. **GitHub social preview.** A JPEG under the size limit exists beside the unchanged original (section 10).

Nothing known blocks the next step. Release still needs the published storyboard commit, the full hosted gate and the manual checks (section 16).

How each result was obtained is marked: **measured** (the real files or game were run), **simulated** (a copy or a stand-in), **read** (source inspection) or **assumed**.

## 2. Branches and commits

| Repository | Local branch | Base |
|---|---|---|
| Storyboard | `release/1.0.0-storyboard-rehearsal-20261231` | `db9718d305899e8b4908aa4f07fbee4789611ef3` |
| Game | `release/1.0.0-candidate-preparation-20261231` | `bf3a4888d73a22daa168cff614185ce7eb03ea40` (6C.5A) |

| Step | Commit |
|---|---|
| 1. Storyboard approval | `565fcb7054552d110f9fc0328f3bf51099c4b136` |
| 2. Game sync, provenance and four QA pins | `e829424b4a5c05257fc1b8d36b93610208c8e3b4` |
| 3. Approved build | `51c2fb9fa86985ef804c8437e276f9c59b06aa21` |
| 4. QA expects the approved channel | `0a1f0c43dc7849eff2ca88c9a299f800ad06d12b` |
| 5. Browser icon and sharing card | `cbd2ef60a3918d3cf47502a7f2af4851c465a7d1` |
| 6. README, release images and screenshots | `5237ce79a96961e9d34296619800cbd44a5bfd6a` |
| 7. This report, first delivery | `bf38c71c86df9b35b6523a0ad30fffa806390fa1` |
| 8. Storyboard QA correction, FR87 | `04de6a223a73a915c9722f42e3492cae26a8fb42` (storyboard) |
| 9. Social preview JPEG, three screenshots, this update | the newest commit of the game branch |

Public `main` was read, not changed: game `7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e`, storyboard `cdc281f6ec6e58d0927509841bb89bc8958af78a`.

## 3. Promotion: before and after

Measured, by loading both builds and recomputing their hashes.

| | 6C.5A preview | Approved candidate |
|---|---|---|
| Channel | `preview` | `approved` |
| Approved chapters | 0 of 10 | 10 of 10 |
| Content hash | `bda2d36be529b3ca3419ee620abb1e00cffbaec694c7f59e98514beaf5de35b2` | identical |
| Internal version | 198847799 | identical |
| Nodes, choices | 954, 2,221 | identical |
| Items, checks, conditions, assets | 52 items | identical |
| Fatal ends | 42 | identical |
| Surviving endings | C and D, BEGIN AGAIN only | identical |
| Art records | 686 | identical |
| Pending artwork, draft stops | 0, 0 | 0, 0 |

`import.js --promote` walked 357,945 reachable states and exited 0 in 6 min 53 s. Thirteen lines of `story.generated.js` changed: the channel, the chapter statuses and the manifest's fingerprint. `import.js --verify` afterwards: exit 0, "up to date (approved, content bda2d36be529)".

`--promote --check` was not run separately. It is the same walk, and `--promote` writes nothing if the story is invalid. Nobody typed the hash or the version.

## 4. Canonical sync

- **Storyboard commit.** One file changed: ten `draft` values became `approved`. The two manifests are otherwise equal (measured).
- **Sync.** Done with `sync.js pull --from-git`. `sync.js verify` passes, also against the local storyboard commit. All 42 death entries are identical; only the revision differs.
- **Pins.** Four validators name the storyboard commit: `validate_ch04_redesign.js:60`, `validate_ch07.js:62`, `validate_ch08.js:57`, `validate_ch09.js:58`. They now name the rehearsal commit, with a comment saying it is local.

**The pin stays at `565fcb70`.** The storyboard branch has since moved to `04de6a22`, which changes four test files and nothing in `story/`, `assets/` or `tools/sync/` (measured). The game therefore already holds exactly the story of the newer commit, and no sync, import or promotion was repeated.

The rehearsal commit is not on GitHub. On GitHub, `sync.js verify --online` must therefore fail until the game is pinned to the published commit. That is intended.

## 5. Gameplay and saves

**Endings** (measured, Chromium and Firefox, 15 of 15 each):

- C is offered only when the arrival was disputed. It holds for more than six seconds (7.3 s including the text). Its last line is "Nobody applauds.", which was nowhere on the page before the hold ended.
- D is offered in both cases, ends in the flooded bathroom, and its last line is "You no longer have a place of employment."
- Both survive, show no death popup and offer only BEGIN AGAIN.

**Saves** (measured, disposable browser profiles):

| Save | Result |
|---|---|
| Published game, Chapter 1, played with the published code | opens, both browsers |
| Published game, Chapter 9, at the last clock (two saves) | opens, both browsers |
| Published game, finished records of C and D | open at their endings, both browsers |
| Earlier public game (`7961a19`), Chapter 8 | opens, both browsers |
| Combined editorial and artwork build, Chapters 4 and 9 | open, both browsers |
| All 648 review starts of the published game | accepted, none refused (Node) |
| All 654 current review starts | usable, none refused (Node) |

Position, inventory, story marks and available cards were compared. The 648 published starts keep every old value. Eleven marks that the published game did not have are added at their starting values, exactly as the 6C.5A preview does.

Not possible: the published game cannot open a save made by this candidate (FR79, section 16).

## 6. Storyboard checks that expected drafts (FR87)

Batch 6C.5A reported two such checks. That was incomplete: my search missed the smoke test, which runs in the publishing workflow, and the browser check, which runs in the review workflow. Corrected in `04de6a22`, tests only:

| Check | Correction | Result |
|---|---|---|
| `qa-smoke.mjs` (publishing and review) | the ten approved statuses; exact headings for all ten chapters | passes |
| `qa-browser.js` (review) | exact approved headings | 34 of 34, Chromium and Firefox |
| `qa-ch3-reboot-candidate.mjs` (no workflow) | Chapter 3 is approved | passes |
| `qa-ch3-artwork-briefs.mjs` (no workflow) | Chapter 3 is approved; two older faults, below | passes |

**Drafts are still tested.** Both the smoke and the browser check open a copy of the manifest with Chapter 4 set back to draft, held in memory. Only that heading may say "draft". In the smoke test a chapter without a status must say "unlisted". The real manifest is not written.

**The artwork check had failed since before approval.** It did not know two changes Nate had approved: the FR48 portrait at the record printer, and the Temporary Staff Pass, which left the retired records. It now names all eight portraits and that one item exactly. The retired count is 63, which is 65 less the two staff pass images.

**Negative controls**, in a throwaway copy:

| Change | Result |
|---|---|
| None | passes |
| The viewer always prints "approved" | smoke test fails, at the fixture |
| Chapter 3 set back to draft | smoke and both Chapter 3 checks fail |

The ten statuses, all chapter names, art records, story text and archives are unchanged. All 23 static checks of the two storyboard workflows pass on `04de6a22`. Two more of its browser checks pass in Chromium and Firefox: artwork previews 64 of 64, timeline 136 of 136. Four others were not run here and wait for the review workflow: the Chapter 5 and Chapter 6 artwork pages and the two artwork lab checks. A search found nothing in them that reads a chapter's status.

## 7. QA channel

`game/qa/expected-channel.json` now says `approved`, in its own commit.

| Check | Result |
|---|---|
| `validate_release_channel.js --require approved` | passes |
| The same with `--require preview` | fails, as it must |
| `validate_final_release.js` | 145 of 145 |
| `run_story_qa.js --channel` | 22 of 22 in Chromium, 22 of 22 in Firefox |

## 8. Draft wording

Measured on the staged game in both browsers: kiosk, new Prologue, Chapters 1, 4, 8 and 9, a death popup, both endings and resumed saves. Each time the channel was approved, the title was "Out of Order", no stamp existed, and neither the page nor its accessible labels contained draft or preview wording.

The `draftStamp` code is unchanged. A preview build still shows it.

## 9. Browser icon

The five approved files are in `game/site/`, byte for byte. Both the root page and the game page link them. All five load and decode in both browsers, with transparent corners. Firefox asked for the SVG version by itself. Headless Chromium asks for no tab icon, so the tab itself was not seen there.

## 10. Sharing

- **Game address:** title, description, address, `B-Notice.png` and its alternative text, for Open Graph and Twitter cards, on both pages. The image is staged at the address given, 1200×630. The game never loads it while playing.
- The root page already had a canonical link to the game page. It was kept. The game page has none, and none was added.
- **Not verified:** how any service shows the card. That needs the public address.
- **GitHub social preview:** `C-Adventure.png` is 1,512,790 bytes, over GitHub's stated 1 MB limit. `C-Adventure-GitHub.jpg` was made from it: 1200×630, 916,201 bytes, no crop, full colour resolution. Measured against the original, no colour value differs by more than 10 of 255, and the average difference is 1.3. Compared by eye at 2×, lettering and detail look the same. The original is unchanged, and the sharing card still uses `B-Notice.png`. The upload itself was not tried.

`docs/release/ASSETS.md` holds all checksums, the upload steps, and the About text, website and topics. They are prepared and not applied.

## 11. README and screenshots

The README follows the approved presentation: linked plaza image under the Play link, visitor guide, gallery, acknowledgments, "Version 1.0.0", and the development history inside a spoiler disclosure. All 42 local links resolve and the three disclosures are balanced. It has not been seen on GitHub.

Screenshots are 1920×1080 PNGs from the staged approved game: content `bda2d36be529`, commit `cbd2ef6`. A fresh staging of the later README commit is byte-identical to the copy they came from.

| | Result | SHA-256 |
|---|---|---|
| 01 Entrance Plaza | as approved | `cf195b0b382e7e653982628ada8c29015a05c1032c8e7e373402f40102230cb8` |
| 02 House of Tomorrow | as approved | `fce4846a78ee9590659e19392cf4ce085bed052645ea219c59e656825fe8d37c` |
| 03 Automatic Grocer | as approved | `774adf825a98bda30a59e3b1616a80dd5a9d9aa80ce6e1f4029de99e30d42f4f` |

Nate approved these three as the whole gallery. Two further captures stay in the review package and are not used: the moisture detector (`da667f29…9636fc`), because the game always shows the solution card there, greyed out without the cloth, and the wide garden (`e8f68f97…3908a9`), which has a greyed card of its own.

## 12. Checks run

One browser at a time, one worker.

| Check | Result |
|---|---|
| `site.js check` on the staged copy | passes: 694 images, no failed request |
| Presentation, Chromium | 41 of 41 |
| Presentation, Firefox | 40 of 41, explained in section 13 |
| Published finished and late records | 4 of 4 in each browser |
| `run_story_qa.js --channel` | 22 of 22 in each browser |
| `validate_final_release.js` | 145 of 145 |
| `validate_ch04_redesign.js`, `validate_ch07.js`, `validate_ch09.js` | 533, 768 and 220, all passed |
| `validate_ch08.js` | 291 of 291 |
| `check-qa-artifacts.js` | 313 of 313 |
| `sync.js verify`, `git diff --check` | clean |

Cards were chosen through the game's own choice function, and typing was skipped. This did not test mouse clicks. Earlier suites do that.

## 13. Failures on the way

| What failed | Cause | Outcome |
|---|---|---|
| Storyboard `qa-smoke` | expected drafts | real; corrected, section 6 |
| Storyboard `qa-ch3-artwork-briefs` | two approved changes it did not know | corrected, section 6 |
| Icon corners not transparent (Chromium) | my check shrank the icon first | check corrected, passes |
| Firefox asked for a missing `/favicon.ico` | my blank helper page has no icon link | a separate visit to the real pages shows only the game's icon |
| Published saves "differ" | my comparison did not allow for newly added marks | compared all 648; check corrected, passes |
| `validate_ch08.js` stopped | my 110-second limit, on a busy Mac | run again without a limit |
| First search for screenshot routes too slow | my method | replaced |

No check found a fault in the game. Another session on this Mac was running eight browsers throughout, so times here are longer than normal. None of the results depends on speed.

## 14. Scope audit against `bf3a4888`

| Paths | Category |
|---|---|
| `story/storyboard-manifest.json` | Canonical approval metadata |
| `story/canon.lock.json`, `game/content/death-presentations.generated.js` | Synchronization provenance |
| `game/qa/validate_ch04_redesign.js`, `validate_ch07.js`, `validate_ch08.js`, `validate_ch09.js` (pin line only) | Synchronization provenance |
| `game/content/story.generated.js` | Generated approved build |
| `game/qa/expected-channel.json` | Release QA expectation |
| `game/site/favicon-16.png`, `-32.png`, `-48.png`, `favicon.ico`, `favicon.svg` | Favicon and publication assets |
| `game/site/B-Notice.png` | Social sharing |
| `game/index.html` (page head only), `tools/pages/site.js` (root page head, two staging checks, two file types) | Favicon, social sharing |
| `README.md`, `docs/release/A-Plaza.png`, three files in `docs/release/screenshots/` | README and screenshots |
| `docs/release/C-Adventure.png`, `docs/release/C-Adventure-GitHub.jpg`, `docs/release/ASSETS.md`, this report | Documentation |

Nothing falls outside these categories. No game script, style, artwork, story text, item, choice, die, ending or save code changed. No workflow changed.

## 15. Candidate manifest

| | |
|---|---|
| Game branch | `release/1.0.0-candidate-preparation-20261231` |
| Start | `bf3a4888d73a22daa168cff614185ce7eb03ea40` |
| Last commit that affects the game or site | `cbd2ef60a3918d3cf47502a7f2af4851c465a7d1` |
| Final game commit | the newest commit of the branch; its number is in the review package |
| Storyboard branch | `release/1.0.0-storyboard-rehearsal-20261231` |
| Storyboard pin | `565fcb7054552d110f9fc0328f3bf51099c4b136` (local, provisional) |
| Storyboard branch head | `04de6a223a73a915c9722f42e3492cae26a8fb42` (same story, corrected tests) |
| Content hash | `bda2d36be529b3ca3419ee620abb1e00cffbaec694c7f59e98514beaf5de35b2` |
| Internal version | 198847799 |
| Channel | `approved` |
| Approved chapters | 10 of 10 |
| Nodes, choices | 954, 2,221 |
| Fatal ends, surviving endings | 42, 2 |
| Runtime art records | 686: 102 approved, 557 integrated, 27 reused, 0 pending |
| Review starts | 654 |
| Staged site | 879 files, 64.1 MiB |
| Artwork and screenshot checksums | `docs/release/ASSETS.md` |
| Working trees | both clean |

"1.0.0" is only the version line in the README. No tag exists.

## 16. Release requirements

**Completed.** All corrective batches up to 6C.5A, and FR85 and FR86 in practice. Icon, sharing card, README.

**Verified in this rehearsal.** Promotion, hash identity, sync, approved channel, no draft wording, both endings, representative saves, staging, and the storyboard checks with approved chapters (FR87).

**Remaining automated certification.** The full hosted gate has not run on this candidate. It includes whole runs of suites that have never run on GitHub: accessibility, loading and layout, asset recovery, the final editorial suite with all 42 popups, and the complete story import validator.

**Remaining manual checks**

- One continuous playthrough from the Prologue to an ending.
- An older save of Nate's own choosing, opened once by hand.
- The README, the tab icon and a shared link, once they are public.
- Watch Issue #42 in Firefox. It stays open.
- FR11 stays a comprehension review.

**Not certified.** Safari, mobile, touch and Windows were not tested. No real screen reader (VoiceOver, NVDA, JAWS) has been used. Only the accessible text has been checked.

**Deferred and optional.** Startup download size, audio, and the reuse notes FR55 to FR58.

**Before publication**

- The pin must name published storyboard `main`.
- FR79: the fix-forward rehearsal the register asks for.

## 17. Publication sequence (not executed)

| Step | What runs by itself |
|---|---|
| 1. Review this candidate | nothing |
| 2. Approve pushing the review branches | nothing; but the branches become publicly readable |
| 3. Approve storyboard publication, from `04de6a22`. PR, then merge | the PR runs the review workflow; the merge runs publishing |
| 4. Read the resulting storyboard `main` commit | nothing |
| 5. Pin the game to that commit: sync, four validator pins | nothing |
| 6. Repeat the checks below | nothing |
| 7. Confirm hash, version and a clean tree | nothing |
| 8. Approve a **draft** game PR | nothing |
| 9. Mark it ready **once**. No labels or pushes afterwards | each of those starts the whole gate again |
| 10. The single hosted gate | about 62 to 70 minutes, 425 to 480 runner minutes |
| 11. Review every failure and the evidence | nothing |
| 12. Finish the manual checks | nothing |
| 13. Approve merge and deployment | the content job (about an hour) runs again, **then the game deploys** |
| 14. Check the public game, and a save made before the release | nothing |
| 15. Apply About, topics and social preview. The storyboard's record of the published game changes from preview to approved | that storyboard change publishes it again |
| 16. Approve a tag separately | a `v*` tag runs the whole gate again |

**Least repetition at step 6**, once the published storyboard commit is known. Do not assume it equals the rehearsal commit.

1. Compare its `story/` folder with `565fcb70` (or `04de6a22`, which has the same). It should be identical. If not, stop.
2. `sync.js pull --rev <commit>`, then `sync.js verify --online`.
3. Confirm the 42 death entries differ only in the revision.
4. Update the four pins and run those validators.
5. `import.js --verify` (about 7 minutes). If the manifest is identical it passes, and no new promotion is needed. If it reports STALE, run `--promote` from a clean tree and compare the hash.
6. `validate_final_release.js`.

The screenshots remain valid if the hash, `game/` and `art/` are unchanged.

Never run a plain `import.js` after promotion. It would write a preview again.

## 18. Rollback and forward repair

- **Now:** nothing public depends on these branches. The accepted bases are `bf3a4888` (game) and `db9718d3` (storyboard). The storyboard test correction can be reverted alone.
- **After release:** repair forward. Fix on a branch from the released commit, run the gate and deploy. Do not go back to `7996ae8d`: it refuses saves made by this version, so players would lose their place.
- **A wrong approval:** correct it in the storyboard, sync and promote again. Do not edit the lock or the generated file.
- **Icon, sharing card or README:** each is its own commit and can be reverted alone.

## 19. Time

Started 19:17:49. Work and checks took about 34 minutes, inside the 75-minute limit. The three corrections afterwards took about 10 minutes, of 20 allowed.

Remaining, estimated: pin and repeated checks, 15 to 25 minutes; hosted gate, 62 to 70 minutes; then Nate's manual checks.
