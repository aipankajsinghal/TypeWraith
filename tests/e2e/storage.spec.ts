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
test('retains edits made during Save and Done (TW-01)', async ({ page }) => {
  await openNewDocument(page, 'earlier version');
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'documents') {
        IDBObjectStore.prototype.put = put;
        document.execCommand('insertText', false, ' plus new edit');
      }
      return put.apply(this, args);
    };
  });
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('d');
  await expect(page.getByTestId('status')).toContainText('Newer edits still need saving');
  await expect(page.locator('.cm-content')).toHaveText('earlier version plus new edit');
  await page.reload();
  await page.getByRole('button', { name: 'Skip' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'UNTITLED.TXT' }).click();
  await expect(page.locator('.cm-content')).toHaveText('earlier version plus new edit');
});

test('keeps both manuscripts when a stale tab saves (TW-02)', async ({ page, context }) => {
  await openNewDocument(page, 'original');
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('d');
  const second = await context.newPage();
  await openMenu(second);
  for (const tab of [page, second]) await tab.getByRole('button', { name: 'UNTITLED.TXT' }).click();
  await page.locator('.cm-content').fill('first tab');
  await second.locator('.cm-content').fill('second tab');
  await page.keyboard.press('Alt+k');
  await page.keyboard.press('d');
  await expect(page.getByTestId('opening-menu')).toBeVisible();
  second.once('dialog', (dialog) => {
    expect(dialog.message()).toContain('separate copy');
    return dialog.accept();
  });
  await second.keyboard.press('Alt+k');
  await second.keyboard.press('d');
  await expect(second.getByTestId('opening-menu')).toBeVisible();
  await second.getByRole('button', { name: 'UNTITLED.TXT', exact: true }).click();
  await expect(second.locator('.cm-content')).toHaveText('first tab');
  await second.locator('.cm-content').click();
  await second.keyboard.press('Alt+k');
  await second.keyboard.press('q');
  await second.getByRole('button', { name: 'Recovered — UNTITLED.TXT' }).click();
  await expect(second.locator('.cm-content')).toHaveText('second tab');
});
