import { describe, it, expect } from 'vitest';
import { createCard } from '../card';
import type { Suit, Rank } from '../card';

describe('card', () => {
  describe('createCard', () => {
    it('should create a card with the given suit and rank', () => {
      // Given
      const suit: Suit = 'hearts';
      const rank: Rank = 'A';

      // When
      const card = createCard(suit, rank);

      // Then
      expect(card.suit).toBe('hearts');
      expect(card.rank).toBe('A');
    });

    it('should create cards for all suits', () => {
      // Given
      const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
      const rank: Rank = 'K';

      // When
      const cards = suits.map((suit) => createCard(suit, rank));

      // Then
      expect(cards).toHaveLength(4);
      expect(cards[0].suit).toBe('hearts');
      expect(cards[1].suit).toBe('diamonds');
      expect(cards[2].suit).toBe('clubs');
      expect(cards[3].suit).toBe('spades');
    });

    it('should create cards for all ranks', () => {
      // Given
      const ranks: Rank[] = [
        'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
      ];

      // When
      const cards = ranks.map((rank) => createCard('spades', rank));

      // Then
      expect(cards).toHaveLength(13);
      cards.forEach((card, index) => {
        expect(card.suit).toBe('spades');
        expect(card.rank).toBe(ranks[index]);
      });
    });

    it('should create a readonly card object', () => {
      // Given / When
      const card = createCard('hearts', '10');

      // Then
      const descriptor = Object.getOwnPropertyDescriptor(card, 'suit');
      expect(descriptor?.writable).toBe(false);
    });
  });
});
