export type ScorekeeperLevel = 0 | 1 | 2 | 3;

export interface ScorekeeperConfig {
  level: ScorekeeperLevel;
  playerCount: number;
  lfs: number;
  hfs: number;
  standardFloor: number;
}

export interface LivePlayer {
  seat: number;
  name: string;
  score: number;
  fp: number;
  forfeitsDone: number;
  armed: boolean;
  activeFloor: number;
  hfCount: number;
  breakthroughs: number;
  junkBlind?: boolean;
}

export interface RoundEntry {
  // Shared (Levels 1–2)
  folded?: boolean;

  // Level 0
  l0Outcome: 'none' | 'blackjack' | 'push' | 'win' | 'loss' | 'bust';

  // Level 1
  l1Abs: 'none' | 'push' | 'score' | 'split_sweep';
  l1BjCount: number;
  l1WinCount: number;
  l1LossCount: number;
  l1BustCount: number;

  // Level 2 & 3
  l2Abs: 'none' | 'quad' | 'two_bjs' | 'split_sweep';
  quadW: number;
  quadP: number;
  quadL: number;
  quadBonus: 'none' | 'apex' | 'god';
  bjTier: 'none' | 'sole_bj' | 'bj';
  bjCount: number;
  dealerNoBjWin: boolean;
  doubleWinCount: number;
  winCount: number;
  doublePushCount: number;
  pushCount: number;
  doubleBustCount: number;
  bustCount: number;
  loseNoBjDealer: boolean;
  doubleLossDealerCount?: number;
  doubleLossCount: number;
  lossCount: number;

  // Level 3
  pressed?: boolean;
  overbooked?: boolean;
  curseDelta?: number;
}

export interface PlayerRoundPreview {
  hasInput: boolean;
  absScore: number | null;
  relScore: number;
  endScore: number;
  nextFloor: number;
  nextArmed: boolean;
  nextJunkBlind: boolean;
  fpEarned: number;
  nextForfeitsDone: number;
  hfTriggered: boolean;
  breakthroughTriggered: boolean;
  summary: string;
}

export interface RoundSnapshot {
  round: number;
  dealerSeat: number;
  playersBefore: LivePlayer[];
  dealerBefore: number;
  entries: Record<number, RoundEntry>;
  summaries: Record<number, string>;
}

export interface ScorekeeperState {
  phase: 'setup' | 'playing';
  config: ScorekeeperConfig;
  round: number;
  dealerSeat: number;
  players: LivePlayer[];
  history: RoundSnapshot[];
}

const STORAGE_KEY = 'torture_blackjack_live_scorekeeper_v1';

export function createEmptyEntry(): RoundEntry {
  return {
    folded: false,
    l0Outcome: 'none',
    l1Abs: 'none',
    l1BjCount: 0,
    l1WinCount: 0,
    l1LossCount: 0,
    l1BustCount: 0,
    l2Abs: 'none',
    quadW: 0,
    quadP: 0,
    quadL: 0,
    quadBonus: 'none',
    bjTier: 'none',
    bjCount: 1,
    dealerNoBjWin: false,
    doubleWinCount: 0,
    winCount: 0,
    doublePushCount: 0,
    pushCount: 0,
    doubleBustCount: 0,
    bustCount: 0,
    loseNoBjDealer: false,
    doubleLossDealerCount: 0,
    doubleLossCount: 0,
    lossCount: 0,
    pressed: false,
    overbooked: false,
    curseDelta: 0,
  };
}

export function createInitialPlayers(names: string[], count: number, standardFloor = -3): LivePlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    seat: i + 1,
    name: names[i]?.trim() || `P${i + 1}`,
    score: 0,
    fp: 0,
    forfeitsDone: 0,
    armed: false,
    activeFloor: standardFloor,
    hfCount: 0,
    breakthroughs: 0,
    junkBlind: false,
  }));
}

export function formatSigned(val: number): string {
  return val > 0 ? `+${val}` : String(val);
}

