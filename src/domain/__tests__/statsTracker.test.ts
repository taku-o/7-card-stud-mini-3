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
