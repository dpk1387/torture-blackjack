---
title: "Level 0 — Base Game"
description: "Complete standalone rules for Torture Blackjack Level 0: face-up dealing, S17 Dealer play, and lowest-hand-loses scoring."
---

# Level 0 — Base Game

Level 0 is the stripped-down introductory format of **Torture Blackjack**. Players play face-up hands against an **S17** Dealer with no Junk Chain, no Splits, no Doubles, no Folds, and no Forfeits—where the lowest non-busted hand out of **everyone at the table (including the Dealer)** takes the Loss penalty and lower scores win.

*Other Guides: [Master Rulebook](/docs/torture-blackjack-rules) · [Level 1](/docs/level-1) · [Level 2](/docs/level-2) · [Level 3](/docs/level-3) · [Definitions](/docs/definitions) · [Strategy Guide](/docs/strategy)*

---

## 1. How the Dealer Deals

- **Starting Setup & Button (`D`):** Every Participant starts at `0`. Choose a random starting Dealer (`D` button); the Dealer button rotates clockwise one seat after every round.
- **Per-Round Shuffle:** Shuffle a **fresh 52-card deck before every round** (no persistent shoe across rounds).
- **Dealing Layout:** In Level 0, the Dealer may deal cards in **any layout they want** (horizontal line, vertical pile, ladder, or any custom arrangement).
- **The Deal:** Deal **2 cards face up** to every Player, and **1 card face up + 1 hole card face down** to the Dealer.
- **No Splits, Doubles, Folds, or Forfeits:** Level 0 uses Hit and Stand actions only.

---

## 2. Turn Flow & `S17` Dealer

- **Immediate Natural Blackjack:** Any Player dealt a natural 2-card Blackjack (`Ace + 10/J/Q/K`) leaves it revealed and skips their Hit/Stand turn.
- **Player Turns:** Moving clockwise left of the Dealer, each active Player may **Hit** (draw a card face up) or **Stand**. Exceeding `21` busts immediately.
- **Dealer Turn (`S17`):** After all Players finish, the Dealer flips their hole card face up and plays strictly under **S17** (must **Hit** on `16` or lower; must **Stand** on all `17`s or higher, including Soft `17`).

---

## 3. Table Scoring & Standings

Every non-busted hand at the table—**both non-Dealer Players and the Dealer**—is compared together at showdown (**Natural Blackjack strictly beats a 3+-card `21`**):

| Outcome | Operator | Condition |
| :--- | :--- | :--- |
| **Blackjack** | **`=-1`** *(Absolute)* | Natural 2-card Blackjack (for a Player when the Dealer does not hold Blackjack, or for the Dealer when no Player holds Blackjack). Sets score directly to `-1`. |
| **Push** | **`=0`** *(Absolute)* | Any surviving non-Blackjack hand that is **not** strictly the lowest non-busted hand (including beating everyone, tying for highest, finishing in the middle, or all survivors tying), or when both a Player and the Dealer hold Blackjack. Sets score directly to `0`. |
| **Loss** | **`+1`** *(Relative)* | Sole or tied **lowest non-busted hand out of everyone at the table (including Players and the Dealer)** when at least one non-busted hand is strictly higher *(e.g., if the Dealer busts, the lowest surviving Player still takes `+1` unless all surviving Players tie; if the Dealer finishes lowest, the Dealer takes `+1`)*. |
| **Bust** | **`+1`** *(Relative)* | Exceed `21` (applies even if another Participant or the Dealer also busts). |

- **Ranking:** Lowest **Current Score** wins.

---

## 4. Live Session End Formats

- **Orbits:** Fixed number of full Dealer button rotations around the table (e.g., `3` orbits).
- **Rounds:** Exact number of hands played (e.g., `3 × number of players`).
- **Open Table:** Play until the table agrees to stop and compare final standings.
