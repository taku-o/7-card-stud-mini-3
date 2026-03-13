import type { Card } from './card';

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PlayerAction = 'bet' | 'call' | 'fold';

export type RoundResult = {
  readonly winner: 'player' | 'cpu' | 'fold';
  readonly handDescription: string;
  readonly chipDelta: number;
};

export type GameState = {
  readonly playerHand: readonly Card[];
  readonly cpuHand: readonly Card[];
  readonly boardCards: readonly Card[];
  readonly pot: number;
  readonly playerStack: number;
  readonly cpuStack: number;
  readonly currentStreet: Street;
  readonly deckRemaining: number;
  readonly isRoundEnded: boolean;
  readonly roundResult?: RoundResult;
};
