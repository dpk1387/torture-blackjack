// Helper to parse or provide structured scoring breakdown for Torture Blackjack rounds

export function parseParticipantBreakdown(participant, roundContext = {}) {
  const p = participant || {};
  const level = Number(roundContext.level ?? p.level ?? 2);
  const isL3 = level === 3;
  const isL0 = level === 0;
  const isL1 = level === 1;
  const before = Number(p.scoreBefore ?? 0);
  const after = Number(p.scoreAfter ?? before);
  const net = after - before;
  const folded = Boolean(p.folded || p.deltaText?.includes('Fold') || p.roundOutcome === 'folded');
  const deltaText = p.deltaText || p.scoreDeltaText || '';

  // If already pre-computed on participant, return with fallbacks
  if (p.breakdown && typeof p.breakdown === 'object') {
    return {
      ...p.breakdown,
      folded,
      scoreBefore: before,
      scoreAfter: after,
      netChange: net,
    };
  }

  // 1. Status / Fold
  const statusText = folded
    ? 'Folded (0 change)'
    : p.totalsText
      ? `Played: ${p.totalsText}`
      : 'Active Hand';

  // 2. Absolute (=)
  let absLabel = 'None';
  let absExplanation = isL0
    ? 'Standard match vs Dealer'
    : `No absolute override (Base = Score before ${before})`;
  let absValueText = isL0 ? '—' : `Base ${before}`;

  if (folded) {
    absLabel = 'Folded (0)';
    absExplanation = 'Player folded before play; score unchanged';
    absValueText = '0';
  } else if (/Triple Split Sweep\s*\(=-4\)/i.test(deltaText)) {
    absLabel = 'Triple Split Sweep (=-4)';
    absExplanation = 'Breakthrough: Won all 3 split hands; resets score to -4 and lowers Temporary Floor to -4';
    absValueText = '=-4';
  } else if (/Split Sweep\s*\(=-3\)/i.test(deltaText)) {
    absLabel = 'Split Sweep (=-3)';
    absExplanation = 'Won both split hands; resets score to -3 (active Temporary Floor preserved)';
    absValueText = '=-3';
  } else if (/Two Blackjacks\s*\(=-4\)|\d+× BJ\s*\(=-4\)/i.test(deltaText)) {
    absLabel = 'Two Blackjacks (=-4)';
    absExplanation = 'Breakthrough: 2+ natural Blackjacks; resets score to -4 and lowers Temporary Floor to -4';
    absValueText = '=-4';
  } else if (/True Sweep\s*\(=-5\)/i.test(deltaText)) {
    absLabel = 'True Sweep (=-5)';
    absExplanation = 'Quad/Sextuple Split: Won all hands against Dealer';
    absValueText = '=-5';
  } else if (/Apex\s*\(=-7\)/i.test(deltaText)) {
    absLabel = 'Apex (=-7)';
    absExplanation = 'Quad/Sextuple Split: All hands reached 21/31';
    absValueText = '=-7';
  } else if (/God\s*\(=-8\)/i.test(deltaText)) {
    absLabel = 'God (=-8)';
    absExplanation = 'Quad/Sextuple Split: All hands achieved Blackjack';
    absValueText = '=-8';
  } else if (/Freefall/i.test(deltaText)) {
    absLabel = 'Freefall (=Prev + 3)';
    absExplanation = 'Quad/Sextuple Split: Lost all hands to Dealer';
    absValueText = '=+3';
  } else if (isL0) {
    if (/Push/i.test(deltaText)) {
      absLabel = 'Push (=0)';
      absExplanation = 'Tied Dealer total; score resets to 0';
      absValueText = '=0';
    } else if (/BJ/i.test(deltaText)) {
      absLabel = 'Blackjack (=-1)';
      absExplanation = 'Natural Blackjack; sets score to -1';
      absValueText = '=-1';
    } else if (/Win/i.test(deltaText)) {
      absLabel = 'Win (=0)';
      absExplanation = 'Beat Dealer total; score resets to 0';
      absValueText = '=0';
    } else if (/Loss|Bust/i.test(deltaText)) {
      absLabel = 'Loss / Bust (=+1)';
      absExplanation = 'Lost or busted against Dealer; sets score to +1';
      absValueText = '=+1';
    }
  } else if (isL1) {
    if (/BJ.*?\(=\d+\)|Win.*?\(=\d+\)/i.test(deltaText)) {
      const match = deltaText.match(/\(=(-?\d+)\)/);
      const val = match ? match[1] : '-1';
      absLabel = `Win / BJ (=${val})`;
      absExplanation = 'Winning hands established the base score';
      absValueText = `=${val}`;
    } else if (/Push\s*\(=0\)/i.test(deltaText)) {
      absLabel = 'Push (=0)';
      absExplanation = 'Tied Dealer; score resets to 0';
      absValueText = '=0';
    }
  }

  // 3. Blackjack
  let bjLabel = 'None';
  let bjExplanation = 'No natural Blackjack achieved';
  let bjValueText = '0';

  if (folded) {
    bjLabel = '—';
    bjExplanation = 'Folded';
    bjValueText = '—';
  } else if (/Sole BJ\s*\(-3\)/i.test(deltaText)) {
    bjLabel = 'Sole BJ (-3)';
    bjExplanation = 'Only player with Blackjack at the table; awards -3 relative modifier';
    bjValueText = '-3';
  } else if (/Two Blackjacks\s*\(=-4\)/i.test(deltaText)) {
    bjLabel = 'Two Blackjacks (=-4)';
    bjExplanation = '2 natural Blackjacks achieved (resolved as Absolute =-4)';
    bjValueText = '=-4';
  } else if (/(\d+)× BJ\s*\((-?\d+)\)/i.test(deltaText)) {
    const m = deltaText.match(/(\d+)× BJ\s*\((-?\d+)\)/i);
    bjLabel = `${m[1]}× Blackjack (${m[2]})`;
    bjExplanation = `${m[1]} natural Blackjacks achieved (-2 per BJ)`;
    bjValueText = m[2];
  } else if (/BJ\s*\(-2\)/i.test(deltaText)) {
    bjLabel = 'Blackjack (-2)';
    bjExplanation = 'Natural Blackjack achieved (-2 relative modifier)';
    bjValueText = '-2';
  } else if (isL1 && /BJ/i.test(deltaText)) {
    bjLabel = 'Blackjack (=-1)';
    bjExplanation = 'Level 1 Natural Blackjack sets base score to -1';
    bjValueText = '=-1';
  }

  // 4. Relative (+/-) Categories
  // 4a. Wins vs Dealer
  let winItems = [];
  if (!folded && !/Split Sweep|Two Blackjacks/i.test(deltaText)) {
    const winMatches = deltaText.match(/Free Double Win \(-2\)|Dealer No-BJ Win \(-2\)|3× Dealer Win \(-3\)|\d+× Win \(-?\d+\)|Win \(-1\)/gi);
    if (winMatches) winItems = winMatches;
  }
  const winsText = winItems.length > 0 ? winItems.join(', ') : (folded ? '—' : '0');

  // 4b. Losses & Busts vs Dealer
  let lossAndBustItems = [];
  if (!folded) {
    const lossMatches = deltaText.match(/Free Double Loss \(\+1\)|Free Double Bust \(\+1\)|Free Split Loss \(\+0\)|Free Split Bust \(\+0\)|Lose No-BJ Dealer \(\+2\)|3× Loss \(\+2\)|3× Bust \(\+2\)|2× Loss \(\+1\)|2× Bust \(\+1\)|Loss \(\+1\)|\d+ Losses \(\+\d+\)|Bust \(\+1\)|\d+ Busts \(\+\d+\)/gi);
    if (lossMatches) lossAndBustItems = lossMatches;
  }
  const lossesAndBustsText = lossAndBustItems.length > 0 ? lossAndBustItems.join(', ') : (folded ? '—' : '0');

  // 4c. Pushes
  let pushText = folded ? '—' : '0';
  if (!folded) {
    if (/Dealer 22 Push \(\+1\)|\d+× Dealer 22 Push/i.test(deltaText)) {
      pushText = 'Dealer 22 Push (+1) [Dealer bust on exact 22 penalty]';
    } else if (/Push \(\+0\)|\d+× Push/i.test(deltaText)) {
      pushText = 'Push (+0) [Tied Dealer]';
    }
  }

  // 4d. Press (Level 3)
  const isPressed = /Press \(×2 Rel\)/i.test(deltaText);
  const pressText = isL3
    ? isPressed
      ? 'Press Declared (×2 to Relative modifiers)'
      : 'No Press (1×)'
    : 'N/A';

  // 4e. Overbooking (Level 3)
  const isOverbooked = /Overbook \(\+1\)/i.test(deltaText);
  const overbookText = isL3
    ? isOverbooked
      ? 'Overbooked (+1 penalty)'
      : 'None (0)'
    : 'N/A';

  // 4f. Relative Total
  const totalRelText = folded ? '0' : (isL0 ? '—' : `${net > 0 ? '+' : ''}${net}`);

  // 5. Curses (Level 3 only)
  let curseLabel = 'None (0)';
  let curseExplanation = isL3 ? 'Curse condition did not penalize/bonus this hand' : 'N/A';
  let curseValueText = isL3 ? '0' : '—';

  if (!folded && isL3) {
    const curseMatch = deltaText.match(/Curse\s+([^\(]+)\s*\(([+-]?\d+)\)/i);
    if (curseMatch) {
      curseLabel = `Curse ${curseMatch[1].trim()} (${curseMatch[2]})`;
      curseExplanation = `Table Curse modifier: ${curseMatch[2] > 0 ? '+' : ''}${curseMatch[2]} points`;
      curseValueText = `${curseMatch[2] > 0 ? '+' : ''}${curseMatch[2]}`;
    }
  }

  return {
    folded,
    statusText,
    absolute: {
      applied: absLabel !== 'None',
      label: absLabel,
      explanation: absExplanation,
      valueText: absValueText,
    },
    blackjack: {
      applied: bjLabel !== 'None',
      label: bjLabel,
      explanation: bjExplanation,
      valueText: bjValueText,
    },
    relative: {
      wins: {
        text: winsText,
      },
      lossesAndBusts: {
        text: lossesAndBustsText,
      },
      pushes: {
        text: pushText,
      },
      press: {
        applied: isPressed,
        text: pressText,
      },
      overbook: {
        applied: isOverbooked,
        text: overbookText,
      },
      totalRelative: {
        text: totalRelText,
      },
    },
    curses: {
      label: curseLabel,
      explanation: curseExplanation,
      valueText: curseValueText,
    },
    netChange: net,
    netChangeText: folded ? '0 (Fold)' : (net > 0 ? `+${net}` : `${net}`),
    scoreBefore: before,
    scoreAfter: after,
    forfeitTriggered: p.triggeredForfeit,
  };
}
