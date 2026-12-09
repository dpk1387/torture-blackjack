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

## Three Progressive Levels

| Level | Deck Rule | Core Mechanics | How Players Compete | Standings Tiebreak / Ranking |
| :--- | :--- | :--- | :--- | :--- |
| **[Level 0](/docs/level-0)** | Persistent 52-card deck (reshuffles when empty) | Face-up initial player cards, H17 Dealer, Hit / Stand only | Strictly head-to-head vs. the Dealer | Lowest **Current Score** |
| **[Level 1](/docs/level-1)** | Fresh 52-card deck shuffled every round | 1-card **Junk Chain**, **Fold (`0`)** & **Junk-Blind**, pair Splits, H17 Dealer, **Forfeits** | Table-wide (highest vs. lowest non-busted hands) | Lowest **`Score + FP`** sum (lower `FP` breaks ties) |
| **[Level 2](/docs/level-2)** | Fresh 52-card deck shuffled every round | 2-card **Junk Chain**, positional 1 vs. 2-card Junk reads, positional upcard exposure, **Free-Play Dealer (`D`)**, **Double Down**, **Quad Splits**, **`-3` Floor & Breakthroughs** | Table-wide + **Dealer No-BJ Win** + Dealer-only **Quad Splits** | Lowest **Forfeit Points (`FP`)** first, then **Current Score** |

---

## Core Concepts at a Glance

- **The Dealer Button (`D`):** Starts at a random seat and rotates clockwise every round. In Levels 0 and 1, the Dealer follows **H17** (must hit `16` or soft `17`). In Level 2, the Dealer (`BTN` / `D`) has **Free Play** and can Hit, Stand, Split, or Double Down freely.
- **Natural Blackjack > 21:** Across every level, a 2-card natural Blackjack (and an immediate 2-card `21` after a standard Split in Levels 1–2) strictly beats a `21` made with 3 or more cards.
- **The Junk Chain (Levels 1–2):** Before Hit/Stand play begins, extra face-down card(s) pass clockwise from left of `D`. Each active player inspects their hand, may **Fold (`0`)** before swapping, or **Swap / Pass** to reshape their hand while changing what passes down the table.
- **Fold (`0`) & Junk-Blind (Levels 1–2):** Folding exits the round with `0` score change and hides your cards, at the cost of being **Junk-Blind** next round (taking one Junk turn without inspecting the Junk Card).
- **Forfeits & FP (Levels 1–2):** Crossing **Lowest Forfeit Score (`LFS`)** arms a forfeit; dropping back to `<= 0` (or hitting **Highest Forfeit Score (`HFS`)** in Level 2) triggers the forfeit and adds cumulative `FP` (`1`, then `2`, then `3`...).

---

## Where to Go Next

- Read [Definitions & Table Positions](/docs/definitions) for exact terminology and backward position naming (`-3` through `D`).
- Review [Scoring & Forfeits](/docs/scoring-and-forfeits) to understand `=` vs. `+/-`, Resolution Order, Fold/Junk-Blind, and Floor/Breakthrough mechanics.
- Jump directly into the rules for [Level 0](/docs/level-0), [Level 1](/docs/level-1), or [Level 2](/docs/level-2).
- Learn how to use the web app, keyboard shortcuts, Live Scorekeeper, and Excel sheets in the [Site Guide](/docs/site-guide).
