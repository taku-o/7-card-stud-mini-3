import { dealInitialCards } from './deal';
import type { RoundConfig } from './deal';
import {
  PLAYER_FOLDED,
  CPU_FOLDED,
} from './gameState';
import type {
  GameState,
  PlayerAction,
  RoundResult,
  Street,
} from './gameState';
import { findBestHand, compare } from './handEvaluator';

export type CpuDecider = (state: GameState) => PlayerAction;

export type ResultRecorder = (result: RoundResult) => void;

export type EngineConfig = {
  readonly roundConfig: RoundConfig;
  readonly rng: () => number;
  readonly cpuDecider: CpuDecider;
  readonly resultRecorder: ResultRecorder;
};

export type ActionResult = {
  readonly state: GameState;
  readonly cpuAction?: PlayerAction;
};

const STREET_ORDER: readonly Street[] = [
  'preflop',
  'flop',
  'turn',
  'river',
  'showdown',
];

export function startRound(config: EngineConfig): GameState {
  return dealInitialCards(config.roundConfig, config.rng);
}

function applyBet(
  state: GameState,
  actor: 'player' | 'cpu',
  amount: number,
): GameState {
  if (actor === 'player') {
    return {
      ...state,
      playerStack: state.playerStack - amount,
      pot: state.pot + amount,
    };
  }
  return {
    ...state,
    cpuStack: state.cpuStack - amount,
    pot: state.pot + amount,
  };
}

function applyFold(
  state: GameState,
  foldedBy: 'player' | 'cpu',
  config: EngineConfig,
): GameState {
  const handDescription =
    foldedBy === 'player' ? PLAYER_FOLDED : CPU_FOLDED;
  const roundResult: RoundResult = {
    winner: 'fold',
    handDescription,
    chipDelta: state.pot,
  };
  config.resultRecorder(roundResult);
  return {
    ...state,
    isRoundEnded: true,
    roundResult,
  };
}

function advanceStreet(state: GameState): GameState {
  const currentIndex = STREET_ORDER.indexOf(state.currentStreet);
  return {
    ...state,
    currentStreet: STREET_ORDER[currentIndex + 1],
  };
}

function resolveShowdown(
  state: GameState,
  config: EngineConfig,
): GameState {
  const playerCards = [...state.playerHand, ...state.boardCards];
  const cpuCards = [...state.cpuHand, ...state.boardCards];
  const playerBest = findBestHand(playerCards);
  const cpuBest = findBestHand(cpuCards);
  const comparison = compare(playerBest.cards, cpuBest.cards);

  const winner: 'player' | 'cpu' | 'draw' =
    comparison > 0 ? 'player' : comparison < 0 ? 'cpu' : 'draw';
  const handDescription =
    winner === 'cpu' ? cpuBest.description : playerBest.description;
  const roundResult: RoundResult = {
    winner,
    handDescription,
    chipDelta: state.pot,
  };
  config.resultRecorder(roundResult);
  return {
    ...state,
    currentStreet: 'showdown',
    isRoundEnded: true,
    roundResult,
  };
}

export function applyPlayerAction(
  state: GameState,
  action: PlayerAction,
  config: EngineConfig,
): ActionResult {
  if (state.isRoundEnded) {
    throw new Error('Cannot apply action: round has already ended');
  }

  if (action === 'fold') {
    return { state: applyFold(state, 'player', config) };
  }

  const betAmount = config.roundConfig.anteBet;
  let current = applyBet(state, 'player', betAmount);

  const cpuAction = config.cpuDecider(current);

  if (cpuAction === 'fold') {
    return {
      state: applyFold(current, 'cpu', config),
      cpuAction,
    };
  }

  current = applyBet(current, 'cpu', betAmount);

  if (current.currentStreet === 'river') {
    return {
      state: resolveShowdown(current, config),
      cpuAction,
    };
  }

  return {
    state: advanceStreet(current),
    cpuAction,
  };
}

export function getAvailableActions(state: GameState): PlayerAction[] {
  if (state.isRoundEnded) {
    return [];
  }
  return ['bet', 'call', 'fold'];
}
