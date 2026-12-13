---
title: "Game Variants (Torture 31, Torture Freebet & Torture Duel)"
description: "Complete rules and solved mathematical strategy for standalone Torture Blackjack variants: Torture 31, Torture Freebet, and Torture Duel."
---

# Game Variants

Alongside standard **Torture Blackjack**, Play Bots features three standalone variants selectable from the **Start Game** menu on the Home screen: **Torture 31**, **Torture Freebet**, and **Torture Duel**.

## Variant Definitions & Terminology

| Term | Definition |
| :--- | :--- |
| **Free Split & Free Hand** *(Freebet)* | In **Torture Freebet** *(Levels 2–3)*, splitting any non-10 equal-value pair (`2-2..9-9`, `A-A`) grants a **Free Split** and turns Hand 2 into a **Free Hand** (`Win -1`, `BJ -2/-3`, `Loss +0`, `Bust +0`). Similar to casino Free Bet Blackjack, splitting any 10-value cards (including `10-10`, `J-J`, `Q-Q`, `K-K`, and mixed 10s like `K-Q`, `J-10`) is **not free** and requires a standard paid split (`Loss/Bust +1` on both hands). |
| **Free Double** *(Freebet)* | In **Torture Freebet**, every Double Down is free (`Win -2`, `Loss/Bust +1` shielded as normal, or `Lose to No-BJ Dealer +2`). |
| **Dealer 22 Push** *(Freebet)* | In **Torture Freebet**, if and only if the Dealer busts out with exact **`22`**, all non-busted, non-Blackjack player hands push and score **`+1`**. Normal middle pushes remain `+0`. |

---

## 1. Torture 31

### 1.1 Rules & Core Changes

**Torture 31** raises the target total from `21` to `31` and deals **3 starting cards** instead of `2`. All standard Level 0–3 mechanics (Fresh per-round shuffle, Junk Chain, Fold, Forfeits, Backward Positions, Press, Overbooking, and Table Curses) apply unless overridden below.

- **Target Total & Bust:** Target is **31**. Any hand exceeding `31` busts immediately.
- **The Deal:** Every Participant starts with **3 cards** (`2 up + 1 down` for the Dealer in Level 0; all `3` cards face down in Levels 1–3).
- **Card Exposure Rules (Levels 1–3):**
  - **2–4 Players:** `BTN` exposes **2 cards**; `CO` exposes **1 card**.
  - **5–6 Players:** `BTN` exposes **2 cards**; `CO` and `HJ` expose **1 card** each.
  - **7–8 Players:** `BTN` and `CO` expose **2 cards** each; `HJ` and `LJ` expose **1 card** each.
  *(All earlier seats stay completely hidden. Independent Junk Card vision: `BTN` in 2–8p, `CO` in 5–8p, and `HJ` in 7–8p inspect both Junk Cards; all other seats inspect 1 Junk Card).*
- **Blackjack (`A-10-10`):** Only an **Ace + any two 10-value cards** (`10`, `J`, `Q`, or `K`—such as `A♠-K♥-10♣` or `A♦-Q♦-J♠`) counts as a **Blackjack**. In Levels 1–3, an immediate `A-10-10` formed after a Split or Overbook also counts as a Blackjack for scoring.
- **Non-Blackjack 31s (`A-A-9` & `4+`-Card `31`):** Any `31` other than `A-10-10`—including `A-A-9` and any `4+`-card `31`—is a regular **31**, ties other non-Blackjack `31`s, and **loses to Blackjack (`A-10-10`)**.
- **Dealer Rule (`S27`):** In Levels 0–1, the Dealer must **Stand on Soft 27 or higher (`S27`)** and **Hit on 26 or lower**. In Levels 2–3, the Dealer has Free Play (with bot logic anchored to the `S27` baseline plus table reads).

### 1.2 Splits, Sextuple Splits, Doubles & Triples

