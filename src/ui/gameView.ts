import type { GameState, PlayerAction, RoundResult } from '../domain/gameState';
import type { Stats } from '../domain/statsTracker';
import { renderHand, renderBoard } from './cardRenderer';

type ViewCallbacks = {
  readonly onBet: () => void;
  readonly onCall: () => void;
  readonly onFold: () => void;
  readonly onNextRound: () => void;
  readonly onNewGame: () => void;
};

export type GameView = {
  readonly mount: (container: HTMLElement) => void;
  readonly update: (state: GameState, stats: Stats) => void;
  readonly showCpuThinking: () => void;
  readonly showCpuAction: (action: PlayerAction) => void;
  readonly showRoundResult: (result: RoundResult) => void;
  readonly showNewGameButton: () => void;
};

export function createGameView(callbacks: ViewCallbacks): GameView {
  let container: HTMLElement;
  let cpuArea: HTMLElement;
  let boardArea: HTMLElement;
  let playerArea: HTMLElement;
  let infoArea: HTMLElement;
  let actionsArea: HTMLElement;
  let messageArea: HTMLElement;
  let statsPanel: HTMLElement;

  let betButton: HTMLButtonElement;
  let callButton: HTMLButtonElement;
  let foldButton: HTMLButtonElement;

  function createActionButton(
    label: string,
    dataAction: string,
    handler: () => void,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.dataset.action = dataAction;
    btn.addEventListener('click', handler);
    return btn;
  }

  function mount(mountTarget: HTMLElement): void {
    container = mountTarget;
    cpuArea = document.createElement('div');
    cpuArea.classList.add('cpu-area');

    boardArea = document.createElement('div');
    boardArea.classList.add('board-area');

    playerArea = document.createElement('div');
    playerArea.classList.add('player-area');

    infoArea = document.createElement('div');
    infoArea.classList.add('info-area');

    actionsArea = document.createElement('div');
    actionsArea.classList.add('actions-area');

    messageArea = document.createElement('div');
    messageArea.classList.add('message-area');

    betButton = createActionButton('Bet', 'bet', callbacks.onBet);
    callButton = createActionButton('Call', 'call', callbacks.onCall);
    foldButton = createActionButton('Fold', 'fold', callbacks.onFold);

    actionsArea.appendChild(betButton);
    actionsArea.appendChild(callButton);
    actionsArea.appendChild(foldButton);

    statsPanel = document.createElement('div');
    statsPanel.classList.add('stats-panel');

    const reloadNotice = document.createElement('div');
    reloadNotice.classList.add('reload-notice');
    reloadNotice.textContent =
      'ブラウザをリロードするとゲームデータはリセットされます';

    container.appendChild(cpuArea);
    container.appendChild(boardArea);
    container.appendChild(playerArea);
    container.appendChild(infoArea);
    container.appendChild(actionsArea);
    container.appendChild(messageArea);
    container.appendChild(reloadNotice);
  }

  function setActionButtonsDisabled(disabled: boolean): void {
    betButton.disabled = disabled;
    callButton.disabled = disabled;
    foldButton.disabled = disabled;
  }

  function update(state: GameState, stats: Stats): void {
    cpuArea.replaceChildren();
    cpuArea.appendChild(renderHand(state.cpuHand, !state.isRoundEnded));

    boardArea.replaceChildren();
    boardArea.appendChild(renderBoard(state.boardCards));

    playerArea.replaceChildren();
    playerArea.appendChild(renderHand(state.playerHand, false));

    infoArea.replaceChildren();
    const potEl = document.createElement('span');
    potEl.classList.add('pot');
    potEl.textContent = `Pot: ${state.pot}`;
    const playerStackEl = document.createElement('span');
    playerStackEl.classList.add('player-stack');
    playerStackEl.textContent = `Player: ${state.playerStack}`;
    const cpuStackEl = document.createElement('span');
    cpuStackEl.classList.add('cpu-stack');
    cpuStackEl.textContent = `CPU: ${state.cpuStack}`;
    const streetEl = document.createElement('span');
    streetEl.classList.add('street');
    streetEl.textContent = `Street: ${state.currentStreet}`;

    infoArea.appendChild(potEl);
    infoArea.appendChild(playerStackEl);
    infoArea.appendChild(cpuStackEl);
    infoArea.appendChild(streetEl);

    updateStatsPanel(stats);

    if (state.isRoundEnded) {
      setActionButtonsDisabled(true);
      appendNextRoundButton();
    } else {
      setActionButtonsDisabled(false);
      removeEndRoundButtons();
    }
  }

  function updateStatsPanel(stats: Stats): void {
    if (stats.gamesPlayed > 0) {
      statsPanel.replaceChildren();
      const statsEl = document.createElement('span');
      statsEl.classList.add('stats');
      const winRatePercent = Math.round(stats.winRate * 100);
      statsEl.textContent =
        `Games: ${stats.gamesPlayed} W: ${stats.wins} L: ${stats.losses} D: ${stats.draws} Rate: ${winRatePercent}%`;
      statsPanel.appendChild(statsEl);
      if (!statsPanel.parentElement) {
        container.appendChild(statsPanel);
      }
    } else if (statsPanel.parentElement) {
      statsPanel.remove();
    }
  }

  function appendNextRoundButton(): void {
    removeEndRoundButtons();
    const btn = createActionButton(
      'Next Round',
      'next-round',
      callbacks.onNextRound,
    );
    actionsArea.appendChild(btn);
  }

  function appendNewGameButton(): void {
    removeEndRoundButtons();
    const btn = createActionButton(
      'New Game',
      'new-game',
      callbacks.onNewGame,
    );
    actionsArea.appendChild(btn);
  }

  function removeEndRoundButtons(): void {
    const nextBtn = actionsArea.querySelector('[data-action="next-round"]');
    if (nextBtn) nextBtn.remove();
    const newBtn = actionsArea.querySelector('[data-action="new-game"]');
    if (newBtn) newBtn.remove();
  }

  function showCpuThinking(): void {
    setActionButtonsDisabled(true);
    const indicator = document.createElement('div');
    indicator.classList.add('cpu-thinking');
    indicator.textContent = 'CPU thinking...';
    messageArea.replaceChildren();
    messageArea.appendChild(indicator);
  }

  function showCpuAction(action: PlayerAction): void {
    messageArea.replaceChildren();
    const el = document.createElement('div');
    el.classList.add('cpu-action');
    el.textContent = `CPU: ${action}`;
    messageArea.appendChild(el);
  }

  function showRoundResult(result: RoundResult): void {
    messageArea.replaceChildren();
    const el = document.createElement('div');
    el.classList.add('round-result');

    if (result.winner === 'fold') {
      el.textContent = `${result.handDescription} - ${result.chipDelta} chips`;
    } else if (result.winner === 'draw') {
      el.textContent =
        `Draw - ${result.handDescription} - ${result.chipDelta} chips`;
    } else {
      const winnerLabel =
        result.winner === 'player' ? 'Player wins' : 'CPU wins';
      el.textContent =
        `${winnerLabel} - ${result.handDescription} - ${result.chipDelta} chips`;
    }
    messageArea.appendChild(el);
  }

  function showNewGameButton(): void {
    appendNewGameButton();
  }

  return {
    mount,
    update,
    showCpuThinking,
    showCpuAction,
    showRoundResult,
    showNewGameButton,
  };
}
