---
title: "Definitions & Positions"
description: "Official terminology, Freebet terms, table position naming backward from the Dealer Button (BTN / D), Positional Monotonicity, and Level 2 exposure/read rules."
---

# Definitions & Table Positions

This page defines every official term used across Torture Blackjack rules, game variants (**Torture 31** and **Torture Freebet**), gameplay, the Live Scorekeeper, and the `.xlsx` Score Sheets.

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
| **Junk Card(s)** | Face-down card(s) passed clockwise around the table during the **Junk Chain** before Hit/Stand play begins (`1` card in Level 1; `2` cards `A` and `B` in Levels 2–3). |
| **Fold** | Exiting the round at the start of your Junk turn (before swapping) for `0` score change, revealing no cards, voiding Press, and passing the Junk Card(s) unchanged. Triggers **Junk-Blind** next round. |
| **Junk-Blind** | A one-round status applied to a Player who folded the previous round. They must take their Junk turn without inspecting any Junk Card (they may still Fold again, Swap blind, or Pass blind). Clears after one Junk turn and never applies to the Dealer. |

---

## 2. Scoring, Forfeit, Floor & Variant Terms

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
| **Free Split & Free Hand** *(Freebet)* | In **Torture Freebet** *(Levels 2–3)*, splitting any pair except `10`s (`2-2..9-9`, `A-A`) grants a **Free Split** and turns Hand 2 into a **Free Hand** (`Win -1`, `BJ -2/-3`, `Loss +0`, `Bust +0`). Splitting `10-10` remains a standard paid split. |
| **Free Double** *(Freebet)* | In **Torture Freebet**, every Double Down is free (`Win -2`, `Loss/Bust +1` as normal, or `Lose to No-BJ Dealer +2`). |
| **Dealer 22 Push** *(Freebet)* | In **Torture Freebet**, if and only if the Dealer busts out with exact **`22`**, all non-busted, non-Blackjack player hands push and score **`+1`**. Normal middle pushes remain `+0`. |

---

## 3. Backward Table Positions

Table positions are always named **counting backward from the Dealer Button (`BTN`, displayed as `D` on the button)**—never forward from `UTG`, and never using `SB`, `BB`, or `UTG+1`.

| Position Label | Distance from Button | Notes |
| :--- | :--- | :--- |
| **`BTN`** (`D`) | **1st** from Button | Current Dealer; always acts last |
| **`CO`** | **2nd** from Button | Cutoff (directly right of Dealer) |
| **`HJ`** | **3rd** from Button | Hijack |
| **`LJ`** | **4th** from Button | Lojack |
| **`UTG`** | **5th** from Button | Fixed anchor regardless of larger tables |
| **`-1`** | **6th** from Button | Exists at 6-max, 7-max, and 8-max |
| **`-2`** | **7th** from Button | Exists at 7-max and 8-max |
| **`-3`** | **8th** from Button | Exists at 8-max only |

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

> **Junk-Blind Override:** A **Junk-Blind** player sees `0` Junk Cards for one turn regardless of seat. The Dealer (`BTN`) is never Junk-Blind.
