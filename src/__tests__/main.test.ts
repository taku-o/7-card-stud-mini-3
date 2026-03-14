// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error -- Vite raw import; no type declaration needed
import indexHtml from '../../index.html?raw';

function createSequentialRng(): () => number {
  let count = 0;
  return () => {
    count = (count + 1) % 17;
    return count / 17;
  };
}

beforeEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.resetModules();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Vite entry point', () => {
  it('should have index.html with #app container and main.ts script', () => {
    const html = indexHtml as string;
    expect(html).toContain('id="app"');
    expect(html).toContain('src/main.ts');
  });
});

describe('Application bootstrap', () => {
  it('should mount the game UI into #app element', async () => {
    // Given
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());

    // When
    await import('../main');

    // Then
    const app = document.getElementById('app')!;
    expect(app.children.length).toBeGreaterThan(0);
  });

  it('should display initial player stack after ante deduction', async () => {
    // Given: initialPlayerStack = 1000, anteBet = 10 → displayed stack = 990
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());

    // When
    await import('../main');

    // Then
    const app = document.getElementById('app')!;
    expect(app.textContent).toContain('990');
  });

  it('should display the initial pot after ante collection from both players', async () => {
    // Given: anteBet = 10, pot = 10 * 2 = 20
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());

    // When
    await import('../main');

    // Then
    const app = document.getElementById('app')!;
    expect(app.textContent).toContain('20');
  });

  it('should enable action buttons at game start', async () => {
    // Given
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());

    // When
    await import('../main');

    // Then
    const betButton = document.querySelector(
      '[data-action="bet"]',
    ) as HTMLButtonElement;
    const foldButton = document.querySelector(
      '[data-action="fold"]',
    ) as HTMLButtonElement;
    expect(betButton).not.toBeNull();
    expect(betButton.disabled).toBe(false);
    expect(foldButton).not.toBeNull();
    expect(foldButton.disabled).toBe(false);
  });

  it('should throw when #app element is not found', async () => {
    // Given: no #app element in DOM
    document.body.innerHTML = '';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());

    // When / Then
    await expect(import('../main')).rejects.toThrow();
  });
});

describe('Full game flow via bootstrap', () => {
  it('should end round and show next round button when player folds', async () => {
    // Given
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());
    await import('../main');

    // When
    const foldButton = document.querySelector(
      '[data-action="fold"]',
    ) as HTMLButtonElement;
    foldButton.click();

    // Then
    await vi.waitFor(() => {
      const nextRoundButton = document.querySelector(
        '[data-action="next-round"]',
      );
      expect(nextRoundButton).not.toBeNull();
    });
  });

  it('should disable action buttons after player folds', async () => {
    // Given
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());
    await import('../main');

    // When
    const foldButton = document.querySelector(
      '[data-action="fold"]',
    ) as HTMLButtonElement;
    foldButton.click();

    // Then
    await vi.waitFor(() => {
      const betButton = document.querySelector(
        '[data-action="bet"]',
      ) as HTMLButtonElement;
      expect(betButton.disabled).toBe(true);
    });
  });

  it('should carry chips to next round after fold', async () => {
    // Given: player folds first round (loses ante of 10)
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());
    await import('../main');

    const foldButton = document.querySelector(
      '[data-action="fold"]',
    ) as HTMLButtonElement;
    foldButton.click();

    await vi.waitFor(() => {
      const nextRoundButton = document.querySelector(
        '[data-action="next-round"]',
      );
      expect(nextRoundButton).not.toBeNull();
    });

    // When: start next round
    const nextRoundButton = document.querySelector(
      '[data-action="next-round"]',
    ) as HTMLButtonElement;
    nextRoundButton.click();

    // Then: action buttons re-enabled for new round
    await vi.waitFor(() => {
      const betButton = document.querySelector(
        '[data-action="bet"]',
      ) as HTMLButtonElement;
      expect(betButton.disabled).toBe(false);
    });

    // Player lost ante (10) in round 1, CPU won pot (20)
    // Round 2: player stack = 990 - 10 (ante) = 980
    const app = document.getElementById('app')!;
    expect(app.textContent).toContain('980');
  });

  it('should advance street after player bets and CPU responds', async () => {
    // Given
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(Math, 'random').mockImplementation(createSequentialRng());
    await import('../main');

    // When: player bets
    const betButton = document.querySelector(
      '[data-action="bet"]',
    ) as HTMLButtonElement;
    betButton.click();

    // Advance past cpuThinkDelay
    vi.advanceTimersByTime(1500);

    // Then: street should change (either advanced or round ended from CPU fold)
    await vi.waitFor(() => {
      const app = document.getElementById('app')!;
      const text = app.textContent?.toLowerCase() ?? '';
      const streetAdvanced = text.includes('flop');
      const roundEnded =
        document.querySelector('[data-action="next-round"]') !== null;
      expect(streetAdvanced || roundEnded).toBe(true);
    });
  });
});
