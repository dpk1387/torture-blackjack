import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Check, History, LogOut, Plus, Save, Settings, TableProperties, Trash2, Trophy, X } from 'lucide-react';
import RoundBreakdownTable from '@/components/poker/RoundBreakdownTable';
import { formatParticipantNetSummary } from '@/lib/breakdownHelper';
import {
  BOT_DIFFICULTIES,
  assignProfiles,
  resolveStyle,
  thinkDelay,
} from '@/lib/bots';
import { getBotsSession, upsertBotsSession } from '@/lib/botsSessionsStore';
import {
  actorNeedsUpcardChoice,
  applyBlackjackJunkSkip,
  applyDealerDouble,
  applyDealerHit,
  applyDealerSplit,
  applyDealerStand,
  applyDealerTriple,
  applyDuelOverride,
  applyDuelPreBountyAction,
  applyFoldDecision,
  applyJunkPass,
  applyJunkSwap,
  applyJunkSwapBoth,
  applyPlayerDouble,
  applyPlayerHit,
  applyPlayerSplit,
  applyPlayerStand,
  applyPlayerTriple,
  applyPressDecision,
  canDoubleDown,
  canFoldParticipant,
  canOverbookHand,
  canPressParticipant,
  canTripleDown,
  canSplitHand,
  canUseDuelOverride,
  canUseDuelPreBounty,
  cardPointValue,
  chooseActorUpcard,
  computeFinalStandings,
  createShuffledDeck,
  dealerMustHit,
  decideBotDealerAction,
  decideBotDuelOverride,
  decideBotDuelPreBounty,
  decideBotJunkAction,
  decideBotPlayAction,
  decideBotPressAction,
  decideBotUpcardChoice,
  describeCurse,
  evaluateEndCondition,
  evaluateHand,
  getPositionRole,
  inspectJunkCard,
  isDuelVariant,
  nextDealerSeat,
  normalizeResumedRound,
  normalizeVariant,
  pickRandomDealerSeat,
  seatExposureCount,
  seatGetsTwoJunkCards,
  seatMustShowUpcard,
  settleRound,
  STANDARD_FLOOR_L2,
  startRound,
} from '@/lib/tortureBlackjack';

const SUIT_SYMBOL = { s: '♠', h: '♥', d: '♦', c: '♣' };
const RED_SUITS = { h: true, d: true };

const LEVELS = [
  {
    id: 0,
    label: 'Level 0',
    desc: 'Face-up hands, Hit & Stand vs. S17 Dealer; lowest non-busted hand loses.',
    disabled: false,
  },
  {
    id: 1,
    label: 'Level 1',
    desc: 'Hidden hands, 1-card Junk Chain, Splits, Folds & Forfeits.',
    disabled: false,
  },
  {
    id: 2,
    label: 'Level 2',
    desc: '2-card Junk Chain, Folds, Free-Play Dealer, Doubles, Quad Splits & -3 Floor.',
    disabled: false,
  },
  {
    id: 3,
    label: 'Level 3',
    desc: 'All Level 2 rules plus Card-1 Press (2×), Overbooking (+1) & Table Curses.',
    disabled: false,
  },
];

function CardChip({ card, fourColor = false, delay = 0, label = null, hiddenFromTable = false, multTag = null, isFreeDouble = false }) {
  if (!card) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-10 sm:w-8 sm:h-11 rounded-md bg-[#0f1319] border border-slate-700/70" />
    );
  }
  if (!card.faceUp) {
    return (
      <span
        className="relative inline-flex items-center justify-center w-7 h-10 sm:w-8 sm:h-11 rounded-md bg-[#223329] border border-emerald-700/60 shadow-sm text-xs font-bold text-emerald-300/80 select-none"
        style={{ animation: 'lcDealIn 200ms ease-out both', animationDelay: `${delay}ms` }}
      >
        ?
        {label && (
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-900 border border-slate-600 text-[8px] font-bold text-amber-300 leading-tight">
            {label}
          </span>
        )}
      </span>
    );
  }
  const red = RED_SUITS[card.suit];
  const color = !fourColor
    ? (red ? 'text-rose-600' : 'text-slate-900')
    : card.suit === 'h' ? 'text-rose-600'
      : card.suit === 'd' ? 'text-sky-600'
        : card.suit === 'c' ? 'text-emerald-600'
          : 'text-slate-900';
  const rankText = card.rank === 'T' ? '10' : card.rank;
  const multHighlightClass =
    multTag === 3
      ? 'ring-2 ring-purple-400 border-purple-400 ml-0.5'
      : multTag === 2
        ? isFreeDouble
          ? 'ring-2 ring-violet-400 border-violet-400 ml-0.5'
          : 'ring-2 ring-cyan-400 border-cyan-400 ml-0.5'
        : '';
  const multBadgeClass =
    multTag === 3
      ? 'bg-purple-950 border-purple-400 text-purple-200'
      : isFreeDouble
        ? 'bg-violet-950 border-violet-400 text-violet-200'
        : 'bg-cyan-950 border-cyan-400 text-cyan-200';
  return (
    <span
      title={
        multTag === 3
          ? 'Card dealt on Triple Down (3×)'
          : multTag === 2
            ? isFreeDouble
              ? 'Card dealt on Free Double Down (2×)'
              : 'Card dealt on Double Down (2×)'
            : hiddenFromTable
              ? 'Face down (hidden from table)'
              : undefined
      }
      className={`relative inline-flex items-center justify-center w-7 h-10 sm:w-8 sm:h-11 rounded-md shadow-sm text-xs sm:text-sm font-black leading-none select-none ${
        hiddenFromTable
          ? 'bg-emerald-50 border-2 border-dashed border-emerald-600/80'
          : 'bg-white border border-slate-300'
      } ${multHighlightClass}`}
      style={{ animation: 'lcDealIn 200ms ease-out both', animationDelay: `${delay}ms` }}
    >
      <span className={color}>
        <span>{rankText}</span>
        <span className="suit-glyph">{SUIT_SYMBOL[card.suit] || card.suit}</span>
      </span>
      {label ? (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-900 border border-slate-600 text-[8px] font-bold text-amber-300 leading-tight">
          {label}
        </span>
      ) : multTag ? (
        <span className={`absolute -top-2 left-1/2 -translate-x-1/2 px-1 rounded border text-[8px] font-black leading-tight ${multBadgeClass}`}>
          {multTag}×
        </span>
      ) : null}
    </span>
  );
}

function formatScore(val) {
  const n = Number(val) || 0;
  return n > 0 ? `+${n}` : String(n);
}

function shortenResult(deltaText, scoreAfter, scoreBefore, isFolded, triggeredForfeit = null, scoreBeforeForfeit = undefined) {
  if (isFolded) return 'Fold (0)';
  if (!deltaText) return '—';
  if (scoreBefore !== undefined && scoreAfter !== undefined) {
    const beforeText = formatScore(scoreBefore);
    const afterText = formatScore(scoreAfter);
    if (triggeredForfeit?.isHF) {
      if (scoreBeforeForfeit !== undefined && scoreBeforeForfeit !== null) {
        const rawDelta = scoreBeforeForfeit - scoreBefore;
        const rawDeltaText = formatScore(rawDelta);
        return `${beforeText} → ${afterText} (${rawDeltaText}, HFS +${triggeredForfeit.fpAwarded} FP)`;
      }
      return `${beforeText} → ${afterText} (HFS, +${triggeredForfeit.fpAwarded} FP)`;
    }
    const net = scoreAfter - scoreBefore;
    const netText = net > 0 ? `+${net}` : `${net}`;
    if (triggeredForfeit) {
      return `${beforeText} → ${afterText} (${netText}, +${triggeredForfeit.fpAwarded} FP)`;
    }
    return `${beforeText} → ${afterText} (${netText})`;
  }
  return String(deltaText)
    .replace(/Lose No-BJ Dealer/g, 'Lose vs D')
    .replace(/Dealer No-BJ Win/g, 'D Win')
    .replace(/Quad Split /g, 'Quad ')
    .replace(/Sextuple Split /g, 'Sextuple ')
    .replace(/Blackjack/g, 'BJ');
}

function formatTotals(hands = [], level = 1, variant = 'normal') {
  return hands
    .map((h) => {
      const ev = evaluateHand(h.cards, h.isSplit, level, variant);
      const prefix = h.isTripled
        ? '3× '
        : h.isDoubled
          ? '2× '
          : '';
      if (variant === 'torture31' && ev.isBlackjack) return `${prefix}BJ (31)`;
      if (ev.isBlackjack) return `${prefix}BJ (21)`;
      if (ev.isBust) return `${prefix}Bust (${ev.total})`;
      return `${prefix}${ev.total}`;
    })
    .join(' / ');
}

const DEFAULT_FORFEITS = [
  { threshold: '3', label: 'Forfeit 1' },
  { threshold: '5', label: 'Forfeit 2' },
  { threshold: '7', label: 'Forfeit 3' },
];

const VARIANT_META = {
  normal: {
    label: 'Torture Blackjack',
    short: 'Target 21',
    badgeClass: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
  },
  torture31: {
    label: 'Torture 31',
    short: 'Target 31',
    badgeClass: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300',
  },
  freebet: {
    label: 'Torture Freebet',
    short: 'Free Splits/Doubles · Dealer 22 Push (+1) · L2–3',
    badgeClass: 'bg-violet-500/20 border-violet-500/40 text-violet-300',
  },
  duel: {
    label: 'Torture Duel',
    short: '1v1 Bounty Duel · L2–3 · 10 FP Cap',
    badgeClass: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
  },
};

const END_CONDITION_CHOICES = [
  { id: 'orbits', label: 'Orbits', hint: 'Default 3 orbits' },
  { id: 'rounds', label: 'Rounds', hint: 'Default 3× seats' },
  { id: 'forfeit_out', label: 'Forfeit-out', hint: 'Default 3 forfeits', requiresForfeits: true },
  { id: 'fp_out', label: 'FP-out', hint: 'Default 6 FP', requiresForfeits: true },
  { id: 'last_standing', label: 'Last Standing', hint: 'Choose F/FP-out', requiresForfeits: true },
  { id: 'none', label: 'No Limit', hint: 'Play until Finish' },
];

const DEFAULT_SETUP = {
  sessionName: '',
  variant: 'normal',
  difficulty: 'medium',
  seats: 6,
  level: 0,
  forfeits: DEFAULT_FORFEITS,
  forfeitScoringMode: 'linear',
  endConditionType: 'orbits',
  endRounds: '18',
  endRoundsCustom: false,
  endOrbits: '3',
  endForfeits: '3',
  endFp: '6',
  endLastStanding: '1',
  endLastStandingElimType: 'forfeit_out',
  endLastStandingElimForfeits: '3',
  endLastStandingElimFp: '6',
};

