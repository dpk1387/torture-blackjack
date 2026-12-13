// Helper to parse or provide structured scoring breakdown for Torture Blackjack rounds

export function formatSignedNumber(val) {
  const n = Number(val) || 0;
  return n > 0 ? `+${n}` : String(n);
}

function parseStatusHands(p, variant = 'normal', folded = false) {
  if (folded) return [];
  const bustTarget = variant === 'torture31' ? 31 : 21;

  if (Array.isArray(p.handTotals) && p.handTotals.length > 0) {
    return p.handTotals.map((h) => ({
      total: Number(h.total),
      isBust: Boolean(h.isBust),
      isBlackjack: Boolean(h.isBlackjack),
      mult: Number(h.mult) || 1,
    }));
  }

  if (Array.isArray(p.hands) && p.hands.length > 0) {
    return p.hands.map((h) => {
      const cards = Array.isArray(h.cards) ? h.cards : [];
      let total = 0;
      let aces = 0;
      for (const c of cards) {
        if (!c?.rank) continue;
        if (c.rank === 'A') {
          aces += 1;
          total += 11;
        } else if (c.rank === 'T' || c.rank === 'J' || c.rank === 'Q' || c.rank === 'K') {
          total += 10;
        } else {
          total += Number(c.rank) || 0;
        }
      }
      while (total > bustTarget && aces > 0) {
        total -= 10;
        aces -= 1;
      }
      const isBust = h.status === 'bust' || total > bustTarget;
      const mult = h.isTripled ? 3 : (h.isDoubled || h.isFreeDoubled) ? 2 : 1;
      return { total, isBust, isBlackjack: h.outcome === 'blackjack', mult };
    });
  }

  if (p.totalsText && p.totalsText !== 'Folded' && p.totalsText !== 'Fold') {
    return String(p.totalsText)
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((chunk) => {
        const multMatch = chunk.match(/^(\d+)×\s*/);
        const mult = multMatch ? Number(multMatch[1]) : 1;
        const parenNum = chunk.match(/\((\d+)\)/);
        const rawNum = parenNum || chunk.match(/(\d+)$/) || chunk.match(/(\d+)/);
        const total = rawNum ? Number(rawNum[1]) : null;
        const isBust = /Bust/i.test(chunk) || (total !== null && total > bustTarget);
        const isBlackjack = /BJ/i.test(chunk);
        return total !== null ? { total, isBust, isBlackjack, mult } : null;
      })
      .filter(Boolean);
  }

  return [];
}

/**
 * Format the compact Net Change badge used on front round history cards.
 * Prevents HFS resets (e.g. +8 -> 0) from displaying as an artificial "-8" win.
 */
export function formatParticipantNetSummary(p, roundContext = {}) {
  const before = Number(p?.scoreBefore ?? 0);
  const after = Number(p?.scoreAfter ?? before);
  const folded = Boolean(p?.folded || p?.deltaText?.includes('Fold') || p?.roundOutcome === 'folded');

  if (folded) {
    return { text: '0 (Fold)', colorClass: 'text-slate-400', isHfsReset: false };
  }

  if (p?.triggeredForfeit?.isHF) {
    const parsed = parseParticipantBreakdown(p, roundContext);
    if (parsed.scoreBeforeHfs !== null && parsed.netChange !== null) {
      return {
        text: `${formatSignedNumber(parsed.netChange)} (HFS)`,
        colorClass: 'text-rose-300',
        isHfsReset: true,
      };
    }
    return { text: 'HFS → 0', colorClass: 'text-rose-300', isHfsReset: true };
  }

  const net = after - before;
  return {
    text: formatSignedNumber(net),
    colorClass: net < 0 ? 'text-emerald-400' : net > 0 ? 'text-rose-300' : 'text-slate-300',
    isHfsReset: false,
  };
}

