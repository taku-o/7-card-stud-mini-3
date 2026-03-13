import { describe, it, expect } from 'vitest';
import { createDeck, shuffleDeck, drawCards } from '../deck';

describe('deck', () => {
  describe('createDeck', () => {
    it('should create a deck with 52 cards', () => {
      // Given / When
      const deck = createDeck();

      // Then
      expect(deck).toHaveLength(52);
    });

    it('should contain 13 cards of each suit', () => {
      // Given / When
      const deck = createDeck();

      // Then
      const suits = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
      for (const suit of suits) {
        const cardsOfSuit = deck.filter((card) => card.suit === suit);
        expect(cardsOfSuit).toHaveLength(13);
      }
    });

    it('should contain all 13 ranks for each suit', () => {
      // Given
      const expectedRanks = [
        'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
      ];

      // When
      const deck = createDeck();

      // Then
      const hearts = deck.filter((card) => card.suit === 'hearts');
      const heartRanks = hearts.map((card) => card.rank).sort();
      expect(heartRanks).toEqual(expectedRanks.sort());
    });

    it('should contain no duplicate cards', () => {
      // Given / When
      const deck = createDeck();

      // Then
      const cardKeys = deck.map((card) => `${card.suit}-${card.rank}`);
      const uniqueKeys = new Set(cardKeys);
      expect(uniqueKeys.size).toBe(52);
    });
  });

  describe('shuffleDeck', () => {
    it('should return a deck with the same 52 cards', () => {
      // Given
      const original = createDeck();
      const rng = () => 0.5;

      // When
      const shuffled = shuffleDeck(original, rng);

      // Then
      expect(shuffled).toHaveLength(52);
      const originalKeys = original
        .map((c) => `${c.suit}-${c.rank}`)
        .sort();
      const shuffledKeys = shuffled
        .map((c) => `${c.suit}-${c.rank}`)
        .sort();
      expect(shuffledKeys).toEqual(originalKeys);
    });

    it('should not mutate the original deck', () => {
      // Given
      const original = createDeck();
      const originalCopy = [...original];
      const rng = () => 0.3;

      // When
      shuffleDeck(original, rng);

      // Then
      expect(original).toEqual(originalCopy);
    });

    it('should produce a different order with different rng values', () => {
      // Given
      const deck = createDeck();
      const rng1 = () => 0.1;
      const rng2 = () => 0.9;

      // When
      const shuffled1 = shuffleDeck(deck, rng1);
      const shuffled2 = shuffleDeck(deck, rng2);

      // Then
      const keys1 = shuffled1.map((c) => `${c.suit}-${c.rank}`).join(',');
      const keys2 = shuffled2.map((c) => `${c.suit}-${c.rank}`).join(',');
      expect(keys1).not.toBe(keys2);
    });

    it('should produce deterministic results with the same rng', () => {
      // Given
      const deck = createDeck();
      let callCount1 = 0;
      const rng1 = () => {
        callCount1 = (callCount1 + 1) % 7;
        return callCount1 / 7;
      };
      let callCount2 = 0;
      const rng2 = () => {
        callCount2 = (callCount2 + 1) % 7;
        return callCount2 / 7;
      };

      // When
      const shuffled1 = shuffleDeck(deck, rng1);
      const shuffled2 = shuffleDeck(deck, rng2);

      // Then
      const keys1 = shuffled1.map((c) => `${c.suit}-${c.rank}`).join(',');
      const keys2 = shuffled2.map((c) => `${c.suit}-${c.rank}`).join(',');
      expect(keys1).toBe(keys2);
    });
  });

  describe('drawCards', () => {
    it('should draw the specified number of cards from the top', () => {
      // Given
      const deck = createDeck();
      const count = 5;

      // When
      const result = drawCards(deck, count);

      // Then
      expect(result.drawn).toHaveLength(5);
      expect(result.remaining).toHaveLength(47);
    });

    it('should draw cards from the top of the deck in order', () => {
      // Given
      const deck = createDeck();
      const firstThree = [deck[0], deck[1], deck[2]];

      // When
      const result = drawCards(deck, 3);

      // Then
      expect(result.drawn[0]).toEqual(firstThree[0]);
      expect(result.drawn[1]).toEqual(firstThree[1]);
      expect(result.drawn[2]).toEqual(firstThree[2]);
    });

    it('should return the remaining deck without the drawn cards', () => {
      // Given
      const deck = createDeck();

      // When
      const result = drawCards(deck, 2);

      // Then
      expect(result.remaining[0]).toEqual(deck[2]);
      expect(result.remaining).toHaveLength(50);
    });

    it('should not mutate the original deck', () => {
      // Given
      const deck = createDeck();
      const originalLength = deck.length;

      // When
      drawCards(deck, 5);

      // Then
      expect(deck).toHaveLength(originalLength);
    });

    it('should handle drawing all 52 cards', () => {
      // Given
      const deck = createDeck();

      // When
      const result = drawCards(deck, 52);

      // Then
      expect(result.drawn).toHaveLength(52);
      expect(result.remaining).toHaveLength(0);
    });

    it('should handle drawing 0 cards', () => {
      // Given
      const deck = createDeck();

      // When
      const result = drawCards(deck, 0);

      // Then
      expect(result.drawn).toHaveLength(0);
      expect(result.remaining).toHaveLength(52);
    });

    it('should throw when drawing more cards than available', () => {
      // Given
      const deck = createDeck();

      // When / Then
      expect(() => drawCards(deck, 53)).toThrow();
    });

    it('should throw when drawing a negative number of cards', () => {
      // Given
      const deck = createDeck();

      // When / Then
      expect(() => drawCards(deck, -1)).toThrow();
    });

    it('should allow sequential draws from remaining deck', () => {
      // Given
      const deck = createDeck();

      // When
      const first = drawCards(deck, 2);
      const second = drawCards(first.remaining, 5);
      const third = drawCards(second.remaining, 5);

      // Then
      expect(first.drawn).toHaveLength(2);
      expect(second.drawn).toHaveLength(5);
      expect(third.drawn).toHaveLength(5);
      expect(third.remaining).toHaveLength(40);

      // All drawn cards should be unique
      const allDrawn = [...first.drawn, ...second.drawn, ...third.drawn];
      const uniqueKeys = new Set(
        allDrawn.map((c) => `${c.suit}-${c.rank}`),
      );
      expect(uniqueKeys.size).toBe(12);
    });
  });
});
