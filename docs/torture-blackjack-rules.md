---
title: "Complete Rulebook (Single Page)"
description: "Consolidated all-in-one reference covering Core Definitions, Scoring & Forfeits, Levels 0–2, Strategy Notes, and Go Mode status."
---

# Torture Blackjack — Official Rules (Levels 0–2)

Welcome to **Torture Blackjack**, a competitive twist on Blackjack where the goal is to keep your score as low as possible and avoid triggering table Forfeits.

*Prerequisite: Standard Blackjack card values, hitting, standing, busting, and 21.*

---

## 1. Core Definitions

- **1.1 Participant:** Anyone actively playing in the current round (both Players and the Dealer).
- **1.2 Player:** Any Participant at the table other than the current Dealer.
- **1.3 The Table:** All Participants combined.
- **1.4 Blackjack:** A 2-card total of 21 made from an Ace and a 10-value card (`10`, `J`, `Q`, or `K`). In Level 1 and Level 2, a 2-card 21 formed immediately after splitting also counts as a Blackjack for scoring. A 21 made with 3 or more cards is never a Blackjack. **Blackjack strictly beats a non-Blackjack 21.**
- **1.5 Bust:** A hand whose total exceeds 21.
- **1.6 Forfeit:** A table-assigned punishment triggered after reaching a Forfeit threshold and resetting back to `0` or lower (or immediately upon reaching `HFS` in Level 2).
- **1.7 Lowest Forfeit Score (LFS):** The lowest score threshold that arms a Forfeit.
- **1.8 Highest Forfeit Score (HFS):** The highest (last) Forfeit threshold offered at the table, immediately triggering the **Highest Forfeit (HF)** and resetting your score to `0`.
- **1.9 Forfeit Points (FP):** Cumulative penalty points awarded each time a Participant performs a Forfeit (`1 FP` for the 1st forfeit, `2 FP` for the 2nd, `3 FP` for the 3rd, etc. — for example, after three forfeits you have `1 + 2 + 3 = 6 FP`).
- **1.10 Standard Floor (Negative Limit):** The negative score limit (`-3` in Level 2) restricting how deep into negative points a Participant can drop without a **Breakthrough**. It is a cap on how negative you may go, **not** a protective minimum.
- **1.11 Breakthrough:** A rare round achievement that unlocks a deeper Temporary Floor limit below `-3` until the Participant's score rises back to or above `-3`.
- **1.12 Table Positions (Backward Naming from Button):** Positions are named counting backward from the Dealer Button (`BTN`, marked **`D`** on the button), never forward from `UTG` (and never using `SB`, `BB`, or `UTG+1`):
  - **`BTN`** (Button / Dealer **`D`**) = 1st from Button (acts last)
  - **`CO`** = 2nd from Button
  - **`HJ`** = 3rd from Button
  - **`LJ`** = 4th from Button
  - **`UTG`** = 5th from Button *(fixed anchor)*
  - **`-1`**, **`-2`**, **`-3`** = 6th, 7th, and 8th from Button
  - **Table-Size Seat Lists (acting order, left of Button to Button):**
    - **2-max:** `CO, BTN`
    - **3-max:** `HJ, CO, BTN`
    - **4-max:** `LJ, HJ, CO, BTN`
    - **5-max:** `UTG, LJ, HJ, CO, BTN`
    - **6-max:** `-1, UTG, LJ, HJ, CO, BTN`
    - **7-max:** `-2, -1, UTG, LJ, HJ, CO, BTN`
    - **8-max:** `-3, -2, -1, UTG, LJ, HJ, CO, BTN`
  - **Positional Monotonicity:** `-3 < -2 < -1 < UTG < LJ < HJ < CO < BTN`. Adding or removing players only adds/removes `-N` seats; it never changes the toolkit of `UTG`, `LJ`, `HJ`, `CO`, or `BTN`.
  - **Hand Exposure by Table Size (Level 2):** Only these positions must expose 1 initial Upcard (choosing which of their 2 cards, `Card 1` or `Card 2`, to flip face up):
    - **2–4 max:** `BTN`
    - **5–6 max:** `BTN, CO`
    - **7–8 max:** `BTN, CO, HJ`
    *(All other seats keep both initial hole cards secret.)*

---

