---
title: "Mathematical Strategy Guide (Levels 0–3)"
description: "Per-level probability proofs, survival dynamic programming, expected-value tables, and optimal play charts for Torture Blackjack Levels 0–3."
---

# Torture Blackjack — Mathematical Strategy Guide

Because lower scores win in Torture Blackjack—and because every level alters how **Absolute (`=`)**, **Relative (`+/-`)**, **Bypass (`0`)**, and **Forfeit Points (`FP`)** interact—optimal decisions cannot rely on standard casino Blackjack heuristics. Every recommendation below is derived from exact single-deck probability trees and multi-player simulation across `10,000+` dealt hands per decision spot.

> **Notation:** `E[Δ]` denotes expected round score change (**more negative is better**). Positive values add points to your score; negative values reduce it.
>
> *For solved strategies on standalone variants (**Torture 31** and **Torture Freebet**), see [Game Variants](/docs/variants).*

---

## 1. Level 0 — Lowest-Non-Busted Survival Strategy (`S17`)

### 1.1 The Survival Objective Function

In Level 0, all non-busted hands at the table—**both non-Dealer Players and the Dealer**—are compared together at showdown under **S17** (Dealer hits `<= 16`, stands on all `17+`). A `Loss (+1)` hits whoever holds the sole or tied **lowest non-busted hand out of everyone at the table** (provided at least one surviving hand is strictly higher). Outside of a Natural 2-card Blackjack (`=-1` vs. Dealer non-BJ, or `=0` if the Dealer also holds Blackjack):

- **Beating everyone**, **tying for highest**, **finishing in the middle**, and **Dealer busting** (when you are not the lowest surviving player) all produce the exact same **`=0` reset**.
- **Lowest non-busted hand** and **Busting** both cost **`+1`**.

```text
E[Δ | no Natural BJ] = 0 · P(Survive / Push) + 1 · P(Lowest or Bust) = 1 − P(Survive)
```

In **Heads-Up (`2-max`)**, the lowest non-busted hand among everyone is mathematically identical to losing head-to-head to the Dealer. Thus, Heads-Up Level 0 survival DP strictly **maximizes total survival probability** `P(Total ≥ Dealer or Dealer busts)`.

In **Multi-Player (`3–8 max`)**, all Player hands are dealt face up. If an earlier seated player stands on a lower non-busted total (e.g., Seat 1 stood on `14` or `15`), a later player holding `16` or `Soft 17` already sits strictly above a frozen survivor (`frozenMinNonBust < ev.total`). In that spot, **Standing guarantees at least `Push (=0)` with `0%` bust risk**, completely eliminating the need to hit.

### 1.2 Exact `S17` Survival Play & Mathematical Edges

Every round begins from a fresh 52-card shuffle (`16` ten-value cards = `30.8%` ten density, `4` of each rank `2–9` and `A`). In Heads-Up (or when no earlier player sits below your total):

| Player Hand | Optimal Action | Mathematical Proof & Survival Edge vs. Alternative |
| :--- | :--- | :--- |
| **Hard `12`** | **Hit vs. ALL (`2–A`)** | Even vs. Dealer `4–6`, hitting beats standing by `+2.2%` (`4`), `+0.9%` (`5`), and `+1.4%` (`6`). Only a `10` (`16/52 = 30.8%`) busts; `69.2%` of draws turn `12` into `13–21` or keep hitting options alive. |
| **Hard `13`** | **Stand vs. `4–6` \| Hit vs. `2–3, 7–A`** | Standing vs. `4–6` wins by `+0.8%` to `+2.3%` (Dealer bust rate `39.7%–42.1%`). Against `2` (`+1.7%`) and `3` (`+0.5%`), hitting wins because the Dealer makes `17–21` cleanly too often (`~64.6%` / `62.4%`). |
| **Hard `14–16`** | **Stand vs. `2–6` \| Hit vs. `7–A`** | Against `2–6`, standing relies on the Dealer's `35.3%–42.1%` bust zone vs. risking `53.8%–61.5%` immediate player bust. Against `7–A`, Loss and Bust both cost `+1`, so hitting for `17–21` dominates *(unless an earlier player stood below you)*. |
| **Hard `17+`** | **Always Stand** | Hitting `17` busts `36/52 = 69.2%` of the time. Tying Dealer `17` awards the full `=0` reset (`P(Survive vs. 7) ≈ 63%`). |
| **Soft `17`** | **Stand vs. `7` \| Hit vs. `2–6, 8–A`** | Against `7`, the Dealer lands on `17` `~37%` of the time and busts `~26%` (`~63%` total survival standing vs. `~61%` hitting)—giving Standing vs. `7` a `+2.0%` survival edge. *(Stand vs. ALL if an earlier player stood on `<= 16`!)* |
| **Soft `18`** | **Stand vs. `2–8` and `A` \| Hit vs. `9, 10`** | Since ties reset to `=0`, Soft `18` survives Dealer `17–18` cleanly: Standing beats hitting vs. `A` by `+1.6%`. Hit only vs. `9` (`+3.8%`) and `10` (`+1.3%`). |
| **Soft `19+`** | **Always Stand** | High outright win/tie survival against every Dealer upcard. |

