import { expect, test } from '@playwright/test';
import { openMenu } from './helpers';

test('theme choice persists across reloads', async ({ page }) => {
  await openMenu(page);
  await page.getByRole('button', { name: 'amber', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'amber');

  await openMenu(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'amber');
});
