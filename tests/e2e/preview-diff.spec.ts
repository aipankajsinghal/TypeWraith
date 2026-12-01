import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

const SSE =
  'event: meta\ndata: {"requestId":"t","model":"mock"}\n\n' +
  'event: delta\ndata: {"text":"A tighter, "}\n\n' +
  'event: delta\ndata: {"text":"clearer version."}\n\n' +
  'event: done\ndata: {"finishReason":"stop"}\n\n';

async function openWithDirective(page: import('@playwright/test').Page) {
  await page.route('**/v1/ai/stream', (route) =>
    route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
  );
  await openNewDocument(page, '.ai tighten\nOld paragraph text.\n\n');
  await page.keyboard.press('Alt+q');
  await page.keyboard.press('r');
}

test.describe('preview and ghost diff', () => {
  test('shows source and rendered output side by side', async ({ page }) => {
    await openNewDocument(page, '# Title\n\n.ai tighten\nOld paragraph text.\n.pa\nLast line.');
    await page.getByTestId('preview-button').click();

    await expect(page.getByTestId('preview-modal')).toBeVisible();
    await expect(page.getByTestId('preview-source')).toContainText('.ai tighten');
    await expect(page.getByTestId('preview-rendered')).toContainText('Title');
    await expect(page.getByTestId('preview-rendered')).toContainText('Old paragraph text.');
    await expect(page.getByTestId('preview-rendered')).not.toContainText('.ai tighten');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('preview-modal')).toHaveCount(0);
  });

  test('shows a word diff and clears it on accept', async ({ page }) => {
    await openWithDirective(page);
    await page.keyboard.press('Alt+o');
    await page.keyboard.press('a');
    await page.getByRole('button', { name: 'Send to AI' }).click();

    await expect(page.getByTestId('ghost-diff')).toBeVisible();
    await expect(page.getByTestId('ghost-diff')).toContainText('A tighter');
    await expect(
      page.getByTestId('ghost-diff').locator('[data-diff="removed"]').first(),
    ).toContainText('Old');

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');
    await expect(page.getByTestId('ghost-diff')).toHaveCount(0);
    await expect(page.locator('.cm-content')).toContainText('A tighter, clearer version.');
  });

  test('clears the diff when the suggestion is rejected', async ({ page }) => {
    await openWithDirective(page);
    await page.keyboard.press('Alt+o');
    await page.keyboard.press('a');
    await page.getByRole('button', { name: 'Send to AI' }).click();
    await expect(page.getByTestId('ghost-diff')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('ghost-diff')).toHaveCount(0);
    await expect(page.locator('.cm-content')).toContainText('Old paragraph text.');
  });
});
