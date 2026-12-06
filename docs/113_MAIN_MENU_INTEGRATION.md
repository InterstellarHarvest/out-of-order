# Main menu integration (game issue #37)

Final UI polish, Workstream B (Nate's authorization, 2026-12-05). Branch `agent/main-menu-37-20261205`, from main `e6e33b5`. Draft PR only.

## Approved assets, byte-exact

From `review/out-of-order-menu-intake`, which is **not** merged; only these paths were taken:

- the 19 v06 sprites;
- `art/ui/main_menu/manifest.json` and `README.md`;
- `design/main_menu_out_of_order.lock.json`.

The locked 1672×941 painting was already on main (blob `0030162b`, SHA-256 `22083a03…`).

All 20 files match the manifest's SHA-256, git blob, PNG size and colour type. `game/qa/validate_main_menu.js` checks this in the content job, along with the design lock and the code's use of the manifest's own geometry and timing.

## What is built

Owner follow-up on PR #41 (2026-12-06, "let's do it"): the Gameplay PMO's recommendations are implemented on this draft branch.

- **The kiosk:** `game/js/main-menu.js` draws the painting and sprites on one 1672×941 layer that covers the stage exactly as the printer's menu backdrop does (`center / cover`), so Menu → Prologue is seamless. The menu closes once the printer covers it, or at once when no printer runs.
- **The lamp** flickers on and settles lit, using `lampPulses` read as [ms, fluorescent-off opacity, fluorescent-on opacity]. The PMO accepted this provisionally; it needs Nate's visual review.
- **CONTINUE and NEW GAME** are separate plates whose lettering comes online in turn: CONTINUE at 1.05 s, NEW GAME at 2.12 s. Each steps through the `buttonCircuitOffsets` alternating lit / unlit and settles lit (also accepted provisionally). The plates become usable when the kiosk starts typing (3.35 s).
- **The kiosk screen** is the manifest's 428×506 readout canvas, drawn in the approved v06 screen letterforms (`sprites/bitmap-letterforms.png`: 44 characters, two alternate frames, three inks). It was previously drawn in the game's dialogue face, which left that approved sprite unused. The status is typed at 50 ms per character, in the upper part of the L-shaped glass. The four status texts are the owner's working approved wording. At the owner's request and the PMO's visual review (2026-12-06), the three status messages (on file, no record, could not be read) have one blank line after their opening statement; the NEW GAME replacement confirmation stays compact.
- **SETTINGS** comes on in the narrow lower display once a status is typed, flickering at `settingsFlickerAfterTyping` (read like the circuits: alternating lit / unlit from the first cue, settling lit). Pressing it shows two real switches on the kiosk screen (`game/js/settings.js`), saved at once in `localStorage` under `cyoa-settings`, apart from the saved game:
  - **Chapter printer: ON / OFF** (default on). Off is what the development switch `?noprinter` does: no Form 27B-6 at Menu → Prologue or at any boundary. `?noprinter` still works.
  - **Motion: FOLLOW SYSTEM / REDUCED** (default: follow the system). Reduced applies wherever the game already follows reduced motion: the menu (shown settled) and the chapter printer, which reads the setting afresh for each run.

  The focused switch is drawn in cream, the others in the screen's dim and green inks: no outline. SETTINGS again, or Escape, returns to the status.
- **CREDITS** (the red light, `creditsHitTarget`): one page per press, four pages, then back to the status; Escape leaves. They contain verified attribution only: the three SIL OFL 1.1 typefaces with each copyright line exactly as its committed licence file states (Jersey 15, The Soft Type Project Authors; Press Start 2P, The Press Start 2P Project Authors, reserved font name; Tiny5, The Tiny5 Project Authors). No author, studio or contributor is named that the repository does not record.
- **Death-popup EXIT** now returns to this menu, with the action `menu`. It is offered on an ending while the game is being saved, and it writes nothing: the autosave from the last committed step stays byte for byte. The menu's CONTINUE resumes that save exactly as a reload does: the same ending, its popup and RETRY / CHECKPOINT. With `?nosave`, EXIT stays unavailable and says the game is not being saved. RETRY and CHECKPOINT are unchanged.
- **Plate states:** hover, focus and press use the plates' own approved sprites, with no outline. CONTINUE without a loadable save uses the approved `disabled` sprite. `new-game-disabled` is the one approved sprite with no state behind it: NEW GAME is always available.
- **CONTINUE** resumes the save exactly, as a reload did before. It is enabled only for a save this content can load, according to a read-only probe.
- **NEW GAME** starts a genuine new game through the existing Menu → Prologue printer (unless the printer is switched off). Over a loadable save it asks first, on the kiosk screen: NEW GAME again confirms, while CONTINUE or Escape keeps the save. Even when confirmed, the old save is kept as `cyoa-save:<story>:replaced`. A save that can't be read is kept as `:refused`, as before.
- **Bypass:** `?nomenu`, `?new`, `?nosave` and `?seed=` go straight to the game as before. The QA suites and the review-start page use `?nomenu`. The menu has no effect on autosaves, RETRY, CHECKPOINT or chapter transitions.
- **Keyboard:** the arrows move through what can be used, in screen order: CONTINUE, NEW GAME, the two switches (while SETTINGS is open), SETTINGS, then the red light. Enter and Space press. Each control is a labelled button; the switches are `role="switch"` with `aria-checked`. No sound.

## Still open for Nate

1. **The owner merge gate.** The Gameplay PMO's visual review (2026-12-06, on PR #41) accepted the kiosk's alignment, the plate and lamp timing, the v06 letterforms, SETTINGS, CREDITS and death-popup EXIT. It asked for one copy-spacing change (done: the blank line in all three status messages), and it held that the fractional-pixel plate-edge differences do not call for regenerating the assets.
2. **No game credit.** Per that review, the credits name only the verified OFL typefaces; no creator credit is invented.

## QA

- **`validate_main_menu.js`:** 20 checks (content job).
  - The 20 files are byte-exact.
  - The design lock still says what was approved.
  - Every layout and timing value is the manifest's own, including SETTINGS, the red light and the 428×506 canvas.
  - The glyph table equals the letterform sprite's pixels.
  - Every string is printable in the letterforms (none dropped) and fits.
  - The credits match the OFL files.
  - `settings.js`: defaults, only the two settings, persisted, junk ignored, and the printer and motion wiring.
  - The EXIT config and its no-write path.
- **`run_main_menu_qa.js`:** 30 checks per browser, Chromium and Firefox:
  - first launch, the lamp, the plate sequence, the typed status (with its blank line), SETTINGS flickering on afterwards, and placement of all four controls within 1 px;
  - NEW GAME → the Prologue printer, and CONTINUE resuming exactly;
  - the overwrite confirmation, kept by CONTINUE and Escape, with `:replaced` byte for byte;
  - an unreadable save kept as `:refused`;
  - SETTINGS by keyboard: saved, kept after a reload; reduced motion settles the menu; printer off means no printer;
  - CREDITS by keyboard and pointer;
  - reduced motion, reload, `?nomenu` / `?new`, and a clean console.
- **`run_death_controls_qa.js`:** the EXIT scenario is now a real round trip (EXIT → menu with the save byte for byte → CONTINUE → the same ending and popup → RETRY still works). `run_end_presentation_qa.js` and `run_ch02_art_qa.js` now expect EXIT available. A popup click away from its controls still does nothing.
- Every other suite opens the game with `?nomenu`.
