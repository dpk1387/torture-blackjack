---
title: "Mathematical Strategy Guide (Levels 0–3 & Torture 31)"
description: "Per-level probability proofs, survival dynamic programming, expected-value tables, and optimal play charts for Torture Blackjack and Torture 31."
---

# Torture Blackjack — Mathematical Strategy Guide

Because lower scores win in Torture Blackjack—and because every level alters how **Absolute (`=`)**, **Relative (`+/-`)**, **Bypass (`0`)**, and **Forfeit Points (`FP`)** interact—optimal decisions cannot rely on standard casino Blackjack heuristics. Every recommendation below is derived from exact single-deck probability trees and multi-player simulation across `10,000+` dealt hands per decision spot.

> **Notation:** `E[Δ]` denotes expected round score change (**more negative is better**). Positive values add points to your score; negative values reduce it.

---

## 1. Level 0 — Head-to-Head Survival Strategy (`S17`)

### 1.1 The Survival Objective Function

In Level 0, Players compete strictly against the Dealer (`D`), who hits `<= 16` and stands on all `17+` (**S17**). Outside of a Natural 2-card Blackjack (`=-1` vs. `D` non-BJ, or `=0` if `D` also holds Blackjack), **Beating `D`**, **Tying `D`**, and **`D` Busting** all produce the exact same **`=0` reset**, while **Losing** and **Busting** both cost **`+1`**:

```text
E[Δ | no Natural BJ] = 0 · P(Survive) + 1 · P(Lose or Bust) = 1 − P(Survive)
```

Because a tie awards the identical `=0` reset as an outright win, optimal Level 0 strategy **maximizes total survival probability** `P(Total ≥ D or D busts)`—which shifts several classic casino stand/hit borders.

### 1.2 Exact `S17` Survival Play & Mathematical Edges

Every round begins from a fresh 52-card shuffle (`16` ten-value cards = `30.8%` ten density, `4` of each rank `2–9` and `A`).

| Player Hand | Optimal Action | Mathematical Proof & Survival Edge vs. Alternative |
| :--- | :--- | :--- |
| **Hard `12`** | **Hit vs. ALL (`2–A`)** | Even vs. Dealer `4–6`, hitting beats standing by **`+2.2%` (`4`)**, **`+0.9%` (`5`)**, and **`+1.4%` (`6`)**. Only a `10` (`16/52 = 30.8%`) busts; `69.2%` of draws turn `12` into `13–21` or keep hitting options alive. |
| **Hard `13`** | **Stand vs. `4–6` \| Hit vs. `2–3, 7–A`** | Standing vs. `4–6` wins by **`+0.8%` to `+2.3%`** (`D` bust rate `39.7%–42.1%`). Against `2` (**`+1.7%`**) and `3` (**`+0.5%`**), hitting wins because `D` makes `17–21` cleanly too often (`~64.6%` / `62.4%`). |
| **Hard `14–16`** | **Stand vs. `2–6` \| Hit vs. `7–A`** | Against `2–6`, standing relies on `D`'s `35.3%–42.1%` bust zone vs. risking `53.8%–61.5%` immediate player bust. Against `7–A`, Loss and Bust both cost `+1`, so hitting for `17–21` dominates. |
| **Hard `17+`** | **Always Stand** | Hitting `17` busts `36/52 = 69.2%` of the time. Tying `D` `17` awards the full **`=0`** reset (`P(Survive vs. 7) ≈ 63%`). |
| **Soft `17`** | **Stand vs. `7` \| Hit vs. `2–6, 8–A`** | Against `7`, `D` lands on `17` `~37%` of the time and busts `~26%` (`~63%` total survival standing vs. `~61%` hitting)—giving Standing vs. `7` a **`+2.0%`** survival edge. |
| **Soft `18`** | **Stand vs. `2–8` and `A` \| Hit vs. `9, 10`** | Since ties reset to `=0`, Soft `18` survives `D` `17–18` cleanly: Standing beats hitting vs. **`A` by `+1.6%`**. Hit **only** vs. `9` (**`+3.8%`**) and `10` (**`+1.3%`**). |
| **Soft `19+`** | **Always Stand** | High outright win/tie survival against every Dealer upcard. |

