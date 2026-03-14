import { describe, it, expect, vi } from 'vitest';
import {
  startRound,
  applyPlayerAction,
  getAvailableActions,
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

describe('startRound', () => {
  it('should deal 2 cards to the player', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.playerHand).toHaveLength(2);
  });

  it('should deal 5 cards to the CPU', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.cpuHand).toHaveLength(5);
  });

  it('should deal 5 board cards', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.boardCards).toHaveLength(5);
  });

  it('should set the initial pot to double the ante', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.pot).toBe(20);
  });

  it('should deduct ante from both stacks', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.playerStack).toBe(490);
    expect(state.cpuStack).toBe(490);
  });

  it('should set current street to preflop', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.currentStreet).toBe('preflop');
  });

  it('should set isRoundEnded to false', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.isRoundEnded).toBe(false);
  });

  it('should not set roundResult', () => {
    // Given
    const config = createConfig({});

    // When
    const state = startRound(config);

    // Then
    expect(state.roundResult).toBeUndefined();
  });

  it('should preserve chip total (player + cpu + pot = initial total)', () => {
    // Given
    const config = createConfig({});
    const totalInitial =
      DEFAULT_ROUND_CONFIG.initialPlayerStack +
      DEFAULT_ROUND_CONFIG.initialCpuStack;

    // When
    const state = startRound(config);

    // Then
    const totalAfter = state.playerStack + state.cpuStack + state.pot;
    expect(totalAfter).toBe(totalInitial);
  });

  it('should produce deterministic results with the same rng', () => {
    // Given
    const config1 = createConfig({ rng: createSequentialRng() });
    const config2 = createConfig({ rng: createSequentialRng() });

    // When
    const state1 = startRound(config1);
    const state2 = startRound(config2);

    // Then
    expect(state1.playerHand).toEqual(state2.playerHand);
    expect(state1.cpuHand).toEqual(state2.cpuHand);
    expect(state1.boardCards).toEqual(state2.boardCards);
  });
});

