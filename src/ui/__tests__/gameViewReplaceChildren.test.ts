// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createGameView } from '../gameView';
import type { GameState, RoundResult } from '../../domain/gameState';
import type { Stats } from '../../domain/statsTracker';
import { createCard } from '../../domain/card';

type ViewCallbacks = {
  readonly onBet: () => void;
  readonly onCall: () => void;
  readonly onFold: () => void;
  readonly onNextRound: () => void;
  readonly onNewGame: () => void;
};

function createCallbacks(): ViewCallbacks {
  return {
    onBet: vi.fn(),
    onCall: vi.fn(),
    onFold: vi.fn(),
    onNextRound: vi.fn(),
    onNewGame: vi.fn(),
  };
}

function createTestGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    playerHand: [createCard('hearts', 'A'), createCard('spades', 'K')],
    cpuHand: [
      createCard('diamonds', '2'),
      createCard('clubs', '3'),
      createCard('hearts', '4'),
      createCard('spades', '5'),
      createCard('diamonds', '6'),
    ],
    boardCards: [
      createCard('clubs', '7'),
      createCard('hearts', '8'),
      createCard('spades', '9'),
      createCard('diamonds', '10'),
      createCard('clubs', 'J'),
    ],
    pot: 20,
    playerStack: 490,
    cpuStack: 490,
    currentStreet: 'preflop',
    deckRemaining: 30,
    isRoundEnded: false,
    ...overrides,
  };
}

function createTestStats(overrides: Partial<Stats> = {}): Stats {
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: 0,
    ...overrides,
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('GameView uses replaceChildren instead of innerHTML', () => {
  it('should not use innerHTML to clear elements in update', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();

    // When: update the view, spy on innerHTML setter
    const cpuArea = container.querySelector('.cpu-area') as HTMLElement;
    const innerHTMLSetter = vi.spyOn(cpuArea, 'innerHTML', 'set');
    view.update(state, stats);

    // Then: innerHTML should not be set to empty string
    const emptyStringCalls = innerHTMLSetter.mock.calls.filter(
      (call) => call[0] === '',
    );
    expect(emptyStringCalls).toHaveLength(0);
  });

  it('should correctly clear and rebuild cpu area on update', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then: cpu area should have content
    const cpuArea = container.querySelector('.cpu-area') as HTMLElement;
    expect(cpuArea.children.length).toBeGreaterThan(0);
  });

  it('should correctly clear and rebuild board area on update', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then: board area should have content
    const boardArea = container.querySelector('.board-area') as HTMLElement;
    expect(boardArea.children.length).toBeGreaterThan(0);
  });

  it('should correctly clear and rebuild player area on update', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then: player area should have content
    const playerArea = container.querySelector('.player-area') as HTMLElement;
    expect(playerArea.children.length).toBeGreaterThan(0);
  });

  it('should correctly clear and rebuild info area on update', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState({ pot: 100, playerStack: 400, cpuStack: 500 });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then: info area should display updated values
    const infoArea = container.querySelector('.info-area') as HTMLElement;
    expect(infoArea.textContent).toContain('100');
    expect(infoArea.textContent).toContain('400');
    expect(infoArea.textContent).toContain('500');
  });

  it('should correctly clear and rebuild message area in showCpuThinking', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);

    // When
    view.showCpuThinking();

    // Then
    const indicator = container.querySelector('.cpu-thinking');
    expect(indicator).not.toBeNull();
    expect(indicator!.textContent).toContain('CPU thinking');
  });

  it('should correctly clear and rebuild message area in showCpuAction', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);

    // When
    view.showCpuAction('call');

    // Then
    const actionEl = container.querySelector('.cpu-action');
    expect(actionEl).not.toBeNull();
    expect(actionEl!.textContent?.toLowerCase()).toContain('call');
  });

  it('should correctly clear and rebuild message area in showRoundResult', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'player',
      handDescription: 'Full House',
      chipDelta: 80,
    };

    // When
    view.showRoundResult(result);

    // Then
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent).toContain('Full House');
  });

  it('should not have stale children after consecutive updates', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const stats = createTestStats();

    // When: update twice with different states
    const state1 = createTestGameState({ pot: 20 });
    view.update(state1, stats);
    const state2 = createTestGameState({ pot: 100 });
    view.update(state2, stats);

    // Then: info area should only contain the latest values
    const infoArea = container.querySelector('.info-area') as HTMLElement;
    const potElements = infoArea.querySelectorAll('.pot');
    expect(potElements).toHaveLength(1);
    expect(potElements[0].textContent).toContain('100');
  });
});

describe('GameView showRoundResult with draw', () => {
  it('should display draw result message', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'draw',
      handDescription: 'Two Pair',
      chipDelta: 40,
    };

    // When
    view.showRoundResult(result);

    // Then: draw結果が表示される
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent).toContain('Two Pair');
    expect(resultEl!.textContent).toContain('40');
  });

  it('should display draw label instead of player/cpu wins', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'draw',
      handDescription: 'One Pair',
      chipDelta: 60,
    };

    // When
    view.showRoundResult(result);

    // Then: 'Draw'の表記を含み、'Player wins'/'CPU wins'は含まない
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    const text = resultEl!.textContent!.toLowerCase();
    expect(text).toContain('draw');
    expect(text).not.toContain('player wins');
    expect(text).not.toContain('cpu wins');
  });
});
