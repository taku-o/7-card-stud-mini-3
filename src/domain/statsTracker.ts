import { isPlayerWin } from './gameState';
import type { RoundResult } from './gameState';

export type Stats = {
  readonly gamesPlayed: number;
  readonly wins: number;
  readonly losses: number;
  readonly draws: number;
  readonly winRate: number;
};

export type StatsTracker = {
  readonly recordResult: (result: RoundResult) => void;
  readonly getStats: () => Stats;
};

export function createStatsTracker(): StatsTracker {
  let wins = 0;
  let losses = 0;
  let draws = 0;

  function recordResult(result: RoundResult): void {
    if (result.winner === 'draw') {
      draws += 1;
    } else if (isPlayerWin(result)) {
      wins += 1;
    } else {
      losses += 1;
    }
  }

  function getStats(): Stats {
    const gamesPlayed = wins + losses + draws;
    return {
      gamesPlayed,
      wins,
      losses,
      draws,
      winRate: gamesPlayed === 0 ? 0 : wins / gamesPlayed,
    };
  }

  return { recordResult, getStats };
}
