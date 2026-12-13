---
title: "Site Guide"
description: "How to use every tool on the Torture Blackjack site: Home variant menu & Saved Sessions, Play Bots setup & keyboard shortcuts, Live Table Scorekeeper, and downloadable Excel Score Sheets."
---

# Site Guide — How to Use Torture Blackjack

The Torture Blackjack web application gives you three active ways to play and track games—**Play Bots**, **Live Table Scorekeeper**, and **Offline Excel Score Sheets**—all accessible from the Home screen.

---

## 1. Home Screen & Saved Bot Sessions (`/`)

From the Home screen you can launch any variant, download spreadsheets, or manage saved AI sessions stored locally in your browser:

- **Start Game:** Opens the **Choose Game Variant** menu so you can pick **Torture Blackjack** *(Levels 0–3)*, **Torture 31** *(Levels 0–3)*, **Torture Freebet** *(Levels 2–3 only)*, or **Torture Duel** *(Levels 2–3 only, strictly 2 players)* before entering Play Bots configuration (`/bots?variant=<mode>`).
- **Go Mode *(Disabled)*:** Shown on the main menu for upcoming features; currently disabled and cannot be launched.
- **Live Scorekeeper (`/scorekeeper`):** Opens the real-time card-table scorekeeper.
- **Score Sheets:** Opens the downloadable `.xlsx` modal for Levels `0`, `1`, `2`, and `3`.
- **Saved Bot Sessions Tabs:**
  - **Bot Sessions:** Shows all saved sessions (both in-progress and completed, badged by variant).
  - **In Progress:** Filter to active games you saved or exited mid-match; click any card or **Resume** to jump straight back to that round.
  - **Complete Sessions:** Review finished sessions, winner banners, round counts, and final standings via **Summary**, or clear old sessions with **Trash** / **Clear all**.

---

## 2. Play Bots Mode (`/bots`)

Practice or test strategies against AI opponents across **Torture Blackjack**, **Torture 31**, **Torture Freebet**, and **Torture Duel**. See the dedicated [Bots Mode Guide](/docs/bots-mode) for full turn-by-turn actions and keyboard shortcuts, and [Game Variants](/docs/variants) for variant rules.

### Setup Options
- **Session Name *(optional)*:** Custom label for Saved Sessions (defaults to `<Variant> · Level X`). Click **Change Variant** in the header to pick a different variant from Home.
- **Difficulty:** Choose **Easy**, **Medium**, **Hard**, or **Pro**.
- **Seats (`2–8`):** Slide from `2 Players` (Heads-up) to `8 Players` (`8-max`). Seat #1 is always **You**, and the starting Dealer button (`D`) is chosen randomly and rotates clockwise each round.
- **Level:** Pick **Level 0**, **Level 1**, **Level 2**, or **Level 3** *(Level 0 and Level 1 are disabled when playing **Torture Freebet**)*.
- **Forfeits *(Levels 1–3, up to 4)*:** Customize ascending integer thresholds and punishment labels (defaults: `3` / `Forfeit 1`, `5` / `Forfeit 2`, `7` / `Forfeit 3`). In Levels 2–3, the highest threshold acts as `HFS`.
- **End Condition:** Choose how the match concludes:
  - **Orbits** *(default `3` orbits = `3 × seats` rounds)*
  - **Rounds** *(default `3 × seats` rounds)*
  - **Forfeit-out** *(Levels 1–3, default `3` forfeits completed—count, not `FP`)*
  - **FP-out** *(Levels 1–3, default `6 FP`)*
  - **Last Standing** *(Levels 1–3, default `1` player left, max = table size)*: Choose an elimination condition (**Forfeit-out**, default `3`, or **FP-out**, default `6`); play continues until at most that many active players remain.
  - **No Limit** *(play until you manually finish)*