### 1.3 Score-State Mechanics (`=0` Swing & `-1` Buffer)

- **Deep Positive Deficits (`+3`, `+4`):** Because `=0` erases your entire accumulated deficit, non-bust survival carries huge swing equity (`-3` or `-4` net gain vs. `+1`), reinforcing patience on `14–16` vs. `2–6`.
- **Entering at `-1`:** Both Push (`=0`) and Loss/Bust (`+1`) put your score at `0`. Only another Natural Blackjack (`=-1` vs. non-BJ Dealer, `~4.6%` chance) preserves `-1`.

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

Because `Win` and `Push` scale by `−S` while `Loss` and `Bust` stay fixed at `+1`, the exact same hand flips sign depending on `S`:

- At `S = −2`, a `Push (=0)` **costs `+2` points** (`−2 → 0`), making Push worse than losing or busting (`+1`: `−2 → −1`).
- At `S = +4`, a `Push (=0)` **gains `−4` points** (`+4 → 0`), making survival worth nearly 4× as much as risking a `+1` bust (`+4 → +5`).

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

*Exception on `17` (and stiffs `12–16`):* If the Dealer or an already-completed Player shows a strictly weaker non-busted total (e.g., `14` or `15`), Standing guarantees you cannot finish lowest and locks in at least a `=0` Push.

### 2.3 Score-Driven Pair Splitting (`E[Final Score]`)

Splitting divides one `=0` / `+1` hand into **two independent outcomes**—creating variance that hurts when ahead (`S < 0`) and rescues when behind (`S >= +3`):

| Pair | Entering `S = −2` | Entering `S = 0` | Entering `S = +4` |
| :--- | :--- | :--- | :--- |
| **`A-A`** | **Keep** (`−0.72` vs. `−0.24` split) | **Split** (`−0.08` vs. `+0.37` keep) | **Split** (`+0.02` vs. `+1.82` keep, `−1.80` pts) |
| **`9-9` (`18`)** | **Keep** (`−0.68` vs. `+0.29` split) | **Keep** (`+0.65` vs. `+0.73` split) | **Split** (`+1.35` vs. `+2.64` keep, `−1.29` pts) |
| **`8-8` (`16`)** | **Keep** (`−0.86` vs. `+0.33` split) | **Keep** (`+0.66` vs. `+1.06` split) | **Split** (`+2.30` vs. `+2.94` keep, `−0.64` pts) |
| **`2-2` to `7-7`** | **Keep** | **Keep** | **Split** (saves `~0.4–0.5` pts via double reset shots) |
| **`10-10` (`20`)** | **Keep** | **Keep** (`−0.95` vs. `+0.21`) | **Keep** (`−0.18` vs. `+0.96` split) |

