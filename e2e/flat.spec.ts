import { expect, test as base, type Page } from '@playwright/test';
import type { Run } from '../src/feed/format';
import type { Place } from '../src/playback/places';
import type { View } from '../src/scene/view';
import { at, describedWith, LONGER, looked, nameOf, PLACES, placesFrom, reached, shipped, SHORTER } from '../src/testing/runs';

// The flat floor in a browser. What each box holds is tested without one, in src/flat.
// Nothing here looks at the 3D picture, so it is not painted.

const long = { title: 'Every list in the garden planner keeps its order when the page is opened once more' };
const runs: Run[] = [
  reached('intake', { id: 'first', ticket: 'ZZF-1' }), reached('gate', { id: 'a', ticket: 'ZZF-1234', project: 'software-factory', ...long }), reached('build', { id: 'b', ticket: 'ZZF-1235' }),
  reached('change-order', { id: 'asks', ticket: 'ZZF-1236', status: 'waiting-answer' }), reached('preview', { id: 'waits', ticket: 'ZZF-1237', status: 'waiting-approval', waits: [looked('change-order', 14, 20, false)] }),
  reached('check-and-record', { id: 'stopped', ticket: 'ZZF-1238', status: 'stopped' }), ...[10, 20, 30, 40, 50, 60].map((end) => shipped(`s${end}`, end)),
];
const test = base.extend<{ send: (runs: Run[], factory?: object) => void }>({
  send: [async ({ page, baseURL }, use) => {
    await page.addInitScript(() => {
      for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'] as const) WebGL2RenderingContext.prototype[draw] = () => undefined;
    });
    let file: object;
    let sent = 0;
    const send = (now: Run[], factory: object = describedWith()) => void (file = { format: 1, sentAt: at(90 + ++sent), runs: now, factory });
    send(runs);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route((url) => url.origin !== baseURL, (route) =>
      route.request().url().endsWith('/data/runs.json') ? route.fulfill({ json: file, headers: { 'access-control-allow-origin': '*' } }) : route.abort());
    await use(send);
    expect(errors).toEqual([]);
  }, { auto: true }],
});
test.describe.configure({ mode: 'parallel' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const flat = (page: Page) => page.getByRole('region', { name: 'The line, laid flat' });
const box = (page: Page, name: string) => flat(page).locator(`[data-box="${name}"]`);
const ticket = (page: Page, id: string) => flat(page).locator(`[data-ticket="${id}"]`);
const entry = (page: Page, id: string) => page.locator(`button[data-run="${id}"]`);
const view = (page: Page): Promise<View> => page.evaluate(() => window.floorView!());
const open = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(entry(page, 'a')).toBeVisible();
  await button(page, 'Flat view').press('Enter');
  await expect(flat(page)).toBeVisible();
};
/** Whether a box is whole within what the header, the buttons and an open panel leave of the screen. */
const inSight = (page: Page, name: string) => page.evaluate((n) => {
  const rect = (e: Element) => e.getBoundingClientRect();
  const b = rect(document.querySelector(`[data-box="${n}"]`)!);
  const over = [...document.querySelectorAll('header, .corner, aside, .how')].map(rect).filter((r) => r.width > 0);
  return b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && over.every((r) => b.right <= r.left || b.left >= r.right || b.bottom <= r.top || b.top >= r.bottom);
}, name);
/** Texts that are cut off or lie over another, and whether the page can be scrolled sideways. */
const faults = (page: Page) => page.evaluate(() => {
  const shown = (e: Element) => e.getClientRects().length > 0;
  const texts = [...document.querySelectorAll('.flat-floor :is(p, .step-name > span, .ticket b, .ticket span, h3:not(:has(button)))')].filter((e) => shown(e) && e.textContent);
  const boxes = texts.map((e) => ({ text: e.textContent, in: e.closest('[data-box]')!.getBoundingClientRect(), rects: [...e.getClientRects()], cut: e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' }));
  const found: string[] = [];
  for (const [i, a] of boxes.entries()) {
    if (a.cut || a.rects.some((r) => r.left < a.in.left || r.right > a.in.right + 0.5 || r.bottom > a.in.bottom + 0.5)) found.push(`cut: ${a.text}`);
    for (const b of boxes.slice(i + 1)) if (a.rects.some((r) => b.rects.some((q) => r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 3 && r.bottom > q.top + 3))) found.push(`over: ${a.text} / ${b.text}`);
  }
  const page = document.querySelector('#page')!;
  if (page.scrollWidth > page.clientWidth || document.documentElement.scrollWidth > innerWidth) found.push('sideways');
  return found;
});
/** How many arrows there are, and how many of them lie over a box. */
const arrows = (page: Page) => page.evaluate(() => {
  const rect = (e: Element) => e.getBoundingClientRect();
  const boxes = [...document.querySelectorAll('[data-box]')].map(rect);
  const arrows = [...document.querySelectorAll('.flat-floor .arrow')].map(rect).filter((r) => r.width > 0);
  return { arrows: arrows.length, over: arrows.filter((a) => boxes.some((b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1)).length };
});
const scrolled = (page: Page) => page.evaluate(() => document.querySelector('#page')!.scrollTop);

// @spec BOARD-087, SCENE-042
test('the button puts the flat floor in the place of the picture, which rests meanwhile, and back', async ({ page }) => {
  await page.goto('/');
  await expect(entry(page, 'a')).toBeVisible();
  const toggle = button(page, 'Flat view');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(flat(page)).toBeHidden();
  await entry(page, 'a').press('Enter');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(flat(page)).toBeVisible();
  await expect(page.locator('#names')).toBeHidden();
  await expect(page.locator('canvas').first()).toBeHidden();
  await expect(page.locator('aside:visible')).toHaveCount(1);
  const { frames } = await view(page);
  await page.waitForTimeout(700);
  expect((await view(page)).frames).toBe(frames);
  await toggle.press('Enter');
  await expect(flat(page)).toBeHidden();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect.poll(async () => (await view(page)).frames).toBeGreaterThan(frames);
  await expect(entry(page, 'a')).toHaveAttribute('aria-pressed', 'true');
  await toggle.press('Enter');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

// @spec BOARD-087, FLAT-014
test('a replay goes on at its moment when the viewer switches', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Replay').press('Enter');
  await button(page, 'Pause').press('Enter');
  const slider = page.getByRole('slider');
  await slider.fill('12');
  const moment = await slider.inputValue();
  const before = Object.keys((await view(page)).crates).sort();
  await button(page, 'Flat view').press('Enter');
  expect(await slider.inputValue()).toBe(moment);
  await expect(button(page, 'Play')).toBeVisible();
  expect((await flat(page).locator('[data-ticket]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset['ticket']!))).filter((id) => !before.includes(id))).toEqual([]);
  await button(page, 'Flat view').press('Enter');
  expect(await slider.inputValue()).toBe(moment);
});

// @spec FLAT-009, FLAT-012, BOARD-088
test('whatever is chosen has its box in sight, clear of its panel', async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await open(page);
  const sizes = isMobile ? [[360, 640], [390, 844], [430, 740]] : [[1024, 640], [1280, 800], [768, 1024]];
  for (const [width, height] of sizes as [number, number][]) {
    await page.setViewportSize({ width, height });
    for (const [id, home] of [['a', 'gate'], ['waits', 'behavior-barrier'], ['first', 'intake'], ['stopped', 'check-and-record'], ['s60', 'shipped'], ['s10', 'shipped']] as const) {
      // s10 is no longer among the five in the list.
      if (id === 's10') continue;
      await entry(page, id).press('Enter');
      const where = `${id}, ${width} × ${height}`;
      await expect.poll(() => inSight(page, home), where).toBe(true);
      await expect(ticket(page, id), where).toHaveAttribute('aria-pressed', 'true');
      const share = await page.evaluate(() => {
        const [header, panel] = ['header', 'aside:not([hidden])'].map((s) => document.querySelector(s)!.getBoundingClientRect()) as [DOMRect, DOMRect];
        return innerWidth <= innerHeight ? panel.height / (innerHeight - header.bottom) : 0;
      });
      expect(share, where).toBeLessThanOrEqual(0.5);
      await page.keyboard.press('Escape');
    }
    for (const place of ['check-and-record', 'intake', 'deploy-dev'] as Place[]) {
      await box(page, place).getByRole('button', { name: nameOf(place) }).press('Enter');
      await expect(page.locator('aside.step').getByRole('heading')).toHaveText(nameOf(place));
      await expect.poll(() => inSight(page, place), `${place}, ${width} × ${height}`).toBe(true);
      await expect(box(page, place)).toHaveClass(/chosen/);
      await page.keyboard.press('Escape');
    }
  }
});

// @spec FLAT-012, FLAT-009
test('a ticket that goes on is in the next box, keeps the focus and scrolls nothing', async ({ page, send }) => {
  await open(page);
  await ticket(page, 'b').focus();
  const before = await scrolled(page);
  send(runs.map((r) => (r.id === 'b' ? reached('gate', { id: 'b', ticket: 'ZZF-1235' }) : r)));
  await expect(box(page, 'gate').locator('[data-ticket="b"]')).toBeVisible({ timeout: 20_000 });
  await expect(ticket(page, 'b')).toBeFocused();
  expect(await scrolled(page)).toBe(before);
  await page.keyboard.press('Enter');
  await expect(page.locator('aside:visible')).toHaveCount(1);
});

// @spec FLAT-010
test('the boxes stand in two rows of five where there is room, and otherwise in one column', async ({ page }) => {
  await open(page);
  const spots = () => page.evaluate(() => [...document.querySelectorAll('[data-box]')].map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.left), Math.round(r.top)] as [number, number]));
  await page.setViewportSize({ width: 1280, height: 800 });
  const wide = await spots();
  expect(new Set(wide.slice(0, 5).map(([, y]) => y)).size).toBe(1);
  expect(new Set(wide.slice(5, 10).map(([, y]) => y)).size).toBe(1);
  expect(wide.slice(5, 10).map(([x]) => x)).toEqual(wide.slice(0, 5).map(([x]) => x));
  expect(wide.slice(0, 5).map(([x]) => x)).toEqual(wide.slice(0, 5).map(([x]) => x).sort((a, b) => a - b));
  expect(wide[10]![1]).toBeGreaterThan(wide[9]![1]);
  await page.setViewportSize({ width: 390, height: 740 });
  const tall = await spots();
  expect(new Set(tall.map(([x]) => x)).size).toBe(1);
  expect(tall.map(([, y]) => y)).toEqual(tall.map(([, y]) => y).sort((a, b) => a - b));
  // The arrows lie between the boxes they join.
  for (const [width, height] of [[1280, 800], [390, 740]] as const) {
    await page.setViewportSize({ width, height });
    const lies = await arrows(page);
    expect(lies).toEqual({ arrows: 11, over: 0 });
  }
});

// @spec FLAT-011, BOARD-088
test('no text is cut off or lies over another, at any size', async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await open(page);
  await entry(page, 'a').press('Enter');
  const panel = page.locator('aside:visible');
  for (const text of ['usual', 'twice as large']) {
    if (text !== 'usual') await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    for (const [width, height] of (isMobile ? [[360, 640], [390, 740], [740, 340]] : [[1024, 640], [1280, 800], [1920, 1080]]) as [number, number][]) {
      await page.setViewportSize({ width, height });
      expect(await faults(page), `${width} × ${height}, ${text}`).toEqual([]);
      if (width > height && width >= (text === 'usual' ? 1024 : 2048)) {
        const beside = (await panel.boundingBox())!.x;
        for (const e of [flat(page), page.locator('.list')]) expect((await e.boundingBox())!.x + (await e.boundingBox())!.width).toBeLessThanOrEqual(beside);
      }
    }
  }
});

// @spec FLAT-001, FLAT-002, FLAT-010, FLAT-011, FLAT-012, BOARD-112
test('another line is laid out as well, and a change is followed at once', async ({ page, send, isMobile }) => {
  test.setTimeout(240_000);
  await open(page);
  const word = { ...LONGER, steps: LONGER.steps.map((s) => (s.id === 'news' ? { ...s, name: 'Benachrichtigungsverarbeitungen', gate: true, backTo: 'build' } : s)) };
  const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-box]:not([data-box="shipped"])')].map((e) => e.getBoundingClientRect()).reduce<number[][]>((all, r) => (all.at(-1)?.[0] === Math.round(r.top) ? all.at(-1)!.push(r.left) : all.push([Math.round(r.top), r.left]), all), []).map((r) => r.length - 1));
  for (const [factory, wide] of [[word, [5, 5, 5]], [SHORTER, [5, 4]], [describedWith(), [5, 5]]] as const) {
    const { all, spots } = placesFrom(factory);
    send(runs, factory);
    await expect(flat(page).locator('[data-box]')).toHaveCount(all.length + 1, { timeout: 30_000 });
    await expect(flat(page).locator('.step-name > span:last-child')).toHaveText(spots.map((s) => s.name));
    for (const [width, height] of (isMobile ? [[360, 640], [740, 340]] : [[1024, 640], [1280, 800]]) as [number, number][]) {
      await page.setViewportSize({ width, height });
      const where = `${all.length} places, ${width}`;
      expect(await faults(page), where).toEqual([]);
      expect((await arrows(page)).over, where).toBe(0);
      if (width >= 1024) expect(await rows(), where).toEqual(wide);
      if (width < 400) expect(await rows(), where).toEqual(all.map(() => 1));
      const last = all.at(-1)!;
      await box(page, last).getByRole('button').first().press('Enter');
      if (width !== 740) await expect.poll(() => inSight(page, last), where).toBe(true);
      await page.keyboard.press('Escape');
    }
    if (factory === word) {
      await expect(box(page, 'safety')).toContainText('At the same time as The speed');
      await expect(box(page, 'news')).toContainText('Goes back to Build');
    }
  }
});

// @spec BOARD-093, BOARD-096
test('Back and Forward stay at one spot, and everything can be scrolled clear of them', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await open(page);
  const rects = () => page.evaluate(() => [...document.querySelectorAll('.stepper button')].map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.top, r.width, r.height].map(Math.round)));
  /** Scrolls it to its end, and says how far its last words end above the buttons, and whether the buttons can be pressed. */
  const clear = (scroller: string, last: string) => page.evaluate(([s, l]) => {
    const e = document.querySelector(s!)!;
    e.scrollTo(0, e.scrollHeight);
    const buttons = [...document.querySelectorAll('.stepper button')];
    const b = buttons.map((x) => x.getBoundingClientRect());
    const end = [...document.querySelectorAll(l!)].filter((x) => x.getBoundingClientRect().height > 0).at(-1)!.getBoundingClientRect();
    return {
      clear: end.bottom <= b[0]!.top || end.right <= b[0]!.left,
      pressed: buttons.every((x, i) => x.contains(document.elementFromPoint(b[i]!.left + b[i]!.width / 2, b[i]!.top + b[i]!.height / 2))),
      whole: b.every((r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width >= 44 && r.height >= 44),
    };
  }, [scroller, last]);
  const good = { clear: true, pressed: true, whole: true };
  for (const [width, height] of [[360, 550], [390, 844], [640, 340], [932, 430], [768, 1024], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    const at = await rects();
    await expect.poll(() => clear('#page', '.list button'), `${width}, the page`).toEqual(good);
    await entry(page, 'a').press('Enter');
    await expect.poll(() => clear('aside:not([hidden])', 'aside:not([hidden]) > *'), `${width}, a ticket`).toEqual(good);
    await button(page, 'Forward one step').press('Enter');
    await expect(page.locator('aside:visible').getByRole('heading')).toHaveText(nameOf(PLACES[0]!));
    await expect.poll(() => clear('aside:not([hidden])', 'aside:not([hidden]) > *'), `${width}, a step`).toEqual(good);
    expect(await rects(), `${width}`).toEqual(at);
    await page.keyboard.press('Escape');
    await button(page, 'Steps').press('Enter');
    await expect.poll(() => clear('.steps', '.steps button'), `${width}, the list`).toEqual(good);
    await button(page, 'Steps').press('Enter');
  }
});
// @spec FLAT-013
test('nothing in it moves by itself', async ({ page }) => {
  await page.goto('/');
  await expect(entry(page, 'a')).toBeVisible();
  await button(page, 'Flat view').press('Enter');
  await box(page, 'build').getByRole('button', { name: 'Build' }).press('Enter');
  await expect(page.locator('aside.step svg')).toBeVisible();
  expect(await flat(page).evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
  for (const place of PLACES) expect(await box(page, place).locator('svg').count()).toBe(1);
});
