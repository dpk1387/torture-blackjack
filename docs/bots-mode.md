---
title: "Bots Mode Guide"
description: "Complete guide to Play Bots Mode (/bots): variant selection menu, setup options, Torture Freebet controls, end conditions, turn-by-turn actions, keyboard shortcuts, and saved sessions."
---

# Play Bots Mode (`/bots`)

Practice **Torture Blackjack**, **Torture 31**, **Torture Freebet**, or **Torture Duel** against AI opponents across **Levels 0, 1, 2, and 3** *(Levels 2–3 only for Torture Freebet and Torture Duel)*.

---

## 1. Launching & Match Configuration

Press **Start Game** on the Home screen to open the **Choose Game Variant** menu, where you select your variant before entering `/bots?variant=<mode>`:

- **Torture Blackjack** *(Levels 0–3)*: Target `21`, 2-card deal, 2-hand splits, S17 Dealer (Levels 0–1), Double Down, Quad Splits.
- **Torture 31** *(Levels 0–3)*: Target `31`, 3-card deal, Blackjack = `A-10-10` *(Ace + any two `10`-value cards `10/J/Q/K`)*, 3-hand splits, S27 Dealer (Levels 0–1), Double Down (`0–1` hit) & Triple Down (`0` hits), Sextuple Splits.
- **Torture Freebet** *(Levels 2–3 only)*: Target `21`, 2-card deal. All Splits except `10`s (`2-2..9-9`, `A-A`) and all Doubles are free (`-2` Double Win / `+1` Loss or Bust), and `Push +1` applies to all live non-Blackjack players if and only if the Dealer busts on `22`.
- **Torture Duel** *(Levels 2–3 only)*: Strictly 2-player heads-up duel (`CO` vs `BTN`). Direct zero-sum scoring (`Win -1`, `Loss +1`, `Push +0`, `Bust +1`, no Dealer No-BJ Win ±2). Center table pot holds 6 Bounty Tokens (`Gold Coins`). Win rounds to claim tokens; 3-win streaks award a free token. Cash in 3 tokens for **Erase the Past** (-3 FP), **The Shield** (shield next bust/loss to +0), or **The Override** (force opponent to redraw starting hand before 2 aggressive actions). 4-round armed auto-cap and 10 FP Sudden Death elimination cap.

Once inside Play Bots setup:

- **Session Name *(optional)*:** Custom label shown in Saved Bot Sessions on the Home screen (defaults to `Torture Blackjack · Level X`, `Torture 31 · Level X`, or `Torture Freebet · Level X`). Click **Change Variant** to return to the Home variant menu.
- **Bot Difficulty:** Choose **Easy**, **Medium**, **Hard**, or **Pro**. Higher difficulties track revealed table cards, remaining deck probabilities, Turn/Curse context, and optimal variant strategy.
- **Seats (`2–8`):** Slide from `2 Players` (Heads-up) to `8 Players` (`8-max`). Seat #1 is always **You**, and the starting Dealer button (`D`) is chosen randomly and rotates clockwise each round.
- **Level:** Pick **Level 0**, **Level 1**, **Level 2**, or **Level 3** *(Level 0 and Level 1 are disabled for **Torture Freebet**)*.
- **Forfeits *(Levels 1–3, up to 4)*:** Customize ascending integer thresholds and punishment labels (defaults: `3` / `Forfeit 1`, `5` / `Forfeit 2`, `7` / `Forfeit 3`). In Levels 2–3, the highest threshold automatically acts as `HFS`.
- **End Condition:** Choose how the match automatically ends:
  - **Orbits** *(default `3` orbits = `3 × seats` rounds)*
  - **Rounds** *(default `3 × seats` rounds)*
  - **Forfeit-out** *(Levels 1–3, default `3` forfeits completed—forfeit count, not `FP`)*
  - **FP-out** *(Levels 1–3, default `6 FP`)*
  - **Last Standing** *(Levels 1–3, default `1` player left; minimum `1`, capped at table size)*: Choose how players are eliminated (**Forfeit-out** with forfeit target, default `3`, or **FP-out** with `FP` target, default `6`). Eliminated seats sit out subsequent rounds until remaining active seats drop to your target or fewer.
  - **No Limit** *(play indefinitely until you finish manually)*

---

## 2. Turn Flow & In-Game Actions

### Level 0 *(Torture Blackjack & Torture 31)*
1. Initial cards (`2` in Torture Blackjack; `3` in Torture 31) are dealt face up to Players (`1 up + 1 down`, or `2 up + 1 down` in Torture 31, for the Dealer). Any natural Blackjack (`A-10` or `A-10-10`) skips Hit/Stand automatically while highlighting your seat briefly when play passes.
2. On your turn, choose **Hit** or **Stand**.
3. Bots act automatically; once all Players finish, the Dealer reveals their hole card and plays **S17** *(or **S27** in Torture 31)* before round results settle.

