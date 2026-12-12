---
title: "Complete Rulebook (Master Reference)"
description: "Live-game master rulebook covering Levels 0–3, accurate tier-based cumulative Forfeit Points, scoring operators, and a level-by-level changes summary."
---

# Torture Blackjack — Master Rulebook (Levels 0–3)

Welcome to **Torture Blackjack**, a competitive live table twist on Blackjack where **lower scores are better**. Instead of betting chips against the house, everyone at the table competes across multiple rounds with a standard physical deck to keep their cumulative score as low as possible—or drive it negative—while avoiding punishment thresholds called **Forfeits**.

*Prerequisite: Standard Blackjack card values (`Ace = 1 or 11`, `10/J/Q/K = 10`), hitting, standing, busting (`> 21`), and `21`. For terminology (`=`, `+/-`, Blackjack, Upcard, etc.) and backward table positions (`-3` through `BTN` / `D`), see [Definitions & Positions](/docs/definitions). For mathematical EV analysis and play charts per level, see the [Strategy Guide](/docs/strategy). For standalone variants (**Torture 31** and **Torture Freebet**), see [Game Variants](/docs/variants).*

---

## 1. Level 0 — Base Game

### 1.1 Setup, Deal & Turn Flow
- **Starting Setup & Per-Round Shuffle:** Every Participant starts at `0`. Choose a random starting Dealer (`D` button); the Dealer button rotates clockwise one seat after every round. Shuffle a **fresh 52-card deck before every round** (no persistent shoe across rounds).
- **No Splits or Forfeits:** Pair splitting, doubling down, folding, and Forfeits do not exist in Level 0.
- **The Deal:** Deal 2 cards face up to every Player, and 1 card face up + 1 hole card face down to the Dealer.
- **Immediate Natural Blackjack:** Any Player dealt a natural 2-card Blackjack leaves it revealed and skips their Hit/Stand turn.
- **Player Turns:** Moving clockwise left of the Dealer, each active Player may **Hit** (draw a card face up) or **Stand**. Exceeding `21` busts immediately.
- **Dealer Turn (`S17`):** After all Players finish, the Dealer flips their hole card face up and plays strictly under **S17** (must **Hit** on `16` or lower; must **Stand** on all `17`s or higher, including Soft `17`).