export function previewPlayerRound(
  player: LivePlayer,
  entry: RoundEntry,
  config: ScorekeeperConfig,
  isDealer: boolean
): PlayerRoundPreview {
  const level = config.level;
  const lfs = Number.isFinite(Number(config.lfs)) ? Number(config.lfs) : 4;
  const hfs = Number.isFinite(Number(config.hfs)) ? Number(config.hfs) : 7;
  const rawStdFloor = Number(config.standardFloor);
  const standardFloor = level >= 2
    ? (Number.isFinite(rawStdFloor) && rawStdFloor < 0 ? rawStdFloor : -3)
    : 0;
  const currentScore = Number.isFinite(Number(player.score)) ? Number(player.score) : 0;
  const rawActiveFloor = Number(player.activeFloor);
  const activeFloor = level >= 2
    ? (Number.isFinite(rawActiveFloor) && rawActiveFloor < 0 ? rawActiveFloor : standardFloor)
    : 0;

  if (level === 0) {
    let absScore: number | null = null;
    let relScore = 0;
    let summary = '—';
    const hasInput = entry.l0Outcome !== 'none';

    if (entry.l0Outcome === 'blackjack') {
      absScore = -1;
      summary = 'Blackjack (=-1)';
    } else if (entry.l0Outcome === 'push') {
      absScore = 0;
      summary = 'Push (=0)';
    } else if (entry.l0Outcome === 'win') {
      summary = 'Win (+0)';
    } else if (entry.l0Outcome === 'loss') {
      relScore = 1;
      summary = 'Loss (+1)';
    } else if (entry.l0Outcome === 'bust') {
      relScore = 1;
      summary = 'Bust (+1)';
    }

    const base = absScore !== null ? absScore : currentScore;
    const endScore = hasInput ? base + relScore : currentScore;
    return {
      hasInput,
      absScore,
      relScore,
      endScore,
      nextFloor: 0,
      nextArmed: false,
      nextJunkBlind: false,
      fpEarned: 0,
      nextForfeitsDone: 0,
      hfTriggered: false,
      breakthroughTriggered: false,
      summary,
    };
  }

  if (level === 1) {
    if (entry.folded && !isDealer && currentScore >= 0) {
      return {
        hasInput: true,
        absScore: null,
        relScore: 0,
        endScore: currentScore,
        nextFloor: 0,
        nextArmed: Boolean(player.armed),
        nextJunkBlind: true,
        fpEarned: 0,
        nextForfeitsDone: Number(player.forfeitsDone) || 0,
        hfTriggered: false,
        breakthroughTriggered: false,
        summary: 'Fold (0)',
      };
    }

    let absScore: number | null = null;
    const parts: string[] = [];

    if (entry.l1Abs === 'score' && (entry.l1BjCount > 0 || entry.l1WinCount > 0)) {
      absScore = -2 * entry.l1BjCount - entry.l1WinCount;
      if (entry.l1BjCount > 0) parts.push(`${entry.l1BjCount}× BJ`);
      if (entry.l1WinCount > 0) parts.push(`${entry.l1WinCount}× Win`);
    } else if (entry.l1Abs === 'split_sweep') {
      absScore = -3;
      parts.push('Split Sweep (=-3)');
    } else if (entry.l1Abs === 'push') {
      absScore = 0;
      parts.push('Push (=0)');
    }

    const relScore = (Number(entry.l1LossCount) || 0) + (Number(entry.l1BustCount) || 0);
    if (entry.l1LossCount > 0) parts.push(`${entry.l1LossCount}× Loss`);
    if (entry.l1BustCount > 0) parts.push(`${entry.l1BustCount}× Bust`);

    const hasInput = absScore !== null || relScore > 0;
    const base = absScore !== null ? absScore : currentScore;
    const endScore = hasInput ? base + relScore : currentScore;

    let fpEarned = 0;
    let nextForfeitsDone = Number(player.forfeitsDone) || 0;
    let nextArmed = Boolean(player.armed);
    if (hasInput) {
      if (player.armed && endScore <= 0) {
        fpEarned = nextForfeitsDone + 1;
        nextForfeitsDone += 1;
        nextArmed = false;
      } else if (endScore >= lfs) {
        nextArmed = true;
      }
    }

    return {
      hasInput,
      absScore,
      relScore,
      endScore,
      nextFloor: 0,
      nextArmed,
      nextJunkBlind: hasInput ? (isDealer ? Boolean(player.junkBlind) : false) : Boolean(player.junkBlind),
      fpEarned,
      nextForfeitsDone,
      hfTriggered: false,
      breakthroughTriggered: false,
      summary: parts.length > 0 ? parts.join(', ') : '—',
    };
  }

  // LEVEL 2 & LEVEL 3
  if (entry.folded && !isDealer && currentScore >= 0) {
    return {
      hasInput: true,
      absScore: null,
      relScore: 0,
      endScore: currentScore,
      nextFloor: activeFloor,
      nextArmed: Boolean(player.armed),
      nextJunkBlind: true,
      fpEarned: 0,
      nextForfeitsDone: Number(player.forfeitsDone) || 0,
      hfTriggered: false,
      breakthroughTriggered: false,
      summary: 'Fold (0)',
    };
  }

  let absScore: number | null = null;
  const parts: string[] = [];
  const isOverbookedL3 = level === 3 && !isDealer && Boolean(entry.overbooked);
  const isQuad = entry.l2Abs === 'quad';
  const isTwoBjs = !isOverbookedL3 && (entry.l2Abs === 'two_bjs' || (entry.bjTier as string) === 'two_bjs');
  const isSplitSweep = !isOverbookedL3 && entry.l2Abs === 'split_sweep';

  const qW = Number(entry.quadW) || 0;
  const qP = Number(entry.quadP) || 0;
  const qL = Number(entry.quadL) || 0;
  const isGodQuad = isQuad && qP === 0 && qL === 0 && (qW === 6 || (qW === 4 && entry.quadBonus === 'god'));
  const isApexQuad = isQuad && !isGodQuad && qP === 0 && qL === 0 && (qW === 5 || (qW === 4 && entry.quadBonus === 'apex'));
  const isTrueSweep = isQuad && qW === 4 && qP === 0 && qL === 0 && !isApexQuad && !isGodQuad;
  const isQuadBreakthrough = isTrueSweep || isApexQuad || isGodQuad;
  const isFreefall = isQuad && qW === 0 && qP === 0 && qL === 4;

  if (isTwoBjs) {
    absScore = -4;
    parts.push('Two Blackjacks (=-4)');
  } else if (isSplitSweep) {
    absScore = Math.min(activeFloor, -3);
    parts.push('Split Sweep (=-3)');
  } else if (isQuad && qW + qP + qL > 0) {
    if (isGodQuad) {
      absScore = -8;
      parts.push('God Hand 6-0-0 (=-8)');
    } else if (isApexQuad) {
      absScore = -7;
      parts.push('Apex Hand 5-0-0 (=-7)');
    } else if (isTrueSweep) {
      absScore = -5;
      parts.push('True Sweep 4-0-0 (=-5)');
    } else if (isFreefall) {
      absScore = Math.max(lfs, currentScore + 3);
      parts.push(`Freefall 0-0-4 (=${absScore})`);
    } else {
      absScore = qL - qW;
      parts.push(`Quad ${qW}-${qP}-${qL} (=${absScore})`);
    }
  }

  const pressAllowed = level === 3 && Boolean(entry.pressed) && currentScore >= 0;
  const pm = pressAllowed ? 2 : 1;

  let relScore = 0;
  if (!isTwoBjs && !isSplitSweep && !isQuad) {
    if (entry.bjTier === 'sole_bj') {
      relScore -= 3;
      parts.push(`Sole BJ (${-3 * pm})`);
    } else if (entry.bjTier === 'bj') {
      relScore -= 2;
      parts.push(`BJ (${-2 * pm})`);
    }

    if (isDealer && entry.dealerNoBjWin) {
      relScore -= 2;
      parts.push(`Dealer No-BJ Win (${-2 * pm})`);
    }
    if (!isDealer && (Number(entry.doubleWinCount) || 0) > 0) {
      const n = Number(entry.doubleWinCount) || 0;
      relScore -= 2 * n;
      parts.push(`${n}× 2×Win (${-2 * n * pm})`);
    }
    if ((Number(entry.winCount) || 0) > 0) {
      const n = Number(entry.winCount) || 0;
      relScore -= n;
      parts.push(`${n}× Win (${-1 * n * pm})`);
    }
    if ((Number(entry.doublePushCount) || 0) > 0) {
      parts.push(`${entry.doublePushCount}× 2×Push (+0)`);
    }
    if ((Number(entry.pushCount) || 0) > 0) {
      parts.push(`${entry.pushCount}× Push (+0)`);
    }
    if ((entry.l2Abs as string) === 'double_push') {
      parts.push('2× Push (+0)');
    } else if ((entry.l2Abs as string) === 'push') {
      parts.push('Push (+0)');
    }
    if (!isDealer && (Number(entry.doubleBustCount) || 0) > 0) {
      const n = Number(entry.doubleBustCount) || 0;
      relScore += 2 * n;
      parts.push(`${n}× 2×Bust (+${2 * n * pm})`);
    }
    if ((Number(entry.bustCount) || 0) > 0) {
      const n = Number(entry.bustCount) || 0;
      relScore += n;
      parts.push(`${n}× Bust (+${n * pm})`);
    }
    if (!isDealer && entry.loseNoBjDealer) {
      relScore += 2;
      parts.push(`Lose No-BJ Dealer (+${2 * pm})`);
    }
    if (!isDealer && (Number(entry.doubleLossDealerCount) || 0) > 0) {
      const n = Number(entry.doubleLossDealerCount) || 0;
      relScore += 2 * n;
      parts.push(`${n}× 2×Loss vs D (+${2 * n * pm})`);
    }
    if (!isDealer && (Number(entry.doubleLossCount) || 0) > 0) {
      const n = Number(entry.doubleLossCount) || 0;
      relScore += 1 * n;
      parts.push(`${n}× 2×Loss (+${n * pm})`);
    }
    if ((Number(entry.lossCount) || 0) > 0) {
      const n = Number(entry.lossCount) || 0;
      relScore += n;
      parts.push(`${n}× Loss (+${n * pm})`);
    }
  }

  // Step 3: Press (doubles Relative +/- modifiers; blocked at any negative score < 0)
  if (pressAllowed) {
    relScore *= 2;
    parts.push('Press (×2 Rel)');
  }

  // Step 4: Overbooking (+1 penalty; non-Dealer Level 3)
  const overbookPenalty = isOverbookedL3 ? 1 : 0;
  if (overbookPenalty > 0) {
    parts.push('Overbook (+1)');
  }

  // Step 5: Table Curse (+/-)
  const curseDelta = level === 3 ? (Number(entry.curseDelta) || 0) : 0;
  if (curseDelta !== 0) {
    parts.push(`Curse (${formatSigned(curseDelta)})`);
  }

  const hasInput = parts.length > 0;
  const breakthroughTriggered = isTwoBjs || isQuadBreakthrough;

  const base = absScore !== null ? absScore : currentScore;
  const rawScore = base + relScore + overbookPenalty + curseDelta;
  const clampedScore = !hasInput
    ? currentScore
    : breakthroughTriggered
      ? rawScore
      : Math.max(activeFloor, rawScore);

  const hfTriggered = hasInput && clampedScore >= hfs;
  const endScore = hfTriggered ? 0 : clampedScore;

  let nextFloor = activeFloor;
  if (hasInput) {
    if (endScore >= standardFloor) {
      nextFloor = standardFloor;
    } else if (breakthroughTriggered) {
      nextFloor = Math.min(activeFloor, endScore);
    }
  }

  let fpEarned = 0;
  let nextForfeitsDone = Number(player.forfeitsDone) || 0;
  let nextArmed = Boolean(player.armed);
  if (hasInput) {
    if (hfTriggered) {
      fpEarned = nextForfeitsDone + 1;
      nextForfeitsDone += 1;
      nextArmed = false;
    } else if (nextArmed && endScore <= 0) {
      fpEarned = nextForfeitsDone + 1;
      nextForfeitsDone += 1;
      nextArmed = false;
    } else if (endScore >= lfs) {
      nextArmed = true;
    }
  }

  return {
    hasInput,
    absScore,
    relScore,
    endScore,
    nextFloor,
    nextArmed,
    nextJunkBlind: hasInput ? (isDealer ? Boolean(player.junkBlind) : false) : Boolean(player.junkBlind),
    fpEarned,
    nextForfeitsDone,
    hfTriggered,
    breakthroughTriggered,
    summary: parts.length > 0 ? parts.join(', ') : '—',
  };
}

