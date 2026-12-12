// Torture Blackjack game engine (Levels 0, 1, 2, and 3) + Bot AI

export const TB_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const TB_SUITS = ['s', 'h', 'd', 'c'];
export const STANDARD_FLOOR_L2 = -3;

export function createShuffledDeck(excludeCards = []) {
  const excluded = new Set(
    (excludeCards || [])
      .filter((c) => c && c.rank && c.suit)
      .map((c) => `${c.rank}${c.suit}`)
  );
  const deck = [];
  for (const suit of TB_SUITS) {
    for (const rank of TB_RANKS) {
      if (!excluded.has(`${rank}${suit}`)) {
        deck.push({ rank, suit });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function normalizeVariant(variant) {
  const v = String(variant || '').toLowerCase().replace(/[-_\s]/g, '');
  if (v === 'torture31' || v === 't31' || v === '31') return 'torture31';
  if (v === 'freebet' || v === 'torturefreebet' || v === 'freebetbj') return 'freebet';
  return 'normal';
}

export function isT31Variant(variantOrRound) {
  if (!variantOrRound) return false;
  const raw = typeof variantOrRound === 'string'
    ? variantOrRound
    : (variantOrRound.variant || (variantOrRound.setup && variantOrRound.setup.variant) || (variantOrRound.game && variantOrRound.game.variant) || '');
  return normalizeVariant(raw) === 'torture31';
}

export function isFreebetVariant(variantOrRound) {
  if (!variantOrRound) return false;
  const raw = typeof variantOrRound === 'string'
    ? variantOrRound
    : (variantOrRound.variant || (variantOrRound.setup && variantOrRound.setup.variant) || (variantOrRound.game && variantOrRound.game.variant) || '');
  return normalizeVariant(raw) === 'freebet';
}

function activeRoundCards(round) {
  const cards = [];
  if (!round) return cards;
  if (round.junkCard) cards.push(round.junkCard);
  if (Array.isArray(round.junkCards)) {
    round.junkCards.forEach((c) => c && cards.push(c));
  }
  if (round.junkBurnedCard) cards.push(round.junkBurnedCard);
  if (Array.isArray(round.junkBurnedCards)) {
    round.junkBurnedCards.forEach((c) => c && cards.push(c));
  }
  if (Array.isArray(round.splitDiscards)) {
    round.splitDiscards.forEach((c) => c && cards.push(c));
  }
  (round.participants || []).forEach((p) => {
    (p.hands || []).forEach((h) => {
      (h.cards || []).forEach((c) => cards.push(c));
    });
  });
  return cards;
}

function drawFromSingleDeck(deck, inPlayCards = []) {
  let reshuffled = false;
  if (deck.length === 0) {
    const fresh = createShuffledDeck(inPlayCards);
    deck.push(...(fresh.length > 0 ? fresh : createShuffledDeck([])));
    reshuffled = true;
  }
  return { card: deck.pop(), reshuffled };
}

export function cardPointValue(rank) {
  if (rank === 'A') return 11;
  if (rank === 'T' || rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  return Number(rank) || 0;
}

export function evaluateHand(cards = [], isSplitHand = false, level = 1, variant = 'normal') {
  const t31 = isT31Variant(variant);
  const target = t31 ? 31 : 21;
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (!c) continue;
    if (c.rank === 'A') {
      aces += 1;
      total += 11;
    } else {
      total += cardPointValue(c.rank);
    }
  }
  while (total > target && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  const isSoft = aces > 0 && total <= target;
  const isBust = total > target;
  // In Level 2 & 3, a natural-length 21/31 after splitting also counts as Blackjack
  const allowSplitBj = level >= 2;
  if (t31) {
    const aceCount = cards.filter((c) => c && c.rank === 'A').length;
    const tenCount = cards.filter((c) => c && cardPointValue(c.rank) === 10).length;
    const isAceTenTen = cards.length === 3 && total === 31 && aceCount === 1 && tenCount === 2;
    const isBlackjack = (!isSplitHand || allowSplitBj) && isAceTenTen;
    return {
      total,
      isSoft,
      isBust,
      isBlackjack,
      isPerfect31: false,
      isThreeCard31: false,
      is21: total === 31,
      isTargetTotal: total === 31,
    };
  }
  const isBlackjack = (!isSplitHand || allowSplitBj) && cards.length === 2 && total === 21;
  return {
    total,
    isSoft,
    isBust,
    isBlackjack,
    isPerfect31: false,
    isThreeCard31: false,
    is21: total === 21,
    isTargetTotal: total === 21,
  };
}

function findSplitPairIndices(cards = []) {
  if (!Array.isArray(cards) || cards.length < 2) return null;
  if (cards.length === 2) {
    return cardPointValue(cards[0]?.rank) === cardPointValue(cards[1]?.rank) ? [0, 1] : null;
  }
  if (cards.length === 3) {
    // Torture 31: 3 equal-value cards trigger a 3-hand split; any 2 equal-value cards trigger a 2-hand Pair Split
    const v0 = cardPointValue(cards[0]?.rank);
    const v1 = cardPointValue(cards[1]?.rank);
    const v2 = cardPointValue(cards[2]?.rank);
    if (v0 > 0 && v0 === v1 && v1 === v2) return [0, 1, 2];
    if (v0 > 0 && v0 === v1) return [0, 1];
    if (v0 > 0 && v0 === v2) return [0, 2];
    if (v1 > 0 && v1 === v2) return [1, 2];
    return null;
  }
  return null;
}

export function canSplitHand(participant, level, variant = 'normal') {
  if (level < 1 || !participant) return false;
  if (participant.hasQuadSplit || participant.overbooked) return false;
  // Dealer can split in Level 2 & 3 (once, no resplits)
  if (participant.isDealer && level < 2) return false;
  if (!participant.hands || participant.hands.length !== 1) return false;
  const h = participant.hands[0];
  if (!h || h.status !== 'active' || h.isDoubled || h.isTripled) return false;
  const cards = h.cards || [];
  const t31 = isT31Variant(variant);
  const expectedLen = t31 ? 3 : 2;
  if (cards.length !== expectedLen) return false;
  if (t31 && evaluateHand(cards, false, level, variant).isBlackjack) return false;
  return Boolean(findSplitPairIndices(cards));
}

export function canOverbookHand(participant, level, variant = 'normal') {
  if (level !== 3 || !participant || participant.isDealer) return false;
  if (participant.overbooked || participant.hasQuadSplit) return false;
  if (!participant.hands || participant.hands.length !== 1) return false;
  const h = participant.hands[0];
  if (!h || h.status !== 'active' || h.isDoubled || h.isSplit) return false;
  const cards = h.cards || [];
  const expectedLen = isT31Variant(variant) ? 3 : 2;
  if (cards.length !== expectedLen) return false;
  // Paired cards use free standard Split; non-pairs use Overbook (+1)
  return !findSplitPairIndices(cards);
}

export function canDoubleDown(participant, level, variant = 'normal') {
  if (level < 2 || !participant || participant.hasQuadSplit) return false;
  const h = participant.hands?.[participant.activeHandIndex];
  if (!h || h.status !== 'active' || h.isQuadSplit || h.isDoubled || h.isTripled) return false;
  const cards = h.cards || [];
  if (isT31Variant(variant)) {
    // Torture 31: allow Double Down after exactly 0 or 1 hit (3 cards initial, or 4 cards after 1 hit)
    return cards.length === 3 || cards.length === 4;
  }
  return cards.length === 2;
}

export function canTripleDown(participant, level, variant = 'normal') {
  if (!isT31Variant(variant) || level < 2 || !participant || participant.hasQuadSplit) return false;
  const h = participant.hands?.[participant.activeHandIndex];
  if (!h || h.status !== 'active' || h.isQuadSplit || h.isDoubled || h.isTripled) return false;
  const cards = h.cards || [];
  // Triple Down: 0 hits only (initial 3 cards; no tripling down after hitting)
  return cards.length === 3;
}

export function describeCurse(curseCard) {
  if (!curseCard) return null;
  const rankText = curseCard.rank === 'T' ? '10' : curseCard.rank;
  if (curseCard.suit === 's') {
    return {
      suit: 's',
      rank: curseCard.rank,
      category: 'Rank Penalty',
      shortLabel: `${rankText}♠ (+1)`,
      summary: `Rank Penalty: Any ${rankText} held in a final hand costs +1 score.`,
    };
  }
  if (curseCard.suit === 'h') {
    return {
      suit: 'h',
      rank: curseCard.rank,
      category: 'Rank Bonus',
      shortLabel: `${rankText}♥ (-1)`,
      summary: `Rank Bonus: Any ${rankText} held in a final hand grants -1 score.`,
    };
  }
  if (curseCard.suit === 'd') {
    return {
      suit: 'd',
      rank: curseCard.rank,
      category: 'Suit Penalty',
      shortLabel: 'Any ♦ (+1)',
      summary: 'Suit Penalty: Any ♦ held in a final hand costs +1 score.',
    };
  }
  return {
    suit: 'c',
    rank: curseCard.rank,
    category: 'Table Rule',
    shortLabel: 'Push (+1)',
    summary: 'Table Rule: Pushing this round costs +1 instead of +0.',
  };
}

export function qualifiesForQuadSplit(participantOrCards, level = 2, variant = 'normal') {
  let effectiveLevel = typeof level === 'number' ? level : 2;
  let effectiveVariant = typeof level === 'string' ? level : variant;
  const isCardsArray = Array.isArray(participantOrCards);
  if (!participantOrCards) return false;
  if (!isCardsArray) {
    if (effectiveLevel < 2 || participantOrCards.isDealer || participantOrCards.hasQuadSplit) return false;
  }
  const allCards = isCardsArray
    ? participantOrCards
    : (participantOrCards.hands || []).flatMap((h) => h.cards || []);
  const counts = new Map();
  for (const c of allCards) {
    if (!c?.rank) continue;
    counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
  }
  const freq = [...counts.values()].sort((a, b) => b - a);
  if (isT31Variant(effectiveVariant)) {
    // Sextuple Split: 2 three-of-a-kinds or 3 pairs (6 cards total)
    if (allCards.length !== 6) return false;
    return (freq.length === 2 && freq[0] === 3 && freq[1] === 3) || freq.every((f) => f % 2 === 0);
  }
  if (allCards.length !== 4) return false;
  return (freq.length === 1 && freq[0] === 4) || (freq.length === 2 && freq[0] === 2 && freq[1] === 2);
}

export function dealerMustHit(cardsOrEv, level = 1, variant = 'normal') {
  let effectiveLevel = typeof level === 'number' ? level : 1;
  let effectiveVariant = typeof level === 'string' ? level : variant;
  if (effectiveLevel >= 2) return false; // Level 2+ Dealer has free play
  const isT31 = isT31Variant(effectiveVariant);
  let ev;
  if (cardsOrEv && typeof cardsOrEv === 'object' && typeof cardsOrEv.total === 'number') {
    ev = cardsOrEv;
  } else {
    ev = evaluateHand(cardsOrEv || [], false, effectiveLevel, effectiveVariant);
  }
  if (ev.isBust) return false;
  // S27 in Torture 31 (hit <= 26, stand Soft 27+); S17 in Normal (hit <= 16, stand Soft 17+)
  return ev.total < (isT31 ? 27 : 17);
}

export function orderedSeatsFromDealerLeft(seats, dealerSeat) {
  const dIdx = seats.findIndex((s) => s.seat === dealerSeat);
  const start = dIdx >= 0 ? dIdx : 0;
  const out = [];
  for (let i = 1; i <= seats.length; i++) {
    out.push(seats[(start + i) % seats.length]);
  }
  return out;
}

export function pickRandomDealerSeat(seats) {
  const active = (seats || []).filter((s) => !s.eliminated);
  const pool = active.length ? active : (seats || []);
  if (!pool.length) return 0;
  return pool[Math.floor(Math.random() * pool.length)].seat;
}

export function nextDealerSeat(seats, currentDealerSeat) {
  if (!seats || !seats.length) return 0;
  const idx = seats.findIndex((s) => s.seat === currentDealerSeat);
  const start = idx >= 0 ? idx : 0;
  for (let step = 1; step <= seats.length; step++) {
    const cand = seats[(start + step) % seats.length];
    if (!cand.eliminated) return cand.seat;
  }
  return seats[(start + 1) % seats.length].seat;
}

export function getPositionRole(round, seat) {
  if (!round || !Array.isArray(round.participants)) return null;
  const n = round.participants.length;
  const idx = round.participants.findIndex((p) => p.seat === seat);
  if (idx === -1) return null;
  const dist = n - idx; // 1 = BTN (Dealer), 2 = CO, 3 = HJ, 4 = LJ, 5 = UTG, 6 = -1, 7 = -2, 8 = -3
  if (dist === 1) return 'BTN';
  if (dist === 2) return 'CO';
  if (dist === 3) return 'HJ';
  if (dist === 4) return 'LJ';
  if (dist === 5) return 'UTG';
  if (dist === 6) return '-1';
  if (dist === 7) return '-2';
  if (dist === 8) return '-3';
  return null;
}

export const getLevel2PositionRole = getPositionRole;

/**
 * Table-size Hand Exposure & 2-Junk-Card Read Rules (Level 2):
 * - 2-4 max: BTN
 * - 5-6 max: BTN, CO
 * - 7-8 max: BTN, CO, HJ
 * All other seats keep both initial hole cards secret and inspect 1 Junk Card.
 */
export function seatMustShowUpcard(round, participant) {
  if (!round || !participant) return false;
  if (round.level < 2) return true;
  const n = round.participants?.length || 0;
  const role = getPositionRole(round, participant.seat);
  if (role === 'BTN') return true;
  if (n >= 5 && role === 'CO') return true;
  if (n >= 7 && role === 'HJ') return true;
  return false;
}

export function seatGetsTwoJunkCards(round, participant) {
  if (!round || round.level < 2 || !participant) return false;
  return seatMustShowUpcard(round, participant);
}

/**
 * Start a new round of Torture Blackjack or Torture 31.
 * Levels 0, 1, 2, and 3 all reshuffle a fresh 52-card deck at the start of every round.
 */
export function startRound({ seats, dealerSeat, roundNumber, level, variant = 'normal' }) {
  const safeVariant = normalizeVariant(variant);
  const t31 = safeVariant === 'torture31';
  const freebet = safeVariant === 'freebet';
  const effectiveLevel = freebet && Number(level) < 2 ? 2 : Number(level);
  let deck = createShuffledDeck();
  const activeSeats = (seats || []).filter((s) => !s.eliminated);
  const poolSeats = activeSeats.length ? activeSeats : (seats || []);
  const effectiveDealerSeat = poolSeats.some((s) => s.seat === dealerSeat)
    ? dealerSeat
    : (poolSeats[0]?.seat ?? dealerSeat);
  const order = orderedSeatsFromDealerLeft(poolSeats, effectiveDealerSeat);
  const inPlay = [];
  let didReshuffle = false;

  // In Level 3, flip top card as the Rule Marker Curse Card, then shuffle it back into the 52-card deck before dealing
  let curseCard = null;
  if (effectiveLevel === 3) {
    const marker = deck[deck.length - 1];
    curseCard = marker ? { ...marker, faceUp: true } : null;
    deck = createShuffledDeck();
  }

  const takeCard = () => {
    const res = drawFromSingleDeck(deck, inPlay);
    if (res.reshuffled) didReshuffle = true;
    if (res.card) inPlay.push(res.card);
    return res.card;
  };

  const nSeats = order.length;
  const participants = order.map((s, idx) => {
    const isDealer = s.seat === effectiveDealerSeat;
    const dist = nSeats - idx;
    const role = dist === 1 ? 'BTN' : dist === 2 ? 'CO' : dist === 3 ? 'HJ' : dist === 4 ? 'LJ' : dist === 5 ? 'UTG' : `-${dist - 5}`;
    const c1 = takeCard();
    const c2 = takeCard();
    const c3 = t31 ? takeCard() : null;
    const rawCards = t31 ? [c1, c2, c3] : [c1, c2];
    const cards = effectiveLevel === 0
      ? rawCards.map((c, cIdx) => ({
          ...c,
          faceUp: isDealer ? (cIdx < (t31 ? 2 : 1)) : true,
        }))
      : rawCards.map((c) => ({ ...c, faceUp: false }));

    return {
      seat: s.seat,
      id: s.playerId ?? s.seat,
      name: s.name,
      isHero: !!s.isHero,
      isDealer,
      positionRole: role,
      hasQuadSplit: false,
      overbooked: false,
      freebetTokens: 0,
      pressDone: effectiveLevel < 3,
      pressed: false,
      folded: false,
      junkDone: false,
      upcardChosen: false,
      isJunkBlind: effectiveLevel >= 1 && !isDealer && Boolean(s.junkBlind),
      hands: [{ cards, isSplit: false, isDoubled: false, isFreeHand: false, isFreeDoubled: false, isQuadSplit: false, isOverbook: false, status: 'active' }],
      activeHandIndex: 0,
      roundOutcome: null,
      scoreBefore: s.score || 0,
      scoreAfter: s.score || 0,
      activeFloorBefore: effectiveLevel >= 2 ? (s.activeFloor ?? STANDARD_FLOOR_L2) : 0,
      activeFloorAfter: effectiveLevel >= 2 ? (s.activeFloor ?? STANDARD_FLOOR_L2) : 0,
      scoreDeltaText: '',
      triggeredForfeit: null,
    };
  });

  const reshuffleNote = didReshuffle ? ' (Deck reshuffled)' : '';
  const slotFlags = t31 ? [false, false, false] : [false, false];

  if (effectiveLevel === 0) {
    const firstActiveIdx = participants.findIndex((p) => !p.isDealer);
    return {
      roundNumber,
      level: effectiveLevel,
      variant: safeVariant,
      dealerSeat,
      deck,
      splitDiscards: [],
      participants,
      phase: 'player_turns',
      turnIndex: firstActiveIdx >= 0 ? firstActiveIdx : 0,
      junkCard: null,
      junkCards: [],
      junkSwappedSlots: slotFlags,
      junkTurnIndex: -1,
      dealerUpcardChosen: true,
      dealerUpcardIndex: 0,
      lastEvent: `Round ${roundNumber} — Level 0${t31 ? ' (Torture 31)' : ''} dealt face up.${reshuffleNote}`,
    };
  }

  if (effectiveLevel >= 2) {
    const j0 = takeCard();
    const j1 = takeCard();
    const junkCards = [j0, j1].filter(Boolean).map((c) => ({ ...c, faceUp: true }));
    const firstActiveIdx = participants.findIndex((p) => !p.isDealer);
    const initialTurnIdx = firstActiveIdx >= 0 ? firstActiveIdx : 0;
    const freebetTag = freebet ? ' (Torture Freebet)' : '';
    const roundObj = {
      roundNumber,
      level: effectiveLevel,
      variant: safeVariant,
      dealerSeat,
      deck,
      splitDiscards: [],
      curseCard,
      participants,
      phase: 'junk_chain',
      preTurnIndex: -1,
      turnIndex: 0,
      junkTurnIndex: initialTurnIdx,
      junkCard: junkCards[0] || null,
      junkCards,
      junkSwappedSlots: slotFlags,
      inspectedJunkIndex: null,
      inspectedJunkIndices: [],
      junkBurnedCard: null,
      junkBurnedCards: [],
      dealerUpcardChosen: false,
      dealerUpcardIndex: null,
      dealerJunkDone: false,
      lastEvent: effectiveLevel === 3
        ? `Round ${roundNumber}${freebetTag} — Table Curse: ${describeCurse(curseCard)?.shortLabel || 'Active'}. ${participants[initialTurnIdx].name} decides Press then Junk Chain.`
        : `Round ${roundNumber}${freebetTag} — Junk Chain begins with ${participants[initialTurnIdx].name}.`,
    };
    if (effectiveLevel === 2) {
      const firstActor = roundObj.participants[initialTurnIdx];
      if (firstActor && !firstActor.isJunkBlind && seatGetsTwoJunkCards(roundObj, firstActor)) {
        roundObj.inspectedJunkIndices = roundObj.junkCards.map((_, i) => i);
        roundObj.inspectedJunkIndex = 0;
      }
    }
    return roundObj;
  }

  // Level 1: 1 Junk Card prepared; starts with first active player in junk_chain
  const rawJunk = takeCard();
  const junkCard = rawJunk ? { ...rawJunk, faceUp: true } : null;
  const firstActiveIdx = participants.findIndex((p) => !p.isDealer);
  return {
    roundNumber,
    level: effectiveLevel,
    variant: safeVariant,
    dealerSeat,
    deck,
    splitDiscards: [],
    participants,
    phase: 'junk_chain',
    turnIndex: 0,
    junkTurnIndex: firstActiveIdx >= 0 ? firstActiveIdx : 0,
    junkCard,
    junkCards: junkCard ? [junkCard] : [],
    junkSwappedSlots: slotFlags,
    inspectedJunkIndex: null,
    inspectedJunkIndices: [],
    junkBurnedCard: null,
    junkBurnedCards: [],
    dealerUpcardChosen: false,
    dealerUpcardIndex: null,
    dealerJunkDone: false,
    lastEvent: `Round ${roundNumber} — Junk Chain begins with ${participants[firstActiveIdx >= 0 ? firstActiveIdx : 0].name}.`,
  };
}

function cloneRound(round) {
  return {
    ...round,
    variant: normalizeVariant(round.variant),
    deck: [...round.deck],
    splitDiscards: Array.isArray(round.splitDiscards) ? round.splitDiscards.map((c) => ({ ...c })) : [],
    curseCard: round.curseCard ? { ...round.curseCard } : null,
    junkCard: round.junkCard ? { ...round.junkCard } : null,
    junkCards: Array.isArray(round.junkCards) ? round.junkCards.map((c) => ({ ...c })) : [],
    junkSwappedSlots: [...(round.junkSwappedSlots || [false, false])],
    inspectedJunkIndices: Array.isArray(round.inspectedJunkIndices) ? [...round.inspectedJunkIndices] : [],
    junkBurnedCard: round.junkBurnedCard ? { ...round.junkBurnedCard } : null,
    junkBurnedCards: Array.isArray(round.junkBurnedCards) ? round.junkBurnedCards.map((c) => ({ ...c })) : [],
    participants: round.participants.map((p) => ({
      ...p,
      hands: p.hands.map((h) => ({
        ...h,
        cards: h.cards.map((c) => ({ ...c })),
      })),
    })),
  };
}

export function canPressParticipant(round, participant) {
  if (!round || !participant || round.level !== 3 || round.phase !== 'junk_chain') {
    return { ok: false, reason: 'Press is declared at the start of your turn before your Junk Chain.' };
  }
  if (round.participants[round.junkTurnIndex]?.seat !== participant.seat) {
    return { ok: false, reason: 'Wait for your turn to declare Press.' };
  }
  if (participant.pressDone || participant.folded) {
    return { ok: false, reason: 'Press already decided for this round.' };
  }
  if ((participant.scoreBefore ?? 0) <= STANDARD_FLOOR_L2) {
    return { ok: false, reason: `Cannot Press at or below the Standard Floor (${STANDARD_FLOOR_L2}).` };
  }
  return { ok: true };
}

export function applyPressDecision(round, wantsPress) {
  if (!round || round.level !== 3 || round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || p.pressDone) return round;

  const canPress = canPressParticipant(r, p);
  const pressed = Boolean(wantsPress && canPress.ok);
  p.pressed = pressed;
  p.pressDone = true;

  const pEval = evaluateHand(p.hands?.[0]?.cards || [], false, r.level, r.variant);
  if (!pEval.isBlackjack && !p.isJunkBlind && seatGetsTwoJunkCards(r, p) && (r.junkCards || []).length > 0) {
    r.inspectedJunkIndices = (r.junkCards || []).map((_, i) => i);
    r.inspectedJunkIndex = 0;
  } else {
    r.inspectedJunkIndices = [];
    r.inspectedJunkIndex = null;
  }

  r.lastEvent = pressed
    ? `${p.name} declared PRESS (2× Rel)! Junk Chain turn.`
    : `${p.name} declined Press. Junk Chain turn.`;
  return r;
}

export function canFoldParticipant(round, participant) {
  if (!round || !participant || round.level < 1 || round.phase !== 'junk_chain') {
    return { ok: false, reason: 'Folding is only available during your Junk Chain turn.' };
  }
  if (participant.isDealer) {
    return { ok: false, reason: 'Dealer (BTN) cannot fold.' };
  }
  if (round.participants[round.junkTurnIndex]?.seat !== participant.seat) {
    return { ok: false, reason: 'Wait for your Junk Chain turn.' };
  }
  if (round.level === 3 && !participant.pressDone) {
    return { ok: false, reason: 'Declare Press or No Press first.' };
  }
  if (round.level >= 2 && participant.junkDone) {
    return { ok: false, reason: 'Choose your Upcard to finish your turn.' };
  }
  if (participant.folded) {
    return { ok: false, reason: 'Already folded this round.' };
  }
  if ((participant.scoreBefore ?? 0) < 0) {
    return { ok: false, reason: 'Cannot fold with a negative score.' };
  }
  const activeNonDealers = round.participants.filter((p) => !p.isDealer && !p.folded).length;
  if (activeNonDealers <= 1) {
    return { ok: false, reason: 'Last remaining player cannot fold.' };
  }
  return { ok: true };
}

function nextActiveJunkIndex(r, currentIdx) {
  for (let i = currentIdx + 1; i < r.participants.length; i++) {
    if (!r.participants[i].folded) return i;
  }
  return r.participants.length;
}

function advanceJunkTurn(r) {
  r.inspectedJunkIndex = null;
  r.inspectedJunkIndices = [];
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  const nextP = r.participants[nextIdx];
  if (r.level === 2 && nextP && !nextP.isJunkBlind && seatGetsTwoJunkCards(r, nextP)) {
    r.inspectedJunkIndices = (r.junkCards || []).map((_, i) => i);
    r.inspectedJunkIndex = 0;
  }
  return r;
}

function finalizeLevel1Upcard(r, p, forcedSlot = null) {
  const cards = p.hands?.[0]?.cards || [];
  const maxIdx = Math.max(0, cards.length - 1);
  if (p.isDealer) {
    if (r.dealerUpcardIndex !== null && r.dealerUpcardIndex >= 0 && r.dealerUpcardIndex <= maxIdx) {
      cards.forEach((c, idx) => { c.faceUp = idx === r.dealerUpcardIndex; });
    }
    return;
  }
  const upSlot = (forcedSlot !== null && forcedSlot >= 0 && forcedSlot <= maxIdx) ? forcedSlot : 0;
  cards.forEach((c, idx) => { c.faceUp = idx === upSlot; });
}

export function actorNeedsUpcardChoice(round, participant) {
  if (!round || !participant || round.phase !== 'junk_chain' || participant.folded) return false;
  if (round.level >= 2) {
    return seatMustShowUpcard(round, participant) && Boolean(participant.junkDone) && !participant.upcardChosen;
  }
  return Boolean(participant.isDealer && !round.dealerUpcardChosen);
}

function completeJunkTurnL2(r, p, msgBase) {
  p.junkDone = true;
  if (p.isDealer) {
    r.dealerJunkDone = true;
    r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
    r.junkBurnedCard = r.junkBurnedCards[0] || null;
    r.junkCards = [];
    r.junkCard = null;
  }
  r.inspectedJunkIndex = null;
  r.inspectedJunkIndices = [];
  r.junkSwappedSlots = isT31Variant(r) ? [false, false, false] : [false, false];

  if (seatMustShowUpcard(r, p)) {
    p.hands[0].cards.forEach((c) => { c.faceUp = false; });
    p.upcardChosen = false;
    r.lastEvent = `${msgBase} — choose Upcard.`;
    return r;
  }

  p.hands[0].cards.forEach((c) => { c.faceUp = false; });
  p.upcardChosen = true;
  r.lastEvent = `${msgBase}.`;
  return advanceJunkTurn(r);
}

export function applyFoldDecision(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  const check = canFoldParticipant(r, p);
  if (!check.ok) return round;
  p.folded = true;
  p.pressed = false; // Press is voided upon folding (6.2.3)
  p.hands[0].status = 'folded';
  // Fold Info Denial: never reveal peeked card or upcard
  p.hands[0].cards = p.hands[0].cards.map((c) => ({ ...c, faceUp: false }));
  r.lastEvent = `${p.name} folded (0 change, Junk Card${r.level >= 2 ? 's' : ''} passed unchanged).`;
  return advanceJunkTurn(r);
}

export function chooseActorUpcard(round, slotIndex) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || p.folded) return round;
  const cards = p.hands?.[0]?.cards || [];
  const maxSlot = Math.max(0, cards.length - 1);
  const upIdx = Math.min(maxSlot, Math.max(0, Number(slotIndex) || 0));

  if (r.level < 2) {
    if (!p.isDealer || r.dealerUpcardChosen) return round;
    cards.forEach((c, idx) => { c.faceUp = idx === upIdx; });
    p.upcardChosen = true;
    r.dealerUpcardChosen = true;
    r.dealerUpcardIndex = upIdx;
    r.lastEvent = `${p.name} (Dealer) revealed Card ${upIdx + 1} as their Upcard.`;
    return r;
  }

  if (!seatMustShowUpcard(r, p) || !p.junkDone || p.upcardChosen) return round;
  cards.forEach((c, idx) => { c.faceUp = idx === upIdx; });
  p.upcardChosen = true;
  if (p.isDealer) {
    r.dealerUpcardChosen = true;
    r.dealerUpcardIndex = upIdx;
  }
  const roleTag = p.isDealer ? 'BTN' : (getPositionRole(r, p.seat) || 'Player');
  r.lastEvent = `${p.name} (${roleTag}) exposed Card ${upIdx + 1} as Upcard.`;
  return advanceJunkTurn(r);
}

export const chooseDealerUpcard = chooseActorUpcard;

export function inspectJunkCard(round, junkIndex) {
  if (round.phase !== 'junk_chain' || round.level < 2) return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || (r.level === 3 && !p.pressDone) || p.isJunkBlind || p.junkDone) return round;
  const jIdx = junkIndex === 1 ? 1 : 0;
  if (!r.junkCards?.[jIdx]) return round;

  const existing = Array.isArray(r.inspectedJunkIndices) ? r.inspectedJunkIndices : [];
  if (existing.includes(jIdx)) return round;

  const maxReads = seatGetsTwoJunkCards(r, p) ? 2 : 1;
  if (existing.length < maxReads) {
    r.inspectedJunkIndex = jIdx;
    r.inspectedJunkIndices = [...existing, jIdx];
    r.lastEvent = `${p.name} inspected Junk Card ${jIdx === 0 ? 'A' : 'B'}.`;
    return r;
  }
  return round;
}

function finishJunkChain(r) {
  r.junkBurnedCard = r.junkCard ? { ...r.junkCard, faceUp: false } : null;
  r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
  r.junkCard = null;
  r.junkCards = [];
  r.junkTurnIndex = -1;
  r.junkSwappedSlots = [false, false];
  r.inspectedJunkIndex = null;
  r.inspectedJunkIndices = [];

  const firstActiveIdx = r.participants.findIndex((p) => !p.isDealer && !p.folded && p.hands[0].status === 'active');
  if (firstActiveIdx === -1) {
    const dealerIdx = r.participants.findIndex((p) => p.isDealer);
    if (dealerIdx >= 0) {
      r.participants[dealerIdx].hands[0].cards = r.participants[dealerIdx].hands[0].cards.map((c) => ({ ...c, faceUp: true }));
    }
    r.phase = 'dealer_turn';
    r.turnIndex = dealerIdx;
    r.lastEvent = 'Junk Chain complete — Dealer turn.';
  } else {
    r.phase = 'player_turns';
    r.turnIndex = firstActiveIdx;
    r.lastEvent = `Junk Chain complete — ${r.participants[firstActiveIdx].name}'s turn.`;
  }
  return r;
}

/**
 * Swap a hand card (slotIndex 0|1|2) with a junk card (junkIndex 0|1).
 */
export function applyJunkSwap(round, slotIndex, junkIndex = null) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  if (r.level === 3 && !p.pressDone) return round;
  if (r.level < 2 && p.isDealer && !r.dealerUpcardChosen) return round;
  if (r.level >= 2 && p.junkDone) return round;

  const cards = p.hands?.[0]?.cards || [];
  const maxSlot = Math.max(0, cards.length - 1);
  const idx = Math.min(maxSlot, Math.max(0, Number(slotIndex) || 0));
  const jIdx = r.level >= 2
    ? (r.junkCards.length === 1
        ? 0
        : (junkIndex !== null && junkIndex !== undefined
            ? (junkIndex === 1 ? 1 : 0)
            : (r.inspectedJunkIndex !== null && r.inspectedJunkIndex !== undefined
                ? r.inspectedJunkIndex
                : 0)))
    : 0;
  const activeJunk = r.level >= 2 ? r.junkCards[jIdx] : r.junkCard;
  if (!activeJunk) return round;

  const removed = { ...cards[idx], faceUp: true };
  cards[idx] = { ...activeJunk };

  if (r.level >= 2) {
    const inspectedList = Array.isArray(r.inspectedJunkIndices) ? r.inspectedJunkIndices : [];
    const wasInspected = inspectedList.length > 0;
    const isTouchMoveBlind = wasInspected && !inspectedList.includes(jIdx);
    const junkLabel = r.junkCards.length === 1 ? 'Junk' : `Junk ${jIdx === 0 ? 'A' : 'B'}`;

    r.junkCards[jIdx] = removed;
    r.junkCard = r.junkCards[0] || null;
    const msgBase = p.isJunkBlind
      ? `${p.name} (Junk-Blind) swapped Card ${idx + 1} blindly with ${junkLabel}`
      : isTouchMoveBlind
        ? `${p.name} swapped Card ${idx + 1} with Blind ${junkLabel} (Touch-Move)`
        : `${p.name} swapped Card ${idx + 1} with ${junkLabel}`;
    return completeJunkTurnL2(r, p, msgBase);
  }

  // Level 1: single swap advances turn
  finalizeLevel1Upcard(r, p, idx);
  r.junkCard = removed;
  r.junkCards = [removed];
  if (p.isDealer) {
    r.lastEvent = `${p.name} (Dealer) swapped Card ${idx + 1} with the Junk Card.`;
    return finishJunkChain(r);
  }
  r.lastEvent = p.isJunkBlind
    ? `${p.name} (Junk-Blind) swapped Card ${idx + 1} blindly with the Junk Card.`
    : `${p.name} swapped Card ${idx + 1} with the Junk Card.`;
  return advanceJunkTurn(r);
}

export function applyJunkSwapBoth(round, swapSlots = null) {
  if (round.phase !== 'junk_chain' || round.level < 2) return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || (r.level === 3 && !p.pressDone) || p.junkDone) return round;
  if (!r.junkCards || r.junkCards.length < 2) return round;
  const cards = p.hands?.[0]?.cards || [];
  if (cards.length < 2) return round;

  let s0 = 0;
  let s1 = 1;
  if (
    Array.isArray(swapSlots) &&
    swapSlots.length >= 2 &&
    swapSlots[0] !== swapSlots[1] &&
    cards[swapSlots[0]] &&
    cards[swapSlots[1]]
  ) {
    s0 = swapSlots[0];
    s1 = swapSlots[1];
  }

  const oldHand0 = { ...cards[s0], faceUp: true };
  const oldHand1 = { ...cards[s1], faceUp: true };
  cards[s0] = { ...r.junkCards[0] };
  cards[s1] = { ...r.junkCards[1] };

  r.junkCards[0] = oldHand0;
  r.junkCards[1] = oldHand1;
  r.junkCard = r.junkCards[0] || null;

  const pairLabel = cards.length === 3 ? `Cards ${s0 + 1} & ${s1 + 1}` : 'both cards';
  const msgBase = p.isJunkBlind
    ? `${p.name} (Junk-Blind) swapped ${pairLabel} blindly with Junk A & B`
    : `${p.name} swapped ${pairLabel} with Junk Cards A & B`;
  return completeJunkTurnL2(r, p, msgBase);
}

