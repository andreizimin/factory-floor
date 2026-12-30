import { expect, test as base, type Page } from '@playwright/test';
import type { PublicFile, Run } from '../src/feed/format';
import type { View } from '../src/scene/view';
import { at, describedWith, looked, reached, shipped } from '../src/testing/runs';

/** The page with the runs a test gives it; nothing else is reachable. */
const test = base.extend<{ factory: { send: (runs: Run[], ...approvals: string[]) => void; asked: number; elsewhere: string[] } }>({
  factory: async ({ page, baseURL }, use) => {
    let sent = 0;
    let file: PublicFile = { format: 1, sentAt: at(90), runs: [] };
    const factory = { send: (runs: Run[], ...approvals: string[]) => void (file = { format: 1, sentAt: at(90 + ++sent), runs, factory: describedWith(...approvals) }), asked: 0, elsewhere: [] as string[] };
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route((url) => url.origin !== baseURL, (route) => {
      if (route.request().url().endsWith('/data/runs.json')) {
        factory.asked++;
        return route.fulfill({ json: file, headers: { 'access-control-allow-origin': '*' } });
      }
      factory.elsewhere.push(route.request().url());
      return route.abort();
    });
    await use(factory);
    expect(errors).toEqual([]);
  },
});
const view = (page: Page): Promise<View> => page.evaluate(() => window.floorView!());
const entry = (page: Page, id: string) => page.locator(`button[data-run="${id}"]`);
const open = async (page: Page, id = 'a') => {
  await page.goto('/');
  await expect(entry(page, id)).toBeVisible();
  await expect.poll(async () => id in (await view(page)).crates).toBe(true);
};
/** Waits until the camera stands still: frames have been drawn since the last look, and it is where it was. */
const settled = async (page: Page) => {
  let last = { camera: '', frames: -1 };
  await expect.poll(async () => {
    const { camera, frames } = await view(page);
    if (frames <= last.frames + 1) return false;
    const now = { camera: JSON.stringify(camera), frames };
    const same = now.camera === last.camera;
    last = now;
    return same;
  }, { intervals: [300], timeout: 60_000 }).toBe(true);
};
/**
 * Stops the page's clock, which `page.clock.install()` has replaced, some time ahead of now. Without a graphics chip a
 * picture takes longer to draw than a thumbs up stands, so by the real clock a test could miss it.
 */
const stopClock = async (page: Page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 30_000));
/** Asks again and again, a second of the stopped clock later each time. */
const bySeconds = async (page: Page, look: () => Promise<unknown>, expected: unknown) => {
  await expect.poll(async () => {
    await page.clock.fastForward(1000);
    return look();
  }, { timeout: 90_000, intervals: [100] }).toEqual(expected);
};
const apart = (a: { x: number; y: number; z: number }, b: typeof a) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const several = [reached('gate', { id: 'a', ticket: 'APP-1' }), reached('preview', { id: 'b', ticket: 'APP-2', status: 'waiting-approval' }), shipped('c', 30)];
const wide = (page: Page) => page.viewportSize()!.width > page.viewportSize()!.height;

test.beforeEach(({ factory }) => factory.send(several));

// @spec SCENE-002, SCENE-010, SCENE-020
test('every place and crate is in the picture, with its name', async ({ page, factory }) => {
  await open(page);
  const v = await view(page);
  expect(Object.keys(v.places)).toHaveLength(10);
  for (const [id, ticket] of [['a', 'APP-1'], ['b', 'APP-2']] as const) expect(v.crates[id]!.texts).toEqual([ticket, ticket]);
  await expect(page.locator('[data-name]').filter({ hasText: 'APP-1' })).toHaveCount(1);
  expect(factory.elsewhere).toEqual([]);
});

// @spec SCENE-021
test('no names overlap', async ({ page }) => {
  await open(page);
  await settled(page);
  const boxes = await page.locator('[data-name]:visible').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
  expect(boxes.length).toBeGreaterThan(2);
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)));
});