### 1.2 Level 0 Head-to-Head Scoring & Standings
Players compete strictly against the Dealer (**Natural Blackjack strictly beats a 3+-card `21`**):

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Blackjack** | **`=-1`** *(Absolute)* | Natural 2-card Blackjack when the Dealer does not hold Blackjack. Sets score to `-1`. |
| **Push** | **`=0`** *(Absolute)* | Tie the Dealer, beat the Dealer without Blackjack (including when the Dealer busts and you don't), or both hold Blackjack. Sets score to `0`. |
| **Loss** | **`+1`** *(Relative)* | Lower non-busted hand than a non-busted Dealer (including a 3+-card `21` vs. Dealer Blackjack). |
| **Bust** | **`+1`** *(Relative)* | Exceed `21` (applies even if the Dealer also busts). |

- **Ranking:** Lowest **Current Score** wins.

---

## 2. Level 1 — Hidden Deal, 1-Card Junk Chain, Fold, Splits & Forfeits

### 2.1 Per-Round Shuffle, Hidden Deal & 1-Card Junk Chain
- **Fresh 52-Card Deck & Hidden Deal:** Reshuffle all 52 cards before every round. Deal **2 cards face down** to every Participant (including the Dealer), and place **1 face-down Junk Card** in play to start the Junk Chain.
- **Turn Order & Private Hand Check:** Action moves clockwise starting from the first active seat left of the Dealer. Each non-Dealer Player privately checks both hole cards (peeking the 1st card, then checking the 2nd) before taking their Junk turn. *(Natural Blackjacks do not reveal early—they skip their Junk turn and Hit/Stand action automatically until showdown.)*
- **Swap or Pass & Upcard:** After peeking at the Junk Card (unless **Junk-Blind**), a non-folding Player either **Swaps** the Junk Card face down with one of their two hole cards (passing the discarded card clockwise as the new Junk Card) or **Passes** it unchanged, then immediately flips **1 hole card face up** as their Upcard while leaving the other face down.
- **Dealer Junk Turn:** When the Junk Card reaches the Dealer, the Dealer secretly inspects both hole cards and the Junk Card, Swaps or Passes, flips 1 card face up as their Upcard, and sets the final Junk Card aside face down before Hit/Stand play begins.

### 2.2 Fold (`0`) & Junk-Blind
- **Optional Fold:** At the start of your Junk turn—after looking at your allowed Junk Card (unless Junk-Blind) and before swapping—an eligible Player may declare **Fold**:
  - **Bypass Scoring (`0`):** Your score does not change, and you exit the round.
  - **Junk Unchanged & Fold Info Denial:** Do not swap any Junk Card (pass it face down unchanged) and reveal none of your hole cards.
- **Junk-Blind (Deferred Fold Cost):** Any Player who folded in the previous round enters the next round **Junk-Blind**—they must resolve their Junk turn without looking at any Junk Card (they may Fold again, Swap blindly, or Pass blindly). Status clears after one Junk turn, does not stack, and never applies to the Dealer.
- **Fold Restrictions:** No consecutive fold streak cap. However, you **cannot fold** if your entering score is negative (`< 0`), if you are the **Dealer**, or if you are the **last remaining active non-Dealer Player**.

### 2.3 Pair Splits & `S17` Dealer
- **Pair Splits:** On a hand's first action, an active Player holding two equal-value cards (including different `10`-value cards like `K-10` or `Q-J`) may **Split once** into 2 hands (no resplits), receiving 1 additional face-up card per hand. In Levels 1–3, a 2-card `21` formed immediately after splitting counts as a **Blackjack** for scoring.
- **Bust-Only Split Reveal:** Hole cards remain partially hidden (Upcard + 1 downcard, plus face-up hit cards) until Bust or showdown. When splitting in Levels 1–3, all initial split base cards stay face down while newly drawn split cards are dealt face up; busting a Split hand reveals **only the split hand you busted on**, leaving your other hand hidden until played.
- **Dealer Turn (`S17`):** The Dealer flips their hole card face up and plays under **S17** (hits `16` or lower; stands on all `17`s including Soft `17`).

### 2.4 Table-Wide Competition & Level 1 Scoring
At showdown, every non-busted active hand at the table (including the Dealer; folded players excluded) competes simultaneously (**Blackjack strictly beats non-Blackjack `21`**):
- **Win:** Sole or tied highest non-busted hand at the table.
- **Loss:** Sole or **tied lowest** non-busted hand at the table (when strictly below the highest hand). *Tying for lowest still counts as a Loss (`+1`).*
- **Push:** Any non-busted hand strictly between the highest and lowest hands.

*Resolution Order: Fold (`0`) bypasses scoring completely. Otherwise resolve **Absolute (`=`)** first (setting Base Score, or keeping your previous score if none apply), then **Relative (`+/-`)**, then **Forfeits**. If Blackjack or Win applies, Push does not apply; Loss and Bust always apply.*

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Fold** | **`0`** *(Bypass)* | Exits at start of Junk turn before swapping; score unchanged, triggers Junk-Blind next round |
| **Two Blackjacks** | **`=-4`** *(Absolute)* | Both split hands make Blackjack (resets score to `-4`) |
| **Split Sweep** | **`=-3`** *(Absolute)* | Winning both hands of a standard split (resets score to `-3`) |
| **Blackjack** | **`=-2`** *(Absolute)* | Per Blackjack hand (resets score to `-2`) |
| **Win** | **`=-1`** *(Absolute)* | Per non-Blackjack winning hand (resets score to `-1`) |
| **Push** | **`=0`** *(Absolute)* | Strictly between highest and lowest non-busted hands (resets score to `0`) |
| **Loss** | **`+1`** *(Relative)* | Per non-busted hand holding the sole or **tied lowest** table total (when below highest) |
| **Bust** | **`+1`** *(Relative)* | Per hand exceeding `21` |

### 2.5 Forfeits, Threshold Tiers & Cumulative `FP`
Before a match begins, the table assigns ordered **Forfeit Tiers** with ascending positive score thresholds—for example: `Forfeit 1 (1 FP)` at `3`, `Forfeit 2 (2 FP)` at `5`, `Forfeit 3 (3 FP)` at `8`, `Forfeit 4 (4 FP)` at `10`, etc.

| Assigned Forfeit Tier | `FP` Awarded When Performed |
| :--- | :--- |
| **Forfeit 1** *(Lowest Forfeit Score, `LFS`)* | **`+1 FP`** |
| **Forfeit 2** | **`+2 FP`** |
| **Forfeit 3** | **`+3 FP`** |
| **Forfeit 4** | **`+4 FP`** |

- **Arming:** Reaching or exceeding `LFS` sets you to **Forfeit Armed**. While armed, keep playing and track the highest forfeit threshold you reach before recovering.
- **Triggering & Cumulative `FP`:** When you are Forfeit Armed and finish a round back at `0` or lower (`<= 0`), you perform the **forfeit assigned to the highest threshold you crossed** during that armed stretch, add that tier's `FP` to your cumulative **`FP` total**, and clear Armed status.
- **Example (Forfeits assigned at `3`, `5`, and `8`):**
  - If your score climbs to `4` before dropping back to `0`, you crossed the `3` threshold (`Forfeit 1`), so you perform Forfeit 1 and earn `1 FP`.
  - If instead your score climbs to `7` before falling back to `0`, you crossed the `5` threshold (`Forfeit 2`), so you perform Forfeit 2 and earn `2 FP`.
  - Your total `FP` is simply the **cumulative sum** of the `FP` values from all forfeits you have performed (e.g., doing Forfeit 2 and later Forfeit 1 gives `2 + 1 = 3 FP`).
- **Level 1 Standings Ranking:** Lowest **`Current Score + FP`** sum wins, with lower `FP` breaking ties.

---

## 3. Level 2 — 2-Card Junk Chain, Positional Exposure, Free-Play Dealer, Doubles, Quad Splits & Floor

Level 2 retains Level 1's per-round 52-card shuffle, hidden deal, **Fold (`0`)**, and **Junk-Blind** rules, while introducing positional 2-card Junk reads, Free-Play Dealer, Double Down, Quad Splits, Negative Floor & Breakthroughs, Immediate `HFS` resets, and Relative (`+/-`) scoring.

### 3.1 2-Card Junk Chain (`A` & `B`), Positional Reads & Exposure
Two face-down Junk Cards (`A` and `B`) pass clockwise starting left of the Dealer:

| Table Size | Looks at Both (`2`) Junk Cards (`A` & `B`) & Exposes 1 Upcard | Looks at `1` Junk Card (`A` or `B`) & Keeps Both Cards Secret |
| :--- | :--- | :--- |
| **2–4 max** | `BTN` (Dealer) | Everyone else |
| **5–6 max** | `BTN`, `CO` | Everyone else |
| **7–8 max** | `BTN`, `CO`, `HJ` | Everyone else |

- **Actions & Touch-Move:** Swap 1 hole card with either `A` or `B`, **Switch Both** hole cards for both `A` and `B`, **Pass** both unchanged, or **Fold (`0`)** before swapping. Under the **Touch-Move Rule**, if a 1-card-inspection seat touches the Junk Card they chose *not* to look at, they must take it (blind swap).
- **Universal Exposure Choice:** Immediately after completing their Junk action (unless folded), every seat in the 2-card-vision column chooses which of their 2 initial cards to flip face up as their Upcard. All earlier seats keep both initial cards **secret** (face down).
- **Dealer Junk Turn:** The Dealer (`BTN`) always receives a Junk turn, resolves `A`/`B`, and exposes 1 chosen Upcard before setting both final Junk Cards aside face down.
- **Action Cards & Bust Reveal:** Any card drawn afterward from **Hit**, **Split**, or **Double Down** is dealt face up. Busting reveals the busted hand immediately; busting a Split or Quad Split reveals **only that busted split hand**.

### 3.2 Free-Play Dealer & Double Down
- **Free-Play Dealer:** No S17/H17 restriction—the Dealer acts last, flips their hidden card face up, and may **Hit** or **Stand** on any total, **Split once** on equal-value initial cards (no resplits and no Quad Splits), and **Double Down** (initial hand or DAS).
- **Dealer No-BJ Win:** If the Dealer finishes with the sole or tied highest total without Blackjack and **no active standard Player busts**, the Dealer scores **`Dealer No-BJ Win (-2)`**, and every active Player who did not tie the Dealer for highest receives **`Lose to No-BJ Dealer (+2)`**.
- **Double Down:** Available to any Participant on an initial 2-card hand or immediately after a standard Split (DAS); unavailable on Quad Splits. Draws 1 card face up and features an **Asymmetric Loss Shield**: winning scores **`-2`** (`2×`), a doubled Push stays **`+0`**, and **Loss or Bust is shielded at `+1`** (only `1×` damage instead of `+2`).

### 3.3 Mandatory Quad Splits
- **Trigger:** If a Player holds **4 cards of the same rank** or **2 pairs** across their hand(s), they **must** perform a **Quad Split** into 4 separate hands.
- **Deal & Ordering:** The Dealer deals 1 card face down to each of the 4 hands; the Player assigns them as Hand 1–4 before playing.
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

### 3.4 Immediate `HFS`, Standard Floor (`-3`) & Breakthroughs
- **Immediate Highest Forfeit (`HFS`):** In Levels 2–3, the highest assigned forfeit threshold acts as `HFS`. Reaching or exceeding `HFS` immediately triggers that top forfeit tier at the end of the round, adds its tier `FP` to your cumulative total, clears Armed status, and **resets your score directly to `0`**.
- **Standard Floor (`-3`):** Limits how negative your score can go without a Breakthrough (`-3` cap, never prevents scores from rising higher).
- **Breakthroughs & Split Sweeps:** Winning both hands of a standard 2-hand split awards **`Split Sweep (=-3)`**, resetting your score directly to `-3` (or maintaining any deeper active Temporary Floor). Earning **Two Blackjacks (`=-4`)**, **True Sweep (`=-5`)**, **Apex (`=-7`)**, or **God (`=-8`)** bypasses `-3` and triggers a **Breakthrough**, locking in a deeper **Temporary Floor** equal to the negative score just reached until your score rises mathematically to or above `-3` (`>= -3`).

### 3.5 Complete Level 2 Scoring Table & Standings
*Resolution Order: Fold (`0`) bypasses scoring. Otherwise resolve **Absolute (`=`)**, then **Relative (`+/-`)**, then **Floor Clamp**, then **Forfeits & HFS**.*

| Category | Outcome | Operator | Notes |
| :--- | :--- | :--- | :--- |
| **Bypass** | **Fold** | **`0`** | No score change; exits round; triggers Junk-Blind next round |
| **Absolute (`=`)** | **Quad Split** | `=(L - W)` / `=-5` / `=-7` / `=-8` / Freefall | Sets Base Score (`True Sweep`/`Apex`/`God` trigger Breakthrough) |
| **Absolute (`=`)** | **Two Blackjacks** | **`=-4`** *(Breakthrough)* | Flat `-4` + Breakthrough regardless of other Blackjacks |
| **Absolute (`=`)** | **Split Sweep** | **`=-3`** | Winning both hands of a standard 2-hand split (non-Overbook; maintains deeper Temp Floor) |
| **Relative (`+/-`)** | **Sole Blackjack** | **`-3`** | Highest BJ tier if Two Blackjacks did not apply; only BJ at table |
| **Relative (`+/-`)** | **Blackjack** | **`-2`** | Blackjack when another Participant also holds Blackjack |
| **Relative (`+/-`)** | **Dealer No-BJ Win** | **`-2`** | Dealer holds sole/tied highest without BJ and no standard Player busted |
| **Relative (`+/-`)** | **Double Win (`2× Win`) / Win** | **`-2`** / **`-1`** | Per doubled (`-2`) or standard (`-1`) winning hand |
| **Relative (`+/-`)** | **Push** | **`+0`** | Neutral base outcome (no change to Base Score) |
| **Relative (`+/-`)** | **Double Bust (`2× Bust`) / Bust** | **`+1`** / **`+1`** | Shielded: doubled bust incurs only `+1` penalty (same as standard `+1`) |
| **Relative (`+/-`)** | **Lose to No-BJ Dealer** | **`+2`** | Non-busted Player fails to tie a `Dealer No-BJ Win` |
| **Relative (`+/-`)** | **Double Loss (`2× Loss`) / Loss** | **`+1`** / **`+1`** | Shielded: doubled loss incurs only `+1` penalty (same as standard `+1`) |
| **Limits & Forfeits** | **Floor / Armed / HFS** | Clamp / `=0` + tier `FP` | Clamp to `-3` (or Temp Floor); hitting `HFS` resets to `0` & awards tier `FP` |

- **Standings Ranking:** Lowest cumulative **`FP` first**, then lowest **Current Score** as the tiebreaker.

---

## 4. Level 3 — Presses, Overbooking & Table Curses

Level 3 retains **all Level 2 rules** (Splits, Split Sweep, Quad Splits, Forfeits, `-3` Floor & Breakthroughs, 2-card Junk Chain, Positional reads/exposure, Free-Play Dealer, and `FP`-first ranking) except where explicitly overridden below.

### 4.1 The Press (Voluntary Stakes)
- **Turn Order (`Press → Junk Chain`):** Action proceeds seat-by-seat clockwise from left of the Dealer (with the Dealer acting last). On each seat's turn, they declare **Press** or **No Press** and then immediately resolve their **Junk Chain** before passing clockwise.
- **Timing:** At the start of your turn, peek only at your **1st hole card**—before looking at your 2nd card or inspecting Junk Cards—to declare Press or No Press.
- **Effect:** Declaring **Press** doubles all **Relative (`+/-`)** score modifiers for that round (e.g., standard Loss `+1` becomes `+2`, a shielded doubled loss `+1` becomes `+2`, a doubled Win `-2` becomes `-4`, a standard Win `-1` becomes `-2`).
- **Restrictions:**
  - You **cannot Press** if your current score is at or below the Standard Floor (`-3`).
  - **Absolute (`=`)** modifiers (Quad Splits, `Two Blackjacks =-4`, `Split Sweep =-3`), **Overbooking (`+1`)**, **Table Curses**, and neutral `Push (+0)` are **not** doubled by Press.
  - If a Player Folds, their Press declaration is voided.
- **The Dealer:** The Dealer (`BTN`) declares Press last—after all Players finish their Press and Junk turns—immediately before the Dealer's own Junk Chain turn.

### 4.2 Overbooking (Universal Split)
- **Mechanic:** During a Player's Hit/Stand turn, if they hold **unequal-value** initial cards, they may declare **Overbook** to split them into 2 separate hands. *(Equal-value cards—including different `10`-value cards like `K-10` or `Q-J`—use a standard free Split instead.)*
- **Cost & Effect:** The Player immediately incurs a **`+1`** penalty, receives a 2nd face-up card on each split card, and plays two independent 2-card hands (`Hand A` and `Hand B`).
- **Hand Limits:** Overbooking starts you with `2` hands. You cannot manually split these hands further. If your Overbook triggers a forced **Quad Split** (**3.3**), you must Quad Split.
- **Blackjacks & Sweeps:** A 2-card `21` on an Overbook hand counts as a normal Blackjack (`-2` or `-3` Sole). **Two Blackjacks (`=-4`)** and **Split Sweep (`=-3`)** are strictly limited to standard pair splits and cannot be achieved via Overbooking.
- **The Dealer:** The Dealer **cannot** Overbook.

### 4.3 The Table Curse (Dynamic Round Modifier)
- **Setup & Rule Marker:** Before dealing begins, flip the top card of the deck face up in the center of the table as the **Curse Card**, then shuffle it back into the deck before dealing. *(In single-deck physical play, leave the Curse Card face up as a reminder and use a spare proxy card so the active deck stays 52 cards.)*
- **Curse Categories:** The Suit selects the Curse type, and the Rank dictates the target rank when applicable:

| Suit | Effect Category | Example *(If Curse Card is a `7`)* |
| :--- | :--- | :--- |
| **`♠` Spades** | **Rank Penalty** | Any `7` held in a final hand costs `+1` score. |
| **`♥` Hearts** | **Rank Bonus** | Any `7` held in a final hand grants `-1` score. |
| **`♦` Diamonds** | **Suit Penalty** | Any `♦` held in a final hand costs `+1` score. |
| **`♣` Clubs** | **Table Rule** | If you Push this round, it costs `+1` instead of `+0`. |

- **Application & Floor Protection:** Curses apply to the final cards in a Participant's hand(s) at the end of the round after standard scoring, Press, and Overbooking. Curse bonuses cannot push a score below your active Floor (`-3` or Temporary Floor).
- **Card Values Unchanged:** Curses never change card values for hitting, standing, busting, or Blackjacks (an Ace Curse still counts as `11`/`1`; it only adjusts end-of-round score).

### 4.4 Level 3 Resolution Order & Additions
*Level 3 uses the exact Level 2 scoring values in **3.5**—except Overbook `2× BJ` uses standard Blackjack (`-2` per BJ) instead of `Two Blackjacks (=-4)`—resolved top-to-bottom in the order listed below:*

| Category | Modifier / Check | Effect |
| :--- | :--- | :--- |
| **Bypass** | **Fold (`0`)** | No score change; exits round; voids Press; triggers Junk-Blind next round |
| **Absolute (`=`)** | **Quad Split**, **Two Blackjacks**, or **Split Sweep** *(non-Overbook only)* | Establishes Base Score (or carries previous score) |
| **Relative (`+/-`)** | **Level 2 BJ / Win / Push / Bust / Loss outcomes** | Sums all Relative modifiers *(Overbook `2× BJ` scores `-2` per BJ here)* |
| **Press** | **Press Declared** | Doubles Relative (`+/-`) sum only (Double Win `-2 → -4`, shielded Double Loss/Bust `+1 → +2`) |
| **Overbooking** | **Overbook Declared** | Adds flat **`+1`** penalty for non-Dealer Players; ineligible for `=-4` or `=-3` sweeps |
| **Table Curse** | **`♠` / `♥` / `♦` / `♣`** | Applies `+1` per cursed rank (`♠`), `-1` per bonus rank (`♥`), `+1` per `♦`, or `+1` on Push (`♣`) |
| **Negative Limit** | **Floor / Breakthrough Clamp** | Clamps to `-3` (or deeper Temporary Floor) unless a Breakthrough triggered |
| **Forfeits** | **Armed / HFS / Tier `FP` Check** | Updates Armed status, resets `HFS` to `0`, and adds triggered tier's `FP` cumulatively |

---

## 5. Live Session End Formats

Before starting a match, tables typically agree on one way to finish:
- **Orbits:** Fixed number of full Dealer button rotations around the table (e.g., `3` orbits).
- **Rounds:** Exact number of hands played (e.g., `3 × number of players`).
- **Forfeit-out *(Levels 1–3)*:** Ends as soon as any Participant completes an agreed number of forfeits.
- **FP-out *(Levels 1–3)*:** Ends as soon as any Participant reaches a set cumulative `FP` total.
- **Last Standing *(Levels 1–3)*:** Tables pick an elimination rule (**Forfeit-out** after completing an agreed number of forfeits, or **FP-out** upon reaching a set cumulative `FP` total). Eliminated Participants sit out subsequent rounds, and play continues until remaining active seats drop to an agreed target (usually `1`, never exceeding starting table size). Survivors rank ahead of eliminated players (and later eliminations rank ahead of earlier ones).
- **Open Table:** Play until the table agrees to stop and compare final standings.

---

## 6. Scoring Operators & Resolution Protocol

Every outcome across all levels uses one of three operator types:

| Operator | Type | Behavior | Example |
| :--- | :--- | :--- | :--- |
| **`0`** | **Bypass** | Exits the hand before action; score does not change | `Fold (0)` in Levels 1–3 |
| **`=`** | **Absolute** | Sets Base Score directly, overwriting previous score | `Blackjack =-2`, `Split Sweep =-3`, `Two Blackjacks =-4`, `True Sweep =-5` |
| **`+/-`** | **Relative** | Added to or subtracted from your current Base Score | `Win -1`, `Push +0`, `Loss +1`, `Bust +1` |

Resolution follows a strict order each round:
1. **Bypass:** `Fold (0)` skips all scoring and queues Junk-Blind next round.
2. **Absolute (`=`):** Establishes your new Base Score. If no absolute outcome applies, your entering score carries forward as the Base Score.
3. **Relative (`+/-`):** Sums hand outcomes (`Win -1`, `Loss +1`, `Bust +1`, doubled outcomes).
4. **Press Multiplier:** Doubles the Relative sum only (never doubles Absolute, Overbooking, or Table Curses).
5. **Overbooking / Curses:** Applies flat `+1` Overbooking fee and table rank/suit curse adjustments.
6. **Floor Clamping:** Clamps negative scores to `-3` (or deeper active Temporary Floor).
7. **Forfeits & HFS:** Checks Armed status, clears if `<= 0`, awards cumulative `FP`, or resets to `0` on `HFS`.

---

## 7. Quick Reference: Changes by Level

| Level | Only What Changes from the Previous Level |
| :--- | :--- |
| **Level 0** *(Baseline)* | • Fresh 52-card deck shuffled every round<br />• Face-up 2-card deal to Players (`1 up + 1 down` to Dealer)<br />• Hit / Stand only (no Splits, Doubles, Folds, or Forfeits)<br />• **S17** Dealer (stands on Soft `17`)<br />• Head-to-head vs. Dealer (`BJ =-1`, `Win/Tie =0`, `Loss/Bust +1`)<br />• Ranked by lowest **Current Score** |
| **Level 1** *(+Junk, Splits & Forfeits)* | • All initial hands dealt **face down**<br />• **1-card Junk Chain** + flip **1 Upcard** (`Swap` or `Pass`)<br />• **Fold (`0`)** at start of Junk turn + **Junk-Blind** carryover next round<br />• **Pair Splits** on equal-value cards (including different `10`s), once per hand, bust-only reveal<br />• **Table-wide competition:** sole/tied highest wins `=-1`, sole or **tied lowest** loses `+1`, middle pushes `=0`, BJ `=-2`<br />• **Split Sweep (`=-3`):** Winning both split hands sets score to `-3`<br />• **Forfeits & Tier `FP`:** Crossing `LFS` arms a forfeit; returning to `<= 0` performs the highest threshold crossed and adds that tier's `FP` (`1, 2, 3...`) cumulatively<br />• Ranked by lowest **`Score + FP`** (lower `FP` breaks ties) |
| **Level 2** *(+2-Card Junk, Free-Play Dealer, Doubles & Quads)* | • **2-card Junk Chain (`A` & `B`)** with **Switch Both** and **Touch-Move** rules<br />• **Positional 1 vs. 2-card Junk sight & matching Upcard exposure** (`BTN` at 2–4; `BTN, CO` at 5–6; `BTN, CO, HJ` at 7–8; all earlier seats secret)<br />• **Free-Play Dealer:** no S17, may Split once & Double Down, adds `Dealer No-BJ Win (-2)` / `Lose to No-BJ Dealer (+2)`<br />• **Double Down** with **Asymmetric Loss Shield** (Win `-2`, Loss/Bust shielded at `+1`; initial 2 cards or DAS)<br />• **Split Sweep (`=-3`)** for winning both split hands<br />• **Mandatory Quad Splits** (`4-of-a-kind` or `2 pairs` vs. Dealer: `True Sweep =-5`, `Apex =-7`, `God =-8`, `Freefall`, `=L-W`)<br />• Standard scoring shifts to **Relative (`+/-`)**: `Push +0`, `Win -1`, `Loss/Bust +1`, `Sole BJ -3`, `BJ -2`, `Two Blackjacks =-4`<br />• **`-3` Negative Floor Limit & Breakthroughs**, plus immediate **`HFS` reset to `0`**<br />• Ranked by lowest **`FP` first**, then lowest **Current Score** |
| **Level 3** *(+Press, Overbooking & Table Curses)* | • **Table Curse:** top card flipped pre-deal and shuffled back in (`♠` Rank `+1`, `♥` Rank `-1`, `♦` Suit `+1`, `♣` Push `+1`)<br />• **The Press:** per-seat **`Press → Junk Chain`** turn off Card 1 (Dealer last); doubles Relative (`+/-`) modifiers (blocked at `<= -3`, voided on Fold; doubles shielded Double Loss/Bust from `+1` to `+2`)<br />• **Overbooking:** non-Dealer Players with unequal-value cards may pay `+1` to split into two 2-card hands (no manual resplit unless forced Quad Split; ineligible for `Two Blackjacks =-4` or `Split Sweep =-3`) |

---

## 8. Game Variants

Looking for rules and solved strategies for **Torture 31** or **Torture Freebet**? See the dedicated [Game Variants](/docs/variants) guide.
