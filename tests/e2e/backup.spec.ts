import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openMenu } from './helpers';

test('the menu explains local storage and exports a backup', async ({ page }) => {
  await openMenu(page);
  await expect(page.getByTestId('trust-note')).toHaveText(
    'Documents are stored in this browser. Running an AI directive sends the text you approve to a remote service. Export to keep a copy.',
  );

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^typewraith-backup-\d{4}-\d{2}-\d{2}\.json$/);

  const path = await download.path();
  expect(path).not.toBeNull();
  const backup = JSON.parse(await readFile(path!, 'utf8')) as {
    app: string;
    documents: unknown[];
  };
  expect(backup.app).toBe('typewraith');
  expect(Array.isArray(backup.documents)).toBe(true);
});

test('imports a backup and shows its document', async ({ page }) => {
  await openMenu(page);
  const backup = {
    app: 'typewraith',
    version: 1,
    exportedAt: Date.now(),
    documents: [
      {
        id: 'restored-1',
        title: 'RESTORED.TXT',
        content: 'restored text',
        createdAt: 1,
        updatedAt: 1,
        committedAt: 1,
        committedRev: 1,
      },
    ],
    snapshots: [],
    drafts: [],
    preferences: [],
  };

  page.on('dialog', (dialog) => void dialog.accept());
  await page.locator('input[type="file"][accept=".json,application/json"]').setInputFiles({
    name: 'typewraith-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });

  await expect(page.getByTestId('opening-menu')).toContainText('RESTORED.TXT');
});