### 1.3 Score-State Mechanics (`=0` Swing & `-1` Buffer)

- **Deep Positive Deficits (`+3`, `+4`):** Because `=0` erases your entire accumulated deficit, non-bust survival carries huge swing equity (`-3` or `-4` net gain vs. `+1`), reinforcing patience on `14–16` vs. `2–6`.
- **Entering at `-1`:** Both Push (`=0`) and Loss/Bust (`+1`) put your score at `0`. Only another Natural Blackjack (`=-1` vs. non-BJ `D`, `~4.6%` chance) preserves `-1`.

---

## 2. Level 1 — Absolute Resets (`=`) vs. Relative Penalties (`+1`)

### 2.1 Why Entering Score Governs Level 1 Strategy

Level 1 pits all active hands against each other simultaneously while mixing **Absolute resets** (`=-2` BJ, `=-1` Win, `=0` Push) with **Relative penalties** (`+1` sole or tied lowest; `+1` Bust). Let `S` be your entering score before the round:

```text
E[Δ | BJ]   = −2 − S
E[Δ | Win]  = −1 − S
E[Δ | Push] =  0 − S
E[Δ | Loss] = +1
E[Δ | Bust] = +1
```

Because `Win` and `Push` scale by **`−S`** while `Loss` and `Bust` stay fixed at **`+1`**, the exact same hand flips sign depending on `S`:
- At **`S = −2`**, a `Push (=0)` **costs `+2` points** (`−2 → 0`), making Push **worse** than losing or busting (`+1`: `−2 → −1`)!
- At **`S = +4`**, a `Push (=0)` **gains `−4` points** (`+4 → 0`), making survival worth nearly 4× as much as risking a `+1` bust (`+4 → +5`).

### 2.2 Hard `17` vs. Hard `18` (The Inverse Score Rule)

Multi-round 6-player simulation proves a sharp split between `Hard 17` and `Hard 18`:

| Hand & Entering Score | Optimal Action | `E[Δ]` Stand | `E[Δ]` Hit | Net Advantage & Mathematical Reason |
| :--- | :--- | :---: | :---: | :--- |
| **Hard `17`** (`S = 0`) | **Hit** | `+0.82` | **`+0.66`** | `−0.16` — Tied lowest loses `+1`, and `17` routinely loses or ties for bottom; hitting `A–4` (`30.8%`) rescues `=0`/`=−1`. |
| **Hard `17`** (`S = +2`) | **Hit** | `+1.94` | **`+1.72`** | `−0.22` — Hitting `18–21` converts likely `+3` losses into `0`/`−1`. |
| **Hard `17`** (`S = +4`) | **Hit** | `+3.18` | **`+2.85`** | `−0.33` — Still worth `4/13` draw unless a strictly lower non-busted visible hand (`<= 16`) guarantees safety. |
| **Hard `18`** (`S <= −2`) | **Hit** | `−0.69` | **`−0.87`** | **`−0.18`** — At `−2`, `Bust (+1 → −1)` strictly beats `Push (=0 → 0)`, and hitting can win `=−1` (`21`). |
| **Hard `18`** (`S = 0`) | **Stand** | **`+0.65`** | `+0.69` | `−0.04` — Hitting busts `40/52 = 76.9%` (`+1`), outweighing rare wins. |
| **Hard `18`** (`S = +2`) | **Stand** | **`+2.02`** | `+2.25` | `−0.23` — Preserving `=0` Push upside dominates hitting. |
| **Hard `18`** (`S = +4`) | **Stand** | **`+3.31`** | `+3.96` | **`−0.65`** — A single `=0` Push wipes `+4` completely, whereas hitting throws away `+4 → 0` `76.9%` of the time. |

