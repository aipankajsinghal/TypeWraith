import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('print preview', () => {
  test('honors headers, margins, page breaks, and footers', async ({ page }) => {
    await openNewDocument(
      page,
      '.he Draft #\n.lm 5\n.rm 10\nFirst paragraph.\n.pa\nSecond paragraph.\n.fo Page #',
    );

    await page.getByTestId('print-button').click();
    await expect(page.getByTestId('print-preview')).toBeVisible();
    const pages = page.getByTestId('print-page');
    await expect(pages).toHaveCount(2);

    await expect(pages.nth(0)).toContainText('Draft 1');
    await expect(pages.nth(0)).toContainText('First paragraph.');
    await expect(pages.nth(0)).toContainText('Page 1');
    await expect(pages.nth(0)).not.toContainText('.he Draft');

    await expect(pages.nth(1)).toContainText('Draft 2');
    await expect(pages.nth(1)).toContainText('Second paragraph.');
    await expect(pages.nth(1)).toContainText('Page 2');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('print-preview')).toHaveCount(0);
  });

  test('creates a print frame when printing', async ({ page }) => {
    await openNewDocument(page, 'Print me.');
    await page.getByTestId('print-button').click();
    await page.getByTestId('print-now').click();
    await expect(page.locator('iframe[aria-hidden="true"]')).toHaveCount(1);
  });
});
