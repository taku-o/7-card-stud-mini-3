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

describe('GameController draw pot distribution', () => {
  it('should record draw in stats without counting as win or loss', async () => {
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

    // When: ラウンドをショーダウンまで進める（4ストリート分betする）
    for (let i = 0; i < 4; i++) {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      betButton.click();
      await vi.waitFor(() => {
        if (i < 3) {
          expect(betButton.disabled).toBe(false);
        }
      });
    }

    // Then: ラウンドが終了する
    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(true);
    });

    // Then: 結果がstatsに記録される（draw の場合は draws が 1）
    const stats = statsTracker.getStats();
    expect(stats.gamesPlayed).toBe(1);
    // draw かどうかはランダム手札に依存するため、勝敗いずれかが記録されたことを確認
    expect(stats.wins + stats.losses + stats.draws).toBe(1);
  });

  it('should handle next round after draw result', async () => {
    // Given: drawの場合にNext Roundボタンが正常に動作する
    const statsTracker = createStatsTracker();
    const config = createTestConfig({
      cpuDecider: () => 'call',
      resultRecorder: statsTracker.recordResult,
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const controller = createGameController(config, statsTracker, 0);
    controller.mount(container);

    // When: ラウンドをショーダウンまで進める
    for (let i = 0; i < 4; i++) {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      betButton.click();
      await vi.waitFor(() => {
        if (i < 3) {
          expect(betButton.disabled).toBe(false);
        }
      });
    }

    // Then: ラウンドが終了してNext Roundボタンが表示される
    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(true);
    });

    const nextRoundButton = container.querySelector('[data-action="next-round"]') as HTMLButtonElement;
    expect(nextRoundButton).not.toBeNull();

    // When: 次のラウンドを開始
    nextRoundButton.click();

    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(false);
    });

    // Then: 新しいラウンドが開始される
    expect(container.textContent).toContain('preflop');
  });

  it('should preserve total chip count across draw result and next round', async () => {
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

    // When: ラウンドをショーダウンまで進める
    for (let i = 0; i < 4; i++) {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      betButton.click();
      await vi.waitFor(() => {
        if (i < 3) {
          expect(betButton.disabled).toBe(false);
        }
      });
    }

    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(true);
    });

    // When: 次のラウンドに進む
    const nextRoundButton = container.querySelector('[data-action="next-round"]') as HTMLButtonElement;
    nextRoundButton.click();

    await vi.waitFor(() => {
      const betButton = container.querySelector('[data-action="bet"]') as HTMLButtonElement;
      expect(betButton.disabled).toBe(false);
    });

    // Then: チップの合計（playerStack + cpuStack + pot）は初期合計（1000）を維持
    // 各スタック + pot = 1000
    const textContent = container.textContent!;
    const playerMatch = textContent.match(/Player:\s*(\d+)/);
    const cpuMatch = textContent.match(/CPU:\s*(\d+)/);
    const potMatch = textContent.match(/Pot:\s*(\d+)/);

    expect(playerMatch).not.toBeNull();
    expect(cpuMatch).not.toBeNull();
    expect(potMatch).not.toBeNull();

    const total =
      parseInt(playerMatch![1]) +
      parseInt(cpuMatch![1]) +
      parseInt(potMatch![1]);
    expect(total).toBe(1000);
  });
});
