import { createCard } from './card';
import type { Card, Suit, Rank } from './card';

const SUITS: readonly Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: readonly Rank[] = [
  'A', '2', '3', '4', '5', '6', '7',
  '8', '9', '10', 'J', 'Q', 'K',
];

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(suit, rank));
    }
  }
  return deck;
}

/**
 * Fisher-Yates シャッフル。元の配列を変更しない。
 */
export function shuffleDeck(deck: Card[], rng: () => number): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export type DrawResult = {
  readonly drawn: Card[];
  readonly remaining: Card[];
};

export function drawCards(deck: Card[], count: number): DrawResult {
  if (count < 0) {
    throw new RangeError(`Cannot draw negative number of cards: ${count}`);
  }
  if (count > deck.length) {
    throw new RangeError(
      `Cannot draw ${count} cards from a deck of ${deck.length}`,
    );
  }
  return {
    drawn: deck.slice(0, count),
    remaining: deck.slice(count),
  };
}