// @spec SCENE-009, SCENE-023, BOARD-008
test('a person stands at the approvals, also when no run is open, and nowhere else', async ({ page, factory }) => {
  factory.send([shipped('c', 30)], 'change-order', 'preview');
  await page.goto('/');
  await expect(entry(page, 'c')).toBeVisible();
  await expect.poll(async () => (await view(page)).people).toEqual({ 'intent-barrier': 'calm', 'behavior-barrier': 'calm' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await settled(page);
  const names = page.locator('[data-place]:visible');
  const marked = await names.evaluateAll((all) => all.filter((e) => getComputedStyle(e, '::before').content !== 'none').map((e) => (e as HTMLElement).dataset['place']));
  expect(marked.sort()).toEqual(['behavior-barrier', 'intent-barrier']);
  const backgrounds = await names.evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(backgrounds).size).toBe(2);
  expect(await weakTexts(page)).toEqual([]);
  const boxes = await names.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)));
  await page.getByRole('button', { name: 'How it works' }).click();
  await expect(page.getByText('A person decides here').filter({ visible: true })).toHaveCount(2);
});

// @spec SCENE-009, SCENE-018
test('a person comes to a step that asks and goes when work goes on', async ({ page, factory }) => {
  await open(page);
  expect((await view(page)).people).toEqual({ 'behavior-barrier': 'calls' });
  factory.send([reached('gate', { id: 'a', ticket: 'APP-1', status: 'waiting-answer' }), ...several.slice(1)]);
  await expect.poll(async () => (await view(page)).people, { timeout: 30_000 }).toEqual({ gate: 'calls', 'behavior-barrier': 'calls' });
  factory.send(several);
  await expect.poll(async () => (await view(page)).people, { timeout: 30_000 }).toEqual({ 'behavior-barrier': 'calls' });
});

// Both rows, because the one at the back is close to the header.
// @spec SCENE-019, SCENE-024, SCENE-025, PLAY-034, BOARD-016
for (const [step, next, place] of [['change-order', 'build', 'intent-barrier'], ['preview', 'deploy-prod', 'behavior-barrier']] as const)
  test(`a thumbs up is in sight above ${place}`, async ({ page, factory }) => {
    await page.clock.install();
    factory.send([reached(step, { id: 'a', ticket: 'APP-1', status: 'waiting-approval' })]);
    await open(page);
    await settled(page);
    await stopClock(page);
    const after = reached(next, { id: 'a', ticket: 'APP-1' });
    const minute = step === 'preview' ? 50 : 10;
    factory.send([{ ...after, waits: [...after.waits.filter((w) => w.step !== step), looked(step, minute + 4, minute + 10, false)] }]);
    const look = () => page.evaluate((at) => {
      const thumb = window.floorView!().thumbs[at];
      if (!thumb || thumb.size < 0.9) return 'not yet';
      const [header, footer] = ['header', 'footer'].map((e) => document.querySelector(e)!.getBoundingClientRect());
      const names = [...document.querySelectorAll<HTMLElement>('[data-name]')].filter((e) => getComputedStyle(e).visibility === 'visible');
      return {
        reviewed: thumb.reviewed,
        inside: thumb.top >= header!.bottom && thumb.bottom <= footer!.top && thumb.left >= 0 && thumb.right <= innerWidth,
        words: document.querySelector('button[data-run="a"] small')!.textContent,
        inFront: names.filter((e) => {
          const box = e.getBoundingClientRect();
          const by = e.dataset['place'] ? thumb : thumb.eye;
          return box.left < by.right && box.right > by.left && box.top < by.bottom && box.bottom > by.top;
        }).map((e) => e.textContent),
      };
    }, place);
    await bySeconds(page, look, { reviewed: false, inside: true, words: 'Approved without looking', inFront: [] });
    await bySeconds(page, async () => Object.keys((await view(page)).thumbs), []);
  });

