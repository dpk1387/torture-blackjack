export type ScorekeeperLevel = 0 | 1 | 2;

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
}

export interface RoundEntry {
  // Level 0
  l0Outcome: 'none' | 'blackjack' | 'push' | 'win' | 'loss' | 'bust';

  // Level 1
  l1Abs: 'none' | 'push' | 'score';
  l1BjCount: number;
  l1WinCount: number;
  l1LossCount: number;
  l1BustCount: number;

  // Level 2
  l2Abs: 'none' | 'push' | 'double_push' | 'quad';
  quadW: number;
  quadP: number;
  quadL: number;
  quadBonus: 'none' | 'apex' | 'god';
  bjTier: 'none' | 'sole_double_bj' | 'sole_bj' | 'double_bj' | 'bj';
  bjCount: number;
  dealerNoBjWin: boolean;
  doubleWinCount: number;
  winCount: number;
  doubleBustCount: number;
  bustCount: number;
  loseNoBjDealer: boolean;
  doubleLossCount: number;
  lossCount: number;
}

export interface PlayerRoundPreview {
  hasInput: boolean;
  absScore: number | null;
  relScore: number;
  endScore: number;
  nextFloor: number;
  nextArmed: boolean;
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
    doubleBustCount: 0,
    bustCount: 0,
    loseNoBjDealer: false,
    doubleLossCount: 0,
    lossCount: 0,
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
  const { level, lfs, hfs, standardFloor } = config;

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

