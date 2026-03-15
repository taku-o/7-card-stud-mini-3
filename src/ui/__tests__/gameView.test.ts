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

describe('createGameView', () => {
  it('should return a GameView object with mount and update methods', () => {
    // Given
    const callbacks = createCallbacks();

    // When
    const view = createGameView(callbacks);

    // Then
    expect(typeof view.mount).toBe('function');
    expect(typeof view.update).toBe('function');
    expect(typeof view.showCpuThinking).toBe('function');
    expect(typeof view.showCpuAction).toBe('function');
    expect(typeof view.showRoundResult).toBe('function');
  });
});

describe('GameView.mount', () => {
  it('should append DOM elements to the container', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');

    // When
    view.mount(container);

    // Then
    expect(container.children.length).toBeGreaterThan(0);
  });

  it('should display a reload notice explaining data loss on reload', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');

    // When
    view.mount(container);

    // Then
    const notice = container.querySelector('.reload-notice');
    expect(notice).not.toBeNull();
    expect(notice!.textContent).toContain('リロード');
  });
});

describe('GameView.update', () => {
  it('should display the pot amount', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState({ pot: 100 });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent).toContain('100');
  });

  it('should display the player stack', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState({ playerStack: 450 });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent).toContain('450');
  });

  it('should display the CPU stack', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState({ cpuStack: 350 });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent).toContain('350');
  });

  it('should display the current street', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState({ currentStreet: 'flop' });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent?.toLowerCase()).toContain('flop');
  });

  it('should display statistics when games have been played', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats({
      gamesPlayed: 10,
      wins: 6,
      losses: 4,
      winRate: 0.6,
    });

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent).toContain('10');
    expect(container.textContent).toContain('6');
    expect(container.textContent).toContain('4');
  });

  it('should render statistics inside a stats-panel element', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats({
      gamesPlayed: 5,
      wins: 3,
      losses: 2,
      winRate: 0.6,
    });

    // When
    view.update(state, stats);

    // Then
    const statsPanel = container.querySelector('.stats-panel');
    expect(statsPanel).not.toBeNull();
    expect(statsPanel!.textContent).toContain('5');
    expect(statsPanel!.textContent).toContain('3');
    expect(statsPanel!.textContent).toContain('2');
  });

  it('should display win rate percentage in stats panel', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats({
      gamesPlayed: 10,
      wins: 6,
      losses: 4,
      winRate: 0.6,
    });

    // When
    view.update(state, stats);

    // Then
    const statsPanel = container.querySelector('.stats-panel');
    expect(statsPanel).not.toBeNull();
    expect(statsPanel!.textContent).toContain('60%');
  });

  it('should not render stats-panel when no games have been played', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats({ gamesPlayed: 0 });

    // When
    view.update(state, stats);

    // Then
    const statsPanel = container.querySelector('.stats-panel');
    expect(statsPanel).toBeNull();
  });

  it('should display player hand cards', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    view.mount(container);
    const state = createTestGameState({
      playerHand: [createCard('hearts', 'A'), createCard('spades', 'K')],
    });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    expect(container.textContent).toContain('A');
    expect(container.textContent).toContain('K');
  });
});