export function computeStandings(players: LivePlayer[], level: ScorekeeperLevel) {
  return [...players]
    .map((p) => ({
      ...p,
      finalScore: level === 1 ? p.score + p.fp : p.score,
    }))
    .sort((a, b) => {
      if (level >= 2) {
        if (a.fp !== b.fp) return a.fp - b.fp;
        if (a.score !== b.score) return a.score - b.score;
        return a.seat - b.seat;
      }
      if (level === 1) {
        if (a.finalScore !== b.finalScore) return a.finalScore - b.finalScore;
        if (a.fp !== b.fp) return a.fp - b.fp;
        return a.seat - b.seat;
      }
      if (a.score !== b.score) return a.score - b.score;
      return a.seat - b.seat;
    });
}

function normalizePlayer(p: Partial<LivePlayer>, idx: number, defaultFloor: number, level: ScorekeeperLevel): LivePlayer {
  const rawFloor = Number(p.activeFloor);
  const activeFloor = level >= 2
    ? (Number.isFinite(rawFloor) && rawFloor < 0 ? rawFloor : defaultFloor)
    : 0;
  return {
    seat: Number(p.seat) || idx + 1,
    name: typeof p.name === 'string' && p.name.trim() ? p.name : `P${idx + 1}`,
    score: Number.isFinite(Number(p.score)) ? Number(p.score) : 0,
    fp: Number.isFinite(Number(p.fp)) ? Number(p.fp) : 0,
    forfeitsDone: Number.isFinite(Number(p.forfeitsDone)) ? Number(p.forfeitsDone) : 0,
    armed: Boolean(p.armed),
    activeFloor,
    hfCount: Number.isFinite(Number(p.hfCount)) ? Number(p.hfCount) : 0,
    breakthroughs: Number.isFinite(Number(p.breakthroughs)) ? Number(p.breakthroughs) : 0,
    junkBlind: Boolean(p.junkBlind),
  };
}

