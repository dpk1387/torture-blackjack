// Torture Blackjack game engine (Levels 0, 1, and 2) + Bot AI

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
    deck.push(...fresh);
    reshuffled = true;
  }
  return { card: deck.pop(), reshuffled };
}

export function cardPointValue(rank) {
  if (rank === 'A') return 11;
  if (rank === 'T' || rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  return Number(rank) || 0;
}

export function evaluateHand(cards = [], isSplitHand = false, level = 1) {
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
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  const isSoft = aces > 0 && total <= 21;
  const isBust = total > 21;
  // In Level 2, a 2-card 21 after splitting also counts as a Blackjack for scoring
  const allowSplitBj = level === 2;
  const isBlackjack = (!isSplitHand || allowSplitBj) && cards.length === 2 && total === 21;
  return { total, isSoft, isBust, isBlackjack, is21: total === 21 };
}

export function canSplitHand(participant, level) {
  if (level < 1 || !participant) return false;
  if (participant.hasQuadSplit) return false;
  // Dealer can only split in Level 2 (once, no resplits)
  if (participant.isDealer && level < 2) return false;
  if (!participant.hands || participant.hands.length !== 1) return false;
  const h = participant.hands[0];
  if (!h || h.status !== 'active' || h.isDoubled) return false;
  const cards = h.cards || [];
  if (cards.length !== 2) return false;
  return cardPointValue(cards[0].rank) === cardPointValue(cards[1].rank);
}

export function canDoubleDown(participant, level) {
  if (level < 2 || !participant || participant.hasQuadSplit) return false;
  const h = participant.hands?.[participant.activeHandIndex];
  if (!h || h.status !== 'active' || h.isQuadSplit || h.isDoubled) return false;
  return (h.cards || []).length === 2;
}

export function qualifiesForQuadSplit(participant, level) {
  if (level < 2 || !participant || participant.isDealer || participant.hasQuadSplit) return false;
  const allCards = (participant.hands || []).flatMap((h) => h.cards || []);
  if (allCards.length !== 4) return false;
  const counts = new Map();
  for (const c of allCards) {
    counts.set(c.rank, (counts.get(c.rank) || 0) + 1);
  }
  const freq = [...counts.values()].sort((a, b) => b - a);
  return (freq.length === 1 && freq[0] === 4) || (freq.length === 2 && freq[0] === 2 && freq[1] === 2);
}

export function dealerMustHit(cards, level = 1) {
  if (level >= 2) return false; // Level 2 Dealer has free play (no S17/H17)
  const ev = evaluateHand(cards, false, level);
  if (ev.isBust) return false;
  // H17: hit on < 17 or soft 17
  return ev.total < 17 || (ev.total === 17 && ev.isSoft);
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
  if (!seats || !seats.length) return 0;
  return seats[Math.floor(Math.random() * seats.length)].seat;
}

export function nextDealerSeat(seats, currentDealerSeat) {
  if (!seats || !seats.length) return 0;
  const idx = seats.findIndex((s) => s.seat === currentDealerSeat);
  return seats[(idx + 1) % seats.length].seat;
}

export function getLevel2PositionRole(round, seat) {
  if (!round || !Array.isArray(round.participants)) return null;
  const n = round.participants.length;
  const idx = round.participants.findIndex((p) => p.seat === seat);
  if (idx === -1) return null;
  if (idx === n - 1) return 'D';
  if (n >= 3 && idx === n - 2) return 'CO';
  if (n >= 4 && idx === n - 3) return 'HJ';
  return null;
}

/**
 * In Level 2:
 * - 2-4 players: only D (Dealer) must show 1 upcard
 * - 5-6 players: D (Dealer) and CO (1 right of Dealer) must show 1 upcard
 * - 7-8 players: D (Dealer), CO, and HJ (2 right of Dealer) must show 1 upcard
 * All other players play their initial 2 cards in secret.
 */
export function seatMustShowUpcard(round, participant) {
  if (!round || !participant) return false;
  if (round.level < 2) return true;
  if (participant.isDealer) return true;
  const n = round.participants.length;
  const idx = round.participants.findIndex((p) => p.seat === participant.seat);
  if (n >= 5 && idx === n - 2) return true;
  if (n >= 7 && idx === n - 3) return true;
  return false;
}

/**
 * Start a new round of Torture Blackjack using the persistent single deck.
 */
export function startRound({ seats, dealerSeat, roundNumber, level, deck: existingDeck }) {
  const deck = Array.isArray(existingDeck) ? [...existingDeck] : createShuffledDeck();
  const order = orderedSeatsFromDealerLeft(seats, dealerSeat);
  const inPlay = [];
  let didReshuffle = false;

  const takeCard = () => {
    const res = drawFromSingleDeck(deck, inPlay);
    if (res.reshuffled) didReshuffle = true;
    if (res.card) inPlay.push(res.card);
    return res.card;
  };

  const participants = order.map((s) => {
    const isDealer = s.seat === dealerSeat;
    const c1 = takeCard();
    const c2 = takeCard();
    const cards = level === 0
      ? [
          { ...c1, faceUp: true },
          { ...c2, faceUp: !isDealer },
        ]
      : [
          { ...c1, faceUp: false },
          { ...c2, faceUp: false },
        ];
    return {
      seat: s.seat,
      id: s.playerId ?? s.seat,
      name: s.name,
      isHero: !!s.isHero,
      isDealer,
      hasQuadSplit: false,
      folded: false,
      foldDecided: level < 1 || isDealer,
      consecutiveFoldsBefore: s.consecutiveFolds || 0,
      hands: [{ cards, isSplit: false, isDoubled: false, isQuadSplit: false, status: 'active' }],
      activeHandIndex: 0,
      roundOutcome: null,
      scoreBefore: s.score || 0,
      scoreAfter: s.score || 0,
      activeFloorBefore: level === 2 ? (s.activeFloor ?? STANDARD_FLOOR_L2) : 0,
      activeFloorAfter: level === 2 ? (s.activeFloor ?? STANDARD_FLOOR_L2) : 0,
      scoreDeltaText: '',
      triggeredForfeit: null,
    };
  });

  const reshuffleNote = didReshuffle ? ' (Deck reshuffled)' : '';

  if (level === 0) {
    participants.forEach((p) => {
      if (!p.isDealer) {
        const ev = evaluateHand(p.hands[0].cards, false, 0);
        if (ev.isBlackjack) {
          p.hands[0].status = 'blackjack';
          p.hands[0].cards = p.hands[0].cards.map((c) => ({ ...c, faceUp: true }));
        }
      }
    });
    const firstActiveIdx = participants.findIndex((p) => !p.isDealer && p.hands[0].status === 'active');
    if (firstActiveIdx === -1) {
      const dealerIdx = participants.findIndex((p) => p.isDealer);
      if (dealerIdx >= 0) {
        participants[dealerIdx].hands[0].cards = participants[dealerIdx].hands[0].cards.map((c) => ({ ...c, faceUp: true }));
      }
      return {
        roundNumber,
        level,
        dealerSeat,
        deck,
        participants,
        phase: 'dealer_turn',
        turnIndex: dealerIdx,
        junkCard: null,
        junkCards: [],
        junkSwappedSlots: [false, false],
        junkTurnIndex: -1,
        dealerUpcardChosen: true,
        dealerUpcardIndex: 0,
        lastEvent: `All players dealt Blackjack! Dealer reveals hole card.${reshuffleNote}`,
      };
    }
    return {
      roundNumber,
      level,
      dealerSeat,
      deck,
      participants,
      phase: 'player_turns',
      turnIndex: firstActiveIdx,
      junkCard: null,
      junkCards: [],
      junkSwappedSlots: [false, false],
      junkTurnIndex: -1,
      dealerUpcardChosen: true,
      dealerUpcardIndex: 0,
      lastEvent: `Round #${roundNumber} — Level 0 dealt face up.${reshuffleNote}`,
    };
  }

  if (level === 2) {
    const j0 = takeCard();
    const j1 = takeCard();
    const junkCards = [j0, j1].filter(Boolean).map((c) => ({ ...c, faceUp: true }));
    const firstActiveIdx = participants.findIndex((p) => !p.isDealer);
    return {
      roundNumber,
      level,
      dealerSeat,
      deck,
      participants,
      phase: 'junk_chain',
      turnIndex: 0,
      junkTurnIndex: firstActiveIdx >= 0 ? firstActiveIdx : 0,
      junkCard: junkCards[0] || null,
      junkCards,
      junkSwappedSlots: [false, false],
      inspectedJunkIndex: null,
      junkBurnedCard: null,
      junkBurnedCards: [],
      dealerUpcardChosen: false,
      dealerUpcardIndex: null,
      dealerJunkDone: false,
      lastEvent: `Round #${roundNumber} — Junk Chain begins with ${participants[firstActiveIdx >= 0 ? firstActiveIdx : 0].name}.${reshuffleNote}`,
    };
  }

  // Level 1: 1 Junk Card prepared; starts with first active player in junk_chain
  const rawJunk = takeCard();
  const junkCard = rawJunk ? { ...rawJunk, faceUp: true } : null;
  const firstActiveIdx = participants.findIndex((p) => !p.isDealer);
  return {
    roundNumber,
    level,
    dealerSeat,
    deck,
    participants,
    phase: 'junk_chain',
    turnIndex: 0,
    junkTurnIndex: firstActiveIdx >= 0 ? firstActiveIdx : 0,
    junkCard,
    junkCards: junkCard ? [junkCard] : [],
    junkSwappedSlots: [false, false],
    inspectedJunkIndex: null,
    junkBurnedCard: null,
    junkBurnedCards: [],
    dealerUpcardChosen: false,
    dealerUpcardIndex: null,
    dealerJunkDone: false,
    lastEvent: `Round #${roundNumber} — Junk Chain begins with ${participants[firstActiveIdx >= 0 ? firstActiveIdx : 0].name}.${reshuffleNote}`,
  };
}

function cloneRound(round) {
  return {
    ...round,
    deck: [...round.deck],
    junkCard: round.junkCard ? { ...round.junkCard } : null,
    junkCards: Array.isArray(round.junkCards) ? round.junkCards.map((c) => ({ ...c })) : [],
    junkSwappedSlots: [...(round.junkSwappedSlots || [false, false])],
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

export function canFoldParticipant(round, participant) {
  if (!round || !participant || (round.level !== 1 && round.level !== 2) || round.phase !== 'junk_chain') {
    return { ok: false, reason: 'Folding is only available during Level 1 or Level 2 pre-play check.' };
  }
  if (participant.isDealer) {
    return { ok: false, reason: 'Dealer (D) cannot fold.' };
  }
  if (participant.foldDecided || participant.folded) {
    return { ok: false, reason: 'Already decided this round.' };
  }
  if ((participant.scoreBefore ?? 0) < 0) {
    return { ok: false, reason: 'Cannot fold with a negative score.' };
  }
  const maxConsecFolds = round.level === 1 ? 1 : 2;
  if ((participant.consecutiveFoldsBefore ?? 0) >= maxConsecFolds) {
    return {
      ok: false,
      reason: maxConsecFolds === 1
        ? 'Cannot fold 2 rounds in a row in Level 1 (max 1 in a row).'
        : 'Cannot fold more than 2 rounds in a row.',
    };
  }
  const activeNonDealers = round.participants.filter((p) => !p.isDealer && !p.folded).length;
  if (activeNonDealers <= 1) {
    return { ok: false, reason: 'Last remaining player cannot fold.' };
  }
  return { ok: true };
}

export function applyFoldDecision(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  const check = canFoldParticipant(r, p);
  if (!check.ok) return round;
  p.folded = true;
  p.foldDecided = true;
  p.hands[0].status = 'folded';
  p.hands[0].cards = p.hands[0].cards.map((c) => ({ ...c, faceUp: false }));
  r.lastEvent = `${p.name} folded (score unchanged).`;
  
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  return r;
}

export function applyFoldPlay(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || p.isDealer || p.foldDecided) return round;
  p.folded = false;
  p.foldDecided = true;
  r.lastEvent = `${p.name} checked 2nd card and is deciding on Junk Card${r.level === 2 ? 's' : ''}.`;
  return r;
}

function nextActiveJunkIndex(r, currentIdx) {
  for (let i = currentIdx + 1; i < r.participants.length; i++) {
    if (!r.participants[i].folded) return i;
  }
  return r.participants.length;
}

export function chooseDealerUpcard(round, slotIndex) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p || !p.isDealer || r.dealerUpcardChosen) return round;
  if (r.level === 2 && !r.dealerJunkDone) return round;
  const upIdx = slotIndex === 1 ? 1 : 0;
  const holeIdx = upIdx === 0 ? 1 : 0;
  p.hands[0].cards[upIdx].faceUp = true;
  p.hands[0].cards[holeIdx].faceUp = false;
  r.dealerUpcardChosen = true;
  r.dealerUpcardIndex = upIdx;
  r.lastEvent = `${p.name} (Dealer) revealed their Upcard.`;
  if (r.level === 2 && r.dealerJunkDone) {
    return finishJunkChain(r);
  }
  return r;
}