*Exception on `17` (and stiffs `12–16`):* If `D` or an already-completed Player shows a strictly weaker non-busted total (`e.g., 14` or `15`), Standing guarantees you cannot finish lowest and locks in at least a `=0` Push.

### 2.3 Score-Driven Pair Splitting (`E[Final Score]`)

Splitting divides one `=0` / `+1` hand into **two independent outcomes**—creating variance that hurts when ahead (`S < 0`) and rescues when behind (`S >= +3`):

| Pair | Entering `S = −2` | Entering `S = 0` | Entering `S = +4` |
| :--- | :--- | :--- | :--- |
| **`A-A`** | **Keep** (`−0.72` vs. `−0.24` split) | **Split** (`−0.08` vs. `+0.37` keep) | **Split** (`+0.02` vs. `+1.82` keep, **`−1.80` pts**) |
| **`9-9` (`18`)** | **Keep** (`−0.68` vs. `+0.29` split) | **Keep** (`+0.65` vs. `+0.73` split) | **Split** (`+1.35` vs. `+2.64` keep, **`−1.29` pts**) |
| **`8-8` (`16`)** | **Keep** (`−0.86` vs. `+0.33` split) | **Keep** (`+0.66` vs. `+1.06` split) | **Split** (`+2.30` vs. `+2.94` keep, **`−0.64` pts**) |
| **`2-2` to `7-7`** | **Keep** | **Keep** | **Split** (saves **`~0.4–0.5` pts** via double reset shots) |
| **`10-10` (`20`)** | **Keep** | **Keep** (`−0.95` vs. `+0.21`) | **Keep** (`−0.18` vs. `+0.96` split) |

- **At `S <= −2`:** **Never split any pair** (any single `Push =0` or split `−1 + 1 = 0` destroys your `−2` lead).
- **At `S = 0` to `+2`:** **Split `A-A` only** (`=-2` BJ equity).
- **At `S >= +3`:** **Split every pair except `10-10`** (`2-2..9-9` and `A-A`).

### 2.4 Fold (`0`), `Junk-Blind` Cost, and Junk Chain Play

- **When to Fold (`0`):** Folding skips the round with `Δ = 0` and applies `Junk-Blind` next round (which costs `~+0.35–0.45` expected value in the following Junk turn).
  - At **`S = 0`** with an unrescuable **`14–16`** stiff: **Fold (`0`)** (`0.00` vs. `+0.73` playing, still net positive after `Junk-Blind`).
  - At **`S = +1`** against visible strong tables (`19+` or `BJ`): **Fold (`0`)** (`+1.00` vs. `+1.37`).
  - At **`S >= +2`:** **Never Fold (`0`)**—freezing a `+4` score locks `+4.00` and surrenders your `~38%` shot at an immediate `=0` or `=−1` wipe (**playing `+4` averages `+3.24` vs. `+4.00` folding—saving `0.76` points**).
- **Junk Chain:** Hunt `=−2` Blackjacks, `19–21`, and `A-A`. Never pass an **`A`** clockwise unless your resulting hand becomes `19–21` or Blackjack.

---

## 3. Level 2 — Relative Scoring (`+/-`), Free-Play `D`, Floor & `FP`-First

### 3.1 How Relative Scoring Changes Every Edge

In Levels 2–3, standard hands pay **`Win −1`**, **`Push +0`**, **`Loss +1`**, **`Bust +1`**, while **`Lose to No-BJ Dealer (+2)`** severely punishes finishing behind a non-busted table-high `D` when no standard player busted. Final standings rank **cumulative `FP` strictly first**, with Score breaking ties only.

### 3.2 Hard `17`, Hard `18`, and the `−3` Floor Clamp

