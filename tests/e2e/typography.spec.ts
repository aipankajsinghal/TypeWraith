import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('smart typography', () => {
  test('turns prose punctuation into typographic characters', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type(`"Hello" -- don't wait...`);
    await expect(page.locator('.cm-content')).toContainText('“Hello” — don’t wait…');
  });

  test('leaves dot-command lines untouched', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type('.ai tighten -- "x"');
    await expect(page.locator('.cm-content')).toContainText('.ai tighten -- "x"');
  });
});