export function inspectJunkCard(round, junkIndex) {
  if (round.phase !== 'junk_chain' || round.level !== 2) return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  if (p.isDealer && r.dealerJunkDone) return round;
  if (r.inspectedJunkIndex !== null && r.inspectedJunkIndex !== undefined) return round;
  const jIdx = junkIndex === 1 ? 1 : 0;
  if (!r.junkCards?.[jIdx]) return round;
  r.inspectedJunkIndex = jIdx;
  r.lastEvent = `${p.name} inspected Junk Card ${jIdx === 0 ? 'A' : 'B'}.`;
  return r;
}

function finishJunkChain(r) {
  r.junkBurnedCard = r.junkCard ? { ...r.junkCard, faceUp: false } : null;
  r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
  r.junkCard = null;
  r.junkCards = [];
  r.junkTurnIndex = -1;
  r.junkSwappedSlots = [false, false];
  r.inspectedJunkIndex = null;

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
 * Swap a hand card (slotIndex 0|1) with a junk card (junkIndex 0|1).
 * In Level 1, Dealer picks Upcard before Junk Chain.
 * In Level 2, participant inspects only 1 of 2 Junk Cards, but can swap with either
 * (touching the uninspected card requires taking it blindly), or swap both, or pass.
 * Dealer finishes Junk Chain BEFORE choosing/revealing Upcard.
 */
export function applyJunkSwap(round, slotIndex, junkIndex = null) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;

  if (r.level < 2 && p.isDealer && !r.dealerUpcardChosen) return round;
  if (r.level === 2 && p.isDealer && r.dealerJunkDone) return round;

  const idx = slotIndex === 1 ? 1 : 0;
  const otherIdx = idx === 0 ? 1 : 0;
  const jIdx = r.level === 2
    ? (junkIndex !== null && junkIndex !== undefined
        ? (junkIndex === 1 ? 1 : 0)
        : (r.inspectedJunkIndex !== null && r.inspectedJunkIndex !== undefined
            ? r.inspectedJunkIndex
            : 0))
    : 0;
  const activeJunk = r.level === 2 ? r.junkCards[jIdx] : r.junkCard;
  if (!activeJunk) return round;

  const removed = { ...p.hands[0].cards[idx], faceUp: true };
  const incoming = { ...activeJunk };

  if (p.isDealer) {
    if (r.level === 2) {
      // Dealer hasn't revealed upcard yet in Level 2
      incoming.faceUp = false;
      p.hands[0].cards[otherIdx].faceUp = false;
    } else {
      incoming.faceUp = idx === r.dealerUpcardIndex;
      p.hands[0].cards[otherIdx].faceUp = otherIdx === r.dealerUpcardIndex;
    }
  } else if (r.level === 2 && !seatMustShowUpcard(r, p)) {
    // Secret positions keep both initial cards face down after Junk Chain
    incoming.faceUp = false;
    p.hands[0].cards[otherIdx].faceUp = false;
  } else {
    // Level 1, or Level 2 upcard positions (CO in 5-8 max, HJ in 7-8 max): 1 card shown face up
    incoming.faceUp = true;
    p.hands[0].cards[otherIdx].faceUp = false;
  }

  p.hands[0].cards[idx] = incoming;

  if (r.level === 2) {
    const wasInspected = r.inspectedJunkIndex !== null && r.inspectedJunkIndex !== undefined;
    const isBlindSwap = wasInspected && jIdx !== r.inspectedJunkIndex;

    r.junkCards[jIdx] = removed;
    r.junkCard = r.junkCards[0] || null;
    r.inspectedJunkIndex = null;
    r.junkSwappedSlots = [false, false];
    if (p.isDealer) {
      r.dealerJunkDone = true;
      r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
      r.junkBurnedCard = r.junkBurnedCards[0] || null;
      r.junkCards = [];
      r.junkCard = null;
      r.lastEvent = isBlindSwap
        ? `${p.name} (Dealer) swapped Card ${idx + 1} with Blind Junk ${jIdx === 0 ? 'A' : 'B'} (Touch-Move rule) — now choose Upcard.`
        : `${p.name} (Dealer) swapped Card ${idx + 1} with Junk ${jIdx === 0 ? 'A' : 'B'} — now choose Upcard.`;
      return r;
    }
    r.lastEvent = isBlindSwap
      ? `${p.name} swapped Card ${idx + 1} with Blind Junk ${jIdx === 0 ? 'A' : 'B'} (Touch-Move rule).`
      : `${p.name} swapped Card ${idx + 1} with Junk ${jIdx === 0 ? 'A' : 'B'}.`;
    const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
    if (nextIdx >= r.participants.length) {
      return finishJunkChain(r);
    }
    r.junkTurnIndex = nextIdx;
    return r;
  }

  // Level 1: single swap advances turn
  r.junkCard = removed;
  r.junkCards = [removed];
  if (p.isDealer) {
    r.lastEvent = `${p.name} (Dealer) swapped card ${idx + 1} with the Junk Card.`;
    return finishJunkChain(r);
  }
  r.lastEvent = `${p.name} swapped card ${idx + 1} with the Junk Card.`;
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  return r;
}