- **Hard `18`:** **Always Stand across all scores** (`+0.61` vs. `+0.70` hitting at `0`; `+0.64` vs. `+0.81` at `−3`). Unlike Level 1, losing `Push (+0)` does not reset `−2` or `−3` to `0`, whereas hitting `18` busts `76.9%` (`+1`).
- **Hard `17`:** **Hit Hard `17`** (`+0.68` vs. `+0.72` standing at `0`) **except when:**
  1. **You sit at the `−3` Floor:** A standard `Win (−1)` is **clamped to `0` real improvement**, whereas a `Bust (+1)` raises your score to `−2` (`+1` real damage). Consequently, Standing (`+0.72`) beats Hitting (`+0.76`) at `−3`.
  2. **A visible non-busted bottom hand sits below `17` (`saferBottomExists`):** When no unacted players remain, Standing guarantees you avoid `Loss (+1)`.

### 3.3 Pair Splitting (`A-A` Only)

| Pair Split (Level 2) | Split Expected Score | Keep / Hit Expected Score | Net Edge of Splitting |
| :--- | :---: | :---: | :--- |
| **`A-A`** | **`−1.54`** | `+1.12` | **`−2.66` pts** (`Two Blackjacks =−4` Breakthrough + `Sole BJ −3`) |
| **`9-9` (`18`)** | `+0.78` | **`+0.66`** | `+0.12` worse (two `9`-starts lose to `20–21` Junk highs) |
| **`8-8` (`16`)** | `+1.00` | **`+0.67`** | `+0.33` worse |
| **`2-2` to `7-7` / `10-10`** | `+0.45` to `+1.25` | **`−0.30` to `+0.68`** | `+0.55+` worse |

Only **`A-A`** produces winning split equity under Relative table-wide competition. Keep `2-2` through `10-10`.

### 3.4 Why Doubling `9–14` (Including `10` and `11`) Is a Trap

Unlike 1-on-1 casino Blackjack, 2-card Junk Chains across 4–8 seats lift the typical table-winning total to **`20–21`**, and **`Lose to No-BJ Dealer (+2)`** adds extra downside if `D` ties or tops a low field without busting. Because even a strong 1-draw hand has **positive (losing) base expectation** against 3–5 Junk-improved opponents, doubling multiplies that loss by **`2×`** while forfeiting the option to hit a 2nd card:

| Initial Total / Situation | `E[Δ]` Double (`2×`) | `E[Δ]` Hit (Normal) | Double Down Cost |
| :--- | :---: | :---: | :--- |
| **Hard `12`** | `+1.28` | **`+0.64`** | `+0.64` worse |
| **Hard `13`** | `+1.38` | **`+0.71`** | `+0.67` worse |
| **Hard `14`** | `+1.22` | **`+0.64`** | `+0.58` worse |
| **Hard `10`** | `+0.60` | **`+0.28`** | `+0.32` worse |
| **Hard `11` (All situations)** | `+0.50` | **`+0.20`** | `+0.30` worse |
| **Hard `11` (3-Player Table)** | `+0.55` | **`+0.25`** | `+0.30` worse |
| **Hard `11` (`CO` vs. `<= 18` field)** | `+0.45` | **`+0.17`** | `+0.28` worse |
| **Hard `11` (Free-Play `D`)** | `+0.42` | **`+0.00`** | `+0.42` worse (`Dealer No-BJ Win −2` does not double!) |

Skip Double Down on `9–14`—taking multi-card hits strictly outperforms locking in a 1-card draw at `2×` stakes.

### 3.5 Fold (`0`), `Junk-Blind`, Touch-Move, and Free-Play `D`

