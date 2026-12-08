# Torture Blackjack — Official Rules (Levels 0–2)

Welcome to **Torture Blackjack**, a competitive twist on Blackjack where the goal is to keep your score as low as possible and avoid triggering table Forfeits.

*Prerequisite: Standard Blackjack card values, hitting, standing, busting, and 21.*

---

## 1. Core Definitions

- **1.1 Participant:** Anyone actively playing in the current round (both Players and the Dealer).
- **1.2 Player:** Any Participant at the table other than the current Dealer.
- **1.3 The Table:** All Participants combined.
- **1.4 Blackjack:** A 2-card total of 21 made from an Ace and a 10-value card (`10`, `J`, `Q`, or `K`). In Level 1 and Level 2, a 2-card 21 formed immediately after splitting also counts as a Blackjack for scoring. A 21 made with 3 or more cards is never a Blackjack.
- **1.5 Bust:** A hand whose total exceeds 21.
- **1.6 Forfeit:** A table-assigned punishment triggered after reaching a Forfeit threshold and resetting back to `0` or lower.
- **1.7 Lowest Forfeit Score (LFS):** The lowest score threshold that arms a Forfeit.
- **1.8 Highest Forfeit Score (HFS):** The highest (last) Forfeit threshold offered at the table, triggering the **Highest Forfeit (HF)**.
- **1.9 Forfeit Points (FP):** Cumulative penalty points awarded each time a Participant performs a Forfeit (`1 FP` for the 1st forfeit, `2 FP` for the 2nd, etc.).
- **1.10 Standard Floor:** The lowest score (`-3` in Level 2) a Participant can reach without earning a **Breakthrough**.
- **1.11 Breakthrough:** A rare round achievement that unlocks a Temporary Floor below the Standard Floor until the Participant's score rises back to or above `-3`.

---

## 2. General Scoring Mechanics

Torture Blackjack uses golf-style cumulative scoring where **lower scores are better**.

- **2.1 Absolute Scores (`=`):** Operators with `=` (e.g., `=0`, `=-5`) overwrite your score directly to that value, clearing prior points.
- **2.2 Relative Scores (`+/-`):** Operators without `=` (e.g., `-1`, `+2`) add to or subtract from your Base Score.
- **2.3 Mandatory Resolution Order:** Every round resolves in strict order:
  1. **Absolute (`=`)** resets resolve first to establish the round's Base Score (if none apply, Base Score is your previous score).
  2. **Relative (`+/-`)** modifiers always add onto that Base Score (`End Score = Base + Relative`).
  3. **Floor / Breakthrough Clamp** applies (Level 2).
  4. **Forfeit & HF Check** updates Armed status and Forfeit Points (Levels 1–2).
- **2.4 Arming & Triggering Forfeits (Levels 1–2):**
  1. Reaching or exceeding `LFS` **arms** a Forfeit. While armed, keep playing and track the highest threshold you reach.
  2. Once your score resets to **`0` or lower**, you must perform the Forfeit for the highest threshold you reached and earn `FP` (`1` for the 1st forfeit, `2` for the 2nd, etc.).
- **2.5 Final Game Ranking:** Ranked by **`End Score + FP`** (lowest wins). Ties break in favor of the Participant with **fewer Forfeit Points**.

---

## 3. Level 0 — Base Game

- **3.1 Setup & Deck:** Played from a single 52-card deck that persists across rounds and reshuffles only when empty. Choose a random Dealer; the button rotates clockwise each round. No Splits or Forfeits are used.
- **3.2 The Deal:** Players receive **2 cards face up**. The Dealer receives **1 upcard** and **1 hole card** (face down).
- **3.3 Immediate Blackjack:** Any Player dealt a natural Blackjack reveals it immediately and skips their turn.
- **3.4 Player Turns:** Starting to the Dealer's left and moving clockwise, Players may **Hit** or **Stand**.
- **3.5 Dealer Turn:** After all Players act, the Dealer reveals their hole card and follows **H17** (must Hit on `16` or `Soft 17`, must Stand on `Hard 17` or higher).
- **3.6 Head-to-Head Scoring:** Players compete strictly against the Dealer (not each other):
  - **Blackjack (`=-1`):** Natural Blackjack when the Dealer does not have Blackjack.
  - **Push (`=0`):** Tie the Dealer, beat the Dealer without Blackjack, or both hold Blackjack.
  - **Loss (`+1`):** Lower non-busted total than a non-busted Dealer.
  - **Bust (`+1`):** Exceed 21 (applies even if the Dealer also busts).