### Reading the Felt & Seat Badges
- **Table Curse Bar *(Level 3, above table)*:** Shows the active face-up **Curse Card** (`♠` Rank Penalty `+1`, `♥` Rank Bonus `-1`, `♦` Suit Penalty `+1`, `♣` Push `+1`) throughout the round without crowding the felt.
- **`D` Badge:** Current Dealer button (`BTN`).
- **Position Tags *(Levels 2–3)*:** Color-highlighted **amber** badges (`BTN`/`D`, `CO` at 5+, `HJ` at 7+) indicate seats required to expose 1 Upcard; **slate** badges (`LJ`, `UTG`, `-1`, `-2`, `-3`, etc.) keep both initial cards secret.
- **`Q` / `S` Badge:** Active mandatory **Quad Split** (`Q`, 4 hands) or **Sextuple Split** (`S`, 6 hands in Torture 31).
- **`FREE ACTION` *(Torture Freebet)*:** Indicates a Participant who used a Free Split or Free Double this round (note: Push `+1` applies only if the Dealer lands on `22`).
- **Status Lines:** Displays `PRESS 2×`, `OVB +1` *(Level 3)*, `JUNK-BLIND`, deeper `FLOOR -X` *(when a Breakthrough is active)*, `FORFEIT ARMED`, `Up: X`, or `Secret`.
- **Right Sidebar:** Shows live **Standings** (sorted by Level rules), active **Forfeits** thresholds, and **Recent rounds** outcomes.

### Keyboard Shortcuts & Controls
During your turn, you can click buttons or press hotkeys:

| Phase / Context | Hotkey | Action |
| :--- | :--- | :--- |
| **Press Step** *(Level 3, Players & Dealer)* | **`P`** | Declare **Press** off Card 1 only (doubles Relative `+/-` modifiers) |
| **Press Step** *(Level 3, Players & Dealer)* | **`Space`** or **`N`** | **No Press** (reveals remaining starting cards & enters Junk Chain) |
| **Press Step** *(Level 3, eligible non-Dealers)* | **`F`** | **Fold (`0`)** off Card 1 without swapping (triggers Junk-Blind next round) |
| **Upcard Choice** *(L1 Dealer pre-Junk; L2–3 exposing seats post-Junk)* | **`1`** / **`2`** *(or **`3`** in T31)* | Flip Card 1, Card 2, or Card 3 face up as your Upcard |
| **Level 2–3 Junk Read** *(1-card seats, before inspecting)* | **`1`** / **`2`** | **Look at Junk A** or **Look at Junk B** (unlocks `1–4` in Normal/Freebet or `1–6` in T31) |
| **Level 1 Junk Chain** | **`1`** / **`2`** *(or **`3`** in T31)* | Swap Junk Card with Card 1, Card 2, or Card 3 |
| **Level 2–3 Junk Chain** *(Normal / Freebet, 2 cards)* | **`1`** / **`2`** / **`3`** / **`4`** | `A <-> 1`, `A <-> 2`, `B <-> 1`, `B <-> 2` |
| **Level 2–3 Junk Chain** *(Torture 31, 3 cards)* | **`1`–`3`** / **`4`–`6`** | `1–3`: `A <-> 1..3` · `4–6`: `B <-> 1..3` |
| **Level 2–3 Junk Chain** *(Switch Both)* | **`B`** | Swap both `A` & `B` *(Normal/Freebet: immediate; T31: opens picker -> `1` `1&2`, `2` `1&3`, `3` `2&3`, or `Space`/`Esc`/`B` to cancel)* |
| **Junk Chain** *(All Levels)* | **`Space`** | **Pass** Junk Card(s) unchanged *(in Level 1 only, `D` also passes)* |
| **Junk Chain** *(eligible non-Dealer players)* | **`F`** | **Fold (`0`)** before swapping (triggers Junk-Blind next round) |
| **Player / Dealer Turn** | **`H`** | **Hit** |
| **Player / Dealer Turn** | **`S`** | **Stand** |
| **Player / Dealer Turn** *(Levels 1–3)* | **`P`** | **Split** (`Free Split` on non-10 pairs in Freebet; `3` equal cards in T31; `Overbook (P)` `+1` in Level 3 on non-splitting hands) |
| **Player / Dealer Turn** *(Levels 2–3)* | **`D`** | **Double Down** / **Free Double** (`1` card; `0` hits in Normal/Freebet, or `0–1` hit in T31) |
| **Player / Dealer Turn** *(Torture 31, Levels 2–3)* | **`T`** | **Triple Down** (`2` cards, `3×` stakes; `0` hits only) |
| **Round Complete** | **`Enter`** or **`Space`** | Advance to **Next Round** |

### Top Bar Toolbar
- **Save:** Immediately writes your current match state to browser storage (`Bot Sessions`).
- **Rules:** Opens quick in-game rules and shortcut reminders for your current Variant and Level.
- **Settings:** Toggle 2-color vs. 4-color deck suits (`♠` black, `♥` red, `♦` blue, `♣` green).
- **History:** Inspect every past round's totals, outcomes, and triggered forfeits.
- **End Game:** Choose **Keep playing**, **Save & Exit** (keeps session `In Progress`), or **Finish Game** (locks standings as `Complete`).