- **Fold (`0`) vs. `Junk-Blind`:** With no `=0` reset to bail out high scores, **Fold (`0`) unrescuable `14–16` stiffs at `S >= 0`** (and `12–13` at `S >= +1` vs. strong tables/armed forfeits) to keep `0` damage and protect `FP`. Avoid unnecessary folds on salvageable `12–13` at `S = 0` when already unpressed to preserve next round's Junk inspection.
- **When `Junk-Blind`:** On `12–16`, **always swap your lowest card blindly** (**`+0.25` vs. `+0.69` passing**, saving **`0.44` points**); on `17+`, **Pass blindly**.
- **2-Card Vision & Touch-Move:** Late seats (`BTN`, `CO`, and `HJ` in 7–8p) inspect both `A` and `B` and should actively evaluate **`Switch Both`** 2-card combos. Early 1-card seats stuck with `12–16` after inspecting one unhelpful Junk card gain equity by blind-swapping their worst hole card into the uninspected Junk slot (`Touch-Move`).
- **Free-Play `BTN` (`D`) Table Read:**
  1. If **all non-folded Players busted**, **Stand immediately on any total** (`Dealer No-BJ Win = −2`).
  2. When all Player totals are visible at `D`'s turn (`highestExact`), **Stand immediately whenever `total >= highestExact`**—even below `17`—to guarantee **`−2` (`Dealer No-BJ Win`)** or **`−1` (`Win`)** with **`0%` bust risk**.
  3. If trailing `highestExact` at a negative score with a strictly lower non-busted hand (`saferBottom`) and `>= 45%` bust risk, Standing preserves a `+0` Push over a `+1` bust.

---

## 4. Level 3 — Press (`Card 1`), Overbooking (`+1`), and Table Curses

### 4.1 Card-1 Press Expected Value (`2× Rel`)

Because **Press** is declared after peeking **only at Card 1** (before Card 2 or Junk Chain), its exact expectation integrates all possible 2-card deals, Junk upgrades, and `Fold (0)` exits (since Folding voids Press):

| Card 1 Rank / Context | `E[Δ]` Press (`2×`) | `E[Δ]` No Press | Net Edge of Pressing | Optimal Decision |
| :--- | :---: | :---: | :--- | :--- |
| **`Card 1 = Ace` (Early Seat)** | **`−1.23`** | `−1.01` | **`−0.22` pts** | **PRESS** |
| **`Card 1 = Ace` (`CO`, 2-Card Read)** | **`−1.61`** | `−1.36` | **`−0.25` pts** | **PRESS** |
| **`Card 1 = Ace` (`BTN` / `D`)** | **`−1.05`** | `−0.97` | **`−0.08` pts** | **PRESS** |
| **`Card 1 = Ace` under `♣` Clubs** | **`−1.50`** | `−1.25` | **`−0.25` pts** | **PRESS** |
| **`Card 1 = Ace` under `♥` Hearts** | **`−1.59`** | `−1.52` | **`−0.07` pts** | **PRESS** |
| **`Card 1 = Ace` under `♠` Spades** | **`−1.43`** | `−1.34` | **`−0.09` pts** | **PRESS** |
| **`Card 1 = Ace` under `♦` Diamonds** | **`−1.18`** | `−0.78` | **`−0.40` pts** | **PRESS** *(avoid if `A♦` carries direct `+1` tax)* |
| **`Card 1 = 10/J/Q/K` (Early)** | `−0.09` | **`−0.10`** | `+0.01` worse | **Decline** (`38%` stiffs + `2× No-BJ D (+4)`) |
| **`Card 1 = 10/J/Q/K` (`CO` / `D`)** | `+0.07` / `+0.004` | **`+0.05`** / **`+0.000`** | `+0.02` / `+0.004` worse | **Decline** |
| **`Card 1 = 2–9`** | `+0.25..+0.90` | **`+0.08..+0.45`** | `+0.17..+0.47` worse | **Decline** |

**Rule of Thumb:** Press **strictly on uncursed `Card 1 = Ace`** (`!= ♠ Curse rank`, `!= A♦` under Diamonds). Stop pressing right below **`HFS`** (`S >= 3`, or `>= 4` in a 2-card Junk seat), where a `+2`/`+4` loss triggers immediate `HFS` + tier **`FP`**. If your Ace + Card 2 still bricks into an unrescuable stiff, **`Fold (0)` voids Press cleanly**.

