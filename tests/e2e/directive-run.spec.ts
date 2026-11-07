import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

const SSE =
  'event: meta\ndata: {"requestId":"t","model":"mock"}\n\n' +
  'event: delta\ndata: {"text":"A tighter, "}\n\n' +
  'event: delta\ndata: {"text":"clearer version."}\n\n' +
  'event: done\ndata: {"finishReason":"stop"}\n\n';

test.describe('directive run control', () => {
  test('shows the control and hint whenever a directive is under the caret', async ({ page }) => {
    await page.route('**/v1/ai/stream', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: SSE }),
    );
    await openNewDocument(page, '.ai tighten\nOld paragraph text.\n\n');

    await page.locator('.cm-line', { hasText: '.ai tighten' }).click();
    await expect(page.getByTestId('directive-bar')).toContainText('.ai tighten');
    await expect(page.getByTestId('directive-hint')).toContainText('Alt+O A');
    await expect(page.getByTestId('run-directive')).toBeEnabled();

    await page.getByTestId('run-directive').click();
    await expect(page.getByTestId('directive-hint')).toContainText('Ready');
    await expect(page.getByTestId('ghost-diff')).toBeVisible();

    await page.keyboard.press('Alt+k');
    await page.keyboard.press('g');
    await expect(page.locator('.cm-content')).toContainText('A tighter, clearer version.');
  });

  test('keeps a hint visible when no directive is under the caret', async ({ page }) => {
    await openNewDocument(page, 'Just prose.');
    await expect(page.getByTestId('directive-hint')).toContainText('caret');
    await expect(page.getByTestId('run-directive')).toHaveCount(0);
  });

  test('disables the control when the directive has no target', async ({ page }) => {
    await openNewDocument(page, '.ai tighten\n');
    await expect(page.getByTestId('directive-bar')).toContainText('.ai tighten');
    await expect(page.getByTestId('run-directive')).toBeDisabled();
    await expect(page.getByTestId('directive-hint')).toContainText('Add a paragraph');
  });
});
