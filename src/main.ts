import type { EngineConfig } from './domain/gameEngine';
import type { RoundConfig } from './domain/deal';
import { createCpuDecider } from './domain/cpuStrategy';
import { createStatsTracker } from './domain/statsTracker';
import { createGameController } from './ui/gameController';

const INITIAL_STACK = 1000;
const ANTE_BET = 10;
const CPU_AGGRESSIVENESS = 0.5;
const CPU_THINK_DELAY_MS = 1000;
const APP_CONTAINER_ID = 'app';

const container = document.getElementById(APP_CONTAINER_ID);
if (!container) {
  throw new Error(`#${APP_CONTAINER_ID} element not found`);
}

const roundConfig: RoundConfig = {
  initialPlayerStack: INITIAL_STACK,
  initialCpuStack: INITIAL_STACK,
  anteBet: ANTE_BET,
};

const statsTracker = createStatsTracker();

const config: EngineConfig = {
  roundConfig,
  rng: Math.random,
  cpuDecider: createCpuDecider({ aggressiveness: CPU_AGGRESSIVENESS }, Math.random),
  resultRecorder: statsTracker.recordResult,
};

const controller = createGameController(config, statsTracker, CPU_THINK_DELAY_MS);
controller.mount(container);
