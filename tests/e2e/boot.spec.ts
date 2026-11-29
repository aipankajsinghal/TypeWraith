import { expect, test } from '@playwright/test';
import { openMenu } from './helpers';

test('boots with the generated key legend', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('TypeWraith');
  await expect(page.getByTestId('title')).toHaveText('TypeWraith');

  const keys = page.getByTestId('boot-keys');
  await expect(keys).toContainText('^E');
  await expect(keys).toContainText('^X');
  await expect(keys).toContainText('^S');
  await expect(keys).toContainText('^D');
  await expect(keys).toContainText('Alt+O A');
  await expect(keys).toContainText('Alt+K G');
  await expect(keys).toContainText('Alt+H');
});

test('opening menu points at the help overlay', async ({ page }) => {
  await openMenu(page);
  await expect(page.getByTestId('opening-menu')).toContainText(
    'Alt+H — keyboard and dot-command reference',
  );
  await expect(page.getByTestId('opening-menu')).toContainText(
    'SOME SOFTWARE HIDES A GAME. FIND THE 80s EASTER EGG.',
  );
});

test('Alt+H opens help from the opening menu as advertised', async ({ page }) => {
  await openMenu(page);

  await page.keyboard.press('Alt+h');
  await expect(page.getByTestId('help-overlay')).toBeVisible();
  await expect(page.getByTestId('help-overlay')).toContainText('KEYBOARD');

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('help-overlay')).toHaveCount(0);
});