### 4.2 Why Overbooking (`+1` Fee) Always Loses EV

Overbooking forces a non-Dealer Player to pay an immediate **`+1`** surcharge to turn two unequal cards into two weak single-card starts (and remains ineligible for `Two Blackjacks =−4`):

| Scenario | `E[Δ]` Overbook (`+1`) | `E[Δ]` Normal Play | Net Cost of Overbooking |
| :--- | :---: | :---: | :--- |
| **All Unequal Hands** | `+2.14` | **`+0.45`** | **`+1.69` pts worse** |
| **Soft `<= 17` Starts** | `+1.37` | **`+0.88`** | **`+0.49` pts worse** |
| **Stiff + `10/A` Split** | `+2.20` | **`+1.12`** | **`+1.08` pts worse** |
| **Under `♥` Hearts Bonus** | `+1.35` | **`+0.29`** | **`+1.06` pts worse** |
| **Under `♣` Clubs Push Tax** | `+2.70` | **`+0.80`** *(or `0` Fold)* | **`+1.90` pts worse** |

**Never Overbook**—treat unrescuable non-negative stiffs as **`Fold (0)`** spots instead of compounding `+1` + two weak starters.

### 4.3 Curse-Specific Adjustments

- **`♠` Spades (`+1` per Cursed Rank):** Value the cursed rank at `−1` full point during Junk Chain swaps (`~14` rank units); take marginal hits (`15–16`, `Soft 18`) more freely if swapping/hitting might ditch a cursed `♠` rank, and count `1` cursed hole card as an extra nudge toward `Fold (0)` on `12–16`.
- **`♥` Hearts (`−1` per Bonus Rank):** Swap aggressively *for* the bonus rank in the Junk Chain (even upgrading a `19` or keeping an extra low card with `−1` buffer), though never Overbook or Press non-Aces because of it.
- **`♦` Diamonds (`+1` per `♦` Card):** Every hit card adds **`+0.25`** expected score in Diamond tax (`~25%` of remaining deck is `♦`). Stand tighter on `15–17` when a `saferBottom` sits below you, keep initial Diamond-free hands together, and never Press an `A♦`.
- **`♣` Clubs (`+1` on Push):** Any middle finish (`Push`) becomes `+1`. Fold marginal `12–17` hands at `S >= 1–2`, and hit **`Soft 18`** more aggressively when tied with the known table high (`highestKnown === 18`).

---

## 5. Torture 31 Strategy (`3` Starting Cards, Target `31`, `A-10-10` BJ, `S27`)

### 5.1 Level 0 — Exact `S27` Survival Strategy

With `D` standing on all **`27+` (`S27`)**, Level 0 Survival DP mirrors Normal `S17` shifted upward by `+10`:

| Hand | Optimal Action | Mathematical Reason |
| :--- | :--- | :--- |
| **Hard `22`** | **Always Hit (`H12–S21`)** | Only `10` (`30.8%`) busts; non-tens stay alive or improve to `23–31`. |
| **Hard `23`** | **Stand vs. `H14–H16` \| Hit vs. `H12–H13, H17+`** | Standing only beats hitting inside `D`'s peak `35%–42%` hard bust zone (`H14–H16`). |
| **Hard `24–26`** | **Stand vs. `H12–H16` \| Hit vs. `H17+`** | Avoid high bust odds against `D` bust starts; hit aggressively vs. `H17+`. |
| **Hard `27+`** | **Always Stand** | Tying `D 27` wins `=0` reset (`9/13 = 69.2%` bust if hitting). |
| **Soft `27`** | **Stand vs. `H17` \| Hit vs. all others** | `+2.0%` survival edge matching Normal `Soft 17 vs. 7`. |
| **Soft `28`** | **Hit vs. `H19–H20` \| Stand vs. `H12–H18, S21`** | Ties survive cleanly to `=0`; `Soft 28` hits `0%` bust vs. `19–20`. |
| **Soft `29+`** | **Always Stand** | High survival vs. all Dealer hands. |

