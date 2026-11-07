import { expect, test } from '@playwright/test';
import { openMenu, openNewDocument } from './helpers';

test.describe('storage and recovery', () => {
  test('saves with ^KS and reopens the document after reload', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type('persisted text');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('s');
    await expect(page.getByTestId('status')).toContainText('Saved');

    await openMenu(page);
    await page.getByRole('button', { name: 'UNTITLED.TXT' }).click();
    await expect(page.locator('.cm-content')).toContainText('persisted text');
  });

  test('save-and-done returns to the menu with the content stored', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type('saved and done');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('d');

    await expect(page.getByTestId('opening-menu')).toBeVisible();
    await page.getByRole('button', { name: 'UNTITLED.TXT' }).click();
    await expect(page.locator('.cm-content')).toContainText('saved and done');
  });

  test('imports a markdown file as a new document', async ({ page }) => {
    await openMenu(page);
    await page.getByTestId('import-text-input').setInputFiles({
      name: 'hello.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Imported\n'),
    });

    await expect(page.locator('.cm-content')).toContainText('# Imported');
    await expect(page.getByTestId('status-file')).toHaveText('hello.md');
  });

  test('prompts to recover an autosaved draft after a reload', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type('recovered text');
    await page.waitForTimeout(5500);

    page.once('dialog', (dialog) => void dialog.accept());
    await openMenu(page);
    await page.getByRole('button', { name: 'UNTITLED.TXT' }).click();
    await expect(page.locator('.cm-content')).toContainText('recovered text');
  });
});
