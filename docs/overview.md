---
title: "Overview"
description: "An introduction to Torture Blackjack—its golf-style objective, four progressive rule levels, standalone variants, and what makes it different from casino Blackjack."
---

# Torture Blackjack

**Torture Blackjack** is a competitive, multiplayer twist on Blackjack where **lower scores are better**. Instead of playing for chips against the house, everyone at the table battles across multiple rounds to keep their cumulative score as low as possible—or push below zero—while avoiding punishment thresholds called **Forfeits**.

> **Prerequisite:** You only need to know standard Blackjack hand values (`Ace = 1 or 11`, face cards `= 10`), hitting, standing, busting (`> 21`), and `21`.

---

## The Goal of the Game

Every player starts at `0`. Across rounds:

- **Winning hands** and **Natural Blackjacks** drop your score down (into negative territory).
- **Losing** or **Busting** adds positive points to your score.
- **Reaching or exceeding Forfeit thresholds** in Levels 1–3 arms table-assigned punishments and earns **Forfeit Points (`FP`)** when triggered.

Keeping your score low—and avoiding `FP`—is how you win.

---

## Four Progressive Levels

| Level | Deck Rule | Core Mechanics | How Players Compete | Standings Tiebreak / Ranking |
| :--- | :--- | :--- | :--- | :--- |
| **[Level 0](/docs/level-0)** | Fresh 52-card deck shuffled every round | Face-up initial player cards, **S17** Dealer, Hit / Stand only | Lowest non-busted hand out of everyone (incl. Dealer) takes `Loss +1` | Lowest **Current Score** |
| **[Level 1](/docs/level-1)** | Fresh 52-card deck shuffled every round | 1-card **Junk Chain**, **Fold (`0`)** & **Junk-Blind**, pair Splits, **S17** Dealer, **Forfeits** | Table-wide (highest vs. sole/tied lowest non-busted hands) | Lowest **`Score + FP`** sum (lower `FP` breaks ties) |
| **[Level 2](/docs/level-2)** | Fresh 52-card deck shuffled every round | 2-card **Junk Chain**, positional 1 vs. 2-card Junk reads, positional upcard exposure, **Free-Play Dealer**, **Double Down**, **Quad Splits**, **`-3` Floor & Breakthroughs** | Table-wide + **Dealer No-BJ Win** + Dealer-only **Quad Splits** | Lowest **Forfeit Points (`FP`)** first, then **Current Score** |
| **[Level 3](/docs/level-3)** | Fresh 52-card deck shuffled every round | All Level 2 rules + **Press (`2×` Rel)**, **Overbooking**, and **Table Curse** round modifiers | Table-wide + **Dealer No-BJ Win** + **Quad Splits** + **Curse effects** | Lowest **Forfeit Points (`FP`)** first, then **Current Score** |

---

## Core Concepts at a Glance

- **The Dealer Button (`BTN` / `D`):** Starts at a random seat and rotates clockwise every round. In Levels 0 and 1, the Dealer follows **S17** (must hit `16` or lower, stands on all `17`s including soft `17`). In Levels 2 and 3, the Dealer has **Free Play** and can Hit, Stand, Split, or Double Down freely.
- **Natural Blackjack > 21:** Across every level, a 2-card natural Blackjack (and an immediate 2-card `21` after a standard Split in Levels 1–3) strictly beats a `21` made with 3 or more cards.
- **The Junk Chain (Levels 1–3):** Before Hit/Stand play begins, extra face-down card(s) pass clockwise from left of the Dealer. Each active player inspects their hand, may **Fold (`0`)** before swapping, or **Swap / Pass** to reshape their hand while changing what passes down the table.
- **Fold (`0`) & Junk-Blind (Levels 1–3):** Folding exits the round with `0` score change and hides your cards, at the cost of being **Junk-Blind** on your next non-Dealer turn (carrying past any Dealer turn to take one non-Dealer Junk turn without inspecting the Junk Card).
- **Forfeits & FP (Levels 1–3):** Crossing **Lowest Forfeit Score (`LFS`)** arms a forfeit; returning to `<= 0` (or hitting **Highest Forfeit Score (`HFS`)** in Levels 2–3) triggers the highest forfeit tier crossed and adds its tier `FP` (`1 FP`, `2 FP`, `3 FP`, etc.) cumulatively to your total.
- **Level 3 Additions (Press, Overbooking & Table Curses):**
  - **The Press (`P`):** Declared seat-by-seat before your Junk Chain (after peeking your 1st hole card—where eligible Players may choose Press, No Press, or Fold). Doubles all Relative (`+/-`) score modifiers for the round, blocked at any negative score (`< 0`) (Dealer acts last).
  - **Overbooking (`P`):** Non-Dealer players can pay an upfront `+1` penalty to split unequal initial cards into two independent 2-card hands. Overbook hands cannot claim Two Blackjacks (`=-4`) and must Quad Split if cards dictate.
  - **The Table Curse:** A Curse Card is flipped before dealing and shuffled back into the deck. Its suit sets the round rule (`♠` Rank Penalty `+1`, `♥` Rank Bonus `-1`, `♦` Suit Penalty `+1`, `♣` Push costs `+1`) and its rank specifies the target card.
- **Game Variants (Torture 31 & Torture Freebet):** Launch standalone variants from the **Start Game** menu on the Home screen—play **Torture 31** (Target `31`, 3 starting cards, `A-10-10` Blackjack, `S27` Dealer, Double/Triple Down, Sextuple Splits) or **Torture Freebet** *(Levels 2–3 only; free non-10 Splits, free Doubles `-2` Win / `+1` Loss, and a `Push +1` penalty to all live non-Blackjack players if the Dealer busts on `22`)*. See [Game Variants](/docs/variants).

---

## Where to Go Next

- Read [Definitions & Table Positions](/docs/definitions) for exact terminology and backward position naming (`-3` through `BTN` / `D`).
- Read the [Master Rulebook](/docs/torture-blackjack-rules) for complete rules, scoring tables, and forfeits across Levels `0–3`.
- Read [Game Variants](/docs/variants) for **Torture 31** and **Torture Freebet** rules and solved strategies.
- Read the [Strategy Guide](/docs/strategy) for per-level mathematical proofs, survival probabilities, and expected-value tables.
- Learn how to use the web app, keyboard shortcuts, Live Scorekeeper, and Excel sheets in the [Bots Mode Guide](/docs/bots-mode) and [Site Guide](/docs/site-guide).
