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

- **The kiosk:** `game/js/main-menu.js` draws the painting and sprites on one 1672×941 layer that covers the stage exactly as the printer's menu backdrop does (`center / cover`), so Menu → Prologue is seamless. The menu closes once the printer covers it.
- **The lamp** flickers on and settles lit, using `lampPulses` read as [ms, fluorescent-off opacity, fluorescent-on opacity]. The off overlay darkens the lamp (alpha up to 247) and the on overlay is its glow (alpha up to 79). **Interpretation; please confirm.**
- **CONTINUE and NEW GAME** are separate plates whose lettering comes online in turn: CONTINUE at 1.05 s, NEW GAME at 2.12 s. Each steps through the `buttonCircuitOffsets` alternating lit / unlit and settles lit. **Interpretation of the circuit pattern; please confirm.** The plates become usable when the kiosk starts typing (3.35 s).
- **The kiosk screen** types its status at 50 ms per character.
- **Reduced motion** shows the menu settled at once.
- **Plate states:** hover, focus and press use the plates' own approved sprites, with no outline. CONTINUE without a loadable save uses the approved `disabled` sprite.
- **CONTINUE** resumes the save exactly, as a reload did before. It is enabled only for a save this content can load, according to a read-only probe.
- **NEW GAME** starts a genuine new game through the existing Menu → Prologue printer. Over a loadable save it asks first, on the kiosk screen: NEW GAME again confirms, while CONTINUE or Escape keeps the save. Even when confirmed, the old save is kept as `cyoa-save:<story>:replaced`. A save that can't be read is kept as `:refused`, as before.
- **Bypass:** `?nomenu`, `?new`, `?nosave` and `?seed=` go straight to the game as before. The QA suites and the review-start page use `?nomenu`. The menu has no effect on autosaves, RETRY, CHECKPOINT or chapter transitions, which all happen after it.
- **Keyboard:** the arrows move between the enabled plates; Enter and Space press. Each plate is a labelled button. No sound.

## Not built: owner decisions needed

The approved prototype's own text and its SETTINGS / CREDITS content are not in any repository: the review Site is private (401). Nothing was invented as permanent:

1. **Kiosk wording.** The four status texts are **provisional** (in `TEXT` in `main-menu.js`), each describing a real state:
   - a record on file;
   - none on file;
   - unreadable;
   - the replace confirmation.

   Please supply or approve the wording.
2. **SETTINGS** (the narrow lower display, lit after the text) is **not shown**, because a lit control with no settings behind it would be a fake button. Recommendation: two real settings the engine already supports. One is "Chapter printer: on / off", which today is the `?noprinter` switch. The other is "Motion: follow system / reduced", which today follows `prefers-reduced-motion`. Both would be stored locally. Approve, amend or defer.
3. **CREDITS** (the red light) is **not wired**: it needs the credit text. The three bitmap faces are SIL OFL fonts (Jersey 15, Press Start 2P, Tiny5), and their licences are in the repository. A credits page should name them.
4. **Death-popup EXIT** still says the main menu does not exist yet. Recommendation: EXIT returns to this menu, with the save kept. This is a separate, small, owner-approved change.
5. **The two timing interpretations** above (lamp and circuits).

## QA

- **`validate_main_menu.js`:** 10 checks.
- **`run_main_menu_qa.js`:** 19 checks per browser, in Chromium and Firefox:
  - first launch, with nothing saved;
  - the lamp, the plate sequence and the typed status;
  - NEW GAME → Prologue printer, played once;
  - CONTINUE resuming exactly;
  - the overwrite confirmation, kept by CONTINUE and Escape, with `:replaced` holding the old save byte for byte;
  - an unreadable save kept as `:refused`;
  - keyboard, reduced motion, reload, and `?nomenu` / `?new`;
  - placement within 1 px of the manifest's percentages;
  - a clean console.
- Every other suite opens the game with `?nomenu`. No assertion changed: the death-control EXIT check now compares against the URL it actually loaded.
