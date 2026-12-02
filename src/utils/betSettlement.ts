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

export function evaluateBetOutcome(
  bet: PlacedBet,
  matches: Match[]
): {
  effectiveStatus: BetStatus;
  legResults: SelectionOutcomeStatus[];
  isAwaitingPayout: boolean;
} {
  const legResults = bet.selections.map((leg) => {
    const match = matches.find((m) => m.id === leg.matchId);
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
