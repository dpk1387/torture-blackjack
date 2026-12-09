---
title: "Scoring & Forfeits"
description: "How golf-style cumulative scoring works: Absolute (=) vs. Relative (+/-), strict resolution order, Fold and Junk-Blind, Forfeits/FP, Level 2 Floors, and rankings."
---

# Scoring & Forfeits

Torture Blackjack uses **golf-style cumulative scoring**: every Participant starts at `0`, and **lower scores are better**.

---

## 1. Operators: Absolute (`=`) vs. Relative (`+/-`)

Scoring modifiers fall into two distinct categories:

1. **Absolute Scores (`=`)**
   Written with an equals sign (for example, `=-1`, `=0`, `=-4`, `=-5`). An Absolute score **overwrites your previous score directly** to establish the round's **Base Score**. Prior points are cleared.
2. **Relative Scores (`+/-`)**
   Written without an equals sign (for example, `+0`, `-2`, `+1`, `+2`). Relative modifiers **add to or subtract from** that round's Base Score.

---

## 2. Mandatory Resolution Order

Every round resolves in a strict sequence:

1. **Fold Bypass (`0`)**
   Folding in Levels 1–2 is neither an Absolute nor a Relative operator—it is an exit action that **bypasses the scoring pass completely**. Your score stays exactly as it was entering the round.
2. **Absolute (`=`) Resolves First**
   If any Absolute tier applies (such as `Blackjack =-2` or `Push =0` in Level 1, or `Two Blackjacks =-4` or `Quad Split` in Level 2), it sets the round's **Base Score**. If no Absolute score applies, your **Base Score equals your previous score**.
3. **Relative (`+/-`) Resolves Second**
   All applicable Relative modifiers sum together and apply on top of the Base Score:
   $$\text{Raw End Score} = \text{Base Score} + \text{Sum of Relative Modifiers}$$
4. **Negative Floor Limit Check *(Level 2 only)***
   The active negative limit (`-3` **Standard Floor**, or your deeper **Temporary Floor**) caps how low your score can go—unless a **Breakthrough** just triggered.
5. **Forfeit & HF Check *(Levels 1–2)***
   Update Forfeit Armed status, apply immediate `HFS` resets (Level 2), trigger completed Forfeits when returning to `<= 0`, and award cumulative **Forfeit Points (`FP`)**.

---

## 3. Fold (`0`) & Junk-Blind (Levels 1–2)

Folding lets a player bail out of a bad spot—without giving free information to the table—at the cost of blind play on the next hand.

- **When You May Fold:** At the start of your **Junk Chain** turn—after privately inspecting your 2 hole cards and seeing the Junk Card(s) (unless Junk-Blind), and **before** making any swap.
- **Effects of Folding:**
  - Score change is **`0`** (bypasses scoring completely).
  - You exit the round immediately and do **not** participate in Hit/Stand play or hand comparison.
  - You do **not** swap any Junk Card; the Junk Card(s) pass unchanged to the next Participant.
  - **Fold Info Denial:** You reveal neither your peeked card nor an upcard.
- **Junk-Blind (Deferred Fold Cost):**
  - Any Player who folded last round enters the next round **Junk-Blind**.
  - On their Junk turn, they must act **without inspecting any Junk Card** (they may Fold again, Swap blind, or Pass blind).
  - Junk-Blind clears after completing one Junk turn, does not stack (it is a binary one-round penalty), and never applies to the Dealer (`D`).
- **Fold Restrictions:**
  - There is **no consecutive fold streak cap** (Junk-Blind is the built-in limiter).
  - You **cannot** fold if your current score entering the round is **negative (`< 0`)**.
  - You **cannot** fold if you are the **Dealer (`D`)**.
  - You **cannot** fold if you are the **last remaining active non-Dealer Player** at the table.

---

## 4. Forfeits, Arming & Forfeit Points (Levels 1–2)

Forfeits are real-world or table-defined punishments tied to positive score thresholds (default thresholds in Play Bots are `3`, `5`, and `7`; Live Scorekeeper defaults to `LFS = 4`, `HFS = 7`).

### How Arming Works
1. Reaching or exceeding **Lowest Forfeit Score (`LFS`)** sets your status to **Forfeit Armed**.
2. While armed, you continue playing normally and track the **highest threshold** you have reached during this armed stretch.

### How a Forfeit Triggers
A forfeit completes in one of two ways:

1. **Normal Recovery Reset (Levels 1 & 2):** If you are **Forfeit Armed** and your end-of-round score drops to **`0` or lower** (`<= 0`), you immediately perform the Forfeit corresponding to the **highest threshold you reached**, gain `FP`, and clear your Armed status.
2. **Immediate Highest Forfeit (`HFS`) *(Level 2 only)*:** Reaching or exceeding **`HFS`** immediately triggers the **Highest Forfeit (HF)** at the end of that round, **resets your score directly to `0`**, clears your Armed status, and awards cumulative `FP`.

### Cumulative Forfeit Points (`FP`)
Each completed forfeit adds escalating penalty points equal to the count of forfeits you have now completed:

| Completed Forfeits | `FP` Added This Forfeit | Total Cumulative `FP` |
| :--- | :--- | :--- |
| 1st Forfeit | `+1 FP` | `1 FP` |
| 2nd Forfeit | `+2 FP` | `3 FP` |
| 3rd Forfeit | `+3 FP` | `6 FP` |
| 4th Forfeit | `+4 FP` | `10 FP` |

---

## 5. Standard Floor & Breakthroughs (Level 2)

In Level 2, the **Standard Floor (`-3`)** limits how deep into negative scores you can drop on ordinary hands.

- **Not a Protective Minimum:** The floor never stops your score from getting *worse* (higher). It only caps how negative you can go without a Breakthrough.
  - *Example:* You enter the round at `-2` and earn `Sole Blackjack (-3)`. Normally `-2 + (-3) = -5`, so the Standard Floor clamps your score to **`-3`**.
- **Breakthrough Triggers:** You bypass the `-3` cap and unlock a deeper **Temporary Floor** equal to your new negative score when you hit:
  - **Two Blackjacks (`=-4`)**
  - **Quad Split True Sweep (`=-5`)**
  - **Quad Split Apex (`=-7`)**
  - **Quad Split God (`=-8`)**
- **Clearing the Temporary Floor:** Your deeper Temporary Floor stays active across subsequent rounds (allowing normal wins to drop back down to it) until your score rises **to or mathematically above `-3`** (i.e. `>= -3`), at which point your negative limit resets to `-3`.

---

## 6. Final Standings & End Conditions

### How Winners Are Ranked

| Level | Primary Ranking Metric | Tiebreaker |
| :--- | :--- | :--- |
| **Level 0** | Lowest **Current Score** | Tied if equal |
| **Level 1** | Lowest **`Current Score + FP`** sum | Lowest **Forfeit Points (`FP`)** |
| **Level 2** | Lowest **Forfeit Points (`FP`)** | Lowest **Current Score** *(no sum)* |

### Game End Conditions (Play Bots)
When playing against bots, you can pick how a session ends automatically:
- **Orbits** *(default `3` orbits)*: Ends after `Orbits × Table Seats` rounds.
- **Rounds** *(default `3 × Table Seats` rounds)*: Ends after an exact round count.
- **Forfeit-out** *(Levels 1–2, default `3` forfeits)*: Ends when any Participant completes the target number of **forfeits performed** (count of forfeits, not `FP` earned).
- **FP-out** *(Levels 1–2, default `6 FP`)*: Ends when any Participant reaches the target `FP` total.
- **No Limit**: Play indefinitely until you finish manually.
