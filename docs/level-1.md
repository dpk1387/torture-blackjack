---
title: "Level 1 — Splits, Forfeits & Junk Chain"
description: "Complete rules for Level 1: per-round deck shuffle, 1-card Junk Chain, integrated Fold and Junk-Blind, pair splits, H17 Dealer, table-wide competition, and Score + FP ranking."
---

# Level 1 — Splits, Forfeits & The Junk Chain

**Level 1** transforms Torture Blackjack into a multi-way table battle. Everyone starts face down, shapes their hand through a **1-card Junk Chain**, can **Fold (`0`)** at the cost of **Junk-Blind** next round, can **Split** pairs, competes across the whole table, and faces **Forfeit** thresholds.

---

## 1. Per-Round Shuffle & Hidden Deal

- **Fresh Deck Every Round:** Level 1 reshuffles a **fresh 52-card deck at the start of every round** (no persistent shoe across rounds). Any reads you make from seen cards apply within that round only.
- **Face-Down Deal:** Every Participant—including the Dealer (`D`)—receives **2 cards face down**.
- **Initial Junk Card:** One face-down **Junk Card** enters play to start the Junk Chain.

---

## 2. Integrated Turn Flow, Fold & Junk-Blind

Action proceeds clockwise starting from the first active seat left of the Dealer (`D`). Each Player completes their hand inspection and Junk Chain decision before play passes clockwise:

1. **Peek & See 2nd Card:**
   When action reaches a Player, they peek at their 1st hole card and then **See 2nd Card** privately before starting their Junk turn.
   *(If you hold a natural Blackjack, your Junk turn and Hit/Stand action skip automatically without revealing early.)*
2. **Start of Junk Turn — Optional Fold (`F`):**
   After inspecting the Junk Card (unless you are **Junk-Blind**) and **before swapping**, you may choose to **Fold (`0`)**:
   - **Score Change `0`:** Folding bypasses the scoring pass completely.
   - **Exit Round:** You do not reveal an upcard or play Hit/Stand turns.
   - **Junk Unchanged:** You do **not** swap the Junk Card; it passes unchanged to the next seat.
   - **Fold Info Denial:** You do **not** reveal your peeked card or either hole card to the table.
3. **Swap or Pass:**
   If you do not fold, choose one:
   - **Swap Card 1 (`[1]`) or Swap Card 2 (`[2]`):** Exchange the Junk Card with one of your two hole cards; the replaced card becomes the new Junk Card passed clockwise.
   - **Pass (`Space`):** Keep both hole cards and pass the Junk Card unchanged.
   Immediately after Swapping or Passing, flip **1 hole card face up** as your Upcard and leave the other face down.
4. **Junk-Blind (Deferred Fold Cost):**
   - Any Player who folded in the previous round starts the current round **Junk-Blind**.
   - On their Junk turn, they must act **without inspecting the Junk Card** (they may still Fold again, Swap blindly with `[1]` or `[2]`, or Pass blindly).
   - Junk-Blind clears after completing one Junk turn, does not stack, and never applies to the Dealer (`D`).
5. **Fold Restrictions:**
   - There is **no consecutive fold streak cap**.
   - You **cannot fold** if your current score entering the round is **negative (`< 0`)**, if you are the **Dealer (`D`)**, or if you are the **last remaining active non-Dealer Player**.
6. **Dealer (`D`) Junk Turn:**
   When the Junk Chain reaches `D`, the Dealer looks at their 2 cards, chooses `1` to flip face up as their Upcard, and either Swaps the Junk Card with one of their cards or Passes. Afterward, the final Junk Card is set aside face down and Hit/Stand play begins.

---

## 3. Player Splits, Hidden Cards & H17 Dealer

- **Pair Splits (`P`):** On a hand's first action, an active Player with two equal-value cards (`8-8`, `K-Q`, `A-A`, etc.) may **Split once** into 2 separate hands (no resplits). Each split hand immediately receives 1 additional card. A 2-card `21` formed right after splitting counts as a **Blackjack** for scoring.
- **Hidden Information:** A Player's cards remain partially hidden (Upcard + 1 secret card, plus any hit cards) until they **Bust** or the round finishes.
- **Bust-Only Split Reveal:** If a Player busts a **Split** hand, they **only show the split hand they busted on**, not all of their split hands.
- **Dealer Turn (H17):** After all active Players act, `D` flips their hole card face up and plays under **H17** (must Hit on `16` or Soft `17`; must Stand on Hard `17` or higher).

---

## 4. Table-Wide Competition

At showdown, every non-busted active hand at the table (including the Dealer's; folded players do not participate) competes simultaneously against all other non-busted active hands (**Blackjack strictly beats a non-Blackjack `21`**):

- **Win:** Ties or holds the **highest** non-busted hand at the table.
- **Loss:** Holds the **lowest** non-busted hand at the table (only applies if strictly below the highest non-busted hand).
- **Push:** Any non-busted hand strictly between the highest and lowest hands—or when **all** non-busted hands at the table tie.

---

## 5. Level 1 Scoring & Standings

*Resolution Order: Fold (`0`) bypasses scoring completely. Otherwise resolve **Absolute (`=`)** first, then **Relative (`+/-`)**, then **Forfeits**. If Blackjack or Win applies, Push does not apply; Loss and Bust always apply.*

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Fold** | **`0`** *(Bypass)* | Exits at start of Junk turn before swapping; score unchanged, triggers Junk-Blind next round |
| **Blackjack** | **`=-2`** *(Absolute)* | Per Blackjack hand (resets score to `-2`) |
| **Win** | **`=-1`** *(Absolute)* | Per non-Blackjack winning hand (resets score to `-1`) |
| **Push** | **`=0`** *(Absolute)* | Neither highest nor lowest non-busted hand, or table-wide tie (resets score to `0`) |
| **Loss** | **`+1`** *(Relative)* | Per non-busted hand holding the sole/tied lowest table total |
| **Bust** | **`+1`** *(Relative)* | Per hand exceeding `21` |

### Forfeits & Ranking
- Crossing or reaching **`LFS`** arms a forfeit. Returning to `<= 0` triggers the highest reached forfeit threshold and awards cumulative `FP` (`1 FP`, then `+2 FP`, then `+3 FP`...).
- **Standings Ranking:** Participants are ranked by lowest **`Current Score + FP`** sum, with **lower Forfeit Points (`FP`)** breaking ties.
