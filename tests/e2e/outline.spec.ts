import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('directive outline', () => {
  test('lists directives, jumps to one, and closes', async ({ page }) => {
    await openNewDocument(page, '.ai tighten\nOld paragraph.\n\n.ghost 40\n');

    await page.getByTestId('outline-toggle').click();
    await expect(page.getByTestId('directive-outline')).toBeVisible();
    const entries = page.getByTestId('directive-entry');
    await expect(entries).toHaveCount(2);
    await expect(entries.nth(0)).toContainText('ai');
    await expect(entries.nth(0)).toContainText('tighten');
    await expect(entries.nth(0)).toContainText('Old paragraph.');
    await expect(entries.nth(1)).toContainText('ghost');
    await expect(entries.nth(1)).toContainText('continue 40 words');

    await entries.nth(1).click();
    await expect(page.getByTestId('status-line')).toHaveText('L 4');

    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByTestId('directive-outline')).toHaveCount(0);
  });

  test('toggles from the keyboard', async ({ page }) => {
    await openNewDocument(page, '.ai tighten\nText.\n');
    await page.keyboard.press('Alt+o');
    await page.keyboard.press('l');
    await expect(page.getByTestId('directive-outline')).toBeVisible();
    await page.keyboard.press('Alt+o');
    await page.keyboard.press('l');
    await expect(page.getByTestId('directive-outline')).toHaveCount(0);
  });
});
