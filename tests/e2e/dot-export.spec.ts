import { expect, test } from '@playwright/test';
import { openNewDocument } from './helpers';

test.describe('dot commands and export', () => {
  test('dims recognized dot lines but not unknown ones', async ({ page }) => {
    await openNewDocument(page);
    await page.keyboard.type('.ai tighten\nkeep this text\n.mystery x\n');

    const dimmed = page.locator('.cm-dot-line');
    await expect(dimmed).toHaveCount(1);
    await expect(page.locator('.cm-content')).toContainText('.mystery x');
  });

  test('exports markdown without directives but with unknown dots', async ({ page }) => {
    await openNewDocument(page);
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

    // A .pa directly under text must not become a setext heading underline (A-017).
    expect(content).not.toMatch(/[^\n]\n---/);
    expect(content).toContain('\n\n---\n\n');
  });
});