export function applyJunkSwapBoth(round) {
  if (round.phase !== 'junk_chain' || round.level !== 2) return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  if (p.isDealer && r.dealerJunkDone) return round;
  if (!r.junkCards || r.junkCards.length < 2) return round;

  const oldHand0 = { ...p.hands[0].cards[0], faceUp: true };
  const oldHand1 = { ...p.hands[0].cards[1], faceUp: true };
  const inJunk0 = { ...r.junkCards[0] };
  const inJunk1 = { ...r.junkCards[1] };

  if (p.isDealer) {
    inJunk0.faceUp = false;
    inJunk1.faceUp = false;
  } else if (!seatMustShowUpcard(r, p)) {
    inJunk0.faceUp = false;
    inJunk1.faceUp = false;
  } else {
    inJunk0.faceUp = true;
    inJunk1.faceUp = false;
  }

  p.hands[0].cards[0] = inJunk0;
  p.hands[0].cards[1] = inJunk1;

  r.junkCards[0] = oldHand0;
  r.junkCards[1] = oldHand1;
  r.junkCard = r.junkCards[0] || null;
  r.inspectedJunkIndex = null;
  r.junkSwappedSlots = [true, true];

  if (p.isDealer) {
    r.dealerJunkDone = true;
    r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
    r.junkBurnedCard = r.junkBurnedCards[0] || null;
    r.junkCards = [];
    r.junkCard = null;
    r.lastEvent = `${p.name} (Dealer) swapped both cards with Junk Cards A & B — now choose Upcard.`;
    return r;
  }

  r.lastEvent = `${p.name} swapped both cards with Junk Cards A & B.`;
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  return r;
}

export function applyJunkPass(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;
  if (r.level < 2 && p.isDealer && !r.dealerUpcardChosen) return round;
  if (r.level === 2 && p.isDealer && r.dealerJunkDone) return round;

  r.junkSwappedSlots = [false, false];
  r.inspectedJunkIndex = null;

  if (p.isDealer) {
    if (r.level === 2) {
      r.dealerJunkDone = true;
      r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
      r.junkBurnedCard = r.junkBurnedCards[0] || null;
      r.junkCards = [];
      r.junkCard = null;
      r.lastEvent = `${p.name} (Dealer) passed on the Junk Card — now choose Upcard.`;
      return r;
    }
    r.lastEvent = `${p.name} (Dealer) passed on the Junk Card.`;
    return finishJunkChain(r);
  }

  if (r.level === 2 && !seatMustShowUpcard(r, p)) {
    p.hands[0].cards.forEach((c) => { c.faceUp = false; });
  } else if (!p.hands[0].cards.some((c) => c.faceUp)) {
    // Ensure 1 card is face up after deciding for upcard-required seats
    p.hands[0].cards[0].faceUp = true;
    p.hands[0].cards[1].faceUp = false;
  }

  r.lastEvent = `${p.name} passed in the Junk Chain.`;
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  return r;
}

export function applyBlackjackJunkSkip(round) {
  if (round.phase !== 'junk_chain') return round;
  const r = cloneRound(round);
  const p = r.participants[r.junkTurnIndex];
  if (!p) return round;

  p.foldDecided = true;
  p.folded = false;
  p.hands[0].status = 'stand';

  if (r.level === 1) {
    p.hands[0].cards[0].faceUp = true;
  } else if (r.level === 2 && seatMustShowUpcard(r, p) && !p.isDealer) {
    p.hands[0].cards[0].faceUp = true;
  }

  if (p.isDealer) {
    if (r.level === 2) {
      r.dealerJunkDone = true;
      r.junkBurnedCards = (r.junkCards || []).map((c) => ({ ...c, faceUp: false }));
      r.junkBurnedCard = r.junkBurnedCards[0] || null;
      r.junkCards = [];
      r.junkCard = null;
      r.lastEvent = `${p.name} (Dealer) has Blackjack! Choose Upcard.`;
      return r;
    }
    r.lastEvent = `${p.name} (Dealer) has Blackjack!`;
    return finishJunkChain(r);
  }

  r.lastEvent = `${p.name} has Blackjack! Skipping Junk Chain.`;
  const nextIdx = nextActiveJunkIndex(r, r.junkTurnIndex);
  if (nextIdx >= r.participants.length) {
    return finishJunkChain(r);
  }
  r.junkTurnIndex = nextIdx;
  return r;
}