export function applyJunkPass(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return finishJunkChain(r);
  if (p.folded) return advanceJunkTurn(r);
  if (r.level === 3 && !p.pressDone) return round;
  if (r.level < 2 && p.isDealer && !r.dealerUpcardChosen) return round;
  if (r.level >= 2 && p.junkDone) {
    return actorNeedsUpcardChoice(r, p) ? round : advanceJunkTurn(r);
  }

  if (r.level >= 2) {
    const msgBase = p.isJunkBlind
      ? `${p.name} (Junk-Blind) passed blindly in the Junk Chain`
      : `${p.name} passed in the Junk Chain`;
    return completeJunkTurnL2(r, p, msgBase);
  }

  r.junkSwappedSlots = isT31Variant(r) ? [false, false, false] : [false, false];
  r.inspectedJunkIndex = null;
  r.inspectedJunkIndices = [];
  if (p.isDealer) {
    r.lastEvent = `${p.name} (Dealer) passed on the Junk Card.`;
    return finishJunkChain(r);
  }
  finalizeLevel1Upcard(r, p, 0);
  r.lastEvent = p.isJunkBlind
    ? `${p.name} (Junk-Blind) passed blindly in the Junk Chain.`
    : `${p.name} passed in the Junk Chain.`;
  return advanceJunkTurn(r);
}

