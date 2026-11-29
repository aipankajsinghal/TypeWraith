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

async function runDirective(page: import('@playwright/test').Page) {
  await page.keyboard.press('Alt+o');
  await page.keyboard.press('a');
}

test.describe('AI ghost text', () => {
  test('streams a suggestion, accepts it as one edit, and undoes it', async ({ page }) => {
    await openWithDirective(page);
    await runDirective(page);

    await expect(page.locator('.cm-ghost-text')).toHaveText('A tighter, clearer version.');
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');
    await expect(page.locator('.cm-ghost-original').first()).toBeVisible();

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');

    const content = page.locator('.cm-content');
    await expect(content).toContainText('A tighter, clearer version.');
    await expect(content).not.toContainText('Old paragraph text.');
    await expect(page.locator('.cm-ghost-text')).toHaveCount(0);

    await page.keyboard.press('Control+u');
    await expect(content).toContainText('Old paragraph text.');
  });

  test('rejects with Escape without changing the document', async ({ page }) => {
    await openWithDirective(page);
    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');

    await page.keyboard.press('Escape');
    await expect(page.locator('.cm-ghost-text')).toHaveCount(0);
    await expect(page.getByTestId('status-ai')).toHaveText('AI idle');
    await expect(page.locator('.cm-content')).toContainText('Old paragraph text.');
  });

  test('invalidates a ready suggestion when the document changes', async ({ page }) => {
    await openWithDirective(page);
    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');

    await page.keyboard.type('X');
    await expect(page.locator('.cm-ghost-text')).toHaveCount(0);
    await expect(page.getByTestId('status')).toContainText('stale');
  });

  test('inserts a ghost continuation and undoes it', async ({ page }) => {
    await page.route('**/v1/ai/stream', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
    );
    await openNewDocument(page, '.ghost 20\n');

    await runDirective(page);
    await expect(page.locator('.cm-ghost-text')).toHaveText('A tighter, clearer version.');

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');
    await expect(page.locator('.cm-content')).toContainText('A tighter, clearer version.');
    await page.keyboard.press('Control+u');
    await expect(page.locator('.cm-content')).not.toContainText('A tighter, clearer version.');
  });

  test('runs again after a failed request instead of getting stuck', async ({ page }) => {
    let calls = 0;
    await page.route('**/v1/ai/stream', (route) => {
      calls += 1;
      if (calls === 1) {
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ error: { message: 'provider down' } }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'text/event-stream',
        body: SSE,
      });
    });

    await openNewDocument(page, '.ai tighten\nOld paragraph text.\n\n');
    await page.keyboard.press('Alt+q');
    await page.keyboard.press('r');

    await runDirective(page);
    await expect(page.getByTestId('status')).toContainText('provider down');

    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');
    await expect(page.locator('.cm-ghost-text')).toHaveText('A tighter, clearer version.');
  });
});
