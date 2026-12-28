// The live-site check: opens the address in LIVE_URL after a deploy. Passes whatever the factory is doing.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RUN_DATA } from '../deploy/hosting';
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

// Pins feed § What it accepts against what the factory really sent.
// @spec HOST-011, HOST-013, HOST-015, HOST-042, HOST-044
test('the run data is there in a form the page accepts, or not there yet', async ({ request }) => {
  test.skip(!production, 'the run data belongs to production');
  const answer = await request.get(RUN_DATA, { headers: { origin: 'https://example.com' } });
  expect([200, 404]).toContain(answer.status());
  if (answer.status() === 404) return;
  expect(accept(await answer.json())).not.toBeNull();
  expect(answer.headers()['access-control-allow-origin']).toBe('*');
});

// Pins feed § The made-up day.
// @spec FEED-033, HOST-043
test('the made-up day is on dev and not on production', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Factory floor' })).toBeVisible();
  await expect(page.getByRole('button', { name: /busy day/i })).toHaveCount(production ? 0 : 1);
});
