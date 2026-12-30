# Out of Order — Claude Code artwork integration

Take over the approved artwork integration for Nate’s Final Release PMO. This is review-branch work only. Use the complete package in docs/artwork-polish on InterstellarHarvest/out-of-order branch art/final-release-polish-20261230, or the extracted companion ZIP. The approved artwork snapshot is 62b68ae64f172580635c4e8f622e00b40e95f290. Use the handoff files at the packaging commit on that branch. Do not merge the artwork branch into the game.

## Baselines

- Game InterstellarHarvest/out-of-order main 7996ae8d6c1ae221e2bd0a665ea8b28594e55e0e
- Storyboard InterstellarHarvest/CYOA-storyboard main cdc281f6ec6e58d0927509841bb89bc8958af78a
- Game storyboard pin fa13b6e2a8a315a0915fd75d422d6d09ba74f7e9
- Preview content 32f44aeb1bb0b85201f095d75de64947128b34a9fc093ff16d583e39966c6180
- Final Release PMO review/final-release-pmo-20261230, register checked at 7be981706abc30ad0f712e006eb947235d2b1c40

Nate approved every A–E visual decision. Integrate FR41–48, FR50–54, FR59–60 and FR62–65 only. Read REGISTER.md, BINDINGS.md, manifest.json, QA.md and the latest PMO register. Review Phase 4 captures for FR48, FR63 and FR65 and the package comparisons. The PMO logged Claude’s summary pending independent evidence review. Report missing or conflicting evidence to the PMO. Keep unrelated technical and narrative work separate.

## Work sequence

1. Inspect both remotes, local instructions, worktrees, open integration work and canonical artwork records. Keep existing QA and narrative branches intact. Use fresh review branches in separate worktrees. If a tip advanced, compare the affected files, IDs and pins against the baseline. Preserve newer work. Escalate genuine conflicting changes with a precise diff and continue independent checks.
2. From the package directory run python3 verify.py and python3 verify.py --baseline /absolute/path/to/clean/game. Use manifest.json as the exact PNG allowlist. It contains 14 existing-path replacements and eight new sibling files. FR41 reuses an existing overlay. Never install proofs or copy whole folders. Match by path and hash. Do not redraw, recompress, resize or substitute any approved image.
3. Follow the repositories’ canonical artwork registration, export, pin and reconciliation workflow. Preserve original versions and approval history. Stage each file at its manifest target in the game review worktree. Update the corresponding storyboard artwork records, conditional bindings, hashes and death illustration reference using the established schema and tooling. Check the actual production source for each record. Keep generated outputs reproducible. Never hand-edit story.generated.js or fake a production sync. If a new path collides, resolve the mapping with the PMO before overwriting.
4. Apply BINDINGS.md exactly. FR41 tests registration after plant consumption. FR48 adds a printer-only pose. FR59 adds the active empty shelf without changing standby. FR62 uses independent regions, including both hat checks. FR63 uses two conditional focus replacements. FR64 is limited to the band route at ch8_lighting_passed. Preserve all original fallbacks. Do not change engine behavior, text, choices, flags, odds, inventory, Chapter 9, endings or the DRAFT PLAYABLE PREVIEW banner. FR49 and FR55 are checks only. FR56–58 are deferred. FR61 is narrative only.
5. Once the storyboard review source is ready, use the established review pin and game import process. Record exact commits and resulting content hash. Run python3 verify.py --staged /absolute/path/to/staged/game from the package. Run the repository validation and sync checks. From the game root run node tools/ci/run-local-qa.js full with Playwright available. Follow QA.md for the conditional, save, fatality, inventory and transition evidence. Use isolated browser profiles and disposable save copies. No destructive testing on player data.
6. Commit at coherent milestones. Return both review branch names and SHAs, exact file and binding changes, old and new pins and hashes, QA logs, comparison captures, any failures and required reconciliation steps. Identify unverified checks. Provide rollback instructions tied to commits. Leave both mains, public storyboard and game unchanged. No merge, public deployment, release tag or release certification. Return to the Final Release PMO for independent acceptance.