export function applyBlackjackJunkSkip(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return finishJunkChain(r);
  if (p.folded) return advanceJunkTurn(r);
  if (r.level === 3 && !p.pressDone) return round;
  if (r.level < 2 && p.isDealer && !r.dealerUpcardChosen) return round;
  if (r.level >= 2 && p.junkDone) {
    return actorNeedsUpcardChoice(r, p) ? round : advanceJunkTurn(r);
  }

  p.folded = false;
  // Keep hand status 'active' so player_turns still visits this seat before auto-standing silently.

  if (r.level >= 2) {
    const msgBase = p.isDealer
      ? `${p.name} (Dealer) passed in the Junk Chain`
      : `${p.name} passed in the Junk Chain`;
    return completeJunkTurnL2(r, p, msgBase);
  }

  finalizeLevel1Upcard(r, p, 0);
  if (p.isDealer) {
    r.lastEvent = `${p.name} (Dealer) passed on the Junk Card.`;
    return finishJunkChain(r);
  }
  r.lastEvent = `${p.name} passed in the Junk Chain.`;
  return advanceJunkTurn(r);
}

function triggerQuadSplitOnParticipant(r, p) {
  const t31 = isT31Variant(r);
  const target = t31 ? 31 : 21;
  const allCards = p.hands.flatMap((h) => h.cards);
  if (allCards.length !== (t31 ? 6 : 4)) return false;
  const inPlay = activeRoundCards(r);
  p.hasQuadSplit = true;
  p.hands = allCards.map((baseCard) => {
    const { card: down1 } = drawFromSingleDeck(r.deck, inPlay);
    if (down1) inPlay.push(down1);
    let down2 = null;
    if (t31) {
      const res2 = drawFromSingleDeck(r.deck, inPlay);
      down2 = res2.card;
      if (down2) inPlay.push(down2);
    }
    const cards = [
      { ...baseCard, faceUp: true },
      ...(down1 ? [{ ...down1, faceUp: false }] : []),
      ...(down2 ? [{ ...down2, faceUp: false }] : []),
    ];
    const ev = evaluateHand(cards, true, r.level, r.variant);
    return {
      cards,
      isSplit: true,
      isDoubled: false,
      isQuadSplit: true,
      status: ev.total === target ? 'stand' : 'active',
    };
  });
  const firstPlayable = p.hands.findIndex((h) => h.status === 'active');
  p.activeHandIndex = firstPlayable >= 0 ? firstPlayable : 0;
  return true;
}

function advanceTurn(r) {
  const p = r.participants[r.turnIndex];
  if (p) {
    const nextHandIdx = p.hands.findIndex((h, i) => i > p.activeHandIndex && h.status === 'active');
    if (nextHandIdx >= 0) {
      p.activeHandIndex = nextHandIdx;
      return r;
    }
  }
  if (r.phase === 'dealer_turn') {
    r.turnIndex = -1;
    return r;
  }
  for (let i = r.turnIndex + 1; i < r.participants.length; i++) {
    const cand = r.participants[i];
    if (!cand.isDealer && !cand.folded && cand.hands.some((h) => h.status === 'active')) {
      cand.activeHandIndex = cand.hands.findIndex((h) => h.status === 'active');
      r.turnIndex = i;
      return r;
    }
  }
  // All players done -> Dealer's turn (reveal hole card)
  const dealerIdx = r.participants.findIndex((x) => x.isDealer);
  if (dealerIdx >= 0) {
    const d = r.participants[dealerIdx];
    d.hands[0].cards = d.hands[0].cards.map((c) => ({ ...c, faceUp: true }));
    const dEval = evaluateHand(d.hands[0].cards, false, r.level, r.variant);
    if (dEval.isBlackjack && r.level < 2) {
      d.hands[0].status = 'blackjack';
    }
    d.activeHandIndex = 0;
  }
  r.phase = 'dealer_turn';
  r.turnIndex = dealerIdx;
  return r;
}

export function applyPlayerHit(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const t31 = isT31Variant(r);
  const target = t31 ? 31 : 21;
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer) return round;
  const h = p.hands[p.activeHandIndex];
  if (!h || h.status !== 'active') return round;

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  // Check mandatory Quad / Sextuple Split first
  if (!ev.isBust && qualifiesForQuadSplit(p, r.level, r.variant)) {
    triggerQuadSplitOnParticipant(r, p);
    r.lastEvent = `${p.name} hit and triggered a mandatory ${t31 ? 'Sextuple' : 'Quad'} Split!${reshuffleTag}`;
    if (p.hands.every((handItem) => handItem.status !== 'active')) {
      return advanceTurn(r);
    }
    return r;
  }

  if (ev.isBust) {
    h.status = 'bust';
    h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
    r.lastEvent = `${p.name} hit and busted (${ev.total}).${reshuffleTag}`;
    return advanceTurn(r);
  }
  if (ev.total === target) {
    h.status = 'stand';
    const showHitTarget = !t31 && h.cards.every((c) => c.faceUp);
    r.lastEvent = showHitTarget
      ? `${p.name} hit ${target}.${reshuffleTag}`
      : `${p.name} hit.${reshuffleTag}`;
    return advanceTurn(r);
  }
  r.lastEvent = `${p.name} hit.${reshuffleTag}`;
  return r;
}

export function applyPlayerStand(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer || p.folded) {
    return advanceTurn(r);
  }
  const h = p.hands[p.activeHandIndex];
  if (!h || h.status !== 'active') {
    const nextActive = p.hands.findIndex((handItem) => handItem.status === 'active');
    if (nextActive >= 0) {
      p.activeHandIndex = nextActive;
      return r;
    }
    return advanceTurn(r);
  }

  h.status = 'stand';
  r.lastEvent = `${p.name} stood.`;
  return advanceTurn(r);
}

export function applyPlayerSplit(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const t31 = isT31Variant(r);
  const target = t31 ? 31 : 21;
  const p = r.participants[r.turnIndex];
  const isPairSplit = canSplitHand(p, r.level, r.variant);
  const isOverbook = !isPairSplit && canOverbookHand(p, r.level, r.variant);
  if ((!isPairSplit && !isOverbook) || p.isDealer) return round;

  const origCards = p.hands[0].cards;
  const baseCards = t31 ? origCards.slice(0, 3) : origCards.slice(0, 2);
  const keepSecretBase = r.level >= 1;
  const inPlay = activeRoundCards(r);
  const drawCardIntoPlay = () => {
    const { card } = drawFromSingleDeck(r.deck, inPlay);
    if (card) inPlay.push(card);
    return card;
  };

  if (isOverbook) {
    p.overbooked = true;
  }

  const freebet = isFreebetVariant(r);
  const pairIndices = isPairSplit ? findSplitPairIndices(baseCards) : null;
  const splitRankVal = isPairSplit && pairIndices ? cardPointValue(baseCards[pairIndices[0]]?.rank) : 0;
  const isFreeSplit = freebet && isPairSplit && splitRankVal !== 10;

  if (isPairSplit && t31 && pairIndices && pairIndices.length === 2) {
    // Torture 31 Pair Split (2 hands):
    // Hand 1 keeps paired card #1 + the 3rd card + 1 new card; Hand 2 keeps paired card #2 + 2 new cards.
    const [pA, pB] = pairIndices;
    const thirdIdx = [0, 1, 2].find((idx) => idx !== pA && idx !== pB);
    const d1 = drawCardIntoPlay();
    const d2 = drawCardIntoPlay();
    const d3 = drawCardIntoPlay();
    const h1Cards = [
      { ...baseCards[pA], faceUp: !keepSecretBase },
      ...(thirdIdx !== undefined ? [{ ...baseCards[thirdIdx], faceUp: !keepSecretBase }] : []),
      ...(d1 ? [{ ...d1, faceUp: true }] : []),
    ];
    const h2Cards = [
      { ...baseCards[pB], faceUp: !keepSecretBase },
      ...(d2 ? [{ ...d2, faceUp: true }] : []),
      ...(d3 ? [{ ...d3, faceUp: true }] : []),
    ];
    p.hands = [h1Cards, h2Cards].map((handCards, bIdx) => {
      const ev = evaluateHand(handCards, true, r.level, r.variant);
      return {
        cards: handCards,
        isSplit: true,
        isDoubled: false,
        isTripled: false,
        isFreeHand: isFreeSplit && bIdx > 0,
        isFreeDoubled: false,
        isQuadSplit: false,
        isOverbook: false,
        status: ev.total === target ? 'stand' : 'active',
      };
    });
  } else {
    p.hands = baseCards.map((origCard, bIdx) => {
      const dA = drawCardIntoPlay();
      const dB = t31 ? drawCardIntoPlay() : null;
      const handCards = [
        { ...origCard, faceUp: keepSecretBase ? false : true },
        ...(dA ? [{ ...dA, faceUp: true }] : []),
        ...(dB ? [{ ...dB, faceUp: true }] : []),
      ];
      const ev = evaluateHand(handCards, true, r.level, r.variant);
      return {
        cards: handCards,
        isSplit: true,
        isDoubled: false,
        isTripled: false,
        isFreeHand: isFreeSplit && bIdx > 0,
        isFreeDoubled: false,
        isQuadSplit: false,
        isOverbook,
        status: ev.total === target ? 'stand' : 'active',
      };
    });
  }

  // Check mandatory Quad / Sextuple Split immediately after Split/Overbook
  if (qualifiesForQuadSplit(p, r.level, r.variant)) {
    triggerQuadSplitOnParticipant(r, p);
    r.lastEvent = `${p.name} ${isOverbook ? 'overbooked' : 'split'} and triggered a mandatory ${t31 ? 'Sextuple' : 'Quad'} Split!`;
    if (p.hands.every((h) => h.status !== 'active')) {
      return advanceTurn(r);
    }
    return r;
  }

  const firstPlayable = p.hands.findIndex((h) => h.status === 'active');
  p.activeHandIndex = firstPlayable >= 0 ? firstPlayable : 0;
  const handCount = p.hands.length;
  r.lastEvent = isOverbook
    ? `${p.name} overbooked into ${handCount} hands (+1).`
    : isFreeSplit
      ? `${p.name} used a Free Split into ${handCount} hands.`
      : `${p.name} split into ${handCount} hands.`;

  if (p.hands.every((h) => h.status !== 'active')) {
    return advanceTurn(r);
  }
  return r;
}

export function applyPlayerDouble(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer || !canDoubleDown(p, r.level, r.variant)) return round;
  const h = p.hands[p.activeHandIndex];

  const inPlay = activeRoundCards(r);
  const res1 = drawFromSingleDeck(r.deck, inPlay);
  if (!res1.card) return round;

  const freebet = isFreebetVariant(r);
  h.isDoubled = true;
  h.isTripled = false;
  h.isFreeDoubled = freebet;
  h.cards.push({ ...res1.card, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = res1.reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
    r.lastEvent = `${p.name} ${freebet ? 'free-doubled' : 'doubled down'} and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    const allCardsUp = h.cards.every((c) => c.faceUp);
    r.lastEvent = allCardsUp
      ? `${p.name} ${freebet ? 'free-doubled' : 'doubled down'} (${ev.total}).${reshuffleTag}`
      : `${p.name} ${freebet ? 'free-doubled' : 'doubled down'}.${reshuffleTag}`;
  }
  return advanceTurn(r);
}

export function applyPlayerTriple(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer || !canTripleDown(p, r.level, r.variant)) return round;
  const h = p.hands[p.activeHandIndex];

  const inPlay = activeRoundCards(r);
  const res1 = drawFromSingleDeck(r.deck, inPlay);
  if (!res1.card) return round;
  inPlay.push(res1.card);
  const res2 = drawFromSingleDeck(r.deck, inPlay);
  if (!res2.card) return round;
  const reshuffled = res1.reshuffled || res2.reshuffled;

  h.isDoubled = false;
  h.isTripled = true;
  h.cards.push({ ...res1.card, faceUp: true });
  h.cards.push({ ...res2.card, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
    r.lastEvent = `${p.name} tripled down and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    const allCardsUp = h.cards.every((c) => c.faceUp);
    r.lastEvent = allCardsUp
      ? `${p.name} tripled down (${ev.total}).${reshuffleTag}`
      : `${p.name} tripled down.${reshuffleTag}`;
  }
  return advanceTurn(r);
}

export function applyDealerHit(round) {
  if (round.phase !== 'dealer_turn') return round;
  const r = cloneRound(round);
  const t31 = isT31Variant(r);
  const target = t31 ? 31 : 21;
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer) return advanceTurn(r);
  const h = d.hands[d.activeHandIndex];
  if (!h || h.status !== 'active') {
    const nextActive = d.hands.findIndex((handItem) => handItem.status === 'active');
    if (nextActive >= 0) {
      d.activeHandIndex = nextActive;
      return r;
    }
    return advanceTurn(r);
  }
  if (r.level < 2 && !dealerMustHit(h.cards, r.level, r.variant)) return round;

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    r.lastEvent = `${d.name} (Dealer) hit and busted (${ev.total}).${reshuffleTag}`;
    return advanceTurn(r);
  }
  if (ev.total === target) {
    h.status = 'stand';
    r.lastEvent = `${d.name} (Dealer) hit ${target}.${reshuffleTag}`;
    return advanceTurn(r);
  }
  r.lastEvent = `${d.name} (Dealer) hit (${ev.total}).${reshuffleTag}`;
  return r;
}

export function applyDealerStand(round) {
  if (round.phase !== 'dealer_turn') return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer) {
    r.turnIndex = -1;
    return r;
  }
  const h = d.hands[d.activeHandIndex];
  if (!h) {
    return advanceTurn(r);
  }
  if (r.level < 2 && h.status === 'active' && dealerMustHit(h.cards, r.level, r.variant)) return round;
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  if (h.status === 'active') {
    h.status = ev.isBust ? 'bust' : 'stand';
  }
  r.lastEvent = `${d.name} (Dealer) stood (${ev.total}).`;
  return advanceTurn(r);
}

export function applyDealerSplit(round) {
  if (round.phase !== 'dealer_turn' || round.level < 2) return round;
  const r = cloneRound(round);
  const t31 = isT31Variant(r);
  const target = t31 ? 31 : 21;
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer || !canSplitHand(d, r.level, r.variant)) return round;

  const origCards = d.hands[0].cards;
  const baseCards = t31 ? origCards.slice(0, 3) : origCards.slice(0, 2);

  const inPlay = activeRoundCards(r);
  const drawCardIntoPlay = () => {
    const { card } = drawFromSingleDeck(r.deck, inPlay);
    if (card) inPlay.push(card);
    return card;
  };

  const freebet = isFreebetVariant(r);
  const pairIndices = findSplitPairIndices(baseCards);
  const splitRankVal = pairIndices ? cardPointValue(baseCards[pairIndices[0]]?.rank) : 0;
  const isFreeSplit = freebet && splitRankVal !== 10;

  if (t31 && pairIndices && pairIndices.length === 2) {
    const [pA, pB] = pairIndices;
    const thirdIdx = [0, 1, 2].find((idx) => idx !== pA && idx !== pB);
    const d1 = drawCardIntoPlay();
    const d2 = drawCardIntoPlay();
    const d3 = drawCardIntoPlay();
    const h1Cards = [
      { ...baseCards[pA], faceUp: true },
      ...(thirdIdx !== undefined ? [{ ...baseCards[thirdIdx], faceUp: true }] : []),
      ...(d1 ? [{ ...d1, faceUp: true }] : []),
    ];
    const h2Cards = [
      { ...baseCards[pB], faceUp: true },
      ...(d2 ? [{ ...d2, faceUp: true }] : []),
      ...(d3 ? [{ ...d3, faceUp: true }] : []),
    ];
    d.hands = [h1Cards, h2Cards].map((handCards, bIdx) => {
      const ev = evaluateHand(handCards, true, r.level, r.variant);
      return {
        cards: handCards,
        isSplit: true,
        isDoubled: false,
        isTripled: false,
        isFreeHand: isFreeSplit && bIdx > 0,
        isFreeDoubled: false,
        isQuadSplit: false,
        status: ev.total === target ? 'stand' : 'active',
      };
    });
  } else {
    d.hands = baseCards.map((origCard, bIdx) => {
      const dA = drawCardIntoPlay();
      const dB = t31 ? drawCardIntoPlay() : null;
      const handCards = [
        { ...origCard, faceUp: true },
        ...(dA ? [{ ...dA, faceUp: true }] : []),
        ...(dB ? [{ ...dB, faceUp: true }] : []),
      ];
      const ev = evaluateHand(handCards, true, r.level, r.variant);
      return {
        cards: handCards,
        isSplit: true,
        isDoubled: false,
        isTripled: false,
        isFreeHand: isFreeSplit && bIdx > 0,
        isFreeDoubled: false,
        isQuadSplit: false,
        status: ev.total === target ? 'stand' : 'active',
      };
    });
  }

  const firstPlayable = d.hands.findIndex((h) => h.status === 'active');
  d.activeHandIndex = firstPlayable >= 0 ? firstPlayable : 0;
  r.lastEvent = isFreeSplit
    ? `${d.name} (Dealer) used a Free Split into ${d.hands.length} hands.`
    : `${d.name} (Dealer) split into ${d.hands.length} hands.`;

  if (d.hands.every((h) => h.status !== 'active')) {
    return advanceTurn(r);
  }
  return r;
}

