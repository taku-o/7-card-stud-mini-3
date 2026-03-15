import type { EngineConfig } from '../domain/gameEngine';
import { startRound, applyPlayerAction } from '../domain/gameEngine';
import { isPlayerWin } from '../domain/gameState';
import type { GameState, PlayerAction } from '../domain/gameState';
import type { StatsTracker } from '../domain/statsTracker';
import { createGameView } from './gameView';
import type { GameView } from './gameView';

export type GameController = {
  readonly mount: (container: HTMLElement) => void;
};

function isPlayerBust(state: GameState): boolean {
  return state.playerStack <= 0 || state.cpuStack <= 0;
}

function createNextRoundConfig(
  config: EngineConfig,
  state: GameState,
): EngineConfig {
  const roundResult = state.roundResult;
  if (!roundResult) {
    throw new Error('Cannot create next round config: no round result');
  }

  const playerWon = isPlayerWin(roundResult);
  const potWon = roundResult.chipDelta;

  let playerStack: number;
  let cpuStack: number;
  if (roundResult.winner === 'draw') {
    playerStack = state.playerStack + Math.ceil(potWon / 2);
    cpuStack = state.cpuStack + Math.floor(potWon / 2);
  } else if (playerWon) {
    playerStack = state.playerStack + potWon;
    cpuStack = state.cpuStack;
  } else {
    playerStack = state.playerStack;
    cpuStack = state.cpuStack + potWon;
  }

  return {
    ...config,
    roundConfig: {
      ...config.roundConfig,
      initialPlayerStack: playerStack,
      initialCpuStack: cpuStack,
    },
  };
}

export function createGameController(
  config: EngineConfig,
  statsTracker: StatsTracker,
  cpuThinkDelay: number,
): GameController {
  let currentState: GameState;
  let currentConfig: EngineConfig;
  let view: GameView;

  function updateView(): void {
    view.update(currentState, statsTracker.getStats());
  }

  function handleRoundEnd(): void {
    if (currentState.roundResult) {
      view.showRoundResult(currentState.roundResult);
    }
    if (isPlayerBust(currentState)) {
      view.showNewGameButton();
    }
  }

  function processBetAction(action: PlayerAction): void {
    const result = applyPlayerAction(currentState, action, currentConfig);
    currentState = result.state;

    if (result.cpuAction) {
      view.showCpuAction(result.cpuAction);
    }

    updateView();

    if (currentState.isRoundEnded) {
      handleRoundEnd();
    }
  }

  function handlePlayerAction(action: PlayerAction): void {
    if (currentState.isRoundEnded) return;

    if (action === 'fold') {
      const result = applyPlayerAction(currentState, 'fold', currentConfig);
      currentState = result.state;
      updateView();
      handleRoundEnd();
      return;
    }

    if (cpuThinkDelay > 0) {
      view.showCpuThinking();
      setTimeout(() => processBetAction(action), cpuThinkDelay);
    } else {
      processBetAction(action);
    }
  }

  function startNewRound(): void {
    currentState = startRound(currentConfig);
    updateView();
  }

  function handleNextRound(): void {
    currentConfig = createNextRoundConfig(currentConfig, currentState);
    startNewRound();
  }

  function handleNewGame(): void {
    currentConfig = config;
    startNewRound();
  }

  function mount(container: HTMLElement): void {
    currentConfig = config;

    view = createGameView({
      onBet: () => handlePlayerAction('bet'),
      onCall: () => handlePlayerAction('call'),
      onFold: () => handlePlayerAction('fold'),
      onNextRound: handleNextRound,
      onNewGame: handleNewGame,
    });

    view.mount(container);
    startNewRound();
  }

  return { mount };
}
