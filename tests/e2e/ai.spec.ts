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
  await page.getByRole('button', { name: 'Send to AI' }).click();
}

test.describe('AI ghost text', () => {
  test('accepts a rewrite and restores the exact draft with Alt+U', async ({ page }) => {
    await openWithDirective(page);
    const content = page.locator('.cm-content');
    const before = await content.innerText();
    await runDirective(page);

    await expect(page.locator('.cm-ghost-text')).toHaveText('A tighter, clearer version.');
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');
    await expect(page.locator('.cm-ghost-original').first()).toBeVisible();

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');

    await expect(content).toContainText('A tighter, clearer version.');
    await expect(content).not.toContainText('Old paragraph text.');
    await expect(page.locator('.cm-ghost-text')).toHaveCount(0);
    await expect(page.getByTestId('status')).toContainText('Alt+U to undo');

    await page.keyboard.press('Alt+u');
    await expect.poll(() => content.innerText()).toBe(before);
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
    await page.keyboard.press('Control+z');
    await expect(page.locator('.cm-content')).not.toContainText('A tighter, clearer version.');
  });

  test('keeps an accepted continuation on its own line (A-002)', async ({ page }) => {
    await page.route('**/v1/ai/stream', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
    );
    // No trailing newline after the directive: the natural state after typing it.
    await openNewDocument(page, 'Opening line.\n\n.ghost 20');

    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');

    const lines = (await page.locator('.cm-content').innerText()).split('\n');
    expect(lines).toContain('A tighter, clearer version.');
    // The directive line must stay intact rather than fusing with the insert.
    expect(lines).toContain('.ghost 20');
  });

  test('replaces only the paragraph, leaving the directive above it (A-003)', async ({ page }) => {
    await page.route('**/v1/ai/stream', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
    );
    // Directive directly above the prose with no blank line: the documented layout.
    await openNewDocument(page, '.ai tighten\nOld paragraph text.');

    // Put the caret inside the paragraph, not on the directive line.
    await page.locator('.cm-line', { hasText: 'Old paragraph' }).click();
    await expect(page.getByTestId('directive-target')).toContainText('Old paragraph text.');

    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');
    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');

    const content = page.locator('.cm-content');
    await expect(content).toContainText('A tighter, clearer version.');
    await expect(content).not.toContainText('Old paragraph text.');
    // The directive itself must survive the accept.
    await expect(content).toContainText('.ai tighten');
  });

  test('stays silent when Escape is pressed with no AI activity (A-020)', async ({ page }) => {
    await openNewDocument(page, 'Just prose.');

    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // Escape must not claim a rejection that never happened, and must not
    // touch the document or the AI state.
    await expect(page.getByTestId('status-ai')).toHaveText('AI idle');
    await expect(page.getByTestId('status')).not.toContainText('rejected');
    await expect(page.locator('.cm-content')).toContainText('Just prose.');
  });

  test('still reports a rejection when a suggestion is live', async ({ page }) => {
    await page.route('**/v1/ai/stream', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
    );
    await openNewDocument(page, '.ghost 20\n');
    await runDirective(page);
    await expect(page.getByTestId('status-ai')).toHaveText('AI ready');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('status')).toContainText('rejected');
    await expect(page.getByTestId('status-ai')).toHaveText('AI idle');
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
