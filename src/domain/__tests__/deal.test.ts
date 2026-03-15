import { describe, it, expect } from 'vitest';
import { dealInitialCards } from '../deal';
import type { RoundConfig } from '../deal';

describe('dealInitialCards', () => {
  const config: RoundConfig = {
    initialPlayerStack: 500,
    initialCpuStack: 500,
    anteBet: 10,
  };

  // Deterministic rng for reproducible tests
  function createSequentialRng(): () => number {
    let count = 0;
    return () => {
      count = (count + 1) % 17;
      return count / 17;
    };
  }

  it('should deal 2 cards to the player', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.playerHand).toHaveLength(2);
  });

  it('should deal 5 cards to the CPU', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.cpuHand).toHaveLength(5);
  });

  it('should deal 5 cards to the board', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.boardCards).toHaveLength(5);
  });

  it('should set the remaining deck count to 40', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    // 52 - 2 (player) - 5 (cpu) - 5 (board) = 40
    expect(state.deckRemaining).toBe(40);
  });

  it('should deal all unique cards (no duplicates)', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    const allCards = [
      ...state.playerHand,
      ...state.cpuHand,
      ...state.boardCards,
    ];
    const uniqueKeys = new Set(
      allCards.map((c) => `${c.suit}-${c.rank}`),
    );
    expect(uniqueKeys.size).toBe(12);
  });

  it('should set the initial pot to double the ante bet', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    // Both player and CPU contribute anteBet
    expect(state.pot).toBe(config.anteBet * 2);
  });

  it('should deduct ante from player stack', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.playerStack).toBe(
      config.initialPlayerStack - config.anteBet,
    );
  });

  it('should deduct ante from CPU stack', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.cpuStack).toBe(
      config.initialCpuStack - config.anteBet,
    );
  });

  it('should set current street to preflop', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.currentStreet).toBe('preflop');
  });

  it('should set isRoundEnded to false', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.isRoundEnded).toBe(false);
  });

  it('should not set roundResult', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.roundResult).toBeUndefined();
  });

  it('should produce deterministic results with the same rng', () => {
    // Given
    const rng1 = createSequentialRng();
    const rng2 = createSequentialRng();

    // When
    const state1 = dealInitialCards(config, rng1);
    const state2 = dealInitialCards(config, rng2);

    // Then
    expect(state1.playerHand).toEqual(state2.playerHand);
    expect(state1.cpuHand).toEqual(state2.cpuHand);
    expect(state1.boardCards).toEqual(state2.boardCards);
  });

  it('should produce different results with different rng', () => {
    // Given
    let count1 = 0;
    const rng1 = () => {
      count1 = (count1 + 1) % 7;
      return count1 / 7;
    };
    let count2 = 0;
    const rng2 = () => {
      count2 = (count2 + 1) % 13;
      return count2 / 13;
    };

    // When
    const state1 = dealInitialCards(config, rng1);
    const state2 = dealInitialCards(config, rng2);

    // Then
    const keys1 = state1.playerHand
      .map((c) => `${c.suit}-${c.rank}`)
      .join(',');
    const keys2 = state2.playerHand
      .map((c) => `${c.suit}-${c.rank}`)
      .join(',');
    expect(keys1).not.toBe(keys2);
  });

  it('should preserve chip total (player + cpu + pot = initial total)', () => {
    // Given
    const rng = createSequentialRng();
    const totalInitial =
      config.initialPlayerStack + config.initialCpuStack;

    // When
    const state = dealInitialCards(config, rng);

    // Then
    const totalAfter =
      state.playerStack + state.cpuStack + state.pot;
    expect(totalAfter).toBe(totalInitial);
  });
});
