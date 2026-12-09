---
title: "Level 2 — Doubles, 2-Card Junk Chain & Quad Splits"
description: "Complete rules for Level 2: per-round shuffle, 2-card Junk Chain with positional reads and upcard exposure, Free-Play Dealer, Double Down, Quad Splits, -3 Floor, Breakthroughs, and strategy notes."
---

# Level 2 — Doubles, 2-Card Junk Chain, Quad Splits & Breakthroughs

**Level 2** is the full-strategy Torture Blackjack format. It upgrades the Junk Chain to **2 cards (`A` and `B`)** governed by table position, ties extra Junk sight to upcard exposure, grants the **Dealer (`D`) Free Play**, adds **Double Down** and mandatory **Quad Splits**, introduces the **`-3` Negative Floor Limit** and **Breakthroughs**, and shifts standard outcomes to **Relative (`+/-`)** scoring with **`FP`-first rankings**.

---

## 1. Per-Round Shuffle & Turn Flow

- **Fresh 52-Card Deck Each Round:** Like Level 1, Level 2 shuffles a **fresh 52-card deck at the start of every round** (no cross-round shoe counting).
- **Hidden Deal:** Every Participant receives **2 cards face down**.
- **Integrated Hand Check & Fold (`0`):**
  1. Moving clockwise from left of `D`, each non-Dealer Player privately checks their 1st card and **Sees 2nd Card** before beginning their Junk turn.
  2. At the start of their Junk turn (after seeing their allowed Junk Card(s), unless **Junk-Blind**, and **before swapping**), an eligible Player may **Fold (`F`)** for **`0` score change**:
     - Bypasses scoring completely, exits the round, leaves both Junk Cards unchanged, and reveals **no** cards (**Fold Info Denial**).
     - Applies **Junk-Blind** next round (take one Junk turn without inspecting `A` or `B`; does not stack; never applies to `D`).
     - Still blocked if current score `< 0`, if you are `D`, or if you are the last remaining active non-Dealer Player. No consecutive fold streak cap.

---

## 2. The 2-Card Junk Chain, Positional Reads & Hand Exposure

Two face-down Junk Cards (**`A`** and **`B`**) travel clockwise around the table starting left of `D`:

### Junk Inspection Budget by Position & Table Size
Unless **Junk-Blind**, how many Junk Cards you may inspect depends strictly on your seat relative to `D` (`BTN`):

| Table Size | Sees Both (`2`) Junk Cards (`A` & `B`) | Sees Only `1` Junk Card (`A` or `B`) |
| :--- | :--- | :--- |
| **2–4 max** | `BTN` (`D`) | Everyone else |
| **5–6 max** | `BTN`, `CO` | Everyone else |
| **7–8 max** | `BTN`, `CO`, `HJ` | Everyone else |

### Actions & Touch-Move Rule
- Any active seat may always:
  - **Swap 1 Card:** `A <-> 1` (`[1]`), `A <-> 2` (`[2]`), `B <-> 1` (`[3]`), or `B <-> 2` (`[4]`)
  - **Switch Both (`[B]`):** Swap both `A` and `B` with your two hole cards
  - **Pass (`Space`):** Pass both Junk Cards unchanged
- **Touch-Move Rule:** If a 1-card-inspection seat chooses to interact with the Junk Card they chose *not* to look at, they are committed to taking it (blind swap).

### Universal Exposure Choice & Positional Upcards
After completing their Junk action (unless they folded), **only the seats with 2-card Junk vision** must expose **1 Upcard**:

- **2–4 max:** `BTN` (`D`)
- **5–6 max:** `BTN`, `CO`
- **7–8 max:** `BTN`, `CO`, `HJ`

Every exposing seat **chooses which of their two cards (`Card 1` or `Card 2`) to flip face up** immediately after their Junk action. All other seats (`LJ`, `UTG`, `-1`, `-2`, `-3`, plus `CO` at 2–4 max and `HJ` at 3–6 max) keep both initial hole cards **secret**.

