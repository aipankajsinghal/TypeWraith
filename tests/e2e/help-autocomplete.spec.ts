import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('autocomplete and help', () => {
  test('completes an AI instruction from the dot line', async ({ page }) => {
    await openNewDocument(page);

    await page.keyboard.type('.ai t');
    await expect(page.locator('.cm-tooltip-autocomplete')).toBeVisible();
    await expect(page.locator('.cm-tooltip-autocomplete')).toContainText('tighten');
    await expect(page.locator('.cm-tooltip-autocomplete li[aria-selected]')).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(page.locator('.cm-content')).toContainText('.ai tighten');
    await expect(page.locator('.cm-tooltip-autocomplete')).toHaveCount(0);
  });

  test('opens help from the button and from Alt+H', async ({ page }) => {
    await openNewDocument(page);

    await page.getByTestId('help-button').click();
    await expect(page.getByTestId('help-overlay')).toBeVisible();
    await expect(page.getByTestId('help-overlay')).toContainText('KEYBOARD');
    await expect(page.getByTestId('help-overlay')).toContainText('DOT COMMANDS');
    await expect(page.getByTestId('help-overlay')).toContainText('Alt+O A');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('help-overlay')).toHaveCount(0);

    await page.locator('.cm-content').click();
    await page.keyboard.press('Alt+h');
    await expect(page.getByTestId('help-overlay')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('help-overlay')).toHaveCount(0);
  });
});