- **At `S <= −2`:** Never split any pair (any single `Push =0` or split `−1 + 1 = 0` destroys your `−2` lead).
- **At `S = 0` to `+2`:** Split `A-A` only (`=-2` BJ equity).
- **At `S >= +3`:** Split every pair except `10-10` (`2-2..9-9` and `A-A`).
- **Split Loss Rule (No Self-Shielding):** A hand only takes `Loss (+1)` if it is strictly below the table high and **`<= every other participant's non-busted hands`**. When splitting, **your own weaker split hand never shields your other split hand**—if your better split hand is worse than or equal to all opponents' hands, it takes `Loss (+1)` regardless of your lower hand.

### 2.4 Fold (`0`), `Junk-Blind` Cost, and Junk Chain Play

- **When to Fold (`0`):** Folding skips the round with `Δ = 0` and applies `Junk-Blind` next round (which costs `~+0.35–0.45` expected value in the following Junk turn).
  - At `S = 0` with an unrescuable `14–16` stiff: **Fold (`0`)** (`0.00` vs. `+0.73` playing, still net positive after `Junk-Blind`).
  - At `S = +1` against visible strong tables (`19+` or `BJ`): **Fold (`0`)** (`+1.00` vs. `+1.37`).
  - At `S >= +2`: **Never Fold (`0`)**—freezing a `+4` score locks `+4.00` and surrenders your `~38%` shot at an immediate `=0` or `=−1` wipe (playing `+4` averages `+3.24` vs. `+4.00` folding—saving `0.76` points).
- **Junk-Blind Dealer Carryover:** If you fold in the **Cutoff (`CO`)** and rotate into the **Dealer button (`BTN`)** in the next round, Junk-Blind does **not** consume your Dealer turn (since the Dealer inspects cards last); instead, it **carries past your Dealer turn** and enforces Junk-Blind on your subsequent non-Dealer turn.
- **Junk Chain:** Hunt `=−2` Blackjacks, `19–21`, and `A-A`. Never pass an `A` clockwise unless your resulting hand becomes `19–21` or Blackjack.

---

## 3. Level 2 — Relative Scoring (`+/-`), Free-Play Dealer, Floor & `FP`-First

### 3.1 How Relative Scoring Changes Every Edge

In Levels 2–3, standard hands pay **`Win −1`**, **`Push +0`**, **`Loss +1`**, **`Bust +1`**, while **`Lose to No-BJ Dealer (+2)`** severely punishes finishing behind a non-busted table-high Dealer **even if one or more standard players busted**. Final standings rank **cumulative `FP` strictly first**, with Score breaking ties only.

### 3.2 Hard `17`, Hard `18`, and the `−3` Floor Clamp

- **Hard `18`:** **Always Stand across all scores** (`+0.61` vs. `+0.70` hitting at `0`; `+0.64` vs. `+0.81` at `−3`). Unlike Level 1, losing `Push (+0)` does not reset `−2` or `−3` to `0`, whereas hitting `18` busts `76.9%` (`+1`).
- **Hard `17`:** **Hit Hard `17`** (`+0.68` vs. `+0.72` standing at `0`) except when:
  1. **You sit at the `−3` Floor:** A standard `Win (−1)` is clamped to `0` real improvement, whereas a `Bust (+1)` raises your score to `−2` (`+1` real damage). Consequently, Standing (`+0.72`) beats Hitting (`+0.76`) at `−3`.
  2. **A visible non-busted bottom hand sits below `17` (`saferBottomExists`):** When no unacted players remain, Standing guarantees you avoid `Loss (+1)`.

### 3.3 Pair Splitting & Split Sweep (`=-3`)

With the addition of the **Split Sweep (`=-3`)** bonus for winning both hands of a split (and `Two Blackjacks =-4` Breakthrough), splitting dynamics in Level 2 shift substantially:

| Pair Split (Level 2) | Split Expected Score | Keep / Hit Expected Score | Net Edge of Splitting |
| :--- | :---: | :---: | :--- |
| **`A-A`** | **`−1.54`** | `+1.12` | **`−2.66` pts** (`Two Blackjacks =−4` Breakthrough + `Sole BJ −3`) |
| **`9-9` (`18`)** *(3–8 max)* | **`+0.74`** | `+0.79` *(Stand)* | **`−0.05` pts** at `S = 0`; **`−0.40` pts** at `S = +3` (`Split Sweep =−3`) |
| **`9-9` (`18`)** *(Heads-Up, `S >= 1`)* | **`−0.04`** | `+0.22` *(Stand)* | **`−0.26` pts** (`Split Sweep =−3` upside vs. single Dealer) |
| **`8-8` (`16`)** *(Heads-Up)* | **`+0.47`** | `+0.53` *(Hit)* | **`−0.06` pts** (breaks dangerous `16` into two hitting starts) |
| **`8-8` (`16`)** *(3–8 max)* | `+0.98` | **`+0.67`** | `+0.31` worse (multi-player tables need `20+` to sweep) |
| **`2-2` to `7-7` / `10-10`** | `+0.45` to `+1.25` | **`−0.30` to `+0.68`** | `+0.55+` worse |

**Rules:**
- **`A-A`:** Always split across all table sizes and scores.
- **`9-9`:** Split across 3–8 player tables when non-negative (`S >= 0`), and in Heads-Up whenever `S >= 1` (relying on `Split Sweep =-3`).
- **`8-8`:** Split in Heads-Up (`2-max`); keep and hit in 3–8 seat games. Keep `2-2` through `7-7` and never split `10-10` (`20`).
- **Visibility:** Show both initial cards face up; 2nd card and 1st hit face down, 2nd+ hits face up. Your own split hands never shield each other against opponents.

### 3.4 Asymmetric Loss Shield on Doubles (`Win -2` / `Loss & Bust +1`)

Level 2 & 3 feature an **Asymmetric Loss Shield**: winning a double scores **`-2`** (`2×`), but losing or busting is shielded at **`+1`** (only `1×` damage). By capping downside risk at standard 1-unit damage while doubling win equity, **Hard `10` and Hard `11` become high-EV doubles across all table sizes**:

| Initial Total / Table Context | `E[Δ]` Double (`-2 / +1`) | `E[Δ]` Hit (Normal) | Double Down Advantage |
| :--- | :---: | :---: | :--- |
| **Hard `11`** *(All table sizes)* | **`−0.048`** | `+0.144` | **`−0.192` pts** (profitable across 2–8 seats) |
| **Hard `10`** *(All table sizes)* | **`+0.115`** | `+0.205` | **`−0.090` pts** (profitable across 2–8 seats) |
| **Hard `9`** *(Heads-Up, Unpressed)* | **`−0.011`** | `+0.052` | **`−0.063` pts** |
| **Soft `17–19`** *(Heads-Up, Unpressed)* | **`−0.081`** (`S18`) | `+0.010` (`S18`) | **`−0.091` pts** |
| **Hard `12–16`** | `+0.64` to `+0.71` | **`+0.28` to `+0.45`** | Taking hits strictly outperforms locking a 1-card stiff draw |

**Rules:**
- **Hard `10` and Hard `11`:** Always **Double Down** across all table sizes (including Free-Play Dealer when trailing `highestExact` and a player holds a Blackjack).
- **Heads-Up (`2-max`, Unpressed):** Also Double **Hard `9`** and **Soft `17–19`** at safe score margins (`S <= 1`).
- **Hard `12–16`:** Never double stiffs—multi-card hitting remains strictly superior.

### 3.5 Fold (`0`), `Junk-Blind`, Touch-Move, and Free-Play Dealer

