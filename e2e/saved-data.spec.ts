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

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
// Controls are used with the keyboard: a click waits for several frames, which takes long where they are drawn slowly.
const run = (page: Page) => page.locator('button[data-run="a"]');

test.beforeEach(async ({ page, baseURL, isMobile }) => {
  // a smaller picture is drawn faster where there is no graphics chip, and its size does not matter here
  if (!isMobile) await page.setViewportSize({ width: 640, height: 400 });
  // nor does its painting, on either device
  await page.addInitScript(() => {
    for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'] as const) WebGL2RenderingContext.prototype[draw] = () => undefined;
  });
  const runs = [reached('gate', { id: 'a', ticket: 'APP-1' }), shipped('b', 10), shipped('c', 30)];
  await page.route((url) => url.origin !== baseURL, (route) =>
    route.request().url().endsWith('/data/runs.json') ? route.fulfill({ json: { format: 1, sentAt: at(90), runs }, headers: { 'access-control-allow-origin': '*' } }) : route.abort());
});

/** Looks now and after loading the page again, since leaving a page is a moment to save, too. */
async function expectNothingSaved(page: Page) {
  expect(await held(page)).toEqual(nothing);
  await page.reload();
  await expect(run(page)).toBeVisible();
  expect(await held(page)).toEqual(nothing);
  expect(await page.context().cookies()).toEqual([]);
}

// @spec BOARD-051
test('a replay and its controls save nothing on the device', async ({ page }) => {
  await page.goto('/');
  await expect(run(page)).toBeVisible();
  await button(page, 'Replay').press('Enter');
  await button(page, 'Pause').press('Enter');
  await page.getByRole('slider').fill('5');
  for (const speed of ['Half speed', '2 times speed', '4 times speed', '1 times speed']) await button(page, speed).press('Enter');
  await button(page, 'Play').press('Enter');
  await button(page, 'Live').press('Enter');
  await expectNothingSaved(page);
});

// @spec BOARD-051
test('a chosen run or step, the flat view, the explanation and the made-up day save nothing on the device', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Flat view').press('Enter');
  await expect(page.locator('.flat-floor')).toBeVisible();
  await button(page, 'Flat view').press('Enter');
  await run(page).press('Enter');
  await expect(page.locator('aside:visible')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await button(page, 'How it works').press('Enter');
  await button(page, 'Close the explanation').press('Enter');
  await button(page, 'Steps').press('Enter');
  await page.locator('button[data-step="gate"]').press('Enter');
  await expect(page.locator('aside.step')).toBeVisible();
  await button(page, 'Close the step').press('Enter');
  await button(page, 'Busy day').press('Enter');
  await expect(run(page)).toHaveCount(0);
  await page.locator('button[data-run]').first().press('Enter');
  await expect(page.locator('aside:visible')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await button(page, 'Busy day').press('Enter');
  await expect(run(page)).toBeVisible();
  await expectNothingSaved(page);
});

// @spec BOARD-051, BOARD-070
test('the invitation and the guided walk save nothing on the device, so the walk is offered again', async ({ page, isMobile }) => {
  // a lower screen has no room for the invitation
  if (!isMobile) await page.setViewportSize({ width: 640, height: 500 });
  await page.goto('/');
  await button(page, 'Not now').press('Enter');
  await expect(button(page, 'Start the walk')).toBeHidden();
  await expectNothingSaved(page);
  await button(page, 'Start the walk').press('Enter');
  await button(page, 'Pause').press('Enter');
  await button(page, 'Go on').press('Enter');
  await button(page, 'Leave the walk').press('Enter');
  await expect(button(page, 'Start the walk')).toBeHidden();
  await expectNothingSaved(page);
  await expect(button(page, 'Start the walk')).toBeVisible();
});

// What the tests above do not do could still save something, so the code may not even name a means of storing.
// @spec BOARD-051
test("the page's code names no means of storing", () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const inside = (folder: string) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));
  const files = [...['index.html', 'vite.config.ts', 'deploy/hosting.ts'].map((f) => join(root, f)), ...inside('src').filter((f) => !f.endsWith('.test.ts')), ...inside('public').filter((f) => !f.endsWith('.jpg'))];
  expect(files.length).toBeGreaterThan(15);
  const storing = /localStorage|sessionStorage|indexedDB|\bcookie|\bcaches\b|serviceWorker|getDirectory/i;
  expect(files.filter((f) => storing.test(readFileSync(f, 'utf8')))).toEqual([]);
});