### Levels 1–3 (`Press → Junk Chain` & Play)
1. **Level 3 Pre-Deal Curse:** At the start of every Level 3 round, the Curse Card is drawn, displayed in the **Table Curse Bar** above the table, and shuffled back into the 52-card deck.
2. **Press Step *(Level 3 only, start of your turn — applies to both Players and Dealer)*:** You first peek Card 1 only (Cards `2–3` remain hidden) and choose **Press** *(if score `>= 0`)*, **No Press**, or **Fold** *(eligible non-Dealers)* before revealing the rest of your hand or entering the Junk Chain.
3. **Junk Chain Actions:**
   - **Level 1:** If you are the **Dealer (`D`)**, first choose your face-up Upcard (`1–2` in Normal, `1–3` in Torture 31), then inspect the single Junk Card and **Swap** (`1–2` or `1–3`) or **Pass (`Space` / `D`)**. Non-Dealer Players inspect the single Junk Card (unless **Junk-Blind**), then **Swap (`1–2` or `1–3`)**, **Pass (`Space` / `D`)**, or **Fold (`F`)** *(if eligible)*—the swapped card (or Card 1 on Pass) becomes your Upcard automatically.
   - **Levels 2–3 (1-Card Readers — before inspecting):** Press **`1`** (Look at Junk A) or **`2`** (Look at Junk B) first (unless Junk-Blind), or immediately **Switch Both (`B`)**, **Pass (`Space`)**, or **Fold (`F`)**. After inspecting 1 card, all swap options unlock—under **Touch-Move**, touching the uninspected Junk Card performs a blind swap.
   - **Levels 2–3 (Swapping After Inspection, 2-Card Readers, or Junk-Blind):**
     - **Torture Blackjack / Freebet (2 Player Cards):** `1` = `A <-> 1`, `2` = `A <-> 2`, `3` = `B <-> 1`, `4` = `B <-> 2`, `B` = Switch Both (`A` & `B` with Cards 1 & 2).
     - **Torture 31 (3 Player Cards):** `1` = `A <-> 1`, `2` = `A <-> 2`, `3` = `A <-> 3`, `4` = `B <-> 1`, `5` = `B <-> 2`, `6` = `B <-> 3`. Pressing **`B`** (Switch Both, also available before inspecting) opens a pair picker to choose which 2 of your 3 cards to swap for `A` & `B`: `1` = Cards 1 & 2, `2` = Cards 1 & 3, `3` = Cards 2 & 3 (`Space`/`Esc`/`B` cancels).
     - Afterward, seats that must expose (`BTN`, `CO` at 5+, `HJ` at 7+) pick their face-up Upcard (`1–2` in Normal/Freebet, `1–3` in Torture 31).
4. **Play Actions (Player or Free-Play Level 2–3 Dealer):**
   - **Hit (`H`)** *(draw 1 face-up card)*
   - **Stand (`S`)** *(end current hand)*
   - **Split / Free Split / Overbook (`P`):** In Normal, equal-value pairs (including different `10`-value cards like `K-10` or `Q-J`) show **Split** into 2 hands. In **Torture Freebet**, non-10 pairs (`2-2..9-9`, `A-A`) show **Free Split (P)** (Hand 2 costs `+0` on Loss/Bust), while `10`-value pairs still show paid **Split (P)**. Across Normal/Freebet Splits, Quad Splits, and Level 3 **Overbook (`+1`)**, all initial cards are shown **face up**, each split hand's **2nd completion card** and **1st hit** are dealt **face down** *(hidden from the table; outlined with a dashed emerald border on your seat)*, and **additional hits** (plus Doubles) are dealt **face up**. In **Torture 31**, **Pair Splits** (`2` hands) reveal only your pair while **3-of-a-Kind Splits** (`3` hands), **Sextuple Splits** (`6` hands), and **Overbook (`+1`)** reveal your **full hand**; the **2nd and 3rd cards** in each Torture 31 split hand are **face down**, and **all hits are face up**.
   - **Double Down / Free Double & Triple Down *(Levels 2–3, unavailable on Quad/Sextuple Splits)*:** **Double Down (`D`)** deals 1 card (`2×` stakes; initial hand / DAS in Normal, or `0–1` hit in Torture 31). In **Torture Freebet**, the button appears as **Free Double (D)** (`-2` Win / `+1` Loss or Bust). **Triple Down (`T`)** is exclusive to Torture 31 (`2` cards, `3×` stakes; `6×` with Press, `0` hits only).
   - **Quad / Sextuple Splits *(Levels 2–3)*:** Automatically trigger when holding 4-of-a-kind or 2 pairs *(Normal/Freebet -> 4 hands)*, or 2 three-of-a-kinds or 3 pairs across 6 cards *(Torture 31 -> 6 hands)*.

---

## 3. Keyboard Shortcuts

Hotkeys work whenever it is your turn and no modal (`Settings`, `History`, `Rules`, or `End Game`) or text input is open:

