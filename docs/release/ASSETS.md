# Release images and repository settings

For whoever maintains the repository. The approved artwork was copied byte for byte from the owner's package `Out-of-Order-6C-Assets.zip` (SHA-256 `d0d41b28…7c7e8b`). Those files were not recompressed, resized or edited. `C-Adventure-GitHub.jpg` is the one derivative: a JPEG of `C-Adventure.png` with full colour resolution (4:4:4), made because GitHub limits that upload to 1 MB. No colour value differs from the original by more than 10 of 255; the average difference is 1.3.

## Approved artwork

| Use | File | Size | SHA-256 |
|---|---|---|---|
| README, linked to the game | `docs/release/A-Plaza.png` | 1200×630 | `6a103a9af5b23d2ec2b88b822cb3270aba3758fa9df7fa94f79780350553c51b` |
| Sharing card of the game address | `game/site/B-Notice.png` | 1200×630 | `4d4210638ff9b55f5ddd0644c45d4df511831b62750790744e33a05b04b8164b` |
| Launch announcement, and the original of the GitHub social preview | `docs/release/C-Adventure.png` | 1200×630 | `3591b53b6562aacdbb7bb6e50c1f0802a34877cd5f53fec1248882f33250aff1` |
| GitHub social preview | `docs/release/C-Adventure-GitHub.jpg` | 1200×630, 916,201 bytes | `364c95a6795291e9a9aeceaa749dfa02417387b22caa70416e4fad732cc398bf` |
| Browser icon | `game/site/favicon-16.png` | 16×16 | `0d23b54e7a4fcd5bc9ac6d450db0511ee2743b684a2e85fd30cf3406f95bcf8f` |
| Browser icon | `game/site/favicon-32.png` | 32×32 | `203454d5a0cd8d695cb384ec5643c3bebdf99405fbe2cdb7bce8875902ab4a91` |
| Browser icon | `game/site/favicon-48.png` | 48×48 | `2320d907cb5047e5a251b5ce1d4269226dae9e16c25ba51f151b8bed6f7dfaba` |
| Browser icon | `game/site/favicon.ico` | 16, 32, 48 | `750b6376c00f7ff6626128fb4f6378988d7698ffe4c55ff5100f80dc08ba159a` |
| Browser icon | `game/site/favicon.svg` | vector | `48b439824f85668284feb411f28ee4c6c2330a45385b248ed3e678d60ccc52b1` |

## Screenshots

Captured from the staged approved build: content `bda2d36be529`, channel `approved`, game commit `cbd2ef6`. Chromium, 1920×1080, device scale 1, no pointer visible, text settled, saved as the browser wrote them. Choices were made through the game's own choice function. Nothing was removed from a save or hidden on the page.

| File | Where it starts | Choices | SHA-256 |
|---|---|---|---|
| `01-entrance-plaza.png` | new browser profile | none | `cf195b0b382e7e653982628ada8c29015a05c1032c8e7e373402f40102230cb8` |
| `02-house-of-tomorrow.png` | NEW GAME | the 21 choices listed below | `fce4846a78ee9590659e19392cf4ce085bed052645ea219c59e656825fe8d37c` |
| `03-automatic-grocer.png` | review start `ch8-node-pavement-works` | `continue`, `crossing`, `shops`, `grocer` | `774adf825a98bda30a59e3b1616a80dd5a9d9aa80ce6e1f4029de99e30d42f4f` |

Route of screenshot 02: `head_to_restroom`, `drone_show_form`, `sign_notice`, `signed_move_on`, `go_to_exit`, `take_box_and_leave`, `enter_exposition`, `pass_turnstile`, `no_property_to_declare`, `continue_to_reception_empty`, `speak_to_receptionist`, `ask_for_restroom`, `wait_for_assistance`, `reject_examiner`, `move_on_disputed`, `leave_reception`, `continue_to_chapter_01`, `enter_show_home`, `hear_house_greeting`, `permit_housekeeping`, `ask_for_bathroom_after_storage`.

### Three pictures, by decision

Nate approved a gallery of three on 31 December 2026. Two other captures stay in the local review package only and are not used:

| Capture | Why it was left out | SHA-256 |
|---|---|---|
| `04-moisture-detector.png` | a greyed card names the yellow maintenance cloth | `da667f29c29ecc524a623242d72a7ff747369b4ffb6c65121234d4e5759636fc` |
| `04-alternative-wide-garden.png` | a greyed card names the small desk plant and is cut off | `e8f68f979e7be1b835976149576191ff243f901b740296d28df36e3de93908a9` |

## Repository settings, prepared and not applied

**Description**

> You’ve lost your job. You still need the restroom. Find a working toilet in a retro-futuristic city built for your convenience.

**Website:** `https://interstellarharvest.github.io/out-of-order/`

**Topics:** `interactive-fiction`, `browser-game`, `point-and-click`, `pixel-art`, `retro-futurism`, `dark-humor`

To apply these: open the repository page, press the gear beside About, fill in the three fields and save.

**Social preview.** Open Settings, General, Social preview, Edit, Upload an image, and choose `C-Adventure-GitHub.jpg`.

GitHub asks for a PNG, JPG or GIF under 1 MB there, and recommends 1280×640 for best display. The image is 1200×630, as approved.