export function applyDealerDouble(round) {
  if (round.phase !== 'dealer_turn' || round.level < 2) return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer || !canDoubleDown(d, r.level, r.variant)) return round;
  const h = d.hands[d.activeHandIndex];

  const inPlay = activeRoundCards(r);
  const res1 = drawFromSingleDeck(r.deck, inPlay);
  if (!res1.card) return round;

  const freebet = isFreebetVariant(r);
  h.isDoubled = true;
  h.isTripled = false;
  h.isFreeDoubled = freebet;
  h.cards.push({ ...res1.card, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = res1.reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    r.lastEvent = `${d.name} (Dealer) ${freebet ? 'free-doubled' : 'doubled down'} and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    r.lastEvent = `${d.name} (Dealer) ${freebet ? 'free-doubled' : 'doubled down'} (${ev.total}).${reshuffleTag}`;
  }
  return advanceTurn(r);
}

export function applyDealerTriple(round) {
  if (round.phase !== 'dealer_turn' || round.level < 2) return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer || !canTripleDown(d, r.level, r.variant)) return round;
  const h = d.hands[d.activeHandIndex];

  const inPlay = activeRoundCards(r);
  const res1 = drawFromSingleDeck(r.deck, inPlay);
  if (!res1.card) return round;
  inPlay.push(res1.card);
  const res2 = drawFromSingleDeck(r.deck, inPlay);
  if (!res2.card) return round;
  const reshuffled = res1.reshuffled || res2.reshuffled;

  h.isDoubled = false;
  h.isTripled = true;
  h.cards.push({ ...res1.card, faceUp: true });
  h.cards.push({ ...res2.card, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    r.lastEvent = `${d.name} (Dealer) tripled down and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    r.lastEvent = `${d.name} (Dealer) tripled down (${ev.total}).${reshuffleTag}`;
  }
  return advanceTurn(r);
}

// Blackjack strictly beats non-Blackjack target totals (A-10-10 > other 31 in T31; A-10 > 3+-card 21 in Normal)
function handScoreRank(ev, variant = 'normal') {
  if (!ev) return 0;
  if (ev.isBust) return -1;
  if (isT31Variant(variant)) {
    return ev.isBlackjack ? 32 : ev.total;
  }
  return ev.isBlackjack ? 22 : ev.total;
}

function compareQuadHandVsDealer(qEval, dealerHandEvals, variant = 'normal') {
  if (qEval.isBust) return 'loss';
  const qRank = handScoreRank(qEval, variant);
  if (dealerHandEvals.length === 1) {
    const de = dealerHandEvals[0];
    if (de.isBust) return 'win';
    const dRank = handScoreRank(de, variant);
    if (qRank > dRank) return 'win';
    if (qRank === dRank) return 'push';
    return 'loss';
  }
  // 2 Dealer hands (Dealer Split)
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  for (const de of dealerHandEvals) {
    const dRank = handScoreRank(de, variant);
    if (de.isBust || qRank > dRank) wins += 1;
    else if (qRank === dRank) pushes += 1;
    else losses += 1;
  }
  if (wins >= 1 && losses === 0) return 'win';
  if (losses >= 1 && wins === 0) return 'loss';
  return 'push';
}

function evaluateForfeits(s, r, validForfeits) {
  const lfs = validForfeits.length > 0 ? validForfeits[0].threshold : null;
  if (lfs === null) return null;

  const hfs = r.level >= 2 && validForfeits.length > 0
    ? validForfeits[validForfeits.length - 1].threshold
    : null;

  // Level 2 & 3: hitting HFS immediately triggers Highest Forfeit (HF) and resets score to 0
  if (hfs !== null && s.score >= hfs) {
    const fpAwarded = validForfeits.length;
    s.fp = (s.fp || 0) + fpAwarded;
    const hfEntry = validForfeits[validForfeits.length - 1];
    const triggered = {
      roundNumber: r.roundNumber,
      tier: validForfeits.length,
      threshold: hfs,
      label: hfEntry.label || `Highest Forfeit (HF)`,
      fpAwarded,
      isHF: true,
    };
    s.forfeitsDone = [...(s.forfeitsDone || []), triggered];
    s.score = 0;
    s.forfeitArmed = false;
    s.peakScore = 0;
    return triggered;
  }

  if (s.score >= lfs) {
    s.forfeitArmed = true;
    s.peakScore = Math.max(s.peakScore || 0, s.score);
  } else if (s.forfeitArmed) {
    s.peakScore = Math.max(s.peakScore || 0, s.score);
  }

  if (s.forfeitArmed && s.score <= 0) {
    let tierIdx = 0;
    for (let i = 0; i < validForfeits.length; i++) {
      if ((s.peakScore || 0) >= validForfeits[i].threshold) {
        tierIdx = i;
      }
    }
    const fpAwarded = tierIdx + 1;
    s.fp = (s.fp || 0) + fpAwarded;
    const triggered = {
      roundNumber: r.roundNumber,
      tier: tierIdx + 1,
      threshold: validForfeits[tierIdx].threshold,
      label: validForfeits[tierIdx].label || `Forfeit #${tierIdx + 1}`,
      fpAwarded,
      isHF: false,
    };
    s.forfeitsDone = [...(s.forfeitsDone || []), triggered];
    s.forfeitArmed = false;
    s.peakScore = 0;
    return triggered;
  }
  return null;
}

function checkLastStandingElimination(s, validForfeits, options) {
  const ec = options?.endCondition;
  if (!ec || ec.type !== 'last_standing') return false;
  const elimType = ec.eliminationType || 'forfeit_out';
  const elimVal = Math.max(1, Number(ec.eliminationValue) || validForfeits.length || 1);
  if (elimType === 'fp_out') {
    return (s.fp || 0) >= elimVal;
  }
  return (s.forfeitsDone?.length || 0) >= elimVal;
}

/**
 * Settle the round: reveal all cards, compute Absolute (=) then Relative (+/-),
 * apply Level 2 Standard Floor / Breakthrough clamping, and evaluate Forfeits.
 */