- **Standard Splits (Pair & 3-of-a-Kind):**
  - **Pair Split (2 Hands):** Any starting hand holding **any matching pair** (e.g., `8-8-2`, `A-A-6`, `K-Q-5`, excluding Natural Blackjacks `A-10-10`) may split into **two 3-card hands**: the Player **only needs to show their pair** face up (Hand 1 keeps paired card #1 + the unpaired 3rd card + 1 newly dealt card; Hand 2 keeps paired card #2 + 2 newly dealt cards; the unpaired 3rd card keeps its prior hidden or Upcard state). In Levels 1–3, the **2nd and 3rd cards** in each split hand are **face down**, and **all hits are dealt face up**.
  - **3-of-a-Kind Split (3 Hands):** Starting hands where **all 3 cards share the same point value** (e.g., `7-7-7` or `K-Q-10`) split into **three 3-card hands**: the Player must **show their full 3-card hand face up**, the **2nd and 3rd cards** dealt to each split hand are **face down** (`6` new cards total), and **all hits are dealt face up**.
  - **Split Sweep (`=-3`) & Triple Split Sweep (`=-4`):** Winning both hands of a 2-hand split awards **Split Sweep (`=-3`)** (resets score to `-3`, or preserves any deeper active Temporary Floor). Winning all 3 hands of a 3-of-a-kind split awards **Triple Split Sweep (`=-4`)**, triggering a **Breakthrough** and lowering your active Temporary Floor to `-4`.
- **Sextuple Split *(Levels 2–3, replaces Quad Split)*:** Mandatory when holding **2 three-of-a-kinds** (e.g., `4-4-4` + `2-2-2`) or **3 pairs** (e.g., `7-7` + `5-5` + `2-2`) across `6` cards. The Player shows **all 6 base cards face up**, the Dealer deals the **2nd and 3rd cards** to each of the **6 separate hands face down**, and **all hits are dealt face up**, competing strictly against the Dealer (`True Sweep (6-0-0) =-5`, `Apex (6× 31) =-7`, `God (6× BJ) =-8`, `Freefall (0-0-6) =max(LFS, previous score + 3)`, or `=(Losses - Wins)`).
  - **Split Save:** If a Player draws their 6th card which causes them to bust yet the 6 cards qualify for a Sextuple Split, the Player performs the Sextuple Split instead of taking the bust penalty.
  - **No Sextuple Splits from Hit Split Hands:** If a Player performs a standard split, then hits on a single split hand and reaches 6 cards, that hand **cannot** Sextuple Split (Sextuple Splits trigger immediately when splitting/overbooking into 6 initial cards across 2–3 hands, or on an unsplit hand drawing its 6th card).
  - **Sextuple Split Evasion Penalty:** If a Player avoids a mandatory Sextuple Split intentionally, they receive a **`+1 Bust`** and a **`+2 Penalty`** (total **`+3`**), and are immediately declared **Junk-Blind** for their next non-Dealer turn. Dealing all cards strictly in a horizontal line allows players to catch anyone attempting to swap card order.
- **Double Down (`D`) *(Levels 2–3)*:** Available on an initial 3-card hand, after a standard Split, or **after exactly 1 hit** (unavailable on Sextuple Splits). Deals **1 face-up card placed sideways** with an **Asymmetric Loss Shield**: winning scores **`-2`** (`2×`), a doubled Push stays **`+0`**, and **Loss or Bust is shielded at `+1`** (only `1×`). Stacks with **Press** in Level 3 to `-4` Win / `+2` Loss.
- **Triple Down (`T`) *(Levels 2–3)*:** Available on an initial 3-card hand or immediately after a standard Split with **0 hits only** (unavailable after hitting or on Sextuple Splits). Deals **2 face-up cards placed sideways, vertically next to each other** (stacked vertically, both rotated sideways) with an **Asymmetric Loss Shield**: winning scores **`-3`** (`3×`), a tripled Push stays **`+0`**, and **Loss or Bust is shielded at `+2`** (only `2×`). Stacks with **Press** in Level 3 to `-6` Win / `+4` Loss.
- **Level 3 Overbooking (`+1`):** A non-Dealer Player whose 3 starting cards have all distinct point values may **Overbook (`P`)** for a `+1` penalty—showing their **full 3-card hand face up** and splitting into **3 separate 3-card hands** whose **2nd and 3rd cards are dealt face down** (all hits dealt **face up**). No manual resplits; ineligible for `Two Blackjacks (=-4)`, `Triple Split Sweep (=-4)`, or `Split Sweep (=-3)`.
- **Junk Chain:** Players swap with any of their **3 starting cards** (`1` card swap in Level 1; in Levels 2–3, swap `1` hole card with either face-down Junk Card or **Switch Both** by exchanging any `2` hole cards for both Junk Cards). Exposing seats flip their designated Upcard(s) face up. *(In Play Bots, 1-card readers press `1`/`2` to inspect Junk `A`/`B`, then `1–3` swaps `A` and `4–6` swaps `B`; Switch Both (`B`) opens the pair picker `1–3`.)*

### 1.3 Torture 31 Solved Strategy (Levels 0–3)

#### Level 0 Exact `S27` Survival Strategy

Because the Dealer stops on `27+` (`S27`) and ties reset to `=0`, Level 0 Survival DP mirrors normal `S17` shifted up by `+10`:

| Hand | Optimal Action | Mathematical Reason |
| :--- | :--- | :--- |
| **Hard 22** | **Always Hit** | Only a `10` (`30.8%`) busts; non-tens improve toward `23–31`. |
| **Hard 23** | **Stand vs. `14–16` \| Hit vs. `12–13, 17+`** | Standing only wins inside the Dealer's peak `35%–42%` hard bust zone. |
| **Hard 24–26** | **Stand vs. `12–16` \| Hit vs. `17+`** | Let weak Dealer starts bust; hit aggressively against `17+`. |
| **Hard 27+** | **Always Stand** | Tying Dealer `27` resets to `=0`; hitting `27` busts `69.2%` of the time. |
| **Soft 27** | **Stand vs. `17` \| Hit vs. all others** | `+2.0%` survival edge matching normal `Soft 17 vs. 7`. |
| **Soft 28** | **Hit vs. `19–20` \| Stand vs. `12–18, Soft 21`** | Ties survive to `=0`; `Soft 28` hits with `0%` bust risk vs. `19–20`. |
| **Soft 29+** | **Always Stand** | High survival against every Dealer start. |

#### Levels 1–3 Multi-Player Adjustments, Splits & Doubles/Triples

- **Hit Hard 27 in Levels 1–3:** Unlike Level 0 head-to-head `S27`, multi-player 3-card Junk Chain tables regularly reach `28–31` and `A-10-10` Blackjacks. **Hit Hard 27** (`A, 2, 3, 4` = `30.8%` make `28–31`, outperforming standing by `0.15–0.30` pts per match), stopping on `27` only at the `-3` Floor or when a visible `22–26` hand sits strictly below you. **Always Stand Hard 28+** in Levels 2–3 (and in Level 1 at `S >= 0`; hit `Hard 28` in Level 1 only at `S <= -2`).
- **Double Down (`-2 / +1`) & Triple Down (`-3 / +2`) Solved Strategy *(Levels 2–3)*:**
  - **All Table Sizes (3–8 Seats & Heads-Up):** With the shielded loss at `+1`, **Double Hard 20** (`+0.118` vs `+0.166` hit) and **Hard 21** (`-0.129` vs `+0.054` hit) across all seats (both 0-hit and 1-hit hands), plus 0-hit **Soft 21** in 3–8 seat games (`-0.131` vs `-0.094` hit). Never Triple in 3–8 seat games.
  - **Heads-Up (`2-max`, Unpressed):** Double **Hard 20–21** vs ALL Dealer upcards. Whenever the Dealer exposes `<= 9` (guaranteeing zero `10`s and zero `A`s), play aggressively at safe Forfeit margins (`S <= 1`):
    - **Triple Down (`-3 / +2`, `0` Hits Only):** **Triple `Soft 16–23`** (`S16`: `+0.03` vs. `+0.47` hit; `S18`: `-0.17` vs. `+0.49`; `S20`: `-0.42` vs. `+0.04`; `S21`: `-0.39` vs. `-0.19`; `S22`: `+0.18` vs. `+0.31`). Always Hit `Soft 24+` and never Triple Hard hands.
    - **Double Down (`-2 / +1`):** Also Double **Hard 19**, 0-hit **Hard 22**, and 4-card **Soft 20–21**.
  - **Free-Play Dealer:** As the Free-Play Dealer, Double **Hard 20 and Hard 21** when trailing `highestExact` and `Dealer No-BJ Win` is not live.
- **Pair & 3-of-a-Kind Splits (Split Sweep `=-3` / `=-4`):**
  - **Split `A-A-A` (`3` Hands):** Averages `-0.135` split vs `+0.040` kept, hunting `A-10-10` and `Triple Split Sweep (=-4, Breakthrough)`.
  - **Split `A-A-X` (`2` Hands):** Split any pair of Aces with a 3rd non-Ace (except `A-A-8` and `A-A-9` which already make made `30`/`31`). E.g., `A-A-10` (`22`): `-0.672` split vs `+0.196` hit (`-0.868` pt advantage!).
  - **Split `9-9-10` and `10-10-8` (`28`):** Splitting `9-9-10` (`+0.664` split vs `+0.797` stand) and `10-10-8` (`+0.640` split vs `+0.816` stand) captures massive value through `Split Sweep (=-3)`.
  - Never split low pairs without Aces or `9-9`/`10-10` on `28`. *(In Level 1 only, split `2-2-2..9-9-9` when `S >= +3`.)*
- **Never Overbook (`+1`):** Splitting 3 unequal cards into 3 hands at a `+1` fee loses across every hand class; **Fold (`0`)** hopeless `24–26` stiffs instead.
- **Level 3 `Card 1` Press Filter:** `Card 1 = 10` loses `+0.16` to `+0.39` EV when Pressed. `Card 1 = A` only profits under two Table Curses:

| Curse Suit (T31 `Card 1 = Ace`) | `E[Δ]` Press | `E[Δ]` No Press | Optimal Decision |
| :--- | :---: | :---: | :--- |
| **`♣` Clubs** | **`+0.37`** | `+0.46` | **PRESS** (`-0.09` pts; `2×` Win `-2` offsets `+1` Push) |
| **`♦` Diamonds** | **`+0.26`** | `+0.37` | **PRESS** (`-0.11` pts, at `S <= 1` and if `Card 1 != ♦`) |
| **`♥` Hearts** | `-0.69` | **`-0.73`** | **Decline** (`+0.04` worse; Hearts bonus does not double) |
| **`♠` Spades** | `-0.06` | **`-0.08`** | **Decline** (`+0.02` worse) |

---

## 2. Torture Freebet (`Levels 2–3 Only`)

### 2.1 Rules & Freebet Mechanics

**Torture Freebet** applies to **Level 2 and Level 3 only** (Level 0 and Level 1 are disabled). Every rule of Level 2 or Level 3 Torture Blackjack remains active with three changes:

- **Free Splits (All Pairs Except Any 10s):**
  - Any non-10 equal-value pair (`2-2` through `9-9` and `A-A`) splits for free (**Free Split**).
  - **Hand 1** plays at normal paid stakes (`Win -1`, `Blackjack -2/-3`, `Loss +1`, `Bust +1`, or `Lose to No-BJ Dealer +2`).
  - **Hand 2** is a **Free Hand** (`Win -1`, `Blackjack -2/-3`, **`Loss +0`**, **`Bust +0`**)—so losing both split hands scores only `+1` total instead of `+2`. Remember that a Loss checks every other participant's live hands: **your weaker Free Hand (`Hand 2`) never shields `Hand 1` from taking a Loss (`+1`)** if `Hand 1` is worse than or equal to every other participant's hands!
  - **Any 10-Value Pairs (`10-10`, `J-J`, `Q-Q`, `K-K`, and mixed 10s like `K-Q`, `J-10`):** Just like in casino Free Bet Blackjack, splitting any 10-value cards is **not free** and requires a **standard paid split** (`Loss/Bust +1` on both hands).
  - **Split Sweep (`=-3`):** Winning both split hands (`2-0`, whether Free Split or standard paid split) awards **Split Sweep (`=-3`)**, resetting score to `-3` (or preserving any deeper active Temporary Floor).
- **Free Double Down (`Free Double`):**
  - Every **Double Down** (initial 2-card hand or DAS, for Players or Free-Play Dealer) is free.
  - Winning a Free Double scores **`-2`** (multiplied to `-4` on Press), whereas losing or busting is shielded at **`+1`** (only `1×`, or `Lose to No-BJ Dealer +2` if applicable).
- **Dealer 22 Push (`Push +1` to All Players):**
  - If and only if the **Dealer** busts out with exact **`22`**, **all remaining live (non-busted, non-Blackjack) player hands push and score `+1`** (`Dealer 22 Push +1`).
  - When the Dealer does **not** land on `22`, normal middle pushes remain **`+0`** for everyone (even if you used Free Splits or Free Doubles).
  - **Blackjacks (`A-10`)** still win (`-2` or `-3`) against Dealer `22`, already-busted hands keep their bust result (`+1` paid / `+0` Free Hand), and folded seats remain `0`.

### 2.2 Torture Freebet Solved Strategy & EV Math

Because normal middle pushes stay `+0` and **Dealer `22` (`~1.5%–2.5%` under Free-Play Dealer)** taxes all live players equally rather than per-action, Torture Freebet removes the multi-player middle-push trap and makes **every non-5, non-10 Free Split** and **Hard `10`/`11` Free Double** profitable across **all table sizes (`2–8` seats)**.

#### Pairs & Free Doubles EV Table (`6-max` and `2-max`)

Exact Level 2 expected round deltas (`4,000+` simulated deals per cell):

| Pair / Spot (`6-max`) | Free Split / Free Double `E[Δ]` | Keep / Hit `E[Δ]` | Optimal Multi-Player Action |
| :--- | :---: | :---: | :--- |
| **`A-A`** | **`-1.133`** | `+0.445` | **Free Split** (`-1.579` pt edge) |
| **`9-9`** | **`+0.498`** | `+0.901` *(Stand `18`)* | **Free Split** (`-0.402` pt edge) |
| **`8-8`** | **`+0.645`** | `+0.741` | **Free Split** (`-0.096` pt edge) |
| **`7-7`** | **`+0.592`** | `+0.718` | **Free Split** (`-0.126` pt edge) |
| **`6-6`** | **`+0.569`** | `+0.676` | **Free Split** (`-0.107` pt edge) |
| **`5-5`** | `+0.534` | **`+0.363`** *(Free Double `10`)* | **Keep `10` & Free Double** (`-0.171` pt edge) |
| **`2-2`, `3-3`, `4-4`** | **`+0.499` to `+0.534`** | `+0.628` to `+0.719` | **Free Split** (`-0.13` to `-0.18` pt edge) |
| **`10-10`** *(Paid Split)* | `+0.413` | **`-0.093`** | **Keep & Stand `20`** (never split `20`) |
| **Hard `11`** | **`+0.219`** | `+0.264` | **Free Double** (`-0.045` pt edge) |
| **Hard `10`** | **`+0.363`** | `+0.396` | **Free Double** (`-0.033` pt edge) |
| **Hard `9`** | `+0.720` | **`+0.551`** | **Hit** (`1`-card lock hurts weak `2–7` draws) |
| **Soft `18`** | `+0.673` | **`+0.498`** *(Hit vs. `+0.634` Stand)* | **Hit** |
| **Soft `13–17`** | `+0.70` to `+0.72` | **`+0.44` to `+0.55`** | **Hit** |

In **Heads-Up (`2-max`)**, the exact same clean rule holds with even larger split/double edges:
- **Free Split** all pairs except `5-5` and `10-10`: `A-A` (`-1.230` vs `+0.413`), `9-9` (`+0.327` vs `+1.034`), and `2-2..4-4`, `6-6..8-8` (`+0.300..+0.425` vs `+0.628..+0.740`).
- **Keep `5-5` (`10`) & `10-10` (`20`):** Free Double `10` (`+0.239` vs `+0.333` split); Stand `20` (`-0.371` vs `+0.287`).
- **Free Double** **Hard `11`** (`+0.212` vs `+0.254`) and **Hard `10`** (`+0.239` vs `+0.307`); **Hit** Hard `9`, Soft `<= 17`, and Soft `18` (`+0.58–+0.69` vs `+1.173` Stand).

#### Free-Hand Play (`Hand 2`) & Level 3 `Card 1` Press

- **No Multi-Player Shielding (`Hand 2` Never Shields `Hand 1`):** Because a Loss requires losing to or tying every **other** participant's non-busted hands, leaving `Hand 2` weak (`12–17` below `Hand 1`) does **not** shield `Hand 1` from taking `Loss (+1)`.
- **Aggressive Free-Hand Hitting:** Because `Hand 2` busts/loses for **`+0`**, avoids Dealer `22` (`+1`) when busted, and scores **`-1`** on Wins (`=-3` Split Sweep if `Hand 1` also wins), **Hit `Hand 2` aggressively through `18`** (and hit **`19`** in `2-max` or when an active opponent shows `20+`; hit Soft hands through `19`). Note that `Hand 2` busting no longer cancels `Lose to No-BJ Dealer (+2)` on `Hand 1`.
- **Level 3 `Card 1` Press (`6-max`):** Press strictly on uncursed **`Card 1 = Ace`** (`-1.343` vs `-1.210`); decline `10/J/Q/K` (`+0.132` vs `-0.043`) and `2–9` (`+0.83..+0.88` vs `+0.45..+0.52`).

---

## 3. Torture Duel (`Levels 2–3 Only`)

### 3.1 Overview & Position Setup

**Torture Duel** is a strictly 2-player variant (**1 Player vs. 1 Dealer**: `CO` vs. `BTN`). It uses standard card values and Level 2/3 mechanics, but replaces table-wide relative ranking with a direct, zero-sum heads-up duel. *(This variant is unavailable in Levels 0 and 1).*

- **Seats:** There are only two seats: **`BTN`** (the Dealer) and **`CO`** (the Player).
- **The Button:** Rotates clockwise after every round, alternating Dealer responsibilities.
- **Exposure Rules:** The `BTN` (Dealer) exposes **1 Upcard** face up and inspects **2 Junk Cards**. The `CO` (Player) stays **completely hidden** and inspects **1 Junk Card**.
- **Junk Chain:** `CO` inspects the Junk Card(s), swaps or passes. `BTN` acts last.

### 3.2 Scoring (The Duel)

In standard Torture Blackjack, winning the table requires outperforming all players. In a Duel, you only have to beat the Dealer heads-up:

- **Win:** `CO` beats the Dealer's hand (**Score `−1`**, or doubled to **`−2`** if Pressed).
- **Loss:** `CO` loses to the Dealer (**Score `+1`**, or doubled to **`+2`** if Pressed).
- **Push:** `CO` ties the Dealer (**Score `+0`**).
- **Bust:** Standard **`+1`** penalty (or doubled to **`+2`** if Pressed).
- **No Dealer No-BJ Win:** There is no `+2 / −2` Dealer No-BJ Win modifier.
- **Blackjacks & Sweeps:**
  - **Sole Blackjack:** Scores **`−3`**.
  - **Natural Blackjack:** Scores **`−2`** (or push `+0` if both hold Blackjack).
  - **Two Blackjacks:** Resets score to **`=−4`**.
  - **Split Sweep:** Winning both split hands awards **`=−3`**.
- **Double Down:** Winning scores **`−2`** (multiplied to `−4` if Pressed). Losing to the Dealer or busting scores **`+2`** (shielded to **`+1`** if the Dealer also busts).

### 3.3 The Momentum Mechanic: Bounty Tokens

Because two-player Blackjack can experience severe variance swings, Torture Duel features a dynamic catch-up and momentum system:

- **Center Bounty Pot:** At the start of the match, **6 Bounty Tokens (Gold Coins)** are placed in the center of the table.
- **Winning a Bounty:** The winner of each round claims **1 Bounty Token** from the center pot.
- **Streak Bonus:** If a player wins **3 rounds in a row**, they immediately receive **1 free Bounty Token**, accelerating their cash-in capability.
- **The Cash-In (Costs 3 Bounty Tokens, returned to center pot capped at 6):**
  - **Pre-Bounty Window (Start of round, after deal, before Junk Chain):**
    - **Erase the Past:** Deducts **`3 Forfeit Points (FP)`** from your own score immediately.
    - **The Shield:** Negates the next Bust or Loss penalty you take this round (scores **`+0`** instead of `+1` or `+2`).
  - **Post-Junk Override Window (After Junk Chain, once per round):**
    - **The Override:** Force your opponent to discard their entire hand and re-draw a fresh 2-card starting hand from the deck.
    - *Usage Restriction:* The Override can only be used before the opponent has taken **2 aggressive actions** (any action other than Stand—such as Hit, Split, Double, or Overbook). Once the opponent takes 2 aggressive actions, Override is locked.

### 3.4 Level 3 Specifics

- **Table Curses:** Table Curses apply equally to both the `CO` and the `BTN`.
- **Overbooking (`+1`):** Both `CO` and `BTN` (Dealer) may Overbook for a `+1` fee to split unequal cards into 2 hands.
- **Press:** Both `CO` and `BTN` may Press on Card 1.
- **Quad Splits:** Both `CO` and `BTN` may trigger Quad Splits when holding four cards of matching value.

### 3.5 Sudden Death Endgame

To prevent stalling where both players park at `+3` to avoid forfeit triggers:

- **Armed Round Hard Cap:** If a player remains **armed for 4 rounds in a row** (evaluated at the end of the round), they automatically collect the FP for the highest forfeit tier they reached, and their armed status clears.
- **10 FP Elimination Cap:** If either player reaches **10 Total Forfeit Points**, the match ends immediately.
- **Endgame Victor:** The player with the **lower FP** wins the Duel. If FP is tied, the player with the **lower Current Score** wins.

---

## 4. Card Exposure & Table Curse Strategy Across Variants

### 4.1 Card Exposure Strategy Across Variants

Choosing which card to expose dictates table information asymmetry, opponent aggression, and stand thresholds:

| Variant | Positions Exposing Cards | Strategic Principles for Selecting Upcards |
| :--- | :--- | :--- |
| **Torture Blackjack** | `BTN` (2–8p: 1 card)<br/>`CO` (5–8p: 1 card)<br/>`HJ` (7–8p: 1 card) | **Expose Ace or 10-Value:** Projects maximum strength, terrifying earlier acting players into defensive stands on stiffs (`12–16`).<br/>**Expose Mid-Card (7–9):** Signals a made hand that avoids the bottom, giving opponents no clear target.<br/>**Conceal Stiffs (2–6):** Revealing a stiff broadcasts vulnerability and invites trailing players to hit aggressively. Keep stiffs hidden when holding a made total. |
| **Torture 31** | `BTN` (2–8p: 2 cards)<br/>`CO` (2–6p: 1 card, 7–8p: 2 cards)<br/>`HJ` (5–8p: 1 card)<br/>`LJ` (7–8p: 1 card) | **When Exposing 2 Cards:** Exposing a `20+` base (e.g., `10-10`, `A-10`, or `9-10`) places extreme pressure on opponents to chase `28–31`. When holding a made `30/31` with an Ace, exposing `A + 10` signals an imminent Blackjack while keeping the third card secret. If holding a pair (e.g. `8-8-4`), exposing the pair signals split flexibility while hiding the kicker.<br/>**When Exposing 1 Card:** Always expose a `10` or `A` if held. Never expose a low card (`2–5`) unless forced by duplicate cards. |
| **Torture Freebet** | Same positions as Torture Blackjack | **Expose Ace or Free Split Pairs:** Exposing an Ace or pair (`2-2..9-9`) signals that you possess a Free Split or Free Double threat, forcing conservative play from the table. Conceal `10-10` to avoid advertising a paid split. |
| **Torture Duel** | `BTN` exposes 1 card;<br/>`CO` is completely hidden | **As Dealer (`BTN`):** Expose an Ace or 10 whenever possible to force `CO` into uncomfortable hits or premature stands. Exposing a stiff (`2–6`) concedes the information edge.<br/>**As Player (`CO`):** Exploit complete opacity. With both cards hidden, `CO` can represent any total, making the Dealer's Free-Play decisions guessing games. |

### 4.2 Level 3 Curse Exposure Strategy (*Excluding All-Cards-Cursed Hands*)

When playing Level 3 with active Table Curses and holding a mixed hand (at least one cursed card and at least one uncursed card), deciding whether to expose a cursed card or a bonus card requires precise EV trade-offs:

#### Bonus Rank (`♥` Hearts Bonus: `−1` per Bonus Rank)

- **When to Expose the Bonus Card:**
  - **High/Mid Bonus Ranks (`♥10`, `♥K`, `♥A`, `♥8–9`):** **Always expose the bonus rank.** Exposing a high Hearts card broadcasts a dominating total (e.g., `19–21`) combined with a guaranteed `−1` deduction. This double threat forces opponents to hit into bust territory or stand on hopeless stiffs.
- **When NOT to Expose the Bonus Card:**
  - **Low Bonus Ranks (`♥2–5`):** **Do NOT expose a low Hearts card** if your uncursed card is a `10` or `Ace`. Exposing a `♥3` signals a weak starting total, encouraging the Dealer or opponent to stand comfortably on mediocre hands. Keeping the low Hearts card hidden conceals your real total and preserves the `−1` bonus as a surprise deduction that steals ties and pushes at showdown.

#### Cursed Rank (`♠` Spades Penalty: `+1` per Cursed Rank / `♦` Diamonds Penalty: `+1` per Card)

- **When to Expose the Cursed Card:**
  - **Planned Junk Swap:** If you plan to ditch the cursed card in the Junk Chain, exposing it is free—it will be discarded before showdown, leaving opponents with outdated information.
  - **Concealing a Monster Ace/Ten:** If your uncursed card is an `Ace` or strong `10`, exposing the cursed low card (`♠4` or `♦5`) can induce opponents to stand prematurely on weak hands, believing you are trapped with penalty points.
- **When NOT to Expose the Cursed Card:**
  - **Holding a Strong Uncursed Alternative:** If you hold `♠K` + `A♣`, exposing the `A♣` projects a potential natural 21 and commands immediate board respect, whereas exposing `♠K` reveals that you are saddled with an unavoidable `+1` penalty.
  - **Under `♦` Diamonds Suit Penalty:** Never expose a Diamond if you hold a clean non-Diamond alternative. Exposing a Diamond confirms you are paying suit tax; keeping it hidden forces opponents to play blind against your actual point total.


