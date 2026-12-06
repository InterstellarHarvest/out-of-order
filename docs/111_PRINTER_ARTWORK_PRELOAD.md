# Form 27B-6 artwork preloading (game issue #31)

Final UI polish, Workstream A (Nate's authorization, 2026-12-05). Branch `agent/printer-preload-31-20261205`, from main `e6e33b5`. Draft PR only: no merge, no deployment.

## What changed

The printer no longer starts over artwork that is still downloading. In `game/js/chapter-transition.js`, `play()` now:

1. **Verifies** each image by fetching it and counting its bytes: the approved paper, the printer slot, and (Menu → Prologue) the menu painting. A body cut short rejects. A known `Content-Length` must match, which is skipped for compressed responses. This is needed because Firefox fires `load` for a truncated PNG and draws the part that arrived.
2. **Decodes** them through the existing `G.decodeImages`: one request per URL, shared with any earlier decode, and served from the HTTP cache after step 1.
3. **Builds** the overlay detached and waits for its own `<img>` elements to decode. If the cache has dropped an image, it is fetched again and must arrive whole.
4. **Mounts** the overlay and starts the unchanged timeline.

Until step 4 the frozen stage stays as it is, in phase `transition`. The boundary step is already committed, exactly as before.

- **Retry:** a failed download is retried once, after 1 s.
- **Unavailable art:** if the art still cannot be used, the printer is not shown at all; a partial sheet never appears. The incoming chapter's frame is laid out and the boundary completes as a skip does (`body[data-printer=unavailable]`).
- **Skipping while loading:** Space, Enter, Escape or a press on the stage while the art loads counts as a skip, as it does once the printer shows.
- **No boot-time preload:** it would start the 2.5 MB paper on every page load, and Firefox logs a cut-off image as a console error whenever a page is left mid-download (the PR #30 race).

**Unchanged:** the approved images and their positions, the 9.68 s chapter plan and 7.13 s new-game plan, skip, reduced motion, "once per boundary", no printer after BEGIN AGAIN / RETRY / CHECKPOINT / reload, and the strict console checks of every existing suite.

## QA

`game/qa/run_printer_preload_qa.js` runs 30 checks per browser in Chromium and Firefox. Its own server can stream the paper slowly (a genuinely partial download), cut it off half way, hold it back, or serve it uncacheable. Each scenario runs in a new browser process, because Firefox keeps decoded images in a process-wide cache.

| Scenario | What it proves |
|---|---|
| slow | Nothing shows while the paper streams over 4 s. The overlay mounts only after the last byte was written, with every sheet complete at 1024×1536. Then 9.68 s, played in 9.6–11 s; one step. |
| nocache | Paper never cached: every needed download completes before mount. |
| interrupted | First download cut half way: one retry, then whole sheets. |
| unavailable | Every download cut: the printer is never shown. Chapter 4 opens and can be played; one step. |
| skip-loading / skip-shown | Escape while loading: never shown, skipped. A press once shown: completes at once. |
| reload | A reload while the paper is held lands in Chapter 4: no printer, no second step. |
| newgame | Waits for the held paper, then the Prologue row on the decoded menu painting (7.13 s plan). |
| repeated | One page, two real boundaries (Prologue → 1, 1 → 2) from the same real playthrough: paper and slot requested once, both printers whole. |
| reduced | Reduced motion still waits for the whole paper. |
| console | Clean, apart from the deliberately cut paper request in the interrupted and unavailable scenarios. |

The suite's test server sends `cache-control: max-age=600`, as GitHub Pages does. It serves its seed page itself, because Playwright turns the HTTP cache off while any `page.route` is set.