---

## 3. Live Table Scorekeeper (`/scorekeeper`)

Built for live in-person card games with physical decks so everyone stays on one screen without juggling spreadsheets.

1. **Configure Your Table:** Pick **Level 0, 1, 2, or 3**, set **2–8 Players** and edit names, and in Levels 1–3 set `LFS` (and `HFS` + Standard Floor in Levels 2–3).
2. **Track Standings & Dealer (`D`):**
   - Live player cards show rank, current signed score, `FP` (`Score + FP` Sum in Level 1), `Armed`, `Junk-Blind`, and `Floor`.
   - The `D` marker rotates automatically each round, or tap **Make Dealer** on any card to adjust manually.
3. **Enter Round Outcomes (One Screen):**
   - **Level 0:** Select one result per player (`Blackjack =-1`, `Push =0`, `Loss +1`, `Bust +1`).
   - **Level 1:** Non-Dealers with non-negative scores can tap **`Fold (0)`**; otherwise toggle `Push (=0)` or increment `BJ (=-2)`, `Win (=-1)`, `Loss (+1)`, and `Bust (+1)`.
   - **Level 2 & Level 3:** Non-Dealers with non-negative scores can tap **`Fold (0)`**; otherwise choose Base (`Carry Prev`, `Two Blackjacks (=-4)`, or `Quad Split` with `W`/`P`/`L` counters + `Apex =-7` / `God =-8` toggles), optional Blackjack tier (`Sole BJ -3` or `BJ -2` with count), and result counters (`Dealer No-BJ Win -2` / `Lose No-BJ Dealer +2`, `2× Win`, `Win`, `Push`, `2× Bust`, `Bust`, `2× Loss`, `Loss`). In **Level 3**, also toggle **`Press (2× Rel)`**, **`Overbook (+1)`** *(disables `Two Blackjacks`)*, and adjust **`Curse (-/+)`**—calculated with the Level 3 scoring table.
   - Every player header previews `Current → Projected End Score`, `+FP (Forfeit!)`, `Breakthrough (Floor X)`, or `HF Triggered (=0)` before you commit.
4. **Apply, Undo & Log:** Click **Apply Round N** in the bottom bar to advance. Use **Undo** to revert the previous round, **Log** to inspect round-by-round history, or **Reset** to start a fresh table. All progress auto-saves locally.

---

## 4. Offline Excel Score Sheets (`.xlsx`)

Click **Score Sheets** on the Home screen to download ready-to-use Excel / Google Sheets workbooks tailored to each Level (`Torture_Blackjack_Level0_Score_Sheet.xlsx`, `Level1`, `Level2`, and `Level3`):

- **`Overview` Tab:**
  - Set active **Players** count (`2–8` in cell `D3`), `LFS` / `HFS` / `Standard Floor` parameters, and custom player names (`F3:F10`).
  - Automatically calculates live **Ranks**, **Current Scores**, `FP`, **Sum (`Score + FP`)** in Level 1, **Active Floor / Breakthroughs** in Levels 2–3, **Presses / Overbooks / Curse Net** in Level 3, and outcome totals.
- **`Live Rounds` Tab:**
  - **Frozen Top Scoreboard Strip:** Shows all active players' live scores (and `FP`) pinned above the grid.
  - **Color-Coded Columns:** **Blue** for Absolute (`=`) inputs, **Green** for Relative (`+/-`) inputs, **Purple** for Level 3 Modifiers (`Press`, `Overbook`, `Curse`), and **Yellow** for auto-calculated `Abs Score`, `Rel Score`, `End Score`, `Armed`, `Floor`, `Forfeit`, and `HFS` helper columns.
  - **Fold & Junk-Blind (Levels 1–3):** Entering `1` in **`Fold (0)`** preserves your previous score, bypasses Abs/Rel scoring, and automatically marks **`Blind?`** (`TRUE`) on your row in the next round.
  - **Double-Entry Safeguard:** Leave unused cells blank (enter `1`, `2`, etc. only where needed). Built-in validation blocks invalid combinations—such as combining `Fold` with active results or `Press`, pressing with a negative score (`< 0`), Overbooking as Dealer or with `Two Blackjacks`, or mixing mutually exclusive Blackjack tiers.