describe('applyPlayerAction', () => {
  describe('bet', () => {
    it('should decrease player stack by bet amount', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.state.playerStack).toBe(
        state.playerStack - DEFAULT_ROUND_CONFIG.anteBet,
      );
    });

    it('should increase pot by bet amount', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      // Player bets anteBet, CPU calls anteBet
      expect(result.state.pot).toBeGreaterThan(state.pot);
    });
  });

  describe('call', () => {
    it('should decrease player stack by call amount', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'call', config);

      // Then
      expect(result.state.playerStack).toBeLessThan(state.playerStack);
    });

    it('should increase pot by call amount', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'call', config);

      // Then
      expect(result.state.pot).toBeGreaterThan(state.pot);
    });
  });

  describe('player fold', () => {
    it('should end the round immediately', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'fold', config);

      // Then
      expect(result.state.isRoundEnded).toBe(true);
    });

    it('should set roundResult with fold as winner', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'fold', config);

      // Then
      expect(result.state.roundResult).toBeDefined();
      expect(result.state.roundResult!.winner).toBe('fold');
    });

    it('should not trigger CPU action', () => {
      // Given
      const cpuDecider = vi.fn<CpuDecider>(() => 'call');
      const config = createConfig({ cpuDecider });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'fold', config);

      // Then
      expect(cpuDecider).not.toHaveBeenCalled();
      expect(result.cpuAction).toBeUndefined();
    });

    it('should call resultRecorder', () => {
      // Given
      const resultRecorder = vi.fn<ResultRecorder>();
      const config = createConfig({ resultRecorder });
      const state = startRound(config);

      // When
      applyPlayerAction(state, 'fold', config);

      // Then
      expect(resultRecorder).toHaveBeenCalledOnce();
    });
  });

  describe('CPU fold', () => {
    it('should end the round immediately when CPU folds', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'fold' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.state.isRoundEnded).toBe(true);
    });

    it('should set roundResult with fold as winner when CPU folds', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'fold' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.state.roundResult).toBeDefined();
      expect(result.state.roundResult!.winner).toBe('fold');
    });

    it('should return cpuAction as fold', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'fold' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.cpuAction).toBe('fold');
    });

    it('should call resultRecorder when CPU folds', () => {
      // Given
      const resultRecorder = vi.fn<ResultRecorder>();
      const config = createConfig({
        cpuDecider: () => 'fold',
        resultRecorder,
      });
      const state = startRound(config);

      // When
      applyPlayerAction(state, 'bet', config);

      // Then
      expect(resultRecorder).toHaveBeenCalledOnce();
    });
  });

  describe('street progression', () => {
    it('should advance from preflop to flop after both players act', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.state.currentStreet).toBe('flop');
    });

    it('should advance through all streets in order', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      let state = startRound(config);

      // When: preflop → flop
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      expect(afterPreflop.state.currentStreet).toBe('flop');

      // When: flop → turn
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      expect(afterFlop.state.currentStreet).toBe('turn');

      // When: turn → river
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      expect(afterTurn.state.currentStreet).toBe('river');
    });

    it('should return CPU action after player action', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      expect(result.cpuAction).toBe('call');
    });
  });

  describe('pot and stack updates', () => {
    it('should preserve chip total after bet-call exchange', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);
      const totalBefore =
        state.playerStack + state.cpuStack + state.pot;

      // When
      const result = applyPlayerAction(state, 'bet', config);

      // Then
      const totalAfter =
        result.state.playerStack +
        result.state.cpuStack +
        result.state.pot;
      expect(totalAfter).toBe(totalBefore);
    });

    it('should preserve chip total after call-call exchange', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);
      const totalBefore =
        state.playerStack + state.cpuStack + state.pot;

      // When
      const result = applyPlayerAction(state, 'call', config);

      // Then
      const totalAfter =
        result.state.playerStack +
        result.state.cpuStack +
        result.state.pot;
      expect(totalAfter).toBe(totalBefore);
    });

    it('should preserve chip total after fold', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);
      const totalBefore =
        state.playerStack + state.cpuStack + state.pot;

      // When
      const result = applyPlayerAction(state, 'fold', config);

      // Then
      const totalAfter =
        result.state.playerStack +
        result.state.cpuStack +
        result.state.pot;
      expect(totalAfter).toBe(totalBefore);
    });
  });

  describe('showdown', () => {
    it('should end the round after river actions', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      const afterRiver = applyPlayerAction(
        afterTurn.state,
        'bet',
        config,
      );

      // Then
      expect(afterRiver.state.isRoundEnded).toBe(true);
      expect(afterRiver.state.currentStreet).toBe('showdown');
    });

    it('should determine a winner at showdown', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      const afterRiver = applyPlayerAction(
        afterTurn.state,
        'bet',
        config,
      );

      // Then
      expect(afterRiver.state.roundResult).toBeDefined();
      expect(['player', 'cpu']).toContain(
        afterRiver.state.roundResult!.winner,
      );
    });

    it('should include hand description in round result', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      const afterRiver = applyPlayerAction(
        afterTurn.state,
        'bet',
        config,
      );

      // Then
      expect(afterRiver.state.roundResult!.handDescription).toBeTruthy();
    });

    it('should include chipDelta in round result', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      const afterRiver = applyPlayerAction(
        afterTurn.state,
        'bet',
        config,
      );

      // Then
      expect(
        typeof afterRiver.state.roundResult!.chipDelta,
      ).toBe('number');
      expect(afterRiver.state.roundResult!.chipDelta).toBeGreaterThan(0);
    });

    it('should call resultRecorder at showdown', () => {
      // Given
      const resultRecorder = vi.fn<ResultRecorder>();
      const config = createConfig({
        cpuDecider: () => 'call',
        resultRecorder,
      });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      applyPlayerAction(afterTurn.state, 'bet', config);

      // Then
      expect(resultRecorder).toHaveBeenCalledOnce();
    });

    it('should pass RoundResult to resultRecorder', () => {
      // Given
      const resultRecorder = vi.fn<ResultRecorder>();
      const config = createConfig({
        cpuDecider: () => 'call',
        resultRecorder,
      });
      let state = startRound(config);

      // When: progress through all streets
      const afterPreflop = applyPlayerAction(state, 'bet', config);
      const afterFlop = applyPlayerAction(
        afterPreflop.state,
        'bet',
        config,
      );
      const afterTurn = applyPlayerAction(
        afterFlop.state,
        'bet',
        config,
      );
      applyPlayerAction(afterTurn.state, 'bet', config);

      // Then
      const recorded = resultRecorder.mock.calls[0][0];
      expect(recorded).toHaveProperty('winner');
      expect(recorded).toHaveProperty('handDescription');
      expect(recorded).toHaveProperty('chipDelta');
    });
  });

  describe('immutability', () => {
    it('should not mutate the input state', () => {
      // Given
      const config = createConfig({ cpuDecider: () => 'call' });
      const state = startRound(config);
      const originalPot = state.pot;
      const originalPlayerStack = state.playerStack;
      const originalStreet = state.currentStreet;

      // When
      applyPlayerAction(state, 'bet', config);

      // Then
      expect(state.pot).toBe(originalPot);
      expect(state.playerStack).toBe(originalPlayerStack);
      expect(state.currentStreet).toBe(originalStreet);
    });
  });
});

describe('getAvailableActions', () => {
  it('should return actions when round is in progress', () => {
    // Given
    const config = createConfig({});
    const state = startRound(config);

    // When
    const actions = getAvailableActions(state);

    // Then
    expect(actions.length).toBeGreaterThan(0);
  });

  it('should include bet, call, and fold during a street', () => {
    // Given
    const config = createConfig({});
    const state = startRound(config);

    // When
    const actions = getAvailableActions(state);

    // Then
    expect(actions).toContain('bet');
    expect(actions).toContain('call');
    expect(actions).toContain('fold');
  });

  it('should return empty array when round has ended', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    const state = startRound(config);
    const result = applyPlayerAction(state, 'fold', config);

    // When
    const actions = getAvailableActions(result.state);

    // Then
    expect(actions).toEqual([]);
  });

  it('should return empty array at showdown', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });
    let state = startRound(config);
    const afterPreflop = applyPlayerAction(state, 'bet', config);
    const afterFlop = applyPlayerAction(
      afterPreflop.state,
      'bet',
      config,
    );
    const afterTurn = applyPlayerAction(
      afterFlop.state,
      'bet',
      config,
    );
    const afterRiver = applyPlayerAction(
      afterTurn.state,
      'bet',
      config,
    );

    // When
    const actions = getAvailableActions(afterRiver.state);

    // Then
    expect(actions).toEqual([]);
  });
});
