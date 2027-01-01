# Hosted memory correction (Batch 6F.2)

Final release QA, 1 January 2027. The second complete hosted run, of candidate `3ccd81e0`, failed in two of its 15 jobs: [run 53095137320](https://github.com/InterstellarHarvest/out-of-order/actions/runs/53095137320) on pull request 62. Both ran out of JavaScript memory while checking the story (FR92). No game defect was found. This batch changes the workflow file and adds this record, nothing else, so the content hash, save version and approved channel stay as they were.

The corrected candidate has not been certified by this document. That needs a complete hosted run of its own.

## 1. What failed

| Job | Process | Measured |
|---|---|---|
| [content](https://github.com/InterstellarHarvest/out-of-order/actions/runs/53095137320/job/164415409228) | `tools/story-import/import.js --verify`, the first check | stopped after 123 s at a heap ceiling of 2,080 MiB, exit 134; the later checks did not run |
| [browsers ch00-ch03 chromium](https://github.com/InterstellarHarvest/out-of-order/actions/runs/53095137320/job/164415409459) | `game/qa/run_story_qa.js`, before it opens a browser | stopped after 126 s at the same ceiling; the other nine suites of the job passed |

Both processes play every reachable combination of choices, items and dice results, which needs more than 2,080 MiB on the approved story.

Node 20 chooses its own ceiling from the memory the machine reports: 4,144 MiB from 15.5 GiB upwards, 2,080 MiB below (V8 source, `MaxOldGenerationSize`). The same first check passed hosted in the run before this one. So the failing machines gave Node the lower ceiling, which is measured. That they report slightly less than 15.5 GiB is inferred. Both failures were on machines in Amazon regions, but that is an observation, not the established cause; other jobs passed on such machines.

**Players are not affected.** The walk is a function in `game/js/rules.js`, a file the browser loads, but no page or game script calls it. Only the import tool and the tests do.

## 2. Why the story needs more memory now

Reachable states went from 179,540 in the public game to 357,945 (recorded in each committed build). Chapter 4 accounts for 98% of the increase: 57,340 to 231,713.

Two approved edits cause it. On a second visit the Lot 58 assistant says something else (ED041), and the boiler room is described differently on a return (ED040). The game now remembers facts that nothing read before, so the connected hotel rooms exist in up to 12 versions. Measured on Chapter 4 from one arrival: 12,116 states in the public game, 49,946 in the candidate, 12,083 in the candidate without these two edits. The growth is correct, the edits are protected, and every one of these states should be checked.

## 3. Correction

All in `.github/workflows/qa.yml`.

- **Heap ceiling.** `NODE_OPTIONS: --max-old-space-size=6144`, once for the whole workflow. It reaches every job, every Node process a check starts, and the run on main that a deploy waits for. There was no other heap setting to conflict with it. It is a ceiling for each process, not a reservation and not a limit on total memory.
- **Why not 4,096.** That is about what Node already gives itself on a larger machine, and it is enough for one walk. The story import check does 18 walks in one process and keeps earlier builds meanwhile. It has not yet finished hosted on the approved story. Its peak is estimated, not measured, at 3.3 to 3.6 GB.
- **Processes at the same time.** The checks run one after another. Only the story import check has two large processes at once, for a few minutes, when it starts one more import. The second process reached about 3 GB locally, so the two are estimated at under 7 GB together. Two full 6 GB heaps would not be certain to fit every runner.
- **Diagnostic step.** In the content job and every browser job, straight after Node is installed: Node and V8 version, system, processors, machine memory, container limit, requested and effective heap ceiling, here and in a child process. Each line says whether it was measured, inferred or unavailable. It fails only if the effective ceiling is under 6,144 MiB; a missing reading never fails it. Outside GitHub it only reports.
- **Content job limit.** 150 to 180 minutes. The job is estimated at 105 to 130 minutes, and the same walk has varied by about a quarter between runs.

The order of the checks from docs/138 is unchanged, and no check, condition, trigger or other limit is changed.

## 4. Local checks

| Check | Result |
|---|---|
| The workflow parses, and without the setting, the diagnostic and the new limit it equals the previous one exactly | passed |
| CI artifact policy | 313/313, as before |
| Planned jobs for this pull request | story import selected, all 15 jobs |
| Diagnostic with the setting | passed: 6,192 MiB here and in a child process |
| Diagnostic without the setting, and with 2,048 | failed, as it must: 4,144 and 2,096 MiB |
| Diagnostic with stand-in Linux files, with and without a container limit | read correctly |

No story walk was run for this batch.

## 5. Left for the hosted run

- Both checks that ran out of memory.
- The story import check, complete, which also confirms FR90 and FR91.
- All other content checks, and every browser suite again.
- The actual memory of the runners, from the diagnostic.

## 6. After the release

The ceiling is enough for a story that no longer changes. The check itself is worth improving later; its code is in a production file, so nothing was changed now. To investigate:

- Sampled positions kept until the walk ends: an estimated 44,000 complete copies and 2.4 GB, of which at most 12,372 are used.
- Repeated story facts: a position that sets a fact holds its own table of all 688. Such a table takes 49.2 KB, and took 24.7 KB at the public game's 677 facts (measured); JavaScript doubles it above 683 entries.
- The peak memory of the complete story import check, which has not been measured.
- Fewer repeated walks in that check, where the same coverage can be shown.
- A recorded time and memory benchmark, so that the next growth is seen early.

Any such change must produce byte-identical builds and refuse everything refused today. There is no sign of a memory leak: after 250,645 states 76 MB was still held.

Issue #42 stays open.
