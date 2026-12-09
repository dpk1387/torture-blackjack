import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Check, History, LogOut, Plus, Save, Settings, Trash2, Trophy } from 'lucide-react';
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
  applyFoldDecision,
  applyJunkPass,
  applyJunkSwap,
  applyJunkSwapBoth,
  applyPlayerDouble,
  applyPlayerHit,
  applyPlayerSplit,
  applyPlayerStand,
  canDoubleDown,
  canFoldParticipant,
  canSplitHand,
  chooseActorUpcard,
  computeFinalStandings,
  createShuffledDeck,
  dealerMustHit,
  decideBotDealerAction,
  decideBotJunkAction,
  decideBotPlayAction,
  decideBotUpcardChoice,
  evaluateEndCondition,
  evaluateHand,
  getPositionRole,
  inspectJunkCard,
  nextDealerSeat,
  pickRandomDealerSeat,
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
    desc: 'Base game. Persistent 52-card deck, all player cards dealt face up. Compete strictly against the Dealer (Hit / Stand).',
    disabled: false,
  },
  {
    id: 1,
    label: 'Level 1',
    desc: 'Fresh deck per round, Junk Chain & Splits, Junk-Blind Fold. Peek/pass/swap Junk Card or Fold at your Junk turn, split pairs, table-wide scoring with Forfeits.',
    disabled: false,
  },
  {
    id: 2,
    label: 'Level 2',
    desc: 'Fresh deck per round, 2-Card Junk Chain (position-based 1 or 2-card inspection & exposure), Free-Play Dealer, Double Down, Quad Splits, Negative Floor Limit (-3) & Breakthroughs.',
    disabled: false,
  },
];

function CardChip({ card, fourColor = false, delay = 0, label = null }) {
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
  return (
    <span
      className="relative inline-flex items-center justify-center w-7 h-10 sm:w-8 sm:h-11 rounded-md bg-white border border-slate-300 shadow-sm text-xs sm:text-sm font-black leading-none select-none"
      style={{ animation: 'lcDealIn 200ms ease-out both', animationDelay: `${delay}ms` }}
    >
      <span className={color}>
        <span>{rankText}</span>
        <span className="suit-glyph">{SUIT_SYMBOL[card.suit] || card.suit}</span>
      </span>
      {label && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-900 border border-slate-600 text-[8px] font-bold text-amber-300 leading-tight">
          {label}
        </span>
      )}
    </span>
  );
}

function formatScore(val) {
  const n = Number(val) || 0;
  return n > 0 ? `+${n}` : String(n);
}

function shortenResult(deltaText, scoreAfter, scoreBefore, isFolded) {
  if (isFolded) return 'Folded (0)';
  if (!deltaText) return '—';
  let t = String(deltaText)
    .replace(/Lose No-BJ Dealer/g, 'Lose vs D')
    .replace(/Dealer No-BJ Win/g, 'D Win')
    .replace(/Quad Split /g, 'Quad ')
    .replace(/Blackjack/g, 'BJ')
    .replace(/Double Push/g, '2×Push');
  if (scoreBefore !== undefined && scoreAfter !== undefined) {
    const net = scoreAfter - scoreBefore;
    const netPrefix = net > 0 ? `+${net}` : `${net}`;
    if (t.length > 28) {
      return `${netPrefix} (${t.slice(0, 24)}…)`;
    }
  }
  return t;
}

