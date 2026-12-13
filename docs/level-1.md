---
title: "Level 1 — 1-Card Junk, Splits & Forfeits"
description: "Complete standalone rules for Torture Blackjack Level 1: hidden dealing, 1-card Junk Chain, Fold & Junk-Blind, Pair Splits, table-wide scoring, and Forfeits."
---

# Level 1 — Hidden Deal, 1-Card Junk, Splits & Forfeits

Level 1 introduces secret two-card hands, the **1-card Junk Chain**, **Fold (`0`)** with **Junk-Blind**, **Pair Splits**, simultaneous **table-wide competition**, and **Forfeit Tiers (`FP`)**.

*Other Guides: [Master Rulebook](/docs/torture-blackjack-rules) · [Level 0](/docs/level-0) · [Level 2](/docs/level-2) · [Level 3](/docs/level-3) · [Definitions](/docs/definitions) · [Strategy Guide](/docs/strategy)*

---

## 1. How the Dealer Deals

- **Starting Setup & Shuffle:** Everyone starts at `0`. Shuffle a **fresh 52-card deck before every round**, and rotate the Dealer button (`D`) clockwise one seat after every round.
- **Dealing Layout:** In Level 1, the Dealer may deal cards in **any layout they want** (horizontal line, pile, ladder, or any custom arrangement), provided that separate split hands are **clearly differentiated** on the felt.
- **Hidden Deal & Junk Card:** Deal **2 cards face down** to every Participant (including the Dealer), then deal **1 face-down Junk Card** to the left of the Dealer to start the Junk Chain.
- **Private Check & Junk Rotation:** Action moves clockwise starting from the first active seat left of the Dealer. Each non-Dealer Player privately checks both hole cards (peeking Card 1, then Card 2) before taking their Junk turn. *(Natural Blackjacks do not reveal early—they skip their Junk turn and Hit/Stand action automatically until showdown.)*
- **Swap or Pass & Upcard:** After peeking at the Junk Card (unless **Junk-Blind**), a non-folding Player either **Swaps** the Junk Card face down with one of their two hole cards (passing the discarded card clockwise as the new Junk Card) or **Passes** it unchanged, then immediately flips **1 hole card face up** as their Upcard while leaving the other face down.
- **Dealer Junk Turn:** When the Junk Card reaches the Dealer, the Dealer secretly inspects both hole cards and the Junk Card, Swaps or Passes, flips 1 card face up as their Upcard, and sets the final Junk Card aside face down before Hit/Stand play begins.

---

## 2. Fold (`0`) & Junk-Blind

- **Optional Fold:** At the start of your Junk turn—after looking at the Junk Card (unless Junk-Blind) and before swapping—an eligible Player may declare **Fold**:
  - **Bypass Scoring (`0`):** Your score does not change, and you exit the round.
  - **Junk Unchanged & Info Denial:** Do not swap the Junk Card (pass it face down unchanged) and reveal none of your hole cards.
- **Junk-Blind (Deferred Fold Cost):** Any Player who folded in the previous round enters the next round **Junk-Blind**—they must resolve their Junk turn without looking at the Junk Card (they may Fold again, Swap blindly, or Pass blindly). Status clears after one completed non-Dealer Junk turn, does not stack, and never applies to the Dealer (if you become the Dealer next round, **Junk-Blind** carries past your Dealer turn until your next non-Dealer turn).
- **Fold Restrictions:** No consecutive fold streak cap. However, you **cannot fold** if your entering score is negative (`< 0`), if you are the **Dealer**, or if you are the **last remaining active non-Dealer Player**.

---

## 3. Pair Splits & `S17` Dealer

- **Pair Splits:** On a hand's first action, an active Player holding two equal-value cards (including different `10`-value cards like `K-10` or `Q-J`) may **Split once** into 2 hands (no resplits). A 2-card `21` formed immediately after splitting counts as a **Blackjack** for scoring.
- **Split Card Visibility & Bust-Only Reveal:** Unsplit hole cards stay partially hidden (Upcard + 1 downcard, plus face-up hit cards) until Bust or showdown. When splitting, you must **show both initial cards face up**; the **2nd card** completing each split hand is dealt **face down**; the **1st hit** on each split hand is dealt **face down**; and **each additional hit** (2nd hit+) is dealt **face up**. Busting a Split hand reveals **only the split hand you busted on**, leaving your other hand hidden until played.
- **Dealer Turn (`S17`):** After all Players finish Hit/Stand play, the Dealer flips their hole card face up and plays strictly under **S17** (must **Hit** on `16` or lower; must **Stand** on all `17`s including Soft `17`).

---

## 4. Table-Wide Competition & Scoring

At showdown, every non-busted active hand at the table (including the Dealer; folded players excluded) competes simultaneously (**Blackjack strictly beats non-Blackjack `21`**):

