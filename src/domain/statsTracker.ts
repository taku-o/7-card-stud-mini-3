import type { RoundResult } from './gameState';

export type Stats = {
  readonly gamesPlayed: number;
  readonly wins: number;
  readonly losses: number;
  readonly winRate: number;
};

const CPU_FOLDED = 'CPU folded';

export type StatsTracker = {
  readonly recordResult: (result: RoundResult) => void;
  readonly getStats: () => Stats;
};

export function createStatsTracker(): StatsTracker {
  let wins = 0;
  let losses = 0;

  function isPlayerWin(result: RoundResult): boolean {
    if (result.winner === 'player') return true;
    if (result.winner === 'fold' && result.handDescription === CPU_FOLDED)
      return true;
    return false;
  }

  function recordResult(result: RoundResult): void {
    if (isPlayerWin(result)) {
      wins += 1;
    } else {
      losses += 1;
    }
  }

  function getStats(): Stats {
    const gamesPlayed = wins + losses;
    return {
      gamesPlayed,
      wins,
      losses,
      winRate: gamesPlayed === 0 ? 0 : wins / gamesPlayed,
    };
  }

  return { recordResult, getStats };
}
