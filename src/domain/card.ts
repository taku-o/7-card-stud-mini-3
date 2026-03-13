export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank =
  | 'A' | '2' | '3' | '4' | '5' | '6' | '7'
  | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export type Card = {
  readonly suit: Suit;
  readonly rank: Rank;
};

export function createCard(suit: Suit, rank: Rank): Card {
  return Object.freeze({ suit, rank });
}