- **Fold (`0`) vs. `Junk-Blind`:** With no `=0` reset to bail out high scores, **Fold (`0`)** unrescuable `14–16` stiffs at `S >= 0` (and `12–13` at `S >= +1` vs. strong tables/armed forfeits) to keep `0` damage and protect `FP`. Avoid unnecessary folds on salvageable `12–13` at `S = 0` when already unpressed to preserve next round's Junk inspection.
- **When `Junk-Blind`:** On `12–16`, **always swap your lowest card blindly** (`+0.25` vs. `+0.69` passing, saving `0.44` points); on `17+`, Pass blindly. If you folded in `CO`, Junk-Blind carries past your Dealer turn into your next non-Dealer turn.
- **2-Card Vision & Touch-Move:** Late seats (`BTN`, `CO`, and `HJ` in 7–8p) inspect both Junk Cards and should actively evaluate `Switch Both` 2-card combos. Early 1-card seats stuck with `12–16` after inspecting one unhelpful Junk card gain equity by blind-swapping their worst hole card into the uninspected Junk slot (`Touch-Move`).
- **Free-Play Dealer (`BTN`) Table Read:**
  1. If all non-folded Players busted, **Stand immediately on any total** (`Dealer No-BJ Win = −2`).
  2. When all Player totals are visible at the Dealer's turn (`highestExact`), **Stand immediately whenever `total >= highestExact`**—even below `17`—to guarantee `−2` (`Dealer No-BJ Win`) or `−1` (`Win`) with `0%` bust risk. (This applies even if one or more standard players busted!).
  3. If trailing `highestExact` at a negative score with a strictly lower non-busted hand (`saferBottom`) and `>= 45%` bust risk, Standing preserves a `+0` Push over a `+1` bust.

---

## 4. Level 3 — Press (`Card 1`), Overbooking (`+1`), and Table Curses

### 4.1 Card-1 Press Expected Value (`2× Rel`) & Direct Fold

Because **Press** is declared after peeking only at Card 1 (before Card 2 or Junk Chain), eligible Players may choose **Press**, **No Press**, or **Fold (`0`)** directly:
- **Direct Fold (`0`) off Card 1:** If your score is `>= 0` and Card 1 is an unhelpful stiff under a penalizing table curse, you can declare **Fold (`0`)** immediately off Card 1 without risking further damage or seeing Card 2.
- **Score Cap:** Pressing is **strictly banned at any negative score (`< 0`)** (not just at the `-3` floor), preventing players from running up extreme negative leads with zero risk.
- **Press Doubling:** Doubles all **Relative (`+/-`)** modifiers only (Win `-1 → -2`, Double Win `-2 → -4`, Loss/Bust `+1 → +2`, Lose No-BJ Dealer `+2 → +4`). Does not double Absolute outcomes (`=-4`, `=-3`), Overbook `+1`, or Curses.

| Card 1 Rank / Context | `E[Δ]` Press (`2×`) | `E[Δ]` No Press | Net Edge of Pressing | Optimal Decision |
| :--- | :---: | :---: | :--- | :--- |
| **`Card 1 = Ace` (Early Seat)** | **`−1.23`** | `−1.01` | **`−0.22` pts** | **PRESS** |
| **`Card 1 = Ace` (`CO`, 2-Card Read)** | **`−1.61`** | `−1.36` | **`−0.25` pts** | **PRESS** |
| **`Card 1 = Ace` (`BTN` / Dealer)** | **`−1.05`** | `−0.97` | **`−0.08` pts** | **PRESS** |
| **`Card 1 = Ace` under `♣` Clubs** | **`−1.50`** | `−1.25` | **`−0.25` pts** | **PRESS** |
| **`Card 1 = Ace` under `♥` Hearts** | **`−1.59`** | `−1.52` | **`−0.07` pts** | **PRESS** |
| **`Card 1 = Ace` under `♠` Spades** | **`−1.43`** | `−1.34` | **`−0.09` pts** | **PRESS** |
| **`Card 1 = Ace` under `♦` Diamonds** | **`−1.18`** | `−0.78` | **`−0.40` pts** | **PRESS** *(avoid if `A♦` carries direct `+1` tax)* |
| **`Card 1 = 10/J/Q/K` (Early)** | `−0.09` | **`−0.10`** | `+0.01` worse | **Decline** (`38%` stiffs + `2× No-BJ Dealer (+4)`) |
| **`Card 1 = 10/J/Q/K` (`CO` / Dealer)** | `+0.07` / `+0.004` | **`+0.05`** / **`+0.000`** | `+0.02` / `+0.004` worse | **Decline** |
| **`Card 1 = 2–9`** | `+0.25..+0.90` | **`+0.08..+0.45`** | `+0.17..+0.47` worse | **Decline** |