function triggerQuadSplitOnParticipant(r, p) {
  const allCards = p.hands.flatMap((h) => h.cards);
  if (allCards.length !== 4) return false;
  const inPlay = activeRoundCards(r);
  p.hasQuadSplit = true;
  p.hands = allCards.map((baseCard) => {
    const { card: downCard } = drawFromSingleDeck(r.deck, inPlay);
    if (downCard) inPlay.push(downCard);
    const cards = [
      { ...baseCard, faceUp: true },
      ...(downCard ? [{ ...downCard, faceUp: false }] : []),
    ];
    const ev = evaluateHand(cards, true, r.level);
    return {
      cards,
      isSplit: true,
      isDoubled: false,
      isQuadSplit: true,
      status: ev.total === 21 ? 'stand' : 'active',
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
    // Dealer finished all hands
    r.turnIndex = -1;
    return r;
  }
  // Move to next active non-dealer player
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
    const dEval = evaluateHand(d.hands[0].cards, false, r.level);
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
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer) return round;
  const h = p.hands[p.activeHandIndex];
  if (!h || h.status !== 'active') return round;

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  // Check mandatory Quad Split first (before checking 21/stand, unless busted)
  if (!ev.isBust && qualifiesForQuadSplit(p, r.level)) {
    triggerQuadSplitOnParticipant(r, p);
    r.lastEvent = `${p.name} hit and triggered a mandatory Quad Split!${reshuffleTag}`;
    if (p.hands.every((handItem) => handItem.status !== 'active')) {
      return advanceTurn(r);
    }
    return r;
  }

  if (ev.isBust) {
    h.status = 'bust';
    if (r.level === 2) {
      // In Level 2, busting immediately reveals all of the player's cards
      p.hands.forEach((handItem) => {
        handItem.cards = handItem.cards.map((c) => ({ ...c, faceUp: true }));
      });
    } else if (!p.hasQuadSplit && p.hands.every((handItem) => handItem.status === 'bust')) {
      p.hands.forEach((handItem) => {
        handItem.cards = handItem.cards.map((c) => ({ ...c, faceUp: true }));
      });
    } else if (p.hasQuadSplit) {
      h.cards = h.cards.map((c) => ({ ...c, faceUp: true }));
    } else if (p.hands.length === 1) {
      p.hands[0].cards = p.hands[0].cards.map((c) => ({ ...c, faceUp: true }));
    }
    r.lastEvent = `${p.name} hit and busted (${ev.total}).${reshuffleTag}`;
    return advanceTurn(r);
  }
  if (ev.total === 21) {
    h.status = 'stand';
    r.lastEvent = `${p.name} hit 21.${reshuffleTag}`;
    return advanceTurn(r);
  }
  r.lastEvent = `${p.name} hit.${reshuffleTag}`;
  return r;
}

export function applyPlayerStand(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer) return round;
  const h = p.hands[p.activeHandIndex];
  if (!h || h.status !== 'active') return round;

  h.status = 'stand';
  r.lastEvent = `${p.name} stood.`;
  return advanceTurn(r);
}

export function applyPlayerSplit(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!canSplitHand(p, r.level) || p.isDealer) return round;

  const [c0, c1] = p.hands[0].cards;
  const draw0 = drawFromSingleDeck(r.deck, activeRoundCards(r));
  const d0 = draw0.card;
  const keepSecretBase = r.level === 2;
  const hand0Cards = [
    { ...c0, faceUp: keepSecretBase ? c0.faceUp : true },
    ...(d0 ? [{ ...d0, faceUp: true }] : []),
  ];

  const draw1 = drawFromSingleDeck(r.deck, [...activeRoundCards(r), ...(d0 ? [d0] : [])]);
  const d1 = draw1.card;
  const hand1Cards = [
    { ...c1, faceUp: keepSecretBase ? c1.faceUp : true },
    ...(d1 ? [{ ...d1, faceUp: true }] : []),
  ];

  const ev0 = evaluateHand(hand0Cards, true, r.level);
  const ev1 = evaluateHand(hand1Cards, true, r.level);

  p.hands = [
    { cards: hand0Cards, isSplit: true, isDoubled: false, isQuadSplit: false, status: ev0.total === 21 ? 'stand' : 'active' },
    { cards: hand1Cards, isSplit: true, isDoubled: false, isQuadSplit: false, status: ev1.total === 21 ? 'stand' : 'active' },
  ];

  // Check mandatory Quad Split immediately after Split (e.g., 7-7 + 7-7 or 9-9 + 4-4 or 9-4 + 9-4)
  if (qualifiesForQuadSplit(p, r.level)) {
    triggerQuadSplitOnParticipant(r, p);
    r.lastEvent = `${p.name} split and triggered a mandatory Quad Split!`;
    if (p.hands.every((h) => h.status !== 'active')) {
      return advanceTurn(r);
    }
    return r;
  }

  p.activeHandIndex = p.hands[0].status === 'active' ? 0 : (p.hands[1].status === 'active' ? 1 : 0);
  r.lastEvent = `${p.name} split into 2 hands.`;

  if (p.hands.every((h) => h.status !== 'active')) {
    return advanceTurn(r);
  }
  return r;
}