## 2. General Scoring Mechanics

Torture Blackjack uses golf-style cumulative scoring where **lower scores are better**.

- **2.1 Absolute Scores (`=`):** Operators with `=` (e.g., `=-5`) overwrite your score directly to that value, clearing prior points.
- **2.2 Relative Scores (`+/-`):** Operators without `=` (e.g., `+0`, `-1`, `+2`) add to or subtract from your Base Score.
- **2.3 Mandatory Resolution Order:** Folding (`0`) is neither an Absolute nor a Relative modifier — it is a "no change, exit" action that **bypasses the scoring pass entirely**. For all non-folded Participants, every round resolves in strict order:
  1. **Absolute (`=`)** resets resolve first to establish the round's Base Score (if none apply, Base Score is your previous score).
  2. **Relative (`+/-`)** modifiers always add onto that Base Score (`End Score = Base + Relative`).
  3. **Negative Floor Limit (Level 2):** Enforce the active floor limit (`-3` or Temporary Floor) on how negative your score can go (relaxed only when a Breakthrough triggers).
  4. **Forfeit & HF Check (Levels 1–2):** Update Armed status, immediate `HFS` resets, and cumulative Forfeit Points.
- **2.4 Arming & Triggering Forfeits (Levels 1–2):**
  1. Reaching or exceeding `LFS` **arms** a Forfeit. While armed, keep playing and track the highest threshold you reach.
  2. **Hitting `HFS`** (Level 2) **immediately triggers the Highest Forfeit (HF)**, **resets your score to `0`**, clears your armed status, and awards cumulative `FP`. Otherwise, **being forfeit armed and then dropping to `0` or lower** through normal scoring triggers the Forfeit for the highest threshold you reached and awards cumulative `FP` (`1` for the 1st forfeit, `2` for the 2nd, `3` for the 3rd — e.g., after three forfeits you have `1 + 2 + 3 = 6 FP`).
- **2.5 Final Game Ranking:** In **Level 1**, Participants are ranked by **`End Score + FP`** (lowest wins), with ties broken by **fewer Forfeit Points**. In **Level 2**, Participants are ranked by **lowest Forfeit Points (`FP`) first**, with **Current Score** as the tiebreaker (no sum).
- **2.6 Game End Conditions (Play Bots):** Sessions may end automatically by selecting one of the following end conditions (or played until manually finished via **No Limit**):
  - **Rounds:** Play an exact number of rounds (default `3 × table size`, e.g., `18` rounds at 6-max).
  - **Orbits:** Play a fixed number of full Dealer orbits (default `3` orbits = `3 × table size` rounds).
  - **Forfeit-out *(Levels 1–2)*:** End when any Participant completes a set number of forfeits (count of forfeits performed, **not** FP earned; default `3`).
  - **FP-out *(Levels 1–2)*:** End when any Participant reaches a set number of Forfeit Points (default `6`).

---

## 3. Level 0 — Base Game

- **3.1 Setup & Deck:** Level 0 uses a **persistent 52-card deck** that reshuffles only when empty. Choose a random Dealer (`BTN`); the button rotates clockwise each round. No Splits or Forfeits are used.
- **3.2 The Deal:** Players receive **2 cards face up**. The Dealer receives **1 upcard** and **1 hole card** (face down).
- **3.3 Immediate Blackjack:** Any Player dealt a natural Blackjack reveals it immediately and skips their turn.
- **3.4 Player Turns:** Starting to the Dealer's left and moving clockwise, Players may **Hit** or **Stand**.
- **3.5 Dealer Turn:** After all Players act, the Dealer reveals their hole card and follows **H17** (must Hit on `16` or `Soft 17`, must Stand on `Hard 17` or higher).
- **3.6 Head-to-Head Scoring:** Players compete strictly against the Dealer (not each other). Natural Blackjack strictly beats a 3+-card 21:
  - **Blackjack (`=-1`):** Natural Blackjack when the Dealer does not have Blackjack.
  - **Push (`=0`):** Tie the Dealer, beat the Dealer without Blackjack, or both hold Blackjack.
  - **Loss (`+1`):** Lower non-busted hand than a non-busted Dealer (including a 3+-card 21 against Dealer Blackjack).
  - **Bust (`+1`):** Exceed 21 (applies even if the Dealer also busts).

