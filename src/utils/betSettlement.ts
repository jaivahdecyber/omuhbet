import {
  BetSlipSelection,
  BetStatus,
  Match,
  PlacedBet,
} from '../types/betting';

export type SelectionOutcomeStatus = 'won' | 'lost' | 'live' | 'pending';

export function hasMatchStartedOrFinished(
  m: Match,
  nowMs: number = Date.now()
): boolean {
  if (m.isLive || m.gameStatus === 'live' || m.gameStatus === 'completed') {
    return true;
  }
  if (m.startTimeIso) {
    const startMs = Date.parse(m.startTimeIso);
    if (!Number.isNaN(startMs) && startMs <= nowMs) {
      return true;
    }
  }
  return false;
}

export function findMatchForLeg(
  leg: BetSlipSelection,
  matches: Match[]
): Match | undefined {
  const byId = matches.find((m) => m.id === leg.matchId);
  if (byId) return byId;

  const target = (leg.matchLabel || '').trim().toLowerCase();
  if (!target) return undefined;
  return matches.find(
    (m) => `${m.homeTeam} vs ${m.awayTeam}`.trim().toLowerCase() === target
  );
}

function evaluateLiveSelectionPosition(
  leg: BetSlipSelection,
  match: Match
): {
  state: 'winning' | 'drawing' | 'losing' | 'unknown';
  progress: number;
} {
  const h = match.homeScore ?? 0;
  const a = match.awayScore ?? 0;
  const total = h + a;

  const minMatch = (match.liveMinute || '').match(/(\d+)/);
  const rawMin = minMatch ? Number(minMatch[1]) : 45;
  const progress = Math.min(0.95, Math.max(0.1, rawMin / 90));

  const outcomeId = (leg.outcomeId || '').toLowerCase();
  const label = (leg.selectionLabel || '').trim().toLowerCase();
  const market = (leg.marketName || '').trim().toLowerCase();

  if (
    market.includes('1x2') ||
    market.includes('winner') ||
    market.includes('jackpot') ||
    outcomeId.endsWith('-1') ||
    outcomeId.endsWith('-x') ||
    outcomeId.endsWith('-2')
  ) {
    if (outcomeId.endsWith('-1') || label.startsWith('1 (') || label === '1') {
      return { state: h > a ? 'winning' : h === a ? 'drawing' : 'losing', progress };
    }
    if (outcomeId.endsWith('-x') || label === 'x' || label === 'draw') {
      return { state: h === a ? 'winning' : 'losing', progress };
    }
    if (outcomeId.endsWith('-2') || label.startsWith('2 (') || label === '2') {
      return { state: a > h ? 'winning' : h === a ? 'drawing' : 'losing', progress };
    }
  }

  if (
    market.includes('double') ||
    label === '1x' ||
    label === '12' ||
    label === 'x2'
  ) {
    if (label === '1x') return { state: h >= a ? 'winning' : 'losing', progress };
    if (label === '12') return { state: h !== a ? 'winning' : 'drawing', progress };
    if (label === 'x2') return { state: a >= h ? 'winning' : 'losing', progress };
  }

  if (
    market.includes('over/under') ||
    label.startsWith('over') ||
    label.startsWith('under')
  ) {
    const lineMatch = `${leg.selectionLabel} ${leg.marketName}`.match(
      /(\d+(?:\.\d+)?)/
    );
    const line = lineMatch ? Number(lineMatch[1]) : NaN;
    if (!Number.isNaN(line)) {
      if (label.startsWith('over')) {
        return { state: total > line ? 'winning' : 'drawing', progress };
      }
      if (label.startsWith('under')) {
        return { state: total < line ? 'winning' : 'losing', progress };
      }
    }
  }

  if (
    market.includes('both teams') ||
    label.includes('gg') ||
    label.includes('ng')
  ) {
    const bothScored = h > 0 && a > 0;
    if (label.includes('gg') || label.includes('yes')) {
      return { state: bothScored ? 'winning' : 'drawing', progress };
    }
    if (label.includes('ng') || label.includes('no')) {
      return { state: !bothScored ? 'winning' : 'losing', progress };
    }
  }

  return { state: 'unknown', progress };
}