### 5.2 Levels 1–3 `Hard 27` vs. `S27`

Unlike Level 0 head-to-head `S27` (where `D` must stop at `27`), multi-player 3-card Junk-Chain tables regularly converge at **`28–31`** and `A-10-10` Blackjacks:
- **In Levels 1–3, Hit `Hard 27`** (`A, 2, 3, 4` = `30.8%` make `28–31`, verified by multi-thousand-match simulation to outperform standing `27` by `0.15–0.30` pts per match across T31 L1–L3), stopping on `27` only at the **`−3` Floor** or when a visible `22–26` hand is locked in strictly below you (`saferBottomExists`).
- **Always Stand `Hard 28+`** in Levels 2–3 (and in Level 1 at `S >= 0`; hit `Hard 28` in Level 1 **only** at `S <= −2`).

### 5.3 Double Down (`D`) & Triple Down (`T`) Expected Value

Because 3 starting cards give multi-hit pathways to `29–31`, locking into **1 card (`Double 2×`)** or **2 blind cards (`Triple 3×`)** against a 3-card Junk-Chain field suffers massive expected-score penalties:

| Action & Total | `E[Δ]` Action (`2×` / `3×`) | `E[Δ]` Hit (Normal) | Cost vs. Hitting |
| :--- | :---: | :---: | :--- |
| **Triple Down `13–21` (`3×`)** | `+1.27` to `+2.15` | **`+0.07` to `+0.57`** | **`+1.10` to `+1.65` pts worse** |
| **Double Down `18–23` (`2×`)** | `+0.16` to `+1.07` | **`+0.02` to `+0.46`** | **`+0.14` to `+0.61` pts worse** |
| **Double Down `Soft 20–23` (`2×`)** | `+0.18` to `+0.96` | **`+0.02` to `+0.42`** | **`+0.16` to `+0.54` pts worse** |

**Rule:** Hit `13–26` normally instead of doubling or tripling into `2×`/`3×` `Loss +2/+3` traps.

### 5.4 3-Hand Splits, Overbooking, and Card-1 Press

- **Split Strictly `A-A-A` (`3` Hands):** In Levels 2–3, splitting `A-A-A` launches 3 independent draws toward `A-10-10` Blackjack (`-2` / `-3` / `=-4` Breakthrough). **Never split `3× 2` through `3× 10`**—in particular, **`10-10-10` (`30`) averages `−0.26` standing vs. `+0.65` split across 3 hands (`0.91` pt swing)**! *(In Level 1 only, split `2-2-2..9-9-9` at `S >= +3`.)*
- **Overbooking (`3` Hands + `+1`):** Splitting 3 unequal cards into 3 hands at a `+1` surcharge loses across every hand class; **Fold (`0`)** hopeless `24–26` stiffs instead.
- **Level 3 `Card 1` Press Filter:** With 3 cards dealt pre-Junk, `Card 1 = 10` loses **`+0.16` to `+0.39` EV** when Pressed. Even **`Card 1 = A`** only wins EV under two specific Curses:

| Curse Suit (T31 `Card 1 = A`) | `E[Δ]` Press | `E[Δ]` No Press | Decision |
| :--- | :---: | :---: | :--- |
| **`♣` Clubs** | **`+0.37`** | `+0.46` | **PRESS** (`−0.09` pts; `2×` Win `-2` beats `+1` Push) |
| **`♦` Diamonds** | **`+0.26`** | `+0.37` | **PRESS** (`−0.11` pts, at `S <= 1` and if `Card 1 != ♦`) |
| **`♥` Hearts** | `−0.69` | **`−0.73`** | **Decline** (`+0.04` worse; Hearts bonus isn't doubled by Press) |
| **`♠` Spades** | `−0.06` | **`−0.08`** | **Decline** (`+0.02` worse) |
