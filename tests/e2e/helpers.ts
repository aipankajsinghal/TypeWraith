import type { Page } from '@playwright/test';

export async function openMenu(page: Page): Promise<void> {
  await page.goto('/');
  await page
    .getByTestId('boot')
    .waitFor({ state: 'visible', timeout: 2000 })
    .catch(() => undefined);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New document' }).waitFor();
}

export async function openNewDocument(page: Page, initialText = ''): Promise<void> {
  await openMenu(page);
  await page.getByRole('button', { name: 'New document' }).click();
  await page.locator('.cm-content').click();
  if (initialText) await page.keyboard.type(initialText);
}