function formatTotals(hands = [], level = 1) {
  return hands
    .map((h) => {
      const ev = evaluateHand(h.cards, h.isSplit, level);
      const prefix = h.isDoubled ? '2× ' : '';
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

const END_CONDITION_CHOICES = [
  { id: 'orbits', label: 'Orbits', hint: 'Default 3 orbits' },
  { id: 'rounds', label: 'Rounds', hint: 'Default 3× seats' },
  { id: 'forfeit_out', label: 'Forfeit-out', hint: 'Default 3 forfeits', requiresForfeits: true },
  { id: 'fp_out', label: 'FP-out', hint: 'Default 6 FP', requiresForfeits: true },
  { id: 'none', label: 'No Limit', hint: 'Play until Finish' },
];

const DEFAULT_SETUP = {
  sessionName: '',
  difficulty: 'medium',
  seats: 6,
  level: 0,
  forfeits: DEFAULT_FORFEITS,
  endConditionType: 'orbits',
  endRounds: '18',
  endRoundsCustom: false,
  endOrbits: '3',
  endForfeits: '3',
  endFp: '6',
};

export default function BotsMode() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessionId, setSessionId] = useState(null);
  const [createdAt, setCreatedAt] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [setup, setSetup] = useState(null);
  const [setupDraft, setSetupDraft] = useState(DEFAULT_SETUP);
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

  const sessionIdRef = useRef(null);
  const createdAtRef = useRef(null);
  const setupRef = useRef(null);
  const gameRef = useRef(null);
  const roundRef = useRef(null);
  const roundHistoryRef = useRef([]);
  const gameEndedRef = useRef(false);

  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { createdAtRef.current = createdAt; }, [createdAt]);
  useEffect(() => { setupRef.current = setup; }, [setup]);
  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { roundRef.current = round; }, [round]);
  useEffect(() => { roundHistoryRef.current = roundHistory; }, [roundHistory]);
  useEffect(() => { gameEndedRef.current = gameEnded; }, [gameEnded]);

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

    upsertBotsSession({
      id,
      sessionName: g.sessionName || s.sessionName || `Torture Blackjack · Level ${g.level}`,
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

    setSessionId(saved.id);
    setCreatedAt(saved.createdAt || Date.now());
    setSetup(saved.setup);
    setGame(saved.game);
    setRound(saved.round || null);
    setRoundHistory(Array.isArray(saved.roundHistory) ? saved.roundHistory : []);
    setGameEnded(saved.status === 'complete');
    setFlash(null);
  }, [searchParams]);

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
    const forfeitCheck = validateForfeits(draft.forfeits, draft.level);
    if (!forfeitCheck.ok) {
      setSetupError(forfeitCheck.error);
      return;
    }

    const seatCount = Math.min(8, Math.max(2, Number(draft.seats) || 6));
    const endType = draft.endConditionType || 'orbits';
    let endValue = null;
    if (endType !== 'none') {
      if ((endType === 'forfeit_out' || endType === 'fp_out') && (draft.level === 0 || forfeitCheck.parsed.length === 0)) {
        setSetupError('Forfeit-out and FP-out require Level 1 or Level 2 with at least 1 forfeit threshold.');
        return;
      }
      const rawVal = endType === 'rounds'
        ? draft.endRounds
        : endType === 'orbits'
          ? draft.endOrbits
          : endType === 'forfeit_out'
            ? draft.endForfeits
            : draft.endFp;
      const numVal = Number(String(rawVal ?? '').trim());
      if (!String(rawVal ?? '').trim() || !Number.isFinite(numVal) || !Number.isInteger(numVal) || numVal < 1) {
        const label = END_CONDITION_CHOICES.find((c) => c.id === endType)?.label || 'End condition';
        setSetupError(`${label} target must be a positive whole number (at least 1).`);
        return;
      }
      endValue = numVal;
    }
    const endCondition = { type: endType, value: endValue };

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
        activeFloor: draft.level === 2 ? STANDARD_FLOOR_L2 : 0,
        junkBlind: false,
        fp: 0,
        forfeitArmed: false,
        peakScore: 0,
        forfeitsDone: [],
      });
    }

    const firstDealer = pickRandomDealerSeat(seats);
    const initialDeck = createShuffledDeck();
    const firstRound = startRound({
      seats,
      dealerSeat: firstDealer,
      roundNumber: 1,
      level: draft.level,
      deck: initialDeck,
    });

    const g = {
      sessionName: (draft.sessionName || '').trim(),
      difficulty: draft.difficulty,
      level: draft.level,
      forfeits: forfeitCheck.parsed,
      endCondition,
      endReason: null,
      seats,
      dealerSeat: firstDealer,
      roundNumber: 1,
      deck: firstRound.deck,
    };

    const nextId = `tb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = Date.now();
    const resolvedSetup = { ...draft, forfeits: forfeitCheck.parsed, endCondition };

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
    const { round: settled, nextSeats } = settleRound(finishedRound, g.seats, g.forfeits);
    const endCheck = evaluateEndCondition(g.endCondition, {
      roundNumber: settled.roundNumber,
      seats: nextSeats,
    });
    const nextGame = {
      ...g,
      seats: nextSeats,
      deck: settled.deck,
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
      dealerName: dealerP?.name || '',
      heroOutcome: heroP?.scoreDeltaText || '',
      heroScore: heroP?.scoreAfter ?? 0,
      forfeits: forfeitsThisRound,
      participants: settled.participants.map((p) => ({
        name: p.name,
        isHero: p.isHero,
        isDealer: p.isDealer,
        totalsText: p.folded ? 'Folded' : formatTotals(p.hands, g.level),
        scoreBefore: p.scoreBefore,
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
    });
    const nextGame = { ...g, dealerSeat: nextDealer, roundNumber: nextRoundNum, deck: nextR.deck };
    setGame(nextGame);
    setRound(nextR);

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

  // Bot turn automation (Junk Chain with integrated Fold step, Player Turns, Dealer Turn)
  useEffect(() => {
    if (!round || !game || gameEnded || round.phase === 'round_over') return undefined;

    if (round.phase === 'junk_chain') {
      const actor = round.participants[round.junkTurnIndex];
      if (!actor) return undefined;

      // If actor holds natural Blackjack, skip junk chain at the same speed as bots
      // (unless actor is currently waiting to choose their Upcard)
      const waitingOnActorUpcard = actorNeedsUpcardChoice(round, actor);
      const actorHand0 = actor.hands[0];
      const actorEval = actorHand0 ? evaluateHand(actorHand0.cards, false, round.level) : null;
      if (actorEval?.isBlackjack && !waitingOnActorUpcard) {
        const t = setTimeout(() => {
          setRound((curr) => (curr ? applyBlackjackJunkSkip(curr) : curr));
        }, thinkDelay());
        return () => clearTimeout(t);
      }

      if (actor.isHero) return undefined;

      const t = setTimeout(() => {
        // Universal upcard choice (Level 1 Dealer before Junk; Level 2 any exposing seat after Junk)
        if (actorNeedsUpcardChoice(round, actor)) {
          const upIdx = decideBotUpcardChoice(actor, game.difficulty);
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
            return applyJunkSwapBoth(curr);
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
      if (!actor) return undefined;

      // If actor holds natural Blackjack, stand pat at the same speed as bots
      const curHand = actor.hands[actor.activeHandIndex];
      const curEval = curHand ? evaluateHand(curHand.cards, curHand.isSplit, round.level) : null;
      if (curEval?.isBlackjack) {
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
      if (!dealer) return undefined;
      if (dealer.isHero) {
        const dEval0 = evaluateHand(dealer.hands[0].cards, false, round.level);
        if (round.level < 2) {
          if (dEval0.isBust || dEval0.isBlackjack) {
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
  }, [round, game, gameEnded, finalizeRound]);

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
  const heroHasBlackjack = Boolean(
    heroParticipant &&
    heroParticipant.hands[0] &&
    evaluateHand(heroParticipant.hands[0].cards, false, round?.level || 0).isBlackjack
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
    evaluateHand(heroActiveHand.cards, heroActiveHand.isSplit, round?.level || 0).isBlackjack
  );
  const isHeroDealerTurn = Boolean(round && round.phase === 'dealer_turn' && round.participants[round.turnIndex]?.isHero);
  const heroCanSplit = Boolean(
    round &&
    (round.phase === 'player_turns' || (round.phase === 'dealer_turn' && round.level >= 2)) &&
    isHeroPlayTurn &&
    canSplitHand(heroParticipant, round.level)
  );
  const heroCanDouble = Boolean(
    round &&
    round.level >= 2 &&
    (round.phase === 'player_turns' || round.phase === 'dealer_turn') &&
    isHeroPlayTurn &&
    canDoubleDown(heroParticipant, round.level)
  );
  const heroDealerMustHit = Boolean(
    isHeroDealerTurn && round.level < 2 && heroParticipant && dealerMustHit(heroParticipant.hands[0].cards, round.level)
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

  const handleFold = useCallback(() => {
    if (!round || !isHeroJunkTurn || heroWaitingForUpcard || !heroFoldCheck.ok) return;
    setRound((curr) => (curr ? applyFoldDecision(curr) : curr));
  }, [round, isHeroJunkTurn, heroWaitingForUpcard, heroFoldCheck.ok]);

  const handleInspectJunk = useCallback((junkIndex) => {
    if (!round || !isHeroJunkTurn || round.level !== 2) return;
    setRound((curr) => (curr ? inspectJunkCard(curr, junkIndex) : curr));
  }, [round, isHeroJunkTurn]);

  const handleJunkSwapBoth = useCallback(() => {
    if (!round || !isHeroJunkTurn || round.level !== 2) return;
    setRound((curr) => (curr ? applyJunkSwapBoth(curr) : curr));
  }, [round, isHeroJunkTurn]);

  const handleJunkChoice = useCallback((slotIndex, explicitJunkIndex = null) => {
    if (!round || !isHeroJunkTurn) return;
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
    if (actorNeedsUpcardChoice(round, heroParticipant)) return;
    setRound((curr) => (curr ? applyJunkPass(curr) : curr));
  }, [round, isHeroJunkTurn, heroParticipant]);

  // Keyboard shortcuts:
  // Level 0: H = Hit, S = Stand
  // Level 1: Junk Chain: 1 = Swap 1st, 2 = Swap 2nd, Space = Pass, F = Fold; Play: H/S/P
  // Level 2: Junk Chain: 1/2 = Look at A/B (for 1-card readers), then 1: A<->1, 2: A<->2, 3: B<->1, 4: B<->2, B: Switch Both, Space: Pass, F: Fold; Play: H/S/P/D
  useEffect(() => {
    const onKey = (e) => {
      if (!round || gameEnded || e.ctrlKey || e.metaKey || e.altKey) return;
      if (showSettings || showHistory || showRules || showEnd) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();

      if (round.phase === 'junk_chain' && isHeroJunkTurn) {
        if (heroHasBlackjack && !heroWaitingForUpcard) return;

        if (heroWaitingForUpcard) {
          if (key === '1') {
            e.preventDefault();
            handleJunkChoice(0);
          } else if (key === '2') {
            e.preventDefault();
            handleJunkChoice(1);
          }
          return;
        }

        if (key === 'f' && heroFoldCheck.ok) {
          e.preventDefault();
          handleFold();
          return;
        }

        if (round.level === 2) {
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
    gameEnded,
    showSettings,
    showHistory,
    showRules,
    showEnd,
    heroFoldCheck.ok,
    heroHasBlackjack,
    heroWaitingForUpcard,
    heroInspectedList,
    heroActiveHandIsBlackjack,
    isHeroJunkTurn,
    isHeroPlayTurn,
    heroCanSplit,
    heroCanDouble,
    heroParticipant?.isDealer,
    heroParticipant?.isJunkBlind,
    handleFold,
    handleInspectJunk,
    handleJunkSwapBoth,
    handleJunkChoice,
    handleJunkPass,
    handleHit,
    handleStand,
    handleSplit,
    handleDouble,
    startNextRound,
  ]);

  const standings = useMemo(() => {
    if (!game) return [];
    return computeFinalStandings(game.seats, game.level);
  }, [game]);

  // ---------------- SETUP SCREEN ----------------
  if (!setup) {
    const isLevel0 = setupDraft.level === 0;
    return (
      <div className="min-h-screen bg-[#121417] text-white p-4 sm:p-6">
        <div className="w-full max-w-xl lg:max-w-4xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white">Play Bots</h1>
              <p className="text-xs text-slate-400 mt-1">
                Play Torture Blackjack against AI opponents. Lower scores win.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-3 py-2 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-xs font-medium cursor-pointer"
            >
              Back to Home
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Session name (optional)</div>
              <input
                type="text"
                value={setupDraft.sessionName || ''}
                onChange={(e) => setSetupDraft((s) => ({ ...s, sessionName: e.target.value }))}
                placeholder="e.g. Friday Night Torture Blackjack"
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
                Seats ({setupDraft.seats === 2 ? 'Heads-up' : `${setupDraft.seats}-max`})
              </div>
              <input
                type="range"
                min={2}
                max={8}
                value={Math.min(8, setupDraft.seats)}
                onChange={(e) => {
                  const nextSeats = Math.min(8, Math.max(2, Number(e.target.value)));
                  setSetupDraft((s) => ({
                    ...s,
                    seats: nextSeats,
                    endRounds: s.endRoundsCustom ? s.endRounds : String(nextSeats * 3),
                  }));
                }}
                className="w-full accent-emerald-500 mt-2"
              />
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>2 Players</span><span>8 Players</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Dealer button starts on a random seat and rotates clockwise each round.
              </p>
            </div>

            <div className="bg-[#151921] border border-slate-800 rounded-2xl p-4 shadow-xl sm:col-span-2">
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Level</div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {LEVELS.map((lvl) => {
                  const active = setupDraft.level === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={lvl.disabled}
                      onClick={() => {
                        if (lvl.disabled) return;
                        setSetupError(null);
                        setSetupDraft((s) => ({
                          ...s,
                          level: lvl.id,
                          endConditionType:
                            lvl.id === 0 && (s.endConditionType === 'forfeit_out' || s.endConditionType === 'fp_out')
                              ? 'orbits'
                              : s.endConditionType,
                        }));
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        lvl.disabled
                          ? 'bg-[#12161d] border-slate-800/80 text-slate-500 opacity-55 cursor-not-allowed'
                          : active
                            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-100 cursor-pointer'
                            : 'bg-[#1d2430] border-slate-700/60 text-slate-200 hover:bg-[#283244] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold">{lvl.label}</span>
                        {lvl.disabled && (
                          <span className="text-[10px] font-semibold text-slate-500">Disabled</span>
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
                      ? 'Disabled in Level 0. Switch to Level 1 or Level 2 to configure forfeit thresholds.'
                      : setupDraft.level === 2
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

              {setupDraft.forfeits.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">No forfeits configured.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5 mt-2">
                  {setupDraft.forfeits.map((f, idx) => (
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
                  ))}
                </div>
              )}
            </div>

            {/* End Condition */}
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

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {END_CONDITION_CHOICES.map((opt) => {
                  const disabled = Boolean(opt.requiresForfeits && isLevel0);
                  const active = (setupDraft.endConditionType || 'orbits') === opt.id;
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
                        {disabled ? 'Level 1–2 only' : (opt.id === 'rounds' ? `Default ${setupDraft.seats * 3}` : opt.hint)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {setupDraft.endConditionType && setupDraft.endConditionType !== 'none' && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#19202b] border border-slate-700/70 p-3">
                  <label className="text-xs font-semibold text-slate-200 shrink-0" htmlFor="end-condition-value">
                    {setupDraft.endConditionType === 'rounds'
                      ? 'Exact # of rounds:'
                      : setupDraft.endConditionType === 'orbits'
                        ? 'Number of orbits:'
                        : setupDraft.endConditionType === 'forfeit_out'
                          ? 'Forfeits to end game:'
                          : 'FP target to end game:'}
                  </label>
                  <input
                    id="end-condition-value"
                    type="number"
                    min={1}
                    step={1}
                    value={
                      setupDraft.endConditionType === 'rounds'
                        ? setupDraft.endRounds
                        : setupDraft.endConditionType === 'orbits'
                          ? setupDraft.endOrbits
                          : setupDraft.endConditionType === 'forfeit_out'
                            ? setupDraft.endForfeits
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
                        return { ...s, endFp: val };
                      });
                    }}
                    className="w-24 bg-[#0e1219] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs tabular-nums text-white focus:outline-none focus:border-emerald-500"
                  />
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
                </div>
              )}
            </div>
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
              {setup.sessionName ? `${setup.sessionName} · ` : ''}Torture Blackjack · {BOT_DIFFICULTIES.find((d) => d.id === setup.difficulty)?.label}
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
                      : `Round ${game.roundNumber}`}
            </span>
            <span className="text-xs tabular-nums text-slate-400">Deck {round?.deck?.length ?? 52}/52</span>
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
                  : game.level === 2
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
                      </td>
                      {game.level >= 1 && <td className="py-2 px-3 text-right tabular-nums text-amber-300 font-bold">{s.fp || 0}</td>}
                      <td className="py-2 px-3 text-right tabular-nums text-slate-200">{formatScore(s.score)}</td>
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
                  setSearchParams({}, { replace: true });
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
                    Level {game.level} · Round {round?.roundNumber || 1}
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-white max-w-[260px]">
                    {round?.phase === 'junk_chain'
                      ? 'Junk Chain'
                      : round?.phase === 'player_turns'
                        ? 'Player Turns'
                        : round?.phase === 'dealer_turn'
                          ? 'Dealer Turn'
                          : 'Round Complete'}
                  </div>

                  {round?.phase === 'junk_chain' && round.level === 2 && round.junkCards?.length > 0 && (
                    <div className="flex flex-col items-center gap-1 mt-1">
                      <div className="flex items-center gap-2">
                        {round.junkCards.map((jc, jIdx) => {
                          const canSeeJunk = Boolean(isHeroJunkTurn && !heroWaitingForUpcard && !heroHasBlackjack);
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
                        {(!isHeroJunkTurn || heroWaitingForUpcard || heroHasBlackjack)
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

                  {round?.phase === 'junk_chain' && round.level !== 2 && round.junkCard && (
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
                    p.isHero && round?.level >= 1 && !p.isDealer && round?.phase === 'junk_chain' && round.junkTurnIndex < heroJunkIndex
                  );
                  const roleLabel = game.level >= 1 ? getPositionRole(round, p.seat) : null;
                  const mustExposeL2 = game.level === 2 && seatMustShowUpcard(round, p);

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
                                    ? (round?.level === 0
                                        ? true
                                        : (round?.phase === 'junk_chain'
                                            ? (round.junkTurnIndex >= heroJunkIndex ? true : cIdx === 0)
                                            : true))
                                    : c.faceUp;
                                  const showSlotLabel =
                                    p.isHero &&
                                    isHeroJunkTurn &&
                                    round?.phase === 'junk_chain' &&
                                    hIdx === 0 &&
                                    cIdx < 2
                                      ? `[${cIdx + 1}]`
                                      : null;
                                  return (
                                    <CardChip
                                      key={`${hIdx}-${cIdx}-${c.rank}${c.suit}`}
                                      card={{ ...c, faceUp: effectiveFaceUp }}
                                      fourColor={fourColor}
                                      delay={cIdx * 60}
                                      label={showSlotLabel}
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
                                title={game.level === 2 ? 'Dealer Button (BTN)' : 'Dealer'}
                              >
                                D
                              </span>
                            )}
                            {!p.isDealer && game.level === 2 && roleLabel && (
                              <span
                                className={`text-[8px] px-1 rounded font-bold leading-tight shrink-0 ${
                                  mustExposeL2
                                    ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                                    : 'bg-slate-800 border border-slate-600/60 text-slate-300'
                                }`}
                                title={mustExposeL2 ? `${roleLabel}: Exposes 1 upcard` : `${roleLabel}: Secret hole cards`}
                              >
                                {roleLabel}
                              </span>
                            )}
                            <span className="text-[10px] font-bold text-white truncate">{p.name}</span>
                            {p.hasQuadSplit && (
                              <span className="text-[8px] px-1 rounded bg-purple-600/80 text-white font-black leading-tight shrink-0">Q</span>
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
                                {p.folded ? 'Folded (Hidden)' : `Total: ${formatTotals(p.hands, game.level)}`}
                              </div>
                              <div className="text-amber-300 font-semibold truncate" title={p.scoreDeltaText}>
                                {shortenResult(p.scoreDeltaText, p.scoreAfter, p.scoreBefore, p.folded)}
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
                                  {formatTotals(p.hands, game.level)}
                                </span>
                              ) : (
                                <span className="text-slate-400 tabular-nums truncate">
                                  {p.hands.some((h) => h.status === 'bust')
                                    ? (p.hands.length === 1
                                        ? 'Bust'
                                        : p.hands.map((h) => {
                                            if (h.status === 'bust') return 'Bust';
                                            if (visibleAllCards(h)) return evaluateHand(h.cards, h.isSplit, game.level).total;
                                            const vis = h.cards.filter((c) => c.faceUp);
                                            return vis.length ? `${evaluateHand(vis, h.isSplit, game.level).total}+?` : '?';
                                          }).join(' / '))
                                    : p.hands.some((h) => h.cards.some((c) => c.faceUp))
                                      ? `Up: ${p.hands.map((h) => {
                                          const vis = h.cards.filter((c) => c.faceUp);
                                          return vis.length ? evaluateHand(vis, h.isSplit, game.level).total : '?';
                                        }).join(' / ')}`
                                      : (game.level === 2 && !mustExposeL2 && round?.phase !== 'junk_chain' ? 'Secret' : '')}
                                </span>
                              )}
                            </div>
                          )}

                          {game.level >= 1 && !p.isDealer && p.isJunkBlind && round?.phase !== 'round_over' && (
                            <div className="text-[8px] font-bold text-amber-400 leading-tight">
                              JUNK-BLIND
                            </div>
                          )}

                          {game.level === 2 && (seatRecord?.activeFloor ?? STANDARD_FLOOR_L2) < STANDARD_FLOOR_L2 && (
                            <div className="text-[8px] font-bold text-cyan-300 leading-tight">
                              FLOOR {seatRecord.activeFloor}
                            </div>
                          )}

                          {seatRecord?.forfeitArmed && (
                            <div className="text-[8px] font-bold text-rose-400 leading-tight">FORFEIT ARMED</div>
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
                          Round {round.roundNumber} Complete · You: {shortenResult(heroParticipant?.scoreDeltaText, heroParticipant?.scoreAfter, heroParticipant?.scoreBefore, heroParticipant?.folded)} (Score {formatScore(heroParticipant?.scoreAfter)})
                        </div>
                        {triggeredForfeitsNow.length > 0 && (
                          <div className="text-xs text-rose-300 mt-0.5 font-semibold">
                            Forfeit Triggered: {triggeredForfeitsNow.map((p) => `${p.name} (${p.triggeredForfeit.label}, +${p.triggeredForfeit.fpAwarded} FP)`).join(' · ')}
                          </div>
                        )}
                        {game?.endReason && (
                          <div className="text-xs text-emerald-300 mt-0.5 font-bold">
                            End Condition Reached: {game.endReason}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={game?.endReason ? finishEndedGame : startNextRound}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                      >
                        {game?.endReason ? 'Final Standings' : 'Next Round'}
                      </button>
                    </div>
                  ) : isHeroJunkTurn && heroHasBlackjack && !heroWaitingForUpcard ? (
                    <div className="text-center text-xs text-emerald-300 font-semibold py-4">
                      You have Blackjack — skipping Junk Chain…
                    </div>
                  ) : isHeroJunkTurn ? (
                    heroWaitingForUpcard ? (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-amber-300 font-semibold">
                          {round.level === 2
                            ? `${heroParticipant?.isDealer ? 'D (Dealer)' : (getPositionRole(round, heroParticipant.seat) || 'Exposing seat')} — choose which of your cards becomes your Upcard:`
                            : 'You are the Dealer — choose which of your cards becomes your Upcard:'}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleJunkChoice(0)}
                            className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Card 1 Upcard [1]
                          </button>
                          <button
                            type="button"
                            onClick={() => handleJunkChoice(1)}
                            className="flex-1 py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-emerald-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Card 2 Upcard [2]
                          </button>
                        </div>
                      </div>
                    ) : round.level === 2 && !heroParticipant?.isJunkBlind && heroInspectedList.length === 0 && (round.junkCards?.length || 0) >= 2 ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
                          <span>Junk Chain — look at 1 Junk Card, Switch Both [B], Pass, or Fold:</span>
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
                            onClick={handleJunkSwapBoth}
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
                          {!heroParticipant?.isDealer && (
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
                      </div>
                    ) : round.level === 2 ? (() => {
                      const blind = Boolean(heroParticipant?.isJunkBlind);
                      const isAInspected = !blind && heroInspectedList.includes(0);
                      const isBInspected = !blind && heroInspectedList.includes(1);
                      const blindTooltip = blind
                        ? 'Junk-Blind: you folded last round, so you cannot inspect Junk Cards this turn.'
                        : 'Touch-Move rule: if you touch the junk card you chose not to look at, you are required to take it.';
                      return (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
                            <span>
                              {blind
                                ? 'Junk-Blind: Swap blindly, Switch Both [B], Pass [Space], or Fold [F]:'
                                : isAInspected && isBInspected
                                  ? `Both Junk Cards A & B revealed (${heroParticipant?.isDealer ? 'D' : getPositionRole(round, heroParticipant.seat)}): Choose action:`
                                  : `Inspected Junk ${isAInspected ? 'A' : 'B'} revealed. Choose action:`}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              data-action="swap-a-1"
                              onClick={() => handleJunkChoice(0, 0)}
                              title={isAInspected ? undefined : blindTooltip}
                              className={`flex-1 min-w-[95px] py-2.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                                isAInspected
                                  ? 'bg-[#222834] hover:bg-[#2d3545] border-slate-700/60 text-amber-300'
                                  : 'bg-[#2b2234] hover:bg-[#382d45] border-purple-700/60 text-purple-200'
                              }`}
                            >
                              {'A <-> 1 [1]'}
                            </button>
                            <button
                              type="button"
                              data-action="swap-a-2"
                              onClick={() => handleJunkChoice(1, 0)}
                              title={isAInspected ? undefined : blindTooltip}
                              className={`flex-1 min-w-[95px] py-2.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                                isAInspected
                                  ? 'bg-[#222834] hover:bg-[#2d3545] border-slate-700/60 text-amber-300'
                                  : 'bg-[#2b2234] hover:bg-[#382d45] border-purple-700/60 text-purple-200'
                              }`}
                            >
                              {'A <-> 2 [2]'}
                            </button>
                            <button
                              type="button"
                              data-action="swap-b-1"
                              onClick={() => handleJunkChoice(0, 1)}
                              title={isBInspected ? undefined : blindTooltip}
                              className={`flex-1 min-w-[95px] py-2.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                                isBInspected
                                  ? 'bg-[#222834] hover:bg-[#2d3545] border-slate-700/60 text-amber-300'
                                  : 'bg-[#2b2234] hover:bg-[#382d45] border-purple-700/60 text-purple-200'
                              }`}
                            >
                              {'B <-> 1 [3]'}
                            </button>
                            <button
                              type="button"
                              data-action="swap-b-2"
                              onClick={() => handleJunkChoice(1, 1)}
                              title={isBInspected ? undefined : blindTooltip}
                              className={`flex-1 min-w-[95px] py-2.5 rounded-xl border font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap ${
                                isBInspected
                                  ? 'bg-[#222834] hover:bg-[#2d3545] border-slate-700/60 text-amber-300'
                                  : 'bg-[#2b2234] hover:bg-[#382d45] border-purple-700/60 text-purple-200'
                              }`}
                            >
                              {'B <-> 2 [4]'}
                            </button>
                            <button
                              type="button"
                              data-action="switch-both"
                              onClick={handleJunkSwapBoth}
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
                            {!heroParticipant?.isDealer && (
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
                        </div>
                      );
                    })() : (
                      <div className="space-y-2">
                        <div className="text-center text-xs text-slate-300">
                          {heroParticipant?.isJunkBlind
                            ? 'Junk-Blind: Swap blindly with Card [1] or [2], Pass [Space], or Fold [F]:'
                            : 'Junk Chain — swap the Junk Card with Card [1], Card [2], Pass [Space], or Fold [F]:'}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            data-action="swap-1"
                            onClick={() => handleJunkChoice(0)}
                            className="flex-1 min-w-[110px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap Card 1 [1]
                          </button>
                          <button
                            type="button"
                            data-action="swap-2"
                            onClick={() => handleJunkChoice(1)}
                            className="flex-1 min-w-[110px] py-3 rounded-xl bg-[#222834] hover:bg-[#2d3545] border border-slate-700/60 text-amber-300 font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Swap Card 2 [2]
                          </button>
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
                      </div>
                    )
                  ) : isHeroPlayTurn && heroActiveHandIsBlackjack ? (
                    <div className="text-center text-xs text-emerald-300 font-semibold py-4">
                      You have Blackjack — skipping action…
                    </div>
                  ) : isHeroPlayTurn ? (
                    <div className="space-y-2">
                      {isHeroDealerTurn && round.level < 2 && (
                        <div className="text-center text-xs text-amber-300 font-semibold">
                          {heroDealerMustHit
                            ? 'Dealer Turn (H17): You must Hit on 16 or Soft 17.'
                            : 'Dealer Turn (H17): You must Stand on Hard 17 or higher.'}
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
                            onClick={handleSplit}
                            className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Split (P)
                          </button>
                        )}
                        {round.level >= 2 && (
                          <button
                            type="button"
                            data-action="double"
                            disabled={!heroCanDouble}
                            onClick={handleDouble}
                            className="flex-1 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-35 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer whitespace-nowrap"
                          >
                            Double (D)
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-xs text-slate-400 py-4">
                      {activeActor
                        ? round?.phase === 'junk_chain'
                          ? `${activeActor.name} is acting in the Junk Chain…`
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
                  Standings {game.level === 1 ? '· FP + Score sum' : game.level === 2 ? '· FP first, then Score' : '· Lowest Score wins'}
                </div>
                <div className="space-y-1 text-xs">
                  {standings.map((s, idx) => (
                    <div key={s.seat} className="flex items-center justify-between py-1 border-b border-slate-800/60 last:border-b-0">
                      <span className="truncate text-slate-200 font-medium">
                        {idx + 1}. {s.name}
                        {s.seat === game.dealerSeat && <span className="ml-1 text-[9px] text-amber-300 font-bold">(D)</span>}
                      </span>
                      <span className="tabular-nums font-bold text-emerald-300 shrink-0 ml-2">
                        {game.level === 1
                          ? `${formatScore(s.finalScore)} (${s.fp || 0} FP · ${formatScore(s.score)})`
                          : game.level === 2
                            ? `${s.fp || 0} FP · ${formatScore(s.score)}`
                            : formatScore(s.score)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {game.level >= 1 && game.forfeits?.length > 0 && (
                <div className="bg-[#151921] border border-slate-800 rounded-2xl p-3 shadow-xl">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-2">Forfeits</div>
                  <div className="space-y-1 text-[11px]">
                    {game.forfeits.map((f, i) => (
                      <div key={i} className="flex items-center justify-between text-slate-300">
                        <span className="truncate">{f.label}</span>
                        <span className="tabular-nums text-rose-300 font-bold ml-2">Score {f.threshold} ({i + 1} FP)</span>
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
                      <div key={rh.roundNumber} className="rounded-lg bg-[#19202b] border border-slate-800 px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>Round {rh.roundNumber}</span>
                          <span className="tabular-nums text-emerald-300 font-semibold">Score {formatScore(rh.heroScore)}</span>
                        </div>
                        <div className="text-[11px] text-white font-semibold truncate">{rh.heroOutcome}</div>
                        {rh.forfeits.length > 0 && (
                          <div className="text-[10px] text-rose-300 truncate">{rh.forfeits.join(', ')}</div>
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
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Round History ({roundHistory.length})</h3>
              <button type="button" onClick={() => setShowHistory(false)} className="text-xs text-slate-400 hover:text-white cursor-pointer">Close</button>
            </div>
            {roundHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No rounds completed yet.</p>
            ) : (
              <div className="space-y-2.5">
                {roundHistory.map((rh) => (
                  <div key={rh.roundNumber} className="rounded-xl bg-[#19202b] border border-slate-800 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">Round {rh.roundNumber} · Dealer: {rh.dealerName}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                      {rh.participants.map((p, idx) => (
                        <div key={idx} className="rounded bg-[#11151d] px-2 py-1 flex items-center justify-between gap-2">
                          <span className="truncate text-slate-300">{p.name}{p.totalsText ? ` (${p.totalsText})` : ''}</span>
                          <span className="tabular-nums text-amber-300 shrink-0">{p.deltaText} ({formatScore(p.scoreAfter)})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowRules(false)}>
          <div className="bg-[#141922] border border-slate-800 rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Level {game.level} Rules & Shortcuts</h3>
              <button type="button" onClick={() => setShowRules(false)} className="text-xs text-slate-400 hover:text-white cursor-pointer">Close</button>
            </div>
            {game.level === 0 ? (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Goal:</strong> Keep your score as low as possible competing head-to-head against the Dealer.</p>
                <p><strong>Scoring:</strong> Blackjack (beats non-BJ 21) sets score to <strong>-1</strong>, Push sets score to <strong>0</strong>, Loss adds <strong>+1</strong>, Bust adds <strong>+1</strong>.</p>
                <p><strong>Shortcuts:</strong> <strong>H</strong> to Hit, <strong>S</strong> to Stand.</p>
              </div>
            ) : game.level === 1 ? (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Fresh Deck &amp; Junk Chain:</strong> Reshuffles a fresh 52-card deck every round (within-round reads only). On your Junk turn, you see both cards and the Junk Card (unless Junk-Blind), then swap with Card 1/2 (<strong>[1]</strong>/<strong>[2]</strong>), Pass (<strong>Space</strong>), or Fold (<strong>F</strong>).</p>
                <p><strong>Fold &amp; Junk-Blind:</strong> Folding exits at <strong>0 change</strong> (bypasses scoring), leaves the Junk Card unchanged, and never reveals your cards. Folding makes you <strong>Junk-Blind</strong> next round (no inspecting Junk Cards for 1 turn). You cannot fold with a negative score, as Dealer, or as the last active player.</p>
                <p><strong>Play:</strong> Hit (<strong>H</strong>), Stand (<strong>S</strong>), or Split equal-value pairs (<strong>P</strong>). Busting a split only reveals that busted split hand. Natural Blackjacks skip Junk Chain and play automatically; Blackjack beats non-BJ 21.</p>
                <p><strong>Scoring (= first, then +/-):</strong> Blackjack <strong>=-2</strong>, Win (highest non-busted hand) <strong>=-1 per win</strong>, Push <strong>=0</strong>, Loss (lowest non-busted hand) <strong>+1</strong>, Bust <strong>+1</strong>.</p>
                <p><strong>Standings &amp; Forfeits:</strong> Ranked by lowest <strong>Current Score + FP</strong> sum (lower FP breaks ties). Crossing LFS arms a forfeit; returning to &le;0 triggers the highest reached forfeit and adds cumulative FP (e.g. 1 + 2 + 3 = 6 FP).</p>
              </div>
            ) : (
              <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <p><strong>Fresh Deck &amp; Fold / Junk-Blind:</strong> Reshuffles a fresh 52-card deck every round. On your Junk turn, after viewing your 2 cards and Junk Card (unless Junk-Blind), you may Fold (<strong>F</strong>) for 0 change, keeping your cards hidden and passing Junk unchanged. Folding makes you <strong>Junk-Blind</strong> next round (1 turn without inspecting Junk Cards; never applies to Dealer).</p>
                <p><strong>Positions &amp; Hand Exposure:</strong> Backward from Dealer (<strong>D / BTN</strong>): <strong>CO</strong> (2nd), <strong>HJ</strong> (3rd), <strong>LJ</strong> (4th), <strong>UTG</strong> (5th), <strong>-1 / -2 / -3</strong>. Only these positions expose 1 upcard (choosing Card 1 or Card 2 after their Junk action): <strong>2–4 max:</strong> BTN; <strong>5–6 max:</strong> BTN, CO; <strong>7–8 max:</strong> BTN, CO, HJ. All other seats keep both initial cards secret.</p>
                <p><strong>Junk Chain Inspection:</strong> <strong>2–4 max:</strong> BTN sees both Junk Cards (2), others see 1; <strong>5–6 max:</strong> BTN &amp; CO see 2, others see 1; <strong>7–8 max:</strong> BTN, CO &amp; HJ see 2, others see 1. Swap (<strong>A/B &lt;-&gt; 1/2 [1–4]</strong>), <strong>Switch Both [B]</strong>, or <strong>Pass [Space]</strong>. Touch-Move: touching an uninspected card swaps blindly.</p>
                <p><strong>Play &amp; Quad Splits:</strong> Hit (<strong>H</strong>), Stand (<strong>S</strong>), Split (<strong>P</strong>), Double Down (<strong>D</strong>, including after Split). Blackjack beats non-BJ 21. Busting a split only reveals the split hand you busted on, not all splits. Dealer has free play. 4 of a kind / 2 pairs triggers a mandatory 4-hand Quad Split vs Dealer (<strong>True Sweep =-5</strong>, <strong>Apex =-7</strong>, <strong>God =-8</strong>, <strong>Freefall =max(LFS, prev+3)</strong>, else <strong>=L-W</strong>).</p>
                <p><strong>Scoring (Abs = then Rel +/-):</strong> Abs: <strong>Two Blackjacks =-4</strong> (Breakthrough). Rel: <strong>Sole BJ -3</strong>, <strong>BJ -2</strong>, <strong>Push +0</strong>, <strong>2&times; Push +0</strong>, Win (<strong>-1 / 2&times; -2 / Dealer No-BJ -2</strong>), Loss (<strong>+1 / 2&times; +2 / vs No-BJ Dealer +2</strong>), Bust (<strong>+1 / 2&times; +2</strong>).</p>
                <p><strong>Negative Floor Limit (-3) &amp; HFS:</strong> -3 limits how negative scores can go unless lowered by a Breakthrough (Two Blackjacks, True Sweep, Apex, God). Reaching HFS immediately triggers Highest Forfeit, adds FP (cumulative: 1+2+3=6 FP), and resets score to 0. Ranked by lowest <strong>FP</strong> first, then <strong>Score</strong>.</p>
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
