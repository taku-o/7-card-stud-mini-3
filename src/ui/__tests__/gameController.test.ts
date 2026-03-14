// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createGameController } from '../gameController';
import type { EngineConfig, CpuDecider, ResultRecorder } from '../../domain/gameEngine';
import type { RoundConfig } from '../../domain/deal';
import { createStatsTracker } from '../../domain/statsTracker';

const TEST_ROUND_CONFIG: RoundConfig = {
  initialPlayerStack: 500,
  initialCpuStack: 500,
  anteBet: 10,
};

function createSequentialRng(): () => number {
  let count = 0;
  return () => {
    count = (count + 1) % 17;
    return count / 17;
  };
}

function createTestConfig(overrides: {
  cpuDecider?: CpuDecider;
  resultRecorder?: ResultRecorder;
  roundConfig?: RoundConfig;
  rng?: () => number;
}): EngineConfig {
  return {
    roundConfig: overrides.roundConfig ?? TEST_ROUND_CONFIG,
    rng: overrides.rng ?? createSequentialRng(),
    cpuDecider: overrides.cpuDecider ?? (() => 'call'),
    resultRecorder: overrides.resultRecorder ?? (() => {}),
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('createGameController', () => {
  it('should return a GameController with a mount method', () => {
    // Given
    const config = createTestConfig({});
    const statsTracker = createStatsTracker();

    // When
    const controller = createGameController(config, statsTracker, 0);

    // Then
    expect(typeof controller.mount).toBe('function');
  });
});

describe('GameController.mount', () => {
  it('should render the game into the container', () => {
    // Given
    const config = createTestConfig({});
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);

    // When
    controller.mount(container);

    // Then
    expect(container.children.length).toBeGreaterThan(0);
  });

  it('should start the first round automatically', () => {
    // Given
    const config = createTestConfig({});
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);

    // When
    controller.mount(container);

    // Then
    expect(container.textContent).toContain('490');
  });

  it('should display the initial pot after ante', () => {
    // Given
    const config = createTestConfig({});
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);

    // When
    controller.mount(container);

    // Then
    expect(container.textContent).toContain('20');
  });
});

describe('GameController player actions', () => {
  it('should apply bet action when bet button is clicked', async () => {
    // Given
    const config = createTestConfig({ cpuDecider: () => 'call' });
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    betButton.click();
    await vi.waitFor(() => {
      expect(container.textContent).toContain('flop');
    });

    // Then: street should have advanced
    expect(container.textContent?.toLowerCase()).toContain('flop');
  });

  it('should end round when player folds', async () => {
    // Given
    const config = createTestConfig({ cpuDecider: () => 'call' });
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    foldButton.click();
    await vi.waitFor(() => {
      const betBtn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betBtn.disabled).toBe(true);
    });

    // Then: action buttons should be disabled
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    expect(betButton.disabled).toBe(true);
  });

  it('should display CPU action result after player bet', async () => {
    // Given
    const config = createTestConfig({ cpuDecider: () => 'call' });
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    betButton.click();
    await vi.waitFor(() => {
      expect(container.textContent?.toLowerCase()).toContain('call');
    });

    // Then
    expect(container.textContent?.toLowerCase()).toContain('call');
  });

  it('should end round immediately when CPU folds', async () => {
    // Given
    const config = createTestConfig({ cpuDecider: () => 'fold' });
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    betButton.click();
    await vi.waitFor(() => {
      const btn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
    });

    // Then
    const nextRoundButton = container.querySelector('[data-action="next-round"]');
    expect(nextRoundButton).not.toBeNull();
  });
});

describe('GameController round progression', () => {
  it('should reach showdown after 4 streets of betting', async () => {
    // Given
    const config = createTestConfig({ cpuDecider: () => 'call' });
    const statsTracker = createStatsTracker();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When: progress through all streets
    for (let i = 0; i < 4; i++) {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      betButton.click();
      await vi.waitFor(() => {
        if (i < 3) {
          expect(betButton.disabled).toBe(false);
        }
      });
    }

    // Then: round should be ended
    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(true);
    });
  });

  it('should record result in stats after round ends', async () => {
    // Given
    const statsTracker = createStatsTracker();
    const config = createTestConfig({
      cpuDecider: () => 'call',
      resultRecorder: statsTracker.recordResult,
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When: player folds
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    foldButton.click();
    await vi.waitFor(() => {
      const btn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
    });

    // Then
    const stats = statsTracker.getStats();
    expect(stats.gamesPlayed).toBe(1);
  });
});

describe('GameController chip carry-over', () => {
  it('should carry player and CPU stacks to next round', async () => {
    // Given
    const statsTracker = createStatsTracker();
    const config = createTestConfig({
      cpuDecider: () => 'fold',
      resultRecorder: statsTracker.recordResult,
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When: player bets, CPU folds → player wins pot
    const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
    betButton.click();
    await vi.waitFor(() => {
      const btn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
    });

    // Then: click next round
    const nextRoundButton = container.querySelector('[data-action="next-round"]') as HTMLButtonElement;
    nextRoundButton.click();

    await vi.waitFor(() => {
      const btn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
    });

    // Player should have won the pot from previous round
    // Initial: 500 each, ante: 10 each, pot: 20
    // Player bet: 10, CPU fold → player wins pot of 30
    // Player stack: 500 - 10 (ante) - 10 (bet) + 30 (pot) = 510
    // CPU stack: 500 - 10 (ante) = 490
    // Next round: ante deducted again → player: 500, cpu: 480
    expect(container.textContent).toContain('500');
  });
});

describe('GameController new game', () => {
  it('should show new game button when a player runs out of chips', async () => {
    // Given
    const statsTracker = createStatsTracker();
    const config = createTestConfig({
      cpuDecider: () => 'call',
      resultRecorder: statsTracker.recordResult,
      roundConfig: {
        initialPlayerStack: 10,
        initialCpuStack: 1000,
        anteBet: 10,
      },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When: player folds (loses ante)
    const foldButton = container.querySelector('[data-action="fold"]') as HTMLButtonElement;
    foldButton.click();
    await vi.waitFor(() => {
      const btn = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
    });

    // Then: new game button should appear since player has 0 chips
    const newGameButton = container.querySelector('[data-action="new-game"]');
    expect(newGameButton).not.toBeNull();
  });
});