| Phase / Context | Hotkey | Action |
| :--- | :--- | :--- |
| **Press Step** *(Level 3, Players & Dealer)* | **`P`** | Declare **Press** off Card 1 only (doubles Relative `+/-` modifiers) |
| **Press Step** *(Level 3, Players & Dealer)* | **`Space`** or **`N`** | **No Press** (reveals remaining starting cards & enters Junk Chain) |
| **Press Step** *(Level 3, eligible non-Dealers)* | **`F`** | **Fold (`0`)** off Card 1 without swapping (triggers Junk-Blind next round) |
| **Upcard Choice** *(L1 Dealer pre-Junk; L2–3 exposing seats post-Junk)* | **`1`** / **`2`** *(or **`3`** in T31)* | Flip Card 1, Card 2, or Card 3 face up as your Upcard |
| **Level 2–3 Junk Read** *(1-card seats, before inspecting)* | **`1`** / **`2`** | **Look at Junk A** or **Look at Junk B** (unlocks `1–4` in Normal/Freebet or `1–6` in T31) |
| **Level 1 Junk Chain** | **`1`** / **`2`** *(or **`3`** in T31)* | Swap Junk Card with Card 1, Card 2, or Card 3 |
| **Level 2–3 Junk Chain** *(Normal / Freebet, 2 cards)* | **`1`** / **`2`** / **`3`** / **`4`** | `1`: `A <-> 1` · `2`: `A <-> 2` · `3`: `B <-> 1` · `4`: `B <-> 2` |
| **Level 2–3 Junk Chain** *(Torture 31, 3 cards)* | **`1`–`3`** / **`4`–`6`** | `1`/`2`/`3`: `A <-> 1`/`2`/`3` · `4`/`5`/`6`: `B <-> 1`/`2`/`3` |
| **Level 2–3 Junk Chain** *(Switch Both)* | **`B`** | Swap both `A` & `B` *(Normal/Freebet: immediate; T31: opens picker -> `1` `1&2`, `2` `1&3`, `3` `2&3`, or `Space`/`Esc`/`B` to cancel)* |
| **Junk Chain** *(All Levels)* | **`Space`** | **Pass** Junk Card(s) unchanged *(in Level 1 only, `D` also passes)* |
| **Junk Chain** *(eligible non-Dealer players)* | **`F`** | **Fold (`0`)** before swapping (triggers Junk-Blind next round) |
| **Player / Dealer Turn** | **`H`** | **Hit** |
| **Player / Dealer Turn** | **`S`** | **Stand** |
| **Player / Dealer Turn** *(Levels 1–3)* | **`P`** | **Split** (`Free Split` on non-10 pairs in Freebet; pair/`3` equal cards in T31; **Overbook** `+1` in Level 3 on non-splitting hands) |
| **Player / Dealer Turn** *(Levels 2–3)* | **`D`** | **Double Down** / **Free Double** (deals 1 card; `0` hits in Normal/Freebet, or `0–1` hit in T31) |
| **Player / Dealer Turn** *(Torture 31, Levels 2–3)* | **`T`** | **Triple Down** (deals 2 cards, `3×` stakes; `0` hits only) |
| **Round Complete** | **`Enter`** or **`Space`** | Advance to **Next Round** |

---

## 4. Reading the Felt, Badges & Toolbar

- **Table Curse Bar *(Level 3, above table)*:** Displays the active round's **Curse Card** and summary (`♠` Rank `+1`, `♥` Rank `-1`, `♦` Suit `+1`, `♣` Push `+1`) cleanly above the felt.
- **Seat Tags & Score Transitions:** At round end, each player tag shows `[old score] → [new score] (change)` (such as `0 → +2 (+2)`), with full modifier details available on hover and in **History**.
- **Position & Special Badges:**
  - **`D` Badge:** Current Dealer button (`BTN`).
  - **Amber vs. Slate Position Tags *(Levels 2–3)*:** Amber badges (`BTN`, `CO` at 5+, `HJ` at 7+) indicate seats required to expose 1 Upcard; slate badges (`LJ`, `UTG`, `-1`, `-2`, `-3`, etc.) keep initial hole cards secret.
  - **`Q` / `S` Badge:** Active mandatory **Quad Split** (`Q`, 4 hands) or **Sextuple Split** (`S`, 6 hands in Torture 31).
  - **`FREE ACTION` *(Torture Freebet)*:** Indicates a Participant who used a Free Split or Free Double this round (note: Push `+1` applies only if the Dealer lands on `22`).
  - **Status Lines:** Shows `PRESS 2×`, `OVB +1` *(Level 3)*, `JUNK-BLIND`, `FLOOR -X` *(active Breakthrough)*, `FORFEIT ARMED`, `Up: X`, `Secret`, or `OUT` *(eliminated in Last Standing; Hero switches to Eliminated (Spectating))*.
- **Right Sidebar:** Displays live **Standings** (sorted by Level ranking rules), active **Forfeits** thresholds, and **Recent rounds**.
- **Top Bar Toolbar:**
  - **Save:** Saves your active match immediately to browser storage.
  - **Rules:** Opens an in-game quick reference for your current Variant and Level.
  - **Settings:** Switch between 2-color and 4-color deck suits (`♠` black, `♥` red, `♦` blue, `♣` green).
  - **History:** Inspects a round-by-round table with each participant's hands, modifier breakdown, and `[old] → [new] (change)` score result.
  - **End Game:** Choose **Keep playing**, **Save & Exit** *(resumable under `In Progress` on Home)*, or **Finish Game** *(locks final standings under `Complete`)*.
