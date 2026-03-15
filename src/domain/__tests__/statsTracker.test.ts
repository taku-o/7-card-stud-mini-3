import { describe, it, expect } from 'vitest';
import { createStatsTracker } from '../statsTracker';
import type { RoundResult } from '../gameState';

function playerWin(chipDelta: number): RoundResult {
  return {
    winner: 'player',
    handDescription: 'Two Pair',
    chipDelta,
  };
}

function cpuWin(chipDelta: number): RoundResult {
  return {
    winner: 'cpu',
    handDescription: 'Flush',
    chipDelta,
  };
}

function playerFolded(chipDelta: number): RoundResult {
  return {
    winner: 'fold',
    handDescription: 'Player folded',
    chipDelta,
  };
}

function cpuFolded(chipDelta: number): RoundResult {
  return {
    winner: 'fold',
    handDescription: 'CPU folded',
    chipDelta,
  };
}

function drawResult(chipDelta: number): RoundResult {
  return {
    winner: 'draw',
    handDescription: 'Two Pair',
    chipDelta,
  };
}

describe('createStatsTracker', () => {
  describe('initial state', () => {
    it('should return zero stats when no results recorded', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(0);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(0);
      expect(stats.draws).toBe(0);
      expect(stats.winRate).toBe(0);
    });
  });

  describe('recording player wins', () => {
    it('should count a player showdown win', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerWin(40));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.wins).toBe(1);
      expect(stats.losses).toBe(0);
    });

    it('should count a CPU fold as a player win', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(cpuFolded(20));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.wins).toBe(1);
      expect(stats.losses).toBe(0);
    });
  });

  describe('recording player losses', () => {
    it('should count a CPU showdown win as a player loss', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(cpuWin(40));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(1);
    });

    it('should count a player fold as a player loss', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerFolded(20));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(1);
    });
  });

  describe('win rate calculation', () => {
    it('should calculate win rate as wins / gamesPlayed', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerWin(40));
      tracker.recordResult(cpuWin(40));
      const stats = tracker.getStats();

      // Then
      expect(stats.winRate).toBe(0.5);
    });

    it('should return 1.0 when all games are wins', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerWin(40));
      tracker.recordResult(cpuFolded(20));
      const stats = tracker.getStats();

      // Then
      expect(stats.winRate).toBe(1);
    });

    it('should return 0 when all games are losses', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(cpuWin(40));
      tracker.recordResult(playerFolded(20));
      const stats = tracker.getStats();

      // Then
      expect(stats.winRate).toBe(0);
    });
  });

  describe('multiple rounds accumulation', () => {
    it('should accumulate stats across multiple rounds', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerWin(40));
      tracker.recordResult(cpuWin(30));
      tracker.recordResult(playerWin(50));
      tracker.recordResult(playerFolded(20));
      tracker.recordResult(cpuFolded(20));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(5);
      expect(stats.wins).toBe(3);
      expect(stats.losses).toBe(2);
      expect(stats.winRate).toBeCloseTo(0.6);
    });
  });

  describe('immutability', () => {
    it('should return a new object on each getStats call', () => {
      // Given
      const tracker = createStatsTracker();
      tracker.recordResult(playerWin(40));

      // When
      const stats1 = tracker.getStats();
      const stats2 = tracker.getStats();

      // Then
      expect(stats1).toEqual(stats2);
      expect(stats1).not.toBe(stats2);
    });

    it('should reflect new results after recording', () => {
      // Given
      const tracker = createStatsTracker();
      tracker.recordResult(playerWin(40));
      const before = tracker.getStats();

      // When
      tracker.recordResult(cpuWin(30));
      const after = tracker.getStats();

      // Then
      expect(before.gamesPlayed).toBe(1);
      expect(after.gamesPlayed).toBe(2);
    });
  });

  describe('interleaved recordResult and getStats calls', () => {
    it('should maintain correct state when getStats is called between recordResults', () => {
      // Given
      const tracker = createStatsTracker();

      // When: recordResult → getStats → recordResult → getStats
      tracker.recordResult(playerWin(40));
      const stats1 = tracker.getStats();
      tracker.recordResult(cpuWin(30));
      const stats2 = tracker.getStats();
      tracker.recordResult(playerWin(50));
      const stats3 = tracker.getStats();

      // Then
      expect(stats1.gamesPlayed).toBe(1);
      expect(stats1.wins).toBe(1);
      expect(stats1.losses).toBe(0);

      expect(stats2.gamesPlayed).toBe(2);
      expect(stats2.wins).toBe(1);
      expect(stats2.losses).toBe(1);

      expect(stats3.gamesPlayed).toBe(3);
      expect(stats3.wins).toBe(2);
      expect(stats3.losses).toBe(1);
      expect(stats3.winRate).toBeCloseTo(2 / 3);
    });

    it('should maintain accuracy across 100 rounds', () => {
      // Given
      const tracker = createStatsTracker();
      let expectedWins = 0;
      let expectedLosses = 0;

      // When: 100ラウンド記録（偶数: player win, 奇数: cpu win）
      for (let i = 0; i < 100; i++) {
        if (i % 2 === 0) {
          tracker.recordResult(playerWin(40));
          expectedWins++;
        } else {
          tracker.recordResult(cpuWin(30));
          expectedLosses++;
        }
      }
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(100);
      expect(stats.wins).toBe(expectedWins);
      expect(stats.losses).toBe(expectedLosses);
      expect(stats.winRate).toBeCloseTo(0.5);
    });
  });

  describe('recording draws', () => {
    it('should count a draw as neither win nor loss', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(drawResult(40));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(0);
      expect(stats.draws).toBe(1);
    });

    it('should not affect win rate when only draws are recorded', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(drawResult(40));
      tracker.recordResult(drawResult(60));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(2);
      expect(stats.draws).toBe(2);
      expect(stats.winRate).toBe(0);
    });

    it('should calculate win rate correctly with wins, losses, and draws', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      tracker.recordResult(playerWin(40));
      tracker.recordResult(cpuWin(30));
      tracker.recordResult(drawResult(50));
      const stats = tracker.getStats();

      // Then
      expect(stats.gamesPlayed).toBe(3);
      expect(stats.wins).toBe(1);
      expect(stats.losses).toBe(1);
      expect(stats.draws).toBe(1);
      expect(stats.winRate).toBeCloseTo(1 / 3);
    });
  });

  describe('edge cases', () => {
    it('should return winRate 0 when no games have been played (division safety)', () => {
      // Given
      const tracker = createStatsTracker();

      // When
      const stats = tracker.getStats();

      // Then: 0ゲームでも winRate が 0（除算エラーにならない）
      expect(stats.gamesPlayed).toBe(0);
      expect(stats.winRate).toBe(0);
      expect(Number.isFinite(stats.winRate)).toBe(true);
    });

    it('should track chipDelta accumulation indirectly through win/loss counts', () => {
      // Given
      const tracker = createStatsTracker();

      // When: fold勝ち(CPU folded)とfold負け(Player folded)を正確に分類
      tracker.recordResult(cpuFolded(20));
      tracker.recordResult(playerFolded(10));
      tracker.recordResult(cpuFolded(30));
      const stats = tracker.getStats();

      // Then
      expect(stats.wins).toBe(2);
      expect(stats.losses).toBe(1);
      expect(stats.gamesPlayed).toBe(3);
    });

    it('should classify fold results correctly based on handDescription', () => {
      // Given
      const tracker = createStatsTracker();

      // When: CPU folded = player win, Player folded = player loss
      tracker.recordResult(cpuFolded(20));
      const afterCpuFold = tracker.getStats();

      tracker.recordResult(playerFolded(15));
      const afterPlayerFold = tracker.getStats();

      // Then
      expect(afterCpuFold.wins).toBe(1);
      expect(afterCpuFold.losses).toBe(0);
      expect(afterPlayerFold.wins).toBe(1);
      expect(afterPlayerFold.losses).toBe(1);
    });
  });

  describe('ResultRecorder compatibility', () => {
    it('should have recordResult conforming to ResultRecorder type', () => {
      // Given
      const tracker = createStatsTracker();

      // When: recordResult is used as a standalone function reference
      const recorder: (result: RoundResult) => void =
        tracker.recordResult;
      recorder(playerWin(40));

      // Then
      const stats = tracker.getStats();
      expect(stats.gamesPlayed).toBe(1);
    });
  });
});
