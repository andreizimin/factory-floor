// The live-site check: opens the address in LIVE_URL after a deploy. Passes whatever the factory is doing.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RUN_DATA, stageName } from '../deploy/hosting';
import { accept } from '../src/feed/format';

const production = process.env['LIVE_STAGE'] === 'production';

// @spec HOST-040, HOST-041, HOST-044
test('the deployed version loads and shows the floor', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const answer = await page.goto('/');
  expect(answer!.status()).toBe(200);
  // names of files carry a fingerprint, so the same page is the same version
  expect(await answer!.text()).toBe(readFileSync(`${process.env['LIVE_DIST'] ?? 'dist'}/index.html`, 'utf8'));
  await expect(page.getByRole('heading', { name: 'Factory floor' })).toBeVisible();
  await expect(page.locator('canvas:visible').or(page.getByText('This browser cannot draw the floor.')).first()).toBeVisible();
  await page.waitForTimeout(3000);
  expect(errors).toEqual([]);
});

/** Asks as a browser does for a page of another site that wants the newest version. */
const fromAnotherSite = { origin: 'https://example.com', 'cache-control': 'max-age=0' };

// Pins feed § What it accepts against what the factory really sent.
// @spec HOST-011, HOST-013, HOST-015, HOST-042, HOST-044, HOST-045
test('the run data is there in a form the page accepts, or not there yet', async ({ request }) => {
  test.skip(!production, 'the run data belongs to production');
  const answer = await request.get(RUN_DATA, { headers: fromAnotherSite });
  expect([200, 404]).toContain(answer.status());
  expect(answer.headers()['access-control-allow-origin']).toBe('*');
  if (answer.status() === 404) return;
  expect(accept(await answer.json())).not.toBeNull();
});

// Production's rule is the same one, so this tries it before it gets there.
// @spec HOST-015, HOST-046
test('another site may read what the address gives, by the rule of the address itself', async ({ request }) => {
  test.skip(production, 'production is asked for the run data');
  const answer = await request.get('/', { headers: fromAnotherSite });
  expect(answer.headers()['access-control-allow-origin']).toBe('*');
  // the site's bucket names the methods too, and would hide that the rule does not work
  expect(answer.headers()['access-control-allow-methods']).toBeUndefined();
});

// Pins feed § The made-up day and board § The page.
// @spec FEED-030, BOARD-006, HOST-043
test('the demo is marked and can be switched off, and every stage but production names itself', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Factory floor' })).toBeVisible();
  const demo = page.getByRole('button', { name: 'Demo', exact: true });
  const ticket = page.locator('button[data-run]').filter({ hasText: 'DEMO-' });
  await expect(ticket).toHaveCount(0);
  await demo.click();
  await expect(page.locator('header .demo')).toBeVisible();
  await expect(ticket.first()).toBeVisible();
  await demo.click();
  await expect(page.locator('header .demo')).toBeHidden();
  await expect(ticket).toHaveCount(0);
  if (production) await expect(page.locator('[data-stage]')).toHaveCount(0);
  else await expect(page.locator('[data-stage]')).toHaveText(stageName(process.env['LIVE_STAGE'])!);
});
