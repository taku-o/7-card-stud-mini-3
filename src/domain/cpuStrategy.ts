import type { GameState, PlayerAction, Street } from './gameState';
import type { CpuDecider } from './gameEngine';
import { findBestHand } from './handEvaluator';

export type CpuStrategyOptions = {
  readonly aggressiveness: number;
};

type ActionStreet = Exclude<Street, 'showdown'>;

const MIN_RANK_VALUE = 1;
const MAX_RANK_VALUE = 9;

const MAX_FOLD_PROBABILITY = 0.7;
const MAX_BET_PROBABILITY = 0.8;

const STREET_FOLD_MODIFIER: Record<ActionStreet, number> = {
  preflop: 0.0,
  flop: 0.05,
  turn: 0.1,
  river: 0.15,
};

const STREET_BET_MODIFIER: Record<ActionStreet, number> = {
  preflop: 0.0,
  flop: -0.03,
  turn: -0.06,
  river: -0.1,
};

function computeStrength(rankValue: number): number {
  return (rankValue - MIN_RANK_VALUE) / (MAX_RANK_VALUE - MIN_RANK_VALUE);
}

function computeProbabilities(
  strength: number,
  aggressiveness: number,
  street: ActionStreet,
): { betProb: number; foldProb: number } {
  const rawBetProb =
    Math.max(0, (strength + aggressiveness) / 2 + STREET_BET_MODIFIER[street]);
  const rawFoldProb =
    (1 - strength) * (1 - aggressiveness) * 0.8 +
    STREET_FOLD_MODIFIER[street];

  const betProb = Math.min(rawBetProb, MAX_BET_PROBABILITY);
  const foldProb = Math.min(rawFoldProb, MAX_FOLD_PROBABILITY);

  const total = betProb + foldProb;
  if (total > 1) {
    const scale = 1 / total;
    return { betProb: betProb * scale, foldProb: foldProb * scale };
  }

  return { betProb, foldProb };
}

function selectAction(
  betProb: number,
  foldProb: number,
  rngValue: number,
): PlayerAction {
  if (rngValue < betProb) {
    return 'bet';
  }
  if (rngValue < betProb + foldProb) {
    return 'fold';
  }
  return 'call';
}

export function createCpuDecider(
  options: CpuStrategyOptions,
  rng: () => number,
): CpuDecider {
  if (options.aggressiveness < 0 || options.aggressiveness > 1) {
    throw new RangeError(
      `aggressiveness must be between 0 and 1, got ${options.aggressiveness}`,
    );
  }

  return (state: GameState): PlayerAction => {
    if (state.currentStreet === 'showdown') {
      throw new Error('CPU decider must not be called during showdown');
    }

    const allCards = [...state.cpuHand, ...state.boardCards];
    const handResult = findBestHand(allCards);
    const strength = computeStrength(handResult.rankValue);
    const { betProb, foldProb } = computeProbabilities(
      strength,
      options.aggressiveness,
      state.currentStreet,
    );
    return selectAction(betProb, foldProb, rng());
  };
}