export function settleRound(round, seats, forfeits = [], options = {}) {
  const r = cloneRound(round);
  const t31 = isT31Variant(r);
  const tripleMult = t31 ? 3 : 2;
  r.phase = 'round_over';
  r.turnIndex = -1;
  r.participants.forEach((p) => {
    if (p.folded) return;
    p.hands.forEach((h) => {
      h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
    });
  });

  const seatMap = new Map(seats.map((s) => [s.seat, { ...s }]));

  if (r.level === 0) {
    const dealer = r.participants.find((p) => p.isDealer);
    const dEval = evaluateHand(dealer.hands[0].cards, false, 0, r.variant);
    const dRank = handScoreRank(dEval, r.variant);

    const playerEvals = r.participants
      .filter((p) => !p.isDealer)
      .map((p) => ({ p, ev: evaluateHand(p.hands[0].cards, false, 0, r.variant) }));

    for (const { p, ev } of playerEvals) {
      const s = seatMap.get(p.seat);
      const before = s.score || 0;
      let outcome = 'push';
      let after = before;
      let deltaText = 'Push (=0)';
      const pRank = handScoreRank(ev, r.variant);

      if (ev.isBlackjack && (dEval.isBust || pRank > dRank)) {
        outcome = 'blackjack';
        after = -1;
        deltaText = 'BJ (=-1)';
      } else if (ev.isBlackjack && pRank === dRank) {
        outcome = 'push';
        after = 0;
        deltaText = 'Push (=0)';
      } else if (ev.isBust) {
        outcome = 'bust';
        after = before + 1;
        deltaText = 'Bust (+1)';
      } else if (dEval.isBust) {
        outcome = 'push';
        after = 0;
        deltaText = 'Push (=0)';
      } else if (pRank < dRank) {
        outcome = 'loss';
        after = before + 1;
        deltaText = 'Loss (+1)';
      } else {
        outcome = 'push';
        after = 0;
        deltaText = 'Push (=0)';
      }

      s.score = after;
      p.hands[0].outcome = outcome;
      p.roundOutcome = outcome;
      p.scoreBefore = before;
      p.scoreAfter = after;
      p.scoreDeltaText = deltaText;
    }

    const ds = seatMap.get(dealer.seat);
    const dBefore = ds.score || 0;
    let dOutcome = 'push';
    let dAfter = 0;
    let dDeltaText = 'Push (=0)';
    const nonBustedPlayers = playerEvals.filter((x) => !x.ev.isBust);
    if (dEval.isBlackjack) {
      dOutcome = 'blackjack';
      dAfter = -1;
      dDeltaText = 'BJ (=-1)';
    } else if (dEval.isBust) {
      dOutcome = 'bust';
      dAfter = dBefore + 1;
      dDeltaText = 'Bust (+1)';
    } else if (nonBustedPlayers.length > 0 && nonBustedPlayers.every((x) => handScoreRank(x.ev, r.variant) > dRank)) {
      dOutcome = 'loss';
      dAfter = dBefore + 1;
      dDeltaText = 'Loss (+1)';
    }
    ds.score = dAfter;
    dealer.hands[0].outcome = dOutcome;
    dealer.roundOutcome = dOutcome;
    dealer.scoreBefore = dBefore;
    dealer.scoreAfter = dAfter;
    dealer.scoreDeltaText = dDeltaText;

    r.lastEvent = `Round ${r.roundNumber} complete.`;
    return { round: r, nextSeats: seats.map((s) => seatMap.get(s.seat)) };
  }

  const validForfeits = (forfeits || [])
    .map((f) => ({ ...f, threshold: Number(f.threshold) }))
    .filter((f) => Number.isFinite(f.threshold) && f.threshold > 0)
    .sort((a, b) => a.threshold - b.threshold);

  if (r.level === 1) {
    const allHands = [];
    r.participants.forEach((p) => {
      if (p.folded) return;
      p.hands.forEach((h, hIdx) => {
        const ev = evaluateHand(h.cards, h.isSplit, 1, r.variant);
        allHands.push({ p, h, hIdx, ev });
      });
    });

    const nonBusted = allHands.filter((item) => !item.ev.isBust);
    const maxRank = nonBusted.length ? Math.max(...nonBusted.map((x) => handScoreRank(x.ev, r.variant))) : null;
    const minRank = nonBusted.length ? Math.min(...nonBusted.map((x) => handScoreRank(x.ev, r.variant))) : null;

    for (const item of allHands) {
      const rank = handScoreRank(item.ev, r.variant);
      if (item.ev.isBlackjack) item.h.outcome = 'blackjack';
      else if (item.ev.isBust) item.h.outcome = 'bust';
      else if (maxRank !== null && rank === maxRank) item.h.outcome = 'win';
      else if (minRank !== null && rank === minRank && minRank < maxRank) item.h.outcome = 'loss';
      else item.h.outcome = 'push';
    }

    for (const p of r.participants) {
      const s = seatMap.get(p.seat);
      const before = s.score || 0;

      if (p.folded) {
        s.score = before;
        s.junkBlind = true;
        p.roundOutcome = 'folded';
        p.scoreBefore = before;
        p.scoreAfter = before;
        p.scoreDeltaText = 'Folded (0)';
        p.triggeredForfeit = null;
        continue;
      }

      s.junkBlind = false;
      s.consecutiveFolds = 0;

      const outcomes = p.hands.map((h) => h.outcome);
      const numBJ = outcomes.filter((o) => o === 'blackjack').length;
      const numWin = outcomes.filter((o) => o === 'win').length;
      const numPush = outcomes.filter((o) => o === 'push').length;
      const numLoss = outcomes.filter((o) => o === 'loss').length;
      const numBust = outcomes.filter((o) => o === 'bust').length;

      let score = before;
      const parts = [];
      const isCleanSplit = p.hands.length >= 2 && p.hands.every((h) => h.isSplit && !h.isOverbook);
      const wonAllSplitsL1 = isCleanSplit && p.hands.every((h) => h.outcome === 'win' || h.outcome === 'blackjack');

      if (numBJ >= 2) {
        score = -2 * numBJ;
        parts.push(`${numBJ}× BJ (=${score})`);
      } else if (wonAllSplitsL1) {
        if (p.hands.length === 3) {
          score = -4;
          parts.push('Triple Split Sweep (=-4)');
        } else {
          score = -3;
          parts.push('Split Sweep (=-3)');
        }
      } else {
        if (numBJ > 0 || numWin > 0) {
          score = -2 * numBJ - numWin;
          if (numBJ > 0) parts.push(numBJ > 1 ? `${numBJ}× BJ` : 'BJ');
          if (numWin > 0) parts.push(numWin > 1 ? `${numWin} Wins` : 'Win');
          parts[parts.length - 1] += ` (=${score})`;
        } else if (numPush > 0) {
          score = 0;
          parts.push('Push (=0)');
        }

        if (numLoss > 0) {
          score += numLoss;
          parts.push(numLoss > 1 ? `${numLoss} Losses (+${numLoss})` : 'Loss (+1)');
        }
        if (numBust > 0) {
          score += numBust;
          parts.push(numBust > 1 ? `${numBust} Busts (+${numBust})` : 'Bust (+1)');
        }
      }

      s.score = score;
      const triggered = evaluateForfeits(s, r, validForfeits);
      if (checkLastStandingElimination(s, validForfeits, options)) {
        s.eliminated = true;
        s.eliminatedRound = r.roundNumber;
        p.eliminatedNow = true;
      }
      p.roundOutcome = outcomes.join(' / ');
      p.scoreBefore = before;
      p.scoreAfter = score;
      p.scoreDeltaText = parts.join(' ');
      p.triggeredForfeit = triggered;
    }

    r.lastEvent = `Round ${r.roundNumber} settled.`;
    return { round: r, nextSeats: seats.map((s) => seatMap.get(s.seat)) };
  }

  // ---------------- LEVEL 2 & LEVEL 3 SETTLEMENT ----------------
  const isL3 = r.level === 3;
  const isFreebet = isFreebetVariant(r);
  const dealer = r.participants.find((p) => p.isDealer);
  const dealerHandEvals = dealer.hands.map((h) => evaluateHand(h.cards, h.isSplit, r.level, r.variant));

  // In Torture Freebet, if the Dealer busts out with exact 22, all live non-BJ player hands Push (+1)
  const dealerGot22 =
    isFreebet &&
    dealerHandEvals.length > 0 &&
    dealerHandEvals.every((de) => de.isBust) &&
    dealerHandEvals.some((de) => de.total === 22);
  r.dealerGot22 = dealerGot22;

  // Standard (non-Quad/Sextuple-Split, non-folded) hands compete across the table
  const stdHands = [];
  r.participants.forEach((p) => {
    if (p.folded || p.hasQuadSplit) return;
    p.hands.forEach((h, hIdx) => {
      const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
      stdHands.push({ p, h, hIdx, ev });
    });
  });

  const stdNonBusted = stdHands.filter((x) => !x.ev.isBust);
  const stdMaxRank = stdNonBusted.length ? Math.max(...stdNonBusted.map((x) => handScoreRank(x.ev, r.variant))) : null;
  const stdMinRank = stdNonBusted.length ? Math.min(...stdNonBusted.map((x) => handScoreRank(x.ev, r.variant))) : null;

  for (const item of stdHands) {
    const rank = handScoreRank(item.ev, r.variant);
    if (item.ev.isBlackjack) item.h.outcome = 'blackjack';
    else if (item.ev.isBust) item.h.outcome = 'bust';
    else if (dealerGot22 && !item.p.isDealer) item.h.outcome = 'push';
    else if (stdMaxRank !== null && rank === stdMaxRank) item.h.outcome = 'win';
    else if (stdMinRank !== null && rank === stdMinRank && minMaxDiff(stdMinRank, stdMaxRank)) item.h.outcome = 'loss';
    else item.h.outcome = 'push';
  }

  function minMaxDiff(mn, mx) {
    return mn !== null && mx !== null && mn < mx;
  }

  // Check Dealer No-BJ Win: Dealer holds sole or tied stdMaxRank without BJ & no standard Player busted
  const anyStdPlayerBust = stdHands.some((x) => !x.p.isDealer && x.ev.isBust);
  const dealerHasNoBjWin =
    stdMaxRank !== null &&
    !anyStdPlayerBust &&
    dealerHandEvals.some((de) => !de.isBust && !de.isBlackjack && handScoreRank(de, r.variant) === stdMaxRank);

  // Count standard Blackjack participants
  const bjParticipantCount = r.participants.filter(
    (p) => !p.folded && !p.hasQuadSplit && p.hands.some((h) => h.outcome === 'blackjack')
  ).length;

  const lfsForFreefall = validForfeits.length > 0 ? validForfeits[0].threshold : 3;
  const curse = isL3 ? describeCurse(r.curseCard) : null;

  const computeCurseDelta = (p, quadPushed = false, stdPushCount = 0) => {
    if (!isL3 || !curse) return 0;
    const allFinalCards = p.hands.flatMap((h) => h.cards || []);
    if (curse.suit === 's') {
      return allFinalCards.filter((c) => c.rank === curse.rank).length;
    }
    if (curse.suit === 'h') {
      return -allFinalCards.filter((c) => c.rank === curse.rank).length;
    }
    if (curse.suit === 'd') {
      return allFinalCards.filter((c) => c.suit === 'd').length;
    }
    if (curse.suit === 'c') {
      return (stdPushCount > 0 || quadPushed) ? 1 : 0;
    }
    return 0;
  };

  for (const p of r.participants) {
    const s = seatMap.get(p.seat);
    const before = s.score || 0;
    const prevFloor = s.activeFloor ?? STANDARD_FLOOR_L2;
    const parts = [];
    let breakthrough = false;

    if (p.folded) {
      p.pressed = false;
      s.score = before;
      s.junkBlind = true;
      p.roundOutcome = 'folded';
      p.scoreBefore = before;
      p.scoreAfter = before;
      p.activeFloorBefore = prevFloor;
      p.activeFloorAfter = prevFloor;
      p.scoreDeltaText = 'Folded (0)';
      p.triggeredForfeit = null;
      continue;
    }

    s.junkBlind = false;
    s.consecutiveFolds = 0;

    if (p.hasQuadSplit) {
      const totalSplitHands = t31 ? 6 : 4;
      let quadW = 0;
      let quadP = 0;
      let quadL = 0;
      const evals = p.hands.map((h) => evaluateHand(h.cards, true, r.level, r.variant));
      p.hands.forEach((h, idx) => {
        let res = compareQuadHandVsDealer(evals[idx], dealerHandEvals, r.variant);
        if (dealerGot22 && !evals[idx].isBlackjack && !evals[idx].isBust) {
          res = 'push';
        }
        h.outcome = res;
        if (res === 'win') quadW += 1;
        else if (res === 'push') quadP += 1;
        else quadL += 1;
      });

      const allBJs = evals.every((e) => e.isBlackjack);
      const all21s = evals.every((e) => e.is21);
      let base = before;

      if (allBJs) {
        base = -8;
        breakthrough = true;
        parts.push('God Hand (=-8)');
      } else if (all21s) {
        base = -7;
        breakthrough = true;
        parts.push('Apex Hand (=-7)');
      } else if (quadW === totalSplitHands && quadP === 0 && quadL === 0) {
        base = -5;
        breakthrough = true;
        parts.push(`True Sweep ${totalSplitHands}-0-0 (=-5)`);
      } else if (quadW === 0 && quadP === 0 && quadL === totalSplitHands) {
        base = Math.max(lfsForFreefall, before + 3);
        parts.push(`Freefall 0-0-${totalSplitHands} (=${base})`);
      } else {
        base = quadL - quadW;
        parts.push(`${t31 ? 'Sextuple' : 'Quad'} ${quadW}-${quadP}-${quadL} (=${base})`);
      }

      const freebetQuadPush = dealerGot22 && !breakthrough && quadP > 0 ? quadP : 0;
      if (freebetQuadPush > 0) {
        parts.push(freebetQuadPush > 1 ? `${freebetQuadPush}× Dealer 22 Push (+${freebetQuadPush})` : 'Dealer 22 Push (+1)');
      }

      const overbookPenalty = isL3 && p.overbooked ? 1 : 0;
      if (overbookPenalty > 0) parts.push('Overbook (+1)');

      const curseDelta = computeCurseDelta(p, !breakthrough && quadP > 0 && quadW === quadL, 0);
      if (curseDelta !== 0) {
        parts.push(`Curse ${curse.shortLabel} (${curseDelta > 0 ? '+' : ''}${curseDelta})`);
      }

      const rawScore = base + freebetQuadPush + overbookPenalty + curseDelta;
      let score = breakthrough ? rawScore : Math.max(prevFloor, rawScore);
      let nextFloor = prevFloor;
      if (score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
      else if (breakthrough) nextFloor = Math.min(prevFloor, score);

      s.score = score;
      const triggered = evaluateForfeits(s, r, validForfeits);
      if (checkLastStandingElimination(s, validForfeits, options)) {
        s.eliminated = true;
        s.eliminatedRound = r.roundNumber;
        p.eliminatedNow = true;
      }
      if (s.score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
      s.activeFloor = nextFloor;
      p.roundOutcome = `${quadW}-${quadP}-${quadL}`;
      p.scoreBefore = before;
      p.scoreAfter = s.score;
      p.activeFloorBefore = prevFloor;
      p.activeFloorAfter = nextFloor;
      p.scoreDeltaText = parts.join(' ');
      p.triggeredForfeit = triggered;
      continue;
    }

    // Standard Level 2 / 3 scoring:
    // Absolute (=), Relative (+/-), Press (2× Rel), Overbook (+1), Curse, Floor, Forfeit
    let base = before;
    const totalPushes = p.hands.filter((h) => h.outcome === 'push').length;

    let rel = 0;
    if (totalPushes > 0) {
      if (dealerGot22 && !p.isDealer) {
        rel += totalPushes;
        parts.push(totalPushes > 1 ? `${totalPushes}× Dealer 22 Push (+${totalPushes})` : 'Dealer 22 Push (+1)');
      } else {
        parts.push(totalPushes > 1 ? `${totalPushes}× Push (+0)` : 'Push (+0)');
      }
    }
    const bjCount = p.hands.filter((h) => h.outcome === 'blackjack').length;
    const isCleanSplit = !p.hasQuadSplit && !p.overbooked && p.hands.length >= 2 && p.hands.every((h) => h.isSplit && !h.isOverbook);
    const wonAllSplits = isCleanSplit && p.hands.every((h) => h.outcome === 'win' || h.outcome === 'blackjack');
    let splitSweepTriggered = false;

    if (bjCount >= 2 && !p.overbooked) {
      base = -4;
      breakthrough = true;
      parts.push(bjCount >= 3 ? `${bjCount}× BJ (=-4)` : 'Two Blackjacks (=-4)');
    } else if (wonAllSplits) {
      splitSweepTriggered = true;
      if (p.hands.length >= 3) {
        base = -4;
        breakthrough = true;
        parts.push('Triple Split Sweep (=-4)');
      } else {
        base = Math.min(prevFloor, -3);
        parts.push('Split Sweep (=-3)');
      }
    } else if (bjCount > 0) {
      if (bjCount >= 2 && p.overbooked) {
        // Overbooking cannot achieve Two Blackjacks (=-4); counts as normal Blackjacks
        rel -= 2 * bjCount;
        parts.push(`${bjCount}× BJ (${-2 * bjCount})`);
      } else if (bjParticipantCount === 1) {
        rel -= 3;
        parts.push('Sole BJ (-3)');
      } else {
        rel -= 2 * bjCount;
        parts.push(bjCount > 1 ? `${bjCount}× BJ (${-2 * bjCount})` : 'BJ (-2)');
      }
    }

    // Asymmetric Loss Shield:
    // - Double (or Free Double): Win -2 (2×) / Loss or Bust +1 (1× shielded)
    // - Triple: Win -3 (3×) / Loss or Bust +2 (2× shielded)
    // - Free Split Hand 2: Win -1 / Loss or Bust +0
    const handWinMult = (h) => (h.isTripled ? 3 : ((h.isDoubled || h.isFreeDoubled) ? 2 : 1));
    const handLossMult = (h) => (h.isFreeHand ? 0 : (h.isTripled ? 2 : 1));

    // Wins (skipped if Two Blackjacks / Split Sweep already resolved all split hands as Absolute =)
    const winHands = (bjCount >= 2 && !p.overbooked) || splitSweepTriggered
      ? []
      : p.hands.filter((h) => h.outcome === 'win');
    if (winHands.length > 0) {
      if (p.isDealer && dealerHasNoBjWin) {
        const leadMult = Math.max(2, handWinMult(winHands[0]));
        rel -= leadMult;
        parts.push(leadMult > 2 ? `3× Dealer Win (-${leadMult})` : 'Dealer No-BJ Win (-2)');
        for (let i = 1; i < winHands.length; i++) {
          const wh = winHands[i];
          const m = handWinMult(wh);
          const wv = -m;
          rel += wv;
          if (wh.isFreeDoubled) parts.push('Free Double Win (-2)');
          else parts.push(m > 1 ? `${m}× Win (${wv})` : 'Win (-1)');
        }
      } else {
        winHands.forEach((h) => {
          const m = handWinMult(h);
          const wv = -m;
          rel += wv;
          if (h.isFreeDoubled) parts.push('Free Double Win (-2)');
          else parts.push(m > 1 ? `${m}× Win (${wv})` : 'Win (-1)');
        });
      }
    }

    // Busts
    p.hands.filter((h) => h.outcome === 'bust').forEach((h) => {
      if (h.isFreeHand) {
        parts.push('Free Split Bust (+0)');
      } else if (h.isFreeDoubled) {
        rel += 1;
        parts.push('Free Double Bust (+1)');
      } else if (h.isTripled) {
        rel += 2;
        parts.push('3× Bust (+2)');
      } else if (h.isDoubled) {
        rel += 1;
        parts.push('2× Bust (+1)');
      } else {
        rel += 1;
        parts.push('Bust (+1)');
      }
    });

    // Losses
    const lossHands = p.hands.filter((h) => h.outcome === 'loss');
    if (lossHands.length > 0) {
      if (!p.isDealer && dealerHasNoBjWin) {
        const firstPaidIdx = lossHands.findIndex((h) => !h.isFreeHand);
        lossHands.forEach((h, idx) => {
          if (h.isFreeHand) {
            parts.push('Free Split Loss (+0)');
          } else if (idx === firstPaidIdx) {
            rel += 2;
            parts.push('Lose No-BJ Dealer (+2)');
          } else if (h.isFreeDoubled) {
            rel += 1;
            parts.push('Free Double Loss (+1)');
          } else if (h.isTripled) {
            rel += 2;
            parts.push('3× Loss (+2)');
          } else if (h.isDoubled) {
            rel += 1;
            parts.push('2× Loss (+1)');
          } else {
            rel += 1;
            parts.push('Loss (+1)');
          }
        });
        if (firstPaidIdx === -1) {
          const tiedDealerHigh = p.hands.some((h) => {
            const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
            return !ev.isBust && handScoreRank(ev, r.variant) === stdMaxRank;
          });
          if (!tiedDealerHigh) {
            rel += 2;
            parts.push('Lose No-BJ Dealer (+2)');
          }
        }
      } else {
        lossHands.forEach((h) => {
          if (h.isFreeHand) {
            parts.push('Free Split Loss (+0)');
          } else if (h.isFreeDoubled) {
            rel += 1;
            parts.push('Free Double Loss (+1)');
          } else if (h.isTripled) {
            rel += 2;
            parts.push('3× Loss (+2)');
          } else if (h.isDoubled) {
            rel += 1;
            parts.push('2× Loss (+1)');
          } else {
            rel += 1;
            parts.push('Loss (+1)');
          }
        });
      }
    } else if (!p.isDealer && dealerHasNoBjWin) {
      const tiedDealerHigh = p.hands.some((h) => {
        const ev = evaluateHand(h.cards, h.isSplit, r.level, r.variant);
        return !ev.isBust && handScoreRank(ev, r.variant) === stdMaxRank;
      });
      if (!tiedDealerHigh) {
        rel += 2;
        parts.push('Lose No-BJ Dealer (+2)');
      }
    }

    // Press (doubles Relative +/- modifiers)
    if (isL3 && p.pressed) {
      rel *= 2;
      parts.push('Press (×2 Rel)');
    }

    // Overbooking (+1 penalty)
    const overbookPenalty = isL3 && p.overbooked ? 1 : 0;
    if (overbookPenalty > 0) {
      parts.push('Overbook (+1)');
    }

    // Table Curse
    const curseDelta = computeCurseDelta(p, false, totalPushes);
    if (curseDelta !== 0) {
      parts.push(`Curse ${curse.shortLabel} (${curseDelta > 0 ? '+' : ''}${curseDelta})`);
    }

    const rawScore = base + rel + overbookPenalty + curseDelta;
    const score = breakthrough ? rawScore : Math.max(prevFloor, rawScore);
    let nextFloor = prevFloor;
    if (score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
    else if (breakthrough) nextFloor = Math.min(prevFloor, score);

    s.score = score;
    const triggered = evaluateForfeits(s, r, validForfeits);
    if (checkLastStandingElimination(s, validForfeits, options)) {
      s.eliminated = true;
      s.eliminatedRound = r.roundNumber;
      p.eliminatedNow = true;
    }
    if (s.score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
    s.activeFloor = nextFloor;

    p.roundOutcome = p.hands.map((h) => h.outcome).join(' / ');
    p.scoreBefore = before;
    p.scoreAfter = s.score;
    p.activeFloorBefore = prevFloor;
    p.activeFloorAfter = nextFloor;
    p.scoreDeltaText = parts.join(' ');
    p.triggeredForfeit = triggered;
  }

  r.lastEvent = dealerGot22
    ? `Round ${r.roundNumber} settled — Dealer 22 Push (+1)!`
    : `Round ${r.roundNumber} settled.`;
  return { round: r, nextSeats: seats.map((s) => seatMap.get(s.seat)) };
}

// ---------------- Bot AI Decisions ----------------

/**
 * Gather only FAIR information visible to `actor`:
 * - Actor's own cards (both hidden and faceUp)
 * - Other seats' faceUp cards only
 * - Any Junk Cards actor has inspected during the current Junk turn
 */
function buildBotKnowledge(round, actor) {
  const t31 = isT31Variant(round);
  const target = t31 ? 31 : 21;
  const seenCounts = new Map();
  const seenRankCounts = new Map();
  let seenTotal = 0;

  const markCard = (c) => {
    if (!c || !c.rank || !c.suit) return;
    const key = `${c.rank}${c.suit}`;
    if (seenCounts.has(key)) return;
    seenCounts.set(key, c);
    seenRankCounts.set(c.rank, (seenRankCounts.get(c.rank) || 0) + 1);
    seenTotal += 1;
  };

  for (const p of (round?.participants || [])) {
    const isSelf = p.seat === actor.seat;
    for (const h of (p.hands || [])) {
      for (const c of (h.cards || [])) {
        if (isSelf || c.faceUp) markCard(c);
      }
    }
  }
  if (Array.isArray(round?.splitDiscards)) {
    for (const c of round.splitDiscards) {
      if (c && c.faceUp) markCard(c);
    }
  }

  if (round?.phase === 'junk_chain') {
    if (round.level === 1 && round.junkCard && !actor.isJunkBlind) {
      markCard(round.junkCard);
    } else if (round.level >= 2 && Array.isArray(round.junkCards) && !actor.isJunkBlind) {
      const inspected = Array.isArray(round.inspectedJunkIndices) ? round.inspectedJunkIndices : [];
      for (const idx of inspected) {
        if (round.junkCards[idx]) markCard(round.junkCards[idx]);
      }
    }
  }

  // Remaining 52-card single-round deck distribution
  const remainingByVal = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 };
  let remainingTotal = 0;
  for (const r of TB_RANKS) {
    const left = Math.max(0, 4 - (seenRankCounts.get(r) || 0));
    const v = cardPointValue(r);
    remainingByVal[v] = (remainingByVal[v] || 0) + left;
    remainingTotal += left;
  }

  const tenShare = remainingTotal > 0 ? remainingByVal[10] / remainingTotal : (16 / 52);
  const lowShare = remainingTotal > 0
    ? (remainingByVal[2] + remainingByVal[3] + remainingByVal[4] + remainingByVal[5] + remainingByVal[6]) / remainingTotal
    : (20 / 52);

  // Average unknown card point value from remaining deck
  let avgHiddenVal = 7.3;
  if (remainingTotal > 0) {
    let sum = 0;
    for (const v of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      sum += (v === 11 ? 9.5 : v) * remainingByVal[v];
    }
    avgHiddenVal = sum / remainingTotal;
  }

  // Opponent table hand summary (using strictly fair visible information)
  const oppHands = [];
  let knownMaxNonBust = 0;
  let knownMinNonBust = 99;
  let estMaxNonBust = 0;
  let estMinNonBust = 99;
  let anyStandardBust = false;
  let anyOpponentBust = false;
  let knownBjCount = 0;
  let activeOppHandCount = 0;
  let activeOppNotActedCount = 0;

  const actorIdx = (round?.participants || []).findIndex((p) => p.seat === actor.seat);

  for (let i = 0; i < (round?.participants || []).length; i++) {
    const p = round.participants[i];
    if (p.seat === actor.seat || p.folded) continue;
    for (const h of (p.hands || [])) {
      const allVis = h.cards.every((c) => c.faceUp);
      if (allVis) {
        const ev = evaluateHand(h.cards, h.isSplit, round.level, round.variant);
        if (ev.isBust) {
          anyOpponentBust = true;
          if (!p.isDealer && !h.isQuadSplit) anyStandardBust = true;
        } else {
          activeOppHandCount += 1;
          if (ev.isBlackjack) knownBjCount += 1;
          knownMaxNonBust = Math.max(knownMaxNonBust, ev.total);
          knownMinNonBust = Math.min(knownMinNonBust, ev.total);
          estMaxNonBust = Math.max(estMaxNonBust, ev.total);
          estMinNonBust = Math.min(estMinNonBust, ev.total);
        }
      } else {
        activeOppHandCount += 1;
        if (round.phase === 'player_turns' && i > actorIdx) activeOppNotActedCount += 1;
        const vis = h.cards.filter((c) => c.faceUp);
        const hiddenCount = h.cards.length - vis.length;
        const visEval = evaluateHand(vis, h.isSplit, round.level, round.variant);
        let estTotal;
        if (vis.length > 0) {
          const stood = h.status === 'stand';
          const upVal = cardPointValue(vis[0].rank);
          const inferredHidden = stood && hiddenCount === 1
            ? (upVal >= 10 ? 8.5 : upVal <= 6 ? 9.5 : 8)
            : avgHiddenVal;
          estTotal = Math.min(target, visEval.total + Math.round(inferredHidden * hiddenCount));
        } else {
          estTotal = t31
            ? (h.status === 'stand' ? 28 : 26)
            : (h.status === 'stand' ? 18 : 17);
        }
        estMaxNonBust = Math.max(estMaxNonBust, estTotal);
        estMinNonBust = Math.min(estMinNonBust, estTotal);
      }
    }
  }

  const dealer = (round?.participants || []).find((p) => p.isDealer);
  const dealerVisCards = dealer?.hands?.[0]?.cards?.filter((c) => c.faceUp) || [];
  const dealerUp = dealerVisCards[0];
  const dealerUpVal = dealerUp ? cardPointValue(dealerUp.rank) : 7;
  const dealerVisEval = dealerVisCards.length > 0 ? evaluateHand(dealerVisCards, false, round?.level || 0, round?.variant) : null;
  const dealerWeakUp = t31
    ? (dealerVisCards.length >= 2
        ? (dealerVisEval && !dealerVisEval.isSoft && dealerVisEval.total >= 12 && dealerVisEval.total <= 16)
        : dealerUpVal >= 2 && dealerUpVal <= 6)
    : (dealerUpVal >= 2 && dealerUpVal <= 6);

  return {
    t31,
    target,
    remainingByVal,
    remainingTotal,
    tenShare,
    lowShare,
    avgHiddenVal,
    oppHands,
    knownMaxNonBust,
    knownMinNonBust: knownMinNonBust === 99 ? 0 : knownMinNonBust,
    estMaxNonBust,
    estMinNonBust: estMinNonBust === 99 ? 0 : estMinNonBust,
    anyStandardBust,
    anyOpponentBust,
    knownBjCount,
    activeOppHandCount,
    activeOppNotActedCount,
    dealerUpVal,
    dealerVisTotal: dealerVisEval?.total || dealerUpVal,
    dealerWeakUp,
    curse: round?.level === 3 ? describeCurse(round.curseCard) : null,
    remainingAfterActorInJunk: Math.max(0, (round?.participants?.length || 1) - 1 - (actorIdx >= 0 ? actorIdx : 0)),
  };
}

function handHitStats(cards, knowledge, isSplit = false, level = 1, variant = 'normal') {
  const t31 = isT31Variant(variant);
  const goodCutoff = t31 ? 28 : 18;
  const curEval = evaluateHand(cards, isSplit, level, variant);
  if (curEval.isBust || knowledge.remainingTotal <= 0) {
    return { curEval, bustProb: 1, make18PlusProb: 0, improveNoBustProb: 0, twoCardBustProb: 1 };
  }
  let bustCards = 0;
  let make18Plus = 0;
  let improveNoBust = 0;
  for (const v of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
    const cnt = knowledge.remainingByVal[v] || 0;
    if (cnt === 0) continue;
    const rankSample = v === 11 ? 'A' : v === 10 ? 'K' : String(v);
    const nextEval = evaluateHand([...cards, { rank: rankSample, suit: 's' }], isSplit, level, variant);
    if (nextEval.isBust) {
      bustCards += cnt;
    } else {
      if (nextEval.total >= goodCutoff) make18Plus += cnt;
      if (nextEval.total > curEval.total) improveNoBust += cnt;
    }
  }

  // Exact 2-card draw bust probability (for Torture 31 Triple Down evaluation)
  let twoCardBustProb = bustCards / knowledge.remainingTotal;
  if (t31 && knowledge.remainingTotal >= 2) {
    let totalPairs = 0;
    let bustPairs = 0;
    const vals = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let i = 0; i < vals.length; i++) {
      const v1 = vals[i];
      const c1 = knowledge.remainingByVal[v1] || 0;
      if (c1 === 0) continue;
      const r1 = v1 === 11 ? 'A' : v1 === 10 ? 'K' : String(v1);
      for (let j = i; j < vals.length; j++) {
        const v2 = vals[j];
        const c2 = knowledge.remainingByVal[v2] || 0;
        const pairWays = i === j ? (c1 * (c1 - 1)) / 2 : c1 * c2;
        if (pairWays <= 0) continue;
        const r2 = v2 === 11 ? 'A' : v2 === 10 ? 'K' : String(v2);
        totalPairs += pairWays;
        const ev2 = evaluateHand([...cards, { rank: r1, suit: 's' }, { rank: r2, suit: 'h' }], isSplit, level, variant);
        if (ev2.isBust) bustPairs += pairWays;
      }
    }
    twoCardBustProb = totalPairs > 0 ? bustPairs / totalPairs : 1;
  }

  return {
    curEval,
    bustProb: bustCards / knowledge.remainingTotal,
    make18PlusProb: make18Plus / knowledge.remainingTotal,
    improveNoBustProb: improveNoBust / knowledge.remainingTotal,
    twoCardBustProb,
  };
}

function curseCardPenalty(card, curse) {
  if (!card || !curse) return 0;
  if (curse.suit === 's' && card.rank === curse.rank) return 1;
  if (curse.suit === 'h' && card.rank === curse.rank) return -1;
  if (curse.suit === 'd' && card.suit === 'd') return 1;
  return 0;
}

function handStrengthRank(cards, level = 1, curse = null, variant = 'normal') {
  const t31 = isT31Variant(variant);
  const freebet = isFreebetVariant(variant);
  const ev = evaluateHand(cards, false, level, variant);
  let score = 25;

  if (t31) {
    if (ev.isBlackjack) score = 115;
    else if (ev.total === 31) score = 104;
    else if (ev.total === 30) score = 95;
    else if (ev.total === 29) score = 83;
    else if (ev.total === 28) score = 66;
    else if (ev.isSoft) score = 55 + (ev.total - 20) * 2;
    else if (ev.total >= 19 && ev.total <= 21) score = 58 + (ev.total - 19) * 3; // Triple Down sweet spot
    else if (ev.total === 18) score = 52;
    else if (ev.total >= 22 && ev.total <= 26) score = 14 - (ev.total - 22); // Stiff zone
    else if (ev.total === 27) score = 36;

    // Pair / Sextuple potential in 3-card hand (3-of-a-kind OR 2-card Pair Split)
    if (level >= 1 && cards.length === 3) {
      const pair = findSplitPairIndices(cards);
      if (pair) {
        const pv = cardPointValue(cards[pair[0]].rank);
        if (pv === 11 && ev.total < 29) score = Math.max(score, pair.length === 3 ? 88 : 84);
        else if (pv === 9 && ev.total === 28) score = Math.max(score, 68);
        else if (pv === 10 && ev.total === 28) score = Math.max(score, 68);
      }
    }

    if (level === 3 && curse) {
      for (const c of cards) {
        score -= curseCardPenalty(c, curse) * 14;
      }
      if (curse.suit === 'c' && (ev.total === 27 || ev.total === 28)) {
        score -= 8;
      }
    }
    return score;
  }

  if (ev.isBlackjack) score = 115;
  else if (ev.total === 20) score = 95;
  else if (ev.total === 19) score = 82;
  else if (ev.total === 18) score = 64;
  else if (ev.isSoft) score = freebet ? (62 + (ev.total - 12) * 2.5) : (56 + (ev.total - 12) * 2);
  else if (ev.total === 11) score = level >= 2 ? 86 : 62;
  else if (ev.total === 10) score = level >= 2 ? 76 : 53;
  else if (ev.total === 9) score = freebet ? 62 : 38;
  else if (ev.total === 8) score = freebet ? 40 : 25;
  else if (ev.total >= 12 && ev.total <= 16) score = 12 - (ev.total - 12);

  // Pair split value bonus (Freebet boosts all non-5/non-10 pairs; Standard L2+ Sweep boosts A-A and 9-9)
  if (level >= 1 && cards.length === 2 && cardPointValue(cards[0].rank) === cardPointValue(cards[1].rank)) {
    const pv = cardPointValue(cards[0].rank);
    if (pv === 11) score = Math.max(score, freebet ? 96 : 86);
    else if (pv === 9) score = Math.max(score, freebet ? 76 : 72);
    else if (pv === 8) score = Math.max(score, freebet ? 68 : 62);
    else if (freebet && pv >= 2 && pv <= 7 && pv !== 5) score = Math.max(score, 66);
  }

  // Level 3 Curse adjustment (+14 per net Curse point advantage)
  if (level === 3 && curse) {
    for (const c of cards) {
      score -= curseCardPenalty(c, curse) * 14;
    }
    if (curse.suit === 'c' && (ev.total === 17 || ev.total === 18)) {
      score -= 8; // Pushing under Clubs costs +1
    }
  }
  return score;
}

export function decideBotFoldAction(round, participant, difficulty = 'medium') {
  const check = canFoldParticipant(round, participant);
  if (!check.ok) return 'play';

  const t31 = isT31Variant(round);
  const freebet = isFreebetVariant(round);
  const stiffLow = t31 ? 22 : 12;
  const stiffHigh = t31 ? 26 : 16;
  const goodCutoff = t31 ? 28 : 18;
  const strongTableCutoff = t31 ? 29 : 19;

  const cards = participant.hands[0]?.cards || [];
  const ev = evaluateHand(cards, false, round.level, round.variant);
  if (ev.isBlackjack || ev.total >= goodCutoff) return 'play';

  const score = participant.scoreBefore ?? 0;

  if (difficulty === 'easy') {
    return ev.total <= (stiffHigh - 1) && Math.random() < 0.28 ? 'fold' : 'play';
  }

  const pair = findSplitPairIndices(cards);
  if (pair) {
    const pv = cardPointValue(cards[pair[0]]?.rank);
    if (pv === 11) return 'play';
    if (freebet && pv !== 10) return 'play'; // Non-10 pairs get Free Split
    if (difficulty === 'medium' && (pv === 8 || pv === 9)) return 'play';
    if (round.level === 1 && score >= 3 && pv !== 10) return 'play';
  }

  if (difficulty === 'medium') {
    const danger = score >= 3 ? 0.52 : score >= 1 ? 0.30 : 0.12;
    if (!ev.isSoft && ev.total >= stiffLow && ev.total <= stiffHigh && Math.random() < danger) {
      return 'fold';
    }
    return 'play';
  }

  const knowledge = buildBotKnowledge(round, participant);
  const curse = knowledge.curse;
  const isStiff = !ev.isSoft && ev.total >= stiffLow && ev.total <= stiffHigh;

  // Level 1 uses Absolute (=0 / =-1) resets: folding at +2 or higher locks in a bad score!
  if (round.level === 1) {
    if (!isStiff) return 'play';
    if (score >= 2) return 'play';
    if (score === 0) return ev.total >= (stiffLow + 2) ? 'fold' : 'play';
    const tableStrong = knowledge.knownMaxNonBust >= strongTableCutoff || knowledge.knownBjCount > 0;
    return (difficulty === 'pro' && tableStrong && ev.total >= (stiffLow + 1)) ? 'fold' : 'play';
  }

  // Levels 2 & 3 use Relative (+/-) scoring: avoid folding cheap 12/13 at 0 unless Pressed/Clubs/taxed (Junk-Blind costs ~0.45 EV next round)
  if (!isStiff) {
    if (round.level === 3 && curse?.suit === 'c' && ev.total === (goodCutoff - 1) && score >= 2 && !participant.pressed) {
      return difficulty === 'pro' ? 'fold' : 'play';
    }
    return 'play';
  }

  const tableStrong = knowledge.knownMaxNonBust >= strongTableCutoff || knowledge.knownBjCount > 0;
  const cardTax = round.level === 3
    ? cards.reduce((acc, c) => acc + Math.max(0, curseCardPenalty(c, curse)), 0)
    : 0;
  const clubsPenalty = round.level === 3 && curse?.suit === 'c';

  if (difficulty === 'pro') {
    if (participant.pressed) return 'fold';
    if (ev.total >= (stiffLow + 2)) {
      if (score >= 1 || clubsPenalty || cardTax > 0 || tableStrong) return 'fold';
      return !participant.isJunkBlind ? 'fold' : 'play';
    }
    // 12-13 (22-23 in T31): only fold if Clubs/taxed at >= 1 or heavy danger at >= 2
    return (score >= 1 && (clubsPenalty || cardTax > 0)) || (score >= 2 && tableStrong) ? 'fold' : 'play';
  }

  // Hard: folds high unrescuable stiffs conservatively when non-negative
  let foldScore = 0;
  if (ev.total >= (stiffLow + 2) && ev.total <= stiffHigh) foldScore += 2;
  if (participant.pressed) foldScore += 2;
  if (score >= 1) foldScore += 1;
  if (tableStrong) foldScore += 1;
  if (clubsPenalty) foldScore += 1;
  if (cardTax > 0) foldScore += 1;
  if (participant.isJunkBlind) foldScore -= 1;
  return foldScore >= 4 ? 'fold' : 'play';
}

export function decideBotDealerUpcard(participant, difficulty = 'medium') {
  const cards = participant.hands[0].cards || [];
  if (cards.length <= 1) return 0;
  if (difficulty === 'easy') return Math.floor(Math.random() * cards.length);

  let bestIdx = 0;
  let bestScore = -1;
  cards.forEach((c, idx) => {
    const v = cardPointValue(c.rank);
    const rankScore = (difficulty === 'hard' || difficulty === 'pro')
      ? (v === 11 ? 15 : v)
      : v;
    if (rankScore > bestScore) {
      bestScore = rankScore;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

export const decideBotUpcardChoice = decideBotDealerUpcard;

export function decideBotPressAction(round, participant, difficulty = 'medium') {
  if (!canPressParticipant(round, participant).ok) return false;
  const firstCard = participant.hands?.[0]?.cards?.[0];
  if (!firstCard) return false;
  const val = cardPointValue(firstCard.rank);
  const curse = describeCurse(round.curseCard);
  const score = participant.scoreBefore ?? 0;
  const t31 = isT31Variant(round);

  if (difficulty === 'easy') {
    return (val >= 10 && Math.random() < 0.28) || (val <= 8 && Math.random() < 0.16);
  }

  const cardPenalty = curseCardPenalty(firstCard, curse);
  const cardBonus = cardPenalty < 0;
  const cardCursed = cardPenalty > 0;
  const lateRead = seatGetsTwoJunkCards(round, participant);

  // Medium: naive intuition (presses A and 10 on late/bonus spots, though pressing 10 is -EV)
  if (difficulty === 'medium') {
    if (score >= 4 || cardCursed) return false;
    if (val === 11) return true;
    if (val === 10 && (lateRead || cardBonus)) return true;
    return false;
  }

  if (cardCursed) return false;

  // Hard: Presses non-cursed Card 1 = Ace across all Curses (misses T31 Hearts/Spades Ace exception)
  if (difficulty === 'hard') {
    if (score >= 4) return false;
    return val === 11;
  }

  // Pro: Exact Card-1 Press EV + HFS protection
  // Normal Level 3: Card 1 = Ace (stop before HFS spikes unless 2-card Junk read)
  // Torture 31 Level 3: Card 1 = Ace ONLY under Clubs or Diamonds (Hearts/Spades on A lose EV in 3-card T31)
  if (score >= (lateRead ? 4 : 3)) return false;
  if (val !== 11) return false;
  if (t31) {
    return curse?.suit === 'c' || (curse?.suit === 'd' && score <= 1);
  }
  return true;
}

export function decideBotJunkAction(round, participant, difficulty = 'medium') {
  const t31 = isT31Variant(round);
  const cards = participant.hands[0].cards;
  const ev = evaluateHand(cards, false, round.level, round.variant);
  if (ev.isBlackjack) return { action: 'pass' };

  const knowledge = buildBotKnowledge(round, participant);
  const curse = knowledge.curse;
  const currentRank = handStrengthRank(cards, round.level, curse, round.variant);
  const junkList = round.level >= 2
    ? (round.junkCards || [])
    : (round.junkCard ? [round.junkCard] : []);
  const slotCount = cards.length;
  const stiffLow = t31 ? 22 : 12;
  const stiffHigh = t31 ? 26 : 16;

  // Junk-Blind bots cannot inspect Junk Cards: either fold (if eligible & weak) or swap/pass blind
  if (participant.isJunkBlind) {
    if (decideBotFoldAction(round, participant, difficulty) === 'fold') {
      return { action: 'fold' };
    }
    if (difficulty === 'easy' && Math.random() < 0.25) {
      return { action: 'swap', slotIndex: Math.floor(Math.random() * slotCount), junkIndex: 0 };
    }
    if (difficulty === 'pro' && !ev.isSoft && ev.total >= stiffLow && ev.total <= stiffHigh) {
      let dumpSlot = 0;
      let worstMetric = -999;
      for (let s = 0; s < slotCount; s++) {
        const m = curseCardPenalty(cards[s], curse) * 20 - cardPointValue(cards[s].rank);
        if (m > worstMetric) {
          worstMetric = m;
          dumpSlot = s;
        }
      }
      return { action: 'swap', slotIndex: dumpSlot, junkIndex: 0 };
    }
    return { action: 'pass' };
  }

  // In Level 2 & 3, 1-card viewers inspect 1 Junk Card first
  const inspectedList = Array.isArray(round.inspectedJunkIndices) ? round.inspectedJunkIndices : [];
  if (round.level >= 2 && inspectedList.length === 0 && junkList.length >= 2) {
    const pick = Math.random() < 0.5 ? 1 : 0;
    return { action: 'inspect', junkIndex: pick };
  }

  const margin = difficulty === 'easy' ? 14 : difficulty === 'medium' ? 5 : 1;
  const availableIndices = round.level >= 2
    ? (inspectedList.length > 0 ? inspectedList : [0])
    : [0];

  let bestSwapGain = -999;
  let bestSlot = 0;
  let bestJunkIdx = availableIndices[0] ?? 0;

  for (const jIdx of availableIndices) {
    const jc = junkList[jIdx];
    if (!jc) continue;
    for (let slot = 0; slot < slotCount; slot++) {
      const newHand = cards.map((c, idx) => (idx === slot ? jc : c));
      const passedCard = cards[slot];
      const newRank = handStrengthRank(newHand, round.level, curse, round.variant);
      let gain = newRank - currentRank;

      // Downstream Ace denial (Pro avoids passing an Ace to waiting opponents unless making 19+)
      if (difficulty === 'pro' && knowledge.remainingAfterActorInJunk > 0) {
        const passedVal = cardPointValue(passedCard.rank);
        const makesStrong = newRank >= 80;
        if (!makesStrong && passedVal === 11) {
          gain -= 10 + knowledge.remainingAfterActorInJunk;
        }
      }

      if (gain > bestSwapGain) {
        bestSwapGain = gain;
        bestSlot = slot;
        bestJunkIdx = jIdx;
      }
    }
  }

  // Switch both if both junk cards are inspected (Pro 2-card viewers exploit optimal 2-card combos)
  if (round.level >= 2 && junkList.length >= 2 && inspectedList.length >= 2 && difficulty === 'pro') {
    const pairs = slotCount === 3 ? [[0, 1], [0, 2], [1, 2]] : [[0, 1]];
    let bestBothNet = -999;
    let bestPair = pairs[0];
    for (const pair of pairs) {
      const candidateHand = cards.map((c, idx) => {
        if (idx === pair[0]) return junkList[0];
        if (idx === pair[1]) return junkList[1];
        return c;
      });
      const rank = handStrengthRank(candidateHand, round.level, curse, round.variant);
      let pen = 0;
      const outgoing = [cards[pair[0]], cards[pair[1]]];
      if (outgoing.some((c) => cardPointValue(c.rank) === 11) && rank < 90 && knowledge.remainingAfterActorInJunk > 0) {
        pen = 10;
      }
      if (rank - pen > bestBothNet) {
        bestBothNet = rank - pen;
        bestPair = pair;
      }
    }
    const bestSingleRank = currentRank + bestSwapGain;
    if (bestBothNet > Math.max(currentRank + 4, bestSingleRank + 2)) {
      return { action: 'swap_both', swapSlots: bestPair };
    }
  }

  // Consider Fold after seeing the Junk Card if no swap rescues a bad hand
  if (bestSwapGain < margin && decideBotFoldAction(round, participant, difficulty) === 'fold') {
    return { action: 'fold' };
  }

  if (difficulty === 'easy') {
    if (Math.random() < 0.35) {
      return {
        action: 'swap',
        slotIndex: Math.floor(Math.random() * slotCount),
        junkIndex: availableIndices[0] ?? 0,
      };
    }
    return { action: 'pass' };
  }

  if (bestSwapGain >= margin) {
    return { action: 'swap', slotIndex: bestSlot, junkIndex: bestJunkIdx };
  }

  // Pro Touch-Move: 1-card viewers stuck with a terrible stiff risk swapping lowest/cursed card into uninspected Junk
  if (
    round.level >= 2 &&
    difficulty === 'pro' &&
    inspectedList.length === 1 &&
    junkList.length >= 2 &&
    !ev.isSoft &&
    ev.total >= stiffLow &&
    ev.total <= stiffHigh
  ) {
    const uninspectedIdx = inspectedList[0] === 0 ? 1 : 0;
    let dumpSlot = 0;
    let worstMetric = -999;
    for (let s = 0; s < slotCount; s++) {
      const m = curseCardPenalty(cards[s], curse) * 20 - cardPointValue(cards[s].rank);
      if (m > worstMetric) {
        worstMetric = m;
        dumpSlot = s;
      }
    }
    return { action: 'swap', slotIndex: dumpSlot, junkIndex: uninspectedIdx };
  }

  return { action: 'pass' };
}

export function decideBotPlayAction(round, participant, difficulty = 'medium') {
  const t31 = isT31Variant(round);
  const freebet = isFreebetVariant(round);
  const target = t31 ? 31 : 21;
  const h = participant.hands[participant.activeHandIndex];
  if (!h) return 'stand';
  const ev = evaluateHand(h.cards, h.isSplit, round.level, round.variant);
  if (ev.isBust || ev.total >= target) return 'stand';

  const knowledge = buildBotKnowledge(round, participant);
  const upVal = knowledge.dealerUpVal;
  const score = participant.scoreBefore ?? 0;
  const curse = knowledge.curse;
  const isFreeSplitHand = freebet && Boolean(h.isFreeHand);

  // 1. Easy: loose thresholds, random splits, bad doubles/triples
  if (difficulty === 'easy') {
    if (canSplitHand(participant, round.level, round.variant) && Math.random() < 0.45) return 'split';
    if (t31) {
      if (canDoubleDown(participant, round.level, round.variant) && ev.total >= 19 && ev.total <= 22 && Math.random() < 0.40) {
        return 'double';
      }
      if (canTripleDown(participant, round.level, round.variant) && ev.total >= 13 && ev.total <= 16 && Math.random() < 0.35) {
        return 'triple';
      }
    } else {
      if (canDoubleDown(participant, round.level, round.variant) && ev.total <= 11 && Math.random() < 0.45) {
        return 'double';
      }
    }
    if (ev.total <= (t31 ? 22 : 12)) return Math.random() < 0.72 ? 'hit' : 'stand';
    if (ev.total >= (t31 ? 29 : 19)) return 'stand';
    return Math.random() < 0.46 ? 'hit' : 'stand';
  }

  // 2. Medium: Casino intuition (splits 8-8/9-9/7-7, doubles 10/11, over-stands stiffs vs 7, hits Soft 17/18)
  const baseStandThreshold = t31 ? 27 : 17;
  const softAggroTotal = t31 ? 28 : 18;
  const goodTotal = t31 ? 29 : 19;

  if (difficulty === 'medium') {
    if (canSplitHand(participant, round.level, round.variant)) {
      const pair = findSplitPairIndices(h.cards);
      const pv = pair ? cardPointValue(h.cards[pair[0]].rank) : cardPointValue(h.cards[0].rank);
      if (!(t31 && ev.total >= 29)) {
        if (pv === 11 || pv === 8 || pv === 9 || pv === 7) return 'split';
      }
    }
    if (!t31 && canDoubleDown(participant, round.level, round.variant) && !ev.isSoft) {
      if (ev.total === 11 || (ev.total === 10 && (freebet || upVal <= 9))) return 'double';
    }
    if (ev.isSoft) {
      if (ev.total <= baseStandThreshold) return 'hit';
      if (ev.total === softAggroTotal && !knowledge.dealerWeakUp) return 'hit';
      return 'stand';
    }
    if (ev.total <= (t31 ? 21 : 11)) return 'hit';
    const medWeakDealer = knowledge.dealerWeakUp || (!t31 && (upVal === 7 || upVal === 8)) || (t31 && knowledge.dealerVisTotal >= 17 && knowledge.dealerVisTotal <= 18);
    if (ev.total >= (t31 ? 22 : 12) && ev.total < baseStandThreshold) return medWeakDealer ? 'stand' : 'hit';
    return 'stand';
  }

  // 3. Hard & Pro: Solved Torture Blackjack Strategy
  const activeSeatCount = (round.participants || []).filter((pt) => !pt.folded).length;
  const isHeadsUp = activeSeatCount <= 2;
  const isHeadsUpFreebet = freebet && isHeadsUp;

  if (canSplitHand(participant, round.level, round.variant)) {
    const pair = findSplitPairIndices(h.cards);
    const pv = pair ? cardPointValue(h.cards[pair[0]].rank) : cardPointValue(h.cards[0].rank);
    const avoidSplittingMadeT31 = t31 && ev.total >= 29;
    if (!avoidSplittingMadeT31) {
      if (freebet) {
        // Dealer-22 Push (+1): Free-Split all pairs except 5-5 and 10-10!
        if (pv !== 10 && pv !== 5) {
          if (difficulty === 'pro') return 'split';
          if (pv === 11 || pv === 8 || pv === 9 || pv === 7 || pv === 4) return 'split';
        }
      } else if (round.level === 1) {
        // Level 1: Never split at <= -2; at 0..+2 split A-A (and pro splits 9-9 in Normal / 9-9-10 in T31); at >= +3 split non-10s
        if (pv === 11 && score >= 0) return 'split';
        if (difficulty === 'pro' && !t31 && pv === 9 && score >= 1) return 'split';
        if (score >= 3 && pv !== 10) return 'split';
      } else if (t31) {
        // Level 2 & 3 Torture 31: Split A-A-A & non-30/31 A-A-X, plus 9-9-10 / 10-10-8 (28) for Split Sweep (=-3)
        if (pv === 11) return 'split';
        if (difficulty === 'pro' && ev.total === 28 && (pv === 9 || pv === 10)) return 'split';
      } else {
        // Level 2 & 3 Normal: Always split A-A; with Split Sweep (=-3) split 9-9 (in 3-8 max or 2-max at score >= 1) and 8-8 in Heads-Up!
        if (pv === 11) return 'split';
        if (difficulty === 'pro' && pv === 9 && (!isHeadsUp || score >= 1)) return 'split';
        if (difficulty === 'pro' && isHeadsUp && pv === 8) return 'split';
      }
    }
  }

  // Normal & Freebet Asymmetric-Shield Doubles (Win -2 / Loss +1, L2–3):
  // - All table sizes: Double Hard 11 and Hard 10
  // - Heads-Up (2-max, unpressed): Pro also Doubles Hard 9 & Soft 17–19
  if (!t31 && canDoubleDown(participant, round.level, round.variant)) {
    if (!ev.isSoft && (ev.total === 11 || ev.total === 10)) {
      if (difficulty === 'pro') return 'double';
      if (ev.total === 11 || upVal <= 9) return 'double';
    }
    if (!freebet && difficulty === 'pro' && isHeadsUp && !participant.pressed && score <= 1) {
      if ((!ev.isSoft && ev.total === 9) || (ev.isSoft && ev.total >= 17 && ev.total <= 19)) {
        return 'double';
      }
    }
  }

  // Torture 31 Doubles (-2 / +1 Shield) & Triples (-3 / +2 Shield, L2–3):
  // - All table sizes (3-8 max & 2-max): Double Hard 20-21 (0 or 1 hit), plus 0-hit Soft 21 in 3-8 max
  // - Heads-Up (2-max, unpressed) vs Dealer <= 9: Triple Soft 16-23 (0 hits, HFS-safe),
  //   Double Hard 19-22 (0 hits) & 4-card Hard 19-21 / Soft 20-21!
  if (t31 && !participant.pressed) {
    if (isHeadsUp && upVal > 0 && upVal <= 9 && score <= 1) {
      if (canTripleDown(participant, round.level, round.variant) && ev.isSoft) {
        if (difficulty === 'pro' && ev.total >= 16 && ev.total <= 23) return 'triple';
        if (difficulty === 'hard' && ev.total >= 19 && ev.total <= 21) return 'triple';
      }
    }
    if (canDoubleDown(participant, round.level, round.variant)) {
      if (difficulty === 'pro') {
        if (!ev.isSoft && (ev.total === 20 || ev.total === 21)) return 'double';
        if (isHeadsUp && upVal > 0 && upVal <= 9) {
          if ((!ev.isSoft && (ev.total === 19 || (ev.total === 22 && h.cards.length === 3))) || (ev.isSoft && (ev.total === 20 || ev.total === 21))) {
            return 'double';
          }
        } else if (!isHeadsUp && ev.isSoft && ev.total === 21 && h.cards.length === 3) {
          return 'double';
        }
      } else if (difficulty === 'hard') {
        if (!ev.isSoft && (ev.total === 21 || (isHeadsUp && ev.total === 20))) return 'double';
      }
    }
  }

  // Level 0: Survival DP Strategy
  // Pro: 100% Exact S17/S27 DP (Hit all 12/22, Hit 13/23 vs 2-3/12-13, Stand Soft 17/27 vs 7/17, Stand Soft 18/28 vs A/21)
  // Hard: Standard casino S17/S27 chart (stands 12 vs 4-6 & 13 vs 2-3, hits Soft 17 vs 7 & Soft 18 vs A)
  if (round.level === 0) {
    if (ev.isSoft) {
      if (ev.total < baseStandThreshold) return 'hit';
      if (ev.total === baseStandThreshold) {
        if (difficulty === 'hard') return 'hit';
        if (t31) {
          return (knowledge.dealerVisTotal === 17 && !knowledge.dealerWeakUp) ? 'stand' : 'hit';
        }
        return upVal === 7 ? 'stand' : 'hit';
      }
      if (ev.total === softAggroTotal) {
        if (t31) {
          return difficulty === 'hard'
            ? (knowledge.dealerVisTotal >= 18 || knowledge.dealerVisTotal === 11 ? 'hit' : 'stand')
            : ((knowledge.dealerVisTotal === 19 || knowledge.dealerVisTotal === 20) ? 'hit' : 'stand');
        }
        if (difficulty === 'hard') return (upVal === 9 || upVal === 10 || upVal === 11) ? 'hit' : 'stand';
        return (upVal === 9 || upVal === 10) ? 'hit' : 'stand';
      }
      return 'stand';
    }
    if (ev.total <= (t31 ? 22 : 12)) {
      if (difficulty === 'hard') {
        if (t31 && ev.total === 22 && knowledge.dealerWeakUp) return 'stand';
        if (!t31 && ev.total === 12 && upVal >= 4 && upVal <= 6) return 'stand';
      }
      return 'hit';
    }
    if (ev.total === (t31 ? 23 : 13)) {
      if (t31) {
        if (difficulty === 'hard') return knowledge.dealerWeakUp ? 'stand' : 'hit';
        return (knowledge.dealerVisTotal >= 14 && knowledge.dealerVisTotal <= 16 && knowledge.dealerWeakUp) ? 'stand' : 'hit';
      }
      if (difficulty === 'hard') return upVal <= 6 ? 'stand' : 'hit';
      return (upVal >= 4 && upVal <= 6) ? 'stand' : 'hit';
    }
    if (ev.total >= (t31 ? 24 : 14) && ev.total < baseStandThreshold) {
      return knowledge.dealerWeakUp ? 'stand' : 'hit';
    }
    return 'stand';
  }

  // Levels 1-3: Solved Table-Wide Strategy
  const highestKnown = knowledge.knownMaxNonBust;
  const weakestKnown = knowledge.knownMinNonBust;
  const clubsPushCostly = round.level === 3 && curse?.suit === 'c';
  const diamondRisk = round.level === 3 && curse?.suit === 'd';
  const saferBottomExists = weakestKnown > 0 && weakestKnown < ev.total;

  // Free Split Hand 2 in Torture Freebet: Bust = 0, Loss = 0, Push = 0, Dealer 22 = +1, Win = -1!
  if (isFreeSplitHand && difficulty === 'pro') {
    const h0 = participant.hands[0];
    const h0Ev = h0 ? evaluateHand(h0.cards, h0.isSplit, round.level, round.variant) : null;
    if (!isHeadsUpFreebet && h0Ev && !h0Ev.isBust && h0Ev.total >= 16 && h0Ev.total <= 18 && ev.total <= 17 && ev.total < h0Ev.total) {
      // Multi-player shield: keep weak Hand 2 alive (< Hand 1) to absorb Table Low for +0 instead of Hand 1 taking +1!
      return 'stand';
    }
    if (ev.isSoft) {
      return ev.total <= 19 ? 'hit' : 'stand';
    }
    if (ev.total <= 18) return 'hit';
    if (ev.total === 19 && (isHeadsUpFreebet || highestKnown >= 20)) return 'hit';
    return 'stand';
  }

  if (ev.isSoft) {
    if (ev.total <= baseStandThreshold) return 'hit';
    if (ev.total === softAggroTotal) {
      if (difficulty === 'pro') {
        if (highestKnown >= goodTotal || !knowledge.dealerWeakUp || knowledge.activeOppNotActedCount > 0 || clubsPushCostly) {
          if (round.level === 1 || !saferBottomExists || knowledge.activeOppNotActedCount > 0 || clubsPushCostly) return 'hit';
        }
        return 'stand';
      }
      if (highestKnown >= goodTotal || !knowledge.dealerWeakUp) return 'hit';
      return 'stand';
    }
    return 'stand';
  }

  if (ev.total <= (t31 ? 21 : 11)) return 'hit';

  // Hard 17 (27 in T31) & Hard 18 (28 in T31):
  if (ev.total === baseStandThreshold) {
    if (round.level === 1) {
      if (difficulty === 'pro' && saferBottomExists && knowledge.activeOppNotActedCount === 0 && (highestKnown <= baseStandThreshold || score < 0)) {
        return 'stand';
      }
      return 'hit';
    }
    if (difficulty === 'pro') {
      if (score <= STANDARD_FLOOR_L2) return 'stand';
      if (saferBottomExists && !clubsPushCostly && knowledge.activeOppNotActedCount === 0 && (score < 0 || highestKnown <= softAggroTotal)) {
        return 'stand';
      }
      if (diamondRisk && saferBottomExists && knowledge.activeOppNotActedCount === 0) return 'stand';
    }
    return 'hit';
  }

  if (ev.total === softAggroTotal) {
    // Level 1: Hit 18 (28) ONLY at <= -2 (where Bust +1 -> -1 beats Push =0); Stand at >= 0
    if (round.level === 1) {
      return score <= -2 ? 'hit' : 'stand';
    }
    // Level 2 & 3: Always Stand Hard 18 (28 in T31)
    return 'stand';
  }

  if (ev.total >= goodTotal) return 'stand';

  // Hard stiff hands (12-16 or 22-26)
  if (ev.total === (t31 ? 22 : 12)) {
    if (difficulty === 'pro' && saferBottomExists && knowledge.dealerWeakUp && !clubsPushCostly && knowledge.activeOppNotActedCount === 0 && highestKnown < baseStandThreshold) {
      return 'stand';
    }
    return 'hit';
  }

  if (difficulty === 'pro') {
    if (saferBottomExists && knowledge.dealerWeakUp && !clubsPushCostly && knowledge.activeOppNotActedCount === 0) {
      return 'stand';
    }
    if (diamondRisk && ev.total >= (baseStandThreshold - 2) && saferBottomExists && upVal <= 7 && knowledge.activeOppNotActedCount === 0) {
      return 'stand';
    }
    if (saferBottomExists && knowledge.dealerWeakUp && !clubsPushCostly && score < 0) {
      return 'stand';
    }
    return 'hit';
  }

  // Hard: simple dealer-weakness check at negative score
  return knowledge.dealerWeakUp && score < 0 ? 'stand' : 'hit';
}

export function decideBotDealerAction(round, dealer, difficulty = 'medium') {
  const t31 = isT31Variant(round);
  const freebet = isFreebetVariant(round);
  const target = t31 ? 31 : 21;
  const baseBench = t31 ? 27 : 17;
  const softAggro = t31 ? 28 : 18;
  const goodTotal = t31 ? 29 : 19;

  if (round.level < 2) {
    return dealerMustHit(dealer.hands[0].cards, round.level, round.variant) ? 'hit' : 'stand';
  }
  const h = dealer.hands[dealer.activeHandIndex];
  if (!h || h.status !== 'active') return 'stand';
  const ev = evaluateHand(h.cards, h.isSplit, round.level, round.variant);
  if (ev.isBust || ev.total >= target) return 'stand';

  if (difficulty === 'easy') {
    return ev.total < baseBench ? 'hit' : 'stand';
  }

  const knowledge = buildBotKnowledge(round, dealer);
  const stats = handHitStats(h.cards, knowledge, h.isSplit, round.level, round.variant);
  const score = dealer.scoreBefore ?? 0;
  const isFreeSplitHand = freebet && Boolean(h.isFreeHand);
  const activeSeatCount = (round.participants || []).filter((pt) => !pt.folded).length;
  const isHeadsUpFreebet = freebet && activeSeatCount <= 2;

  // Case A: Every non-folded player already busted -> Dealer ALWAYS wins by standing on ANY total
  if (knowledge.activeOppHandCount === 0) {
    return difficulty === 'pro' ? 'stand' : (ev.total < baseBench ? 'hit' : 'stand');
  }

  // Medium: Naive Free-Play Dealer (splits 8-8/9-9/A-A, doubles 10/11, otherwise plays S17/S27)
  if (difficulty === 'medium') {
    if (canSplitHand(dealer, round.level, round.variant)) {
      const pair = findSplitPairIndices(h.cards);
      const pv = pair ? cardPointValue(h.cards[pair[0]].rank) : cardPointValue(h.cards[0].rank);
      if (!(t31 && ev.total >= 29) && (pv === 11 || pv === 8 || pv === 9)) return 'split';
    }
    if (!t31 && canDoubleDown(dealer, round.level, round.variant) && !ev.isSoft && (ev.total === 11 || (ev.total === 10 && knowledge.tenShare >= 0.28))) {
      return 'double';
    }
    if (ev.isSoft) return ev.total <= baseBench ? 'hit' : 'stand';
    return ev.total < baseBench ? 'hit' : 'stand';
  }

  const allOppCardsVisible = round.participants
    .filter((p) => !p.isDealer && !p.folded)
    .every((p) => p.hands.every((ph) => ph.cards.every((c) => c.faceUp)));
  const highestExact = knowledge.knownMaxNonBust;
  const noBjWinLive = !knowledge.anyStandardBust;

  // Pro reads 100% visible showdown state cleanly:
  // - If D strictly beats OR ties highestExact -> D ALREADY wins (-2 Dealer No-BJ Win or -1 tied Win) at 0% bust risk -> Stand immediately!
  if (difficulty === 'pro' && allOppCardsVisible && highestExact > 0 && ev.total >= highestExact) {
    return 'stand';
  }
  if (difficulty === 'hard' && allOppCardsVisible && ev.total >= baseBench && ev.total > highestExact) {
    return 'stand';
  }

  // Hard & Pro Solved Free-Play Dealer Strategy:
  // 1. Splits (never split if Dealer already beats/ties highestExact or holds made 29+ in T31!)
  if (canSplitHand(dealer, round.level, round.variant)) {
    const pair = findSplitPairIndices(h.cards);
    const pv = pair ? cardPointValue(h.cards[pair[0]].rank) : cardPointValue(h.cards[0].rank);
    const avoidMadeT31 = t31 && ev.total >= 29;
    if (!avoidMadeT31) {
      if (freebet) {
        if (pv !== 10 && pv !== 5 && (highestExact === 0 || ev.total < highestExact)) {
          if (difficulty === 'pro') return 'split';
          if (pv === 11 || pv === 8 || pv === 9) return 'split';
        }
      } else if (pv === 11) {
        return 'split';
      } else if (!t31 && difficulty === 'pro' && pv === 9 && highestExact > 18) {
        return 'split';
      }
    }
  }

  // Asymmetric-Shield Dealer Doubles (-2 Win / +1 Loss) when trailing highestExact and No-BJ Win (-2) isn't live
  if (!dealer.pressed && canDoubleDown(dealer, round.level, round.variant)) {
    if (!noBjWinLive && (highestExact === 0 || ev.total < highestExact)) {
      if (!t31 && !ev.isSoft && (ev.total === 11 || ev.total === 10)) {
        if (difficulty === 'pro') return 'double';
        if (ev.total === 11 && isHeadsUpFreebet) return 'double';
      } else if (t31 && difficulty === 'pro' && !ev.isSoft && (ev.total === 20 || ev.total === 21)) {
        return 'double';
      }
    }
  }

  if (isFreeSplitHand && difficulty === 'pro') {
    const d0 = dealer.hands[0];
    const d0Ev = d0 ? evaluateHand(d0.cards, d0.isSplit, round.level, round.variant) : null;
    if (!isHeadsUpFreebet && d0Ev && !d0Ev.isBust && d0Ev.total >= 16 && d0Ev.total <= 18 && ev.total <= 17 && ev.total < d0Ev.total) {
      return 'stand';
    }
    if (ev.total < highestExact || ev.total <= 18) return 'hit';
    return 'stand';
  }

  if (ev.isSoft) {
    if (ev.total <= baseBench) return 'hit';
    if (ev.total === softAggro && highestExact >= goodTotal) return 'hit';
    return 'stand';
  }

  if (ev.total <= (t31 ? 21 : 11)) return 'hit';

  if (ev.total >= (t31 ? 22 : 12) && ev.total < baseBench) {
    if (difficulty === 'pro' && allOppCardsVisible && ev.total < highestExact) {
      const saferBottom = knowledge.knownMinNonBust > 0 && knowledge.knownMinNonBust < ev.total;
      if (saferBottom && !noBjWinLive && score < 0 && stats.bustProb >= 0.45) return 'stand';
    }
    return 'hit';
  }

  if (ev.total === baseBench) {
    if (difficulty === 'pro') {
      const saferBottom = knowledge.knownMinNonBust > 0 && knowledge.knownMinNonBust < ev.total;
      if (score <= STANDARD_FLOOR_L2) return 'stand';
      if (saferBottom && !noBjWinLive) return 'stand';
      return ev.total < highestExact ? 'hit' : 'stand';
    }
    return ev.total < highestExact ? 'hit' : 'stand';
  }

  return 'stand';
}

export function computeFinalStandings(seats, level) {
  return [...seats]
    .map((s) => ({
      ...s,
      finalScore: level === 1 ? ((s.score || 0) + (s.fp || 0)) : (s.score || 0),
    }))
    .sort((a, b) => {
      // Non-eliminated survivors always rank ahead of eliminated players; later elimination beats earlier
      const aElim = Boolean(a.eliminated);
      const bElim = Boolean(b.eliminated);
      if (aElim !== bElim) return aElim ? 1 : -1;
      if (aElim && bElim && (a.eliminatedRound || 0) !== (b.eliminatedRound || 0)) {
        return (b.eliminatedRound || 0) - (a.eliminatedRound || 0);
      }
      if (level >= 2) {
        // Level 2 & 3: FP first, then current score as tiebreaker (NO sum)
        const fpA = a.fp || 0;
        const fpB = b.fp || 0;
        if (fpA !== fpB) return fpA - fpB;
        return (a.score || 0) - (b.score || 0);
      }
      if (level === 1) {
        // Level 1: sum of score + fp, then lower fp as tiebreaker
        const fsA = (a.score || 0) + (a.fp || 0);
        const fsB = (b.score || 0) + (b.fp || 0);
        if (fsA !== fsB) return fsA - fsB;
        const fpA = a.fp || 0;
        const fpB = b.fp || 0;
        if (fpA !== fpB) return fpA - fpB;
        return (a.score || 0) - (b.score || 0);
      }
      return (a.score || 0) - (b.score || 0);
    });
}

/**
 * Evaluate whether a Bots Mode end condition has been reached after settling a round.
 * Supported types: 'rounds' | 'orbits' | 'forfeit_out' | 'fp_out' | 'last_standing' | 'none'
 */
export function evaluateEndCondition(endCondition, { roundNumber = 0, seats = [] } = {}) {
  if (!endCondition || !endCondition.type || endCondition.type === 'none') {
    return { reached: false, reason: null };
  }
  const target = Math.max(1, Math.floor(Number(endCondition.value) || 1));
  const seatCount = Math.max(1, Array.isArray(seats) ? seats.length : 1);

  if (endCondition.type === 'rounds') {
    if (roundNumber >= target) {
      return {
        reached: true,
        reason: `Completed ${target} round${target === 1 ? '' : 's'}`,
      };
    }
    return { reached: false, reason: null };
  }

  if (endCondition.type === 'orbits') {
    const totalRounds = target * seatCount;
    if (roundNumber >= totalRounds) {
      return {
        reached: true,
        reason: `Completed ${target} orbit${target === 1 ? '' : 's'} (${totalRounds} rounds)`,
      };
    }
    return { reached: false, reason: null };
  }

  if (endCondition.type === 'forfeit_out') {
    const hitters = (seats || []).filter((s) => (s.forfeitsDone?.length || 0) >= target);
    if (hitters.length > 0) {
      const names = hitters.map((s) => s.name).join(', ');
      return {
        reached: true,
        reason: `${names} completed ${target} forfeit${target === 1 ? '' : 's'}`,
      };
    }
    return { reached: false, reason: null };
  }

  if (endCondition.type === 'fp_out') {
    const hitters = (seats || []).filter((s) => (s.fp || 0) >= target);
    if (hitters.length > 0) {
      const names = hitters.map((s) => s.name).join(', ');
      return {
        reached: true,
        reason: `${names} reached ${target} FP`,
      };
    }
    return { reached: false, reason: null };
  }

  if (endCondition.type === 'last_standing') {
    const remaining = (seats || []).filter((s) => !s.eliminated);
    if (remaining.length <= target) {
      if (remaining.length === 0) {
        return { reached: true, reason: 'All players eliminated' };
      }
      const names = remaining.map((s) => s.name).join(', ');
      return {
        reached: true,
        reason: `${remaining.length} player${remaining.length === 1 ? '' : 's'} left (${names})`,
      };
    }
    return { reached: false, reason: null };
  }

  return { reached: false, reason: null };
}

export function formatEndConditionLabel(endCondition, seatCount = 6) {
  if (!endCondition || !endCondition.type || endCondition.type === 'none') return 'No Limit';
  const target = Math.max(1, Math.floor(Number(endCondition.value) || 1));
  if (endCondition.type === 'rounds') return `${target} Round${target === 1 ? '' : 's'}`;
  if (endCondition.type === 'orbits') return `${target} Orbit${target === 1 ? '' : 's'} (${target * seatCount}r)`;
  if (endCondition.type === 'forfeit_out') return `${target} Forfeit${target === 1 ? '' : 's'}`;
  if (endCondition.type === 'fp_out') return `${target} FP`;
  if (endCondition.type === 'last_standing') {
    const elimVal = endCondition.eliminationValue ? Math.max(1, Math.floor(Number(endCondition.eliminationValue))) : null;
    if (elimVal) {
      const unit = endCondition.eliminationType === 'fp_out' ? ' FP' : 'F';
      return `Last ${target} (${elimVal}${unit})`;
    }
    return `Last ${target}`;
  }
  return 'No Limit';
}

/**
 * Repair / migrate any resumed saved round so leaving mid-hand or resuming legacy saves never freezes.
 */
export function normalizeResumedRound(round, game) {
  if (!round || !Array.isArray(round.participants) || round.participants.length === 0) {
    if (!game?.seats?.length) return null;
    return startRound({
      seats: game.seats,
      dealerSeat: game.dealerSeat ?? game.seats[0].seat,
      roundNumber: game.roundNumber || 1,
      level: game.level ?? 0,
      variant: game.variant || 'normal',
    });
  }

  const r = cloneRound(round);
  const safeVariant = normalizeVariant(r.variant || game?.variant || 'normal');
  const rawLevel = r.level ?? game?.level ?? 0;
  const level = safeVariant === 'freebet' && rawLevel < 2 ? 2 : rawLevel;
  r.level = level;
  r.variant = safeVariant;

  // Ensure every participant has valid boolean pressDone, freebetTokens, and valid activeHandIndex
  r.participants.forEach((p) => {
    if (p.pressDone === undefined) {
      p.pressDone = level < 3 ? true : Boolean(p.pressed || p.junkDone || r.phase !== 'junk_chain');
    }
    if (p.freebetTokens === undefined) {
      p.freebetTokens = 0;
    }
    if (!Array.isArray(p.hands)) p.hands = [];
    p.hands.forEach((h) => {
      h.isFreeHand = Boolean(h.isFreeHand);
      h.isFreeDoubled = Boolean(h.isFreeDoubled);
    });
    if (p.activeHandIndex === undefined || p.activeHandIndex < 0 || p.activeHandIndex >= p.hands.length) {
      const idx = p.hands.findIndex((h) => h.status === 'active');
      p.activeHandIndex = idx >= 0 ? idx : 0;
    }
  });

  // Migrate legacy Level 3 'pre_round' phase into per-seat 'junk_chain'
  if (r.phase === 'pre_round') {
    r.phase = 'junk_chain';
    const firstValid = r.participants.findIndex((p) => !p.folded && (!p.junkDone || actorNeedsUpcardChoice(r, p)));
    r.junkTurnIndex = firstValid >= 0 ? firstValid : 0;
  }

  if (r.phase === 'junk_chain') {
    const actor = r.participants[r.junkTurnIndex];
    if (!actor || actor.folded || (level >= 2 && actor.junkDone && !actorNeedsUpcardChoice(r, actor))) {
      const nextIdx = r.participants.findIndex(
        (p, idx) => idx >= Math.max(0, r.junkTurnIndex || 0) && !p.folded && (!(level >= 2 && p.junkDone) || actorNeedsUpcardChoice(r, p))
      );
      if (nextIdx >= 0) {
        r.junkTurnIndex = nextIdx;
      } else {
        return finishJunkChain(r);
      }
    }
    return r;
  }

  if (r.phase === 'player_turns') {
    const cur = r.participants[r.turnIndex];
    if (!cur || cur.isDealer || cur.folded || !cur.hands.some((h) => h.status === 'active')) {
      const nextIdx = r.participants.findIndex(
        (p, idx) => idx > Math.max(-1, r.turnIndex ?? -1) && !p.isDealer && !p.folded && p.hands.some((h) => h.status === 'active')
      );
      if (nextIdx >= 0) {
        r.turnIndex = nextIdx;
        const firstH = r.participants[nextIdx].hands.findIndex((h) => h.status === 'active');
        r.participants[nextIdx].activeHandIndex = firstH >= 0 ? firstH : 0;
        return r;
      }
      // Transition to dealer_turn
      const dealerIdx = r.participants.findIndex((p) => p.isDealer);
      if (dealerIdx >= 0) {
        const d = r.participants[dealerIdx];
        d.hands.forEach((h) => {
          h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
        });
        const firstDH = d.hands.findIndex((h) => h.status === 'active');
        d.activeHandIndex = firstDH >= 0 ? firstDH : 0;
      }
      r.phase = 'dealer_turn';
      r.turnIndex = dealerIdx;
      return r;
    }
    const curH = cur.hands[cur.activeHandIndex];
    if (!curH || curH.status !== 'active') {
      const firstH = cur.hands.findIndex((h) => h.status === 'active');
      cur.activeHandIndex = firstH >= 0 ? firstH : 0;
    }
    return r;
  }

  if (r.phase === 'dealer_turn') {
    if (r.turnIndex === -1) return r;
    const d = r.participants[r.turnIndex];
    if (!d || !d.isDealer) {
      const dealerIdx = r.participants.findIndex((p) => p.isDealer);
      r.turnIndex = dealerIdx >= 0 ? dealerIdx : -1;
    }
    const dealer = r.participants[r.turnIndex];
    if (dealer) {
      const activeH = dealer.hands.findIndex((h) => h.status === 'active');
      if (activeH >= 0) {
        dealer.activeHandIndex = activeH;
      } else {
        r.turnIndex = -1;
      }
    }
    return r;
  }

  return r;
}
