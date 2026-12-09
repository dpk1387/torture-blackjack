---
title: "Site Guide"
description: "How to use every tool on the Torture Blackjack site: Home & Saved Sessions, Play Bots setup & keyboard shortcuts, Live Table Scorekeeper, and downloadable Excel Score Sheets."
---

# Site Guide — How to Use Torture Blackjack

The Torture Blackjack web application gives you three active ways to play and track games—**Play Bots**, **Live Table Scorekeeper**, and **Offline Excel Score Sheets**—all accessible from the Home screen.

---

## 1. Home Screen & Saved Bot Sessions (`/`)

From the Home screen you can launch any mode, download spreadsheets, or manage saved AI sessions stored locally in your browser:

- **Start Game (`/bots`):** Opens the Play Bots configuration screen.
- **Go Mode *(Disabled)*:** Shown on the main menu for upcoming features; currently disabled and cannot be launched.
- **Live Scorekeeper (`/scorekeeper`):** Opens the real-time card-table scorekeeper.
- **Score Sheets:** Opens the downloadable `.xlsx` modal for Levels `0`, `1`, and `2`.
- **Saved Bot Sessions Tabs:**
  - **Bot Sessions:** Shows all saved sessions (both in-progress and completed).
  - **In Progress:** Filter to active games you saved or exited mid-match; click any card or **Resume** to jump straight back to that round.
  - **Complete Sessions:** Review finished sessions, winner banners, round counts, and final standings via **Summary**, or clear old sessions with **Trash** / **Clear all**.

---

## 2. Play Bots Mode (`/bots`)

Practice or test strategies against AI opponents at any level (`0`, `1`, or `2`).

### Setup Options
- **Session Name *(optional)*:** Custom label for Saved Sessions (defaults to `Torture Blackjack · Level X`).
- **Difficulty:** Choose **Easy**, **Medium**, **Hard**, or **Pro**.
- **Seats (`2–8`):** Slide from `2 Players` (Heads-up) to `8 Players` (`8-max`). Seat #1 is always **You**, and the starting Dealer button (`D`) is chosen randomly and rotates clockwise each round.
- **Level:** Pick **Level 0**, **Level 1**, or **Level 2**.
- **Forfeits *(Levels 1–2, up to 4)*:** Customize ascending integer thresholds and punishment labels (defaults: `3` / `Forfeit 1`, `5` / `Forfeit 2`, `7` / `Forfeit 3`). In Level 2, the highest threshold acts as **`HFS`**.
- **End Condition:** Choose how the match concludes:
  - **Orbits** *(default `3` orbits = `3 × seats` rounds)*
  - **Rounds** *(default `3 × seats` rounds)*
  - **Forfeit-out** *(Levels 1–2, default `3` forfeits completed—count, not FP)*
  - **FP-out** *(Levels 1–2, default `6 FP`)*
  - **No Limit** *(play until you manually finish)*

### Reading the Felt & Seat Badges
- **`D` Badge:** Current Dealer button (`BTN`).
- **Position Tags *(Level 2)*:** Color-highlighted **amber** badges (`BTN`/`D`, `CO` at 5+, `HJ` at 7+) indicate seats required to expose 1 Upcard; **slate** badges (`LJ`, `UTG`, `-1`, `-2`, `-3`, etc.) keep both initial cards secret.
- **`Q` Badge:** Active mandatory **Quad Split** (4 hands).
- **Status Lines:** Displays `JUNK-BLIND`, deeper `FLOOR -X` (when a Breakthrough is active), `FORFEIT ARMED`, `Up: X`, or `Secret`.
- **Right Sidebar:** Shows live **Standings** (sorted by Level rules), active **Forfeits** thresholds, and **Recent rounds** outcomes.

### Keyboard Shortcuts & Controls
During your turn, you can click buttons or press hotkeys:

| Phase / Context | Hotkey | Action |
| :--- | :--- | :--- |
| **Upcard Choice** *(Levels 1–2)* | **`1`** / **`2`** | Flip Card 1 or Card 2 face up as your Upcard |
| **Level 2 Junk Read** *(1-card seats)* | **`1`** / **`2`** | Inspect **Junk A** or **Junk B** before swapping |
| **Level 1 Junk Chain** | **`1`** / **`2`** | Swap Junk Card with Card 1 or Card 2 |
| **Level 2 Junk Chain** | **`1`** / **`2`** / **`3`** / **`4`** | **`A <-> 1`**, **`A <-> 2`**, **`B <-> 1`**, **`B <-> 2`** |
| **Level 2 Junk Chain** | **`B`** | **Switch Both** (swap both `A` and `B` with your hand) |
| **Junk Chain (All Levels)** | **`Space`** | **Pass** Junk Card(s) unchanged |
| **Junk Chain *(eligible players)*** | **`F`** | **Fold (`0`)** before swapping (triggers Junk-Blind next round) |
| **Player / Dealer Turn** | **`H`** | **Hit** |
| **Player / Dealer Turn** | **`S`** | **Stand** |
| **Player / Dealer Turn** *(Levels 1–2)* | **`P`** | **Split** equal-value pair (`D` can split in Level 2 only) |
| **Player / Dealer Turn** *(Level 2)* | **`D`** | **Double Down** (including DAS; unavailable on Quad Splits) |
| **Round Complete** | **`Enter`** or **`Space`** | Advance to **Next Round** |

