import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.env['BASE_URL'] ?? 'https://typewraith.techadmin-e9e.workers.dev';
const out = 'docs/screenshots';
await mkdir(out, { recursive: true });
await mkdir('docs/.video', { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: 'docs/.video', size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
page.on('pageerror', (error) => console.error('pageerror', error.message));

await page.goto(base, { waitUntil: 'domcontentloaded' });
await page
  .getByTestId('boot')
  .waitFor({ state: 'visible', timeout: 5000 })
  .catch(() => {});
await page.waitForTimeout(600);
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'New document' }).waitFor();

await page.getByRole('button', { name: 'New document' }).click();
await page.locator('.cm-content').click();
await page.keyboard.type(
  '.he Draft — #\n.fo Page #\nThe door opened on a hallway that should not have existed.\n\n.ai tighten\nThe hallway was very long and it seemed to go on for a long time in a way that felt excessive and unnecessarily drawn out.\n\n.ghost 60\n',
  { delay: 6 },
);
await page.waitForTimeout(800);

await page.locator('.cm-line', { hasText: '.ai tighten' }).click();
await page.keyboard.press('Alt+o');
await page.keyboard.press('a');
await page.waitForFunction(
  // eslint-disable-next-line no-undef
  () => document.querySelector('[data-testid="status-ai"]')?.textContent?.includes('ready'),
  undefined,
  { timeout: 90000 },
);
await page.waitForTimeout(700);

await page.getByTestId('outline-toggle').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/hero.png` });
await page.screenshot({ path: `${out}/ghost-diff.png` });

await page.getByTestId('print-button').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/print.png` });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await page.getByTestId('preview-button').click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/preview.png` });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await page.getByTestId('help-button').click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/help.png` });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await page.getByTestId('focus-toggle').click();
await page.locator('.cm-line', { hasText: 'The door opened' }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/focus.png` });

const video = page.video();
await page.waitForTimeout(1200);
await context.close();
await browser.close();
console.log('video', video ? await video.path() : 'none');
