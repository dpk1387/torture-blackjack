---
title: "Level 0 — Base Game"
description: "Complete rules for Level 0: persistent 52-card deck, face-up dealing, H17 Dealer, head-to-head play, and scoring."
---

# Level 0 — Base Game

**Level 0** is the entry-level format of Torture Blackjack. It strips away the Junk Chain, splits, and forfeits so players can learn golf-style Blackjack scoring against a standard Dealer.

---

## 1. Setup & Deck Rule

- **Persistent Deck:** Level 0 uses a **persistent 52-card deck** across rounds. Cards remain out of circulation until the deck runs out, at which point it reshuffles.
- **Dealer Rotation:** Choose a random starting Dealer (`D`); the Dealer button rotates clockwise by one seat after every round.
- **No Splits or Forfeits:** Pair splitting, doubling down, folding, and Forfeits do not exist in Level 0.

---

## 2. Deal & Turn Flow

1. **The Deal:**
   - Every non-Dealer **Player** receives **2 cards face up**.
   - The **Dealer (`D`)** receives **1 upcard** (face up) and **1 hole card** (face down).
2. **Immediate Natural Blackjack:**
   - Any Player dealt a natural 2-card Blackjack (`21` with Ace + 10-value card) reveals it immediately and skips their Hit/Stand turn.
3. **Player Turns:**
   - Starting left of the Dealer and moving clockwise, each active Player may **Hit** (take another card face up) or **Stand** (end their turn).
   - If a Player's total exceeds `21`, they **Bust** immediately.
4. **Dealer Turn (H17):**
   - After all Players finish, the Dealer flips their hole card face up and plays strictly by **H17**:
     - Must **Hit** on `16` or **Soft `17`** (any `17` containing an Ace counted as `11`).
     - Must **Stand** on **Hard `17`** or higher.

---

## 3. Head-to-Head Scoring

In Level 0, Players compete **strictly against the Dealer**—not against other Players at the table. **Natural Blackjack strictly beats a non-Blackjack `21`** (made with 3 or more cards).

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Blackjack** | **`=-1`** *(Absolute)* | You hold a natural 2-card Blackjack and the Dealer does **not** have Blackjack. Sets your score to `-1`. |
| **Push** | **`=0`** *(Absolute)* | You tie the Dealer, you beat the Dealer without a natural Blackjack (including if the Dealer busts while you do not), or both you and the Dealer hold natural Blackjacks. Sets your score to `0`. |
| **Loss** | **`+1`** *(Relative)* | You hold a lower non-busted total than a non-busted Dealer (including a 3+-card `21` losing to a Dealer natural Blackjack). Adds `+1` to your score. |
| **Bust** | **`+1`** *(Relative)* | Your hand exceeds `21`. Adds `+1` even if the Dealer also busts. |

> **Level 0 Standings:** Players are ranked strictly by lowest **Current Score**.