---

## 4. Level 1 — Splits, Forfeits & The Junk Chain

- **4.1 Overview:** Level 1 introduces hidden initial dealing, a **Pre-Play Fold** check (max **1** fold in a row), the **Junk Chain**, pair splits, table-wide competition, and **Forfeits**.
- **4.2 The Deal:** Everyone (including the Dealer **`D`**) receives **2 cards face down**.
- **4.3 Integrated Turn Flow & Pre-Play Fold (1-Card Check):**
  1. The round flows clockwise starting from the first active Player to the Dealer's left (`D`). Action is resolved player-by-player: each player completes their Fold decision and their Junk action before passing to the next player.
  2. When action reaches a non-Dealer Player, they look at **only their 1st hole card** while keeping their 2nd card hidden.
  3. Choose **Fold (`F`)** to sit out of the round with `0` score change (the Junk Card immediately passes to the next player), or **See 2nd Card (`Space`)** to reveal your 2nd card privately and immediately proceed to your Junk Card turn.
  4. **Level 1 Fold Restrictions:** You **cannot fold** with a **negative score (`< 0`)**, **2 rounds in a row** (capped at **1 consecutive fold** in Level 1; playing any round resets your fold streak to `0`), if you are the Dealer (`D`), or if you are the last remaining active non-Dealer Player.
- **4.4 The Junk Chain:**
  1. Draw 1 face-up **Junk Card**.
  2. When an active Player plays (chooses See 2nd Card), they immediately inspect the Junk Card and may **Swap** it with either card in their hand (passing the replaced card as the new Junk Card) or **Pass** without swapping.
  3. Immediately after deciding, the Player flips **1 card face up** and leaves the other face down. Players do **not** reveal Blackjacks early. After the Junk Chain concludes, the Hero always sees both of their cards regardless of whether or not they folded.
  4. When the Junk Chain reaches the Dealer (`D`), the Dealer looks at their 2 cards, chooses 1 to flip face up as their **Upcard**, and may Swap the Junk Card with either card or Pass. Afterward, the final Junk Card is set aside face down and Player Turns begin.
- **4.5 Player & Dealer Turns:**
  1. **Splits:** On their first action, an active Player with two equal-value cards may **Split** once into 2 hands (no resplits), receiving 1 additional card per hand.
  2. **Hidden Information:** A Player's cards remain partially hidden (1 upcard + 1 downcard, plus any hit cards) until they **Bust** or the round ends.
  3. **Dealer Turn:** The Dealer reveals their hole card and plays under **H17**.
