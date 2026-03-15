import type { Card } from './card';

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PlayerAction = 'bet' | 'call' | 'fold';

export type RoundResult = {
  readonly winner: 'player' | 'cpu' | 'fold' | 'draw';
  readonly handDescription: string;
  readonly chipDelta: number;
};

export const PLAYER_FOLDED = 'Player folded';
export const CPU_FOLDED = 'CPU folded';

export function isPlayerWin(result: RoundResult): boolean {
  if (result.winner === 'player') return true;
  if (result.winner === 'fold' && result.handDescription === CPU_FOLDED)
    return true;
  return false;
}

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