export function applyPlayerDouble(round) {
  if (round.phase !== 'player_turns') return round;
  const r = cloneRound(round);
  const p = r.participants[r.turnIndex];
  if (!p || p.isDealer || !canDoubleDown(p, r.level)) return round;
  const h = p.hands[p.activeHandIndex];

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.isDoubled = true;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    if (r.level === 2) {
      p.hands.forEach((handItem) => {
        handItem.cards = handItem.cards.map((c) => ({ ...c, faceUp: true }));
      });
    } else if (p.hands.length === 1) {
      p.hands[0].cards = p.hands[0].cards.map((c) => ({ ...c, faceUp: true }));
    }
    r.lastEvent = `${p.name} doubled down and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    r.lastEvent = `${p.name} doubled down.${reshuffleTag}`;
  }
  return advanceTurn(r);
}

export function applyDealerHit(round) {
  if (round.phase !== 'dealer_turn') return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer) return round;
  const h = d.hands[d.activeHandIndex];
  if (!h || h.status !== 'active') return round;
  if (r.level < 2 && !dealerMustHit(h.cards, r.level)) return round;

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    r.lastEvent = `${d.name} (Dealer) hit and busted (${ev.total}).${reshuffleTag}`;
    return advanceTurn(r);
  }
  if (ev.total === 21) {
    h.status = 'stand';
    r.lastEvent = `${d.name} (Dealer) hit 21.${reshuffleTag}`;
    return advanceTurn(r);
  }
  r.lastEvent = `${d.name} (Dealer) hit (${ev.total}).${reshuffleTag}`;
  return r;
}

export function applyDealerStand(round) {
  if (round.phase !== 'dealer_turn') return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer) return round;
  const h = d.hands[d.activeHandIndex];
  if (!h) return round;
  if (r.level < 2 && dealerMustHit(h.cards, r.level)) return round;
  const ev = evaluateHand(h.cards, h.isSplit, r.level);
  if (h.status === 'active') {
    h.status = ev.isBust ? 'bust' : 'stand';
  }
  r.lastEvent = `${d.name} (Dealer) stood (${ev.total}).`;
  return advanceTurn(r);
}

export function applyDealerSplit(round) {
  if (round.phase !== 'dealer_turn' || round.level < 2) return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer || !canSplitHand(d, r.level)) return round;

  const [c0, c1] = d.hands[0].cards;
  const draw0 = drawFromSingleDeck(r.deck, activeRoundCards(r));
  const d0 = draw0.card;
  const hand0Cards = [{ ...c0, faceUp: true }, ...(d0 ? [{ ...d0, faceUp: true }] : [])];

  const draw1 = drawFromSingleDeck(r.deck, [...activeRoundCards(r), ...(d0 ? [d0] : [])]);
  const d1 = draw1.card;
  const hand1Cards = [{ ...c1, faceUp: true }, ...(d1 ? [{ ...d1, faceUp: true }] : [])];

  const ev0 = evaluateHand(hand0Cards, true, r.level);
  const ev1 = evaluateHand(hand1Cards, true, r.level);

  d.hands = [
    { cards: hand0Cards, isSplit: true, isDoubled: false, isQuadSplit: false, status: ev0.total === 21 ? 'stand' : 'active' },
    { cards: hand1Cards, isSplit: true, isDoubled: false, isQuadSplit: false, status: ev1.total === 21 ? 'stand' : 'active' },
  ];
  d.activeHandIndex = d.hands[0].status === 'active' ? 0 : (d.hands[1].status === 'active' ? 1 : 0);
  r.lastEvent = `${d.name} (Dealer) split into 2 hands.`;

  if (d.hands.every((h) => h.status !== 'active')) {
    return advanceTurn(r);
  }
  return r;
}

export function applyDealerDouble(round) {
  if (round.phase !== 'dealer_turn' || round.level < 2) return round;
  const r = cloneRound(round);
  const d = r.participants[r.turnIndex];
  if (!d || !d.isDealer || !canDoubleDown(d, r.level)) return round;
  const h = d.hands[d.activeHandIndex];

  const { card: drawn, reshuffled } = drawFromSingleDeck(r.deck, activeRoundCards(r));
  if (!drawn) return round;
  h.isDoubled = true;
  h.cards.push({ ...drawn, faceUp: true });
  const ev = evaluateHand(h.cards, h.isSplit, r.level);
  const reshuffleTag = reshuffled ? ' (Deck reshuffled)' : '';

  if (ev.isBust) {
    h.status = 'bust';
    r.lastEvent = `${d.name} (Dealer) doubled down and busted (${ev.total}).${reshuffleTag}`;
  } else {
    h.status = 'stand';
    r.lastEvent = `${d.name} (Dealer) doubled down (${ev.total}).${reshuffleTag}`;
  }
  return advanceTurn(r);
}

function compareQuadHandVsDealer(qEval, dealerHandEvals) {
  if (qEval.isBust) return 'loss';
  if (dealerHandEvals.length === 1) {
    const de = dealerHandEvals[0];
    if (de.isBust) return 'win';
    if (qEval.total > de.total) return 'win';
    if (qEval.total === de.total) return 'push';
    return 'loss';
  }
  // 2 Dealer hands (Dealer Split)
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  for (const de of dealerHandEvals) {
    if (de.isBust || qEval.total > de.total) wins += 1;
    else if (qEval.total === de.total) pushes += 1;
    else losses += 1;
  }
  if (wins >= 1 && losses === 0) return 'win';
  if (losses >= 1 && wins === 0) return 'loss';
  return 'push';
}

function evaluateForfeits(s, r, validForfeits) {
  const lfs = validForfeits.length > 0 ? validForfeits[0].threshold : null;
  if (lfs === null) return null;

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
      tier: fpAwarded,
      threshold: validForfeits[tierIdx].threshold,
      label: validForfeits[tierIdx].label || `Forfeit #${fpAwarded}`,
      fpAwarded,
    };
    s.forfeitsDone = [...(s.forfeitsDone || []), triggered];
    s.forfeitArmed = false;
    s.peakScore = 0;
    return triggered;
  }
  return null;
}

/**
 * Settle the round: reveal all cards, compute Absolute (=) then Relative (+/-),
 * apply Level 2 Standard Floor / Breakthrough clamping, and evaluate Forfeits.
 */
