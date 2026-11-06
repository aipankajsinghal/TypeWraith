import { expect, test } from '@playwright/test';

test.describe('dot commands and export', () => {
  test('dims recognized dot lines but not unknown ones', async ({ page }) => {
    await page.goto('/');
    await page.locator('.cm-content').click();
    await page.keyboard.press('Alt+q');
    await page.keyboard.press('r');
    await page.keyboard.type('.ai tighten\nkeep this text\n.mystery x\n');

    const dimmed = page.locator('.cm-dot-line');
    await expect(dimmed).toHaveCount(1);
    await expect(page.locator('.cm-content')).toContainText('.mystery x');
  });

  test('exports markdown without directives but with unknown dots', async ({ page }) => {
    await page.goto('/');
    await page.locator('.cm-content').click();
    await page.keyboard.press('Alt+q');
    await page.keyboard.press('r');
    await page.keyboard.type('.ai tighten\nBody text\n.pa\n.unknown keep\n');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Markdown' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('typewraith.md');

    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    const content = Buffer.concat(chunks).toString('utf8');

    expect(content).toContain('Body text');
    expect(content).toContain('---');
    expect(content).toContain('.unknown keep');
    expect(content).not.toContain('.ai tighten');
  });
});
