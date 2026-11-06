import { expect, test } from '@playwright/test';

test('boots and shows the TypeWraith title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('TypeWraith');
  await expect(page.getByTestId('title')).toHaveText('TypeWraith');
});