### Top Bar Toolbar
- **Save:** Immediately writes your current match state to browser storage (`Bot Sessions`).
- **Rules:** Opens quick in-game rules and shortcut reminders for your current Level.
- **Settings:** Toggle **2-color** vs. **4-color** deck suits (`♠` black, `♥` red, `♦` blue, `♣` green).
- **History:** Inspect every past round's totals, outcomes, and triggered forfeits.
- **End Game:** Choose **Keep playing**, **Save & Exit** (keeps session `In Progress`), or **Finish Game** (locks standings as `Complete`).

---

## 3. Live Table Scorekeeper (`/scorekeeper`)

Built for live in-person card games with physical decks so everyone stays on one screen without juggling spreadsheets.

1. **Configure Your Table:** Pick **Level 0, 1, or 2**, set **2–8 Players** and edit names, and in Levels 1–2 set **`LFS`** (and **`HFS`** + **`Standard Floor`** in Level 2).
2. **Track Standings & Dealer (`D`):**
   - Live player cards show rank, current signed score, `FP` (`Score + FP` Sum in Level 1), `Armed`, `Junk-Blind`, and `Floor`.
   - The `D` marker rotates automatically each round, or tap **Make Dealer** on any card to adjust manually.
3. **Enter Round Outcomes (One Screen):**
   - **Level 0:** Select one result per player (`Blackjack =-1`, `Push =0`, `Loss +1`, `Bust +1`).
   - **Level 1:** Non-Dealers with non-negative scores can tap **`Fold (0)`**; otherwise toggle `Push (=0)` or increment `BJ (=-2)`, `Win (=-1)`, `Loss (+1)`, and `Bust (+1)`.
   - **Level 2:** Non-Dealers with non-negative scores can tap **`Fold (0)`**; otherwise choose Base (`Carry Prev`, `Two Blackjacks (=-4)`, or `Quad Split` with `W`/`P`/`L` counters + `Apex =-7` / `God =-8` toggles), optional Blackjack tier (`Sole BJ -3` or `BJ -2` with count), and result counters (`Dealer No-BJ Win -2` / `Lose No-BJ Dealer +2`, `2× Win`, `Win`, `2× Push`, `Push`, `2× Bust`, `Bust`, `2× Loss`, `Loss`).
   - Every player header previews `Current → Projected End Score`, `+FP (Forfeit!)`, `Breakthrough (Floor X)`, or `HF Triggered (=0)` before you commit.
4. **Apply, Undo & Log:** Click **Apply Round N** in the bottom bar to advance. Use **Undo** to revert the previous round, **Log** to inspect round-by-round history, or **Reset** to start a fresh table. All progress auto-saves locally.

---

## 4. Offline Excel Score Sheets (`.xlsx`)

Click **Score Sheets** on the Home screen to download ready-to-use Excel / Google Sheets workbooks tailored to each Level (`Torture_Blackjack_Level0_Score_Sheet.xlsx`, `Level1`, and `Level2`):

- **`Overview` Tab:**
  - Set active **Players** count (`2–8` in cell `D3`), `LFS` / `HFS` / `Standard Floor` parameters, and custom player names (`F3:F10`).
  - Automatically calculates live **Ranks**, **Current Scores**, **`FP`**, **Sum (`Score + FP`)** in Level 1, **Active Floor** / **HFS Resets** in Level 2, and outcome totals.
- **`Live Rounds` Tab:**
  - **Frozen Top Scoreboard Strip:** Shows all active players' live scores (and `FP`) pinned above the grid.
  - **Color-Coded Columns:** **Blue** for Absolute (`=`) inputs, **Green** for Relative (`+/-`) inputs, and **Yellow** for auto-calculated `Abs Score`, `Rel Score`, `End Score`, `Armed`, `Floor`, `Forfeit`, and `HFS` helper columns.
  - **Fold & Junk-Blind (Levels 1–2):** Entering `1` in **`Fold (0)`** preserves your previous score, bypasses Abs/Rel scoring, and automatically marks **`Blind?`** (`TRUE`) on your row in the next round.
  - **Double-Entry Safeguard:** Leave unused cells blank (enter `1`, `2`, etc. only where needed). Built-in **`Check`** columns flag invalid combinations (`CHECK!`)—such as combining `Fold` with active results, marking `Quad Split` alongside standard results, or marking `Two Blackjacks` alongside other BJ tiers.