// Pins board § The page: where a panel stands on a tall screen. The first phone has the browser's bars, the second has none.
// @spec SCENE-025, SCENE-026, BOARD-016
for (const panel of ['a ticket', 'How it works'] as const)
  for (const size of [{ width: 390, height: 664 }, { width: 390, height: 844 }, { width: 820, height: 1180 }])
    test(`a thumbs up stays above the open panel of ${panel} on a screen of ${size.width} by ${size.height}, or only the words are there`, async ({ page, factory }) => {
      test.skip(wide(page), 'once is enough: the sizes are its own');
      await page.clock.install();
      await page.setViewportSize(size);
      factory.send([reached('change-order', { id: 'a', ticket: 'APP-1', status: 'waiting-approval' })]);
      await open(page);
      await (panel === 'a ticket' ? entry(page, 'a') : page.getByRole('button', { name: panel })).click();
      await expect(page.locator('.sheet:visible')).toHaveCount(1);
      await settled(page);
      await stopClock(page);
      factory.send([reached('build', { id: 'a', ticket: 'APP-1' })]);
      const look = () => page.evaluate(() => {
        if (document.querySelector('button[data-run="a"] small')!.textContent !== 'Approved') return 'not yet';
        const thumb = window.floorView!().thumbs['intent-barrier'];
        const top = document.querySelector('header')!.getBoundingClientRect().bottom;
        const bottom = [...document.querySelectorAll('.sheet')].map((e) => e.getBoundingClientRect()).find((r) => r.height)!.top;
        if (bottom - top < 60) return thumb ? 'a thumbs up without room' : 'only the words';
        if (!thumb || thumb.size < 0.9) return 'not yet';
        return thumb.top >= top - 1 && thumb.bottom <= bottom + 1 && thumb.left >= -1 && thumb.right <= innerWidth + 1 ? 'inside' : 'covered';
      });
      const expected = panel === 'How it works' && size.height === 664 ? 'only the words' : 'inside';
      await bySeconds(page, look, expected);
    });

// @spec SCENE-025, SCENE-026, BOARD-016
for (const size of [{ width: 844, height: 390 }, { width: 568, height: 320 }])
  test(`a phone held sideways, ${size.width} wide, shows a thumbs up inside the free part or only the words`, async ({ page, factory }) => {
    await page.clock.install();
    await page.setViewportSize(size);
    factory.send([reached('change-order', { id: 'a', ticket: 'APP-1', status: 'waiting-approval' })]);
    await open(page);
    await settled(page);
    await stopClock(page);
    factory.send([reached('build', { id: 'a', ticket: 'APP-1' })]);
    await bySeconds(page, () => page.evaluate(() => {
      const [header, footer] = ['header', 'footer'].map((s) => document.querySelector(s)!.getBoundingClientRect());
      const thumb = window.floorView!().thumbs['intent-barrier'];
      const inside = !!thumb && thumb.size > 0.9 && thumb.top >= header!.bottom - 1 && thumb.bottom <= footer!.top + 1;
      return [document.querySelector('button[data-run="a"] small')!.textContent, footer!.top - header!.bottom < 60 ? thumb === undefined : inside];
    }), ['Approved', true]);
  });

// @spec SCENE-030
test('the camera starts with the whole line, or on a tall screen with the crate that changed last', async ({ page }) => {
  await open(page);
  await settled(page);
  const v = await view(page);
  const { width, height } = page.viewportSize()!;
  const inside = (p: { x: number; y: number }) => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
  if (wide(page)) for (const [name, p] of Object.entries(v.places)) expect([name, inside(p)]).toEqual([name, true]);
  else expect(inside(v.crates['b']!)).toBe(true);
});

