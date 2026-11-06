import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('editor', () => {
  test('types text and moves with the diamond keys', async ({ page }) => {
    await openNewDocument(page);

    await page.keyboard.type('abc');
    await expect(page.getByTestId('status-column')).toHaveText('C 4');

    await page.keyboard.press('Control+s');
    await expect(page.getByTestId('status-column')).toHaveText('C 3');

    await page.keyboard.press('Control+d');
    await expect(page.getByTestId('status-column')).toHaveText('C 4');
  });

  test('marks a block, deletes it, and restores it with undo', async ({ page }) => {
    await openNewDocument(page, 'line one\nline two\n');
    const before = await page.locator('.cm-content').innerText();

    // Alt+QR (doc start), Alt+KB, ^QC (doc end), Alt+KK, Alt+KY in Compatible mode
    await page.keyboard.press('Alt+q');
    await page.keyboard.press('r');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('b');
    await page.keyboard.press('Control+q');
    await page.keyboard.press('c');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('k');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('y');

    await expect(page.locator('.cm-content')).toHaveText('');

    await page.keyboard.press('Control+u');
    const restored = await page.locator('.cm-content').innerText();
    expect(restored).toBe(before);
  });

  test('shows the Compatible prefix menu after the delay and hides it on Escape', async ({
    page,
  }) => {
    await openNewDocument(page);

    await page.keyboard.press('Alt+k');
    const menu = page.getByTestId('prefix-menu');
    await expect(menu).toBeVisible({ timeout: 2000 });
    await expect(menu).toContainText('Alt+K');

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('toggles overwrite with Insert and reports save', async ({ page }) => {
    await openNewDocument(page);

    await expect(page.getByTestId('status-overwrite')).toHaveText('INS');
    await page.keyboard.press('Insert');
    await expect(page.getByTestId('status-overwrite')).toHaveText('OVR');

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('s');
    await expect(page.getByTestId('status')).toContainText('Saved');
  });

  test('overwrites the next grapheme when overwrite is on', async ({ page }) => {
    await openNewDocument(page, 'abc');
    await page.keyboard.press('Alt+q');
    await page.keyboard.press('r');
    await page.keyboard.press('Insert');

    await page.keyboard.type('X');
    await expect(page.locator('.cm-content')).toHaveText('Xbc');
  });

  test('counts status columns in grapheme clusters', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.insertText('a\u0301b');
    await expect(page.getByTestId('status-column')).toHaveText('C 3');
  });
});