export function evaluateSelectionOutcome(
  leg: BetSlipSelection,
  match?: Match
): SelectionOutcomeStatus {
  if (!match) return 'pending';
  if (match.gameStatus === 'live' || match.isLive) {
    return 'live';
  }
  if (match.gameStatus !== 'completed') {
    return 'pending';
  }
  if (
    typeof match.homeScore !== 'number' ||
    typeof match.awayScore !== 'number'
  ) {
    return 'pending';
  }

  const h = match.homeScore;
  const a = match.awayScore;
  const total = h + a;
  const outcomeId = (leg.outcomeId || '').toLowerCase();
  const label = (leg.selectionLabel || '').trim().toLowerCase();
  const market = (leg.marketName || '').trim().toLowerCase();

  // 1X2 / Main Winner
  if (
    market.includes('1x2') ||
    market.includes('winner') ||
    market.includes('jackpot') ||
    outcomeId.endsWith('-1') ||
    outcomeId.endsWith('-x') ||
    outcomeId.endsWith('-2')
  ) {
    if (outcomeId.endsWith('-1') || label.startsWith('1 (') || label === '1') {
      return h > a ? 'won' : 'lost';
    }
    if (outcomeId.endsWith('-x') || label === 'x' || label === 'draw') {
      return h === a ? 'won' : 'lost';
    }
    if (outcomeId.endsWith('-2') || label.startsWith('2 (') || label === '2') {
      return a > h ? 'won' : 'lost';
    }
  }

  // Double Chance (1X, 12, X2)
  if (
    market.includes('double') ||
    label === '1x' ||
    label === '12' ||
    label === 'x2'
  ) {
    if (label === '1x') return h >= a ? 'won' : 'lost';
    if (label === '12') return h !== a ? 'won' : 'lost';
    if (label === 'x2') return a >= h ? 'won' : 'lost';
  }

  // Over / Under
  if (
    market.includes('over/under') ||
    label.startsWith('over') ||
    label.startsWith('under')
  ) {
    const lineMatch = `${leg.selectionLabel} ${leg.marketName}`.match(
      /(\d+(?:\.\d+)?)/
    );
    const line = lineMatch ? Number(lineMatch[1]) : NaN;
    if (!Number.isNaN(line)) {
      if (label.startsWith('over')) return total > line ? 'won' : 'lost';
      if (label.startsWith('under')) return total < line ? 'won' : 'lost';
    }
  }

  // Both Teams To Score (GG / NG)
  if (
    market.includes('both teams') ||
    label.includes('gg') ||
    label.includes('ng')
  ) {
    const bothScored = h > 0 && a > 0;
    if (label.includes('gg') || label.includes('yes')) {
      return bothScored ? 'won' : 'lost';
    }
    if (label.includes('ng') || label.includes('no')) {
      return !bothScored ? 'won' : 'lost';
    }
  }

  return 'pending';
}

export interface JackpotProgressResult {
  correctCount: number;
  finishedCount: number;
  totalCount: number;
  maxPossibleCorrect: number;
  projectedPayout: number;
  effectiveStatus: BetStatus;
  legResults: SelectionOutcomeStatus[];
  isAwaitingPayout: boolean;
}

export function evaluateJackpotProgress(
  bet: PlacedBet,
  matches: Match[],
  prizePool: number
): JackpotProgressResult {
  const legResults = bet.selections.map((leg) => {
    const match = findMatchForLeg(leg, matches);
    return evaluateSelectionOutcome(leg, match);
  });

  const totalCount = bet.selections.length;
  const correctCount = legResults.filter((r) => r === 'won').length;
  const lostCount = legResults.filter((r) => r === 'lost').length;
  const finishedCount = correctCount + lostCount;
  const maxPossibleCorrect = totalCount - lostCount;

  const calcTierPayout = (hits: number) => {
    if (hits >= 13) return Math.round(prizePool);
    if (hits === 12) return Math.round(prizePool * 0.05);
    if (hits === 11) return Math.round(prizePool * 0.01);
    return 0;
  };

  if (bet.status !== 'open') {
    return {
      correctCount,
      finishedCount,
      totalCount,
      maxPossibleCorrect,
      projectedPayout:
        bet.status === 'won'
          ? calcTierPayout(correctCount) || bet.potentialPayout
          : 0,
      effectiveStatus: bet.status,
      legResults,
      isAwaitingPayout: false,
    };
  }

  // Impossible to reach even 11/13 consolation prize
  if (totalCount > 0 && maxPossibleCorrect < 11) {
    return {
      correctCount,
      finishedCount,
      totalCount,
      maxPossibleCorrect,
      projectedPayout: 0,
      effectiveStatus: 'lost',
      legResults,
      isAwaitingPayout: false,
    };
  }

  // All 13 matches completed
  if (totalCount > 0 && finishedCount === totalCount) {
    const payout = calcTierPayout(correctCount);
    const won = payout > 0;
    return {
      correctCount,
      finishedCount,
      totalCount,
      maxPossibleCorrect,
      projectedPayout: payout,
      effectiveStatus: won ? 'won' : 'lost',
      legResults,
      isAwaitingPayout: won,
    };
  }

  return {
    correctCount,
    finishedCount,
    totalCount,
    maxPossibleCorrect,
    projectedPayout: calcTierPayout(maxPossibleCorrect),
    effectiveStatus: 'open',
    legResults,
    isAwaitingPayout: false,
  };
}