- **Dealer Junk Turn:** The Dealer (`BTN` / `D`) **always receives a Junk turn** (never skipped), resolves `A`/`B`, and chooses `Card 1` or `Card 2` as their Upcard. Afterward, both final Junk Cards are set aside face down and Hit/Stand turns begin.
- **Action Cards & Bust Reveals:** Any card dealt later from a **Hit**, **Split**, or **Double Down** is dealt **face up** (initial secret hole cards remain hidden underneath). Busting reveals the busted hand immediately; busting a **Split** (or **Quad Split**) reveals **only the busted split hand**, not all split hands.

---

## 3. Free-Play Dealer (`D`)

In Level 2, the Dealer (`BTN` / `D`) is a full strategic Participant rather than a house automaton:

- **No H17 / S17 Rule:** `D` may Hit or Stand on **any total**.
- **Acts Last:** `D` flips their hidden card face up after all active Players finish.
- **Full Toolkit (No Quad Splits):** `D` may **Hit**, **Stand**, **Split once** on equal-value initial cards (no resplits and no Quad Splits), and **Double Down** (including immediately after splitting).
- **Dealer No-BJ Win:** If the Dealer finishes with the sole or tied highest hand **without** holding a Blackjack and **no active standard Player busts**, the Dealer scores **`Dealer No-BJ Win (-2)`**, and every active Player who did not tie the Dealer for highest receives **`Lose to No-BJ Dealer (+2)`**.

---

## 4. Double Down

- **Eligibility:** Any active Participant may **Double Down (`D`)** on their initial 2-card hand or immediately after a standard Split (**Double After Split / DAS**).
- **Effect:** Draws **exactly 1** card face up and doubles the hand's Win (`-2`), Loss (`+2`), or Bust (`+2`) points. A doubled hand that **Pushes** scores **`+0`** (neutral).
- **Restriction:** You **cannot** Double Down on hands created by a **Quad Split**.

---

## 5. Mandatory Quad Splits

- **Trigger:** If a Player holds **4 cards of the same rank** or **2 pairs** across their hand(s), they **must** perform a **Quad Split** into 4 separate hands.
- **Deal & Ordering:** `D` deals 1 card face down to each of the 4 hands; the Player orders them as Hand 1–4 before playing.
- **Dealer-Only Comparison:** Quad Split hands compete **strictly against the Dealer**, not other Players:
  - *Vs. 1 Dealer Hand:* Higher total = **Win**, equal = **Push**, lower or bust = **Loss**.
  - *Vs. Split Dealer (2 Hands):*
    - **Win:** Beats at least 1 Dealer hand and loses to neither (`2W` or `1W + 1P`).
    - **Loss:** Busts, or loses to at least 1 Dealer hand and beats neither (`2L` or `1L + 1P`).
    - **Push:** `1W + 1L` or `2P`.
- **Quad Split Scoring (`Absolute =`, written `W-P-L`):**
  - **True Sweep (`4-0-0`):** **`=-5`** *(Breakthrough)*
    - All four hands are `21` $\rightarrow$ **Apex (`=-7`)** *(Breakthrough)*
    - All four hands are Blackjacks $\rightarrow$ **God (`=-8`)** *(Breakthrough)*
    *(Apex and God still count even if the Dealer also has Blackjack.)*
  - **Freefall (`0-0-4`):** **`=max(LFS, previous score + 3)`**
  - **All Other Records:** **`=(# of Losses) - (# of Wins)`**

---

## 6. Negative Floor (`-3`) & Breakthroughs

- **Standard Floor (`-3`):** Limits how deep below zero your score can drop—**not** a protective minimum against rising scores.
- **Breakthroughs:** Earning **Two Blackjacks (`=-4`)**, **True Sweep (`=-5`)**, **Apex (`=-7`)**, or **God (`=-8`)** bypasses `-3` and sets a deeper **Temporary Floor** equal to the score just reached.
- **Clearing:** Your Temporary Floor stays active until your score reaches or rises mathematically above `-3` (`>= -3`), at which point your limit returns to `-3`.

