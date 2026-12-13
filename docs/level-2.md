---
title: "Level 2 — 2-Card Junk, Doubles & Quad Splits"
description: "Complete standalone rules for Torture Blackjack Level 2: 2-card Junk Chain, positional exposure, Free-Play Dealer, Double Down, Quad Splits, -3 Floor, and HFS."
---

# Level 2 — 2-Card Junk, Free-Play Dealer, Doubles & Quad Splits

Level 2 shifts standard hands to **Relative (`+/-`) scoring**, expands to a **2-card Junk Chain** with positional upcard exposure, replaces S17 with a **Free-Play Dealer**, and adds **Double Down** (with Asymmetric Loss Shield), **Mandatory Quad Splits**, the **`-3` Floor & Breakthroughs**, and immediate **`HFS` resets**.

*Other Guides: [Master Rulebook](/docs/torture-blackjack-rules) · [Level 0](/docs/level-0) · [Level 1](/docs/level-1) · [Level 3](/docs/level-3) · [Definitions](/docs/definitions) · [Strategy Guide](/docs/strategy)*

---

## 1. How the Dealer Deals

- **Starting Setup & Fresh Shuffle:** Everyone starts at `0`. Reshuffle all 52 cards before every round and rotate the Dealer button (`D`) clockwise one seat after every round.
- **Dealing Layout & Orientation:** In Level 2, cards **must be dealt in a horizontal line** for each Participant. Any card dealt due to a **Double Down** must be oriented **sideways (horizontal)** across the player's line. Dealing all cards strictly in a horizontal line serves as the table's verification proof so players can track card order.
- **Hidden Deal & 2 Junk Cards:** Deal **2 cards face down** to every Participant (including the Dealer), and place **2 face-down Junk Cards** to the left of the Dealer to start the Junk Chain.
- **Positional Reads & Upcard Exposure:** As the two face-down Junk Cards pass clockwise starting left of the Dealer, seat position determines how many Junk Cards you may inspect and whether you expose an Upcard:

| Table Size | Looks at Both (`2`) Junk Cards & Exposes 1 Upcard | Looks at `1` Junk Card & Keeps Both Cards Secret |
| :--- | :--- | :--- |
| **2–4 max** | `BTN` (Dealer) | Everyone else |
| **5–6 max** | `BTN`, `CO` | Everyone else |
| **7–8 max** | `BTN`, `CO`, `HJ` | Everyone else |

- **Junk Actions & Touch-Move:** Each non-Dealer Player privately checks both hole cards, then inspects their allowed Junk Card(s) (unless **Junk-Blind**). You may **Swap** 1 hole card with either Junk Card, **Switch Both** hole cards for both Junk Cards, **Pass** both unchanged, or **Fold (`0`)** before swapping. Under the **Touch-Move Rule**, if a 1-card-inspection seat touches the Junk Card they chose *not* to look at, they must take it (blind swap).
- **Exposure & Dealer Junk Turn:** Immediately after completing their Junk action (unless folded), every seat in the 2-card-vision column chooses which of their 2 initial cards to flip face up as their Upcard; earlier seats keep both initial cards **secret** (face down). The Dealer (`BTN`) always takes the last Junk turn, resolves both Junk Cards, flips 1 chosen Upcard face up before setting both final Junk Cards aside face down. *(Natural Blackjacks stay hidden, skip their Junk and Hit/Stand turns, and reveal at showdown.)*
- **Action Cards & Bust Reveal:** Unsplit **Hits** and **Doubles** (including DAS) are dealt face up. On any **Split** or **Quad Split**, show all initial cards **face up**, deal each hand's **2nd completion card face down**, deal the **1st hit** per split hand **face down**, and deal **every subsequent hit face up**. Busting reveals only the busted hand immediately (busting a Split or Quad Split never reveals your other split hands).

---

## 2. Fold (`0`) & Junk-Blind

- **Optional Fold:** At the start of your Junk turn—after looking at your allowed Junk Card(s) (unless Junk-Blind) and before swapping—an eligible Player may declare **Fold** to exit the round for `0` score change, leaving both Junk Cards unchanged and revealing zero hole cards.
- **Junk-Blind:** Folding makes you **Junk-Blind** for your next non-Dealer Junk turn (`0` Junk Cards inspected; you may still Fold again, Swap blindly, or Pass blindly). Clears after one completed non-Dealer Junk turn and never applies to the Dealer (if you become Dealer next round, **Junk-Blind** carries past your Dealer turn).
- **Fold Restrictions:** You **cannot fold** if your entering score is negative (`< 0`), if you are the **Dealer**, or if you are the **last remaining active non-Dealer Player**.

