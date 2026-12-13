# Draft Strategy: Threshold-Equal Forfeit Points (`FP = Threshold`)

> **Status:** Draft / Proposed Strategy Reference (Not yet implemented in game engine or published to live navigation).
> **Scope:** Analyzes the strategic and mathematical implications of setting each forfeit tier's penalty equal to its score threshold (e.g., thresholds at `3, 6, 10, 14` award `3 FP, 6 FP, 10 FP, 14 FP` instead of linear `1, 2, 3, 4 FP`) across **Level 3** and **Level 2**.

---

## 1. Executive Summary & Mathematical Core

Under the current linear forfeit system, every crossed threshold costs an incremental **`+1 FP`** (`Tier 1 = 1 FP`, `Tier 2 = 2 FP`, `Tier 3 = 3 FP`, `Tier 4 = 4 FP`). Reaching `14` instead of `10` costs only `1` additional FP, which creates an incentive distortion: players already deep in debt often prefer "suicide resetting" into `HFS` to wipe their current score back to `0` at negligible incremental FP cost.

Under the **Threshold-Equal FP System** (`FP = threshold`):
- **Forfeit 1 (`LFS = 3`):** Awards **`3 FP`**
- **Forfeit 2 (`6`):** Awards **`6 FP`** (`+3 FP` incremental)
- **Forfeit 3 (`10`):** Awards **`10 FP`** (`+4 FP` incremental)
- **Forfeit 4 (`HFS = 14`):** Awards **`14 FP`** (`+4 FP` incremental)

Because standings in Levels 2–3 rank **cumulative `FP` strictly first**, this changes the game from managing incremental `+1` risk to **steep non-linear penalty cliffs**.

---

## 2. Level 3 Optimal Strategy Adjustments

### 2.1 Lowering the `Card 1 = Ace` Press Ceiling
In linear FP, pressing on `Card 1 = Ace` remains +EV up to `Score = +2` (and occasionally `+3` in late 2-card vision seats) because a bad outcome risks at most `+1 FP` if pushed over the next threshold.

Under `FP = threshold`:
- At `Score = +2` with thresholds `[3, 6, 10, 14]`, an unpressed loss (`+1`) crosses into `LFS = 3` (`3 FP`). But a **Pressed Loss (`+2`)** jumps your score to `+4`, or a **Pressed Lose to No-BJ Dealer (`+4`)** jumps your score to `+6`, instantly triggering **Forfeit 2 (`6 FP`)**.
- **New Press Rule:** **Never Press at `Score >= 2`**. Only Press `Card 1 = Ace` at `Score = 0` or `Score = 1` (and only if uncursed). At `Score >= 2`, the downside of vaulting across multi-forfeit gaps (`3 → 6 FP`) completely destroys the EV advantage of the `2×` win.

### 2.2 Tighter `Fold (0)` at the Threshold Gates (`t_k - 1`)
With `LFS = 3` costing `3 FP` instead of `1 FP`:
- At `Score = +2` (`LFS - 1`), any stiff `13–16` facing a strong table or dealer upcard `7–A` is an **automatic Fold (`0`)**. In the linear system, players could occasionally gamble for a push because crossing `LFS` cost only `1 FP`. Under the new system, risking an immediate `3 FP` penalty to save a single point of score is mathematically unjustifiable.
- Similarly, at `Score = +5` (`t_2 - 1`) or `Score = +9` (`t_3 - 1`), folding weak stiffs becomes mandatory rather than optional.

### 2.3 The Extinction of "HFS Suicide / Debt Bailouts"
- Under linear FP, a player at `+11` facing threshold `14` often plays recklessly because hitting `14` only costs `4 FP` while wiping their score from `+14 → 0` (effectively trading `1 FP` for a `14`-point debt reduction).
- Under `FP = 14`, hitting `HFS` is an insurmountable catastrophe. A player at `+11` or `+12` must adopt **ultra-defensive survival play**: standing on stiffs (`13–16`) if any player or dealer can bust, avoiding doubles, and actively stalling below `14`.

