import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('writing modes', () => {
  test('dims everything outside the focused paragraph', async ({ page }) => {
    await openNewDocument(page, 'First paragraph.\n\nSecond paragraph.');

    await page.getByTestId('focus-toggle').click();
    await expect(page.getByTestId('status-focus')).toHaveText('FOCUS');

    const first = page.locator('.cm-line', { hasText: 'First paragraph.' });
    const second = page.locator('.cm-line', { hasText: 'Second paragraph.' });
    await expect(first).toHaveClass(/cm-focus-dim/);
    await expect(second).not.toHaveClass(/cm-focus-dim/);

    await first.click();
    await expect(first).not.toHaveClass(/cm-focus-dim/);
    await expect(second).toHaveClass(/cm-focus-dim/);
  });

  test('toggles typewriter mode from the bar and the keyboard', async ({ page }) => {
    await openNewDocument(page, 'Typing stays centered.');
    await page.getByTestId('typewriter-toggle').click();
    await expect(page.getByTestId('status-typewriter')).toHaveText('TYPE');

    await page.locator('.cm-content').click();
    await page.keyboard.press('Alt+o');
    await page.keyboard.press('t');
    await expect(page.getByTestId('status-typewriter')).toHaveCount(0);
  });
});
