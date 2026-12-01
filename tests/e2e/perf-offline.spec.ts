import { expect, test } from '@playwright/test';
import { openMenu, openNewDocument } from './helpers';

test('loads the app shell quickly', async ({ page }) => {
  await openMenu(page);
  const duration = await page.evaluate(
    () => performance.getEntriesByType('navigation')[0]?.duration ?? 0,
  );
  expect(duration).toBeLessThan(3000);
});

test('edits a 100k-character document without a stall', async ({ page }) => {
  await openMenu(page);
  const big = 'a'.repeat(100_000);
  await page.getByTestId('import-text-input').setInputFiles({
    name: 'big.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(big),
  });

  await expect
    .poll(async () => Number(await page.getByTestId('doc-length').innerText()), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(100_000);

  await page.locator('.cm-content').click();
  const start = Date.now();
  await page.keyboard.type('0123456789');
  expect(Date.now() - start).toBeLessThan(2000);
});

test('keeps editing when the network is offline', async ({ page }) => {
  await openNewDocument(page, 'offline text');
  await page.context().setOffline(true);

  await page.keyboard.type(' more');
  await expect(page.locator('.cm-content')).toContainText('offline text more');

  await page.keyboard.press('Alt+q');
  await page.keyboard.press('r');
  await page.keyboard.type('.ai tighten\nnetwork text\n\n');
  await page.keyboard.press('Alt+q');
  await page.keyboard.press('r');
  await page.keyboard.press('Alt+o');
  await page.keyboard.press('a');
  await page.getByRole('button', { name: 'Send to AI' }).click();
  await expect(page.getByTestId('status')).toContainText('AI error', { timeout: 10_000 });
});
