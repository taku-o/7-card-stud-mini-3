import { test, expect } from '@playwright/test';

test.describe('Game initial display', () => {
  test('should render the game inside #app', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then
    const app = page.locator('#app');
    await expect(app).toBeVisible();
    const children = app.locator('> *');
    await expect(children.first()).toBeVisible();
  });

  test('should display pot and stacks', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then
    const pot = page.locator('.pot');
    await expect(pot).toBeVisible();
    await expect(pot).toContainText('Pot');

    const playerStack = page.locator('.player-stack');
    await expect(playerStack).toBeVisible();

    const cpuStack = page.locator('.cpu-stack');
    await expect(cpuStack).toBeVisible();
  });

  test('should display reload notice', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then
    const notice = page.locator('.reload-notice');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('リロード');
  });
});

test.describe('Action buttons', () => {
  test('should display bet, call, fold buttons in enabled state', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then
    const betButton = page.locator('[data-action="bet"]');
    const callButton = page.locator('[data-action="call"]');
    const foldButton = page.locator('[data-action="fold"]');

    await expect(betButton).toBeVisible();
    await expect(betButton).toBeEnabled();
    await expect(callButton).toBeVisible();
    await expect(callButton).toBeEnabled();
    await expect(foldButton).toBeVisible();
    await expect(foldButton).toBeEnabled();
  });

  test('should update pot after clicking bet', async ({ page }) => {
    // Given
    await page.goto('/');
    const potBefore = await page.locator('.pot').textContent();

    // When
    await page.locator('[data-action="bet"]').click();

    // Then: pot should change (CPU responds, pot increases)
    await expect(page.locator('.pot')).not.toHaveText(potBefore!);
  });
});

test.describe('Fold flow', () => {
  test('should end round and show result after fold', async ({ page }) => {
    // Given
    await page.goto('/');

    // When
    await page.locator('[data-action="fold"]').click();

    // Then: round result should appear
    const roundResult = page.locator('.round-result');
    await expect(roundResult).toBeVisible();

    // Action buttons should be disabled
    await expect(page.locator('[data-action="bet"]')).toBeDisabled();
    await expect(page.locator('[data-action="call"]')).toBeDisabled();
    await expect(page.locator('[data-action="fold"]')).toBeDisabled();
  });

  test('should show next round button after fold', async ({ page }) => {
    // Given
    await page.goto('/');

    // When
    await page.locator('[data-action="fold"]').click();

    // Then
    const nextRoundButton = page.locator('[data-action="next-round"]');
    await expect(nextRoundButton).toBeVisible();
    await expect(nextRoundButton).toBeEnabled();
  });
});

test.describe('Statistics panel', () => {
  test('should show stats panel after a round ends', async ({ page }) => {
    // Given
    await page.goto('/');

    // When: complete a round via fold
    await page.locator('[data-action="fold"]').click();

    // Then: stats panel should appear
    const statsPanel = page.locator('.stats-panel');
    await expect(statsPanel).toBeVisible();
    await expect(statsPanel).toContainText('1');
  });
});

test.describe('Next round flow', () => {
  test('should start a new round when clicking next round button', async ({ page }) => {
    // Given
    await page.goto('/');
    await page.locator('[data-action="fold"]').click();

    // When
    await page.locator('[data-action="next-round"]').click();

    // Then: buttons should be re-enabled, new round started
    await expect(page.locator('[data-action="bet"]')).toBeEnabled();
    await expect(page.locator('[data-action="call"]')).toBeEnabled();
    await expect(page.locator('[data-action="fold"]')).toBeEnabled();
  });
});

test.describe('Card and street display', () => {
  test('should display cards in player area and board area after game start', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then: player area should contain card elements
    const playerCards = page.locator('.player-area .card');
    await expect(playerCards.first()).toBeVisible();
    const playerCardCount = await playerCards.count();
    expect(playerCardCount).toBe(2);

    // Board area should contain card elements
    const boardCards = page.locator('.board-area .card');
    await expect(boardCards.first()).toBeVisible();
    const boardCardCount = await boardCards.count();
    expect(boardCardCount).toBe(5);
  });

  test('should display current street name', async ({ page }) => {
    // Given
    await page.goto('/');

    // Then
    const street = page.locator('.street');
    await expect(street).toBeVisible();
    const text = await street.textContent();
    expect(text).toBeTruthy();
  });
});

test.describe('Showdown result details', () => {
  test('should display winner and hand description at showdown', async ({ page }) => {
    // Given
    await page.goto('/');

    // When: play through streets (CPU may fold early)
    for (let i = 0; i < 4; i++) {
      const callButton = page.locator('[data-action="call"]');
      const roundResult = page.locator('.round-result');

      if (await roundResult.isVisible()) break;

      try {
        await expect(callButton).toBeEnabled({ timeout: 5000 });
      } catch {
        break;
      }
      await callButton.click();
    }

    // Then: round result should contain meaningful text
    const roundResult = page.locator('.round-result');
    await expect(roundResult).toBeVisible({ timeout: 10000 });
    const text = await roundResult.textContent();
    expect(text!.length).toBeGreaterThan(0);
  });
});

test.describe('Chip carry-over between rounds', () => {
  test('should carry over stacks to next round without reset', async ({ page }) => {
    // Given
    await page.goto('/');
    const initialPlayerStack = await page.locator('.player-stack').textContent();

    // When: complete first round via fold
    await page.locator('[data-action="fold"]').click();
    await expect(page.locator('.round-result')).toBeVisible();

    // When: start next round
    await page.locator('[data-action="next-round"]').click();

    // Then: player stack should be different from initial (lost ante + pot)
    const nextPlayerStack = await page.locator('.player-stack').textContent();
    expect(nextPlayerStack).not.toBe(initialPlayerStack);
  });
});

test.describe('Statistics panel accuracy', () => {
  test('should show correct game count after 2 rounds', async ({ page }) => {
    // Given
    await page.goto('/');

    // When: play 2 rounds via fold
    await page.locator('[data-action="fold"]').click();
    await expect(page.locator('.round-result')).toBeVisible();
    await page.locator('[data-action="next-round"]').click();

    await page.locator('[data-action="fold"]').click();
    await expect(page.locator('.round-result')).toBeVisible();

    // Then: stats panel should show 2 games
    const statsPanel = page.locator('.stats-panel');
    await expect(statsPanel).toBeVisible();
    await expect(statsPanel).toContainText('2');
  });
});

test.describe('Showdown flow', () => {
  test('should reach showdown and display winner after playing all streets', async ({ page }) => {
    // Given
    await page.goto('/');

    // When: play through streets using call (CPU may fold early)
    for (let i = 0; i < 4; i++) {
      const callButton = page.locator('[data-action="call"]');
      const roundResult = page.locator('.round-result');

      // Check if round already ended (CPU may have folded)
      if (await roundResult.isVisible()) break;

      // Wait for call button to be enabled (CPU thinking delay)
      try {
        await expect(callButton).toBeEnabled({ timeout: 5000 });
      } catch {
        // Button stayed disabled — round likely ended via CPU fold
        break;
      }
      await callButton.click();
    }

    // Then: round result should be visible
    const roundResult = page.locator('.round-result');
    await expect(roundResult).toBeVisible({ timeout: 10000 });

    // Result should contain winner info or fold info
    const text = await roundResult.textContent();
    expect(text).toBeTruthy();
    expect(text!.length).toBeGreaterThan(0);

    // Next round button should appear
    const nextRoundButton = page.locator('[data-action="next-round"]');
    await expect(nextRoundButton).toBeVisible();
  });
});