---

## 7. Complete Level 2 Scoring Table

*Resolution Order: **Fold (`0`)** bypasses scoring. Otherwise resolve **Absolute (`=`)** first, then **Relative (`+/-`)**, then **Floor Limit** and **Forfeit / HFS Checks**.*

| Step | Outcome | Operator | Notes |
| :--- | :--- | :--- | :--- |
| **Bypass** | **Fold** | **`0`** | No score change; exits round; triggers Junk-Blind next round |
| **1. Absolute (`=`)** | **Quad Split** | `=(L - W)` / `=-5` / `=-7` / `=-8` / Freefall | Sets Base Score directly (`True Sweep`/`Apex`/`God` trigger Breakthrough) |
| **1. Absolute (`=`)** | **Two Blackjacks** | **`=-4`** *(Breakthrough)* | Flat `-4` + Breakthrough regardless of whether anyone else has Blackjack |
| **2. Relative (`+/-`)** | **Sole Blackjack** | **`-3`** | Pick highest BJ tier if Two Blackjacks did not apply; only Blackjack at table |
| **2. Relative (`+/-`)** | **Blackjack** | **`-2`** | Blackjack when another Participant also holds Blackjack |
| **2. Relative (`+/-`)** | **Dealer No-BJ Win** | **`-2`** | Dealer holds sole/tied highest without BJ and no standard Player busted |
| **2. Relative (`+/-`)** | **Double Win (`2× Win`)** | **`-2`** | Per doubled winning hand |
| **2. Relative (`+/-`)** | **Win** | **`-1`** | Per standard winning hand |
| **2. Relative (`+/-`)** | **Push** | **`+0`** | Per pushed hand (neutral, no change to Base Score) |
| **2. Relative (`+/-`)** | **Double Push (`2× Push`)** | **`+0`** | Per doubled pushed hand (neutral, no change to Base Score) |
| **2. Relative (`+/-`)** | **Double Bust (`2× Bust`)** | **`+2`** | Per doubled busted hand |
| **2. Relative (`+/-`)** | **Bust** | **`+1`** | Per standard busted hand |
| **2. Relative (`+/-`)** | **Lose to No-BJ Dealer** | **`+2`** | Non-busted Player fails to tie a `Dealer No-BJ Win` |
| **2. Relative (`+/-`)** | **Double Loss (`2× Loss`)** | **`+2`** | Per doubled losing hand |
| **2. Relative (`+/-`)** | **Loss** | **`+1`** | Per standard losing hand |
| **3. Limits & Forfeits** | **Floor / Armed / HFS** | Clamp / `=0` + `FP` | Clamp to `-3` (or Temp Floor); hitting `HFS` resets to `0` & awards cumulative `FP` |

> **Level 2 Standings Ranking:** Participants are ranked by lowest **Forfeit Points (`FP`)** first, with lowest **Current Score** as the tiebreaker (no sum).

---

## 8. Designer's Strategy Notes

- **Positive-Score Aggression:** When your score is positive, standing on `17–18` is usually losing: a Push (`+0`) stalls you at a bad positive score, Loss and Bust both cost `+1`, and you risk creeping toward `LFS`/`HFS`. Positive-score players should often Hit `17–18` to chase table-high, accepting bust risk at no extra scoring penalty over a likely loss. When negative, invert and Stand on `17–18` to lock in protection.
- **Mid-Total Doubling:** Doubling on `12–14` can be profitable in Level 2 because the 2-card Junk Chain pulls 10s and Aces out of the single-round deck (reducing bust odds within that round) and scoring is table-relative—you need table-high, not `21`.
- **The Position Gradient:** Early seats (`-3` through `LJ`) get 1-card Junk reads but stay completely unreadable behind secret hole cards. Late seats (`HJ` at 7–8 max, `CO` at 5–8 max, and `D`) gain 2-card Junk reads in exchange for exposing 1 chosen upcard—keeping positional balance intact.