describe('GameView action buttons', () => {
  it('should trigger onBet callback when bet button is clicked', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();
    view.update(state, stats);

    // When
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    betButton.click();

    // Then
    expect(callbacks.onBet).toHaveBeenCalledOnce();
  });

  it('should trigger onCall callback when call button is clicked', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();
    view.update(state, stats);

    // When
    const callButton = container.querySelector('[data-action="call"]') as HTMLButtonElement;
    callButton.click();

    // Then
    expect(callbacks.onCall).toHaveBeenCalledOnce();
  });

  it('should trigger onFold callback when fold button is clicked', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();
    view.update(state, stats);

    // When
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    foldButton.click();

    // Then
    expect(callbacks.onFold).toHaveBeenCalledOnce();
  });

  it('should disable action buttons when round has ended', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState({
      isRoundEnded: true,
      roundResult: {
        winner: 'player',
        handDescription: 'One Pair',
        chipDelta: 40,
      },
    });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    const callButton = container.querySelector('[data-action="call"]') as HTMLButtonElement;
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    expect(betButton.disabled).toBe(true);
    expect(callButton.disabled).toBe(true);
    expect(foldButton.disabled).toBe(true);
  });

  it('should show next round button when round has ended', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState({
      isRoundEnded: true,
      roundResult: {
        winner: 'player',
        handDescription: 'One Pair',
        chipDelta: 40,
      },
    });
    const stats = createTestStats();

    // When
    view.update(state, stats);

    // Then
    const nextRoundButton = container.querySelector('[data-action="next-round"]') as HTMLButtonElement;
    expect(nextRoundButton).not.toBeNull();
    expect(nextRoundButton.disabled).toBe(false);
  });

  it('should trigger onNextRound callback when next round button is clicked', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState({
      isRoundEnded: true,
      roundResult: {
        winner: 'player',
        handDescription: 'One Pair',
        chipDelta: 40,
      },
    });
    const stats = createTestStats();
    view.update(state, stats);

    // When
    const nextRoundButton = container.querySelector('[data-action="next-round"]') as HTMLButtonElement;
    nextRoundButton.click();

    // Then
    expect(callbacks.onNextRound).toHaveBeenCalledOnce();
  });
});

describe('GameView.showCpuThinking', () => {
  it('should display a thinking indicator', () => {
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
  });

  it('should disable all action buttons during CPU thinking', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const state = createTestGameState();
    const stats = createTestStats();
    view.update(state, stats);

    // When
    view.showCpuThinking();

    // Then
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    const callButton = container.querySelector('[data-action="call"]') as HTMLButtonElement;
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    expect(betButton.disabled).toBe(true);
    expect(callButton.disabled).toBe(true);
    expect(foldButton.disabled).toBe(true);
  });
});

describe('GameView.showCpuAction', () => {
  it('should display the CPU action text for call', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);

    // When
    view.showCpuAction('call');

    // Then
    expect(container.textContent?.toLowerCase()).toContain('call');
  });

  it('should display the CPU action text for bet', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);

    // When
    view.showCpuAction('bet');

    // Then
    expect(container.textContent?.toLowerCase()).toContain('bet');
  });

  it('should display the CPU action text for fold', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);

    // When
    view.showCpuAction('fold');

    // Then
    expect(container.textContent?.toLowerCase()).toContain('fold');
  });
});

describe('GameView.showRoundResult', () => {
  it('should display the winner when player wins', () => {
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
    expect(container.textContent).toContain('Full House');
  });

  it('should display the chip delta', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'cpu',
      handDescription: 'Straight',
      chipDelta: 60,
    };

    // When
    view.showRoundResult(result);

    // Then
    expect(container.textContent).toContain('60');
  });

  it('should display fold result without duplicating handDescription', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'fold',
      handDescription: 'Player folded',
      chipDelta: 20,
    };

    // When
    view.showRoundResult(result);

    // Then
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent).toContain('Player folded');
    // handDescription should appear exactly once (no duplication)
    const text = resultEl!.textContent!;
    const firstIdx = text.indexOf('Player folded');
    const secondIdx = text.indexOf('Player folded', firstIdx + 1);
    expect(secondIdx).toBe(-1);
  });

  it('should display the winner name when player wins', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'player',
      handDescription: 'Two Pair',
      chipDelta: 40,
    };

    // When
    view.showRoundResult(result);

    // Then
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent?.toLowerCase()).toContain('player');
  });

  it('should display the winner name when CPU wins', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'cpu',
      handDescription: 'Flush',
      chipDelta: 60,
    };

    // When
    view.showRoundResult(result);

    // Then
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent?.toLowerCase()).toContain('cpu');
  });

  it('should display fold as winner when result is fold', () => {
    // Given
    const callbacks = createCallbacks();
    const view = createGameView(callbacks);
    const container = document.createElement('div');
    document.body.appendChild(container);
    view.mount(container);
    const result: RoundResult = {
      winner: 'fold',
      handDescription: 'CPU folded',
      chipDelta: 20,
    };

    // When
    view.showRoundResult(result);

    // Then
    const resultEl = container.querySelector('.round-result');
    expect(resultEl).not.toBeNull();
    expect(resultEl!.textContent).toContain('CPU folded');
  });
});