export function loadScorekeeperState(): ScorekeeperState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ScorekeeperState;
    if (!parsed || !parsed.config) return null;
    const lvl = ([0, 1, 2, 3].includes(Number(parsed.config.level))
      ? Number(parsed.config.level)
      : 2) as ScorekeeperLevel;
    const rawStdFloor = Number(parsed.config.standardFloor);
    const stdFloor =
      lvl >= 2
        ? (Number.isFinite(rawStdFloor) && rawStdFloor < 0 ? rawStdFloor : -3)
        : 0;
    const cleanLfs = Math.max(1, Number(parsed.config.lfs) || 3);
    const cleanHfs = Math.max(cleanLfs + 1, Number(parsed.config.hfs) || 7);
    const config: ScorekeeperConfig = {
      level: lvl,
      playerCount: Math.max(2, Math.min(8, Number(parsed.config.playerCount) || 5)),
      lfs: cleanLfs,
      hfs: cleanHfs,
      standardFloor: stdFloor,
    };
    const players = Array.isArray(parsed.players)
      ? parsed.players.map((p, idx) => normalizePlayer(p, idx, stdFloor, lvl))
      : [];
    const history = Array.isArray(parsed.history)
      ? parsed.history.map((snap) => ({
          ...snap,
          playersBefore: Array.isArray(snap.playersBefore)
            ? snap.playersBefore.map((p, idx) => normalizePlayer(p, idx, stdFloor, lvl))
            : [],
          entries: Object.fromEntries(
            Object.entries(snap.entries || {}).map(([seat, e]) => [
              seat,
              { ...createEmptyEntry(), ...(e || {}) },
            ])
          ),
        }))
      : [];
    return {
      phase: parsed.phase === 'playing' ? 'playing' : 'setup',
      config,
      round: Math.max(1, Number(parsed.round) || 1),
      dealerSeat: Math.max(1, Number(parsed.dealerSeat) || 1),
      players,
      history,
    };
  } catch {
    return null;
  }
}

export function saveScorekeeperState(state: ScorekeeperState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota errors
  }
}