---

## 3. Free-Play Dealer, Pair Splits & Double Down

- **Free-Play Dealer:** No S17/H17 restriction—the Dealer acts last, flips their hidden card face up, and may **Hit** or **Stand** on any total, **Split once** on equal-value initial cards (no resplits and no Quad Splits), and **Double Down** (initial hand or DAS).
- **Dealer No-BJ Win:** If the Dealer finishes with the sole or tied highest total without Blackjack (**even if one or more standard Players busted**), the Dealer scores **`Dealer No-BJ Win (-2)`**, and every active standard Player who did not tie the Dealer for highest receives **`Lose to No-BJ Dealer (+2)`** *(replacing Push `+0`, or replacing their first paid Loss/Bust `+1`—never stacking to `+3`)*.
- **Pair Splits & `Split Sweep (=-3)`:** On a hand's first action, an active Participant holding two equal-value cards (including different `10`-value cards like `K-10` or `Q-J`) may **Split once** into 2 hands (show both initial cards **face up**, deal the **2nd completion card** and **1st hit** per split hand **face down**, and deal **additional hits** or DAS **face up**). An immediate 2-card `21` after splitting counts as a **Blackjack**. Winning both split hands awards **`Split Sweep (=-3)`**; making Blackjack on both awards **`Two Blackjacks (=-4)`** (Breakthrough).
- **Double Down (`Asymmetric Loss Shield`):** Available to any Participant on an initial 2-card hand or immediately after a standard Split (DAS); unavailable on Quad Splits. Draws 1 face-up card placed sideways: winning scores **`-2`** (`2×`), a doubled Push stays **`+0`**, and **Loss or Bust is shielded at `+1`** (only `1×` damage instead of `+2`).

---

## 4. Mandatory Quad Splits

- **Trigger:** If a Player holds **4 cards of the same rank** or **2 pairs** across their hand(s), they **must** perform a **Quad Split** into 4 separate hands.
- **Deal & Ordering:** Show all 4 base cards **face up**; the Dealer deals the **2nd card** to each of the 4 hands **face down** (Player assigns Hand 1–4 before playing). Afterward, the **1st hit** on each hand is **face down** and **additional hits** are **face up**.
- **Split Save:** If a Player draws their 4th card which gives them a busting total yet this hand is required to quad split (4 of a kind or 2 pairs), the Player performs the **Quad Split** instead of taking the bust penalty.
- **No Quad Splits from Hit Split Hands:** If a Player performs a standard split, then hits on a single split hand twice to form 4 cards, that hand **cannot** quad split (Quad Splits trigger immediately when splitting into 4 initial cards across 2 hands, or on an unsplit hand drawing its 4th card).
- **Quad Split Evasion Penalty:** If a Player avoids a mandatory Quad Split intentionally, they receive a **`+1 Bust`** and a **`+2 Penalty`** (total **`+3`**), and are immediately declared **Junk-Blind** for their next non-Dealer turn. Dealing every card strictly in a horizontal line allows all Participants to catch anyone attempting to switch card order (swapping order between the first 4 cards does not matter since all 4 form the Quad Split base).
- **Dealer-Only Comparison:** Quad Split hands compete **strictly against the Dealer**, not other Players:
  - *Vs. 1 Dealer Hand:* Higher = Win, equal = Push, lower or bust = Loss.
  - *Vs. Split Dealer (2 Hands):* Win (`2W` or `1W + 1P`), Loss (bust, `2L`, or `1L + 1P`), Push (`1W + 1L` or `2P`).
- **Quad Split Scoring (`Absolute =`, written `W-P-L`):**

| Quad Split Outcome | Record / Condition | Score (`=`) | Notes |
| :--- | :--- | :--- | :--- |
| **True Sweep** | `4-0-0` | **`=-5`** | Triggers **Breakthrough** |
| **Apex** | `4-0-0` *(all four hands are `21`)* | **`=-7`** | Triggers **Breakthrough** *(counts even vs. Dealer Blackjack)* |
| **God** | `4-0-0` *(all four hands are Blackjacks)* | **`=-8`** | Triggers **Breakthrough** *(counts even vs. Dealer Blackjack)* |
| **Freefall** | `0-0-4` | **`=max(LFS, previous score + 3)`** | Sets score to at least `LFS` |
| **All Other Records** | Any other `W-P-L` | **`=(# of Losses) - (# of Wins)`** | Sets Base Score directly |