---

## 4. Level 1 — Splits, Forfeits & The Junk Chain

- **4.1 Overview:** Level 1 introduces hidden initial dealing, the **Junk Chain**, integrated **Fold (`0`)** with **Junk-Blind** carryover, pair splits, table-wide competition, and **Forfeits**.
- **4.2 Per-Round Shuffle & Deal:** Level 1 reshuffles a **fresh 52-card deck at the start of every round** (no persistent shoe across rounds). Everyone (including the Dealer **`BTN`**) receives **2 cards face down**.
- **4.3 Integrated Turn Flow, Fold & Junk-Blind:**
  1. **Turn Order:** Action moves clockwise starting from the first active seat left of `BTN`. Each Player completes their turn before passing clockwise.
  2. **Inspect Your Hand:** When action reaches a non-Dealer Player, they peek at their 1st hole card and then **See 2nd Card** privately before entering their Junk Chain turn.
  3. **Junk Turn & Fold Option:** After inspecting the face-up **Junk Card** (unless **Junk-Blind**), at the start of your Junk turn and **before swapping**, you may:
     - **Fold (`F`):** Score change is `0` (bypasses scoring), you exit the round, you do **not** swap the Junk Card (it passes unchanged to the next Player), and you do **not** reveal your peeked hole card or an upcard (**Fold Info Denial**).
     - **Swap (`[1]` / `[2]`) or Pass (`Space`):** Exchange the Junk Card with either hole card (passing the replaced card) or Pass without swapping, then immediately flip **1 card face up** and leave the other face down.
  4. **Junk-Blind (Deferred Fold Cost):** A Player who folded last round is **Junk-Blind** this round — they must take their Junk turn **without inspecting the Junk Card** (they may Fold again, Swap blind, or Pass blind). Status clears after completing one Junk turn, does not apply to the Dealer (`BTN`), and does not stack (binary, one round).
  5. **Fold Restrictions (No Streak Cap):** There is **no consecutive fold cap**. However, you still **cannot fold** if your current score is **negative (`< 0`)**, if you are the **Dealer (`BTN`)**, or if you are the **last remaining active non-Dealer Player**.
- **4.4 The Junk Chain Completion:**
  1. **No Early BJ Reveal:** Players do **not** reveal Blackjacks early. After the Junk Chain concludes, the Hero always sees both of their own cards regardless of whether they folded.
  2. **Dealer Turn (`BTN`):** When the Junk Chain reaches `BTN`, the Dealer looks at their 2 cards, chooses 1 to flip face up as their **Upcard**, and may Swap the Junk Card with either card or Pass. Afterward, the final Junk Card is set aside face down and Player Turns begin.
- **4.5 Player & Dealer Turns:**
  1. **Splits:** On their first action, an active Player with two equal-value cards may **Split** once into 2 hands (no resplits), receiving 1 additional card per hand.
  2. **Hidden Information & Bust Reveal:** A Player's cards remain partially hidden (1 upcard + 1 downcard, plus any hit cards) until they **Bust** or the round ends. If a Player busts a **Split** hand, they only show the split hand they busted on, not all split hands.
  3. **Dealer Turn:** The Dealer reveals their hole card and plays under **H17**.