// Pins board § Choosing a run and scene § The camera against each other.
// @spec SCENE-032, SCENE-033, SCENE-034, SCENE-035, BOARD-020
test('a click chooses, a drag does not, and the camera follows and returns', async ({ page }) => {
  await open(page);
  await settled(page);
  const start = await view(page);
  const id = wide(page) ? 'a' : 'b';
  const { x, y } = start.crates[id]!;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await settled(page);
  const moved = await view(page);
  expect(apart(moved.camera, start.camera)).toBeGreaterThan(0.1);
  await page.waitForTimeout(1500);
  expect(apart((await view(page)).camera, moved.camera)).toBeLessThan(0.01);
  const now = moved.crates[id]!;
  await page.mouse.click(now.x, now.y);
  await expect(page.locator('aside:visible')).toHaveCount(1);
  await settled(page);
  expect(apart((await view(page)).target, moved.target)).toBeGreaterThan(0.1);
  await page.keyboard.press('Escape');
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await settled(page);
  expect(apart((await view(page)).camera, start.camera)).toBeLessThan(0.05);
});

// @spec SCENE-031
test('the camera stays above the floor and near it', async ({ page, isMobile }) => {
  // a smaller picture is drawn faster where there is no graphics chip; the test measures only against its size
  if (!isMobile) await page.setViewportSize({ width: 640, height: 400 });
  await open(page);
  await settled(page);
  const { width, height } = page.viewportSize()!;
  for (const dy of [-height, height]) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.down();
    await page.mouse.move(width / 2, height / 2 + dy, { steps: 8 });
    await page.mouse.up();
    await settled(page);
    expect((await view(page)).camera.y).toBeGreaterThan(0.5);
  }
  if (isMobile) return; // no wheel there
  const distance = async () => {
    const v = await view(page);
    return apart(v.camera, v.target);
  };
  const before = await distance();
  await page.mouse.move(width / 2, height / 2);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 500);
  await settled(page);
  expect(await distance()).toBeLessThan(before * 3);
  for (let i = 0; i < 16; i++) await page.mouse.wheel(0, -500);
  await settled(page);
  expect(await distance()).toBeGreaterThan(2);
});

// @spec SCENE-035, BOARD-004
test("a place's name opens its explanation", async ({ page }) => {
  await open(page);
  await settled(page);
  const name = page.locator('[data-name][data-place]:visible').first();
  const place = await name.getAttribute('data-place');
  await name.click();
  await expect(page.locator(`[data-how="${place}"]`)).toBeInViewport();
});

// @spec SCENE-036, PLAY-047
test('with less motion the camera changes place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await settled(page);
  await entry(page, 'a').click();
  const target = await page.evaluate(() => new Promise<View['target']>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(window.floorView!().target)))));
  await settled(page);
  expect(apart((await view(page)).target, target)).toBeLessThan(0.05);
});

// @spec SCENE-042, FEED-003, FEED-004
test('a hidden page neither draws nor asks', async ({ page, factory }) => {
  await open(page);
  const hide = (hidden: boolean) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await hide(true);
  await page.waitForTimeout(300);
  const [frames, asked] = [(await view(page)).frames, factory.asked];
  await page.waitForTimeout(6500);
  expect([(await view(page)).frames, factory.asked]).toEqual([frames, asked]);
  await hide(false);
  await expect.poll(() => factory.asked).toBe(asked + 1);
  await expect.poll(async () => (await view(page)).frames).toBeGreaterThan(frames);
});

const cannotDraw = 'This browser cannot draw the floor. The list has the same information.';
// @spec SCENE-043, BOARD-034
test('without 3D the list stands in', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof get;
  });
  await page.goto('/');
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await entry(page, 'a').click();
  await expect(page.locator('aside:visible')).toHaveCount(1);
});
// @spec SCENE-043, BOARD-034
test('when 3D is lost the list stands in', async ({ page }) => {
  await open(page);
  await page.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await entry(page, 'a').click();
  await expect(page.locator('aside:visible')).toHaveCount(1);
});

// The browser says that 3D is lost only after a frame may have been drawn without it.
// @spec SCENE-043
test('losing 3D just before a frame is drawn raises no error', async ({ page }) => {
  await page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window);
    let lost = false;
    window.requestAnimationFrame = (draw) => next((now) => {
      const canvas = document.querySelector('canvas');
      if (canvas && !lost) {
        lost = true;
        canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext();
      }
      draw(now);
    });
  });
  await page.goto('/');
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await entry(page, 'a').click();
  await expect(page.locator('aside:visible')).toHaveCount(1);
});