---

## 5. Forfeits, Immediate `HFS`, `-3` Floor & Breakthroughs

- **Forfeit Tiers & `LFS`:** Reaching or exceeding `LFS` (e.g., `Forfeit 1` at `3`) sets you to **Forfeit Armed**. Finishing a round back at `<= 0` performs the forfeit for the **highest threshold crossed** during that stretch, adds its tier `FP` (`Forfeit 1 = +1 FP`, `Forfeit 2 = +2 FP`, `Forfeit 3 = +3 FP`, `Forfeit 4 = +4 FP`) to your cumulative total, and clears Armed status.
- **Immediate Highest Forfeit (`HFS`):** The highest assigned forfeit threshold acts as `HFS`. Reaching or exceeding `HFS` immediately triggers that top forfeit tier at the end of the round, adds its tier `FP` to your cumulative total, clears Armed status, and **resets your score directly to `0`**.
- **Standard Floor (`-3`) & Breakthroughs:** Limits how negative your score can go (`-3` cap, never prevents scores from rising). Earning **Two Blackjacks (`=-4`)**, **True Sweep (`=-5`)**, **Apex (`=-7`)**, or **God (`=-8`)** bypasses `-3` and triggers a **Breakthrough**, locking in a deeper **Temporary Floor** equal to the negative score just reached until your score rises mathematically to or above `-3` (`>= -3`). `Split Sweep (=-3)` sets score to `-3` or maintains any deeper active Temporary Floor.

---

## 6. Complete Scoring Table & Standings

*Resolution Order: Fold (`0`) bypasses scoring. Otherwise resolve **Absolute (`=`)**, then **Relative (`+/-`)**, then **Floor Clamp**, then **Forfeits & HFS**.*

| Category | Outcome | Operator | Notes |
| :--- | :--- | :--- | :--- |
| **Bypass** | **Fold** | **`0`** | No score change; exits round; triggers Junk-Blind next round |
| **Absolute (`=`)** | **Quad Split** | `=(L - W)` / `=-5` / `=-7` / `=-8` / Freefall | Sets Base Score (`True Sweep`/`Apex`/`God` trigger Breakthrough) |
| **Absolute (`=`)** | **Two Blackjacks** | **`=-4`** *(Breakthrough)* | Flat `-4` + Breakthrough regardless of other Blackjacks |
| **Absolute (`=`)** | **Split Sweep** | **`=-3`** | Winning both hands of a standard 2-hand split (maintains deeper Temp Floor) |
| **Relative (`+/-`)** | **Sole Blackjack** | **`-3`** | Highest BJ tier if Two Blackjacks did not apply; only BJ at table |
| **Relative (`+/-`)** | **Blackjack** | **`-2`** | Blackjack when another Participant also holds Blackjack |
| **Relative (`+/-`)** | **Dealer No-BJ Win** | **`-2`** | Dealer holds sole/tied highest without BJ *(even if standard Players busted)* |
| **Relative (`+/-`)** | **Double Win (`2× Win`) / Win** | **`-2`** / **`-1`** | Per doubled (`-2`) or standard (`-1`) winning hand |
| **Relative (`+/-`)** | **Push** | **`+0`** | Neutral base outcome (no change to Base Score) |
| **Relative (`+/-`)** | **Double Bust (`2× Bust`) / Bust** | **`+1`** / **`+1`** | Shielded: doubled bust incurs only `+1` penalty (same as standard `+1`) |
| **Relative (`+/-`)** | **Lose to No-BJ Dealer** | **`+2`** | Active Player fails to tie a `Dealer No-BJ Win` *(replaces Push `+0` or first paid Loss/Bust `+1`)* |
| **Relative (`+/-`)** | **Double Loss (`2× Loss`) / Loss** | **`+1`** / **`+1`** | Below highest & `<=` other participants' live hands *(own split hands never shield each other; Double Loss shielded at `+1`)* |
| **Limits & Forfeits** | **Floor / Armed / HFS** | Clamp / `=0` + tier `FP` | Clamp to `-3` (or Temp Floor); hitting `HFS` resets to `0` & awards tier `FP` |

- **Standings Ranking:** Lowest cumulative **`FP` first**, then lowest **Current Score** as the tiebreaker.

---

## 7. Live Session End Formats

- **Orbits / Rounds / Open Table:** Agreed round count, Dealer rotations, or stop point.
- **Forfeit-out / FP-out / Last Standing:** Fixed forfeit count, `FP` cap, or elimination format until the agreed survivor count remains.
