import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { at, reached, shipped } from '../src/testing/runs';

// The factory's contract asks every web app for a standing test of the data it saves (CON-047).
// This page saves nothing on the device, and these tests keep it so. A change that makes the page save
// something has to replace them with a test that opens the page on data as earlier versions saved it.

/** Everything the browser holds for the page's address. */
const held = (page: Page) => page.evaluate(async () => {
  const files: string[] = [];
  // a private window may refuse the private file system, which then holds nothing
  const folder = await navigator.storage?.getDirectory?.().catch(() => null);
  if (folder) for await (const name of (folder as unknown as { keys(): AsyncIterable<string> }).keys()) files.push(name);
  return {
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    cookies: document.cookie,
    databases: (await indexedDB.databases()).map((d) => d.name),
    caches: await caches.keys(),
    files,
    workers: (await navigator.serviceWorker.getRegistrations()).length,
  };
});
const nothing = { local: [], session: [], cookies: '', databases: [], caches: [], files: [], workers: 0 };

// @spec BOARD-051
test('using the page saves nothing on the device', async ({ page, context, baseURL }) => {
  const runs = [reached('gate', { id: 'a', ticket: 'APP-1' }), shipped('b', 10), shipped('c', 30)];
  await page.route((url) => url.origin !== baseURL, (route) =>
    route.request().url().endsWith('/data/runs.json') ? route.fulfill({ json: { format: 1, sentAt: at(90), runs }, headers: { 'access-control-allow-origin': '*' } }) : route.abort());
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  /** Everything there is to use, live and in a replay. */
  const use = async () => {
    await page.locator('button[data-run]').first().click();
    await expect(page.locator('aside:visible')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await button('How it works').click();
    await button('Close the explanation').click();
    await button('Replay').click();
    await button('Pause').click();
    await page.getByRole('slider').fill('5');
    for (const speed of ['Half speed', '2 times speed', '4 times speed', '1 times speed']) await button(speed).click();
    await button('Play').click();
    await button('Live').click();
  };

  await page.goto('/');
  await expect(page.locator('button[data-run="a"]')).toBeVisible();
  await use();
  await button('Busy day').click();
  await expect(page.locator('button[data-run]').first()).toBeVisible();
  await page.locator('button[data-run]').first().click();
  await page.keyboard.press('Escape');
  await button('Busy day').click();
  await expect(page.locator('button[data-run="a"]')).toBeVisible();
  expect(await held(page)).toEqual(nothing);

  // leaving the page is a moment to save, too
  await page.reload();
  await expect(page.locator('button[data-run="a"]')).toBeVisible();
  expect(await held(page)).toEqual(nothing);
  expect(await context.cookies()).toEqual([]);
});

// What the test above does not do could still save something, so the code may not even name a means of storing.
// @spec BOARD-051
test("the page's code names no means of storing", () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const inside = (folder: string) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
  const files = [...['index.html', 'vite.config.ts', 'deploy/hosting.ts'].map((f) => join(root, f)), ...inside('src').filter((f) => !f.endsWith('.test.ts')), ...inside('public').filter((f) => !f.endsWith('.jpg'))];
  expect(files.length).toBeGreaterThan(15);
  const storing = /localStorage|sessionStorage|indexedDB|\bcookie|\bcaches\b|serviceWorker|getDirectory/i;
  expect(files.filter((f) => storing.test(readFileSync(f, 'utf8')))).toEqual([]);
});
