import { describe, it, expect } from 'vitest';
import { isPlayerWin } from '../gameState';
import type { RoundResult } from '../gameState';

describe('RoundResult draw type', () => {
  it('should accept draw as a valid winner value', () => {
    // Given
    const result: RoundResult = {
      winner: 'draw',
      handDescription: 'Two Pair',
      chipDelta: 40,
    };

    // Then
    expect(result.winner).toBe('draw');
  });

  it('should include handDescription and chipDelta in draw result', () => {
    // Given
    const result: RoundResult = {
      winner: 'draw',
      handDescription: 'One Pair',
      chipDelta: 80,
    };

    // Then
    expect(result.handDescription).toBe('One Pair');
    expect(result.chipDelta).toBe(80);
  });
});

describe('isPlayerWin with draw', () => {
  it('should return false when winner is draw', () => {
    // Given
    const result: RoundResult = {
      winner: 'draw',
      handDescription: 'Two Pair',
      chipDelta: 40,
    };

    // When
    const playerWon = isPlayerWin(result);

    // Then
    expect(playerWon).toBe(false);
  });
});