// @spec FEED-030, FEED-035, BOARD-005
test('the made-up day replaces the real runs and gives them back', async ({ page }) => {
  await open(page);
  const day = page.getByRole('button', { name: /busy day/i });
  await day.click();
  await expect(page.getByText(/everything shown is made up/i)).toBeVisible();
  await expect(entry(page, 'a')).toHaveCount(0);
  await expect(page.locator('button[data-run]').first()).toBeVisible();
  await day.click();
  await expect(entry(page, 'a')).toBeVisible();
  await expect(page.locator('button[data-run]')).toHaveCount(several.length);
});

// @spec PLAY-021, BOARD-012
test('a run that moves is followed by its crate and its words', async ({ page, factory }) => {
  await open(page);
  factory.send([reached('deploy-dev', { id: 'a', ticket: 'APP-1' }), ...several.slice(1)]);
  await expect(entry(page, 'a')).toContainText('Moving to Deploy to dev', { timeout: 30_000 });
  await expect(entry(page, 'a')).not.toContainText('Moving to');
  await expect(entry(page, 'a')).toContainText('Deploy to dev');
});

// @spec BOARD-040
test('everything can be reached and used with a keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has no Tab key');
  await open(page);
  const all = await page.locator('button:visible, input:visible, a:visible').evaluateAll((es) => es.map((e) => e.getAttribute('data-run') ?? e.getAttribute('data-place') ?? e.getAttribute('aria-label') ?? e.textContent!.trim()));
  const reachedKeys = new Set<string>();
  for (let i = 0; i < all.length + 5; i++) {
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const e = document.activeElement!;
      const s = getComputedStyle(e);
      return { key: e.getAttribute('data-run') ?? e.getAttribute('data-place') ?? e.getAttribute('aria-label') ?? e.textContent!.trim(), marked: e === document.body || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) };
    });
    expect(focus).toMatchObject({ marked: true });
    reachedKeys.add(focus.key);
  }
  expect(all.filter((k) => !reachedKeys.has(k))).toEqual([]);
  await entry(page, 'a').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('aside:visible')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await expect(entry(page, 'a')).toBeFocused();
});