### 2.4 Double Down Stakes Inflation
- A doubled loss is shielded at `+1` (or `+2` if pressed). However, against a `Dealer No-BJ Win`, active players receive `Lose to No-BJ Dealer (+2)` (or `+4` pressed).
- At `Score = 4` (2 points below threshold `6`), doubling an `11` carries catastrophic tail risk: if the Dealer makes a high hand without Blackjack, the `+2` / `+4` penalty catapults you directly into `6 FP` or `10 FP`.
- **Adjustment:** Restrict Double Down to situations where your score is at least **3 points below the next forfeit threshold** (`Score <= t_k - 3`).

---

## 3. Level 2 Optimal Strategy Adjustments

### 3.1 Respecting Free-Play Dealer Power
In Level 2, the Free-Play Dealer can Hit, Stand, Split, and Double freely to achieve `Dealer No-BJ Win (-2)`, dealing `Lose to No-BJ Dealer (+2)` to all live players.
- If thresholds are `[3, 6, 10, 14]`, any player sitting at `Score = +1` who fails to tie the Dealer's winning hand gets bumped directly to `+3`, crossing `LFS` and arming **`3 FP`**.
- Players at `Score = +1` must play much more cautiously against weak Dealer upcards: standing on `12–16` whenever the Dealer shows `2–6` to let the Dealer bust out rather than risking a player bust (`+1`) that crosses `LFS`.

### 3.2 Pair Splitting Conservatism Near Thresholds
- Standard pair splits (e.g., `9-9` or `8-8`) create two independent hands. While `Split Sweep (=-3)` remains powerful, losing both hands (`+1` on Hand 1, `+1` on Hand 2) produces a `+2` score swing.
- If you sit at `t_k - 1` (e.g., `Score = 5` before threshold `6`), splitting creates an unnecessary `~22%` probability of suffering a `+2` double-loss that triggers the higher tier.
- **Adjustment:** Keep and Stand `9-9` (and keep `8-8`) whenever sitting at `t_k - 1` or `t_k - 2`.

---

## 4. Comparison: Linear FP vs. Threshold-Equal FP

| Strategic Dimension | Linear FP (`1, 2, 3, 4 FP`) | Threshold-Equal FP (`3, 6, 10, 14 FP`) |
| :--- | :--- | :--- |
| **`LFS` Crossing Penalty** | Mild (`1 FP`) | Severe (`3 FP` or initial threshold value) |
| **HFS Reset Incentive** | Fosters "suicide resets" to wipe high scores | Eliminates suicide resets; `HFS` is game-losing |
| **`Card 1 = Ace` Press Ceiling** | Safe up to `Score <= +2` or `+3` | Capped strictly at `Score <= +1` |
| **Fold (`0`) Frequency** | Moderate | Very high near any `t_k - 1` gate |
| **Comeback Potential** | High across 3–5 orbits | Low once multi-forfeits occur; tight front-running |
| **FP-Out End Conditions** | Works with defaults (`4–8 FP`) | Requires scaling end targets to `20–30 FP` |

---

## 5. Match Format & Meta Considerations

If Threshold-Equal FP is adopted:
1. **End Conditions Must Scale:** Under the default `FP-out = 6 FP`, a player crossing the second threshold (`6`) in their first armed stretch would immediately forfeit out of the entire match on round 2 or 3. Tables must set `FP-out` to at least `20–30 FP` (or use fixed Orbit/Round counts).
2. **Threshold Gap Balancing:** The gap between thresholds (`t_k - t_{k-1}`) dictates the incremental FP penalty. Spacing thresholds evenly (e.g., `3, 6, 9, 12` with `+3` gaps) provides much fairer risk gradients than accelerating gaps (e.g., `3, 7, 12, 18`).