export function settleRound(round, seats, forfeits = []) {
  const r = cloneRound(round);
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
    const dEval = evaluateHand(dealer.hands[0].cards, false, 0);

    const playerEvals = r.participants
      .filter((p) => !p.isDealer)
      .map((p) => ({ p, ev: evaluateHand(p.hands[0].cards, false, 0) }));

    for (const { p, ev } of playerEvals) {
      const s = seatMap.get(p.seat);
      const before = s.score || 0;
      let outcome = 'push';
      let after = before;
      let deltaText = 'Push (=0)';

      if (ev.isBlackjack && !dEval.isBlackjack) {
        outcome = 'blackjack';
        after = -1;
        deltaText = 'BJ (=-1)';
      } else if (ev.isBlackjack && dEval.isBlackjack) {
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
      } else if (ev.total < dEval.total) {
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
    } else if (nonBustedPlayers.length > 0 && nonBustedPlayers.every((x) => x.ev.total > dEval.total)) {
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

    r.lastEvent = `Round #${r.roundNumber} complete.`;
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
        const ev = evaluateHand(h.cards, h.isSplit, 1);
        allHands.push({ p, h, hIdx, ev });
      });
    });

    const nonBusted = allHands.filter((item) => !item.ev.isBust);
    const maxTotal = nonBusted.length ? Math.max(...nonBusted.map((x) => x.ev.total)) : null;
    const minTotal = nonBusted.length ? Math.min(...nonBusted.map((x) => x.ev.total)) : null;

    for (const item of allHands) {
      if (item.ev.isBlackjack) item.h.outcome = 'blackjack';
      else if (item.ev.isBust) item.h.outcome = 'bust';
      else if (maxTotal !== null && item.ev.total === maxTotal) item.h.outcome = 'win';
      else if (minTotal !== null && item.ev.total === minTotal && minTotal < maxTotal) item.h.outcome = 'loss';
      else item.h.outcome = 'push';
    }

    for (const p of r.participants) {
      const s = seatMap.get(p.seat);
      const before = s.score || 0;

      if (p.folded) {
        s.score = before;
        s.consecutiveFolds = (s.consecutiveFolds || 0) + 1;
        p.roundOutcome = 'folded';
        p.scoreBefore = before;
        p.scoreAfter = before;
        p.scoreDeltaText = 'Folded (0)';
        p.triggeredForfeit = null;
        continue;
      }

      s.consecutiveFolds = 0;

      const outcomes = p.hands.map((h) => h.outcome);
      const numBJ = outcomes.filter((o) => o === 'blackjack').length;
      const numWin = outcomes.filter((o) => o === 'win').length;
      const numPush = outcomes.filter((o) => o === 'push').length;
      const numLoss = outcomes.filter((o) => o === 'loss').length;
      const numBust = outcomes.filter((o) => o === 'bust').length;

      let score = before;
      const parts = [];

      if (numBJ > 0) {
        score = -2 * numBJ;
        parts.push(`BJ (=${score})`);
      } else if (numWin > 0) {
        score = -1 * numWin;
        parts.push(numWin > 1 ? `${numWin} Wins (=${score})` : 'Win (=-1)');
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

      s.score = score;
      const triggered = evaluateForfeits(s, r, validForfeits);
      p.roundOutcome = outcomes.join(' / ');
      p.scoreBefore = before;
      p.scoreAfter = score;
      p.scoreDeltaText = parts.join(' ');
      p.triggeredForfeit = triggered;
    }

    r.lastEvent = `Round #${r.roundNumber} settled.`;
    return { round: r, nextSeats: seats.map((s) => seatMap.get(s.seat)) };
  }

  // ---------------- LEVEL 2 SETTLEMENT ----------------
  const dealer = r.participants.find((p) => p.isDealer);
  const dealerHandEvals = dealer.hands.map((h) => evaluateHand(h.cards, h.isSplit, 2));

  // Standard (non-Quad-Split, non-folded) hands compete across the table
  const stdHands = [];
  r.participants.forEach((p) => {
    if (p.folded || p.hasQuadSplit) return;
    p.hands.forEach((h, hIdx) => {
      const ev = evaluateHand(h.cards, h.isSplit, 2);
      stdHands.push({ p, h, hIdx, ev });
    });
  });

  const stdNonBusted = stdHands.filter((x) => !x.ev.isBust);
  const stdMax = stdNonBusted.length ? Math.max(...stdNonBusted.map((x) => x.ev.total)) : null;
  const stdMin = stdNonBusted.length ? Math.min(...stdNonBusted.map((x) => x.ev.total)) : null;

  for (const item of stdHands) {
    if (item.ev.isBlackjack) item.h.outcome = 'blackjack';
    else if (item.ev.isBust) item.h.outcome = 'bust';
    else if (stdMax !== null && item.ev.total === stdMax) item.h.outcome = 'win';
    else if (stdMin !== null && item.ev.total === stdMin && stdMin < stdMax) item.h.outcome = 'loss';
    else item.h.outcome = 'push';
  }

  // Check Dealer No-BJ Win: Dealer holds sole or tied stdMax without BJ & no standard Player busted
  const anyStdPlayerBust = stdHands.some((x) => !x.p.isDealer && x.ev.isBust);
  const dealerHasNoBjWin =
    stdMax !== null &&
    !anyStdPlayerBust &&
    dealerHandEvals.some((de) => !de.isBust && !de.isBlackjack && de.total === stdMax);

  // Count standard Blackjack participants for Sole BJ / Sole Double BJ
  const bjParticipantCount = r.participants.filter(
    (p) => !p.folded && !p.hasQuadSplit && p.hands.some((h) => h.outcome === 'blackjack')
  ).length;

  const lfsForFreefall = validForfeits.length > 0 ? validForfeits[0].threshold : 4;

  for (const p of r.participants) {
    const s = seatMap.get(p.seat);
    const before = s.score || 0;
    const prevFloor = s.activeFloor ?? STANDARD_FLOOR_L2;
    const parts = [];
    let breakthrough = false;

    if (p.folded) {
      s.score = before;
      s.consecutiveFolds = (s.consecutiveFolds || 0) + 1;
      p.roundOutcome = 'folded';
      p.scoreBefore = before;
      p.scoreAfter = before;
      p.activeFloorBefore = prevFloor;
      p.activeFloorAfter = prevFloor;
      p.scoreDeltaText = 'Folded (0)';
      p.triggeredForfeit = null;
      continue;
    }

    s.consecutiveFolds = 0;

    if (p.hasQuadSplit) {
      let quadW = 0;
      let quadP = 0;
      let quadL = 0;
      const evals = p.hands.map((h) => evaluateHand(h.cards, true, 2));
      p.hands.forEach((h, idx) => {
        const res = compareQuadHandVsDealer(evals[idx], dealerHandEvals);
        h.outcome = res;
        if (res === 'win') quadW += 1;
        else if (res === 'push') quadP += 1;
        else quadL += 1;
      });

      const allBJs = evals.every((e) => e.isBlackjack);
      const all21s = evals.every((e) => e.is21);
      let score = before;

      if (allBJs) {
        score = -8;
        breakthrough = true;
        parts.push('God Hand (=-8)');
      } else if (all21s) {
        score = -7;
        breakthrough = true;
        parts.push('Apex Hand (=-7)');
      } else if (quadW === 4 && quadP === 0 && quadL === 0) {
        score = -5;
        breakthrough = true;
        parts.push('True Sweep 4-0-0 (=-5)');
      } else if (quadW === 0 && quadP === 0 && quadL === 4) {
        score = Math.max(lfsForFreefall, before + 3);
        parts.push(`Freefall 0-0-4 (=${score})`);
      } else {
        score = quadL - quadW;
        parts.push(`Quad ${quadW}-${quadP}-${quadL} (=${score})`);
      }

      if (!breakthrough) {
        score = Math.max(prevFloor, score);
      }
      let nextFloor = prevFloor;
      if (score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
      else if (breakthrough) nextFloor = Math.min(prevFloor, score);

      s.score = score;
      s.activeFloor = nextFloor;
      const triggered = evaluateForfeits(s, r, validForfeits);
      p.roundOutcome = `${quadW}-${quadP}-${quadL}`;
      p.scoreBefore = before;
      p.scoreAfter = score;
      p.activeFloorBefore = prevFloor;
      p.activeFloorAfter = nextFloor;
      p.scoreDeltaText = parts.join(' ');
      p.triggeredForfeit = triggered;
      continue;
    }

    // Standard Level 2 scoring: Step 1 Absolute (=), Step 2 Relative (+/-)
    let base = before;
    const doublePushes = p.hands.filter((h) => h.outcome === 'push' && h.isDoubled).length;
    const pushes = p.hands.filter((h) => h.outcome === 'push' && !h.isDoubled).length;

    if (doublePushes > 0) {
      base = 1;
      parts.push('2× Push (=1)');
    } else if (pushes > 0) {
      base = 0;
      parts.push('Push (=0)');
    }

    let rel = 0;
    const bjCount = p.hands.filter((h) => h.outcome === 'blackjack').length;
    if (bjCount > 0) {
      const isSole = bjParticipantCount === 1;
      if (bjCount >= 2) {
        if (isSole) {
          rel -= 4;
          breakthrough = true;
          parts.push('Sole 2× BJ (-4)');
        } else {
          rel -= 3;
          parts.push('2× BJ (-3)');
        }
      } else if (isSole) {
        rel -= 3;
        parts.push('Sole BJ (-3)');
      } else {
        rel -= 2;
        parts.push('BJ (-2)');
      }
    }

    // Wins
    const winHands = p.hands.filter((h) => h.outcome === 'win');
    if (winHands.length > 0) {
      if (p.isDealer && dealerHasNoBjWin) {
        // One win counts as Dealer No-BJ Win (-2); any 2nd split win adds normally
        const dWinVal = winHands[0].isDoubled ? -2 : -2;
        rel += dWinVal;
        parts.push('Dealer No-BJ Win (-2)');
        for (let i = 1; i < winHands.length; i++) {
          const wv = winHands[i].isDoubled ? -2 : -1;
          rel += wv;
          parts.push(winHands[i].isDoubled ? '2× Win (-2)' : 'Win (-1)');
        }
      } else {
        winHands.forEach((h) => {
          const wv = h.isDoubled ? -2 : -1;
          rel += wv;
          parts.push(h.isDoubled ? '2× Win (-2)' : 'Win (-1)');
        });
      }
    }

    // Busts
    p.hands.filter((h) => h.outcome === 'bust').forEach((h) => {
      const bv = h.isDoubled ? 2 : 1;
      rel += bv;
      parts.push(h.isDoubled ? '2× Bust (+2)' : 'Bust (+1)');
    });

    // Losses (if Dealer No-BJ Win occurred, players who didn't tie stdMax take Lose to No-BJ Dealer +2)
    const lossHands = p.hands.filter((h) => h.outcome === 'loss');
    if (lossHands.length > 0) {
      if (!p.isDealer && dealerHasNoBjWin) {
        lossHands.forEach((h, idx) => {
          if (idx === 0) {
            rel += 2;
            parts.push('Lose No-BJ Dealer (+2)');
          } else {
            const lv = h.isDoubled ? 2 : 1;
            rel += lv;
            parts.push(h.isDoubled ? '2× Loss (+2)' : 'Loss (+1)');
          }
        });
      } else {
        lossHands.forEach((h) => {
          const lv = h.isDoubled ? 2 : 1;
          rel += lv;
          parts.push(h.isDoubled ? '2× Loss (+2)' : 'Loss (+1)');
        });
      }
    } else if (!p.isDealer && dealerHasNoBjWin) {
      // Any player who didn't tie Dealer for highest total (e.g. pushed between high & low) is punished (+2)
      const tiedDealerHigh = p.hands.some((h, idx) => {
        const ev = evaluateHand(h.cards, h.isSplit, 2);
        return !ev.isBust && ev.total === stdMax;
      });
      if (!tiedDealerHigh && pushes === 0 && doublePushes === 0) {
        // Wait: if they had no loss hand and no win hand, they didn't tie Dealer
        rel += 2;
        parts.push('Lose No-BJ Dealer (+2)');
      } else if (!tiedDealerHigh && (pushes > 0 || doublePushes > 0)) {
        // Even if they had a middle Push hand in >2 players, rule 2.20 says "Any Player who does not tie with the Dealer for highest total is punished"
        rel += 2;
        parts.push('Lose No-BJ Dealer (+2)');
      }
    }

    const rawScore = base + rel;
    const score = breakthrough ? rawScore : Math.max(prevFloor, rawScore);
    let nextFloor = prevFloor;
    if (score >= STANDARD_FLOOR_L2) nextFloor = STANDARD_FLOOR_L2;
    else if (breakthrough) nextFloor = Math.min(prevFloor, score);

    s.score = score;
    s.activeFloor = nextFloor;
    const triggered = evaluateForfeits(s, r, validForfeits);

    p.roundOutcome = p.hands.map((h) => h.outcome).join(' / ');
    p.scoreBefore = before;
    p.scoreAfter = score;
    p.activeFloorBefore = prevFloor;
    p.activeFloorAfter = nextFloor;
    p.scoreDeltaText = parts.join(' ');
    p.triggeredForfeit = triggered;
  }

  r.lastEvent = `Round #${r.roundNumber} settled.`;
  return { round: r, nextSeats: seats.map((s) => seatMap.get(s.seat)) };
}