export function parseParticipantBreakdown(participant, roundContext = {}) {
  const p = participant || {};
  const level = Number(roundContext.level ?? p.level ?? 2);
  const variant = roundContext.variant || p.variant || 'normal';
  const isL3 = level === 3;
  const isL0 = level === 0;
  const isL1 = level === 1;
  const before = Number(p.scoreBefore ?? 0);
  const after = Number(p.scoreAfter ?? before);
  const net = after - before;
  const folded = Boolean(p.folded || p.deltaText?.includes('Fold') || p.roundOutcome === 'folded');
  const deltaText = p.deltaText || p.scoreDeltaText || '';
  const isHfsReset = Boolean(p.triggeredForfeit?.isHF);

  // 1. Status / Fold (just Fold, or clean hand totals with bust totals flagged)
  const statusHands = parseStatusHands(p, variant, folded);
  const statusText = folded
    ? 'Fold'
    : statusHands.length > 0
      ? statusHands.map((h) => `${h.mult > 1 ? `${h.mult}× ` : ''}${h.total}`).join(' / ')
      : p.totalsText || '—';

  // 2. Absolute (=)
  let absApplied = false;
  let absBase = before;
  let absLabel = 'None';
  let absExplanation = isL0
    ? 'Standard match vs Dealer'
    : `Carries previous score (${formatSignedNumber(before)})`;
  let absValueText = isL0 ? '—' : `Base ${formatSignedNumber(before)}`;
  let isQuadSplit = false;
  let isAbsoluteOverride = false;

  if (folded) {
    absLabel = 'Fold (0)';
    absExplanation = 'Player folded before play; score unchanged';
    absValueText = '0';
  } else {
    const tripleSweepMatch = deltaText.match(/Triple Split Sweep\s*\(=(-?\d+)\)/i);
    const splitSweepMatch = deltaText.match(/Split Sweep\s*\(=(-?\d+)\)/i);
    const twoBjMatch = deltaText.match(/(?:Two Blackjacks|\d+×\s*BJ)\s*\(=(-?\d+)\)/i);
    const godMatch = deltaText.match(/God(?:\s+Hand)?(?:\s+(\d+-\d+-\d+))?\s*\(=(-?\d+)\)/i);
    const apexMatch = deltaText.match(/Apex(?:\s+Hand)?(?:\s+(\d+-\d+-\d+))?\s*\(=(-?\d+)\)/i);
    const trueSweepMatch = deltaText.match(/True Sweep(?:\s+(\d+-\d+-\d+))?\s*\(=(-?\d+)\)/i);
    const freefallMatch = deltaText.match(/Freefall(?:\s+(\d+-\d+-\d+))?\s*\(=(-?\d+)\)/i);
    const quadMatch = deltaText.match(/(Quad|Sextuple)\s+(\d+-\d+-\d+)\s*\(=(-?\d+)\)/i);

    if (tripleSweepMatch) {
      absApplied = true;
      absBase = Number(tripleSweepMatch[1]);
      isAbsoluteOverride = true;
      absLabel = `Triple Split Sweep (=${absBase})`;
      absExplanation = 'Breakthrough: Won all 3 split hands; sets score to -4 and lowers Temporary Floor to -4';
      absValueText = `=${absBase}`;
    } else if (splitSweepMatch) {
      absApplied = true;
      absBase = Number(splitSweepMatch[1]);
      isAbsoluteOverride = true;
      absLabel = `Split Sweep (=${absBase})`;
      absExplanation = 'Won both split hands; sets score to -3 (active Temporary Floor preserved)';
      absValueText = `=${absBase}`;
    } else if (twoBjMatch) {
      absApplied = true;
      absBase = Number(twoBjMatch[1]);
      isAbsoluteOverride = true;
      absLabel = `Two Blackjacks (=${absBase})`;
      absExplanation = 'Breakthrough: 2+ natural Blackjacks; sets score to -4 and lowers Temporary Floor to -4';
      absValueText = `=${absBase}`;
    } else if (godMatch) {
      absApplied = true;
      absBase = Number(godMatch[2]);
      isQuadSplit = true;
      isAbsoluteOverride = true;
      absLabel = godMatch[1] ? `God Hand ${godMatch[1]} (=${absBase})` : `God Hand (=${absBase})`;
      absExplanation = 'Breakthrough: All split hands hit Blackjack; ignores prior score';
      absValueText = `=${absBase}`;
    } else if (apexMatch) {
      absApplied = true;
      absBase = Number(apexMatch[2]);
      isQuadSplit = true;
      isAbsoluteOverride = true;
      absLabel = apexMatch[1] ? `Apex Hand ${apexMatch[1]} (=${absBase})` : `Apex Hand (=${absBase})`;
      absExplanation = 'Breakthrough: All split hands hit 21/31; ignores prior score';
      absValueText = `=${absBase}`;
    } else if (trueSweepMatch) {
      absApplied = true;
      absBase = Number(trueSweepMatch[2]);
      isQuadSplit = true;
      isAbsoluteOverride = true;
      absLabel = trueSweepMatch[1] ? `True Sweep ${trueSweepMatch[1]} (=${absBase})` : `True Sweep (=${absBase})`;
      absExplanation = 'Breakthrough: Won all hands vs Dealer; ignores prior score';
      absValueText = `=${absBase}`;
    } else if (freefallMatch) {
      absApplied = true;
      absBase = Number(freefallMatch[2]);
      isQuadSplit = true;
      isAbsoluteOverride = true;
      const signedAbs = formatSignedNumber(absBase);
      absLabel = freefallMatch[1] ? `Freefall ${freefallMatch[1]} (=${signedAbs})` : `Freefall (=${signedAbs})`;
      absExplanation = 'Lost all hands vs Dealer; sets score to max(LFS, prev + 3)';
      absValueText = `=${signedAbs}`;
    } else if (quadMatch) {
      absApplied = true;
      absBase = Number(quadMatch[3]);
      isQuadSplit = true;
      isAbsoluteOverride = true;
      const signedAbs = formatSignedNumber(absBase);
      absLabel = `${quadMatch[1]} ${quadMatch[2]} (=${signedAbs})`;
      absExplanation = `Absolute score set to ${signedAbs} (Losses − Wins, ignores prior score)`;
      absValueText = `=${signedAbs}`;
    } else if (isL0) {
      if (/Push/i.test(deltaText)) {
        absApplied = true;
        absBase = 0;
        absLabel = 'Push (=0)';
        absExplanation = 'Tied Dealer total; resets score to 0';
        absValueText = '=0';
      } else if (/BJ/i.test(deltaText)) {
        absApplied = true;
        absBase = -1;
        absLabel = 'Blackjack (=-1)';
        absExplanation = 'Natural Blackjack; sets score to -1';
        absValueText = '=-1';
      } else if (/Win/i.test(deltaText)) {
        absApplied = true;
        absBase = 0;
        absLabel = 'Win (=0)';
        absExplanation = 'Beat Dealer total; resets score to 0';
        absValueText = '=0';
      } else if (/Loss|Bust/i.test(deltaText)) {
        absLabel = 'Loss / Bust (+1)';
        absExplanation = 'Lost or busted against Dealer (+1 to prior score)';
        absValueText = '+1';
      }
    } else if (isL1) {
      const l1AbsMatch = deltaText.match(/\(=(-?\d+)\)/);
      if (/Push\s*\(=0\)/i.test(deltaText)) {
        absApplied = true;
        absBase = 0;
        absLabel = 'Push (=0)';
        absExplanation = 'Tied Dealer; resets score to 0';
        absValueText = '=0';
      } else if (l1AbsMatch && /BJ|Win/i.test(deltaText)) {
        absApplied = true;
        absBase = Number(l1AbsMatch[1]);
        absLabel = `Win / BJ (=${absBase})`;
        absExplanation = 'Winning hand(s) set base score before losses/busts';
        absValueText = `=${absBase}`;
      }
    }
  }

  // 3. Blackjack
  let bjLabel = 'None';
  let bjExplanation = 'No natural Blackjack achieved';
  let bjValueText = '0';
  let bjRel = 0;

  if (folded) {
    bjLabel = '—';
    bjExplanation = 'Folded';
    bjValueText = '—';
  } else if (isQuadSplit && /God(?:\s+Hand)?/i.test(deltaText)) {
    bjLabel = 'God Hand (=-8)';
    bjExplanation = 'All split hands hit Blackjack (resolved in Absolute)';
    bjValueText = '=-8';
  } else if (!isAbsoluteOverride && /Sole BJ\s*\(-3\)/i.test(deltaText)) {
    bjLabel = 'Sole BJ (-3)';
    bjExplanation = 'Only participant with Blackjack; -3 relative modifier';
    bjValueText = '-3';
    bjRel = -3;
  } else if (/(?:Two Blackjacks|\d+×\s*BJ)\s*\(=-4\)/i.test(deltaText)) {
    bjLabel = 'Two Blackjacks (=-4)';
    bjExplanation = '2+ natural Blackjacks (resolved in Absolute)';
    bjValueText = '=-4';
  } else if (!isAbsoluteOverride) {
    const multiBjMatch = deltaText.match(/(\d+)×\s*BJ\s*\((-?\d+)\)/i);
    if (multiBjMatch) {
      bjLabel = `${multiBjMatch[1]}× Blackjack (${multiBjMatch[2]})`;
      bjExplanation = `${multiBjMatch[1]} natural Blackjacks (-2 per BJ)`;
      bjValueText = multiBjMatch[2];
      bjRel = isL1 ? 0 : Number(multiBjMatch[2]);
    } else if (/BJ\s*\(-2\)/i.test(deltaText)) {
      bjLabel = 'Blackjack (-2)';
      bjExplanation = 'Natural Blackjack (-2 relative modifier)';
      bjValueText = '-2';
      bjRel = -2;
    } else if (isL1 && /BJ/i.test(deltaText)) {
      bjLabel = 'Blackjack (=-2)';
      bjExplanation = 'Level 1 Natural Blackjack (resolved in Absolute)';
      bjValueText = '=-2';
    }
  }

  // 4. Relative (+/-) Categories
  // 4a. Wins vs Dealer
  let winItems = [];
  let winsRel = 0;
  if (!folded && !isAbsoluteOverride && !isL0 && !isL1) {
    const winMatches = deltaText.match(/Free Double Win \(-2\)|Dealer No-BJ Win \(-2\)|3× Dealer Win \(-3\)|\d+× Win \(-?\d+\)|Win \(-1\)/gi);
    if (winMatches) {
      winItems = winMatches;
      for (const item of winMatches) {
        const vm = item.match(/\(([+-]?\d+)\)/);
        if (vm) winsRel += Number(vm[1]);
      }
    }
  }
  const winsText = winItems.length > 0 ? winItems.join(', ') : (folded ? '—' : '0');

  // 4b. Losses & Busts vs Dealer
  let lossAndBustItems = [];
  let lossesRel = 0;
  if (!folded && !isQuadSplit) {
    const lossMatches = deltaText.match(/Shield \(\+0 vs (?:Loss|Bust)\)|Free Double Loss \(\+1\)|Free Double Bust \(\+1\)|Free Split Loss \(\+0\)|Free Split Bust \(\+0\)|Lose No-BJ Dealer \(\+2\)|3× Loss \(\+2\)|3× Bust \(\+2\)|2× Loss \(\+[12]\)|2× Bust \(\+[12]\)|Loss \(\+1\)|\d+ Losses \(\+\d+\)|Bust \(\+1\)|\d+ Busts \(\+\d+\)/gi);
    if (lossMatches) {
      lossAndBustItems = lossMatches;
      for (const item of lossMatches) {
        const lm = item.match(/\(([+-]?\d+)\)/);
        if (lm) lossesRel += Number(lm[1]);
      }
    }
  }
  const lossesAndBustsText = lossAndBustItems.length > 0 ? lossAndBustItems.join(', ') : (folded ? '—' : '0');

  // 4c. Pushes
  let pushText = folded ? '—' : '0';
  let pushesRel = 0;
  if (!folded) {
    const dealer22Matches = deltaText.match(/(\d+)× Dealer 22 Push \(\+(\d+)\)|Dealer 22 Push \(\+1\)/gi);
    if (dealer22Matches) {
      pushText = dealer22Matches.join(', ');
      for (const item of dealer22Matches) {
        const pm = item.match(/\(([+-]?\d+)\)/);
        if (pm) pushesRel += Number(pm[1]);
      }
    } else if (/Push \(\+0\)|\d+× Push/i.test(deltaText)) {
      pushText = 'Push (+0)';
    }
  }

  // 4d. Press (Level 3)
  const isPressed = !folded && isL3 && /Press\s*\(×2(?:\s*Rel)?\)|Press\s*2×/i.test(deltaText);
  const pressText = isL3
    ? isPressed
      ? 'Press 2×'
      : 'No Press'
    : 'N/A';

  // 4e. Overbooking (Level 3)
  const isOverbooked = !folded && isL3 && /Overbook\s*\(\+1\)/i.test(deltaText);
  const overbookVal = isOverbooked ? 1 : 0;
  const overbookText = isL3
    ? isOverbooked
      ? 'Overbook (+1)'
      : 'None (0)'
    : 'N/A';

  // 4f. Relative Total (sum of relative modifiers, doubled if pressed, + overbook)
  let totalRelVal = 0;
  let totalRelText = '0';
  if (folded) {
    totalRelVal = 0;
    totalRelText = '0';
  } else if (isL0) {
    totalRelVal = absApplied ? 0 : lossesRel;
    totalRelText = absApplied ? '—' : formatSignedNumber(totalRelVal);
  } else {
    const prePressRel = bjRel + winsRel + lossesRel + pushesRel;
    totalRelVal = (isPressed && !isQuadSplit ? prePressRel * 2 : prePressRel) + overbookVal;
    totalRelText = formatSignedNumber(totalRelVal);
  }

  // 5. Curses (Level 3 only) — handle both new "Curse Any ♦ (+2)" and legacy "Curse Any ♦ (+1) (+2)" / "Curse (+1)"
  let curseLabel = 'None (0)';
  let curseValueText = isL3 ? '0' : '—';
  let curseVal = 0;

  if (!folded && isL3) {
    const curseMatch = deltaText.match(/Curse(?:\s+([^\(]+?))?(?:\s*\([+-]?\d+\))?\s*\(([+-]?\d+)\)/i);
    if (curseMatch) {
      curseVal = Number(curseMatch[2]);
      const signedCurse = formatSignedNumber(curseVal);
      const curseTarget = (curseMatch[1] || '').trim();
      curseLabel = curseTarget ? `${curseTarget} (${signedCurse})` : signedCurse;
      curseValueText = signedCurse;
    }
  }

  // 6. Net Round Change (distinguish HFS resets from real score drops)
  const computedRawScore = folded
    ? before
    : isL0
      ? (absApplied ? absBase : before + totalRelVal)
      : absBase + totalRelVal + curseVal;

  const explicitPreForfeit = p.scoreBeforeForfeit !== undefined && p.scoreBeforeForfeit !== null
    ? Number(p.scoreBeforeForfeit)
    : null;
  const threshold = Number(p.triggeredForfeit?.threshold ?? 0);
  const derivedPreHfs = isHfsReset
    ? (explicitPreForfeit !== null
        ? explicitPreForfeit
        : computedRawScore >= threshold
          ? computedRawScore
          : null)
    : null;

  let netChange = net;
  let netChangeText = folded ? '0 (Fold)' : formatSignedNumber(net);
  if (isHfsReset) {
    if (derivedPreHfs !== null) {
      const preResetDelta = derivedPreHfs - before;
      netChange = preResetDelta;
      netChangeText = `${formatSignedNumber(preResetDelta)} (HFS → 0)`;
    } else {
      netChange = null;
      netChangeText = 'HFS → 0';
    }
  }

  return {
    folded,
    statusText,
    statusHands,
    absolute: {
      applied: absApplied,
      isQuadSplit,
      label: absLabel,
      explanation: absExplanation,
      valueText: absValueText,
    },
    blackjack: {
      applied: bjLabel !== 'None' && bjLabel !== '—',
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
        value: totalRelVal,
        text: totalRelText,
      },
    },
    curses: {
      applied: curseLabel !== 'None (0)',
      value: curseVal,
      label: curseLabel,
      valueText: curseValueText,
    },
    isHfsReset,
    scoreBeforeHfs: derivedPreHfs,
    netChange,
    netChangeText,
    scoreBefore: before,
    scoreAfter: after,
    forfeitTriggered: p.triggeredForfeit,
  };
}
