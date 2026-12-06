# Locked choice cards (game issue #29)

Final UI polish, Workstream C (Nate's authorization, 2026-12-05). Branch `agent/locked-cards-29-20261205`, from main `e6e33b5`. Draft PR only. **The look awaits Nate's visual approval** (native and exact 4× captures, Chromium and Firefox, on the GitHub review branch linked from PR #40).

## The rule (Rules.view `locked`)

An authored action the player can see but not take, listed in authored order with its reason:

- **`missing`: `REQUIRES: <ITEM> — NOT IN INVENTORY`.** Either a choice whose only unmet condition is item possession (`has`), with every other condition holding; or a SHOW / USE entry that has player-facing words (`say`) and whose item is not carried. SHOW applies only in dialogue, where someone can be shown. This covers storyboard docs/123 item 5: the four Lot 31 SHOW/USE actions, the groom's SHOW Wedding Ring, the boiler's Lot 53 Dispute Ticket and Staff Pass, and Collection Stairs.
- **`attempted`: `ALREADY ATTEMPTED`.** Everything holds, but the card's own check was already rolled, or a `once` card was taken.
- **Hidden, as now:** anything gated on story state, meaning a flag, a mark, `lacks`, or `untried`. An `untried` guard names another card's check: `ch5_robot_pickup`'s `struggle` and `jam_stapler` retire each other, so "ALREADY ATTEMPTED" would be false there. This follows docs/123: "story-state alternatives stay context-gated".

No authored `missingReason` exists in the current story. The reason is derived from the item's canonical name. There is no schema change and no canon change.

`step()`, saves, replay and the route validator are untouched; they keep `choiceOpen` / `openEntry`. A locked card adds no transition and can never be taken.

## Presentation (proposed; needs Nate's approval)

- **Placement:** after the open cards. `G.ui.cards`, its indices, keyboard order and motion are unchanged.
- **Card art:** the approved sprite for the card's height (`choice_<1–4>line_<a|b|c>`). The size is chosen by pixel height so that the words (in the card face) plus the reason fit within the approved 4-line card.
- **Reason line:** set in the dialogue face (Jersey 15), the smallest approved face. It is the only one that fits all 80 eligible cards: with Press Start 2P, 18 cards would need a fifth line. The fonts have no em dash, so the established glyph fallback prints `-`.
- **Dimming:** CSS `grayscale(1) brightness(0.78)` at 0.72 opacity. There is no hover, press or focus feedback and no outline (physical-interaction rule).
- **Accessibility:** each card is a `<button aria-disabled="true" tabindex="-1">` labelled "<words>. Unavailable: <reason>." It has no click handler, Tab and the arrows skip it, and screen readers read it in the choice group.

## Recorded decisions (owner follow-up on PR #40, 2026-12-06)

The owner told the team to proceed with the Gameplay PMO's recommended design on this draft branch. The implementation above already follows each decision; nothing in the rules or canon changed:

1. **Placement:** unavailable cards come **after** the usable choices, so existing indices and keyboard order do not change.
2. **Dash:** the established em dash → plain hyphen glyph fallback stays. No new font art.
3. **Scope:** only genuinely item-missing or self-exhausted cards at the current node, and only where every other condition holds. Story-state, flag, mark, `lacks` and cross-card `untried` alternatives stay hidden, and no unrelated future route is revealed.
4. **Carried items:** a carried item's SHOW / USE remains an inventory / context action, never a duplicate card.
5. **Controls:** locked cards are accessible, inert disabled controls with explicit reasons, adding no transitions.

**Still open: Nate's visual approval** of the dimmed art, line spacing and readability, at native 1× and nearest-neighbour 4×. Until then the dimmed look is a proposal. The captures (Lot 31, the groom's ring, an exhausted attempt, Chapter 5 examples; Chromium and Firefox) are on the GitHub review branch linked from PR #40.

## QA

- **`validate_locked_cards.js`** (content job, 13 checks) covers every state within 7 real steps of all 81 review starts: 25+ nodes show locked cards, and both reasons occur.
  - Every locked card is eligible for its stated reason and is never also open.
  - `Rules.step` refuses it and leaves the state unchanged.
  - The view is pure: the state and save are byte-identical.
  - Story-state guards stay hidden.
  - `lockedCards` is read by `view()` only.
  - The docs/123 cases appear.
  - Negative control: removing the story-state guard fails it.
- **`run_locked_cards_qa.js`** (74 checks per browser, Chromium and Firefox) uses 8 real states across Chapters 2, 4 and 5.
  - The cards shown match the view exactly, after every open card, with the open cards unchanged.
  - Every card uses an approved sprite and fits; each is dimmed and `aria-disabled`.
  - Click, Enter and Space do nothing; Tab and the arrows skip them; scrolling reveals them.
  - The first open card still takes Enter, and the console stays clean.
