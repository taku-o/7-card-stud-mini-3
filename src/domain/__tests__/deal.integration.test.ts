import { describe, it, expect } from 'vitest';
import { dealInitialCards } from '../deal';
import type { RoundConfig } from '../deal';
import type { GameState } from '../gameState';

/**
 * deal.ts は createDeck → shuffleDeck → drawCards の3モジュールを
 * 横断するデータフローを持つため、インテグレーションテストで
 * モジュール間の結合を検証する。
 */
describe('dealInitialCards integration', () => {
  const config: RoundConfig = {
    initialPlayerStack: 1000,
    initialCpuStack: 1000,
    anteBet: 25,
  };

  function createSequentialRng(): () => number {
    let count = 0;
    return () => {
      count = (count + 1) % 17;
      return count / 17;
    };
  }

  it('should produce a valid GameState with correct card distribution from deck', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state: GameState = dealInitialCards(config, rng);

    // Then: all dealt cards come from a standard 52-card deck
    const allCards = [
      ...state.playerHand,
      ...state.cpuHand,
      ...state.boardCards,
    ];

    const validSuits = new Set(['hearts', 'diamonds', 'clubs', 'spades']);
    const validRanks = new Set([
      'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
    ]);

    for (const card of allCards) {
      expect(validSuits.has(card.suit)).toBe(true);
      expect(validRanks.has(card.rank)).toBe(true);
    }
  });

  it('should maintain card uniqueness across player, cpu, and board', () => {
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
    const keys = allCards.map((c) => `${c.suit}-${c.rank}`);
    const uniqueKeys = new Set(keys);
    expect(uniqueKeys.size).toBe(allCards.length);
  });

  it('should correctly reflect deck state after dealing 12 cards', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    const totalDealt =
      state.playerHand.length +
      state.cpuHand.length +
      state.boardCards.length;
    expect(totalDealt).toBe(12);
    expect(state.deckRemaining).toBe(52 - totalDealt);
  });

  it('should correctly calculate stacks and pot from ante', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.playerStack).toBe(975); // 1000 - 25
    expect(state.cpuStack).toBe(975); // 1000 - 25
    expect(state.pot).toBe(50); // 25 + 25

    // Chip conservation
    const total = state.playerStack + state.cpuStack + state.pot;
    expect(total).toBe(
      config.initialPlayerStack + config.initialCpuStack,
    );
  });

  it('should deal consistently across multiple rounds with fresh rng', () => {
    // Given
    const rng1 = createSequentialRng();
    const rng2 = createSequentialRng();

    // When
    const state1 = dealInitialCards(config, rng1);
    const state2 = dealInitialCards(config, rng2);

    // Then: same rng produces same deal
    expect(state1.playerHand).toEqual(state2.playerHand);
    expect(state1.cpuHand).toEqual(state2.cpuHand);
    expect(state1.boardCards).toEqual(state2.boardCards);
    expect(state1.pot).toBe(state2.pot);
    expect(state1.playerStack).toBe(state2.playerStack);
    expect(state1.cpuStack).toBe(state2.cpuStack);
  });

  it('should set the correct initial game flow state', () => {
    // Given
    const rng = createSequentialRng();

    // When
    const state = dealInitialCards(config, rng);

    // Then
    expect(state.currentStreet).toBe('preflop');
    expect(state.isRoundEnded).toBe(false);
    expect(state.roundResult).toBeUndefined();
  });
});
