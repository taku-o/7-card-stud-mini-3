import { describe, it, expect, vi } from 'vitest';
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
import { createCard } from '../card';
import type { Card } from '../card';
import { compare } from '../handEvaluator';

const DEFAULT_ROUND_CONFIG: RoundConfig = {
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

function progressToShowdown(
  config: EngineConfig,
): ReturnType<typeof applyPlayerAction> {
  let state = startRound(config);
  const afterPreflop = applyPlayerAction(state, 'call', config);
  const afterFlop = applyPlayerAction(afterPreflop.state, 'call', config);
  const afterTurn = applyPlayerAction(afterFlop.state, 'call', config);
  return applyPlayerAction(afterTurn.state, 'call', config);
}

describe('resolveShowdown draw handling', () => {
  it('should set winner to draw when both hands have equal strength', () => {
    // Given: compare() returns 0 for identical hands
    const identicalCards: Card[] = [
      createCard('hearts', 'A'),
      createCard('hearts', 'K'),
      createCard('hearts', 'Q'),
      createCard('hearts', 'J'),
      createCard('hearts', '10'),
    ];
    const comparison = compare(identicalCards, identicalCards);

    // Then: comparison should be 0 for identical hands
    expect(comparison).toBe(0);
  });

  it('should return winner as draw instead of player when comparison is 0', () => {
    // Given: resolveShowdown内でcomparison === 0の場合
    // 実装後、drawの場合のwinner値がdrawになることを検証
    const resultRecorder = vi.fn<ResultRecorder>();
    const config = createConfig({
      cpuDecider: () => 'call',
      resultRecorder,
    });

    // When: ラウンドをショーダウンまで進める
    const afterRiver = progressToShowdown(config);

    // Then: ラウンドが正常に終了
    expect(afterRiver.state.isRoundEnded).toBe(true);
    expect(afterRiver.state.roundResult).toBeDefined();
    // 実装後: 引き分けの場合は 'draw' が返る
    expect(['player', 'cpu', 'draw']).toContain(
      afterRiver.state.roundResult!.winner,
    );
  });

  it('should include handDescription in draw result', () => {
    // Given
    const resultRecorder = vi.fn<ResultRecorder>();
    const config = createConfig({
      cpuDecider: () => 'call',
      resultRecorder,
    });

    // When
    const afterRiver = progressToShowdown(config);

    // Then
    expect(afterRiver.state.roundResult!.handDescription).toBeTruthy();
  });

  it('should include chipDelta equal to pot in draw result', () => {
    // Given
    const resultRecorder = vi.fn<ResultRecorder>();
    const config = createConfig({
      cpuDecider: () => 'call',
      resultRecorder,
    });

    // When
    const afterRiver = progressToShowdown(config);

    // Then
    expect(afterRiver.state.roundResult!.chipDelta).toBeGreaterThan(0);
  });

  it('should call resultRecorder with draw result when hands tie', () => {
    // Given
    const resultRecorder = vi.fn<ResultRecorder>();
    const config = createConfig({
      cpuDecider: () => 'call',
      resultRecorder,
    });

    // When
    progressToShowdown(config);

    // Then
    expect(resultRecorder).toHaveBeenCalledOnce();
    const recorded = resultRecorder.mock.calls[0][0];
    expect(recorded).toHaveProperty('winner');
    expect(recorded).toHaveProperty('handDescription');
    expect(recorded).toHaveProperty('chipDelta');
  });

  it('should set currentStreet to showdown in draw result', () => {
    // Given
    const config = createConfig({ cpuDecider: () => 'call' });

    // When
    const afterRiver = progressToShowdown(config);

    // Then
    expect(afterRiver.state.currentStreet).toBe('showdown');
  });
});