// @spec BOARD-043
test('nothing scrolls sideways', async ({ page }) => {
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await entry(page, 'a').click();
  expect(await over()).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  expect(await over()).toBeLessThanOrEqual(0);
  // text really follows the size, and is not cut off
  const cut = await page.locator('button[data-run]').evaluateAll((es) => es.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  expect(cut).toBe(0);
});

// The picture behind a text can be dark or bright, so a text needs enough behind it for both.
const weakTexts = (page: Page) => page.evaluate(() => {
  type C = [number, number, number, number];
  const parse = (s: string): C => {
    const n = s.match(/[\d.]+/g)!.map(Number);
    return [n[0]!, n[1]!, n[2]!, n[3] ?? 1];
  };
  const over = (a: C, b: C): C => [0, 1, 2].map((i) => a[i]! * a[3] + b[i]! * (1 - a[3])).concat(1) as C;
  const light = (c: C) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => sum + k * ((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(c[i]! / 255), 0);
  const out: string[] = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement!;
    if (!walk.currentNode.textContent!.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.getBoundingClientRect().width < 2) continue;
    const layers: C[] = [];
    for (let p: Element | null = e; p; p = p.parentElement) layers.push(parse(getComputedStyle(p).backgroundColor));
    const solid = layers.findIndex((l) => l[3] === 1);
    const inPage = solid >= 0 && ![document.body, document.documentElement].includes([...(function* () { for (let p: Element | null = e; p; p = p.parentElement) yield p; })()][solid] as HTMLElement);
    for (const base of inPage ? [layers[solid]!] : ([[0, 0, 0, 1], [255, 255, 255, 1]] as C[])) {
      const behind = (inPage ? layers.slice(0, solid) : layers.filter((l) => l[3] < 1)).reduceRight<C>((b, l) => over(l, b), base);
      const [a, b] = [light(over(parse(getComputedStyle(e).color), behind)), light(behind)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) out.push(`${walk.currentNode.textContent!.trim().slice(0, 40)}: ${ratio.toFixed(1)}`);
    }
  }
  return out;
});

// @spec BOARD-045
test('text stands out from what is behind it', async ({ page }) => {
  await open(page);
  await entry(page, 'a').click();
  await settled(page);
  expect(await weakTexts(page)).toEqual([]);
});

// @spec BOARD-007, BOARD-040, BOARD-043, BOARD-045
test('before a run has ended the page says that there is nothing to replay', async ({ page, factory, isMobile }) => {
  factory.send(several.slice(0, 2));
  await open(page);
  const replay = page.getByRole('button', { name: 'Replay', exact: true });
  const reason = page.getByText('Nothing to replay yet', { exact: true });
  await expect(replay).toHaveAttribute('aria-disabled', 'true');
  await expect(replay).toHaveAccessibleDescription('Nothing to replay yet');
  const color = (name: string) => page.getByRole('button', { name, exact: true }).evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).cursor]);
  const [[soft, cursor], [usual]] = [await color('Replay'), await color('How it works')];
  expect(soft).not.toBe(usual);
  expect(cursor).not.toBe('pointer');
  if (!isMobile) {
    await page.getByRole('button', { name: 'Live', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(replay).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(replay).toHaveAttribute('aria-pressed', 'false');
  }
  expect(await weakTexts(page)).toEqual([]);
  const fits = async () => {
    await expect(reason).toBeInViewport({ ratio: 1 });
    expect(await reason.evaluate((e) => {
      const [own, choice] = [e.getBoundingClientRect(), document.querySelector('[aria-label="What the floor shows"]')!.getBoundingClientRect()];
      return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, cut: e.scrollWidth > e.clientWidth + 1, under: own.top >= choice.bottom && own.left < choice.right && own.right > choice.left };
    })).toEqual({ over: 0, cut: false, under: true });
  };
  await fits();
  for (const [width, height] of [[360, 740], [740, 360], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await fits();
  }
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  await fits();
  factory.send(several);
  await expect(reason).toBeHidden({ timeout: 30_000 });
  await expect(replay).not.toHaveAttribute('aria-disabled', 'true');
  await expect(replay).toHaveAccessibleDescription('');
});

// @spec BOARD-044
test('text from the data is never read as HTML', async ({ page, factory }) => {
  const bad = '<img src=x onerror="window.hacked=1">';
  factory.send([reached('gate', { id: 'a', ticket: bad, title: bad, project: bad })]);
  await open(page);
  await entry(page, 'a').click();
  await expect(entry(page, 'a')).toContainText(bad);
  expect(await page.evaluate(() => 'hacked' in window || document.querySelector('img') !== null)).toBe(false);
});

// The build under test says "LOCAL"; a ticket's name can be longer.
// @spec BOARD-006, BOARD-043
test('a long name of a stage fits beside the title', async ({ page }) => {
  await open(page);
  const marker = page.locator('[data-stage]');
  await expect(marker).toHaveText('LOCAL');
  await marker.evaluate((e) => (e.textContent = 'ZZF-1100'));
  const fits = async () => {
    await expect(marker).toBeInViewport({ ratio: 1 });
    expect(await marker.evaluate((e) => {
      const [title, own] = [document.querySelector('h1')!.getBoundingClientRect(), e.getBoundingClientRect()];
      return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, cut: e.scrollWidth > e.clientWidth + 1, beside: own.left >= title.right && own.top < title.bottom && own.bottom > title.top };
    })).toEqual({ over: 0, cut: false, beside: true });
  };
  for (const [width, height] of [[360, 740], [740, 360], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await fits();
  }
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  await fits();
});