export function evaluateBetOutcome(
  bet: PlacedBet,
  matches: Match[],
  jackpotPrizePool: number = 150000000
): {
  effectiveStatus: BetStatus;
  legResults: SelectionOutcomeStatus[];
  isAwaitingPayout: boolean;
  jackpotCorrectCount?: number;
  jackpotFinishedCount?: number;
  jackpotProjectedPayout?: number;
} {
  if (bet.type === 'jackpot') {
    const jp = evaluateJackpotProgress(bet, matches, jackpotPrizePool);
    return {
      effectiveStatus: jp.effectiveStatus,
      legResults: jp.legResults,
      isAwaitingPayout: jp.isAwaitingPayout,
      jackpotCorrectCount: jp.correctCount,
      jackpotFinishedCount: jp.finishedCount,
      jackpotProjectedPayout: jp.projectedPayout,
    };
  }

  const legResults = bet.selections.map((leg) => {
    const match = findMatchForLeg(leg, matches);
    return evaluateSelectionOutcome(leg, match);
  });

  if (bet.status !== 'open') {
    return {
      effectiveStatus: bet.status,
      legResults,
      isAwaitingPayout: false,
    };
  }

  if (legResults.some((r) => r === 'lost')) {
    return {
      effectiveStatus: 'lost',
      legResults,
      isAwaitingPayout: false,
    };
  }

  if (legResults.length > 0 && legResults.every((r) => r === 'won')) {
    return {
      effectiveStatus: 'won',
      legResults,
      isAwaitingPayout: true,
    };
  }

  return {
    effectiveStatus: 'open',
    legResults,
    isAwaitingPayout: false,
  };
}

/**
 * Dynamic Live Cashout Pricing:
 * Evaluates settled legs (won -> full odds locked), live match score/minute
 * momentum, and unsettled upcoming legs, applying a standard 8% bookmaker margin.
 */
export function calculateDynamicCashout(
  bet: PlacedBet,
  matches: Match[]
): number {
  if (bet.status !== 'open' || bet.type === 'jackpot') return 0;
  if (bet.selections.length === 0) return 0;

  let wonOddsProduct = 1;
  let liveStrengthFactor = 1;
  let hasAnyLost = false;
  let allWon = true;

  for (const leg of bet.selections) {
    const match = findMatchForLeg(leg, matches);
    const outcome = evaluateSelectionOutcome(leg, match);

    if (outcome === 'lost') {
      hasAnyLost = true;
      break;
    }

    if (outcome === 'won') {
      wonOddsProduct *= Math.max(1.01, leg.odds);
      continue;
    }

    allWon = false;

    if (outcome === 'live' && match) {
      const pos = evaluateLiveSelectionPosition(leg, match);
      const odds = Math.max(1.05, leg.odds);
      if (pos.state === 'winning') {
        const gainedFraction = 0.25 + 0.65 * pos.progress;
        liveStrengthFactor *= 1 + (odds - 1) * gainedFraction;
      } else if (pos.state === 'drawing') {
        liveStrengthFactor *= 0.85 - 0.15 * pos.progress;
      } else if (pos.state === 'losing') {
        liveStrengthFactor *= Math.max(0.18, 0.55 - 0.35 * pos.progress);
      } else {
        liveStrengthFactor *= 0.92;
      }
    } else {
      // Pending / pre-match leg applies mild bookmaker cashout margin
      liveStrengthFactor *= 0.95;
    }
  }

  if (hasAnyLost) return 0;
  if (allWon) {
    return Math.max(0, Math.round(bet.potentialPayout * 0.96));
  }

  const bonusBoost = bet.bonusPercent > 0 ? 1 + (bet.bonusPercent / 100) * 0.45 : 1;
  const rawCashout =
    bet.stake * wonOddsProduct * liveStrengthFactor * bonusBoost * 0.92;

  const capped = Math.min(bet.potentialPayout * 0.95, rawCashout);
  return Math.max(100, Math.round(capped / 10) * 10);
}
