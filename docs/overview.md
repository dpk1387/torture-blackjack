---
title: "Overview"
description: "An introduction to Torture Blackjack—its golf-style objective, three progressive rule levels, and what makes it different from casino Blackjack."
---

# Torture Blackjack

**Torture Blackjack** is a competitive, multiplayer twist on Blackjack where **lower scores are better**. Instead of playing for chips against the house, everyone at the table battles across multiple rounds to keep their cumulative score as low as possible—or push below zero—while avoiding punishment thresholds called **Forfeits**.

> **Prerequisite:** You only need to know standard Blackjack hand values (`Ace = 1 or 11`, face cards `= 10`), hitting, standing, busting (`> 21`), and `21`.

---

## The Goal of the Game

Every player starts at `0`. Across rounds:

- **Winning hands** and **Natural Blackjacks** drop your score down (into negative territory).
- **Losing** or **Busting** adds positive points to your score.
- **Reaching or exceeding Forfeit thresholds** in Levels 1 and 2 arms table-assigned punishments and earns **Forfeit Points (`FP`)** when triggered.

Keeping your score low—and avoiding `FP`—is how you win.

---

## Four Progressive Levels

| Level | Deck Rule | Core Mechanics | How Players Compete | Standings Tiebreak / Ranking |
| :--- | :--- | :--- | :--- | :--- |
| **[Level 0](/docs/torture-blackjack-rules)** | Fresh 52-card deck shuffled every round | Face-up initial player cards, **S17** Dealer, Hit / Stand only | Strictly head-to-head vs. the Dealer | Lowest **Current Score** |
| **[Level 1](/docs/torture-blackjack-rules)** | Fresh 52-card deck shuffled every round | 1-card **Junk Chain**, **Fold (`0`)** & **Junk-Blind**, pair Splits, **S17** Dealer, **Forfeits** | Table-wide (highest vs. sole/tied lowest non-busted hands) | Lowest **`Score + FP`** sum (lower `FP` breaks ties) |
| **[Level 2](/docs/torture-blackjack-rules)** | Fresh 52-card deck shuffled every round | 2-card **Junk Chain**, positional 1 vs. 2-card Junk reads, positional upcard exposure, **Free-Play Dealer (`D`)**, **Double Down**, **Quad Splits**, **`-3` Floor & Breakthroughs** | Table-wide + **Dealer No-BJ Win** + Dealer-only **Quad Splits** | Lowest **Forfeit Points (`FP`)** first, then **Current Score** |
| **[Level 3](/docs/torture-blackjack-rules)** | Fresh 52-card deck shuffled every round | All Level 2 rules + **Press (`2×` Rel)**, **Overbooking**, and **Table Curse** round modifiers | Table-wide + **Dealer No-BJ Win** + **Quad Splits** + **Curse effects** | Lowest **Forfeit Points (`FP`)** first, then **Current Score** |

---

## Core Concepts at a Glance

- **The Dealer Button (`D`):** Starts at a random seat and rotates clockwise every round. In Levels 0 and 1, the Dealer follows **S17** (must hit `16` or lower, stands on all `17`s including soft `17`). In Levels 2 and 3, the Dealer (`BTN` / `D`) has **Free Play** and can Hit, Stand, Split, or Double Down freely.
- **Natural Blackjack > 21:** Across every level, a 2-card natural Blackjack (and an immediate 2-card `21` after a standard Split in Levels 1–3) strictly beats a `21` made with 3 or more cards.
- **The Junk Chain (Levels 1–3):** Before Hit/Stand play begins, extra face-down card(s) pass clockwise from left of `D`. Each active player inspects their hand, may **Fold (`0`)** before swapping, or **Swap / Pass** to reshape their hand while changing what passes down the table.
- **Fold (`0`) & Junk-Blind (Levels 1–3):** Folding exits the round with `0` score change and hides your cards, at the cost of being **Junk-Blind** next round (taking one Junk turn without inspecting the Junk Card).
- **Forfeits & FP (Levels 1–3):** Crossing **Lowest Forfeit Score (`LFS`)** arms a forfeit; returning to `<= 0` (or hitting **Highest Forfeit Score (`HFS`)** in Levels 2–3) triggers the highest forfeit tier crossed and adds its tier `FP` (`1 FP`, `2 FP`, `3 FP`, etc.) cumulatively to your total.
- **Level 3 Additions (Press, Overbooking & Table Curses):**
  - **The Press (`P`):** Declared seat-by-seat before your Junk Chain (after peeking your 1st hole card). Doubles all Relative (`+/-`) score modifiers for the round (e.g. standard loss becomes `+2` or doubled loss becomes `+4`, win becomes `-2`), but is blocked if you are at or below the `-3` Floor and voided if you Fold (`D` acts last).
  - **Overbooking (`Overbook` / `P`):** Non-Dealer players can pay an upfront `+1` penalty to take two independent 2-card hands (`Hand A` and `Hand B`) instead of splitting a pair. Overbook hands cannot claim Two Blackjacks (`=-4`) and must Quad Split if cards dictate.
  - **The Table Curse:** A Curse Card is flipped before dealing and shuffled back into the deck. Its suit dictates the round rule (`♠` Rank Penalty `+1`, `♥` Rank Bonus `-1`, `♦` Suit Penalty `+1`, `♣` Push costs `+1`) and its rank specifies the target card.

---

## Where to Go Next

- Read [Definitions & Table Positions](/docs/definitions) for exact terminology and backward position naming (`-3` through `D`).
- Read the [Master Rulebook](/docs/torture-blackjack-rules) for complete rules, scoring tables, and forfeits across Levels `0–3`.
- Read the [Strategy Guide](/docs/strategy) for per-level mathematical proofs, survival probabilities, and expected-value tables.
- Learn how to use the web app, keyboard shortcuts, Live Scorekeeper, and Excel sheets in the [Bots Mode Guide](/docs/bots-mode) and [Site Guide](/docs/site-guide).
