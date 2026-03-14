import { describe, it, expect } from 'vitest';
import {
  PLAYER_FOLDED,
  CPU_FOLDED,
  isPlayerWin,
} from '../gameState';
import type {
  Street,
  PlayerAction,
  RoundResult,
  GameState,
} from '../gameState';

describe('gameState types', () => {
  describe('Street', () => {
    it('should accept valid street values', () => {
      // Given / When
      const streets: Street[] = [
        'preflop',
        'flop',
        'turn',
        'river',
        'showdown',
      ];

      // Then
      expect(streets).toHaveLength(5);
    });
  });

  describe('PlayerAction', () => {
    it('should accept valid player action values', () => {
      // Given / When
      const actions: PlayerAction[] = ['bet', 'call', 'fold'];

      // Then
      expect(actions).toHaveLength(3);
    });
  });

  describe('RoundResult', () => {
    it('should represent a player win result', () => {
      // Given / When
      const result: RoundResult = {
        winner: 'player',
        handDescription: 'Full House',
        chipDelta: 100,
      };

      // Then
      expect(result.winner).toBe('player');
      expect(result.handDescription).toBe('Full House');
      expect(result.chipDelta).toBe(100);
    });

    it('should represent a cpu win result', () => {
      // Given / When
      const result: RoundResult = {
        winner: 'cpu',
        handDescription: 'Flush',
        chipDelta: -50,
      };

      // Then
      expect(result.winner).toBe('cpu');
      expect(result.chipDelta).toBe(-50);
    });

    it('should represent a fold result', () => {
      // Given / When
      const result: RoundResult = {
        winner: 'fold',
        handDescription: '',
        chipDelta: -10,
      };

      // Then
      expect(result.winner).toBe('fold');
    });
  });

  describe('fold description constants', () => {
    it('should use consistent fold description strings', () => {
      expect(PLAYER_FOLDED).toBe('Player folded');
      expect(CPU_FOLDED).toBe('CPU folded');
    });
  });

  describe('isPlayerWin', () => {
    it('should return true when winner is player', () => {
      const result: RoundResult = {
        winner: 'player',
        handDescription: 'Full House',
        chipDelta: 100,
      };
      expect(isPlayerWin(result)).toBe(true);
    });

    it('should return true when CPU folded', () => {
      const result: RoundResult = {
        winner: 'fold',
        handDescription: CPU_FOLDED,
        chipDelta: 20,
      };
      expect(isPlayerWin(result)).toBe(true);
    });

    it('should return false when player folded', () => {
      const result: RoundResult = {
        winner: 'fold',
        handDescription: PLAYER_FOLDED,
        chipDelta: 20,
      };
      expect(isPlayerWin(result)).toBe(false);
    });

    it('should return false when CPU wins', () => {
      const result: RoundResult = {
        winner: 'cpu',
        handDescription: 'Flush',
        chipDelta: 50,
      };
      expect(isPlayerWin(result)).toBe(false);
    });
  });

  describe('GameState', () => {
    it('should hold the initial game state after deal', () => {
      // Given
      const playerHand = [
        { suit: 'hearts' as const, rank: 'A' as const },
        { suit: 'spades' as const, rank: 'K' as const },
      ] as const;
      const cpuHand = [
        { suit: 'clubs' as const, rank: '2' as const },
        { suit: 'diamonds' as const, rank: '3' as const },
        { suit: 'hearts' as const, rank: '4' as const },
        { suit: 'spades' as const, rank: '5' as const },
        { suit: 'clubs' as const, rank: '6' as const },
      ] as const;
      const boardCards = [
        { suit: 'diamonds' as const, rank: '7' as const },
        { suit: 'hearts' as const, rank: '8' as const },
        { suit: 'spades' as const, rank: '9' as const },
        { suit: 'clubs' as const, rank: '10' as const },
        { suit: 'diamonds' as const, rank: 'J' as const },
      ] as const;

      // When
      const state: GameState = {
        playerHand,
        cpuHand,
        boardCards,
        pot: 20,
        playerStack: 490,
        cpuStack: 490,
        currentStreet: 'preflop',
        deckRemaining: 40,
        isRoundEnded: false,
      };

      // Then
      expect(state.playerHand).toHaveLength(2);
      expect(state.cpuHand).toHaveLength(5);
      expect(state.boardCards).toHaveLength(5);
      expect(state.pot).toBe(20);
      expect(state.playerStack).toBe(490);
      expect(state.cpuStack).toBe(490);
      expect(state.currentStreet).toBe('preflop');
      expect(state.deckRemaining).toBe(40);
      expect(state.isRoundEnded).toBe(false);
      expect(state.roundResult).toBeUndefined();
    });

    it('should hold the state with a round result when round ends', () => {
      // Given
      const roundResult: RoundResult = {
        winner: 'player',
        handDescription: 'Two Pair',
        chipDelta: 40,
      };

      // When
      const state: GameState = {
        playerHand: [
          { suit: 'hearts', rank: 'A' },
          { suit: 'spades', rank: 'A' },
        ],
        cpuHand: [
          { suit: 'clubs', rank: '2' },
          { suit: 'diamonds', rank: '3' },
          { suit: 'hearts', rank: '4' },
          { suit: 'spades', rank: '5' },
          { suit: 'clubs', rank: '6' },
        ],
        boardCards: [
          { suit: 'diamonds', rank: '7' },
          { suit: 'hearts', rank: '8' },
          { suit: 'spades', rank: '9' },
          { suit: 'clubs', rank: '10' },
          { suit: 'diamonds', rank: 'J' },
        ],
        pot: 0,
        playerStack: 540,
        cpuStack: 460,
        currentStreet: 'showdown',
        deckRemaining: 40,
        roundResult,
        isRoundEnded: true,
      };

      // Then
      expect(state.isRoundEnded).toBe(true);
      expect(state.roundResult).toBeDefined();
      expect(state.roundResult?.winner).toBe('player');
      expect(state.currentStreet).toBe('showdown');
    });
  });
});
