import { createDeck, shuffleDeck, drawCards } from './deck';
import type { GameState } from './gameState';

export type RoundConfig = {
  readonly initialPlayerStack: number;
  readonly initialCpuStack: number;
  readonly anteBet: number;
};

const PLAYER_CARD_COUNT = 2;
const CPU_CARD_COUNT = 5;
const BOARD_CARD_COUNT = 5;

export function dealInitialCards(
  config: RoundConfig,
  rng: () => number,
): GameState {
  const deck = createDeck();
  const shuffled = shuffleDeck(deck, rng);

  const playerDraw = drawCards(shuffled, PLAYER_CARD_COUNT);
  const cpuDraw = drawCards(playerDraw.remaining, CPU_CARD_COUNT);
  const boardDraw = drawCards(cpuDraw.remaining, BOARD_CARD_COUNT);

  return {
    playerHand: playerDraw.drawn,
    cpuHand: cpuDraw.drawn,
    boardCards: boardDraw.drawn,
    pot: config.anteBet * 2,
    playerStack: config.initialPlayerStack - config.anteBet,
    cpuStack: config.initialCpuStack - config.anteBet,
    currentStreet: 'preflop',
    deckRemaining: boardDraw.remaining.length,
    isRoundEnded: false,
  };
}