// ---------------- Bot AI Decisions ----------------

function handStrengthRank(cards, level = 1) {
  const ev = evaluateHand(cards, false, level);
  if (ev.isBlackjack) return 100;
  if (ev.total === 20) return 90;
  if (ev.total === 19) return 78;
  if (ev.total === 18) return 65;
  if (ev.isSoft) return 55 + (ev.total - 12);
  if (ev.total === 11) return 60;
  if (ev.total === 10) return 52;
  if (ev.total === 9) return 38;
  if (ev.total >= 12 && ev.total <= 16) return 12 - (ev.total - 12);
  return 25;
}

export function decideBotFoldAction(round, participant, difficulty = 'medium') {
  const check = canFoldParticipant(round, participant);
  if (!check.ok) return 'play';

  // Bot inspects only its 1st hole card fairly
  const c0 = participant.hands[0]?.cards?.[0];
  const v0 = c0 ? cardPointValue(c0.rank) : 7;
  const score = participant.scoreBefore ?? 0;

  if (v0 === 11 || v0 === 10 || v0 === 9) return 'play';
  if (difficulty === 'easy') {
    return Math.random() < 0.25 ? 'fold' : 'play';
  }
  const danger = score >= 3 ? 0.65 : score >= 1 ? 0.38 : 0.22;
  const consecPenalty = (participant.consecutiveFoldsBefore ?? 0) === 1 ? 0.6 : 1;
  if (v0 >= 2 && v0 <= 6 && Math.random() < danger * consecPenalty) {
    return 'fold';
  }
  return 'play';
}

export function decideBotDealerUpcard(participant, difficulty = 'medium') {
  const cards = participant.hands[0].cards;
  const v0 = cardPointValue(cards[0].rank);
  const v1 = cardPointValue(cards[1].rank);
  if (difficulty === 'easy') return Math.random() < 0.5 ? 0 : 1;
  return v0 >= v1 ? 0 : 1;
}

export function decideBotJunkAction(round, participant, difficulty = 'medium') {
  const cards = participant.hands[0].cards;
  const ev = evaluateHand(cards, false, round.level);
  if (ev.isBlackjack) return { action: 'pass' };

  const currentRank = handStrengthRank(cards, round.level);
  const junkList = round.level === 2
    ? (round.junkCards || [])
    : (round.junkCard ? [round.junkCard] : []);

  // In Level 2, bot can also switch both if both junk cards form a much stronger hand
  if (round.level === 2 && junkList.length >= 2 && difficulty !== 'easy') {
    const bothRank = handStrengthRank([junkList[0], junkList[1]], round.level);
    if (bothRank >= 75 && bothRank > currentRank + 10) {
      return { action: 'swap_both' };
    }
  }

  // In Level 2, participant may only look at ONE junk card instead of both
  const chosenIdx = round.level === 2
    ? (round.inspectedJunkIndex !== null && round.inspectedJunkIndex !== undefined
        ? round.inspectedJunkIndex
        : (junkList.length > 1 && Math.random() < 0.5 ? 1 : 0))
    : 0;
  const jc = junkList[chosenIdx];
  if (!jc) return { action: 'pass' };

  if (difficulty === 'easy') {
    if (Math.random() < 0.35) {
      return {
        action: 'swap',
        slotIndex: Math.random() < 0.5 ? 0 : 1,
        junkIndex: chosenIdx,
      };
    }
    return { action: 'pass' };
  }

  const margin = difficulty === 'medium' ? 5 : 1;
  const r0 = handStrengthRank([jc, cards[1]], round.level);
  const r1 = handStrengthRank([cards[0], jc], round.level);
  const g0 = r0 - currentRank;
  const g1 = r1 - currentRank;
  const bestSlot = g0 >= g1 ? 0 : 1;
  const bestGain = Math.max(g0, g1);

  if (bestGain >= margin) {
    return { action: 'swap', slotIndex: bestSlot, junkIndex: chosenIdx };
  }
  return { action: 'pass' };
}