    const base = absScore !== null ? absScore : player.score;
    const endScore = hasInput ? base + relScore : player.score;
    return {
      hasInput,
      absScore,
      relScore,
      endScore,
      nextFloor: 0,
      nextArmed: false,
      fpEarned: 0,
      nextForfeitsDone: 0,
      hfTriggered: false,
      breakthroughTriggered: false,
      summary,
    };
  }

  if (level === 1) {
    let absScore: number | null = null;
    const parts: string[] = [];

    if (entry.l1Abs === 'score' && (entry.l1BjCount > 0 || entry.l1WinCount > 0)) {
      absScore = -2 * entry.l1BjCount - entry.l1WinCount;
      if (entry.l1BjCount > 0) parts.push(`${entry.l1BjCount}× BJ`);
      if (entry.l1WinCount > 0) parts.push(`${entry.l1WinCount}× Win`);
    } else if (entry.l1Abs === 'push') {
      absScore = 0;
      parts.push('Push (=0)');
    }

    const relScore = entry.l1LossCount + entry.l1BustCount;
    if (entry.l1LossCount > 0) parts.push(`${entry.l1LossCount}× Loss`);
    if (entry.l1BustCount > 0) parts.push(`${entry.l1BustCount}× Bust`);

    const hasInput = absScore !== null || relScore > 0;
    const base = absScore !== null ? absScore : player.score;
    const endScore = hasInput ? base + relScore : player.score;

    let fpEarned = 0;
    let nextForfeitsDone = player.forfeitsDone;
    let nextArmed = player.armed;
    if (hasInput) {
      if (player.armed && endScore <= 0) {
        fpEarned = player.forfeitsDone + 1;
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
      fpEarned,
      nextForfeitsDone,
      hfTriggered: false,
      breakthroughTriggered: false,
      summary: parts.length > 0 ? parts.join(', ') : '—',
    };
  }

  // LEVEL 2
  let absScore: number | null = null;
  const parts: string[] = [];
  const isTrueSweep = entry.l2Abs === 'quad' && entry.quadW === 4 && entry.quadP === 0 && entry.quadL === 0;
  const isFreefall = entry.l2Abs === 'quad' && entry.quadW === 0 && entry.quadP === 0 && entry.quadL === 4;

  if (entry.l2Abs === 'quad' && entry.quadW + entry.quadP + entry.quadL > 0) {
    if (isTrueSweep) {
      if (entry.quadBonus === 'god') {
        absScore = -8;
        parts.push('God Hand (=-8)');
      } else if (entry.quadBonus === 'apex') {
        absScore = -7;
        parts.push('Apex Hand (=-7)');
      } else {
        absScore = -5;
        parts.push('True Sweep (=-5)');
      }
    } else if (isFreefall) {
      absScore = Math.max(lfs, player.score + 3);
      parts.push(`Freefall (=${absScore})`);
    } else {
      absScore = entry.quadL - entry.quadW;
      parts.push(`Quad ${entry.quadW}-${entry.quadP}-${entry.quadL} (=${absScore})`);
    }
  } else if (entry.l2Abs === 'double_push') {
    absScore = 1;
    parts.push('2× Push (=1)');
  } else if (entry.l2Abs === 'push') {
    absScore = 0;
    parts.push('Push (=0)');
  }

  let relScore = 0;
  if (entry.bjTier === 'sole_double_bj') {
    relScore -= 4;
    parts.push('Sole 2× BJ (-4)');
  } else if (entry.bjTier === 'sole_bj') {
    relScore -= 3;
    parts.push('Sole BJ (-3)');
  } else if (entry.bjTier === 'double_bj') {
    relScore -= 3;
    parts.push('2× BJ (-3)');
  } else if (entry.bjTier === 'bj' && entry.bjCount > 0) {
    relScore -= 2 * entry.bjCount;
    parts.push(`${entry.bjCount}× BJ (${-2 * entry.bjCount})`);
  }

  if (isDealer && entry.dealerNoBjWin) {
    relScore -= 2;
    parts.push('Dealer No-BJ Win (-2)');
  }
  if (entry.doubleWinCount > 0) {
    relScore -= 2 * entry.doubleWinCount;
    parts.push(`${entry.doubleWinCount}× 2×Win`);
  }
  if (entry.winCount > 0) {
    relScore -= entry.winCount;
    parts.push(`${entry.winCount}× Win`);
  }
  if (entry.doubleBustCount > 0) {
    relScore += 2 * entry.doubleBustCount;
    parts.push(`${entry.doubleBustCount}× 2×Bust`);
  }
  if (entry.bustCount > 0) {
    relScore += entry.bustCount;
    parts.push(`${entry.bustCount}× Bust`);
  }
  if (!isDealer && entry.loseNoBjDealer) {
    relScore += 2;
    parts.push('Lose No-BJ Dealer (+2)');
  }
  if (entry.doubleLossCount > 0) {
    relScore += 2 * entry.doubleLossCount;
    parts.push(`${entry.doubleLossCount}× 2×Loss`);
  }
  if (entry.lossCount > 0) {
    relScore += entry.lossCount;
    parts.push(`${entry.lossCount}× Loss`);
  }

  const hasInput = parts.length > 0;
  const breakthroughTriggered = entry.bjTier === 'sole_double_bj' || isTrueSweep;

  const base = absScore !== null ? absScore : player.score;
  const rawScore = base + relScore;
  const endScore = !hasInput
    ? player.score
    : breakthroughTriggered
      ? rawScore
      : Math.max(player.activeFloor, rawScore);

  let nextFloor = player.activeFloor;
  if (hasInput) {
    if (endScore >= standardFloor) {
      nextFloor = standardFloor;
    } else if (breakthroughTriggered) {
      nextFloor = Math.min(player.activeFloor, endScore);
    }
  }

  let fpEarned = 0;
  let nextForfeitsDone = player.forfeitsDone;
  let nextArmed = player.armed;
  if (hasInput) {
    if (player.armed && endScore <= 0) {
      fpEarned = player.forfeitsDone + 1;
      nextForfeitsDone += 1;
      nextArmed = false;
    } else if (endScore >= lfs) {
      nextArmed = true;
    }
  }

  const hfTriggered = hasInput && endScore >= hfs;

  return {
    hasInput,
    absScore,
    relScore,
    endScore,
    nextFloor,
    nextArmed,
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
      finalScore: level === 0 ? p.score : p.score + p.fp,
    }))
    .sort((a, b) => {
      if (a.finalScore !== b.finalScore) return a.finalScore - b.finalScore;
      if (a.fp !== b.fp) return a.fp - b.fp;
      return a.seat - b.seat;
    });
}

export function loadScorekeeperState(): ScorekeeperState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ScorekeeperState;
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
