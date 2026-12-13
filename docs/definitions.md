---
title: "Definitions & Positions"
description: "Official terminology, Freebet terms, table position naming backward from the Dealer Button (BTN / D), Positional Monotonicity, and Level 2 exposure/read rules."
---

# Definitions & Table Positions

This page defines every official term used across Torture Blackjack rules, game variants (**Torture 31**, **Torture Freebet**, and **Torture Duel**), gameplay, the Live Scorekeeper, and the `.xlsx` Score Sheets.

---

## 1. Participants & Hand Terms

| Term | Definition |
| :--- | :--- |
| **Participant** | Anyone actively playing in the current round (both Players and the Dealer). |
| **Player** | Any Participant at the table other than the current Dealer. |
| **The Table** | All Participants combined. |
| **Blackjack** | A 2-card total of `21` made from an Ace and a 10-value card (`10`, `J`, `Q`, or `K`)—or in **Torture 31**, a 3-card total of `31` made from an Ace and any two 10-value cards (`10`, `J`, `Q`, or `K`, written `A-10-10`). In **Levels 1–3**, a natural-length `21` / `31` formed immediately after splitting also counts as a Blackjack for scoring. Any non-Blackjack `21` / `31` (including `A-A-9` and `4+`-card `31`s in Torture 31) strictly **loses to Blackjack**. |
| **Bust** | Any hand whose total exceeds `21` *(or `31` in Torture 31)*. |
| **Upcard** | An initial hole card flipped face up so the rest of the table can see it. |
| **Junk Card(s)** | Face-down card(s) passed clockwise around the table during the **Junk Chain** before Hit/Stand play begins (`1` card in Level 1; `2` cards in Levels 2–3). |
| **Fold** | Exiting the round for `0` score change (at the start of your Junk turn before swapping, or during Level 3's Press step), revealing no cards and passing the Junk Card(s) unchanged. Triggers **Junk-Blind** next round. |
| **Junk-Blind** | A one-round status applied to a Player who folded the previous round. They must take their next non-Dealer Junk turn without inspecting any Junk Card (they may still Fold again, Swap blind, or Pass blind). Clears after one completed non-Dealer Junk turn and never applies to the Dealer (if they are Dealer next round, Junk-Blind carries past their Dealer turn). |
| **Split Save** | If a Player draws their 4th card (6th card in Torture 31) which causes them to bust yet qualifies for a mandatory Quad Split (4 of a kind or 2 pairs) or Sextuple Split (2 three-of-a-kinds or 3 pairs), the Player performs the split instead of taking the bust penalty. Hitting on an already-split hand cannot quad split. |
| **Quad / Sextuple Split Evasion** | Intentionally avoiding a mandatory Quad or Sextuple Split. Penalized with **`+1 Bust`** and **`+2 Penalty`** (total **`+3`**), and the Player is immediately declared **Junk-Blind** for their next non-Dealer turn. |
| **Dealing Layout & Orientation** | Level 0 allows any dealing layout (line, pile, ladder, etc.). Level 1 allows any layout as long as split hands are clearly differentiated. Levels 2–3 require dealing strictly in a **horizontal line** for each participant (Double Down cards placed sideways; Torture 31 Triple Down cards placed sideways vertically next to each other). The horizontal line serves as proof allowing players to verify card draw order and catch evasion. |

---

## 2. Scoring, Forfeit & Floor Terms

| Term | Definition |
| :--- | :--- |
| **Absolute Score (`=`)** | An operator prefixed with `=` (such as `=-1`, `=-4`, or `=-5`) that **overwrites** your previous score directly to establish the round's Base Score. |
| **Relative Score (`+/-`)** | An operator without `=` (such as `+0`, `-2`, `+1`, `+2`) that **adds to or subtracts from** your round's Base Score. |
| **Forfeit** | A table-assigned punishment triggered after arming at a forfeit threshold and resetting to `0` or lower—or immediately upon reaching **HFS** in Levels 2–3. |
| **Lowest Forfeit Score (LFS)** | The lowest positive score threshold that **arms** a Forfeit. |
| **Highest Forfeit Score (HFS)** | The highest (last) Forfeit threshold at the table in Levels 2–3. Reaching `HFS` immediately triggers the Highest Forfeit, resets your score to `0`, clears armed status, and awards cumulative `FP`. |
| **Forfeit Points (FP)** | Cumulative sum of `FP` values from all forfeits you have performed (`Forfeit 1 = +1 FP`, `Forfeit 2 = +2 FP`, `Forfeit 3 = +3 FP`, etc.). |
| **Standard Floor (Negative Limit)** | The negative score limit (`-3` in Levels 2–3) restricting how deep into negative points a Participant can drop without a Breakthrough. It is a cap on how negative you may go, not a protective minimum. |
| **Breakthrough** | A rare Level 2–3 achievement (**Two+ Blackjacks `=-4`**, **True Sweep `=-5`**, **Apex `=-7`**, or **God `=-8`**) that unlocks a deeper Temporary Floor equal to the negative score reached until the Participant's score rises back to or above `-3`. |
| **Press / Overbook / Table Curse** *(Level 3)* | **Press (`P`):** Peek Card 1 before Junk to double Relative (`+/-`) modifiers. **Overbooking (`P`):** Pay `+1` to split non-matching initial cards (`2` hands in Normal, `3` hands in Torture 31). **Table Curse:** Pre-deal card modifier (`♠`, `♥`, `♦`, or `♣`). |

---

## 3. Backward Table Positions

Table positions are always named **counting backward from the Dealer Button (`BTN`, displayed as `D` on the button)**—never forward from `UTG`, and never using `SB`, `BB`, or `UTG+1`.

| Position Label | Distance from Button | Notes |
| :--- | :--- | :--- |
| **`BTN`** (`D`) | Button | Current Dealer; always acts last |
| **`CO`** | **1 seat** right of BTN | Cutoff (directly right of Dealer) |
| **`HJ`** | **2 seats** right of BTN | Hijack |
| **`LJ`** | **3 seats** right of BTN | Lojack |
| **`UTG`** | **4 seats** right of BTN | Fixed anchor regardless of larger tables |
| **`-1`** | **5 seats** right of BTN | Exists at 6-max, 7-max, and 8-max |
| **`-2`** | **6 seats** right of BTN | Exists at 7-max and 8-max |
| **`-3`** | **7 seats** right of BTN | Exists at 8-max only |

### Seat Lists by Table Size (Clockwise Acting Order)

Action always begins left of the Dealer and finishes on `BTN`:

- **2-max (Heads-up):** `CO, BTN`
- **3-max:** `HJ, CO, BTN`
- **4-max:** `LJ, HJ, CO, BTN`
- **5-max:** `UTG, LJ, HJ, CO, BTN`
- **6-max:** `-1, UTG, LJ, HJ, CO, BTN`
- **7-max:** `-2, -1, UTG, LJ, HJ, CO, BTN`
- **8-max:** `-3, -2, -1, UTG, LJ, HJ, CO, BTN`

### Positional Monotonicity

```text
-3 < -2 < -1 < UTG < LJ < HJ < CO < BTN
```

Adding or removing players only adds or removes `-N` seats at the front of the order. A seat closer to the Button never loses an option compared to an earlier seat.

---

## 4. Levels 2–3 Exposure & Junk Read Budgets

In Levels 2 and 3, extra Junk information is always balanced by **upcard exposure**—meaning any seat that gets to inspect **both (`2`)** Junk Cards must also expose **1 initial Upcard** (choosing `Card 1` or `Card 2` in Normal/Freebet, or `Card 1–3` in Torture 31, after its Junk action, unless it folded):

| Table Size | Sees Both (`2`) Junk Cards & Exposes 1 Upcard | Sees `1` Junk Card & Keeps Hole Cards Secret |
| :--- | :--- | :--- |
| **2–4 max** | `BTN` (Dealer) | Everyone else (`CO`, `HJ`, `LJ`) |
| **5–6 max** | `BTN`, `CO` | Everyone else (`HJ`, `LJ`, `UTG`, `-1`) |
| **7–8 max** | `BTN`, `CO`, `HJ` | Everyone else (`LJ`, `UTG`, `-1`, `-2`, `-3`) |

*(Note: In **Torture 31**, exposure scales: 2–4p: BTN 2, CO 1; 5–6p: BTN 2, CO/HJ 1; 7–8p: BTN/CO 2, HJ/LJ 1. In **Torture Duel**, BTN exposes 1 card; CO stays completely hidden).*

> **Junk-Blind Override:** A **Junk-Blind** player sees `0` Junk Cards on their next non-Dealer Junk turn regardless of seat. The Dealer (`BTN`) is never Junk-Blind; if a folded player rotates to Dealer next, **Junk-Blind** carries past their Dealer turn to their following non-Dealer round.

---

## 5. Torture Duel Terms *(Heads-Up Variant)*

| Term | Definition |
| :--- | :--- |
| **Bounty Tokens** | Gold tokens placed in the center table pot (starting with `5`) awarded `1` per round win, functioning as a cash-in currency. |
| **Streak Bonus** | Winning `3` rounds in a row grants an immediate free Bounty Token. |
| **Erase the Past** | Duel pre-bounty cash-in costing `3` tokens that immediately reduces the player's cumulative Forfeit Points (`FP`) by `3`. |
| **The Shield** | Duel pre-bounty cash-in costing `3` tokens that negates the next Bust or Loss penalty this round (scoring `+0` instead of `+1` or `+2`). |
| **The Override** | Duel post-junk cash-in costing `3` tokens that forces the opponent to discard and redraw their starting hand before they take `2` aggressive actions. |
| **Armed Round Hard Cap** | If a player remains armed for `4` consecutive rounds at round end, they automatically collect the highest armed tier FP and clear armed status. |
| **Sudden Death Cap** | The match ends immediately when either player reaches `10 Total FP`. The player with lower FP wins (ties broken by lower Current Score). |

