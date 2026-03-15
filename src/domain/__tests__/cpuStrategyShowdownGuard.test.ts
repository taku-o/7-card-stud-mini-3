import { describe, it, expect } from 'vitest';
import { createCpuDecider } from '../cpuStrategy';
import type { CpuStrategyOptions } from '../cpuStrategy';
import type { GameState } from '../gameState';
import { createCard } from '../card';
import type { Card } from '../card';

function createFixedRng(value: number): () => number {
  return () => value;
}

const MEDIUM_HAND: readonly Card[] = [
  createCard('hearts', 'A'),
  createCard('diamonds', 'A'),
  createCard('clubs', '8'),
  createCard('spades', '5'),
  createCard('hearts', '3'),
];

const BOARD_CARDS: readonly Card[] = [
  createCard('spades', '4'),
  createCard('diamonds', '6'),
  createCard('clubs', '9'),
  createCard('spades', 'J'),
  createCard('diamonds', 'K'),
];

function createGameState(overrides: {
  cpuHand: readonly Card[];
  currentStreet: GameState['currentStreet'];
  boardCards?: readonly Card[];
}): GameState {
  return {
    playerHand: [createCard('clubs', '2'), createCard('clubs', '3')],
    cpuHand: overrides.cpuHand,
    boardCards: overrides.boardCards ?? BOARD_CARDS,
    pot: 20,
    playerStack: 490,
    cpuStack: 490,
    currentStreet: overrides.currentStreet,
    deckRemaining: 40,
    isRoundEnded: false,
  };
}

describe('cpuDecider showdown type guard', () => {
  it('should throw when called with showdown street', () => {
    // Given: showdownストリートのGameState
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'showdown',
    });

    // When / Then: showdown時にエラーをスローすること
    expect(() => decider(state)).toThrow();
  });

  it('should throw with descriptive error message for showdown', () => {
    // Given
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'showdown',
    });

    // When / Then
    expect(() => decider(state)).toThrow('showdown');
  });

  it('should not throw for preflop street', () => {
    // Given
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'preflop',
    });

    // When / Then
    expect(() => decider(state)).not.toThrow();
  });

  it('should not throw for flop street', () => {
    // Given
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'flop',
    });

    // When / Then
    expect(() => decider(state)).not.toThrow();
  });

  it('should not throw for turn street', () => {
    // Given
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'turn',
    });

    // When / Then
    expect(() => decider(state)).not.toThrow();
  });

  it('should not throw for river street', () => {
    // Given
    const options: CpuStrategyOptions = { aggressiveness: 0.5 };
    const decider = createCpuDecider(options, createFixedRng(0.5));
    const state = createGameState({
      cpuHand: MEDIUM_HAND,
      currentStreet: 'river',
    });

    // When / Then
    expect(() => decider(state)).not.toThrow();
  });
});
