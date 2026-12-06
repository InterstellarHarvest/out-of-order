# Out of Order: UI polish review captures (2026-12-06)

Review material for the draft PRs [#39](https://github.com/InterstellarHarvest/out-of-order/pull/39) (printer preload), [#40](https://github.com/InterstellarHarvest/out-of-order/pull/40) (locked cards) and [#41](https://github.com/InterstellarHarvest/out-of-order/pull/41) (main menu). **This branch holds only screenshots. It is not code and must never be merged.**

- **Source:** current main `fc0af99` with all three draft branches merged locally: #39 `523aebd`, #40 `12b2ee4`, #41 `870b8ad`. Chapter 5 content `d29c2668e460`.
- **Updated 2026-12-06:** every main-menu kiosk capture below was retaken on #41 **`06fe42d`**. That commit applies the PMO's copy-spacing decision: one blank line after the opening statement of all three status messages, with the replacement confirmation kept compact. It adds the unreadable-save state. The v06 comparison leaves out the kiosk screen text, so it still holds; it was rendered on `870b8ad`, and nothing outside the screen text has changed since.
- **Browsers:** headless Chromium and Firefox (Playwright), viewport 1920×1080 at device scale 1.
- **What to judge on:**
  - `*-1x.png` are native browser pixels, lossless.
  - `*-4x.png` are those same pixels enlarged exactly 4× by nearest neighbour (no smoothing), lossless.
  - `*-1920.jpg` show the whole frame for context only; they are JPEG.

## Locked cards (#40): proposed look, awaiting Nate's visual approval

Unavailable cards come after the usable ones, dimmed, with `REQUIRES: <ITEM> - NOT IN INVENTORY` or `ALREADY ATTEMPTED`. The em dash falls back to the established hyphen glyph. Each is an inert `aria-disabled` button: clicking it changes nothing. The capture script checked that in every state below.

### Lot 31 (Chapter 4): SHOW Acting Director badge / USE red stapler, items not carried

![Chromium, native](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-cards-1x.png)

[Chromium native](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-01-chapter-04_hotel_auction_chair_lot31-frame-1920.jpg) · [Firefox native](locked-cards/firefox-01-chapter-04_hotel_auction_chair_lot31-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-01-chapter-04_hotel_auction_chair_lot31-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-01-chapter-04_hotel_auction_chair_lot31-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-01-chapter-04_hotel_auction_chair_lot31-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-01-chapter-04_hotel_auction_chair_lot31-frame-1920.jpg)

### The groom: SHOW Wedding Ring, not carried

![Chromium, native](locked-cards/chromium-02-chapter-04_hotel_boiler_groom_encounter-cards-1x.png)

[Chromium native](locked-cards/chromium-02-chapter-04_hotel_boiler_groom_encounter-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-02-chapter-04_hotel_boiler_groom_encounter-cards-4x.png) · [Chromium whole frame](locked-cards/chromium-02-chapter-04_hotel_boiler_groom_encounter-frame-1920.jpg) · [Firefox native](locked-cards/firefox-02-chapter-04_hotel_boiler_groom_encounter-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-02-chapter-04_hotel_boiler_groom_encounter-cards-4x.png) · [Firefox whole frame](locked-cards/firefox-02-chapter-04_hotel_boiler_groom_encounter-frame-1920.jpg)

### Exhausted attempt: ALREADY ATTEMPTED (the stall crane grab, its own check already rolled)

![Chromium, native](locked-cards/chromium-04-chapter-04_hotel_stall_lot_claimed-cards-1x.png)

[Chromium native](locked-cards/chromium-04-chapter-04_hotel_stall_lot_claimed-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-04-chapter-04_hotel_stall_lot_claimed-cards-4x.png) · [Chromium whole frame](locked-cards/chromium-04-chapter-04_hotel_stall_lot_claimed-frame-1920.jpg) · [Firefox native](locked-cards/firefox-04-chapter-04_hotel_stall_lot_claimed-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-04-chapter-04_hotel_stall_lot_claimed-cards-4x.png) · [Firefox whole frame](locked-cards/firefox-04-chapter-04_hotel_stall_lot_claimed-frame-1920.jpg)

### Chapter 5, the rest lens: three items not carried

![Chromium, native](locked-cards/chromium-05-chapter-05_ch5_rest_lens-cards-1x.png)

[Chromium native](locked-cards/chromium-05-chapter-05_ch5_rest_lens-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-05-chapter-05_ch5_rest_lens-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-05-chapter-05_ch5_rest_lens-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-05-chapter-05_ch5_rest_lens-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-05-chapter-05_ch5_rest_lens-frame-1920.jpg) · [Firefox native](locked-cards/firefox-05-chapter-05_ch5_rest_lens-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-05-chapter-05_ch5_rest_lens-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-05-chapter-05_ch5_rest_lens-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-05-chapter-05_ch5_rest_lens-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-05-chapter-05_ch5_rest_lens-frame-1920.jpg)

### Chapter 5, the bin: four SHOW / FEED actions, items not carried

![Chromium, native](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-cards-1x.png)

[Chromium native](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-08-chapter-05_ch5_bin_inspect-frame-1920.jpg) · [Firefox native](locked-cards/firefox-08-chapter-05_ch5_bin_inspect-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-08-chapter-05_ch5_bin_inspect-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-08-chapter-05_ch5_bin_inspect-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-08-chapter-05_ch5_bin_inspect-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-08-chapter-05_ch5_bin_inspect-frame-1920.jpg)

### Chapter 5, the control hut

![Chromium, native](locked-cards/chromium-06-chapter-05_control_hut-cards-1x.png)

[Chromium native](locked-cards/chromium-06-chapter-05_control_hut-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-06-chapter-05_control_hut-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-06-chapter-05_control_hut-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-06-chapter-05_control_hut-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-06-chapter-05_control_hut-frame-1920.jpg) · [Firefox native](locked-cards/firefox-06-chapter-05_control_hut-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-06-chapter-05_control_hut-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-06-chapter-05_control_hut-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-06-chapter-05_control_hut-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-06-chapter-05_control_hut-frame-1920.jpg)

### The boiler: Lot 53 Dispute Ticket and Staff Pass

![Chromium, native](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-cards-1x.png)

[Chromium native](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-03-chapter-04_hotel_boiler_pressure_intro-frame-1920.jpg) · [Firefox native](locked-cards/firefox-03-chapter-04_hotel_boiler_pressure_intro-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-03-chapter-04_hotel_boiler_pressure_intro-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-03-chapter-04_hotel_boiler_pressure_intro-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-03-chapter-04_hotel_boiler_pressure_intro-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-03-chapter-04_hotel_boiler_pressure_intro-frame-1920.jpg)

### Chapter 2, the gardener

![Chromium, native](locked-cards/chromium-07-chapter-02_gardener_choices-cards-1x.png)

[Chromium native](locked-cards/chromium-07-chapter-02_gardener_choices-cards-1x.png) · [Chromium exact 4×](locked-cards/chromium-07-chapter-02_gardener_choices-cards-4x.png) · [Chromium scrolled, native](locked-cards/chromium-07-chapter-02_gardener_choices-cards-scrolled-1x.png) · [Chromium scrolled, 4×](locked-cards/chromium-07-chapter-02_gardener_choices-cards-scrolled-4x.png) · [Chromium whole frame](locked-cards/chromium-07-chapter-02_gardener_choices-frame-1920.jpg) · [Firefox native](locked-cards/firefox-07-chapter-02_gardener_choices-cards-1x.png) · [Firefox exact 4×](locked-cards/firefox-07-chapter-02_gardener_choices-cards-4x.png) · [Firefox scrolled, native](locked-cards/firefox-07-chapter-02_gardener_choices-cards-scrolled-1x.png) · [Firefox scrolled, 4×](locked-cards/firefox-07-chapter-02_gardener_choices-cards-scrolled-4x.png) · [Firefox whole frame](locked-cards/firefox-07-chapter-02_gardener_choices-frame-1920.jpg)

## Main menu (#41): finished kiosk, for Nate's visual review

These captures are at the painting's own **native 1672×941 scale**, with the kiosk transform removed: `*-kiosk-1x.png` are native pixels and `*-kiosk-4x.png` are exact 4× nearest neighbour. In the game the menu covers the 1920×1080 stage at 1.148×, which the `*-1920.jpg` frames show. The kiosk screen is drawn in the approved v06 letterforms (`bitmap-letterforms.png`).

![Chromium status, exact 4x](main-menu/chromium-02-status-no-save-kiosk-4x.png)

| State | Chromium | Firefox |
|---|---|---|
| Starting (1.7 s): plates lighting, nothing typed yet | [native](main-menu/chromium-01-starting-kiosk-1x.png) · [4×](main-menu/chromium-01-starting-kiosk-4x.png) · [1920 frame](main-menu/chromium-01-starting-1920.jpg) | [native](main-menu/firefox-01-starting-kiosk-1x.png) · [4×](main-menu/firefox-01-starting-kiosk-4x.png) · [1920 frame](main-menu/firefox-01-starting-1920.jpg) |
| No save: status (blank line after the first sentence), SETTINGS on, CONTINUE disabled | [native](main-menu/chromium-02-status-no-save-kiosk-1x.png) · [4×](main-menu/chromium-02-status-no-save-kiosk-4x.png) · [1920 frame](main-menu/chromium-02-status-no-save-1920.jpg) | [native](main-menu/firefox-02-status-no-save-kiosk-1x.png) · [4×](main-menu/firefox-02-status-no-save-kiosk-4x.png) · [1920 frame](main-menu/firefox-02-status-no-save-1920.jpg) |
| Save on file: status (blank line after the first sentence), CONTINUE offered | [native](main-menu/chromium-03-status-save-kiosk-1x.png) · [4×](main-menu/chromium-03-status-save-kiosk-4x.png) · [1920 frame](main-menu/chromium-03-status-save-1920.jpg) | [native](main-menu/firefox-03-status-save-kiosk-1x.png) · [4×](main-menu/firefox-03-status-save-kiosk-4x.png) · [1920 frame](main-menu/firefox-03-status-save-1920.jpg) |
| NEW GAME over a save: the replace confirmation (compact, no blank line) | [native](main-menu/chromium-04-confirm-kiosk-1x.png) · [4×](main-menu/chromium-04-confirm-kiosk-4x.png) · [1920 frame](main-menu/chromium-04-confirm-1920.jpg) | [native](main-menu/firefox-04-confirm-kiosk-1x.png) · [4×](main-menu/firefox-04-confirm-kiosk-4x.png) · [1920 frame](main-menu/firefox-04-confirm-1920.jpg) |
| Unreadable save: status (blank line after the first sentence; 6 of the screen's 10 lines), CONTINUE disabled | [native](main-menu/chromium-11-status-unreadable-kiosk-1x.png) · [4×](main-menu/chromium-11-status-unreadable-kiosk-4x.png) · [1920 frame](main-menu/chromium-11-status-unreadable-1920.jpg) | [native](main-menu/firefox-11-status-unreadable-kiosk-1x.png) · [4×](main-menu/firefox-11-status-unreadable-kiosk-4x.png) · [1920 frame](main-menu/firefox-11-status-unreadable-1920.jpg) |
| SETTINGS: chapter printer (focused, cream) and motion | [native](main-menu/chromium-05-settings-kiosk-1x.png) · [4×](main-menu/chromium-05-settings-kiosk-4x.png) · [1920 frame](main-menu/chromium-05-settings-1920.jpg) | [native](main-menu/firefox-05-settings-kiosk-1x.png) · [4×](main-menu/firefox-05-settings-kiosk-4x.png) · [1920 frame](main-menu/firefox-05-settings-1920.jpg) |
| CREDITS 1/4 | [native](main-menu/chromium-06-credits-1-kiosk-1x.png) · [4×](main-menu/chromium-06-credits-1-kiosk-4x.png) · [1920 frame](main-menu/chromium-06-credits-1-1920.jpg) | [native](main-menu/firefox-06-credits-1-kiosk-1x.png) · [4×](main-menu/firefox-06-credits-1-kiosk-4x.png) · [1920 frame](main-menu/firefox-06-credits-1-1920.jpg) |
| CREDITS 2/4: Jersey 15 | [native](main-menu/chromium-07-credits-2-kiosk-1x.png) · [4×](main-menu/chromium-07-credits-2-kiosk-4x.png) · [1920 frame](main-menu/chromium-07-credits-2-1920.jpg) | [native](main-menu/firefox-07-credits-2-kiosk-1x.png) · [4×](main-menu/firefox-07-credits-2-kiosk-4x.png) · [1920 frame](main-menu/firefox-07-credits-2-1920.jpg) |
| CREDITS 3/4: Press Start 2P | [native](main-menu/chromium-08-credits-3-kiosk-1x.png) · [4×](main-menu/chromium-08-credits-3-kiosk-4x.png) · [1920 frame](main-menu/chromium-08-credits-3-1920.jpg) | [native](main-menu/firefox-08-credits-3-kiosk-1x.png) · [4×](main-menu/firefox-08-credits-3-kiosk-4x.png) · [1920 frame](main-menu/firefox-08-credits-3-1920.jpg) |
| CREDITS 4/4: Tiny5 | [native](main-menu/chromium-09-credits-4-kiosk-1x.png) · [4×](main-menu/chromium-09-credits-4-kiosk-4x.png) · [1920 frame](main-menu/chromium-09-credits-4-1920.jpg) | [native](main-menu/firefox-09-credits-4-kiosk-1x.png) · [4×](main-menu/firefox-09-credits-4-kiosk-4x.png) · [1920 frame](main-menu/firefox-09-credits-4-1920.jpg) |
| Reduced motion: settled at once | [native](main-menu/chromium-10-reduced-kiosk-1x.png) · [4×](main-menu/chromium-10-reduced-kiosk-4x.png) · [1920 frame](main-menu/chromium-10-reduced-1920.jpg) | [native](main-menu/firefox-10-reduced-kiosk-1x.png) · [4×](main-menu/firefox-10-reduced-kiosk-4x.png) · [1920 frame](main-menu/firefox-10-reduced-1920.jpg) |

### Native comparison with the approved v06 artwork

Left: the approved PNGs composited directly (painting, fluorescent-on overlay, and the CONTINUE, NEW GAME and SETTINGS sprites in their current looks, at the manifest's positions rounded to whole pixels). Right: the game, rendered at native scale in the same state.

![v06 comparison, Chromium](main-menu/chromium-v06-compare-kiosk-native.png)

| Browser | Pixels compared (all 1672×941 except the kiosk screen text) | Identical | Within 8 levels | Largest difference |
|---|---|---|---|---|
| Chromium | 1,518,272 | 98.585% | 99.911% | 165 |
| Firefox | 1,518,272 | 98.671% | 99.910% | 166 |

The differences sit only on the plate lettering edges ([difference ×8, Chromium](main-menu/chromium-v06-compare-kiosk-diff-x8.png), [Firefox](main-menu/firefox-v06-compare-kiosk-diff-x8.png)). The manifest places plates at fractional percentages (CONTINUE's box is 222.4×84.0 px for a 222×84 sprite), so the browser lands the lettering up to half a pixel from a whole-pixel composite. The artwork, lamp and painting are the approved bytes.

Full frames: [Chromium native 1672×941](main-menu/chromium-02-status-no-save-native-1672.jpg) · [Firefox native 1672×941](main-menu/firefox-02-status-no-save-native-1672.jpg)

## Printer preload (#39)

There's no visual decision here. The approved paper, slot and menu painting are unchanged; the change is only that the printer waits until its art has fully downloaded and decoded. Its 60 browser checks are in the PR.