- **Win:** Sole or tied highest non-busted hand at the table.
- **Loss:** Any non-busted hand strictly below the highest hand that is **less than or equal to every other participant's non-busted hands**. *Tying another participant for lowest still counts as a Loss (`+1`), and when splitting, your own lower split hand never shields another split hand from taking a Loss.*
- **Push:** Any non-busted hand strictly between the highest hand and another participant's strictly lower hand.

*Resolution Order: Fold (`0`) bypasses scoring completely. Otherwise resolve **Absolute (`=`)** first (setting Base Score, or keeping your previous score if none apply), then **Relative (`+/-`)**, then **Forfeits**. When holding any Blackjack or Win, your Absolute Base Score is established multiplicatively as `= -(2 × # of Blackjacks) − (1 × # of Wins)` (unless a clean 2-hand Split Sweep scores `=-3` with `< 2` BJs). `Push (=0)` only applies if you hold 0 Blackjacks and 0 Wins. `Loss (+1)` and `Bust (+1)` always add on top of your Base Score.*

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Fold** | **`0`** *(Bypass)* | Exits at start of Junk turn before swapping; score unchanged, triggers Junk-Blind next round |
| **Blackjack** | **`=-2`** *(Absolute)* | Multiplicative Base Score: `= -(2 × # of Blackjacks)`. Resets score to `-2` per Blackjack hand (e.g., `1 BJ = -2`, or `2 BJs = -4` if both split hands make Blackjack) |
| **Split Sweep** | **`=-3`** *(Absolute)* | Winning both hands of a standard 2-hand split with `< 2` Blackjacks (resets Base Score directly to `-3`) |
| **Win** | **`=-1`** *(Absolute)* | Multiplicative Base Score: `= -(1 × # of Wins)`. Resets score to `-1` per non-Blackjack winning hand (e.g., `1 Win = -1`, `2 Wins = -2`, or combines with Blackjack as `= -(2 × #BJs) − (1 × #Wins)`, e.g., `1 BJ + 1 Win = -3`) |
| **Push** | **`=0`** *(Absolute)* | Strictly between highest and lowest non-busted hands with `0` BJs and `0` Wins (resets score to `0`) |
| **Loss** | **`+1`** *(Relative)* | Per non-busted hand below highest and `<=` every other participant's live hands *(added after Base Score; e.g., `1 BJ + 1 Loss = -2 + 1 = -1`; own split hands never shield each other)* |
| **Bust** | **`+1`** *(Relative)* | Per hand exceeding `21` *(added after Base Score; e.g., `1 Win + 1 Bust = -1 + 1 = 0`)* |

---

## 5. Forfeits, Threshold Tiers & Cumulative `FP`

Before a match begins, the table assigns ordered **Forfeit Tiers** with ascending positive score thresholds—for example: `Forfeit 1 (1 FP)` at `3`, `Forfeit 2 (2 FP)` at `5`, `Forfeit 3 (3 FP)` at `8`, `Forfeit 4 (4 FP)` at `10`, etc.

| Assigned Forfeit Tier | `FP` Awarded When Performed |
| :--- | :--- |
| **Forfeit 1** *(Lowest Forfeit Score, `LFS`)* | **`+1 FP`** |
| **Forfeit 2** | **`+2 FP`** |
| **Forfeit 3** | **`+3 FP`** |
| **Forfeit 4** | **`+4 FP`** |

- **Arming:** Reaching or exceeding `LFS` sets you to **Forfeit Armed**. While armed, keep playing and track the highest forfeit threshold you reach before recovering.
- **Triggering & Cumulative `FP`:** When you are Forfeit Armed and finish a round back at `0` or lower (`<= 0`), you perform the **forfeit assigned to the highest threshold you crossed** during that armed stretch, add that tier's `FP` to your cumulative **`FP` total**, and clear Armed status.
- **Example (Forfeits at `3`, `5`, `8`):** Climbing to `4` then dropping back to `0` triggers Forfeit 1 (`+1 FP`); climbing to `7` then dropping to `0` triggers Forfeit 2 (`+2 FP`). Cumulative `FP` sums all completed forfeits (`2 + 1 = 3 FP`).
- **Standings Ranking:** Lowest **`Current Score + FP`** sum wins, with lower `FP` breaking ties.

---

## 6. Live Session End Formats

- **Orbits / Rounds / Open Table:** Agreed round count, Dealer rotations, or stop point.
- **Forfeit-out / FP-out:** Ends when any Participant completes a set number of forfeits or reaches a target `FP` total.
- **Last Standing:** Eliminated players sit out once reaching the Forfeit-out or `FP`-out limit until the agreed survivor count remains (survivors rank ahead of eliminated seats).