- **4.6 Table-Wide Competition:** Every non-busted active hand at the table (including the Dealer's; folded players do not participate) competes against all other non-busted active hands:
  - **Win:** Ties or holds the highest non-busted total at the table.
  - **Loss:** Holds the lowest non-busted total at the table (only if strictly below the highest total).
  - **Push:** Any non-busted hand between the highest and lowest totals (or when all non-busted hands tie).
- **4.7 Level 1 Scoring (Absolute First, Then Relative):**
  *Priority Rule: If Blackjack or Win applies, Push does not apply. Loss and Bust always apply.*
  - **Blackjack (`=-2` per BJ)** — Absolute `=`
  - **Win (`=-1` per Win)** — Absolute `=`
  - **Push (`=0`)** — Absolute `=`
  - **Loss (`+1` per Loss)** — Relative `+`
  - **Bust (`+1` per Bust)** — Relative `+`
  - **Standings Ranking:** Players are ranked by lowest **Forfeit Points (FP)** first, then lowest **Current Score**.

---

## 5. Level 2 — Doubles, Quad Splits & Breakthroughs

- **5.1 Overview:** Level 2 adds a **Pre-Play Fold** check on a single hole card, upgrades the Junk Chain, frees the Dealer from casino hit/stand rules, adds **Double Down**, **Quad Splits**, **Standard Floor (`-3`)**, **Breakthroughs**, and shifts almost all scoring into additive **Relative (`+/-`)** modifiers.

### 5.2 Integrated Turn Flow & Pre-Play Fold (1-Card Check)
- **5.2.1 Turn Flow:** Action moves clockwise player-by-player starting left of the Dealer `D`. Each player resolves their Fold choice and (if playing) their Junk Chain turn before passing clockwise.
- **5.2.2 Initial Peek:** When action reaches a non-Dealer Player, they look at **only their 1st hole card** while keeping their 2nd card hidden.
- **5.2.3 Fold or Play:**
  - **Fold (`F`):** Sit out of the round completely (`0` net score change). The Junk Cards immediately pass clockwise to the next player.
  - **See 2nd Card (`Space`):** Reveal your 2nd hole card privately and immediately take your Junk Chain turn.
- **5.2.4 Fold Restrictions:**
  - **Negative Score Lock:** You **cannot fold** if your current score entering the round is **negative (`< 0`)**.
  - **2-Fold Streak Cap:** You may **not fold more than 2 rounds in a row** in Level 2 (compared to max **1** in a row in Level 1). Playing any round (choosing **See 2nd Card**) resets your consecutive fold count to `0`.
  - **Dealer (`D`) & Last Player:** The Dealer (`D`) cannot fold, and the last remaining active non-Dealer Player cannot fold if everyone else has folded.

### 5.3 Junk Chain, Touch-Move Rule & Positional Upcards
- **5.3.1 Initial Draw:** **2 Junk Cards (`A` and `B`)** are placed face down to begin the Junk Chain clockwise among active (non-folded) Participants starting from the Dealer's left.
- **5.3.2 Single-Card Inspection & Swapping:** The acting Participant looks at their 2-card hand and may peek at **1** of the 2 Junk Cards (never both before deciding). They may swap that inspected Junk Card with either card in their hand, or **Pass**, passing both Junk Cards clockwise.
- **5.3.3 Touch-Move Rule (Blind Swaps):** Even after inspecting one Junk Card (e.g., `A`), the player is still permitted to swap with the uninspected Junk Card (`B`). However, **if a player touches the junk card they chose not to look at, they are required to take it** (blind swap).
- **5.3.4 Switch Both Cards:** A player may also choose to swap **both** cards in their hand with both Junk Cards (`A` & `B`) simultaneously.
- **5.3.5 Hero Visibility:** Once the Junk Chain finishes, the Hero can see both of their cards regardless of whether or not they folded.
- **5.3.6 Positional Upcards (`D` = Dealer):** Only designated late positions must expose 1 initial Upcard after their Junk Chain turn; all other active Players keep both initial hole cards **secret**:
  - **2–4 Players:** Only **D** (the Dealer) shows 1 Upcard.
  - **5–6 Players:** **D** (the Dealer) and **CO** (1 seat right of the Dealer) each show 1 Upcard; **HJ** and earlier seats play in secret.
  - **7–8 Players:** **D** (the Dealer), **CO** (1 seat right of the Dealer), and **HJ** (2 seats right of the Dealer) each show 1 Upcard.
- **5.3.7 Dealer Junk Turn Before Upcard:** When the Junk Chain reaches the Dealer (**D**), the Dealer inspects 1 Junk Card and swaps or passes **before** choosing and flipping their **Upcard** face up. Afterward, both Junk Cards are set aside face down and Player Turns begin.
- **5.3.8 Face-Up Action Cards & Bust Reveal:** Any new card dealt afterward due to a **Hit**, **Split**, or **Double Down** is dealt **face up** (initial secret hole cards remain hidden underneath). If a Player **Busts**, they must immediately reveal **all** of their cards.

### 5.4 How the Dealer Plays (Free Play)
In Level 2, the Dealer is a full strategic Participant—**not** an automated house hand:
- **5.4.1 No S17 / H17 Restriction:** The Dealer is **not** required to hit on 16 or stand on 17 and may Hit or Stand on **any total**.
- **5.4.2 Turn Timing:** The Dealer acts **last** after all active Players finish, flipping their hole card face up before acting.
- **5.4.3 Allowed Dealer Actions:** The Dealer may **Hit**, **Stand**, **Split** once on equal-value initial cards (**no resplits** and **no Quad Splits**), and **Double Down** (initial hand or immediately after splitting).
- **5.4.4 Dealer No-BJ Win:** If the Dealer holds the sole or tied highest total **without** having a Blackjack and **no active standard Player busts**, the Dealer earns **Dealer No-BJ Win (`-2`)**, and every active Player who did not tie the Dealer for highest total receives **Lose to No-BJ Dealer (`+2`)**.

### 5.5 Double Down
- **5.5.1 Eligibility:** A Participant may **Double Down** on their initial 2-card hand or immediately after a standard Split (Double After Split).
- **5.5.2 Effect:** Doubling Down deals **exactly 1** additional card and doubles that hand's Win (`-2`), Loss (`+2`), Bust (`+2`), or Push (`=1`) stakes.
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

### 5.7 Standard Floor & Breakthroughs
- **5.7.1 Standard Floor (`-3`):** No Participant's score may drop below `-3` without a **Breakthrough**.
- **5.7.2 Breakthrough Triggers:** Earning **Sole Double Blackjack**, **True Sweep (`4-0-0`)**, **Apex**, or **God** triggers a Breakthrough, setting a **Temporary Floor** equal to the score just reached (e.g., `-5`).
- **5.7.3 Clearing the Temporary Floor:** The Temporary Floor remains active until the Participant's score reaches or rises mathematically above `-3`, at which point their floor returns to `-3`.

### 5.8 Level 2 Scoring Table & Resolution Order
Resolve **Section 1 (`=`)** first to set the Base Score, then add **Section 2 (`+/-`)**, then apply the **Floor/Breakthrough clamp** and **Forfeit/HF check**:

1. **Absolute (`=`) — Sets Base Score (Resolves 1st)**
   - **Quad Split:** `=(Losses - Wins)` *(or `True Sweep =-5`, `Apex =-7`, `God =-8`, `Freefall =max(LFS, prev + 3)`)*
   - **Double Push:** `=1`
   - **Push:** `=0`
2. **Relative (`+/-`) — Always Adds to Base Score (Resolves 2nd)**
   - **Blackjack** *(pick highest applicable tier—do not stack)*:
     - **Sole Double Blackjack:** `-4` *(Breakthrough)*
     - **Sole Blackjack:** `-3`
     - **Double Blackjack:** `-3`
     - **Blackjack:** `-2`
   - **Win:**
     - **Dealer No-BJ Win:** `-2`
     - **Double Win:** `-2` per doubled win
     - **Win:** `-1` per win
   - **Bust:**
     - **Double Bust:** `+2` per doubled bust
     - **Bust:** `+1` per bust
   - **Loss:**
     - **Lose to No-BJ Dealer:** `+2`
     - **Double Loss:** `+2` per doubled loss
     - **Loss:** `+1` per loss
3. **Floor & Forfeits (Resolves 3rd)**
   - Clamp score at active floor (`-3` or active Temporary Floor) unless a Breakthrough just triggered.
   - Arm Forfeit if `End Score >= LFS`, trigger `+FP` if armed and `End Score <= 0`, and trigger **Highest Forfeit (HF)** if `End Score >= HFS`.
   - **Standings Ranking:** Players are ranked by lowest **Forfeit Points (FP)** first, then lowest **Current Score**.

---

## 6. Go Mode (Currently Disabled)

- **6.1 Status:** **Go Mode** is visible on the main menu but is **disabled for now** and cannot be started while under development. Use **Start Game** (Play Bots) or **Live Scorekeeper** for active sessions.
