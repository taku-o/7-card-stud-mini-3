import { describe, it, expect } from 'vitest';
import { createCpuDecider } from '../cpuStrategy';
import type { CpuStrategyOptions } from '../cpuStrategy';
import type { GameState, PlayerAction } from '../gameState';
import { createCard } from '../card';
import type { Card } from '../card';

// --- ヘルパー ---

function createFixedRng(value: number): () => number {
  return () => value;
}

const STRONG_HAND: readonly Card[] = [
  createCard('hearts', 'A'),
  createCard('hearts', 'K'),
  createCard('hearts', 'Q'),
  createCard('hearts', 'J'),
  createCard('hearts', '10'),
];

const WEAK_HAND: readonly Card[] = [
  createCard('hearts', '2'),
  createCard('diamonds', '5'),
  createCard('clubs', '7'),
  createCard('spades', '3'),
  createCard('hearts', '9'),
];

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

// --- テスト ---

describe('createCpuDecider', () => {
  describe('basic action', () => {
    it('should return a valid PlayerAction', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const decider = createCpuDecider(options, createFixedRng(0.5));
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'preflop',
      });

      // When
      const action = decider(state);

      // Then
      expect(['bet', 'call', 'fold']).toContain(action);
    });

    it('should return deterministic result with the same rng', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const decider1 = createCpuDecider(options, createFixedRng(0.3));
      const decider2 = createCpuDecider(options, createFixedRng(0.3));
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      const action1 = decider1(state);
      const action2 = decider2(state);

      // Then
      expect(action1).toBe(action2);
    });
  });

  describe('hand strength influence', () => {
    it('should bet more often with a strong hand than with a weak hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = (hand: readonly Card[]) =>
        createGameState({ cpuHand: hand, currentStreet: 'flop' });

      // When
      let strongBetCount = 0;
      let weakBetCount = 0;
      for (const v of rngValues) {
        const strongDecider = createCpuDecider(options, createFixedRng(v));
        if (strongDecider(state(STRONG_HAND)) === 'bet') {
          strongBetCount++;
        }
        const weakDecider = createCpuDecider(options, createFixedRng(v));
        if (weakDecider(state(WEAK_HAND)) === 'bet') {
          weakBetCount++;
        }
      }

      // Then
      expect(strongBetCount).toBeGreaterThan(weakBetCount);
    });

    it('should fold more often with a weak hand than with a strong hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = (hand: readonly Card[]) =>
        createGameState({ cpuHand: hand, currentStreet: 'flop' });

      // When
      let strongFoldCount = 0;
      let weakFoldCount = 0;
      for (const v of rngValues) {
        const strongDecider = createCpuDecider(options, createFixedRng(v));
        if (strongDecider(state(STRONG_HAND)) === 'fold') {
          strongFoldCount++;
        }
        const weakDecider = createCpuDecider(options, createFixedRng(v));
        if (weakDecider(state(WEAK_HAND)) === 'fold') {
          weakFoldCount++;
        }
      }

      // Then
      expect(weakFoldCount).toBeGreaterThan(strongFoldCount);
    });
  });

  describe('aggressiveness parameter', () => {
    it('should bet more often with high aggressiveness than low', () => {
      // Given
      const lowAggr: CpuStrategyOptions = { aggressiveness: 0.2 };
      const highAggr: CpuStrategyOptions = { aggressiveness: 0.8 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      let lowBetCount = 0;
      let highBetCount = 0;
      for (const v of rngValues) {
        const lowDecider = createCpuDecider(lowAggr, createFixedRng(v));
        if (lowDecider(state) === 'bet') {
          lowBetCount++;
        }
        const highDecider = createCpuDecider(highAggr, createFixedRng(v));
        if (highDecider(state) === 'bet') {
          highBetCount++;
        }
      }

      // Then
      expect(highBetCount).toBeGreaterThan(lowBetCount);
    });

    it('should fold more often with low aggressiveness than high', () => {
      // Given
      const lowAggr: CpuStrategyOptions = { aggressiveness: 0.2 };
      const highAggr: CpuStrategyOptions = { aggressiveness: 0.8 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: WEAK_HAND,
        currentStreet: 'flop',
      });

      // When
      let lowFoldCount = 0;
      let highFoldCount = 0;
      for (const v of rngValues) {
        const lowDecider = createCpuDecider(lowAggr, createFixedRng(v));
        if (lowDecider(state) === 'fold') {
          lowFoldCount++;
        }
        const highDecider = createCpuDecider(highAggr, createFixedRng(v));
        if (highDecider(state) === 'fold') {
          highFoldCount++;
        }
      }

      // Then
      expect(lowFoldCount).toBeGreaterThan(highFoldCount);
    });
  });

  describe('street consideration', () => {
    it('should fold weak hands more often on later streets than earlier streets', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);

      // When
      let preflopFoldCount = 0;
      let riverFoldCount = 0;
      for (const v of rngValues) {
        const preflopDecider = createCpuDecider(options, createFixedRng(v));
        const preflopState = createGameState({
          cpuHand: WEAK_HAND,
          currentStreet: 'preflop',
        });
        if (preflopDecider(preflopState) === 'fold') {
          preflopFoldCount++;
        }

        const riverDecider = createCpuDecider(options, createFixedRng(v));
        const riverState = createGameState({
          cpuHand: WEAK_HAND,
          currentStreet: 'river',
        });
        if (riverDecider(riverState) === 'fold') {
          riverFoldCount++;
        }
      }

      // Then
      expect(riverFoldCount).toBeGreaterThan(preflopFoldCount);
    });

    it('should produce different action distributions for preflop vs river with same hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);

      // When
      const preflopActions: PlayerAction[] = [];
      const riverActions: PlayerAction[] = [];
      for (const v of rngValues) {
        const preflopDecider = createCpuDecider(options, createFixedRng(v));
        preflopActions.push(
          preflopDecider(
            createGameState({
              cpuHand: MEDIUM_HAND,
              currentStreet: 'preflop',
            }),
          ),
        );

        const riverDecider = createCpuDecider(options, createFixedRng(v));
        riverActions.push(
          riverDecider(
            createGameState({
              cpuHand: MEDIUM_HAND,
              currentStreet: 'river',
            }),
          ),
        );
      }

      // Then
      const preflopBets = preflopActions.filter((a) => a === 'bet').length;
      const riverBets = riverActions.filter((a) => a === 'bet').length;
      expect(preflopBets).not.toBe(riverBets);
    });
  });

  describe('extreme behavior avoidance (req 3.5)', () => {
    it('should not always fold with a weak hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: WEAK_HAND,
        currentStreet: 'flop',
      });

      // When
      const actions: PlayerAction[] = [];
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        actions.push(decider(state));
      }

      // Then
      const nonFoldActions = actions.filter((a) => a !== 'fold');
      expect(nonFoldActions.length).toBeGreaterThan(0);
    });

    it('should not always bet with a strong hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: STRONG_HAND,
        currentStreet: 'flop',
      });

      // When
      const actions: PlayerAction[] = [];
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        actions.push(decider(state));
      }

      // Then
      const nonBetActions = actions.filter((a) => a !== 'bet');
      expect(nonBetActions.length).toBeGreaterThan(0);
    });

    it('should produce all three action types over 100 trials with medium hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      const actions: PlayerAction[] = [];
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        actions.push(decider(state));
      }

      // Then
      expect(actions).toContain('bet');
      expect(actions).toContain('call');
      expect(actions).toContain('fold');
    });

    it('should cap fold probability for weak hands (fold rate under 70%)', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: WEAK_HAND,
        currentStreet: 'river',
      });

      // When
      let foldCount = 0;
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        if (decider(state) === 'fold') {
          foldCount++;
        }
      }

      // Then
      expect(foldCount).toBeLessThanOrEqual(70);
    });
  });

  describe('CpuDecider type compatibility', () => {
    it('should conform to CpuDecider signature (state: GameState) => PlayerAction', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const decider = createCpuDecider(options, createFixedRng(0.5));

      // When
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'preflop',
      });

      // Then
      const action: PlayerAction = decider(state);
      expect(['bet', 'call', 'fold']).toContain(action);
    });
  });

  describe('aggressiveness validation', () => {
    it('should throw RangeError when aggressiveness is below 0', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: -0.1 };

      // When / Then
      expect(() => createCpuDecider(options, createFixedRng(0.5))).toThrow(
        RangeError,
      );
    });

    it('should throw RangeError when aggressiveness is above 1', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 1.1 };

      // When / Then
      expect(() => createCpuDecider(options, createFixedRng(0.5))).toThrow(
        RangeError,
      );
    });

    it('should accept boundary values 0 and 1', () => {
      // Given / When / Then
      expect(() =>
        createCpuDecider({ aggressiveness: 0 }, createFixedRng(0.5)),
      ).not.toThrow();
      expect(() =>
        createCpuDecider({ aggressiveness: 1 }, createFixedRng(0.5)),
      ).not.toThrow();
    });
  });

  describe('aggressiveness boundary behavior', () => {
    it('should fold more often with aggressiveness=0 and weak hand than aggressiveness=0.5', () => {
      // Given
      const minAggr: CpuStrategyOptions = { aggressiveness: 0 };
      const midAggr: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: WEAK_HAND,
        currentStreet: 'flop',
      });

      // When
      let minFoldCount = 0;
      let midFoldCount = 0;
      for (const v of rngValues) {
        const minDecider = createCpuDecider(minAggr, createFixedRng(v));
        if (minDecider(state) === 'fold') minFoldCount++;
        const midDecider = createCpuDecider(midAggr, createFixedRng(v));
        if (midDecider(state) === 'fold') midFoldCount++;
      }

      // Then
      expect(minFoldCount).toBeGreaterThan(midFoldCount);
    });

    it('should bet more often with aggressiveness=1 and strong hand than aggressiveness=0.5', () => {
      // Given
      const maxAggr: CpuStrategyOptions = { aggressiveness: 1 };
      const midAggr: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: STRONG_HAND,
        currentStreet: 'flop',
      });

      // When
      let maxBetCount = 0;
      let midBetCount = 0;
      for (const v of rngValues) {
        const maxDecider = createCpuDecider(maxAggr, createFixedRng(v));
        if (maxDecider(state) === 'bet') maxBetCount++;
        const midDecider = createCpuDecider(midAggr, createFixedRng(v));
        if (midDecider(state) === 'bet') midBetCount++;
      }

      // Then
      expect(maxBetCount).toBeGreaterThanOrEqual(midBetCount);
    });

    it('should still produce valid actions with aggressiveness=0', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      const actions: PlayerAction[] = [];
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        actions.push(decider(state));
      }

      // Then: all actions are valid
      for (const action of actions) {
        expect(['bet', 'call', 'fold']).toContain(action);
      }
    });

    it('should still produce valid actions with aggressiveness=1', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 1 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      const actions: PlayerAction[] = [];
      for (const v of rngValues) {
        const decider = createCpuDecider(options, createFixedRng(v));
        actions.push(decider(state));
      }

      // Then: all actions are valid
      for (const action of actions) {
        expect(['bet', 'call', 'fold']).toContain(action);
      }
    });
  });

  describe('turn street behavior', () => {
    it('should produce different action distributions for turn vs flop with same hand', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);

      // When
      const flopActions: PlayerAction[] = [];
      const turnActions: PlayerAction[] = [];
      for (const v of rngValues) {
        const flopDecider = createCpuDecider(options, createFixedRng(v));
        flopActions.push(
          flopDecider(
            createGameState({
              cpuHand: MEDIUM_HAND,
              currentStreet: 'flop',
            }),
          ),
        );

        const turnDecider = createCpuDecider(options, createFixedRng(v));
        turnActions.push(
          turnDecider(
            createGameState({
              cpuHand: MEDIUM_HAND,
              currentStreet: 'turn',
            }),
          ),
        );
      }

      // Then
      const flopBets = flopActions.filter((a) => a === 'bet').length;
      const turnBets = turnActions.filter((a) => a === 'bet').length;
      expect(flopBets).not.toBe(turnBets);
    });

    it('should fold weak hands more often on turn than on flop', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const rngValues = Array.from({ length: 100 }, (_, i) => i / 100);

      // When
      let flopFoldCount = 0;
      let turnFoldCount = 0;
      for (const v of rngValues) {
        const flopDecider = createCpuDecider(options, createFixedRng(v));
        const flopState = createGameState({
          cpuHand: WEAK_HAND,
          currentStreet: 'flop',
        });
        if (flopDecider(flopState) === 'fold') flopFoldCount++;

        const turnDecider = createCpuDecider(options, createFixedRng(v));
        const turnState = createGameState({
          cpuHand: WEAK_HAND,
          currentStreet: 'turn',
        });
        if (turnDecider(turnState) === 'fold') turnFoldCount++;
      }

      // Then
      expect(turnFoldCount).toBeGreaterThan(flopFoldCount);
    });
  });

  describe('rng injection', () => {
    it('should produce different results with different rng values', () => {
      // Given
      const options: CpuStrategyOptions = { aggressiveness: 0.5 };
      const state = createGameState({
        cpuHand: MEDIUM_HAND,
        currentStreet: 'flop',
      });

      // When
      const results = new Set<PlayerAction>();
      for (let i = 0; i < 100; i++) {
        const decider = createCpuDecider(options, createFixedRng(i / 100));
        results.add(decider(state));
      }

      // Then
      expect(results.size).toBeGreaterThan(1);
    });
  });
});