**Rule of Thumb:** Press **strictly on uncursed `Card 1 = Ace`** (`!= ♠ Curse rank`, `!= A♦` under Diamonds). Stop pressing right below `HFS` (`S >= 3`, or `>= 4` in a 2-card Junk seat), where a `+2`/`+4` loss triggers immediate `HFS` + tier `FP`. If your Ace + Card 2 still bricks into an unrescuable stiff, you can exit cleanly with `Fold (0)` before swapping.

### 4.2 Why Overbooking (`+1` Fee) Always Loses EV

Overbooking forces a non-Dealer Player to pay an immediate `+1` surcharge to turn two unequal cards into two weak single-card starts (and remains ineligible for `Two Blackjacks =−4`):

| Scenario | `E[Δ]` Overbook (`+1`) | `E[Δ]` Normal Play | Net Cost of Overbooking |
| :--- | :---: | :---: | :--- |
| **All Unequal Hands** | `+2.14` | **`+0.45`** | **`+1.69` pts worse** |
| **Soft `<= 17` Starts** | `+1.37` | **`+0.88`** | **`+0.49` pts worse** |
| **Stiff + `10/A` Split** | `+2.20` | **`+1.12`** | **`+1.08` pts worse** |
| **Under `♥` Hearts Bonus** | `+1.35` | **`+0.29`** | **`+1.06` pts worse** |
| **Under `♣` Clubs Push Tax** | `+2.70` | **`+0.80`** *(or `0` Fold)* | **`+1.90` pts worse** |

**Never Overbook**—treat unrescuable non-negative stiffs as `Fold (0)` spots instead of compounding `+1` + two weak starters.

### 4.3 Curse-Specific Adjustments

- **`♠` Spades (`+1` per Cursed Rank):** Value the cursed rank at `−1` full point during Junk Chain swaps (`~14` rank units); take marginal hits (`15–16`, `Soft 18`) more freely if swapping/hitting might ditch a cursed `♠` rank, and count `1` cursed hole card as an extra nudge toward `Fold (0)` on `12–16`.
- **`♥` Hearts (`−1` per Bonus Rank):** Swap aggressively *for* the bonus rank in the Junk Chain (even upgrading a `19` or keeping an extra low card with `−1` buffer), though never Overbook or Press non-Aces because of it.
- **`♦` Diamonds (`+1` per `♦` Card):** Every hit card adds `+0.25` expected score in Diamond tax (`~25%` of remaining deck is `♦`). Stand tighter on `15–17` when a `saferBottom` sits below you, keep initial Diamond-free hands together, and never Press an `A♦`.
- **`♣` Clubs (`+1` on Push):** Any middle finish (`Push`) becomes `+1`. Fold marginal `12–17` hands at `S >= 1–2`, and hit `Soft 18` more aggressively when tied with the known table high (`highestKnown === 18`).

### 4.4 Threshold-Equal FP System Strategy (`FP = Threshold`)

When playing under the **Threshold-Equal FP Variant** (`FP = threshold`):
- **Lowering the `Card 1 = Ace` Press Ceiling:** Never Press at `Score >= 2` because unpressed losses cross `LFS` (`3 FP`), and pressed losses/Dealer No-BJ wins can catapult you instantly into Forfeit 2 (`6 FP`) or higher. Only Press at `Score = 0` or `1`.
- **Tighter `Fold (0)` at Threshold Gates (`t_k - 1`):** With `LFS = 3` costing `3 FP` instead of `1 FP`, holding unrescuable stiffs (`13–16`) at `Score = +2` (`LFS - 1`) requires an automatic Fold (`0`). Risking `3 FP` to save 1 point of score is mathematically disadvantageous.
- **Extinction of HFS Suicide Resets:** Hitting `HFS` awards `14 FP` (or top threshold FP), making high-score debt wipeouts catastrophic. Players must play defensively near the top threshold (standing on stiffs, avoiding doubles).
- **Scaled Match Formats:** End conditions (`FP-out`) must scale to `20–30 FP` to prevent premature elimination.

### 4.5 Level 3 Curse Exposure Strategy (*Excluding All-Cards-Cursed Hands*)

When holding a mixed starting hand (at least one cursed/bonus card and at least one clean card), choosing which card to expose dictates your opponents' perception of your risk profile:

#### Bonus Rank (`♥` Hearts Bonus: `−1` per Bonus Rank)

- **When to Expose the Bonus Card:**
  - **High/Mid Bonus Ranks (`♥10`, `♥K`, `♥A`, `♥8–9`):** **Always expose the bonus rank.** Exposing `♥10` or `♥A` projects an impenetrable made total plus an automatic `−1` point deduction cushion. Opponents realize that beating your total requires extreme risk, prompting defensive stands on stiffs and giving you the win.
- **When NOT to Expose the Bonus Card:**
  - **Low Bonus Ranks (`♥2–5`):** **Do NOT expose a low Hearts card** if your clean card is a `10` or `Ace`. Exposing `♥3` signals a weak starting total, giving the Dealer or opponents the green light to hit freely. Concealing the low Hearts card keeps your real total obscure and deploys the `−1` bonus as a surprise showdown weapon.

#### Cursed Rank (`♠` Spades Penalty: `+1` per Cursed Rank / `♦` Diamonds Penalty: `+1` per Card)

- **When to Expose the Cursed Card:**
  - **Planned Junk Swap:** If your intention during the Junk Chain is to swap away the cursed card, exposing it is costless—it will be discarded before showdown, leaving opponents reacting to ghost information.
  - **Baiting with Hidden Strength:** If your clean card is an `Ace` or strong `10`, exposing a low cursed card (`♠4` or `♦5`) tricks opponents into thinking you are crippled by penalty points, baiting them into standing prematurely on inferior totals.
- **When NOT to Expose the Cursed Card:**
  - **Holding a Monster Uncursed Card:** If you hold `♠K` + `A♣`, exposing the `A♣` projects immediate natural 21 authority, whereas exposing `♠K` broadcasts an active `+1` penalty and reveals your vulnerability.
  - **Under `♦` Diamonds Suit Penalty:** Never expose a Diamond if you hold a clean alternative; keeping Diamonds hidden forces opponents to play blind against your actual penalty risk.

---

## 5. Card Exposure Strategy Across Variants

Upcard exposure rules create distinct strategic incentives across game variants:

| Variant | Positions Exposing Cards | Strategic Principles for Selecting Upcards |
| :--- | :--- | :--- |
| **Torture Blackjack** | `BTN` (2–8p: 1 card)<br/>`CO` (5–8p: 1 card)<br/>`HJ` (7–8p: 1 card) | **Expose Ace or 10-Value:** Forces table into defensive mode.<br/>**Expose 7–9:** Signals made hand without revealing exact strength.<br/>**Conceal Stiffs (2–6):** Revealing a stiff invites aggressive hitting from subsequent players. |
| **Torture 31** | `BTN` (2–8p: 2 cards)<br/>`CO` (2–6p: 1 card, 7–8p: 2 cards)<br/>`HJ` (5–8p: 1 card)<br/>`LJ` (7–8p: 1 card) | **Exposing 2 Cards:** Expose `20+` base (`10-10`, `A-10`, `9-10`) to force opponents to chase `28–31`. When holding made `30/31`, expose `A + 10` to threaten Blackjack while keeping the kicker hidden. On pairs (`8-8-X`), expose the pair.<br/>**Exposing 1 Card:** Always expose `10` or `A` if held; avoid exposing low cards (`2–5`). |
| **Torture Freebet** | Same positions as Torture Blackjack | **Expose Ace or Free Split Pairs:** Signals Free Split or Free Double danger, forcing conservative play from the table. |
| **Torture Duel** | `BTN` exposes 1 card;<br/>`CO` is completely hidden | **As Dealer (`BTN`):** Expose an Ace or 10 to freeze `CO` into standing on marginal totals (12–16).<br/>**As Player (`CO`):** Exploit complete opacity—the Dealer cannot read your total and must play strictly by mathematical odds. |

---

## 6. Game Variants Strategy

Solved EV tables, rules, and level strategies for **Torture 31**, **Torture Freebet**, and **Torture Duel** are covered in detail in [Game Variants](/docs/variants).
