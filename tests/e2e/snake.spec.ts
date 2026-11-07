import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test('the hidden .break command opens Snake and Escape closes it', async ({ page }) => {
  await openNewDocument(page, '.break\n');
  await page.locator('.cm-line', { hasText: '.break' }).click();

  await expect(page.getByTestId('directive-bar')).toContainText('caret on a .ai');
  await page.keyboard.press('Alt+o');
  await page.keyboard.press('a');

  await expect(page.getByTestId('snake-overlay')).toBeVisible();
  await expect(page.getByTestId('snake-board')).toBeVisible();
  await expect(page.getByTestId('easter-egg-toast')).toContainText('EASTER EGG UNLOCKED');
  await expect(page.locator('[data-cell="snake"]')).toHaveCount(3);
  await expect(page.getByTestId('snake-score')).toContainText('SCORE 0');

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('snake-overlay')).toHaveCount(0);

  await page.locator('.cm-line', { hasText: '.break' }).click();
  await page.keyboard.press('Alt+o');
  await page.keyboard.press('a');
  await expect(page.getByTestId('snake-overlay')).toBeVisible();
  await expect(page.getByTestId('easter-egg-toast')).toHaveCount(0);
  await page.keyboard.press('Escape');
});