export function decideBotPlayAction(round, participant, difficulty = 'medium') {
  const h = participant.hands[participant.activeHandIndex];
  if (!h) return 'stand';
  const ev = evaluateHand(h.cards, h.isSplit, round.level);
  if (ev.isBust || ev.total >= 21) return 'stand';

  // Split logic (Levels 1 & 2)
  if (canSplitHand(participant, round.level)) {
    const pairVal = cardPointValue(h.cards[0].rank);
    if (difficulty === 'easy') {
      if (Math.random() < 0.45) return 'split';
    } else if (difficulty === 'medium') {
      if (pairVal === 11 || pairVal === 8 || pairVal === 9 || pairVal === 7) return 'split';
    } else {
      if (pairVal === 11 || pairVal === 8 || pairVal === 9 || pairVal === 7 || pairVal === 6) return 'split';
      if (pairVal === 2 || pairVal === 3) return 'split';
    }
  }

  const dealer = round.participants.find((p) => p.isDealer);
  const dealerUp = dealer?.hands[0]?.cards.find((c) => c.faceUp);
  const upVal = dealerUp ? cardPointValue(dealerUp.rank) : 7;

  // Double Down logic (Level 2)
  if (canDoubleDown(participant, round.level)) {
    if (difficulty === 'easy') {
      if ((ev.total === 10 || ev.total === 11) && Math.random() < 0.5) return 'double';
    } else if (!ev.isSoft) {
      if (ev.total === 11) return 'double';
      if (ev.total === 10 && upVal <= 9) return 'double';
      if (ev.total === 9 && upVal >= 3 && upVal <= 6 && difficulty !== 'medium') return 'double';
    } else if (difficulty === 'pro' && ev.total >= 16 && ev.total <= 18 && upVal >= 4 && upVal <= 6) {
      return 'double';
    }
  }

  if (difficulty === 'easy') {
    if (ev.total <= 13) return 'hit';
    if (ev.total >= 18) return 'stand';
    return Math.random() < 0.45 ? 'hit' : 'stand';
  }

  if (difficulty === 'medium') {
    if (ev.isSoft) return ev.total <= 17 ? 'hit' : 'stand';
    if (ev.total <= 11) return 'hit';
    if (ev.total >= 17) return 'stand';
    return upVal >= 7 ? 'hit' : 'stand';
  }

  if (round.level >= 1 && difficulty === 'pro') {
    const visibleTotals = round.participants
      .filter((p) => p.seat !== participant.seat)
      .flatMap((p) => p.hands)
      .filter((oh) => oh.cards.every((c) => c.faceUp))
      .map((oh) => evaluateHand(oh.cards, oh.isSplit, round.level))
      .filter((oev) => !oev.isBust)
      .map((oev) => oev.total);
    const highestVisible = visibleTotals.length ? Math.max(...visibleTotals) : 0;
    if (ev.total >= 18 && highestVisible <= ev.total) return 'stand';
    if (highestVisible >= 19 && ev.total < 18 && !ev.isSoft && ev.total <= 16) return 'hit';
  }

  if (ev.isSoft) {
    if (ev.total <= 17) return 'hit';
    if (ev.total === 18 && upVal >= 9) return 'hit';
    return 'stand';
  }
  if (ev.total <= 11) return 'hit';
  if (ev.total === 12) return (upVal >= 4 && upVal <= 6) ? 'stand' : 'hit';
  if (ev.total >= 13 && ev.total <= 16) return upVal >= 7 ? 'hit' : 'stand';
  return 'stand';
}

export function decideBotDealerAction(round, dealer, difficulty = 'medium') {
  if (round.level < 2) {
    return dealerMustHit(dealer.hands[0].cards, round.level) ? 'hit' : 'stand';
  }
  const h = dealer.hands[dealer.activeHandIndex];
  if (!h || h.status !== 'active') return 'stand';
  const ev = evaluateHand(h.cards, h.isSplit, 2);
  if (ev.isBust || ev.total >= 21) return 'stand';

  // Level 2 Dealer free play: evaluate public/visible info fairly (excluding folded players)
  const playerHands = round.participants
    .filter((p) => !p.isDealer && !p.folded)
    .flatMap((p) => p.hands.map((ph) => {
      if (ph.cards.every((c) => c.faceUp)) {
        return { ...evaluateHand(ph.cards, ph.isSplit, 2), exact: true };
      }
      const vis = ph.cards.filter((c) => c.faceUp);
      const visEval = evaluateHand(vis, ph.isSplit, 2);
      const hiddenCount = ph.cards.length - vis.length;
      const estimatedTotal = Math.min(21, visEval.total + hiddenCount * 8);
      return { total: estimatedTotal, isBust: false, exact: false };
    }));
  const nonBustedPlayers = playerHands.filter((pe) => !pe.isBust);
  const highestVisibleOrEst = nonBustedPlayers.length ? Math.max(...nonBustedPlayers.map((pe) => pe.total)) : 0;
  const highestExact = nonBustedPlayers.filter((pe) => pe.exact).length
    ? Math.max(...nonBustedPlayers.filter((pe) => pe.exact).map((pe) => pe.total))
    : 0;
  const anyPlayerBust = playerHands.some((pe) => pe.isBust);

  // Split once if holding A-A, 8-8, or 9-9 against strong table
  if (canSplitHand(dealer, 2) && difficulty !== 'easy') {
    const pv = cardPointValue(h.cards[0].rank);
    if (pv === 11 || pv === 8 || (pv === 9 && highestVisibleOrEst >= 18)) return 'split';
  }

  // If beating/tying all visible players and no need to risk busting, stand smartly!
  if (difficulty !== 'easy' && !anyPlayerBust && ev.total >= 18 && ev.total >= highestVisibleOrEst) {
    return 'stand';
  }
  if (difficulty === 'pro' && ev.total >= 13 && anyPlayerBust && nonBustedPlayers.length === 0) {
    return 'stand';
  }
  const highestPlayer = Math.max(highestExact, highestVisibleOrEst);

  // Double down on 10 or 11 if chasing high table total
  if (canDoubleDown(dealer, 2) && !ev.isSoft && (ev.total === 11 || (ev.total === 10 && difficulty !== 'easy'))) {
    return 'double';
  }

  if (ev.isSoft) return ev.total <= 17 ? 'hit' : 'stand';
  if (ev.total < 17) return 'hit';
  if (difficulty === 'pro' && highestPlayer >= 19 && ev.total < highestPlayer && ev.total <= 17) return 'hit';
  return 'stand';
}

export function computeFinalStandings(seats, level) {
  return [...seats]
    .map((s) => ({
      ...s,
      finalScore: level === 1 ? ((s.score || 0) + (s.fp || 0)) : (s.score || 0),
    }))
    .sort((a, b) => {
      if (level === 2) {
        // Level 2: FP first, then current score as tiebreaker (NO sum)
        const fpA = a.fp || 0;
        const fpB = b.fp || 0;
        if (fpA !== fpB) return fpA - fpB;
        return (a.score || 0) - (b.score || 0);
      }
      if (level === 1) {
        // Level 1: sum of score + fp
        const fsA = (a.score || 0) + (a.fp || 0);
        const fsB = (b.score || 0) + (b.fp || 0);
        if (fsA !== fsB) return fsA - fsB;
        return (a.score || 0) - (b.score || 0);
      }
      return (a.score || 0) - (b.score || 0);
    });
}