export default function BotsMode() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessionId, setSessionId] = useState(null);
  const [createdAt, setCreatedAt] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [setup, setSetup] = useState(null);
  const [setupDraft, setSetupDraft] = useState(() => {
    const initialVariant = normalizeVariant(searchParams.get('variant'));
    const requiresL2 = initialVariant === 'freebet' || initialVariant === 'duel';
    return {
      ...DEFAULT_SETUP,
      variant: initialVariant,
      level: requiresL2 ? 2 : DEFAULT_SETUP.level,
      seats: initialVariant === 'duel' ? 2 : DEFAULT_SETUP.seats,
      endRounds: initialVariant === 'duel' ? '6' : DEFAULT_SETUP.endRounds,
    };
  });
  const [setupError, setSetupError] = useState(null);

  const [game, setGame] = useState(null);
  const [round, setRound] = useState(null);
  const [roundHistory, setRoundHistory] = useState([]);
  const [gameEnded, setGameEnded] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [fourColor, setFourColor] = useState(false);
  const [flash, setFlash] = useState(null);
  const [swapBothSelectingPair, setSwapBothSelectingPair] = useState(false);
  const [openBreakdownRound, setOpenBreakdownRound] = useState(null);
  const [modalBreakdownRound, setModalBreakdownRound] = useState(null);
  const [heroOverrideDismissedKey, setHeroOverrideDismissedKey] = useState(null);

  const sessionIdRef = useRef(null);
  const createdAtRef = useRef(null);
  const setupRef = useRef(null);
  const gameRef = useRef(null);
  const roundRef = useRef(null);
  const roundHistoryRef = useRef([]);
  const gameEndedRef = useRef(false);
  const botOverrideCheckedRef = useRef(null);

  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { createdAtRef.current = createdAt; }, [createdAt]);
  useEffect(() => { setupRef.current = setup; }, [setup]);
  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { roundRef.current = round; }, [round]);
  useEffect(() => { roundHistoryRef.current = roundHistory; }, [roundHistory]);
  useEffect(() => { gameEndedRef.current = gameEnded; }, [gameEnded]);
  useEffect(() => {
    setSwapBothSelectingPair(false);
  }, [round?.roundNumber, round?.phase, round?.junkTurnIndex]);

  const persistSession = useCallback((overrides = {}) => {
    const id = overrides.id || sessionIdRef.current;
    const s = overrides.setup || setupRef.current;
    const g = overrides.game || gameRef.current;
    if (!id || !s || !g) return;

    const r = overrides.round !== undefined ? overrides.round : roundRef.current;
    const rh = overrides.roundHistory !== undefined ? overrides.roundHistory : roundHistoryRef.current;
    const ended = overrides.gameEnded !== undefined ? overrides.gameEnded : gameEndedRef.current;
    const status = overrides.status || (ended ? 'complete' : 'in_progress');
    const now = Date.now();
    const created = overrides.createdAt || createdAtRef.current || now;
    const variant = normalizeVariant(g.variant || s.variant);
    const variantTitle = VARIANT_META[variant]?.label || 'Torture Blackjack';
    const defaultTitle = `${variantTitle} · Level ${g.level}`;

    upsertBotsSession({
      id,
      sessionName: g.sessionName || s.sessionName || defaultTitle,
      status,
      createdAt: created,
      updatedAt: now,
      completedAt: status === 'complete' ? (overrides.completedAt || now) : null,
      setup: s,
      game: g,
      round: r,
      roundHistory: rh,
      standings: computeFinalStandings(g.seats, g.level),
    });
  }, []);

  // Resume a saved session when ?sessionId=... is provided in the URL
  useEffect(() => {
    const requestedId = searchParams.get('sessionId');
    if (!requestedId || requestedId === sessionIdRef.current) return;
    const saved = getBotsSession(requestedId);
    if (!saved || !saved.game || !saved.setup) return;

    const resumedEnded = saved.status === 'complete';
    const safeRound = resumedEnded ? (saved.round || null) : normalizeResumedRound(saved.round, saved.game);
    const safeHistory = Array.isArray(saved.roundHistory) ? saved.roundHistory : [];

    sessionIdRef.current = saved.id;
    createdAtRef.current = saved.createdAt || Date.now();
    setupRef.current = saved.setup;
    gameRef.current = saved.game;
    roundRef.current = safeRound;
    roundHistoryRef.current = safeHistory;
    gameEndedRef.current = resumedEnded;

    setSessionId(saved.id);
    setCreatedAt(saved.createdAt || Date.now());
    setSetup(saved.setup);
    setGame(saved.game);
    setRound(safeRound);
    setRoundHistory(safeHistory);
    setGameEnded(resumedEnded);
    setFlash(null);
  }, [searchParams]);

  // Keep setup variant synced with ?variant= when entering Play Bots from Home menu
  useEffect(() => {
    const requestedId = searchParams.get('sessionId');
    if (requestedId || setupRef.current) return;
    const urlVariant = normalizeVariant(searchParams.get('variant'));
    setSetupDraft((prev) => {
      const requiresL2 = urlVariant === 'freebet' || urlVariant === 'duel';
      const nextLevel = requiresL2 && prev.level < 2 ? 2 : prev.level;
      const nextSeats = urlVariant === 'duel' ? 2 : prev.seats;
      const nextEndRounds = urlVariant === 'duel' && !prev.endRoundsCustom ? '6' : prev.endRounds;
      if (prev.variant === urlVariant && prev.level === nextLevel && prev.seats === nextSeats) return prev;
      return {
        ...prev,
        variant: urlVariant,
        level: nextLevel,
        seats: nextSeats,
        endRounds: nextEndRounds,
        endConditionType:
          nextLevel === 0 && (prev.endConditionType === 'forfeit_out' || prev.endConditionType === 'fp_out' || prev.endConditionType === 'last_standing')
            ? 'orbits'
            : prev.endConditionType,
      };
    });
  }, [searchParams]);

  // Auto-save active session on every state transition so leaving mid-hand never loses or stalls progress
  useEffect(() => {
    if (!sessionId || !setup || !game || !round) return;
    persistSession({
      id: sessionId,
      setup,
      game,
      round,
      roundHistory,
      gameEnded,
      status: gameEnded ? 'complete' : 'in_progress',
    });
  }, [sessionId, setup, game, round, roundHistory, gameEnded, persistSession]);

  const validateForfeits = (list, level) => {
    if (level === 0) return { ok: true, parsed: [] };
    if (!Array.isArray(list) || list.length === 0) return { ok: true, parsed: [] };
    if (list.length > 4) {
      return { ok: false, error: 'You can assign at most 4 forfeit thresholds.' };
    }
    const parsed = [];
    for (let i = 0; i < list.length; i++) {
      const raw = String(list[i]?.threshold ?? '').trim();
      const num = Number(raw);
      if (!raw || !Number.isFinite(num) || !Number.isInteger(num) || num <= 0) {
        return { ok: false, error: `Forfeit #${i + 1} threshold must be a positive whole number.` };
      }
      if (i > 0 && num <= parsed[i - 1].threshold) {
        return { ok: false, error: `Forfeit #${i + 1} threshold (${num}) must be greater than Forfeit #${i} (${parsed[i - 1].threshold}).` };
      }
      parsed.push({
        threshold: num,
        label: String(list[i]?.label ?? '').trim() || `Forfeit #${i + 1}`,
      });
    }
    return { ok: true, parsed };
  };

  const startGame = (draft) => {
    const variant = normalizeVariant(draft.variant);
    const effectiveLevel = (variant === 'freebet' || variant === 'duel') && Number(draft.level) < 2 ? 2 : Number(draft.level);

    const forfeitCheck = validateForfeits(draft.forfeits, effectiveLevel);
    if (!forfeitCheck.ok) {
      setSetupError(forfeitCheck.error);
      return;
    }

    const seatCount = variant === 'duel' ? 2 : Math.min(8, Math.max(2, Number(draft.seats) || 6));
    const endType = variant === 'duel' ? 'none' : (draft.endConditionType || 'orbits');
    let endValue = null;
    let eliminationType = null;
    let eliminationValue = null;

    if (endType !== 'none') {
      if ((endType === 'forfeit_out' || endType === 'fp_out' || endType === 'last_standing') && (effectiveLevel === 0 || forfeitCheck.parsed.length === 0)) {
        setSetupError('Forfeit-out, FP-out, and Last Standing require Level 1, 2, or 3 with at least 1 forfeit threshold.');
        return;
      }
      const rawVal = endType === 'rounds'
        ? draft.endRounds
        : endType === 'orbits'
          ? draft.endOrbits
          : endType === 'forfeit_out'
            ? draft.endForfeits
            : endType === 'last_standing'
              ? draft.endLastStanding
              : draft.endFp;
      const numVal = Number(String(rawVal ?? '').trim());
      if (!String(rawVal ?? '').trim() || !Number.isFinite(numVal) || !Number.isInteger(numVal) || numVal < 1) {
        const label = END_CONDITION_CHOICES.find((c) => c.id === endType)?.label || 'End condition';
        setSetupError(`${label} target must be a positive whole number (at least 1).`);
        return;
      }
      if (endType === 'last_standing' && numVal > seatCount) {
        setSetupError(`Last Standing players left (${numVal}) cannot exceed table size (${seatCount}).`);
        return;
      }
      if (endType === 'last_standing') {
        eliminationType = draft.endLastStandingElimType === 'fp_out' ? 'fp_out' : 'forfeit_out';
        const elimRaw = eliminationType === 'fp_out'
          ? draft.endLastStandingElimFp
          : draft.endLastStandingElimForfeits;
        const elimNum = Number(String(elimRaw ?? '').trim());
        if (!String(elimRaw ?? '').trim() || !Number.isFinite(elimNum) || !Number.isInteger(elimNum) || elimNum < 1) {
          const elimLabel = eliminationType === 'fp_out' ? 'FP-out' : 'Forfeit-out';
          setSetupError(`Last Standing ${elimLabel} amount must be a positive whole number (at least 1).`);
          return;
        }
        eliminationValue = elimNum;
      }
      endValue = numVal;
    }

    const endCondition = {
      type: endType,
      value: endValue,
      ...(endType === 'last_standing' ? { eliminationType, eliminationValue } : {}),
    };

    const botCount = seatCount - 1;
    // Keep bot names from the existing bot profile pool
    const botStyles = Array.from({ length: botCount }, () => resolveStyle('random'));
    const botProfiles = assignProfiles(botStyles);
    setSetupError(null);

    const seats = [];
    for (let i = 0; i < seatCount; i++) {
      const profile = i === 0 ? null : botProfiles[i - 1];
      seats.push({
        seat: i,
        playerId: i,
        name: i === 0 ? 'You' : (profile?.name || `Bot ${i}`),
        isHero: i === 0,
        score: 0,
        activeFloor: effectiveLevel >= 2 ? STANDARD_FLOOR_L2 : 0,
        junkBlind: false,
        fp: 0,
        forfeitArmed: false,
        peakScore: 0,
        forfeitsDone: [],
        eliminated: false,
        eliminatedRound: null,
        bountyTokens: 0,
        duelWinStreak: 0,
        armedRoundsStreak: 0,
      });
    }

    const firstDealer = pickRandomDealerSeat(seats);
    const initialDeck = createShuffledDeck();
    const initialCenterBounty = variant === 'duel' ? 6 : 0;
    const firstRound = startRound({
      seats,
      dealerSeat: firstDealer,
      roundNumber: 1,
      level: effectiveLevel,
      deck: initialDeck,
      variant,
      centerBountyTokens: initialCenterBounty,
    });

    const forfeitScoringMode =
      variant === 'duel'
        ? 'linear'
        : (effectiveLevel === 3 && draft.forfeitScoringMode === 'threshold_equal'
            ? 'threshold_equal'
            : 'linear');

    const g = {
      sessionName: (draft.sessionName || '').trim(),
      variant,
      difficulty: draft.difficulty,
      level: effectiveLevel,
      forfeits: forfeitCheck.parsed,
      forfeitScoringMode,
      endCondition,
      endReason: null,
      seats,
      dealerSeat: firstDealer,
      roundNumber: 1,
      deck: firstRound.deck,
      centerBountyTokens: firstRound.centerBountyTokens ?? initialCenterBounty,
    };

    const nextId = `tb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();
    const resolvedSetup = {
      ...draft,
      variant,
      seats: seatCount,
      level: effectiveLevel,
      forfeits: forfeitCheck.parsed,
      forfeitScoringMode,
      endCondition,
    };

    setSessionId(nextId);
    setCreatedAt(now);
    setSetup(resolvedSetup);
    setGame(g);
    setRound(firstRound);
    setRoundHistory([]);
    setGameEnded(false);
    setFlash(null);
    setSearchParams({ sessionId: nextId }, { replace: true });

    persistSession({
      id: nextId,
      createdAt: now,
      setup: resolvedSetup,
      game: g,
      round: firstRound,
      roundHistory: [],
      gameEnded: false,
      status: 'in_progress',
    });
  };

  const finalizeRound = useCallback((finishedRound) => {
    const g = gameRef.current;
    if (!g || !finishedRound || finishedRound.phase === 'round_over') return;
    const roundVariant = g.variant || finishedRound.variant || 'normal';
    const { round: settled, nextSeats } = settleRound(finishedRound, g.seats, g.forfeits, {
      endCondition: g.endCondition,
      forfeitScoringMode: g.forfeitScoringMode,
    });
    const endCheck = evaluateEndCondition(g.endCondition, {
      roundNumber: settled.roundNumber,
      seats: nextSeats,
      variant: roundVariant,
    });
    const nextGame = {
      ...g,
      seats: nextSeats,
      deck: settled.deck,
      centerBountyTokens: settled.centerBountyTokens ?? g.centerBountyTokens ?? 0,
      endReason: endCheck.reached ? endCheck.reason : null,
    };
    setRound(settled);
    setGame(nextGame);

    const heroP = settled.participants.find((p) => p.isHero);
    const dealerP = settled.participants.find((p) => p.isDealer);
    const forfeitsThisRound = settled.participants
      .filter((p) => p.triggeredForfeit)
      .map((p) => `${p.name}: ${p.triggeredForfeit.label} (+${p.triggeredForfeit.fpAwarded} FP)`);
    const entry = {
      roundNumber: settled.roundNumber,
      level: settled.level,
      variant: roundVariant,
      duelWinnerName: settled.duelWinnerName || null,
      curseCard: settled.level === 3 ? settled.curseCard : null,
      dealerName: dealerP?.name || '',
      curseLabel: settled.level === 3 && settled.curseCard ? describeCurse(settled.curseCard)?.shortLabel : null,
      heroOutcome: heroP?.scoreDeltaText || '',
      heroNetText: shortenResult(heroP?.scoreDeltaText, heroP?.scoreAfter, heroP?.scoreBefore, heroP?.folded, heroP?.triggeredForfeit, heroP?.scoreBeforeForfeit),
      heroScore: heroP?.scoreAfter ?? 0,
      forfeits: forfeitsThisRound,
      participants: settled.participants.map((p) => ({
        name: p.name,
        isHero: p.isHero,
        isDealer: p.isDealer,
        folded: Boolean(p.folded),
        totalsText: p.folded ? 'Folded' : formatTotals(p.hands, g.level, roundVariant),
        handTotals: p.folded
          ? []
          : (p.hands || []).map((h) => {
              const ev = evaluateHand(h.cards, h.isSplit, g.level, roundVariant);
              return {
                total: ev.total,
                isBust: Boolean(ev.isBust),
                isBlackjack: Boolean(ev.isBlackjack),
                mult: h.isTripled ? 3 : (h.isDoubled || h.isFreeDoubled) ? 2 : 1,
              };
            }),
        scoreBefore: p.scoreBefore,
        scoreBeforeForfeit: p.scoreBeforeForfeit,
        scoreAfter: p.scoreAfter,
        deltaText: p.scoreDeltaText,
        triggeredForfeit: p.triggeredForfeit,
      })),
    };
    const nextHistory = [entry, ...roundHistoryRef.current];
    setRoundHistory(nextHistory);

    persistSession({
      game: nextGame,
      round: settled,
      roundHistory: nextHistory,
      status: 'in_progress',
    });
  }, [persistSession]);

  const finishEndedGame = useCallback(() => {
    setGameEnded(true);
    persistSession({ status: 'complete', gameEnded: true });
  }, [persistSession]);

  const startNextRound = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    if (g.endReason) {
      finishEndedGame();
      return;
    }
    const nextDealer = nextDealerSeat(g.seats, g.dealerSeat);
    const nextRoundNum = g.roundNumber + 1;
    const nextR = startRound({
      seats: g.seats,
      dealerSeat: nextDealer,
      roundNumber: nextRoundNum,
      level: g.level,
      deck: g.deck,
      variant: g.variant || 'normal',
      centerBountyTokens: g.centerBountyTokens ?? 6,
    });
    const nextGame = {
      ...g,
      dealerSeat: nextDealer,
      roundNumber: nextRoundNum,
      deck: nextR.deck,
      centerBountyTokens: nextR.centerBountyTokens ?? g.centerBountyTokens ?? 0,
    };
    setGame(nextGame);
    setRound(nextR);
    setHeroOverrideDismissedKey(null);
    botOverrideCheckedRef.current = null;

    persistSession({
      game: nextGame,
      round: nextR,
      status: 'in_progress',
    });
  }, [persistSession, finishEndedGame]);

  const handleManualSave = useCallback(() => {
    persistSession();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }, [persistSession]);

  // Bot turn automation (Pre-Bounty, Junk Chain with L3 Press & Fold, Player Turns, Dealer Turn, Duel Override)
  useEffect(() => {
    if (!round || !game || gameEnded || round.phase === 'round_over') return undefined;

    if (round.phase === 'pre_bounty') {
      const actor = round.participants.find((pt) => {
        const s = (game.seats || []).find((st) => st.seat === pt.seat);
        return !pt.duelPreBountyDone && (s?.bountyTokens || 0) >= 3;
      }) || round.participants.find((pt) => !pt.duelPreBountyDone) || round.participants[0];

      if (!actor) return undefined;
      const actorSeat = (game.seats || []).find((st) => st.seat === actor.seat);
      if (actor.isHero && (actorSeat?.bountyTokens || 0) >= 3 && !actor.duelPreBountyDone) {
        return undefined;
      }
      const t = setTimeout(() => {
        const choice = (actorSeat?.bountyTokens || 0) >= 3
          ? decideBotDuelPreBounty(round, actor, actorSeat, game.difficulty)
          : 'skip';
        const res = applyDuelPreBountyAction(round, actor.seat, choice, game.seats);
        setGame((prev) => (prev ? { ...prev, seats: res.nextSeats, centerBountyTokens: res.round.centerBountyTokens } : prev));
        setRound(res.round);
      }, thinkDelay());
      return () => clearTimeout(t);
    }

    if (round.phase === 'junk_chain') {
      const actor = round.participants[round.junkTurnIndex];
      if (!actor || actor.folded) {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyJunkPass(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      // Level 3: each seat peeks Card 1 and declares Press / No Press right before their Junk Chain turn
      if (round.level === 3 && !actor.pressDone) {
        if (actor.isHero) return undefined;
        const t = setTimeout(() => {
          const wantsPress = decideBotPressAction(round, actor, game.difficulty);
          setRound((curr) => (curr ? applyPressDecision(curr, wantsPress) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      // If actor holds natural Blackjack, skip junk action (keeping turn lit and without announcing BJ in middle)
      // (unless actor is currently waiting to choose their Upcard)
      const waitingOnActorUpcard = actorNeedsUpcardChoice(round, actor);
      if (round.level >= 2 && actor.junkDone && !waitingOnActorUpcard) {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyJunkPass(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      const actorHand0 = actor.hands[0];
      const actorEval = actorHand0 ? evaluateHand(actorHand0.cards, false, round.level, round.variant) : null;
      if (actorEval?.isBlackjack && !waitingOnActorUpcard) {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyBlackjackJunkSkip(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      if (actor.isHero) return undefined;

      const t = setTimeout(() => {
        // Universal upcard choice (Level 1 Dealer before Junk; Level 2+ any exposing seat after Junk)
        if (actorNeedsUpcardChoice(round, actor)) {
          const upIdx = decideBotUpcardChoice(actor, game.difficulty, round);
          setRound((curr) => (curr ? chooseActorUpcard(curr, upIdx) : curr));
          return;
        }
        const decision = decideBotJunkAction(round, actor, game.difficulty);
        setRound((curr) => {
          if (!curr) return curr;
          if (decision.action === 'fold') {
            return applyFoldDecision(curr);
          }
          if (decision.action === 'inspect') {
            return inspectJunkCard(curr, decision.junkIndex ?? 0);
          }
          if (decision.action === 'swap_both') {
            return applyJunkSwapBoth(curr, decision.swapSlots);
          }
          if (decision.action === 'swap') {
            return applyJunkSwap(curr, decision.slotIndex, decision.junkIndex ?? 0);
          }
          return applyJunkPass(curr);
        });
      }, thinkDelay());
      return () => clearTimeout(t);
    }

    if (round.phase === 'player_turns') {
      const actor = round.participants[round.turnIndex];
      if (!actor || actor.isDealer || actor.folded) {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyPlayerStand(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      if (isDuelVariant(round) && !round.duelOverrideUsed) {
        const opp = round.participants.find((pt) => pt.seat !== actor.seat);
        const heroP = round.participants.find((pt) => pt.isHero);
        if (!actor.isHero && heroP && canUseDuelOverride(round, heroP, game.seats).ok) {
          const overrideKey = `${round.roundNumber}-${actor.duelAggressiveActions || 0}`;
          if (heroOverrideDismissedKey !== overrideKey) {
            return undefined;
          }
        }
        if (opp && !opp.isHero) {
          const oppSeat = (game.seats || []).find((st) => st.seat === opp.seat);
          const checkKey = `${round.roundNumber}-${opp.seat}-${actor.duelAggressiveActions || 0}`;
          if (botOverrideCheckedRef.current !== checkKey && canUseDuelOverride(round, opp, game.seats).ok) {
            const wantsOverride = decideBotDuelOverride(round, opp, oppSeat, game.difficulty);
            botOverrideCheckedRef.current = checkKey;
            if (wantsOverride) {
              const t = setTimeout(() => {
                const res = applyDuelOverride(round, opp.seat, game.seats);
                setGame((prev) => (prev ? { ...prev, seats: res.nextSeats, centerBountyTokens: res.round.centerBountyTokens } : prev));
                setRound(res.round);
              }, thinkDelay());
              return () => clearTimeout(t);
            }
          }
        }
      }

      // If actor holds Blackjack (or already settled hand), keep turn highlighted briefly then skip action silently
      const curHand = actor.hands[actor.activeHandIndex];
      const curEval = curHand ? evaluateHand(curHand.cards, curHand.isSplit, round.level, round.variant) : null;
      if (curEval?.isBlackjack || !curHand || curHand.status !== 'active') {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyPlayerStand(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      if (actor.isHero) return undefined;
      const t = setTimeout(() => {
        const action = decideBotPlayAction(round, actor, game.difficulty);
        setRound((curr) => {
          if (!curr) return curr;
          if (action === 'split') return applyPlayerSplit(curr);
          if (action === 'triple') return applyPlayerTriple(curr);
          if (action === 'double') return applyPlayerDouble(curr);
          if (action === 'hit') return applyPlayerHit(curr);
          return applyPlayerStand(curr);
        });
      }, thinkDelay());
      return () => clearTimeout(t);
    }

    if (round.phase === 'dealer_turn') {
      if (round.turnIndex === -1) {
        const t = setTimeout(() => finalizeRound(round), thinkDelay());
        return () => clearTimeout(t);
      }
      const dealer = round.participants[round.turnIndex];
      if (!dealer || !dealer.isDealer) {
        const t = setTimeout(() => finalizeRound(round), thinkDelay());
        return () => clearTimeout(t);
      }

      if (isDuelVariant(round) && !round.duelOverrideUsed) {
        const opp = round.participants.find((pt) => pt.seat !== dealer.seat);
        const heroP = round.participants.find((pt) => pt.isHero);
        if (!dealer.isHero && heroP && canUseDuelOverride(round, heroP, game.seats).ok) {
          const overrideKey = `${round.roundNumber}-${dealer.duelAggressiveActions || 0}`;
          if (heroOverrideDismissedKey !== overrideKey) {
            return undefined;
          }
        }
        if (opp && !opp.isHero) {
          const oppSeat = (game.seats || []).find((st) => st.seat === opp.seat);
          const checkKey = `${round.roundNumber}-${opp.seat}-${dealer.duelAggressiveActions || 0}`;
          if (botOverrideCheckedRef.current !== checkKey && canUseDuelOverride(round, opp, game.seats).ok) {
            const wantsOverride = decideBotDuelOverride(round, opp, oppSeat, game.difficulty);
            botOverrideCheckedRef.current = checkKey;
            if (wantsOverride) {
              const t = setTimeout(() => {
                const res = applyDuelOverride(round, opp.seat, game.seats);
                setGame((prev) => (prev ? { ...prev, seats: res.nextSeats, centerBountyTokens: res.round.centerBountyTokens } : prev));
                setRound(res.round);
              }, thinkDelay());
              return () => clearTimeout(t);
            }
          }
        }
      }

      if (dealer.isHero) {
        const dEval0 = evaluateHand(dealer.hands[0].cards, false, round.level, round.variant);
        if (round.level < 2) {
          if (dEval0.isBust || dEval0.isBlackjack || dealer.hands[0].status !== 'active') {
            const t = setTimeout(() => finalizeRound(round), thinkDelay());
            return () => clearTimeout(t);
          }
        } else if (
          dealer.hands.every((h) => h.status !== 'active') ||
          (dealer.hands.length === 1 && dEval0.isBlackjack)
        ) {
          const t = setTimeout(() => finalizeRound(round), thinkDelay());
          return () => clearTimeout(t);
        }
        return undefined;
      }
      const t = setTimeout(() => {
        const action = decideBotDealerAction(round, dealer, game.difficulty);
        let nextR = round;
        if (action === 'split') nextR = applyDealerSplit(round);
        else if (action === 'triple') nextR = applyDealerTriple(round);
        else if (action === 'double') nextR = applyDealerDouble(round);
        else if (action === 'hit') nextR = applyDealerHit(round);
        else nextR = applyDealerStand(round);

        if (nextR.phase === 'dealer_turn' && nextR.turnIndex === -1) {
          finalizeRound(nextR);
        } else {
          setRound(nextR);
        }
      }, thinkDelay());
      return () => clearTimeout(t);
    }

    return undefined;
  }, [round, game, gameEnded, finalizeRound, heroOverrideDismissedKey]);

  const heroSeatNo = useMemo(() => game?.seats?.find((s) => s.isHero)?.seat ?? 0, [game]);

  // Arrange seats around the oval in clockwise order starting with Hero at bottom center
  const orderedParticipants = useMemo(() => {
    if (!round || !game) return [];
    const n = game.seats.length;
    const offset = (seat) => (((seat - heroSeatNo) % n) + n) % n;
    return [...round.participants].sort((a, b) => offset(a.seat) - offset(b.seat));
  }, [round, game, heroSeatNo]);

  const seatPosition = (p) => {
    const n = Math.max(orderedParticipants.length, 2);
    const idx = orderedParticipants.findIndex((q) => q.seat === p.seat);
    if (idx <= 0) {
      return { left: '50%', bottom: '8px', transform: 'translate(-50%, 0)' };
    }
    const theta = Math.PI / 2 + (idx / n) * Math.PI * 2;
    return {
      left: `${50 + 37 * Math.cos(theta)}%`,
      top: `${45 + 29 * Math.sin(theta)}%`,
      transform: 'translate(-50%, -50%)',
    };
  };

  const heroJunkIndex = round ? round.participants.findIndex((p) => p.isHero) : -1;
  const heroParticipant = round ? round.participants.find((p) => p.isHero) : null;
  const isHeroPressStep = Boolean(
    round && round.level === 3 && round.phase === 'junk_chain' && round.participants[round.junkTurnIndex]?.isHero && !heroParticipant?.pressDone
  );
  const heroPressCheck = useMemo(() => canPressParticipant(round, heroParticipant), [round, heroParticipant]);
  const curseInfo = useMemo(
    () => (round?.level === 3 && round?.curseCard ? describeCurse(round.curseCard) : null),
    [round?.level, round?.curseCard]
  );
  const activeVariant = normalizeVariant(round?.variant || game?.variant);
  const isT31 = activeVariant === 'torture31';
  const isFreebet = activeVariant === 'freebet';
  const isDuel = activeVariant === 'duel';
  const duelPreBountyCheck = useMemo(
    () => canUseDuelPreBounty(round, heroParticipant, game?.seats || []),
    [round, heroParticipant, game?.seats]
  );
  const isHeroDuelPreBounty = Boolean(
    isDuel &&
    round?.phase === 'pre_bounty' &&
    heroParticipant &&
    !heroParticipant.duelPreBountyDone &&
    duelPreBountyCheck.ok
  );
  const duelOppParticipant = useMemo(
    () => (isDuel && round ? round.participants.find((pt) => pt.seat !== heroParticipant?.seat) : null),
    [isDuel, round, heroParticipant?.seat]
  );
  const heroOverrideCheck = useMemo(
    () => canUseDuelOverride(round, heroParticipant, game?.seats || []),
    [round, heroParticipant, game?.seats]
  );
  const isHeroOverridePause = Boolean(
    isDuel &&
    round &&
    (round.phase === 'player_turns' || round.phase === 'dealer_turn') &&
    duelOppParticipant &&
    round.participants[round.turnIndex]?.seat === duelOppParticipant.seat &&
    heroOverrideCheck.ok &&
    heroOverrideDismissedKey !== `${round.roundNumber}-${duelOppParticipant.duelAggressiveActions || 0}`
  );
  const heroHasBlackjack = Boolean(
    heroParticipant &&
    heroParticipant.hands[0] &&
    evaluateHand(heroParticipant.hands[0].cards, false, round?.level || 0, activeVariant).isBlackjack
  );
  const heroWaitingForUpcard = actorNeedsUpcardChoice(round, heroParticipant);
  const isHeroJunkTurn = Boolean(round && round.phase === 'junk_chain' && round.junkTurnIndex === heroJunkIndex);
  const heroFoldCheck = useMemo(() => canFoldParticipant(round, heroParticipant), [round, heroParticipant]);
  const heroInspectedList = useMemo(() => {
    if (!round) return [];
    if (Array.isArray(round.inspectedJunkIndices) && round.inspectedJunkIndices.length > 0) {
      return round.inspectedJunkIndices;
    }
    if (round.inspectedJunkIndex !== null && round.inspectedJunkIndex !== undefined) {
      return [round.inspectedJunkIndex];
    }
    return [];
  }, [round]);
  const isHeroPlayTurn = Boolean(
    round &&
    ((round.phase === 'player_turns' && round.participants[round.turnIndex]?.isHero) ||
      (round.phase === 'dealer_turn' && round.participants[round.turnIndex]?.isHero))
  );
  const heroActiveHand = isHeroPlayTurn ? heroParticipant?.hands?.[heroParticipant.activeHandIndex] : null;
  const heroActiveHandIsBlackjack = Boolean(
    heroActiveHand &&
    evaluateHand(heroActiveHand.cards, heroActiveHand.isSplit, round?.level || 0, activeVariant).isBlackjack
  );
  const isHeroDealerTurn = Boolean(round && round.phase === 'dealer_turn' && round.participants[round.turnIndex]?.isHero);
  const heroCanSplitPair = Boolean(
    round &&
    (round.phase === 'player_turns' || (round.phase === 'dealer_turn' && round.level >= 2)) &&
    isHeroPlayTurn &&
    canSplitHand(heroParticipant, round.level, activeVariant)
  );
  const heroCanSplit = Boolean(
    round &&
    (round.phase === 'player_turns' || (round.phase === 'dealer_turn' && round.level >= 2)) &&
    isHeroPlayTurn &&
    (heroCanSplitPair ||
      ((round.phase === 'player_turns' || (isDuel && round.phase === 'dealer_turn')) && canOverbookHand(heroParticipant, round.level, activeVariant)))
  );
  const heroIsOverbookLabel = Boolean(
    round?.level === 3 &&
    (round?.phase === 'player_turns' || (isDuel && round?.phase === 'dealer_turn')) &&
    !heroCanSplitPair &&
    canOverbookHand(heroParticipant, round.level, activeVariant)
  );
  const heroSplitRankVal = heroCanSplitPair && heroActiveHand?.cards?.[0]
    ? cardPointValue(heroActiveHand.cards[0].rank)
    : 0;
  const heroIsTenPairSplit = Boolean(
    isFreebet &&
    heroCanSplitPair &&
    heroSplitRankVal === 10
  );
  const heroIsFreeSplitLabel = Boolean(
    isFreebet &&
    heroCanSplitPair &&
    heroActiveHand?.cards?.length === 2 &&
    heroSplitRankVal !== 10
  );
  const heroCanDouble = Boolean(
    round &&
    round.level >= 2 &&
    (round.phase === 'player_turns' || round.phase === 'dealer_turn') &&
    isHeroPlayTurn &&
    canDoubleDown(heroParticipant, round.level, activeVariant)
  );
  const heroCanTriple = Boolean(
    round &&
    isT31 &&
    round.level >= 2 &&
    (round.phase === 'player_turns' || round.phase === 'dealer_turn') &&
    isHeroPlayTurn &&
    canTripleDown(heroParticipant, round.level, activeVariant)
  );
  const heroDealerMustHit = Boolean(
    isHeroDealerTurn && round.level < 2 && heroParticipant && dealerMustHit(heroParticipant.hands[0].cards, round.level, activeVariant)
  );

  // Actions
  const handleHit = useCallback(() => {
    if (!round) return;
    if (round.phase === 'player_turns' && isHeroPlayTurn) {
      setRound((curr) => (curr ? applyPlayerHit(curr) : curr));
    } else if (isHeroDealerTurn && (round.level >= 2 || heroDealerMustHit)) {
      const nextR = applyDealerHit(round);
      if (nextR.phase === 'dealer_turn' && nextR.turnIndex === -1 && round.level >= 2) {
        finalizeRound(nextR);
      } else {
        setRound(nextR);
      }
    }
  }, [round, isHeroPlayTurn, isHeroDealerTurn, heroDealerMustHit, finalizeRound]);

  const handleStand = useCallback(() => {
    if (!round) return;
    if (round.phase === 'player_turns' && isHeroPlayTurn) {
      setRound((curr) => (curr ? applyPlayerStand(curr) : curr));
    } else if (isHeroDealerTurn && (round.level >= 2 || !heroDealerMustHit)) {
      const stood = applyDealerStand(round);
      if (stood.phase === 'dealer_turn' && stood.turnIndex === -1) {
        finalizeRound(stood);
      } else {
        setRound(stood);
      }
    }
  }, [round, isHeroPlayTurn, isHeroDealerTurn, heroDealerMustHit, finalizeRound]);

  const handleSplit = useCallback(() => {
    if (!round || !heroCanSplit) return;
    if (isHeroDealerTurn && round.level >= 2) {
      const nextR = applyDealerSplit(round);
      if (nextR.phase === 'dealer_turn' && nextR.turnIndex === -1) {
        finalizeRound(nextR);
      } else {
        setRound(nextR);
      }
      return;
    }
    setRound((curr) => (curr ? applyPlayerSplit(curr) : curr));
  }, [round, heroCanSplit, isHeroDealerTurn, finalizeRound]);

  const handleDouble = useCallback(() => {
    if (!round || !heroCanDouble) return;
    if (isHeroDealerTurn) {
      const nextR = applyDealerDouble(round);
      if (nextR.phase === 'dealer_turn' && nextR.turnIndex === -1) {
        finalizeRound(nextR);
      } else {
        setRound(nextR);
      }
      return;
    }
    setRound((curr) => (curr ? applyPlayerDouble(curr) : curr));
  }, [round, heroCanDouble, isHeroDealerTurn, finalizeRound]);

  const handleTriple = useCallback(() => {
    if (!round || !heroCanTriple) return;
    if (isHeroDealerTurn) {
      const nextR = applyDealerTriple(round);
      if (nextR.phase === 'dealer_turn' && nextR.turnIndex === -1) {
        finalizeRound(nextR);
      } else {
        setRound(nextR);
      }
      return;
    }
    setRound((curr) => (curr ? applyPlayerTriple(curr) : curr));
  }, [round, heroCanTriple, isHeroDealerTurn, finalizeRound]);

  const handlePress = useCallback((wantsPress) => {
    if (!round || round.phase !== 'junk_chain' || !isHeroPressStep) return;
    setRound((curr) => (curr ? applyPressDecision(curr, wantsPress) : curr));
  }, [round, isHeroPressStep]);

  const handleFold = useCallback(() => {
    if (!round || !isHeroJunkTurn || heroWaitingForUpcard || !heroFoldCheck.ok) return;
    setRound((curr) => (curr ? applyFoldDecision(curr) : curr));
  }, [round, isHeroJunkTurn, heroWaitingForUpcard, heroFoldCheck.ok]);

  const handleInspectJunk = useCallback((junkIndex) => {
    if (!round || !isHeroJunkTurn || round.level < 2) return;
    setSwapBothSelectingPair(false);
    setRound((curr) => (curr ? inspectJunkCard(curr, junkIndex) : curr));
  }, [round, isHeroJunkTurn]);

  const handleJunkSwapBoth = useCallback((swapSlots = null) => {
    if (!round || !isHeroJunkTurn || round.level < 2) return;
    if (isT31 && !Array.isArray(swapSlots)) {
      setSwapBothSelectingPair(true);
      return;
    }
    setSwapBothSelectingPair(false);
    setRound((curr) => (curr ? applyJunkSwapBoth(curr, swapSlots) : curr));
  }, [round, isHeroJunkTurn, isT31]);

  const handleJunkChoice = useCallback((slotIndex, explicitJunkIndex = null) => {
    if (!round || !isHeroJunkTurn) return;
    setSwapBothSelectingPair(false);
    if (actorNeedsUpcardChoice(round, heroParticipant)) {
      setRound((curr) => (curr ? chooseActorUpcard(curr, slotIndex) : curr));
      return;
    }
    const targetJunk = explicitJunkIndex !== null && explicitJunkIndex !== undefined
      ? explicitJunkIndex
      : (heroInspectedList[0] ?? 0);
    setRound((curr) => (curr ? applyJunkSwap(curr, slotIndex, targetJunk) : curr));
  }, [round, isHeroJunkTurn, heroParticipant, heroInspectedList]);

  const handleJunkPass = useCallback(() => {
    if (!round || !isHeroJunkTurn) return;
    setSwapBothSelectingPair(false);
    if (actorNeedsUpcardChoice(round, heroParticipant)) return;
    setRound((curr) => (curr ? applyJunkPass(curr) : curr));
  }, [round, isHeroJunkTurn, heroParticipant]);

  const handleDuelPreBounty = useCallback((actionType) => {
    if (!round || !game || !heroParticipant) return;
    const res = applyDuelPreBountyAction(round, heroParticipant.seat, actionType, game.seats);
    setGame((prev) => (prev ? { ...prev, seats: res.nextSeats, centerBountyTokens: res.round.centerBountyTokens } : prev));
    setRound(res.round);
  }, [round, game, heroParticipant]);

  const handleDuelOverride = useCallback(() => {
    if (!round || !game || !heroParticipant || !heroOverrideCheck.ok) return;
    const res = applyDuelOverride(round, heroParticipant.seat, game.seats);
    setGame((prev) => (prev ? { ...prev, seats: res.nextSeats, centerBountyTokens: res.round.centerBountyTokens } : prev));
    setRound(res.round);
  }, [round, game, heroParticipant, heroOverrideCheck.ok]);

  const handleDismissOverridePause = useCallback(() => {
    if (!round || !duelOppParticipant) return;
    setHeroOverrideDismissedKey(`${round.roundNumber}-${duelOppParticipant.duelAggressiveActions || 0}`);
  }, [round, duelOppParticipant]);

  // Keyboard shortcuts:
  // Level 0: H = Hit, S = Stand
  // Level 1: Junk Chain: 1/2/3 = Swap card, Space = Pass, F = Fold; Play: H/S/P
  // Level 2 & 3: Press Phase (L3): P = Press, Space/N = No Press; Junk Chain: 1/2 = Look at A/B (for 1-card readers), then 1-4 (or 1-6 in Torture 31), B: Switch Both, Space: Pass, F: Fold; Play: H/S/P (Split or Overbook)/D
  useEffect(() => {
    const onKey = (e) => {
      if (!round || gameEnded || e.ctrlKey || e.metaKey || e.altKey) return;
      if (showSettings || showHistory || showRules || showEnd) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();

      if (round.phase === 'junk_chain' && isHeroJunkTurn) {
        if (isHeroPressStep) {
          if (key === 'p' && heroPressCheck.ok) {
            e.preventDefault();
            handlePress(true);
          } else if (key === ' ' || key === 'n') {
            e.preventDefault();
            handlePress(false);
          } else if (key === 'f' && heroFoldCheck.ok) {
            e.preventDefault();
            handleFold();
          }
          return;
        }

        if (heroHasBlackjack && !heroWaitingForUpcard) return;

        if (heroWaitingForUpcard) {
          const heroC0 = heroParticipant?.hands?.[0]?.cards || [];
          if (key === '1' && !heroC0[0]?.faceUp) {
            e.preventDefault();
            handleJunkChoice(0);
          } else if (key === '2' && !heroC0[1]?.faceUp) {
            e.preventDefault();
            handleJunkChoice(1);
          } else if (isT31 && key === '3' && !heroC0[2]?.faceUp) {
            e.preventDefault();
            handleJunkChoice(2);
          }
          return;
        }

        if (swapBothSelectingPair && round.level >= 2 && isT31) {
          if (key === '1') {
            e.preventDefault();
            handleJunkSwapBoth([0, 1]);
          } else if (key === '2') {
            e.preventDefault();
            handleJunkSwapBoth([0, 2]);
          } else if (key === '3') {
            e.preventDefault();
            handleJunkSwapBoth([1, 2]);
          } else if (key === ' ' || key === 'escape' || key === 'b') {
            e.preventDefault();
            setSwapBothSelectingPair(false);
          }
          return;
        }

        if (round.level < 3 && key === 'f' && heroFoldCheck.ok) {
          e.preventDefault();
          handleFold();
          return;
        }

        if (round.level >= 2) {
          const blind = Boolean(heroParticipant?.isJunkBlind);
          if (!blind && heroInspectedList.length === 0) {
            if (key === '1') {
              e.preventDefault();
              handleInspectJunk(0);
            } else if (key === '2') {
              e.preventDefault();
              handleInspectJunk(1);
            } else if (key === 'b') {
              e.preventDefault();
              handleJunkSwapBoth();
            } else if (key === ' ') {
              e.preventDefault();
              handleJunkPass();
            }
          } else if (isT31) {
            if (key === '1') {
              e.preventDefault();
              handleJunkChoice(0, 0);
            } else if (key === '2') {
              e.preventDefault();
              handleJunkChoice(1, 0);
            } else if (key === '3') {
              e.preventDefault();
              handleJunkChoice(2, 0);
            } else if (key === '4') {
              e.preventDefault();
              handleJunkChoice(0, 1);
            } else if (key === '5') {
              e.preventDefault();
              handleJunkChoice(1, 1);
            } else if (key === '6') {
              e.preventDefault();
              handleJunkChoice(2, 1);
            } else if (key === 'b') {
              e.preventDefault();
              handleJunkSwapBoth();
            } else if (key === ' ') {
              e.preventDefault();
              handleJunkPass();
            }
          } else {
            if (key === '1') {
              e.preventDefault();
              handleJunkChoice(0, 0);
            } else if (key === '2') {
              e.preventDefault();
              handleJunkChoice(1, 0);
            } else if (key === '3') {
              e.preventDefault();
              handleJunkChoice(0, 1);
            } else if (key === '4') {
              e.preventDefault();
              handleJunkChoice(1, 1);
            } else if (key === 'b') {
              e.preventDefault();
              handleJunkSwapBoth();
            } else if (key === ' ') {
              e.preventDefault();
              handleJunkPass();
            }
          }
          return;
        }

        if (key === '1') {
          e.preventDefault();
          handleJunkChoice(0);
        } else if (key === '2') {
          e.preventDefault();
          handleJunkChoice(1);
        } else if (isT31 && key === '3') {
          e.preventDefault();
          handleJunkChoice(2);
        } else if (key === ' ' || (round.level < 2 && key === 'd')) {
          e.preventDefault();
          handleJunkPass();
        }
        return;
      }

      if (isHeroPlayTurn) {
        if (heroActiveHandIsBlackjack) return;
        if (key === 'h') {
          e.preventDefault();
          handleHit();
        } else if (key === 's') {
          e.preventDefault();
          handleStand();
        } else if (key === 'p' && round.level >= 1 && heroCanSplit) {
          e.preventDefault();
          handleSplit();
        } else if (key === 'd' && round.level >= 2 && heroCanDouble) {
          e.preventDefault();
          handleDouble();
        } else if (key === 't' && isT31 && round.level >= 2 && heroCanTriple) {
          e.preventDefault();
          handleTriple();
        }
        return;
      }

      if (round.phase === 'round_over' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        startNextRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    round,
    isT31,
    gameEnded,
    showSettings,
    showHistory,
    showRules,
    showEnd,
    swapBothSelectingPair,
    isHeroPressStep,
    heroPressCheck.ok,
    heroFoldCheck.ok,
    heroHasBlackjack,
    heroWaitingForUpcard,
    heroInspectedList,
    heroActiveHandIsBlackjack,
    isHeroJunkTurn,
    isHeroPlayTurn,
    heroCanSplit,
    heroCanDouble,
    heroCanTriple,
    heroParticipant?.isDealer,
    heroParticipant?.isJunkBlind,
    handlePress,
    handleFold,
    handleInspectJunk,
    handleJunkSwapBoth,
    handleJunkChoice,
    handleJunkPass,
    handleHit,
    handleStand,
    handleSplit,
    handleDouble,
    handleTriple,
    startNextRound,
  ]);

  const standings = useMemo(() => {
    if (!game) return [];
    return computeFinalStandings(game.seats, game.level);
  }, [game]);

  // ---------------- SETUP SCREEN ----------------
  if (!setup) {
    const setupVariant = normalizeVariant(setupDraft.variant);
    const setupVariantMeta = VARIANT_META[setupVariant] || VARIANT_META.normal;
    const isFreebetSetup = setupVariant === 'freebet';
    const isDuelSetup = setupVariant === 'duel';
    const requiresL2Setup = isFreebetSetup || isDuelSetup;
    const isLevel0 = setupDraft.level === 0;
    return (
      <div className="min-h-screen bg-[#121417] text-white p-4 sm:p-6">
        <div className="w-full max-w-xl lg:max-w-4xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-white">Play Bots</h1>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${setupVariantMeta.badgeClass}`}>
                  {setupVariantMeta.label}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Configure your {setupVariantMeta.label} match against AI opponents ({setupVariantMeta.short}). Lower scores win.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-3 py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-xs font-medium cursor-pointer"
              >
                Change Variant
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-3 py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-xs font-medium cursor-pointer"
              >
                Back to Home
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Session name (optional)</div>
              <input
                type="text"
                value={setupDraft.sessionName || ''}
                onChange={(e) => setSetupDraft((s) => ({ ...s, sessionName: e.target.value }))}
                placeholder={
                  setupVariant === 'torture31'
                    ? 'e.g. Friday Night Torture 31'
                    : setupVariant === 'freebet'
                      ? 'e.g. Friday Night Torture Freebet'
                      : setupVariant === 'duel'
                        ? 'e.g. Friday Night Torture Duel'
                        : 'e.g. Friday Night Torture Blackjack'
                }
                className="w-full bg-[#0e1219] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Difficulty</div>
              <div className="grid grid-cols-2 gap-2">
                {BOT_DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSetupDraft((s) => ({ ...s, difficulty: d.id }))}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer text-left ${
                      setupDraft.difficulty === d.id
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                        : 'bg-[#1d2430] border-slate-700/60 text-slate-200 hover:bg-[#283244]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">
                Seats ({isDuelSetup ? '2 Players · Heads-up Locked' : setupDraft.seats === 2 ? 'Heads-up' : `${setupDraft.seats}-max`})
              </div>
              <input
                type="range"
                min={2}
                max={8}
                disabled={isDuelSetup}
                value={isDuelSetup ? 2 : Math.min(8, setupDraft.seats)}
                onChange={(e) => {
                  const nextSeats = Math.min(8, Math.max(2, Number(e.target.value)));
                  setSetupDraft((s) => ({
                    ...s,
                    seats: nextSeats,
                    endRounds: s.endRoundsCustom ? s.endRounds : String(nextSeats * 3),
                    endLastStanding: Number(s.endLastStanding) > nextSeats ? String(nextSeats) : s.endLastStanding,
                  }));
                }}
                className="w-full accent-emerald-500 mt-2 disabled:opacity-45 disabled:cursor-not-allowed"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>2 Players</span><span>8 Players</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                {isDuelSetup
                  ? 'Torture Duel is strictly 2 players (CO vs BTN Dealer) with Sudden Death at 10 FP and a 4-round armed auto-forfeit rule.'
                  : 'Dealer button starts on a random seat and rotates clockwise each round.'}
              </p>
            </div>

            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Level</div>
                {requiresL2Setup && (
                  <span className={`text-[11px] font-semibold ${isDuelSetup ? 'text-amber-300' : 'text-violet-300'}`}>
                    {isDuelSetup ? 'Torture Duel (Levels 2 & 3 Only)' : 'Torture Freebet requires Level 2 or Level 3'}
                  </span>
                )}
              </div>
              <div className={`grid sm:grid-cols-2 ${isDuelSetup ? 'lg:grid-cols-2' : 'lg:grid-cols-4'} gap-2.5`}>
                {(isDuelSetup ? LEVELS.filter((lvl) => lvl.id >= 2) : LEVELS).map((lvl) => {
                  const isDisabled = lvl.disabled || (requiresL2Setup && lvl.id < 2);
                  const active = setupDraft.level === lvl.id && !isDisabled;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (isDisabled) return;
                        setSetupError(null);
                        setSetupDraft((s) => {
                          const revertThresholdMode = lvl.id !== 3 && s.forfeitScoringMode === 'threshold_equal';
                          return {
                            ...s,
                            level: lvl.id,
                            forfeitScoringMode: lvl.id === 3 && !isDuelSetup ? s.forfeitScoringMode : 'linear',
                            endFp: revertThresholdMode && s.endFp === '15' ? '6' : s.endFp,
                            endLastStandingElimFp:
                              revertThresholdMode && s.endLastStandingElimFp === '15'
                                ? '6'
                                : s.endLastStandingElimFp,
                            endConditionType:
                              lvl.id === 0 && (s.endConditionType === 'forfeit_out' || s.endConditionType === 'fp_out' || s.endConditionType === 'last_standing')
                                ? 'orbits'
                                : s.endConditionType,
                          };
                        });
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        isDisabled
                          ? 'bg-[#12161d] border-slate-800/80 text-slate-500 opacity-50 cursor-not-allowed'
                          : active
                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-100 cursor-pointer'
                            : 'bg-[#1d2430] border-slate-700/60 text-slate-200 hover:bg-[#283244] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold">{lvl.label}</span>
                        {isDisabled && (
                          <span className="text-[10px] font-semibold text-slate-500">
                            {requiresL2Setup && lvl.id < 2 ? 'L2–3 only' : 'Disabled'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{lvl.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2 ${isLevel0 ? 'opacity-50' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                    Forfeits (up to 4)
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isLevel0
                      ? 'Disabled in Level 0. Switch to Level 1, 2, or 3 to configure forfeit thresholds.'
                      : setupDraft.level >= 2
                        ? 'Each threshold must be a positive integer and strictly greater than the previous one. Highest threshold acts as HFS.'
                        : 'Each threshold must be a positive integer and strictly greater than the previous one.'}
                  </p>
                </div>
                {!isLevel0 && setupDraft.forfeits.length < 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prevMax = setupDraft.forfeits.length > 0
                        ? (Number(setupDraft.forfeits[setupDraft.forfeits.length - 1].threshold) || 0)
                        : 1;
                      setSetupDraft((s) => ({
                        ...s,
                        forfeits: [
                          ...s.forfeits,
                          { threshold: String(prevMax + 2), label: `Forfeit ${s.forfeits.length + 1}` },
                        ],
                      }));
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#222834] hover:bg-[#2d3545] border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Forfeit
                  </button>
                )}
              </div>

              {setupDraft.level === 3 && !isDuelSetup && (
                <div className="mb-3 rounded-xl bg-[#19202b] border border-slate-700/70 p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Forfeit Scoring (Level 3)</div>
                    <div className="text-[11px] text-slate-400">
                      {setupDraft.forfeitScoringMode === 'threshold_equal'
                        ? 'Threshold-Equal: Triggering a forfeit awards FP equal to its score threshold (default FP-out: 15).'
                        : 'Standard (Linear): Tier 1 = 1 FP, Tier 2 = 2 FP, Tier 3 = 3 FP, Tier 4 = 4 FP (default FP-out: 6).'}
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg bg-[#0e1219] border border-slate-700 p-0.5 shrink-0">
                    {[
                      { id: 'linear', label: 'Linear (1–4 FP)' },
                      { id: 'threshold_equal', label: 'Threshold-Equal FP' },
                    ].map((modeOpt) => {
                      const active = (setupDraft.forfeitScoringMode || 'linear') === modeOpt.id;
                      return (
                        <button
                          key={modeOpt.id}
                          type="button"
                          onClick={() => {
                            setSetupError(null);
                            setSetupDraft((s) => {
                              const toThresholdEqual = modeOpt.id === 'threshold_equal';
                              return {
                                ...s,
                                forfeitScoringMode: modeOpt.id,
                                endFp: toThresholdEqual
                                  ? (s.endFp === '6' ? '15' : s.endFp)
                                  : (s.endFp === '15' ? '6' : s.endFp),
                                endLastStandingElimFp: toThresholdEqual
                                  ? (s.endLastStandingElimFp === '6' ? '15' : s.endLastStandingElimFp)
                                  : (s.endLastStandingElimFp === '15' ? '6' : s.endLastStandingElimFp),
                              };
                            });
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/60'
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          {modeOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {setupDraft.forfeits.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">No forfeits configured.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5 mt-2">
                  {setupDraft.forfeits.map((f, idx) => {
                    const fpPreview =
                      setupDraft.level === 3 && setupDraft.forfeitScoringMode === 'threshold_equal'
                        ? (Number(f.threshold) || '?')
                        : idx + 1;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl bg-[#19202b] border border-slate-700/70 p-2.5"
                      >
                        <span className="text-xs font-bold text-slate-400 shrink-0 w-7">#{idx + 1}</span>
                        <div className="w-20 shrink-0">
                          <input
                            type="number"
                            min={1}
                            step={1}
                            disabled={isLevel0}
                            value={f.threshold}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSetupDraft((s) => ({
                                ...s,
                                forfeits: s.forfeits.map((item, j) => (j === idx ? { ...item, threshold: val } : item)),
                              }));
                            }}
                            aria-label={`Forfeit ${idx + 1} threshold`}
                            placeholder="Score"
                            className="w-full bg-[#0e1219] border border-slate-700 rounded-lg px-2 py-1.5 text-xs tabular-nums text-white disabled:cursor-not-allowed"
                          />
                        </div>
                        <input
                          type="text"
                          disabled={isLevel0}
                          value={f.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSetupDraft((s) => ({
                              ...s,
                              forfeits: s.forfeits.map((item, j) => (j === idx ? { ...item, label: val } : item)),
                            }));
                          }}
                          aria-label={`Forfeit ${idx + 1} punishment`}
                          placeholder="Punishment name"
                          className="flex-1 min-w-0 bg-[#0e1219] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 disabled:cursor-not-allowed"
                        />
                        <span className="text-[11px] font-bold text-rose-300 tabular-nums shrink-0">
                          {fpPreview} FP
                        </span>
                        <button
                          type="button"
                          disabled={isLevel0}
                          onClick={() => {
                            setSetupDraft((s) => ({
                              ...s,
                              forfeits: s.forfeits.filter((_, j) => j !== idx),
                            }));
                          }}
                          title="Remove forfeit"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* End Condition */}
            {!isDuelSetup && (
              <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                      End Condition
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Choose how the game ends automatically, or pick No Limit to play until finished manually.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {END_CONDITION_CHOICES.map((opt) => {
                    const disabled = Boolean(opt.requiresForfeits && isLevel0);
                    const active = (setupDraft.endConditionType || 'orbits') === opt.id;
                    const hintText = disabled
                      ? 'Levels 1–3 only'
                      : opt.id === 'rounds'
                        ? `Default ${setupDraft.seats * 3}`
                        : opt.id === 'fp_out' && setupDraft.level === 3 && setupDraft.forfeitScoringMode === 'threshold_equal'
                          ? 'Default 15 FP'
                          : opt.hint;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          if (disabled) return;
                          setSetupError(null);
                          setSetupDraft((s) => ({ ...s, endConditionType: opt.id }));
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          disabled
                            ? 'bg-[#12161d] border-slate-800/80 text-slate-500 opacity-50 cursor-not-allowed'
                            : active
                              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-100 cursor-pointer'
                              : 'bg-[#1d2430] border-slate-700/60 text-slate-200 hover:bg-[#283244] cursor-pointer'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {hintText}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {setupDraft.endConditionType && setupDraft.endConditionType !== 'none' && (
                  <div className="mt-3 space-y-3 rounded-xl bg-[#19202b] border border-slate-700/70 p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-semibold text-slate-200 shrink-0" htmlFor="end-condition-value">
                        {setupDraft.endConditionType === 'rounds'
                          ? 'Exact # of rounds:'
                          : setupDraft.endConditionType === 'orbits'
                            ? 'Number of orbits:'
                            : setupDraft.endConditionType === 'forfeit_out'
                              ? 'Forfeits to end game:'
                              : setupDraft.endConditionType === 'last_standing'
                                ? 'Players left to end game:'
                                : 'FP target to end game:'}
                      </label>
                      <input
                        id="end-condition-value"
                        type="number"
                        min={1}
                        max={setupDraft.endConditionType === 'last_standing' ? setupDraft.seats : undefined}
                        step={1}
                        value={
                          setupDraft.endConditionType === 'rounds'
                            ? setupDraft.endRounds
                            : setupDraft.endConditionType === 'orbits'
                              ? setupDraft.endOrbits
                              : setupDraft.endConditionType === 'forfeit_out'
                                ? setupDraft.endForfeits
                                : setupDraft.endConditionType === 'last_standing'
                                  ? setupDraft.endLastStanding
                                  : setupDraft.endFp
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setSetupDraft((s) => {
                            if (s.endConditionType === 'rounds') {
                              return { ...s, endRounds: val, endRoundsCustom: true };
                            }
                            if (s.endConditionType === 'orbits') return { ...s, endOrbits: val };
                            if (s.endConditionType === 'forfeit_out') return { ...s, endForfeits: val };
                            if (s.endConditionType === 'last_standing') {
                              if (val !== '' && Number(val) > s.seats) {
                                return { ...s, endLastStanding: String(s.seats) };
                              }
                              return { ...s, endLastStanding: val };
                            }
                            return { ...s, endFp: val };
                          });
                        }}
                        className="w-24 bg-[#0e1219] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs tabular-nums text-white focus:outline-none focus:border-emerald-500"
                      />
                      {setupDraft.endConditionType !== 'last_standing' && (
                        <span className="text-[11px] text-slate-400">
                          {setupDraft.endConditionType === 'rounds' &&
                            `Default: 3 × ${setupDraft.seats} seats = ${setupDraft.seats * 3} rounds.`}
                          {setupDraft.endConditionType === 'orbits' &&
                            `1 orbit = ${setupDraft.seats} rounds (total ${(Number(setupDraft.endOrbits) || 0) * setupDraft.seats} rounds).`}
                          {setupDraft.endConditionType === 'forfeit_out' &&
                            'Ends when any player completes this many forfeits (forfeit count, not FP earned).'}
                          {setupDraft.endConditionType === 'fp_out' &&
                            'Ends when any player reaches this FP total.'}
                        </span>
                      )}
                    </div>

                    {setupDraft.endConditionType === 'last_standing' && (
                      <div className="pt-2.5 border-t border-slate-700/60 flex flex-wrap items-center gap-3">
                        <span className="text-xs font-semibold text-slate-200 shrink-0">Elimination condition:</span>
                        <div className="inline-flex rounded-lg bg-[#0e1219] border border-slate-700 p-0.5">
                          {[
                            { id: 'forfeit_out', label: 'Forfeit-out' },
                            { id: 'fp_out', label: 'FP-out' },
                          ].map((elOpt) => {
                            const active = (setupDraft.endLastStandingElimType || 'forfeit_out') === elOpt.id;
                            return (
                              <button
                                key={elOpt.id}
                                type="button"
                                onClick={() => {
                                  setSetupError(null);
                                  setSetupDraft((s) => ({ ...s, endLastStandingElimType: elOpt.id }));
                                }}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/60'
                                    : 'text-slate-400 hover:text-white border border-transparent'
                                }`}
                              >
                                {elOpt.label}
                              </button>
                            );
                          })}
                        </div>
                        <label className="text-xs font-semibold text-slate-300 shrink-0" htmlFor="last-standing-elim-amount">
                          {(setupDraft.endLastStandingElimType || 'forfeit_out') === 'fp_out'
                            ? 'FP to eliminate:'
                            : 'Forfeits to eliminate:'}
                        </label>
                        <input
                          id="last-standing-elim-amount"
                          type="number"
                          min={1}
                          step={1}
                          value={(setupDraft.endLastStandingElimType || 'forfeit_out') === 'fp_out'
                            ? setupDraft.endLastStandingElimFp
                            : setupDraft.endLastStandingElimForfeits}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSetupDraft((s) => (
                              (s.endLastStandingElimType || 'forfeit_out') === 'fp_out'
                                ? { ...s, endLastStandingElimFp: val }
                                : { ...s, endLastStandingElimForfeits: val }
                            ));
                          }}
                          className="w-20 bg-[#0e1219] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs tabular-nums text-white focus:outline-none focus:border-emerald-500"
                        />
                        <span className="text-[11px] text-slate-400">
                          {(setupDraft.endLastStandingElimType || 'forfeit_out') === 'fp_out'
                            ? `Ends when ${setupDraft.endLastStanding || 1} or fewer active players remain (eliminated upon reaching ${setupDraft.endLastStandingElimFp || (setupDraft.level === 3 && setupDraft.forfeitScoringMode === 'threshold_equal' ? 15 : 6)} FP).`
                            : `Ends when ${setupDraft.endLastStanding || 1} or fewer active players remain (eliminated upon completing ${setupDraft.endLastStandingElimForfeits || 3} forfeit(s)).`}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {setupError && (
            <div className="text-xs px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200 flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{setupError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => startGame(setupDraft)}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-base cursor-pointer shadow-xl transition-all active:scale-[0.99]"
          >
            Start Game
          </button>
        </div>
      </div>
    );
  }

  // ---------------- GAME SCREEN ----------------
  const activeActor = round?.phase === 'junk_chain'
    ? round.participants[round.junkTurnIndex]
    : (round?.phase === 'player_turns' || round?.phase === 'dealer_turn')
      ? round.participants[round.turnIndex]
      : null;

  const triggeredForfeitsNow = round?.phase === 'round_over'
    ? round.participants.filter((p) => p.triggeredForfeit)
    : [];

  return (
    <div className="h-[100dvh] min-h-[560px] bg-[#121417] text-white flex flex-col overflow-hidden">
      <div className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col gap-2 p-2 sm:p-3 lg:p-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#151921] border border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-xl">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-black uppercase tracking-widest text-emerald-400">
              {setup.sessionName ? `${setup.sessionName} · ` : ''}{VARIANT_META[activeVariant]?.label || 'Torture Blackjack'} · {BOT_DIFFICULTIES.find((d) => d.id === setup.difficulty)?.label}
            </span>
            <span className="text-xs text-slate-300 font-semibold">Level {game.level}</span>
            <span className="text-xs tabular-nums text-slate-400">
              {game.endCondition?.type === 'rounds'
                ? `Round ${game.roundNumber}/${game.endCondition.value}`
                : game.endCondition?.type === 'orbits'
                  ? `Orbit ${Math.min(game.endCondition.value, Math.ceil(game.roundNumber / Math.max(1, game.seats.length)))}/${game.endCondition.value} · Round ${game.roundNumber}/${game.endCondition.value * game.seats.length}`
                  : game.endCondition?.type === 'forfeit_out'
                    ? `Round ${game.roundNumber} · Max ${Math.max(0, ...game.seats.map((s) => s.forfeitsDone?.length || 0))}/${game.endCondition.value} Forfeits`
                    : game.endCondition?.type === 'fp_out'
                      ? `Round ${game.roundNumber} · Max ${Math.max(0, ...game.seats.map((s) => s.fp || 0))}/${game.endCondition.value} FP`
                      : game.endCondition?.type === 'last_standing'
                        ? `Round ${game.roundNumber} · ${game.seats.filter((s) => !s.eliminated).length}/${game.seats.length} Alive (End ≤${game.endCondition.value} · Elim ${game.endCondition.eliminationValue || game.forfeits?.length || 1}${game.endCondition.eliminationType === 'fp_out' ? ' FP' : 'F'})`
                        : `Round ${game.roundNumber}`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleManualSave}
              title="Save session"
              className="px-2.5 py-2 rounded-lg bg-[#222834] hover:bg-[#2d3545] text-emerald-300 border border-slate-700/60 cursor-pointer flex items-center gap-1 text-xs font-semibold whitespace-nowrap"
            >
              {savedNotice ? <Check size={13} /> : <Save size={13} />}
              <span>{savedNotice ? 'Saved' : 'Save'}</span>
            </button>
            <button type="button" onClick={() => setShowRules(true)} title="Rules" className="p-2 rounded-lg bg-[#222834] hover:bg-[#2d3545] text-slate-300 border border-slate-700/60 cursor-pointer"><BookOpen size={14} /></button>
            <button type="button" onClick={() => setShowSettings(true)} title="Settings" className="p-2 rounded-lg bg-[#222834] hover:bg-[#2d3545] text-slate-300 border border-slate-700/60 cursor-pointer"><Settings size={14} /></button>
            <button type="button" onClick={() => setShowHistory(true)} title="Round history" className="p-2 rounded-lg bg-[#222834] hover:bg-[#2d3545] text-slate-300 border border-slate-700/60 cursor-pointer"><History size={14} /></button>
            <button type="button" onClick={() => setShowEnd(true)} title="End game" className="p-2 rounded-lg bg-rose-900/50 hover:bg-rose-800/60 cursor-pointer"><LogOut size={14} /></button>
          </div>
        </div>

        {flash && <div className="text-xs px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200">{flash}</div>}

        {!gameEnded && round?.level === 3 && round?.curseCard && curseInfo && (
          <div
            data-testid="table-curse"
            className="shrink-0 flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-xl bg-[#151921] border border-purple-500/40 shadow-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CardChip card={round.curseCard} fourColor={fourColor} />
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                  Table Curse · {curseInfo.shortLabel}
                </div>
                <div className="text-xs text-slate-300 truncate">
                  {curseInfo.summary}
                </div>
              </div>
            </div>
          </div>
        )}

        {gameEnded ? (
          <div className="bg-[#151921] border border-emerald-700/60 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-xl overflow-y-auto">
            <Trophy className="mx-auto text-amber-400" size={40} />
            <div>
              <h2 className="text-xl font-black text-white">
                {standings[0]?.isHero ? 'You win the game!' : `${standings[0]?.name} wins the game`}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {roundHistory.length} rounds played · Level {game.level}
                {game.endReason ? ` · ${game.endReason}` : ''}
                {game.level === 1
                  ? ' · Ranked by FP + Score sum (lower FP tiebreaker)'
                  : game.level >= 2
                    ? ' · Ranked by Forfeit Points (lowest FP first), then Score'
                    : ' · Ranked by lowest score'}
              </p>
            </div>

            <div className="max-w-lg mx-auto bg-[#0e1219] border border-slate-800 rounded-xl overflow-hidden text-left">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3">Rank</th>
                    <th className="py-2 px-3">Player</th>
                    {game.level >= 1 && <th className="py-2 px-3 text-right">FP</th>}
                    <th className="py-2 px-3 text-right">Score</th>
                    {game.level === 1 && <th className="py-2 px-3 text-right">Final</th>}
                  </tr>
                </thead>
                <tbody>
                  {standings.map((s, idx) => (
                    <tr key={s.seat} className="border-b border-slate-800/60 last:border-b-0">
                      <td className="py-2 px-3 tabular-nums text-slate-400 font-bold">#{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-white">
                        {s.name}
                        {s.isHero && <span className="ml-1.5 text-[10px] text-emerald-400">(You)</span>}
                        {s.eliminated && <span className="ml-1.5 text-[10px] text-rose-400 font-bold">OUT</span>}
                      </td>
                      {game.level >= 1 && <td className="py-2 px-3 text-right tabular-nums text-amber-300 font-bold">{s.fp || 0}</td>}
                      <td className={game.level >= 2 && (s.activeFloor ?? STANDARD_FLOOR_L2) < STANDARD_FLOOR_L2 ? "py-2 px-3 text-right tabular-nums text-cyan-300 font-bold" : "py-2 px-3 text-right tabular-nums text-slate-200"}>{formatScore(s.score)}</td>
                      {game.level === 1 && <td className="py-2 px-3 text-right tabular-nums font-bold text-emerald-300">{formatScore(s.finalScore)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSessionId(null);
                  setCreatedAt(null);
                  setSetup(null);
                  setGame(null);
                  setRound(null);
                  setGameEnded(false);
                  setSearchParams({ variant: activeVariant }, { replace: true });
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black cursor-pointer"
              >
                New Game
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] text-xs font-semibold cursor-pointer"
              >
                Home
              </button>
            </div>
            <div className="text-[11px] text-emerald-400/90">Saved to Bot Sessions</div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2 lg:gap-3">
            {/* Left/Main Table + Bottom Action Dock */}
            <div className="flex-1 min-h-0 min-w-0 flex flex-col gap-2">
              <div data-testid="table" className="relative w-full flex-1 min-h-[340px] bg-[#11141b] border border-slate-800/90 rounded-2xl shadow-md overflow-hidden">
                <div className="absolute inset-x-[10%] top-[10%] bottom-[14%] rounded-[50%] border border-emerald-900/60 bg-[radial-gradient(ellipse_at_center,_#17332b_0%,_#0d1a17_75%)] shadow-[inset_0_0_40px_rgba(0,0,0,0.55)]" />

                {/* Center Felt Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 pointer-events-none px-12 text-center">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-emerald-200/70">
                    {activeVariant !== 'normal' ? `${VARIANT_META[activeVariant]?.label} · ` : ''}Level {game.level} · Round {round?.roundNumber || 1}
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-white max-w-[260px]">
                    {round?.phase === 'pre_bounty'
                      ? 'Pre-Round Bounty Cash-In'
                      : round?.phase === 'junk_chain'
                        ? (round.level === 3 && !activeActor?.pressDone ? 'Press · Junk Chain' : 'Junk Chain')
                        : round?.phase === 'player_turns'
                          ? 'Player Turns'
                          : round?.phase === 'dealer_turn'
                            ? 'Dealer Turn'
                            : 'Round Complete'}
                  </div>
                  {isDuel && (
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-950/75 border border-amber-500/40 text-[10px] font-bold text-amber-200">
                      <span>Bounty Pot:</span>
                      <span className="tabular-nums text-amber-300">{round?.centerBountyTokens ?? game?.centerBountyTokens ?? 0}/5</span>
                      <span className="text-amber-400/70">· 10 FP Sudden Death</span>
                    </div>
                  )}

                  {round?.phase === 'junk_chain' && round.level >= 2 && round.junkCards?.length > 0 && (
                    <div className="flex flex-col items-center gap-1 mt-1">
                      <div className="flex items-center gap-2">
                        {round.junkCards.map((jc, jIdx) => {
                          const canSeeJunk = Boolean(isHeroJunkTurn && !isHeroPressStep && !heroWaitingForUpcard && !heroHasBlackjack);
                          const blindHero = Boolean(canSeeJunk && heroParticipant?.isJunkBlind);
                          const hasInspected = heroInspectedList.length > 0;
                          const isThisInspected = heroInspectedList.includes(jIdx);
                          const faceUp = Boolean(canSeeJunk && !blindHero && isThisInspected);
                          const dimUnchosen = Boolean(canSeeJunk && !blindHero && hasInspected && !isThisInspected);
                          const lbl = jIdx === 0 ? 'A' : 'B';
                          return (
                            <div key={jIdx} className={dimUnchosen ? 'opacity-45' : ''}>
                              <CardChip
                                card={{ ...jc, faceUp }}
                                fourColor={fourColor}
                                label={lbl}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <span className="text-[10px] text-amber-300 font-semibold">
                        {(!isHeroJunkTurn || isHeroPressStep || heroWaitingForUpcard || heroHasBlackjack)
                          ? 'Junk Cards (Hidden)'
                          : heroParticipant?.isJunkBlind
                            ? 'Junk-Blind — Cannot Inspect (Fold / Swap Blind / Pass Blind)'
                            : heroInspectedList.length === 0
                              ? 'Pick 1 Junk Card to Look At (A or B)'
                              : heroInspectedList.length >= 2
                                ? 'Both Junk Cards A & B Revealed'
                                : `Junk ${heroInspectedList[0] === 0 ? 'A' : 'B'} Revealed · Other Hidden`}
                      </span>
                    </div>
                  )}

                  {round?.phase === 'junk_chain' && round.level < 2 && round.junkCard && (
                    <div className="flex flex-col items-center gap-1 mt-1">
                      <CardChip card={{ ...round.junkCard, faceUp: Boolean(isHeroJunkTurn && !heroWaitingForUpcard && !heroHasBlackjack && !heroParticipant?.isJunkBlind) }} fourColor={fourColor} />
                      <span className="text-[10px] text-amber-300 font-semibold">
                        {(!isHeroJunkTurn || heroWaitingForUpcard || heroHasBlackjack)
                          ? 'Junk Card (Hidden)'
                          : heroParticipant?.isJunkBlind
                            ? 'Junk-Blind — Cannot Inspect (Fold / Swap Blind / Pass Blind)'
                            : 'Junk Card'}
                      </span>
                    </div>
                  )}

                  {round?.lastEvent && (
                    <div className="text-[10px] text-slate-300/80 max-w-[260px] leading-snug mt-0.5">
                      {round.lastEvent}
                    </div>
                  )}
                </div>

                {/* Seated Players */}
                {orderedParticipants.map((p) => {
                  const seatRecord = game.seats.find((s) => s.seat === p.seat);
                  const isTurn = activeActor?.seat === p.seat && round?.phase !== 'round_over';
                  const isHeroPreTurnPeek = Boolean(
                    p.isHero &&
                    round?.level === 3 &&
                    round?.phase === 'junk_chain' &&
                    !p.pressDone
                  );
                  const roleLabel = game.level >= 1 ? getPositionRole(round, p.seat) : null;
                  const mustExposeL2 = game.level >= 2 && seatMustShowUpcard(round, p);

                  const visibleAllCards = (h) => h.cards.every((c) => (p.isHero ? !isHeroPreTurnPeek : c.faceUp));

                  return (
                    <div key={p.seat} data-testid={`seat-${p.seat}`} className={`absolute z-10 ${p.folded ? 'opacity-60' : ''}`} style={seatPosition(p)}>
                      <div className="flex flex-col items-center">
                        {/* Cards above seat box */}
                        <div
                          data-testid={`cards-${p.seat}`}
                          className={`flex items-end justify-center h-[36px] sm:h-[42px] -mb-2 z-20 relative ${
                            p.hands.length >= 3 ? 'gap-1 scale-[0.86] origin-bottom' : 'gap-1.5'
                          }`}
                        >
                          {p.hands.map((h, hIdx) => {
                            const isActiveSplitHand =
                              isTurn &&
                              (round?.phase === 'player_turns' || round?.phase === 'dealer_turn') &&
                              p.hands.length > 1 &&
                              p.activeHandIndex === hIdx;
                            return (
                              <div
                                key={hIdx}
                                className={`flex items-end ${p.hands.length >= 3 ? '-space-x-2' : 'gap-0.5'} ${
                                  isActiveSplitHand ? 'ring-2 ring-amber-400 rounded-md p-0.5 bg-amber-500/10' : ''
                                }`}
                              >
                                {h.cards.map((c, cIdx) => {
                                  const effectiveFaceUp = p.isHero
                                    ? (round?.level < 3
                                        ? true
                                        : (p.pressDone ? true : cIdx === 0))
                                    : c.faceUp;
                                  const showSlotLabel =
                                    p.isHero &&
                                    isHeroJunkTurn &&
                                    !isHeroPressStep &&
                                    round?.phase === 'junk_chain' &&
                                    hIdx === 0 &&
                                    cIdx < (isT31 ? 3 : 2)
                                      ? `[${cIdx + 1}]`
                                      : null;
                                  const cardMultTag =
                                    c.multTag ||
                                    ((h.isDoubled || h.isFreeDoubled) && cIdx === h.cards.length - 1
                                      ? 2
                                      : h.isTripled && cIdx >= h.cards.length - 2
                                        ? 3
                                        : null);
                                  return (
                                    <CardChip
                                      key={`${hIdx}-${cIdx}-${c.rank}${c.suit}`}
                                      card={{ ...c, faceUp: effectiveFaceUp }}
                                      fourColor={fourColor}
                                      delay={cIdx * 60}
                                      label={showSlotLabel}
                                      hiddenFromTable={Boolean(p.isHero && effectiveFaceUp && !c.faceUp && round?.phase !== 'round_over')}
                                      multTag={cardMultTag}
                                      isFreeDouble={Boolean(h.isFreeDoubled)}
                                    />
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>

                        {/* Seat Box */}
                        <div className={`w-[88px] sm:w-[106px] lg:w-[118px] rounded-xl border px-1.5 pt-2.5 pb-1 text-center shadow-lg ${
                          isTurn
                            ? 'border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/40'
                            : 'border-slate-700/80 bg-[#19202b]/95'
                        }`}>
                          <div className="flex items-center justify-center gap-1">
                            {p.isDealer && (
                              <span
                                className="text-[8px] px-1 rounded bg-white text-black font-black leading-tight shrink-0"
                                title={game.level >= 2 ? 'Dealer Button (BTN)' : 'Dealer'}
                              >
                                D
                              </span>
                            )}
                            {!p.isDealer && game.level >= 2 && roleLabel && (
                              <span
                                className={`text-[8px] px-1 rounded font-bold leading-tight shrink-0 ${
                                  mustExposeL2
                                    ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                                    : 'bg-slate-800 border border-slate-600/60 text-slate-300'
                                }`}
                                title={
                                  mustExposeL2
                                    ? `${roleLabel}: Exposes ${seatExposureCount(round, p)} upcard${seatExposureCount(round, p) > 1 ? 's' : ''}`
                                    : `${roleLabel}: Secret hole cards`
                                }
                              >
                                {roleLabel}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-white truncate">{p.name}</span>
                            {p.hasQuadSplit && (
                              <span
                                className="text-[8px] px-1 rounded bg-purple-600/80 text-white font-black leading-tight shrink-0"
                                title={isT31 ? 'Sextuple Split (6 hands)' : 'Quad Split (4 hands)'}
                              >
                                {isT31 ? 'S' : 'Q'}
                              </span>
                            )}
                          </div>

                          {/* Visually hidden for test harnesses & screen readers since Leaderboard sidebar displays Score & FP */}
                          <div data-testid={`score-${p.seat}`} className="sr-only">
                            Score: {formatScore(seatRecord?.score || 0)} {game.level >= 1 && (seatRecord?.fp || 0) > 0 ? `· ${seatRecord.fp} FP` : ''}
                          </div>

                          {/* Hand Totals & Round Outcome */}
                          {round?.phase === 'round_over' ? (
                            <div className="space-y-0.5 text-[9px] leading-tight mt-0.5">
                              <div className="text-slate-200 tabular-nums font-medium truncate">
                                {p.folded ? 'Folded' : formatTotals(p.hands, game.level, activeVariant)}
                              </div>
                              <div className="text-amber-300 font-semibold tabular-nums truncate" title={p.scoreDeltaText}>
                                {shortenResult(p.scoreDeltaText, p.scoreAfter, p.scoreBefore, p.folded, p.triggeredForfeit, p.scoreBeforeForfeit)}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1 text-[9px] min-h-[13px] whitespace-nowrap overflow-hidden">
                              {p.folded ? (
                                <span className="text-slate-400 font-bold uppercase tracking-wider">Folded</span>
                              ) : isHeroPreTurnPeek ? (
                                <span className="text-slate-400 tabular-nums truncate">1 Card Peeked</span>
                              ) : p.hands.every((h) => visibleAllCards(h)) ? (
                                <span className="text-slate-300 tabular-nums truncate">
                                  {formatTotals(p.hands, game.level, activeVariant)}
                                </span>
                              ) : (
                                <span className="text-slate-400 tabular-nums truncate">
                                  {p.hands.some((h) => h.status === 'bust')
                                    ? (p.hands.length === 1
                                        ? 'Bust'
                                        : p.hands.map((h) => {
                                            if (h.status === 'bust') return 'Bust';
                                            if (visibleAllCards(h)) return evaluateHand(h.cards, h.isSplit, game.level, activeVariant).total;
                                            const vis = h.cards.filter((c) => c.faceUp);
                                            return vis.length ? `${evaluateHand(vis, h.isSplit, game.level, activeVariant).total}+?` : '?';
                                          }).join(' / '))
                                    : p.hands.some((h) => h.cards.some((c) => c.faceUp))
                                      ? `Up: ${p.hands.map((h) => {
                                          const vis = h.cards.filter((c) => c.faceUp);
                                          return vis.length ? evaluateHand(vis, h.isSplit, game.level, activeVariant).total : '?';
                                        }).join(' / ')}`
                                      : (game.level >= 2 && !mustExposeL2 && round?.phase !== 'junk_chain' ? 'Secret' : '')}
                                </span>
                              )}
                            </div>
                          )}

                          {game.level === 3 && (p.pressed || p.overbooked) && (
                            <div className="flex items-center justify-center gap-1 text-[8px] font-bold leading-tight">
                              {p.pressed && <span className="text-fuchsia-300">PRESS 2×</span>}
                              {p.overbooked && <span className="text-amber-300">OVB +1</span>}
                            </div>
                          )}

                          {isFreebet && p.hands.some((h) => h.isFreeHand || h.isFreeDoubled) && (
                            <div
                              className="text-[8px] font-bold text-violet-300 leading-tight"
                              title="Active Free Split or Free Double hand this round"
                            >
                              FREE ACTION
                            </div>
                          )}

                          {game.level >= 1 && !p.isDealer && p.isJunkBlind && round?.phase !== 'round_over' && (
                            <div className="text-[8px] font-bold text-amber-400 leading-tight">
                              JUNK-BLIND
                            </div>
                          )}

                          {game.level >= 2 && (seatRecord?.activeFloor ?? STANDARD_FLOOR_L2) < STANDARD_FLOOR_L2 && (
                            <div className="text-[8px] font-bold text-cyan-300 leading-tight">
                              FLOOR {seatRecord.activeFloor}
                            </div>
                          )}

                          {seatRecord?.forfeitArmed && (
                            <div className="text-[8px] font-bold text-rose-400 leading-tight">
                              {isDuel ? `ARMED (${seatRecord.armedRoundsStreak || 0}/4)` : 'FORFEIT ARMED'}
                            </div>
                          )}
                          {isDuel && (
                            <div className="flex items-center justify-center gap-1 text-[8px] font-bold leading-tight mt-0.5">
                              <span className="text-amber-300">Bounty: {seatRecord?.bountyTokens || 0}</span>
                              {(seatRecord?.duelWinStreak || 0) > 0 && (
                                <span className="text-orange-300">· {seatRecord.duelWinStreak}/3</span>
                              )}
                              {p.duelShieldActive && (
                                <span className="text-cyan-300">· SHIELD</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Action Bar */}
              <div className="shrink-0 bg-[#0f1319]/95 border border-slate-800 rounded-2xl shadow-xl">
                <div className="w-full p-2.5 sm:p-3 space-y-2 min-h-[112px] flex flex-col justify-center">
                  {round?.phase === 'round_over' ? (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-center sm:text-left">
                        <div className="text-sm font-bold text-amber-300">
                          Round {round.roundNumber} Complete ·{' '}
                          {heroParticipant
                            ? `You: ${shortenResult(heroParticipant?.scoreDeltaText, heroParticipant?.scoreAfter, heroParticipant?.scoreBefore, heroParticipant?.folded, heroParticipant?.triggeredForfeit, heroParticipant?.scoreBeforeForfeit)}`
                            : 'Eliminated (Spectating)'}
                        </div>
                        {triggeredForfeitsNow.length > 0 && (
                          <div className="text-xs text-rose-300 mt-0.5 font-semibold">
                            Forfeit Triggered: {triggeredForfeitsNow.map((p) => `${p.name} (${p.triggeredForfeit.label}, +${p.triggeredForfeit.fpAwarded} FP)`).join(' · ')}
                          </div>
                        )}
                        {round.participants.some((p) => p.eliminatedNow) && (
                          <div className="text-xs text-rose-400 mt-0.5 font-bold">
                            Eliminated: {round.participants.filter((p) => p.eliminatedNow).map((p) => p.name).join(', ')}
                          </div>
                        )}
                        {game?.endReason && (
                          <div className="text-xs text-emerald-300 mt-0.5 font-bold">
                            End Condition Reached: {game.endReason}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const latestRh = roundHistory[0] || {
                              roundNumber: round.roundNumber,
                              duelWinnerName: round.duelWinnerName || null,
                              dealerName: round.participants.find((p) => p.isDealer)?.name || 'Dealer',
                              curseLabel: round.level === 3 && round.curseCard ? describeCurse(round.curseCard)?.shortLabel : null,
                              level: game.level,
                              variant: activeVariant,
                              participants: round.participants.map((p) => ({
                                name: p.name,
                                isHero: p.isHero,
                                isDealer: p.isDealer,
                                folded: Boolean(p.folded),
                                totalsText: p.folded ? 'Folded' : formatTotals(p.hands, game.level, activeVariant),
                                handTotals: p.folded
                                  ? []
                                  : (p.hands || []).map((h) => {
                                      const ev = evaluateHand(h.cards, h.isSplit, game.level, activeVariant);
                                      return {
                                        total: ev.total,
                                        isBust: Boolean(ev.isBust),
                                        isBlackjack: Boolean(ev.isBlackjack),
                                        mult: h.isTripled ? 3 : (h.isDoubled || h.isFreeDoubled) ? 2 : 1,
                                      };
                                    }),
                                scoreBefore: p.scoreBefore,
                                scoreBeforeForfeit: p.scoreBeforeForfeit,
                                scoreAfter: p.scoreAfter,
                                deltaText: p.scoreDeltaText,
                                triggeredForfeit: p.triggeredForfeit,
                              })),
                            };
                            setModalBreakdownRound(latestRh);
                          }}
                          className="px-3.5 py-2.5 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap shadow-md flex items-center gap-1.5"
                          title="Open detailed scoring breakdown table for this round"
                        >
                          <TableProperties size={15} />
                          Breakdown
                        </button>
                        <button
                          type="button"
                          onClick={game?.endReason ? finishEndedGame : startNextRound}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                        >
                          {game?.endReason ? 'Final Standings' : 'Next Round'}
                        </button>
                      </div>
                    </div>
                  ) : isHeroDuelPreBounty ? (
                    <div className="space-y-2">
                      <div className="text-center text-xs text-amber-300 font-semibold">
                        Bounty Cash-In ({duelPreBountyCheck.tokens} Bounty Tokens) — Before the Junk Chain, spend 3 Tokens or save them:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-action="duel-erase"
                          disabled={!duelPreBountyCheck.canErase}
                          title={duelPreBountyCheck.canErase ? 'Spend 3 Bounty Tokens to subtract 3 Forfeit Points' : 'Requires at least 1 FP'}
                          onClick={() => handleDuelPreBounty('erase_past')}
                          className="flex-1 min-w-[140px] py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Erase the Past (-3 FP)
                        </button>
                        <button
                          type="button"
                          data-action="duel-shield"
                          disabled={!duelPreBountyCheck.canShield}
                          title="Spend 3 Bounty Tokens to score +0 instead of your next Bust or Loss this round"
                          onClick={() => handleDuelPreBounty('shield')}
                          className="flex-1 min-w-[140px] py-3 rounded-xl bg-cyan-700 hover:bg-cyan-600 disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          The Shield (+0 Next Loss/Bust)
                        </button>
                        <button
                          type="button"
                          data-action="duel-skip"
                          onClick={() => handleDuelPreBounty('skip')}
                          className="flex-1 min-w-[120px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-slate-200 font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Save Tokens
                        </button>
                      </div>
                    </div>
                  ) : isHeroOverridePause ? (
                    <div className="space-y-2">
                      <div className="text-center text-xs text-amber-300 font-semibold">
                        The Override Window ({heroOverrideCheck.tokens ?? duelPreBountyCheck.tokens ?? 3}+ Bounty Tokens · Opponent Actions: {duelOppParticipant?.duelAggressiveActions || 0}/2)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-action="duel-override"
                          onClick={handleDuelOverride}
                          className="flex-1 min-w-[160px] py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          The Override (3 Tokens — Redraw Opp)
                        </button>
                        <button
                          type="button"
                          data-action="duel-override-pass"
                          onClick={handleDismissOverridePause}
                          className="flex-1 min-w-[140px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-slate-200 font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Let {duelOppParticipant?.name || 'Opponent'} Act
                        </button>
                      </div>
                    </div>
                  ) : isHeroJunkTurn && isHeroPressStep ? (
                    <div className="space-y-2">
                      <div className="text-center text-xs text-fuchsia-200 font-semibold">
                        Press Choice ({heroParticipant?.isDealer ? 'D / Dealer · 1st card peeked' : '1st card peeked'}): Declare Press [P] to double Relative (+/-) modifiers before seeing Card{isT31 ? 's 2–3' : ' 2'} &amp; Junk, No Press [Space]{!heroParticipant?.isDealer ? ', or Fold [F]' : ''}.
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-action="press"
                          disabled={!heroPressCheck.ok}
                          title={heroPressCheck.ok ? 'Double all Relative (+/-) score modifiers this round' : heroPressCheck.reason}
                          onClick={() => handlePress(true)}
                          className="flex-1 min-w-[110px] py-3 rounded-xl bg-fuchsia-700/90 hover:bg-fuchsia-600 disabled:opacity-35 disabled:cursor-not-allowed border border-fuchsia-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Press [P]
                        </button>
                        <button
                          type="button"
                          data-action="no-press"
                          onClick={() => handlePress(false)}
                          className="flex-1 min-w-[120px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-slate-100 font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          No Press [Space]
                        </button>
                        {!heroParticipant?.isDealer && (
                          <button
                            type="button"
                            data-action="fold"
                            disabled={!heroFoldCheck.ok}
                            title={heroFoldCheck.ok ? 'Fold (0 score change, makes you Junk-Blind next round)' : heroFoldCheck.reason}
                            onClick={handleFold}
                            className="flex-1 min-w-[95px] py-3 rounded-xl bg-rose-700/90 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Fold [F]
                          </button>
                        )}
                      </div>
                      {!heroParticipant?.isDealer && !heroFoldCheck.ok && heroFoldCheck.reason && (
                        <div className="text-center text-[11px] text-slate-400">
                          Fold disabled: {heroFoldCheck.reason}
                        </div>
                      )}
                    </div>
                  ) : isHeroJunkTurn && heroHasBlackjack && !heroWaitingForUpcard ? (
                    <div className="text-center text-xs text-slate-300 font-semibold py-4">
                      Acting in the Junk Chain…
                    </div>
                  ) : isHeroJunkTurn ? (
                    heroWaitingForUpcard ? (() => {
                      const reqUp = seatExposureCount(round, heroParticipant);
                      const heroCards = heroParticipant?.hands?.[0]?.cards || [];
                      const curExposed = heroCards.filter((c) => c.faceUp).length;
                      const roleTag = heroParticipant?.isDealer ? 'D (Dealer)' : (getPositionRole(round, heroParticipant.seat) || 'Exposing seat');
                      return (
                        <div className="space-y-2">
                          <div className="text-center text-xs text-amber-300 font-semibold">
                            {round.level >= 2
                              ? reqUp > 1
                                ? `${roleTag} — choose Upcard ${curExposed + 1} of ${reqUp}:`
                                : `${roleTag} — choose which of your cards becomes your Upcard:`
                              : 'You are the Dealer — choose which of your cards becomes your Upcard:'}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={Boolean(heroCards[0]?.faceUp)}
                              onClick={() => handleJunkChoice(0)}
                              className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                            >
                              {heroCards[0]?.faceUp ? 'Card 1 (Exposed)' : 'Card 1 Upcard [1]'}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(heroCards[1]?.faceUp)}
                              onClick={() => handleJunkChoice(1)}
                              className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                            >
                              {heroCards[1]?.faceUp ? 'Card 2 (Exposed)' : 'Card 2 Upcard [2]'}
                            </button>
                            {isT31 && (
                              <button
                                type="button"
                                disabled={Boolean(heroCards[2]?.faceUp)}
                                onClick={() => handleJunkChoice(2)}
                                className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                              >
                                {heroCards[2]?.faceUp ? 'Card 3 (Exposed)' : 'Card 3 Upcard [3]'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })() : swapBothSelectingPair && round.level >= 2 && isT31 ? (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-purple-200 font-semibold">
                          Switch Both (A &amp; B) — choose which 2 cards to swap out (keep the 3rd):
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            data-action="switch-both-12"
                            onClick={() => handleJunkSwapBoth([0, 1])}
                            className="flex-1 min-w-[110px] py-3 rounded-xl bg-purple-700/80 hover:bg-purple-600 border border-purple-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap 1 &amp; 2 [1]
                          </button>
                          <button
                            type="button"
                            data-action="switch-both-13"
                            onClick={() => handleJunkSwapBoth([0, 2])}
                            className="flex-1 min-w-[110px] py-3 rounded-xl bg-purple-700/80 hover:bg-purple-600 border border-purple-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap 1 &amp; 3 [2]
                          </button>
                          <button
                            type="button"
                            data-action="switch-both-23"
                            onClick={() => handleJunkSwapBoth([1, 2])}
                            className="flex-1 min-w-[110px] py-3 rounded-xl bg-purple-700/80 hover:bg-purple-600 border border-purple-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap 2 &amp; 3 [3]
                          </button>
                          <button
                            type="button"
                            onClick={() => setSwapBothSelectingPair(false)}
                            className="flex-1 min-w-[100px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-slate-200 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Cancel [Space]
                          </button>
                        </div>
                      </div>
                    ) : round.level >= 2 && !heroParticipant?.isJunkBlind && heroInspectedList.length === 0 && (round.junkCards?.length || 0) >= 2 ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
                          <span>
                            {round.level === 3
                              ? 'Junk Chain — look at 1 Junk Card, Switch Both [B], or Pass:'
                              : 'Junk Chain — look at 1 Junk Card, Switch Both [B], Pass, or Fold:'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleInspectJunk(0)}
                            className="flex-1 min-w-[120px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Look at Junk A [1]
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInspectJunk(1)}
                            className="flex-1 min-w-[120px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-cyan-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Look at Junk B [2]
                          </button>
                          <button
                            type="button"
                            data-action="switch-both"
                            onClick={() => handleJunkSwapBoth()}
                            className="flex-1 min-w-[120px] py-3 rounded-xl bg-purple-700/80 hover:bg-purple-600 border border-purple-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Switch Both [B]
                          </button>
                          <button
                            type="button"
                            data-action="pass-junk"
                            onClick={handleJunkPass}
                            className="flex-1 min-w-[100px] py-3 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 border border-emerald-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Pass [Space]
                          </button>
                          {round.level < 3 && !heroParticipant?.isDealer && (
                            <button
                              type="button"
                              data-action="fold"
                              disabled={!heroFoldCheck.ok}
                              title={heroFoldCheck.ok ? 'Fold (0 score change, makes you Junk-Blind next round)' : heroFoldCheck.reason}
                              onClick={handleFold}
                              className="flex-1 min-w-[90px] py-3 rounded-xl bg-rose-700/90 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                            >
                              Fold [F]
                            </button>
                          )}
                        </div>
                        {round.level < 3 && !heroParticipant?.isDealer && !heroFoldCheck.ok && heroFoldCheck.reason && (
                          <div className="text-center text-[11px] text-slate-400">
                            Fold disabled: {heroFoldCheck.reason}
                          </div>
                        )}
                      </div>
                    ) : round.level >= 2 ? (() => {
                      const blind = Boolean(heroParticipant?.isJunkBlind);
                      const isAInspected = !blind && heroInspectedList.includes(0);
                      const isBInspected = !blind && heroInspectedList.includes(1);
                      const blindTooltip = blind
                        ? 'Junk-Blind: you folded last round, so you cannot inspect Junk Cards this turn.'
                        : 'Touch-Move rule: if you touch the junk card you chose not to look at, you are required to take it.';
                      const swapButtons = isT31
                        ? [
                            { slot: 0, junk: 0, label: 'A <-> 1 [1]', insp: isAInspected, action: 'swap-a-1' },
                            { slot: 1, junk: 0, label: 'A <-> 2 [2]', insp: isAInspected, action: 'swap-a-2' },
                            { slot: 2, junk: 0, label: 'A <-> 3 [3]', insp: isAInspected, action: 'swap-a-3' },
                            { slot: 0, junk: 1, label: 'B <-> 1 [4]', insp: isBInspected, action: 'swap-b-1' },
                            { slot: 1, junk: 1, label: 'B <-> 2 [5]', insp: isBInspected, action: 'swap-b-2' },
                            { slot: 2, junk: 1, label: 'B <-> 3 [6]', insp: isBInspected, action: 'swap-b-3' },
                          ]
                        : [
                            { slot: 0, junk: 0, label: 'A <-> 1 [1]', insp: isAInspected, action: 'swap-a-1' },
                            { slot: 1, junk: 0, label: 'A <-> 2 [2]', insp: isAInspected, action: 'swap-a-2' },
                            { slot: 0, junk: 1, label: 'B <-> 1 [3]', insp: isBInspected, action: 'swap-b-1' },
                            { slot: 1, junk: 1, label: 'B <-> 2 [4]', insp: isBInspected, action: 'swap-b-2' },
                          ];
                      return (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
                            <span>
                              {blind
                                ? round.level === 3
                                  ? 'Junk-Blind: Swap blindly, Switch Both [B], or Pass [Space]:'
                                  : 'Junk-Blind: Swap blindly, Switch Both [B], Pass [Space], or Fold [F]:'
                                : isAInspected && isBInspected
                                  ? `Both Junk Cards A & B revealed (${heroParticipant?.isDealer ? 'D' : getPositionRole(round, heroParticipant.seat)}): Choose action:`
                                  : `Inspected Junk ${isAInspected ? 'A' : 'B'} revealed. Choose action:`}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {swapButtons.map((btn) => (
                              <button
                                key={btn.action}
                                type="button"
                                data-action={btn.action}
                                onClick={() => handleJunkChoice(btn.slot, btn.junk)}
                                title={btn.insp ? undefined : blindTooltip}
                                className={`flex-1 min-w-[85px] py-2.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                                  btn.insp
                                    ? 'bg-[#222834] hover:bg-[#2d3545] border-slate-700/60 text-amber-300'
                                    : 'bg-[#2b2234] hover:bg-[#382d45] border-purple-700/60 text-purple-200'
                                }`}
                              >
                                {btn.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              data-action="switch-both"
                              onClick={() => handleJunkSwapBoth()}
                              className="flex-1 min-w-[105px] py-2.5 rounded-xl bg-purple-700/80 hover:bg-purple-600 border border-purple-500/50 text-white font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                            >
                              Switch Both [B]
                            </button>
                            <button
                              type="button"
                              data-action="pass-junk"
                              onClick={handleJunkPass}
                              className="flex-1 min-w-[85px] py-2.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 border border-emerald-500/50 text-white font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                            >
                              Pass [Space]
                            </button>
                            {round.level < 3 && !heroParticipant?.isDealer && (
                              <button
                                type="button"
                                data-action="fold"
                                disabled={!heroFoldCheck.ok}
                                title={heroFoldCheck.ok ? 'Fold (0 score change, makes you Junk-Blind next round)' : heroFoldCheck.reason}
                                onClick={handleFold}
                                className="flex-1 min-w-[80px] py-2.5 rounded-xl bg-rose-700/90 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-white font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                              >
                                Fold [F]
                              </button>
                            )}
                          </div>
                          {round.level < 3 && !heroParticipant?.isDealer && !heroFoldCheck.ok && heroFoldCheck.reason && (
                            <div className="text-center text-[11px] text-slate-400">
                              Fold disabled: {heroFoldCheck.reason}
                            </div>
                          )}
                        </div>
                      );
                    })() : (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-slate-300">
                          {heroParticipant?.isJunkBlind
                            ? `Junk-Blind: Swap blindly with Card [1], [2]${isT31 ? ', or [3]' : ''}, Pass [Space], or Fold [F]:`
                            : `Junk Chain — swap the Junk Card with Card [1], Card [2]${isT31 ? ', Card [3]' : ''}, Pass [Space], or Fold [F]:`}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            data-action="swap-1"
                            onClick={() => handleJunkChoice(0)}
                            className="flex-1 min-w-[105px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap Card 1 [1]
                          </button>
                          <button
                            type="button"
                            data-action="swap-2"
                            onClick={() => handleJunkChoice(1)}
                            className="flex-1 min-w-[105px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap Card 2 [2]
                          </button>
                          {isT31 && (
                            <button
                              type="button"
                              data-action="swap-3"
                              onClick={() => handleJunkChoice(2)}
                              className="flex-1 min-w-[105px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                            >
                              Swap Card 3 [3]
                            </button>
                          )}
                          <button
                            type="button"
                            data-action="pass-junk"
                            onClick={handleJunkPass}
                            className="flex-1 min-w-[95px] py-3 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 border border-emerald-500/50 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Pass [Space]
                          </button>
                          {!heroParticipant?.isDealer && (
                            <button
                              type="button"
                              data-action="fold"
                              disabled={!heroFoldCheck.ok}
                              title={heroFoldCheck.ok ? 'Fold (0 score change, makes you Junk-Blind next round)' : heroFoldCheck.reason}
                              onClick={handleFold}
                              className="flex-1 min-w-[85px] py-3 rounded-xl bg-rose-700/90 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/40 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                            >
                              Fold [F]
                            </button>
                          )}
                        </div>
                        {!heroParticipant?.isDealer && !heroFoldCheck.ok && heroFoldCheck.reason && (
                          <div className="text-center text-[11px] text-slate-400">
                            Fold disabled: {heroFoldCheck.reason}
                          </div>
                        )}
                      </div>
                    )
                  ) : isHeroPlayTurn && heroActiveHandIsBlackjack ? (
                    <div className="text-center text-xs text-slate-300 font-semibold py-4">
                      Standing pat…
                    </div>
                  ) : isHeroPlayTurn ? (
                    <div className="space-y-2">
                      {isHeroDealerTurn && round.level < 2 && (
                        <div className="text-center text-xs text-amber-300 font-semibold">
                          {heroDealerMustHit
                            ? (isT31 ? 'Dealer Turn (S27): You must Hit on 26 or lower.' : 'Dealer Turn (S17): You must Hit on 16 or lower.')
                            : (isT31 ? 'Dealer Turn (S27): You must Stand on Soft 27 or higher.' : 'Dealer Turn (S17): You must Stand on 17 or higher.')}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          data-action="hit"
                          disabled={isHeroDealerTurn && round.level < 2 && !heroDealerMustHit}
                          onClick={handleHit}
                          className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Hit (H)
                        </button>
                        <button
                          type="button"
                          data-action="stand"
                          disabled={isHeroDealerTurn && round.level < 2 && heroDealerMustHit}
                          onClick={handleStand}
                          className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700/60 text-slate-100 font-bold text-sm cursor-pointer whitespace-nowrap"
                        >
                          Stand (S)
                        </button>
                        {round.level >= 1 && (!isHeroDealerTurn || round.level >= 2) && (
                          <button
                            type="button"
                            data-action="split"
                            disabled={!heroCanSplit}
                            title={heroIsOverbookLabel
                              ? `Overbook (P): Split non-matching cards into ${isT31 ? 'three 3-card' : 'two 2-card'} hands for +1 penalty`
                              : isT31
                                ? 'Split (P): Split 3 equal-value cards into 3 hands, or any pair into 2 hands of 3 cards each'
                                : isFreebet
                                  ? heroIsTenPairSplit
                                    ? 'Split (P): 10-value pairs use a standard paid split'
                                    : 'Free Split (P): Non-10 pairs give a free 2nd hand (0 loss/bust)'
                                  : 'Split (P): Split equal-value pair (including different 10s) into two 2-card hands'}
                            onClick={handleSplit}
                            className={`flex-1 py-3 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap ${
                              heroIsFreeSplitLabel ? 'bg-violet-600 hover:bg-violet-500' : 'bg-amber-600 hover:bg-amber-500'
                            }`}
                          >
                            {heroIsOverbookLabel ? 'Overbook (P)' : heroIsFreeSplitLabel ? 'Free Split (P)' : 'Split (P)'}
                          </button>
                        )}
                        {round.level >= 2 && !isHeroDealerTurn && (
                          <button
                            type="button"
                            data-action="double"
                            disabled={!heroCanDouble}
                            title={isT31
                              ? 'Double Down (D): Deal 1 card — Win scores -2, Bust or Loss vs Dealer scores +2 (Loss if Dealer busted/tied stays +1; allowed after 0 or 1 hit)'
                              : isFreebet
                                ? 'Free Double (D): Deal 1 card — Win scores -2, Loss/Bust stays +1'
                                : 'Double Down (D): Deal 1 card — Win scores -2, Bust or Loss vs Dealer scores +2 (Loss if Dealer busted/tied stays +1)'}
                            onClick={handleDouble}
                            className={`flex-1 py-3 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap ${
                              isFreebet ? 'bg-violet-600 hover:bg-violet-500' : 'bg-cyan-600 hover:bg-cyan-500'
                            }`}
                          >
                            {isFreebet ? 'Free Double (D)' : 'Double (D)'}
                          </button>
                        )}
                        {isT31 && round.level >= 2 && (
                          <button
                            type="button"
                            data-action="triple"
                            disabled={!heroCanTriple}
                            title="Triple Down (T): Deal 2 cards — Win scores -3, Loss/Bust is shielded at +2 (0 hits only; no tripling after hit)"
                            onClick={handleTriple}
                            className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Triple (T)
                          </button>
                        )}
                        {isDuel && heroOverrideCheck.ok && (
                          <button
                            type="button"
                            data-action="duel-override"
                            title="Spend 3 Bounty Tokens to force your opponent to redraw a fresh 2-card hand (Opp aggressive actions < 2)"
                            onClick={handleDuelOverride}
                            className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Override (3T)
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-xs text-slate-400 py-4">
                      {activeActor
                        ? round?.phase === 'junk_chain'
                          ? (round.level === 3 && !activeActor.pressDone
                              ? `${activeActor.name} is deciding Press…`
                              : `${activeActor.name} is acting in the Junk Chain…`)
                          : round?.phase === 'dealer_turn'
                            ? `${activeActor.name} (Dealer) is playing…`
                            : `${activeActor.name} is acting…`
                        : 'Dealing…'}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <aside className="hidden lg:flex w-60 xl:w-72 shrink-0 flex-col gap-2 min-h-0">
              <div className="bg-[#151921] border border-slate-800 rounded-2xl p-3 shadow-xl">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">
                  Standings {game.level === 1 ? '· FP + Score sum' : game.level >= 2 ? '· FP first, then Score' : '· Lowest Score wins'}
                </div>
                <div className="space-y-1 text-xs">
                  {standings.map((s, idx) => (
                    <div key={s.seat} className={`flex items-center justify-between py-1 border-b border-slate-800/60 last:border-b-0 ${s.eliminated ? 'opacity-50' : ''}`}>
                      <span className="truncate text-slate-200 font-medium">
                        {idx + 1}. {s.name}
                        {s.seat === game.dealerSeat && !s.eliminated && <span className="ml-1 text-[9px] text-amber-300 font-bold">(D)</span>}
                        {s.eliminated && <span className="ml-1 text-[9px] text-rose-400 font-bold">OUT</span>}
                        {isDuel && <span className="ml-1 text-[9px] text-amber-300/90 font-semibold">· {s.bountyTokens || 0}T</span>}
                      </span>
                      <span className={`tabular-nums font-bold shrink-0 ml-2 ${game.level >= 2 && (s.activeFloor ?? STANDARD_FLOOR_L2) < STANDARD_FLOOR_L2 ? 'text-cyan-300' : 'text-emerald-300'}`}>
                        {game.level === 1
                          ? `${formatScore(s.finalScore)} (${s.fp || 0} FP · ${formatScore(s.score)})`
                          : game.level >= 2
                            ? `${s.fp || 0} FP · ${formatScore(s.score)}`
                            : formatScore(s.score)}
                      </span>
                    </div>
                  ))}
                </div>
                {isDuel && (
                  <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-amber-300 font-semibold">
                    <span>Center Bounty Pot</span>
                    <span className="tabular-nums">{round?.centerBountyTokens ?? game.centerBountyTokens ?? 0} / 5 Coins</span>
                  </div>
                )}
              </div>

              {game.level >= 1 && game.forfeits?.length > 0 && (
                <div className="bg-[#151921] border border-slate-800 rounded-2xl p-3 shadow-xl">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">
                    Forfeits{game.level === 3 && game.forfeitScoringMode === 'threshold_equal' ? ' · Threshold-Equal' : ''}
                  </div>
                  <div className="space-y-1 text-[11px]">
                    {game.forfeits.map((f, i) => (
                      <div key={i} className="flex items-center justify-between text-slate-300">
                        <span className="truncate">{f.label}</span>
                        <span className="tabular-nums text-rose-300 font-bold ml-2">
                          Score {f.threshold} ({game.level === 3 && game.forfeitScoringMode === 'threshold_equal' ? f.threshold : i + 1} FP)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-[#151921] border border-slate-800 rounded-2xl p-3 shadow-xl flex-1 min-h-0 flex flex-col">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Recent rounds</div>
                {roundHistory.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No rounds completed yet.</p>
                ) : (
                  <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
                    {roundHistory.slice(0, 12).map((rh) => (
                      <div key={rh.roundNumber} className="rounded-lg bg-[#19202b] border border-slate-800 px-2.5 py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                          <span className="font-semibold text-slate-300">Round {rh.roundNumber}</span>
                          <button
                            type="button"
                            onClick={() => setModalBreakdownRound(rh)}
                            className="px-1.5 py-0.5 rounded bg-[#242b38] hover:bg-[#2d3748] border border-slate-700/60 text-[9px] text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                            title="View scoring criteria breakdown table"
                          >
                            <TableProperties size={10} /> Breakdown
                          </button>
                        </div>
                        <div className="text-[11px] text-emerald-300 font-bold tabular-nums">
                          {rh.heroNetText || `Score ${formatScore(rh.heroScore)}`}
                        </div>
                        {rh.forfeits.length > 0 && (
                          <div className="text-[10px] text-rose-300 leading-snug">{rh.forfeits.join(', ')}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Round History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowHistory(false)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History size={16} className="text-emerald-400" />
                Round History ({roundHistory.length})
              </h3>
              <button type="button" onClick={() => setShowHistory(false)} className="text-xs text-slate-400 hover:text-white cursor-pointer">Close</button>
            </div>
            {roundHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No rounds completed yet.</p>
            ) : (
              <div className="space-y-3">
                {roundHistory.map((rh) => {
                  const isOpen = openBreakdownRound === rh.roundNumber;
                  return (
                    <div key={rh.roundNumber} className="rounded-xl bg-[#19202b] border border-slate-800 overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#141922] border-b border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">
                            Round {rh.roundNumber} · Dealer: {rh.dealerName}
                          </span>
                          {rh.curseLabel && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-500/30 text-purple-300 font-semibold">
                              Curse: {rh.curseLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {rh.forfeits?.length > 0 && (
                            <span className="text-[11px] font-semibold text-rose-300">{rh.forfeits.join(' · ')}</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setOpenBreakdownRound(isOpen ? null : rh.roundNumber)}
                            className="px-2 py-1 rounded-lg bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                            title="Toggle scoring criteria breakdown table"
                          >
                            <TableProperties size={12} />
                            {isOpen ? 'Hide Breakdown' : 'Breakdown'}
                          </button>
                        </div>
                      </div>

                      {/* Front view: only change in score and new score */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-2.5 bg-[#121620]">
                        {(rh.participants || []).map((p, idx) => {
                          const { text: changeText, colorClass: changeColor } = formatParticipantNetSummary(p, rh);
                          return (
                            <div key={idx} className="rounded bg-[#0d1016] px-2.5 py-1.5 flex items-center justify-between gap-2 border border-slate-800/60">
                              <span className="truncate text-slate-300 font-medium">
                                {p.name}
                                {p.isDealer && <span className="ml-1 text-[9px] text-amber-300 font-bold">(D)</span>}
                                {p.isHero && <span className="ml-1 text-[9px] text-emerald-400 font-semibold">(You)</span>}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                                <span className={`font-bold ${changeColor}`}>{changeText}</span>
                                <span className="text-slate-500 text-[10px]">→</span>
                                <span className="font-bold text-amber-300">Score {formatScore(p.scoreAfter)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Breakdown Table */}
                      {isOpen && (
                        <div className="p-3 border-t border-slate-800 bg-[#0b0e14]">
                          <RoundBreakdownTable round={rh} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Standalone Round Breakdown Modal (triggered from sidebar or table end) */}
      {modalBreakdownRound && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setModalBreakdownRound(null)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <TableProperties size={16} className="text-emerald-400" />
                  Round {modalBreakdownRound.roundNumber} Scoring Breakdown
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Dealer: {modalBreakdownRound.dealerName || 'Dealer'} · Level {modalBreakdownRound.level ?? game?.level}
                  {modalBreakdownRound.curseLabel && <span className="ml-2 text-purple-300 font-semibold">· Curse: {modalBreakdownRound.curseLabel}</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalBreakdownRound(null)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>

            <RoundBreakdownTable round={modalBreakdownRound} />
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowRules(false)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {activeVariant !== 'normal' ? `${VARIANT_META[activeVariant]?.label} · ` : ''}Level {game.level} Rules &amp; Shortcuts
              </h3>
              <button type="button" onClick={() => setShowRules(false)} className="text-xs text-slate-400 hover:text-white cursor-pointer">Close</button>
            </div>
            {isT31 && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3 text-xs text-emerald-100 space-y-1 leading-relaxed">
                <div className="font-bold text-emerald-300 uppercase tracking-wider text-[10px]">Torture 31 Overrides</div>
                <p><strong>Target 31 &amp; 3-Card Deal:</strong> Bust above 31. Start with 3 cards (Level 0 Dealer: 2 up, 1 down). <strong>Blackjack (A-10-10)</strong> is an <strong>Ace + any two 10-value cards (10, J, Q, or K)</strong>; any other 31 (such as A-A-9 or 4+-card 31) is a regular 31 and <strong>loses to a Blackjack</strong>.</p>
                <p><strong>S27 Dealer &amp; Splits:</strong> Dealer plays S27 in Levels 0–1. Standard Split allows <strong>any pair to split into two 3-card hands</strong> (Hand 1 keeps paired card #1 + 3rd card + 1 new card; Hand 2 keeps paired card #2 + 2 new cards), or <strong>3 equal-value cards to split into three 3-card hands</strong>. On any split or Overbook, <strong>Pair Splits only show the pair</strong> while <strong>3-of-a-Kind, Sextuple Splits, and Overbook show the full hand</strong>; the <strong>2nd and 3rd cards in each split hand are dealt face down</strong>, and <strong>all hits are face up</strong>. Winning both split hands scores <strong>Split Sweep (=-3)</strong>; winning all 3 hands scores <strong>Triple Split Sweep (=-4, Breakthrough)</strong>. Levels 2–3 feature <strong>Double Down (D)</strong> (+1 card; Win -2, Bust or Loss vs Dealer +2, Loss if Dealer busted/tied +1; allowed after 0 or 1 hit), <strong>Triple Down (T)</strong> (+2 cards; Win -3, Loss/Bust shielded at +2; 0 hits only; 6&times; win / 4&times; loss with Press), and mandatory <strong>Sextuple Splits</strong> (2 three-of-a-kinds or 3 pairs into 6 hands).</p>
                <p><strong>Junk &amp; Play Shortcuts:</strong> Swap with <strong>1–3</strong> in L1 (<strong>Space</strong>/<strong>D</strong> Pass, <strong>F</strong> Fold). In L2–3, 1-card seats first press <strong>1/2</strong> to inspect Junk A/B, then <strong>1–3</strong> = A&harr;1–3, <strong>4–6</strong> = B&harr;1–3, <strong>Switch Both [B]</strong> &rarr; <strong>1</strong> (1&amp;2), <strong>2</strong> (1&amp;3), or <strong>3</strong> (2&amp;3), <strong>Space</strong> Pass, <strong>F</strong> Fold; Upcard uses <strong>1–3</strong>. Standard Blackjack scoring applies (<strong>=-1</strong> in L0, <strong>=-2</strong> in L1, <strong>Sole BJ -3 / BJ -2 / Two+ BJs =-4</strong> in L2–3).</p>
              </div>
            )}
            {isFreebet && (
              <div className="rounded-xl border border-violet-500/40 bg-violet-950/25 p-3 text-xs text-violet-100 space-y-1 leading-relaxed">
                <div className="font-bold text-violet-300 uppercase tracking-wider text-[10px]">Torture Freebet Overrides (Levels 2–3 Only)</div>
                <p><strong>Free Splits (All Pairs Except Any 10s):</strong> Pairs from <strong>2-2 through 9-9 and A-A</strong> split for free—Hand 1 plays at normal stakes (<strong>Win -1</strong>, <strong>Loss/Bust +1</strong>), while Hand 2 is <strong>Free</strong> (<strong>Win -1</strong>, <strong>BJ -2/-3</strong>, <strong>Loss +0</strong>, <strong>Bust +0</strong>), so losing both hands scores <strong>+1</strong> total. Similar to casino Free Bet Blackjack, splitting any 10-value cards (including <strong>10-10, J-J, Q-Q, K-K, and mixed 10s like K-Q</strong>) is <strong>not free</strong> and requires a standard paid split. Winning both hands scores <strong>Split Sweep (=-3)</strong>.</p>
                <p><strong>Free Double Down (D):</strong> All doubles are free—winning scores <strong>-2</strong>, while losing or busting scores <strong>+1</strong> as normal (or <strong>Lose No-BJ Dealer +2</strong> if applicable).</p>
                <p><strong>Dealer 22 Push (+1):</strong> If and only if the Dealer busts on exact <strong>22</strong>, all non-busted, non-Blackjack player hands push and score <strong>+1</strong>. When the Dealer does not land on 22, middle pushes stay <strong>+0</strong>.</p>
              </div>
            )}
            {isDuel && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-100 space-y-1 leading-relaxed">
                <div className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">Torture Duel Overrides (2 Players · Levels 2–3 Only)</div>
                <p><strong>Heads-Up Setup &amp; Direct Scoring:</strong> Strictly <strong>CO vs BTN (Dealer)</strong>, rotating every round. BTN exposes 1 card (2 Junk reads); CO stays hidden (1 Junk read). Direct 1v1 scoring: <strong>Win -1</strong>, <strong>Loss +1</strong>, <strong>Push +0</strong>, <strong>Bust +1</strong> (all doubled when Pressed). There is <strong>no Dealer No-BJ Win (-2/+2)</strong>.</p>
                <p><strong>Bounty Tokens (5-Token Pot):</strong> Each hand winner claims <strong>1 Bounty Token</strong> from the center pot; winning <strong>3 rounds in a row</strong> grants <strong>+1 free Token</strong>. Spend <strong>3 Tokens</strong> before Junk Chain for <strong>Erase the Past (-3 FP)</strong> or <strong>The Shield (+0 next Bust/Loss)</strong>, or after Junk Chain before the opponent takes 2 aggressive actions (Hit/Split/Overbook/Double) for <strong>The Override</strong> (force redraw).</p>
                <p><strong>Level 3 Duel &amp; Sudden Death:</strong> Table Curses apply to both seats, and <strong>both CO and BTN</strong> can Overbook (+1), Press, and Quad Split. Being armed for <strong>4 rounds in a row</strong> auto-collects your highest reached forfeit&apos;s FP. Reaching <strong>10 Total FP</strong> ends the game immediately (lower FP wins; lower Score breaks ties).</p>
              </div>
            )}
            {game.level === 0 ? (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Goal &amp; Deck:</strong> Keep your score as low as possible while playing face-up hands alongside the <strong>{isT31 ? 'S27' : 'S17'} Dealer</strong> ({isT31 ? 'hits 26 or lower, stands on Soft 27+' : 'hits 16 or lower, stands on all 17s including Soft 17'}). A fresh 52-card deck shuffles every round.</p>
                <p><strong>Scoring:</strong> {isT31 ? 'Blackjack (A-10-10, beats any other 31)' : 'Blackjack (beats non-BJ 21)'} sets score to <strong>-1</strong> (unless tying the Dealer), <strong>Loss (+1)</strong> hits whoever holds the sole or tied <strong>lowest non-busted hand out of everyone (including the Dealer)</strong> when another surviving hand is higher, <strong>Bust</strong> adds <strong>+1</strong>, and all other surviving hands reset to <strong>0</strong>.</p>
                <p><strong>Shortcuts:</strong> <strong>H</strong> to Hit, <strong>S</strong> to Stand.</p>
              </div>
            ) : game.level === 1 ? (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Fresh Deck &amp; Junk Chain:</strong> Reshuffles a fresh 52-card deck every round (within-round reads only). On your Junk turn, view your cards and the Junk Card (unless Junk-Blind), then swap (<strong>[1]–[{isT31 ? '3' : '2'}]</strong>), Pass (<strong>Space</strong>/<strong>D</strong>), or Fold (<strong>F</strong>).</p>
                <p><strong>Fold &amp; Junk-Blind:</strong> Folding exits at <strong>0 change</strong> (bypasses scoring), leaves the Junk Card unchanged, and never reveals your cards. Folding makes you <strong>Junk-Blind</strong> for your next non-Dealer Junk turn (if you become Dealer next, Junk-Blind carries past your Dealer turn). You cannot fold with a negative score, as Dealer, or as the last active player.</p>
                <p><strong>Play &amp; Splits:</strong> Hit (<strong>H</strong>), Stand (<strong>S</strong>), or Split {isT31 ? 'any pair or 3 equal-value cards' : 'equal-value pairs'} (<strong>P</strong>). {isT31 ? 'Splitting shows your pair (or full hand for 3-of-a-kind), deals the 2nd and 3rd cards of each split face down, and deals all hits face up.' : 'When splitting, you must show all your cards face up; the 2nd card completing each split is face down, the 1st hit on each split is face down, and additional hits are face up.'} Busting a split only reveals that busted split hand. Winning both split hands awards <strong>Split Sweep (=-3)</strong>. Natural Blackjacks skip Junk Chain and play automatically. Dealer plays <strong>{isT31 ? 'S27' : 'S17'}</strong>.</p>
                <p><strong>Scoring (= first, then +/-):</strong> Blackjack <strong>=-2</strong>, Split Sweep <strong>=-3</strong>, Win (sole or tied highest non-busted hand) <strong>=-1 per win</strong>, Push <strong>=0</strong>, Loss (below highest and &le; every other participant&apos;s non-busted hands; your own lower split hand never shields another) <strong>+1</strong>, Bust <strong>+1</strong>.</p>
                <p><strong>Standings &amp; Forfeits:</strong> Ranked by lowest <strong>Current Score + FP</strong> sum (lower FP breaks ties). Crossing LFS arms a forfeit; returning to &le;0 triggers the highest forfeit tier crossed during that stretch and adds its FP (Tier 1 = 1 FP, Tier 2 = 2 FP, Tier 3 = 3 FP, added cumulatively).</p>
              </div>
            ) : game.level === 2 ? (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Fresh Deck &amp; Fold / Junk-Blind:</strong> Reshuffles a fresh 52-card deck every round. On your Junk turn, after viewing your cards and Junk Card (unless Junk-Blind), you may Fold (<strong>F</strong>) for 0 change, keeping your cards hidden and passing Junk unchanged. Folding makes you <strong>Junk-Blind</strong> for your next non-Dealer Junk turn (if you are Dealer next, Junk-Blind carries through to your following non-Dealer turn).</p>
                <p><strong>Positions &amp; Hand Exposure:</strong> Backward from Dealer (<strong>D / BTN</strong>): <strong>CO</strong> (2nd), <strong>HJ</strong> (3rd), <strong>LJ</strong> (4th), <strong>UTG</strong> (5th), <strong>-1 / -2 / -3</strong>. Exposing seats choose Card 1–{isT31 ? '3' : '2'} after their Junk action: {isT31 ? <><strong>2–4 max:</strong> BTN shows 2, CO shows 1; <strong>5–6 max:</strong> BTN shows 2, CO/HJ show 1; <strong>7–8 max:</strong> BTN/CO show 2, HJ/LJ show 1</> : <><strong>2–4 max:</strong> BTN shows 1; <strong>5–6 max:</strong> BTN/CO show 1; <strong>7–8 max:</strong> BTN/CO/HJ show 1</>}. All other seats keep starting cards secret.</p>
                <p><strong>Junk Chain Inspection:</strong> <strong>2–4 max:</strong> BTN sees both Junk Cards (2), others see 1; <strong>5–6 max:</strong> BTN &amp; CO see 2, others see 1; <strong>7–8 max:</strong> BTN, CO &amp; HJ see 2, others see 1. 1-card seats first press <strong>[1]</strong>/<strong>[2]</strong> to inspect A/B, then swap (<strong>{isT31 ? '[1–6]' : '[1–4]'}</strong>), <strong>Switch Both [B]</strong>, or <strong>Pass [Space]</strong>. Touch-Move: touching an uninspected card swaps blindly.</p>
                <p><strong>Play &amp; Splits:</strong> Hit (<strong>H</strong>), Stand (<strong>S</strong>), Split (<strong>P</strong>), Double Down (<strong>D</strong>, non-Dealer Players only{isT31 ? ', 0 or 1 hit' : ''}){isT31 ? ', Triple Down (T, 0 hits only)' : ''}. {isT31 ? 'On splits/Sextuple Splits, show the pair (Pair Split) or full hand (3-of-a-kind / Sextuple); 2nd and 3rd cards are face down and all hits are face up.' : 'On Split or Quad Split, show all your cards face up, deal the 2nd card face down, deal the 1st hit face down, and deal additional hits face up.'} Busting a split only reveals the split hand you busted on. Dealer has free play (Splits, Hit, Stand; Dealer cannot Double Down). {isT31 ? '2 three-of-a-kinds or 3 pairs triggers a mandatory 6-hand Sextuple Split' : '4 of a kind / 2 pairs triggers a mandatory 4-hand Quad Split'} vs Dealer. If the 4th card (6th in T31) busts a single hand but qualifies for Quad/Sextuple Split, <strong>Split Save</strong> triggers to cancel the bust penalty and split (hitting on an already-split hand cannot quad split). Cards are dealt in a horizontal line; evading a mandatory split incurs +1 bust, +2 penalty, and instant Junk-Blind.</p>
                <p><strong>Scoring (Abs = then Rel +/-):</strong> Two+ Blackjacks <strong>=-4 (Breakthrough)</strong>, Triple Split Sweep <strong>=-4 (Breakthrough)</strong>, Split Sweep <strong>=-3</strong>, Sole BJ <strong>-3</strong>, BJ <strong>-2</strong>, Push +0, Win (<strong>-1 / {isT31 ? '2× -2, 3× -3' : '2× -2'} / Dealer No-BJ -2</strong>), Loss (below highest &amp; &le; every other participant&apos;s live hands; own split hands never shield each other) / Bust (<strong>+1 / Double Bust or Loss vs Dealer +2, Double Loss if Dealer busted/tied +1 / Triple Loss &amp; Bust shielded at +2 / Lose No-BJ Dealer +2, even if Players busted</strong>).</p>
                <p><strong>Negative Floor Limit (-3) &amp; HFS:</strong> -3 limits how negative scores can go unless lowered by a Breakthrough. Reaching HFS immediately triggers the Highest Forfeit, adds its tier FP cumulatively, and resets your score to 0. Ranked by lowest <strong>FP</strong> first, then <strong>Score</strong>.</p>
              </div>
            ) : (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Level 3 — Presses, Overbooking &amp; Table Curses:</strong> Retains all Level 2 rules (2-Card Junk Chain, Positional Exposure, {isT31 ? 'Sextuple' : 'Quad'} Splits, Split Sweep, Negative Floor -3, Breakthroughs, HFS) plus three new layers.</p>
                <p><strong>The Table Curse:</strong> Flipped before dealing (shuffled back in). <strong>♠ Spades:</strong> Rank Penalty (+1 per matching rank held). <strong>♥ Hearts:</strong> Rank Bonus (-1 per matching rank held). <strong>♦ Diamonds:</strong> Suit Penalty (+1 per ♦ held). <strong>♣ Clubs:</strong> Pushing costs +1 instead of +0.</p>
                <p><strong>The Press ([P]):</strong> Turn order goes seat-by-seat (<strong>Press &rarr; Junk Chain</strong>). On your turn, peek Card 1 and declare <strong>Press [P]</strong>, <strong>No Press [Space]</strong>, or <strong>Fold [F]</strong> (if eligible) before seeing the rest of your hand or entering Junk Chain (Dealer <strong>D</strong> acts last). Doubles all Relative (+/-) modifiers (blocked at any negative score &lt; 0; Absolute =, Overbook +1, and Curses are not doubled; Double Bust / Loss vs Dealer doubles +2 &rarr; +4 and Double Loss if Dealer busted/tied doubles +1 &rarr; +2; Triple Loss/Bust doubles +2 &rarr; +4).</p>
                <p><strong>Overbooking (Overbook [P]):</strong> Non-Dealer Players can split {isT31 ? 'starting hands without matching cards' : 'unequal-value cards'} via <strong>Overbook (P)</strong> for a <strong>+1</strong> penalty ({isT31 ? 'matching pairs or 3 equal-value cards' : 'equal-value cards'}, including different 10s, use free <strong>Split (P)</strong>). {isT31 ? 'Show your full hand face up; 2nd and 3rd cards in each hand are face down and all hits are face up.' : 'You must show all your cards face up; the 2nd card is face down, 1st hit is face down, and additional hits are face up.'} Cannot manually resplit; only a forced {isT31 ? 'Sextuple' : 'Quad'} Split triggers past {isT31 ? '3' : '2'} hands. Overbook hands cannot claim Two Blackjacks (=-4) or Split Sweep (=-3). Split Save applies if a 4th card (6th in T31) busts a single hand but qualifies for Quad/Sextuple Split.</p>
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-[#19202b] text-slate-300">
                      <tr>
                        <th className="py-1.5 px-2">Category</th>
                        <th className="py-1.5 px-2">Modifier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      <tr><td className="py-1 px-2">Fold</td><td className="py-1 px-2 font-semibold text-slate-200">0 (bypasses scoring)</td></tr>
                      <tr><td className="py-1 px-2">Absolute (=)</td><td className="py-1 px-2 font-semibold text-amber-300">{isT31 ? 'Sextuple Split (=L-W / -5 / -7 / -8 / Freefall), Two+ BJs / Triple Split Sweep (=-4 Breakthrough), Split Sweep (=-3, non-Overbook)' : 'Quad Split (=L-W / -5 / -7 / -8 / Freefall), Two BJs (=-4 Breakthrough), Split Sweep (=-3, non-Overbook)'}</td></tr>
                      <tr><td className="py-1 px-2">Relative (+/-)</td><td className="py-1 px-2 font-semibold text-emerald-300">{isT31 ? 'Sole BJ -3, BJ -2, Dealer No-BJ Win -2, Win -1 (2× -2, 3× -3), Push +0, Bust +1 (2× +2, 3× +2), Loss +1 (2× vs Dealer +2, 2× if Dealer busted/tied +1, 3× +2), vs No-BJ D +2 (2× Players only)' : 'Sole BJ -3, BJ -2, Dealer No-BJ Win -2, Win -1 (2× -2), Push +0, Bust +1 (2× +2), Loss +1 (2× vs Dealer +2, 2× if Dealer busted/tied +1), vs No-BJ D +2 (2× Players only)'}</td></tr>
                      <tr><td className="py-1 px-2">Press</td><td className="py-1 px-2 font-semibold text-fuchsia-300">2× Relative (+/-) only (blocked at &lt; 0; Double Bust / Loss vs Dealer &rarr; +4, Double Loss if Dealer busted/tied &rarr; +2)</td></tr>
                      <tr><td className="py-1 px-2">Overbook</td><td className="py-1 px-2 font-semibold text-amber-300">+1 penalty (non-Dealer; ineligible for =-4 or =-3 sweeps)</td></tr>
                      <tr><td className="py-1 px-2">Table Curse</td><td className="py-1 px-2 font-semibold text-purple-300">♠ +1/rank, ♥ -1/rank, ♦ +1/♦, ♣ Push +1</td></tr>
                      <tr><td className="py-1 px-2">Floor &amp; FP</td><td className="py-1 px-2 font-semibold text-cyan-300">Clamp -3 / Temp Floor; HFS resets score to 0 &amp; awards Linear or Threshold-Equal FP</td></tr>
                    </tbody>
                  </table>
                </div>
                <p><strong>Standings:</strong> Ranked by lowest <strong>FP</strong> first, then lowest <strong>Score</strong>.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white">Settings</h3>
            <div>
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Deck colors</div>
              <div className="grid grid-cols-2 gap-2">
                {[2, 4].map((n) => (
                  <button key={n} type="button" onClick={() => setFourColor(n === 4)} className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${(n === 4) === fourColor ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200' : 'bg-[#19202b] border-slate-700 text-slate-300'}`}>
                    {n} color
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setShowSettings(false)} className="w-full py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] text-xs font-semibold cursor-pointer">Done</button>
          </div>
        </div>
      )}

      {/* End Game Modal */}
      {showEnd && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowEnd(false)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4 text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white">End or save game?</h3>
            <p className="text-xs text-slate-400">Save your progress to resume later from Home, or finish now to record final standings.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button type="button" onClick={() => setShowEnd(false)} className="flex-1 py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] text-xs font-semibold cursor-pointer">Keep playing</button>
              <button
                type="button"
                onClick={() => {
                  persistSession({ status: 'in_progress' });
                  setShowEnd(false);
                  navigate('/');
                }}
                className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white cursor-pointer"
              >
                Save &amp; Exit
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEnd(false);
                  setGameEnded(true);
                  persistSession({ status: 'complete', gameEnded: true });
                }}
                className="flex-1 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-xs font-black cursor-pointer"
              >
                Finish Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
