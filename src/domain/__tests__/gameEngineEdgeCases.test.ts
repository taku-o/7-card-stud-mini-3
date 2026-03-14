import { describe, it, expect } from 'vitest';
import {
  startRound,
  applyPlayerAction,
} from '../gameEngine';
import type {
  EngineConfig,
  CpuDecider,
  ResultRecorder,
} from '../gameEngine';
import type { RoundConfig } from '../deal';

function createSequentialRng(): () => number {
  let count = 0;
  return () => {
    count = (count + 1) % 17;
    return count / 17;
  };
}

const DEFAULT_ROUND_CONFIG: RoundConfig = {
  initialPlayerStack: 500,
  initialCpuStack: 500,
  anteBet: 10,
};

function createConfig(overrides: {
  cpuDecider?: CpuDecider;
  resultRecorder?: ResultRecorder;
  roundConfig?: RoundConfig;
  rng?: () => number;
}): EngineConfig {
  return {
    roundConfig: overrides.roundConfig ?? DEFAULT_ROUND_CONFIG,
    rng: overrides.rng ?? createSequentialRng(),
    cpuDecider: overrides.cpuDecider ?? (() => 'call'),
    resultRecorder: overrides.resultRecorder ?? (() => {}),
  };
}

describe('applyPlayerAction error handling', () => {
  it('should throw when applied to an ended round', () => {
    // Given
    const config = createConfig({});
    const state = startRound(config);
    const { state: endedState } = applyPlayerAction(state, 'fold', config);

    // When / Then
    expect(() => applyPlayerAction(endedState, 'bet', config)).toThrow(
      'Cannot apply action: round has already ended',
    );
  });

  it('should throw when applied to a showdown state', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    let current = startRound(config);
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    const { state: showdownState } = applyPlayerAction(
      current,
      'bet',
      config,
    );

    // When / Then
    expect(() => applyPlayerAction(showdownState, 'bet', config)).toThrow(
      'Cannot apply action: round has already ended',
    );
  });
});

describe('fold result details', () => {
  it('should set handDescription to "Player folded" on player fold', () => {
    // Given
    const config = createConfig({});
    const state = startRound(config);

    // When
    const { state: foldedState } = applyPlayerAction(state, 'fold', config);

    // Then
    expect(foldedState.roundResult!.handDescription).toBe('Player folded');
  });

  it('should set chipDelta to current pot on player fold', () => {
    // Given
    const config = createConfig({});
    const state = startRound(config);

    // When
    const { state: foldedState } = applyPlayerAction(state, 'fold', config);

    // Then
    expect(foldedState.roundResult!.chipDelta).toBe(state.pot);
  });

  it('should set handDescription to "CPU folded" on CPU fold', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'fold' });
    const state = startRound(config);

    // When
    const { state: foldedState } = applyPlayerAction(state, 'bet', config);

    // Then
    expect(foldedState.roundResult!.handDescription).toBe('CPU folded');
  });

  it('should set chipDelta to pot including player bet on CPU fold', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'fold' });
    const state = startRound(config);
    const expectedPot = state.pot + DEFAULT_ROUND_CONFIG.anteBet;

    // When
    const { state: foldedState } = applyPlayerAction(state, 'bet', config);

    // Then
    expect(foldedState.roundResult!.chipDelta).toBe(expectedPot);
  });
});

describe('CPU bet action', () => {
  it('should treat CPU bet the same as call for pot update', () => {
    // Given
    const configBet = createConfig({ cpuDecider: () => 'bet' });
    const configCall = createConfig({ cpuDecider: () => 'call' });
    const stateBet = startRound(configBet);
    const stateCall = startRound(configCall);

    // When
    const resultBet = applyPlayerAction(stateBet, 'bet', configBet);
    const resultCall = applyPlayerAction(stateCall, 'bet', configCall);

    // Then
    expect(resultBet.state.pot).toBe(resultCall.state.pot);
    expect(resultBet.state.cpuStack).toBe(resultCall.state.cpuStack);
  });

  it('should return cpuAction as bet when CPU decides bet', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'bet' });
    const state = startRound(config);

    // When
    const result = applyPlayerAction(state, 'bet', config);

    // Then
    expect(result.cpuAction).toBe('bet');
  });
});

describe('player call + CPU fold', () => {
  it('should end the round when CPU folds after player call', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'fold' });
    const state = startRound(config);

    // When
    const result = applyPlayerAction(state, 'call', config);

    // Then
    expect(result.state.isRoundEnded).toBe(true);
    expect(result.state.roundResult!.winner).toBe('fold');
    expect(result.cpuAction).toBe('fold');
  });
});

describe('card preservation through actions', () => {
  it('should not change playerHand after bet action', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const state = startRound(config);

    // When
    const result = applyPlayerAction(state, 'bet', config);

    // Then
    expect(result.state.playerHand).toEqual(state.playerHand);
  });

  it('should not change cpuHand after bet action', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const state = startRound(config);

    // When
    const result = applyPlayerAction(state, 'bet', config);

    // Then
    expect(result.state.cpuHand).toEqual(state.cpuHand);
  });

  it('should not change boardCards after bet action', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const state = startRound(config);

    // When
    const result = applyPlayerAction(state, 'bet', config);

    // Then
    expect(result.state.boardCards).toEqual(state.boardCards);
  });

  it('should preserve all cards through full game to showdown', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const initial = startRound(config);

    // When
    let current = initial;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    const { state: final } = applyPlayerAction(current, 'bet', config);

    // Then
    expect(final.playerHand).toEqual(initial.playerHand);
    expect(final.cpuHand).toEqual(initial.cpuHand);
    expect(final.boardCards).toEqual(initial.boardCards);
  });
});

describe('full game chip total preservation', () => {
  it('should preserve chip total through all streets to showdown', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const initial = startRound(config);
    const totalInitial =
      initial.playerStack + initial.cpuStack + initial.pot;

    // When
    let current = initial;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    const { state: final } = applyPlayerAction(current, 'bet', config);

    // Then
    const totalFinal = final.playerStack + final.cpuStack + final.pot;
    expect(totalFinal).toBe(totalInitial);
  });

  it('should preserve chip total with mixed actions (call and bet)', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const initial = startRound(config);
    const totalInitial =
      initial.playerStack + initial.cpuStack + initial.pot;

    // When
    let current = initial;
    current = applyPlayerAction(current, 'call', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'call', config).state;
    const { state: final } = applyPlayerAction(current, 'bet', config);

    // Then
    const totalFinal = final.playerStack + final.cpuStack + final.pot;
    expect(totalFinal).toBe(totalInitial);
  });
});

describe('showdown chipDelta', () => {
  it('should set chipDelta to pot accumulated through all streets', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const initial = startRound(config);

    // When
    let current = initial;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    current = applyPlayerAction(current, 'bet', config).state;
    const { state: final } = applyPlayerAction(current, 'bet', config);

    // Then
    const expectedPot =
      initial.pot + DEFAULT_ROUND_CONFIG.anteBet * 2 * 4;
    expect(final.roundResult!.chipDelta).toBe(expectedPot);
  });
});
