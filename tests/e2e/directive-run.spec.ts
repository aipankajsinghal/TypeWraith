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
    await openNewDocument(page);
    await page.locator('.cm-content').fill('.ai tighten\nOld paragraph text.\n\n');

    await page.locator('.cm-line', { hasText: '.ai tighten' }).click();
    await expect(page.getByTestId('directive-bar')).toContainText('.ai tighten');
    await expect(page.getByTestId('directive-hint')).toContainText('Alt+O A');
    await expect(page.getByTestId('run-directive')).toBeEnabled();

    await page.getByTestId('run-directive').click();
    await page.getByRole('button', { name: 'Send to AI' }).click();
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
test('reviews the full continuation text before transferring it once (TW-03)', async ({ page }) => {
  let requests = 0;
  let outgoing: unknown;
  await page.route('**/v1/ai/stream', (route) => {
    requests += 1;
    outgoing = route.request().postDataJSON();
    return route.fulfill({ status: 503 });
  });
  const prose = 'First private paragraph.\n\nSecond private paragraph.';
  await openNewDocument(page, `${prose}\n\n.ghost 20`);
  const run = page.getByTestId('run-directive');
  await run.click();
  await expect(page.getByRole('dialog')).toContainText('Cloudflare Workers AI');
  await expect(page.getByTestId('ai-outgoing-text')).toHaveText(prose);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(requests).toBe(0);
  await run.click();
  await page.getByRole('button', { name: 'Send to AI' }).click();
  await expect.poll(() => requests).toBe(1);
  expect(outgoing).toEqual({
    directive: 'ghost',
    instruction: 'continue',
    text: prose,
    type: 'insert',
    words: 20,
  });
});
