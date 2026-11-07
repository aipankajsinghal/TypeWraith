import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test('block markers follow edits above them', async ({ page }) => {
  await openNewDocument(page, 'alpha\nbeta\ngamma');

  await page.keyboard.press('Alt+q');
  await page.keyboard.press('r');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('b');
  await page.keyboard.press('Control+q');
  await page.keyboard.press('d');
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('k');

  await page.keyboard.press('Alt+q');
  await page.keyboard.press('r');
  await page.keyboard.type('X\n');
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('y');

  const content = page.locator('.cm-content');
  await expect(content).toContainText('alpha');
  await expect(content).toContainText('gamma');
  await expect(content).not.toContainText('beta');
});