- **4.6 Table-Wide Competition:** Every non-busted active hand at the table (including the Dealer's; folded players do not participate) competes against all other non-busted active hands (**Blackjack beats a non-Blackjack 21**):
  - **Win:** Ties or holds the highest non-busted hand at the table.
  - **Loss:** Holds the lowest non-busted hand at the table (only if strictly below the highest hand).
  - **Push:** Any non-busted hand between the highest and lowest hands (or when all non-busted hands tie).
- **4.7 Level 1 Scoring (Absolute First, Then Relative):**
  *Priority Rule: Folded players bypass scoring (`0` change). If Blackjack or Win applies, Push does not apply. Loss and Bust always apply.*
  - **Blackjack (`=-2` per BJ)** — Absolute `=`
  - **Win (`=-1` per Win)** — Absolute `=`
  - **Push (`=0`)** — Absolute `=`
  - **Loss (`+1` per Loss)** — Relative `+`
  - **Bust (`+1` per Bust)** — Relative `+`
  - **Standings Ranking:** Players are ranked by lowest **`Current Score + FP`** sum, with **lower Forfeit Points (FP)** breaking ties.

---

## 5. Level 2 — Doubles, 2-Card Junk Chain, Quad Splits & Breakthroughs

- **5.1 Overview & Per-Round Shuffle:** Level 2 reshuffles a **fresh 52-card deck at the start of every round** (no persistent shoe across rounds), upgrades the Junk Chain to **2 Junk Cards (`A` and `B`)** with **table-size positional inspection (1 vs 2 cards)** and **positional hand exposure**, frees the Dealer from casino hit/stand rules, adds **Double Down**, **Quad Splits**, a **Standard Floor (`-3`)** negative limit with **Breakthroughs**, and shifts almost all standard scoring into **Relative (`+/-`)** modifiers (with **Push as `+0`**).

### 5.2 Integrated Turn Flow, Fold & Junk-Blind
- **5.2.1 Turn Flow:** Action moves clockwise starting left of `BTN`. Each Player resolves their hand check and Junk Chain turn (including optional Fold) before passing clockwise.
- **5.2.2 Hand Check:** When action reaches a non-Dealer Player, they peek at their 1st hole card and then **See 2nd Card** privately before starting their Junk Chain decision.
- **5.2.3 Fold During Junk Turn:** At the start of your Junk turn, **after inspecting your Junk Card(s)** (unless Junk-Blind) and **before swapping**, you may **Fold (`F`)**:
  - **Fold Effect:** Your net score change is **`0`** (bypasses the scoring pass completely), you exit the round, you do **not** swap any Junk Card (the Junk Cards pass unchanged to the next player), and you reveal **no** peeked hole card or upcard (**Fold Info Denial**).
- **5.2.4 Junk-Blind & Fold Restrictions (No Streak Cap):**
  - **Junk-Blind (Deferred Fold Cost):** A Player who folded last round is **Junk-Blind** this round and must take their Junk turn **without inspecting any Junk Card** (swap blind, pass blind, or fold). Status clears after completing one Junk turn, does not apply to the Dealer (`BTN`), and does not stack (binary, one round).
  - **Fold Restrictions:** There is **no consecutive fold cap** in Level 2. You still **cannot fold** if your current score entering the round is **negative (`< 0`)**, if you are the **Dealer (`BTN`)**, or if you are the **last remaining active non-Dealer Player**.

### 5.3 Junk Chain, Positional Reads & Hand Exposure
- **5.3.1 Initial Draw:** **2 Junk Cards (`A` and `B`)** are placed face down to begin the Junk Chain clockwise among active Participants starting left of `BTN`.
- **5.3.2 Base Actions & Touch-Move:** Everyone may always **Swap** (`A <-> 1`, `A <-> 2`, `B <-> 1`, `B <-> 2`, or **Switch Both**) or **Pass**. Under the **Touch-Move Rule**, if a 1-card-inspection player touches the Junk Card they chose not to look at, they are required to take it (blind swap).
- **5.3.3 Junk Inspection by Position & Table Size:** Unless **Junk-Blind**, the number of Junk Cards you get to look at depends on table size and position:
  - **2–4 max:** `BTN` (`D`) sees **both (`2`)** Junk Cards; everyone else sees **`1`**.
  - **5–6 max:** `BTN` and `CO` see **both (`2`)** Junk Cards; everyone else sees **`1`**.
  - **7–8 max:** `BTN`, `CO`, and `HJ` see **both (`2`)** Junk Cards; everyone else sees **`1`**.
- **5.3.4 Universal Exposure Choice & Positional Upcards:** Only these positions must expose 1 initial Upcard at each table size:
  - **2–4 max:** `BTN` (`D`)
  - **5–6 max:** `BTN, CO`
  - **7–8 max:** `BTN, CO, HJ`
  Every exposing seat **chooses which of its 2 cards (`Card 1` or `Card 2`) to flip face up** immediately after completing its Junk Chain action (unless it folded). All other seats (`LJ`, `UTG`, `-1`, `-2`, `-3`, plus `CO` at 2–4 max and `HJ` at 3–6 max) keep both initial hole cards **secret**.
- **5.3.5 Dealer Junk Turn (`BTN` Always Plays Junk Chain):** The Dealer (`BTN` / `D`) **always gets a Junk turn** (never skipped). Following the same universal exposure rule in **5.3.4**, `BTN` resolves their Junk action first, then chooses 1 of their 2 cards to flip face up as their **Upcard** (this is the general rule for all exposing seats, not a Dealer-only rule). Afterward, both Junk Cards are set aside face down and Player Turns begin.
- **5.3.6 Face-Up Action Cards & Bust Reveal:** Any new card dealt afterward due to a **Hit**, **Split**, or **Double Down** is dealt **face up** (initial secret hole cards remain hidden underneath). If a Player **Busts**, they must immediately reveal all cards in the busted hand; if a Player busts a **Split** (or **Quad Split**) hand, they **only show the split hand they busted on**, not all split hands.

### 5.4 How the Dealer Plays (Free Play)
In Level 2, the Dealer (`BTN`) is a full strategic Participant—**not** an automated house hand:
- **5.4.1 No S17 / H17 Restriction:** The Dealer is **not** required to hit on 16 or stand on 17 and may Hit or Stand on **any total**.
- **5.4.2 Turn Timing:** The Dealer acts **last** after all active Players finish, flipping their hole card face up before acting.
- **5.4.3 Allowed Dealer Actions:** The Dealer may **Hit**, **Stand**, **Split** once on equal-value initial cards (**no resplits** and **no Quad Splits**), and **Double Down** (initial hand or immediately after splitting).
- **5.4.4 Dealer No-BJ Win:** If the Dealer holds the sole or tied highest total **without** having a Blackjack and **no active standard Player busts**, the Dealer earns **Dealer No-BJ Win (`-2`)**, and every active Player who did not tie the Dealer for highest total receives **Lose to No-BJ Dealer (`+2`)**.

### 5.5 Double Down
- **5.5.1 Eligibility:** A Participant may **Double Down** on their initial 2-card hand or immediately after a standard Split (Double After Split).
- **5.5.2 Effect:** Doubling Down deals **exactly 1** additional card and doubles that hand's Win (`-2`), Loss (`+2`), or Bust (`+2`) stakes. A doubled hand that **Pushes** scores **`+0`** (neutral, unchanged).
- **5.5.3 Restriction:** Participants cannot Double Down on hands created by a **Quad Split**.

### 5.6 Quad Splits
- **5.6.1 Trigger:** If a Player holds **4 cards of the same rank** or **2 pairs** across their hand(s), they **must** perform a **Quad Split** into 4 separate hands.
- **5.6.2 Deal & Ordering:** The Dealer deals 1 card **face down** to each of the 4 split hands. The Player assigns them as Hand 1, Hand 2, Hand 3, and Hand 4 before playing.
- **5.6.3 Dealer-Only Comparison:** Quad Split hands compete **strictly against the Dealer's hand(s)**, not other Players:
  - *Single Dealer Hand:* Higher total = **Win**, equal = **Push**, lower or bust = **Loss**.
  - *Dealer Split (2 Hands):*
    - **Win:** Beats at least 1 Dealer hand and loses to neither (`2W` or `1W + 1P`).
    - **Loss:** Busts, or loses to at least 1 Dealer hand and beats neither (`2L` or `1L + 1P`).
    - **Push:** Beats 1 and loses to 1, or ties both (`1W + 1L` or `2P`).
- **5.6.4 Quad Split Scoring (Absolute `=`):** Written in `Win-Push-Loss` (`W-P-L`) form:
  - **True Sweep (`4-0-0`):** `=-5` *(if all four hands are `21`, becomes **Apex `=-7`**; if all four hands are Blackjacks, becomes **God `=-8`**—both still count even if the Dealer has Blackjack)*.
  - **Freefall (`0-0-4`):** `=max(LFS, previous score + 3)`.
  - **All Other Records:** `=(# of Losses) - (# of Wins)`.

### 5.7 Standard Floor (Negative Limit) & Breakthroughs
- **5.7.1 Standard Floor (`-3`):** The Standard Floor (`-3`) is a **limit on how negative you may go** without a **Breakthrough** — **not** a protective minimum (it never prevents your score from rising higher).
- **5.7.2 Breakthrough Triggers:** Earning **Two Blackjacks (`=-4`)**, **True Sweep (`4-0-0`)**, **Apex**, or **God** triggers a Breakthrough, setting a deeper **Temporary Floor** equal to the negative score just reached (e.g., `-4` or `-5`).
- **5.7.3 Clearing the Temporary Floor:** The Temporary Floor remains active until the Participant's score reaches or rises mathematically above `-3`, at which point their negative limit returns to `-3`.

### 5.8 Level 2 Scoring Table & Resolution Order
Folding (`0`) bypasses scoring completely. For all active Participants, resolve **Section 1 (`=`)** first to set the Base Score, then add **Section 2 (`+/-`)**, then apply the **Negative Floor Limit** and **Forfeit/HF check**:

1. **Absolute (`=`) — Sets Base Score (Resolves 1st)**
   - **Quad Split:** `=(Losses - Wins)` *(or `True Sweep =-5`, `Apex =-7`, `God =-8`, `Freefall =max(LFS, prev + 3)`)*
   - **Two Blackjacks:** `=-4` *(Breakthrough — flat `-4` regardless of other Blackjacks)*
2. **Relative (`+/-`) — Always Adds to Base Score (Resolves 2nd)**
   - **Blackjack** *(pick highest applicable tier if Two Blackjacks did not apply)*:
     - **Sole Blackjack:** `-3`
     - **Blackjack:** `-2`
   - **Win:**
     - **Dealer No-BJ Win:** `-2`
     - **Double Win:** `-2` per doubled win
     - **Win:** `-1` per win
   - **Push:**
     - **Push:** `+0` per push *(no change to Base Score)*
     - **Double Push:** `+0` per doubled push *(neutral, no change to Base Score)*
   - **Bust:**
     - **Double Bust:** `+2` per doubled bust
     - **Bust:** `+1` per bust
   - **Loss:**
     - **Lose to No-BJ Dealer:** `+2`
     - **Double Loss:** `+2` per doubled loss
     - **Loss:** `+1` per loss
3. **Negative Floor Limit & Forfeits (Resolves 3rd)**
   - Enforce the active floor limit (`-3` or active Temporary Floor) so scores cannot drop more negative than that limit unless a Breakthrough just triggered.
   - Reaching or exceeding **`LFS`** arms a Forfeit. **Hitting `HFS`** immediately triggers the **Highest Forfeit (HF)**, **resets your score to `0`**, clears armed status, and awards cumulative `FP`. Otherwise, **being forfeit armed and then dropping to `0` or lower** by normal scoring triggers the highest forfeit threshold you reached and awards cumulative `FP` (e.g., after three forfeits you have `1 + 2 + 3 = 6 FP`).
   - **Standings Ranking:** Players are ranked by lowest **Forfeit Points (FP)** first, then lowest **Current Score** as the tiebreaker (no sum).

### 5.9 Designer's Strategy Notes
- **5.9.1 Positive-Score Aggression:** When your score is positive, standing on 17–18 is usually losing: Push (`+0`) stalls at a positive score, Loss/Bust (`+1`) worsens your score, and Bust and Loss cost the same. A positive-score player should hit 17–18 to chase table-high, accepting bust risk at no extra cost over a likely loss. When negative, the strategy inverts: stand on 17–18 to protect the score.
- **5.9.2 Mid-Total Doubling:** Doubling on 12–14 can be correct here because the Junk Chain removes 10s/Aces within the round (lowering bust risk on the depleted single-round deck) and scoring is table-relative (you need table-high, not 21). This is a within-round read, not a cross-round count (since Levels 1 and 2 reshuffle a fresh 52-card deck every round).
- **5.9.3 Position Gradient:** Early seats are information-poor (1 Junk Card read) but unreadable; late seats gain **2-card Junk reads** as the table grows while carrying matching exposure costs (**2–4 max:** `BTN`; **5–6 max:** `BTN, CO`; **7–8 max:** `BTN, CO, HJ`). Do not "fix" late position by removing its exposure cost or early position by giving it late privileges — balance is maintained by Positional Monotonicity.

---

## 6. Go Mode (Currently Disabled)

- **6.1 Status:** **Go Mode** is visible on the main menu but is **disabled for now** and cannot be started while under development. Use **Start Game** (Play Bots) or **Live Scorekeeper** for active sessions.
