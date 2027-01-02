import { expect, test as base, type Page } from '@playwright/test';
import type { PublicFile, Run } from '../src/feed/format';
import type { Place } from '../src/playback/places';
import type { View } from '../src/scene/view';
import { at, describedAs, describedWith, LONGER, looked, nameOf, PLACES, placesFrom, reached, shipped, SHORTER, wordsAt } from '../src/testing/runs';

/** The page with the runs a test gives it; nothing else is reachable. */
const test = base.extend<{ factory: { send: (runs: Run[], ...approvals: string[]) => void; line: (factory: object, runs: Run[]) => void; asked: number; elsewhere: string[] } }>({
  factory: async ({ page, baseURL, isMobile }, use, { tags }) => {
    // Painting takes most of the time where there is no graphics chip, and few tests are about the picture. So everything
    // runs but the painting, except in tests tagged @painted, and on the phone also in those tagged @painted-on-phone.
    if (!tags.includes('@painted') && !(isMobile && tags.includes('@painted-on-phone'))) await page.addInitScript(() => {
      for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'] as const) WebGL2RenderingContext.prototype[draw] = () => undefined;
    });
    let sent = 0;
    let file: PublicFile = { format: 1, sentAt: at(90), runs: [] };
    const line = (described: object, runs: Run[]) => void (file = { format: 1, sentAt: at(90 + ++sent), runs, factory: described });
    const factory = { line, send: (runs: Run[], ...approvals: string[]) => line(describedWith(...approvals), runs), asked: 0, elsewhere: [] as string[] };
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
/** Milliseconds from one of the page's requests to the next. */
const ASKS = 5000;
const apart = (a: { x: number; y: number; z: number }, b: typeof a) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** The camera is where it goes at once. For tests that look only at where it ends up: gliding there takes long where there is no graphics chip. */
const jump = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });
const stepsButton = (page: Page) => page.getByRole('button', { name: 'Steps', exact: true });
const stepList = (page: Page) => page.getByRole('navigation', { name: 'Steps' });
const stepItem = (page: Page, place: Place) => page.locator(`button[data-step="${place}"]`);
const stepPanel = (page: Page) => page.locator('aside.step');
/** Chooses a step in the list, which on a small screen has closed since the last one. With the keyboard, because a click waits for several frames. */
const pick = async (page: Page, place: Place) => {
  if (!(await stepList(page).isVisible())) await stepsButton(page).press('Enter');
  await stepItem(page, place).press('Enter');
  await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf(place));
};
/** What the header, the footer and everything open at the sides leave free, as the viewer sees it. */
const freePart = (page: Page) => page.evaluate(() => {
  const box = (s: string) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0);
  const [aside, list] = [box('aside'), box('nav')];
  const under = innerWidth <= innerHeight;
  return { top: box('header')!.bottom, bottom: aside && under ? aside.top : box('footer')!.top, left: list?.right ?? 0, right: aside && !under ? aside.left : innerWidth };
});
type Box = { left: number; right: number; top: number; bottom: number };
const expectInside = (what: string, b: Box, free: Box) => expect([what, b.left >= free.left - 1, b.right <= free.right + 1, b.top >= free.top - 1, b.bottom <= free.bottom + 1]).toEqual([what, true, true, true, true]);
/** The machine and its name are whole within the free part, and its middle is near the machine's. */
const expectShown = async (page: Page, place: Place) => {
  const free = await freePart(page);
  const step = (await view(page)).chosenStep!;
  expectInside(place, step, free);
  const name = page.locator(`[data-place="${place}"]`);
  await expect(name).toBeVisible();
  expectInside(`${place}'s name`, await name.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect), free);
  expect(Math.abs((step.left + step.right) / 2 - (free.left + free.right) / 2)).toBeLessThan((free.right - free.left) * 0.15);
  // no other place's name stands on the machine or just above it, as if it were the machine's
  const others = await page.locator(`[data-place]:not([data-place="${place}"]):visible`).evaluateAll((es) => es.map((e) => ({ name: e.textContent, ...(e.getBoundingClientRect().toJSON() as DOMRect) })));
  expect([place, others.filter((o) => o.right > step.left + 1 && o.left < step.right - 1 && o.bottom > step.top - 47 && o.top < step.bottom - 1).map((o) => o.name)]).toEqual([place, []]);
};
/** The lines of the words in a step's panel, and the panel's upper and lower edge. */
const wordLines = (page: Page) => stepPanel(page).evaluate((e) => {
  const rects = [...e.querySelectorAll('.words p')].flatMap((p) => {
    const range = document.createRange();
    range.selectNodeContents(p.firstChild!);
    return [...range.getClientRects()];
  });
  const { top, bottom } = e.getBoundingClientRect();
  return { top, bottom, heading: e.querySelector('h2')!.getBoundingClientRect().top, lines: [...new Set(rects.map((r) => Math.round(r.bottom)))] };
});
const angle = ({ camera: c, target: t }: View) => Math.atan2(c.x - t.x, c.z - t.z);
const no3d = (page: Page) => page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
    return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
  } as typeof get;
});
const several = [reached('gate', { id: 'a', ticket: 'APP-1' }), reached('preview', { id: 'b', ticket: 'APP-2', status: 'waiting-approval' }), shipped('c', 30)];
const wide = (page: Page) => page.viewportSize()!.width > page.viewportSize()!.height;

// Each test has a page and data of its own, so all workers share this file, by far the longest.
test.describe.configure({ mode: 'parallel' });
test.beforeEach(({ factory }) => factory.send(several));

// @spec SCENE-002, SCENE-010, SCENE-020
test('every place and crate is in the picture, with its name', { tag: '@painted' }, async ({ page, factory }) => {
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
test('a person comes to a step that asks and goes when work goes on', { tag: '@painted-on-phone' }, async ({ page, factory }) => {
  await open(page);
  expect((await view(page)).people).toEqual({ 'intent-barrier': 'calm', 'behavior-barrier': 'calls' });
  factory.send([reached('gate', { id: 'a', ticket: 'APP-1', status: 'waiting-answer' }), ...several.slice(1)]);
  await expect.poll(async () => (await view(page)).people, { timeout: 30_000 }).toEqual({ 'intent-barrier': 'calm', gate: 'calls', 'behavior-barrier': 'calls' });
  factory.send(several);
  await expect.poll(async () => (await view(page)).people, { timeout: 30_000 }).toEqual({ 'intent-barrier': 'calm', 'behavior-barrier': 'calls' });
});

// Both rows, because the one at the back is close to the header.
// @spec SCENE-019, SCENE-024, SCENE-025, PLAY-034, BOARD-016
for (const [step, next, place] of [['change-order', 'build', 'intent-barrier'], ['preview', 'deploy-prod', 'behavior-barrier']] as const)
  test(`a thumbs up is in sight above ${place}`, { tag: '@painted-on-phone' }, async ({ page, factory }) => {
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

const hint = (page: Page) => page.getByText('Drag to look around');
const upright = [[360, 550], [390, 664], [768, 1024]] as const;
/** The names shown on the picture, with where they are. */
const shownNames = (page: Page): Promise<Record<string, Box>> => page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-name]')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => [e.dataset['name'], e.getBoundingClientRect().toJSON() as DOMRect])));
const apartFrom = (a: Box, b: Box) => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;

// Pins board § The page and scene § The camera against each other.
// @spec SCENE-030, SCENE-022, BOARD-086
test('without a crate a tall screen opens where the line begins, and says how to move it', async ({ page, factory }) => {
  await jump(page);
  for (const [width, height] of upright) {
    await page.setViewportSize({ width, height });
    factory.send([]);
    await page.goto('/');
    await expect(hint(page)).toBeVisible();
    await expect(page.getByText('No runs yet.')).toBeVisible();
    await settled(page);
    const free = await freePart(page);
    const { start } = await view(page);
    expectInside(`the belt's beginning at ${width}`, { left: start.belt.x, right: start.belt.x, top: start.belt.y, bottom: start.belt.y }, free);
    const names = await shownNames(page);
    expect(Object.keys(names)).toEqual(expect.arrayContaining(['intake', ...(width >= 375 ? ['check-and-record'] : [])]));
    const [told, steps] = await Promise.all([hint(page), stepsButton(page)].map((e) => e.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect)));
    expect([width, apartFrom(start.machine, steps!)]).toEqual([width, true]);
    expectInside('the hint', told!, free);
    expect([width, ...Object.entries({ ...names, steps: steps! }).filter(([, b]) => !apartFrom(told!, b)).map(([name]) => name)]).toEqual([width]);
  }
  // the first crate to come takes the camera along
  factory.send([reached('preview', { id: 'first' })]);
  await expect.poll(async () => 'first' in (await view(page)).crates, { timeout: 30_000 }).toBe(true);
  await settled(page);
  const { x, y } = (await view(page)).crates['first']!;
  expectInside('the first crate', { left: x, right: x, top: y, bottom: y }, await freePart(page));
  await expect(hint(page)).toBeVisible();
});

// @spec BOARD-086, SCENE-058
test('a drag takes the hint away for good; a tap, a choice and a wide screen do not bring it back', async ({ page, isMobile }) => {
  await jump(page);
  if (!isMobile) {
    await open(page);
    await expect(hint(page)).toBeHidden();
  }
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page);
  await expect(hint(page)).toBeVisible();
  await settled(page);
  // a tap on the hint is a tap on the picture beneath it
  const told = (await hint(page).boundingBox())!;
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName, [told.x + told.width / 2, told.y + told.height / 2])).toBe('CANVAS');
  const { x, y } = (await view(page)).crates['b']!;
  await page.mouse.click(x, y);
  await expect(page.locator('aside:visible')).toBeVisible();
  await expect(hint(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(hint(page)).toBeVisible();
  await pick(page, 'gate');
  await expect(hint(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(hint(page)).toBeVisible();
  await page.mouse.move(told.x + 20, told.y + 5);
  await page.mouse.down();
  await page.mouse.move(told.x + 120, told.y + 5, { steps: 5 });
  await page.mouse.up();
  await expect(hint(page)).toBeHidden();
  await pick(page, 'gate');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Busy day' }).click();
  await settled(page);
  await expect(hint(page)).toBeHidden();
  await page.reload();
  await expect(hint(page)).toBeVisible();
  await page.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(hint(page)).toBeHidden();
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

// @spec SCENE-035, SCENE-037, BOARD-004
test("a click on a place's name chooses that step", async ({ page }) => {
  await open(page);
  await settled(page);
  const name = page.locator('[data-name][data-place]:visible').first();
  const place = (await name.getAttribute('data-place')) as Place;
  await name.click();
  await expect(stepPanel(page)).toContainText(wordsAt(place));
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeHidden();
  await settled(page);
  await expectShown(page, place);
});

/** A point of the picture where a place's machine stands. The place itself is on the belt before it, so the machine is a little higher on the screen. */
const onMachine = async (page: Page, place: Place) => {
  const { places } = await view(page);
  const between = Math.abs(places['change-order']!.x - places['intake']!.x);
  return { x: places[place]!.x, y: places[place]!.y - between * 0.45 };
};
const pointer = (page: Page) => page.locator('canvas').first().evaluate((c) => getComputedStyle(c).cursor);

// @spec SCENE-035, SCENE-056, SCENE-057, BOARD-004
test('a click on a machine does the same as one on its name, and one on a crate there chooses the ticket', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has no mouse');
  await page.clock.install();
  await open(page);
  await settled(page);
  await stopClock(page);
  const { x, y } = await onMachine(page, 'build');
  await page.mouse.move(x, y);
  expect(await pointer(page)).toBe('pointer');
  await page.mouse.click(x, y);
  await expect(stepPanel(page)).toContainText(wordsAt('build'));
  expect(await showAfter(page, 100)).toBe('build');
  const byMachine = await stepPanel(page).innerText();
  await page.keyboard.press('Escape');
  await expect(stepPanel(page)).toBeHidden();
  await arrive(page);
  await page.locator('[data-place="build"]').dispatchEvent('click');
  await expect(stepPanel(page)).toBeVisible();
  expect(await stepPanel(page).innerText()).toBe(byMachine);
  expect(await showAfter(page, 100)).toBe('build');
  await page.keyboard.press('Escape');
  await arrive(page);
  const crate = (await view(page)).crates['a']!;
  await page.mouse.move(crate.x, crate.y);
  expect(await pointer(page)).toBe('pointer');
  await page.mouse.click(crate.x, crate.y);
  await expect(page.locator('aside:visible')).toContainText('APP-1');
  await expect(stepPanel(page)).toBeHidden();
});

// @spec SCENE-035, SCENE-057
test('a drag that begins on a machine, the right button and a click beside the line choose nothing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has no mouse');
  await open(page);
  await settled(page);
  const { x, y } = await onMachine(page, 'build');
  await page.mouse.click(x, y, { button: 'right' });
  await expect(page.locator('aside:visible')).toHaveCount(0);
  const beside = { x: 5, y: page.viewportSize()!.height / 2 };
  await page.mouse.move(beside.x, beside.y);
  expect(await pointer(page)).toBe('grab');
  await page.mouse.click(beside.x, beside.y);
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 4 });
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('aside:visible')).toHaveCount(0);
  // the same point without all that is a click
  await settled(page);
  const again = await onMachine(page, 'build');
  await page.mouse.click(again.x, again.y);
  await expect(stepPanel(page)).toContainText(wordsAt('build'));
});

// @spec SCENE-035, SCENE-056, BOARD-004
test('a tap on a machine chooses its step, one on a crate its ticket, and a second finger chooses nothing', async ({ page, isMobile, factory }) => {
  test.skip(!isMobile, 'the mouse has its own tests');
  await jump(page);
  factory.send([reached('gate', { id: 'a', ticket: 'APP-1' }), shipped('c', 30)]);
  await open(page);
  await settled(page);
  const gate = await onMachine(page, 'gate');
  // A phone gives a tap close to a button to that button, and the row of buttons is right above this machine.
  await page.touchscreen.tap(gate.x, gate.y + 16);
  await expect(stepPanel(page)).toContainText(wordsAt('gate'));
  await page.keyboard.press('Escape');
  await expect(stepPanel(page)).toBeHidden();
  await settled(page);
  const crate = (await view(page)).crates['a']!;
  await page.touchscreen.tap(crate.x, crate.y);
  await expect(page.locator('aside:visible')).toContainText('APP-1');
  await page.keyboard.press('Escape');
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await settled(page);
  // the fingers are made up, because a test can put only one on the screen
  const fingers = (at: { x: number; y: number }, second: boolean) => page.locator('canvas').first().evaluate((canvas, [{ x, y }, second]) => {
    canvas.setPointerCapture = canvas.releasePointerCapture = () => undefined;
    const finger = (type: string, pointerId: number) => canvas.dispatchEvent(new PointerEvent(type, { pointerId, isPrimary: pointerId === 1, pointerType: 'touch', button: 0, clientX: x, clientY: y, bubbles: true }));
    finger('pointerdown', 1);
    if (second) for (const type of ['pointerdown', 'pointerup']) finger(type, 2);
    finger('pointerup', 1);
  }, [at, second] as const);
  await fingers(await onMachine(page, 'gate'), true);
  await expect(page.locator('aside:visible')).toHaveCount(0);
  await settled(page);
  await fingers(await onMachine(page, 'gate'), false);
  await expect(stepPanel(page)).toContainText(wordsAt('gate'));
});

// Pins playback's order of the places, and what board and scene say of a chosen step, against each other.
// @spec BOARD-060, BOARD-061, BOARD-064, SCENE-022, SCENE-033, SCENE-037, SCENE-038
for (const half of [PLACES.slice(0, 5), PLACES.slice(5)]) {
  test(`each step picked from the list is shown whole, and letting go shows the line again: ${half[0]} to ${half[4]}`, async ({ page, isMobile }) => {
    // still wide enough for the list beside a panel, and drawn faster where there is no graphics chip
    if (!isMobile) await page.setViewportSize({ width: 1030, height: 600 });
    await jump(page);
    await open(page);
    await settled(page);
    const start = await view(page);
    await expect(stepList(page)).toBeHidden();
    await stepsButton(page).click();
    await expect(stepList(page).getByRole('button')).toHaveText(PLACES.map((p) => nameOf(p)));
    for (const place of half) {
      await pick(page, place);
      // room beside the panel only on the laptop
      await expect(stepList(page)).toBeVisible({ visible: wide(page) });
      await settled(page);
      await expectShown(page, place);
      // as close as it goes: something of the machine or its name comes near an edge, unless the camera is as near as it may be
      const v = await view(page);
      if (apart(v.camera, v.target) > 9.1) {
        const [free, name] = [await freePart(page), await page.locator(`[data-place="${place}"]`).evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect)];
        const b = v.chosenStep!;
        const slack = Math.min(b.left - free.left, free.right - b.right, b.top - free.top, free.bottom - Math.max(b.bottom, name.bottom));
        expect(slack).toBeLessThan(90);
      }
    }
    await stepPanel(page).getByRole('button', { name: 'Close the step' }).click();
    await expect(stepPanel(page)).toBeHidden();
    if (await stepList(page).isVisible()) await stepsButton(page).click();
    await settled(page);
    expect(apart((await view(page)).camera, start.camera)).toBeLessThan(0.05);
  });
}

// @spec SCENE-034, SCENE-037
test('a step can be looked at from elsewhere, and picked again to see it anew', async ({ page, isMobile }) => {
  // a smaller picture is drawn faster where there is no graphics chip
  if (!isMobile) await page.setViewportSize({ width: 800, height: 500 });
  await open(page);
  await settled(page);
  await pick(page, 'gate');
  await settled(page);
  const front = await view(page);
  const free = await freePart(page);
  const [x, y] = [(free.left + free.right) / 2, (free.top + free.bottom) / 2];
  const drag = async (by: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by, y, { steps: 5 });
    await page.mouse.up();
  };
  await drag(80);
  await settled(page);
  const turned = await view(page);
  expect(Math.abs(angle(turned) - angle(front))).toBeGreaterThan(0.1);
  expect(apart(turned.target, front.target)).toBeLessThan(0.01);
  await pick(page, 'gate');
  await settled(page);
  expect(apart((await view(page)).camera, front.camera)).toBeLessThan(0.05);
  // a drag on the way changes the angle, not where the camera goes
  await pick(page, 'intake');
  await settled(page);
  await pick(page, 'gate');
  await drag(80);
  await settled(page);
  const late = await view(page);
  expect(apart(late.target, front.target)).toBeLessThan(0.01);
  expect(Math.abs(angle(late) - angle(front))).toBeGreaterThan(0.1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await settled(page);
  expect(apart((await view(page)).target, front.target)).toBeGreaterThan(1);
});

// @spec SCENE-037, SCENE-038, BOARD-064
test('a chosen step stays whole when the window changes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  await open(page);
  await pick(page, 'deploy-prod');
  for (const [width, height, list] of [[1100, 700, true], [900, 700, false], [390, 740, false], [740, 340, false]] as const) {
    await page.setViewportSize({ width, height });
    await expect(stepList(page)).toBeVisible({ visible: list });
    await settled(page);
    await expectShown(page, 'deploy-prod');
  }
});

// @spec SCENE-037
test('the distance the viewer chose for a step stays', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no wheel there');
  await jump(page);
  await open(page);
  await pick(page, 'build');
  await settled(page);
  const before = await view(page);
  const free = await freePart(page);
  await page.mouse.move((free.left + free.right) / 2, (free.top + free.bottom) / 2);
  await page.mouse.wheel(0, 400);
  await settled(page);
  const away = await view(page);
  expect(apart(away.camera, away.target)).toBeGreaterThan(apart(before.camera, before.target) * 1.05);
  expect(apart(away.target, before.target)).toBeLessThan(0.01);
});

// The runs on the shelf are at the far left, where the list opens.
// @spec SCENE-030, SCENE-032, SCENE-038
test('the whole line and a followed crate stand beside the open list', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the list lies over the picture there');
  await jump(page);
  await open(page, 'c');
  await stepsButton(page).click();
  await settled(page);
  const free = await freePart(page);
  expect(free.left).toBeGreaterThan(200);
  const v = await view(page);
  for (const [name, { x, y }] of [...Object.entries(v.places), ...Object.entries(v.crates)]) expectInside(name, { left: x, right: x, top: y, bottom: y }, free);
  await entry(page, 'a').click();
  await expect(stepList(page)).toBeVisible();
  await settled(page);
  const beside = await freePart(page);
  const { x, y } = (await view(page)).crates['a']!;
  expect(Math.abs(x - (beside.left + beside.right) / 2)).toBeLessThan(3);
  expect(Math.abs(y - (beside.top + beside.bottom) / 2)).toBeLessThan(3);
});

/** How the open list lies: within the screen, off its button, and whether it covers the footer or a panel. */
const listLies = (page: Page) => page.evaluate(() => {
  const box = (s: string) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0);
  const [list, button, footer, header] = [box('nav')!, box('.steps-button')!, box('footer')!, box('header')!];
  const nav = document.querySelector('nav')!;
  nav.scrollTop = nav.scrollHeight;
  const last = nav.querySelector('li:last-child')!.getBoundingClientRect();
  const on = document.elementFromPoint((last.left + last.right) / 2, (last.top + last.bottom) / 2);
  return { inside: list.left >= 0 && list.right <= innerWidth && list.bottom <= innerHeight, offButton: list.top >= button.bottom, offHeader: button.top >= header.bottom, offFooter: list.bottom <= footer.top, lastInReach: nav.contains(on) };
});
// The page measures its header and footer anew a moment after the window has changed.
const expectListFits = (page: Page, offFooter: boolean) => expect(async () => {
  const lies = await listLies(page);
  expect(lies).toEqual({ inside: true, offButton: true, offHeader: true, lastInReach: true, offFooter: offFooter || lies.offFooter });
}).toPass({ timeout: 10_000 });
// @spec BOARD-064, BOARD-065
test('the list of steps fits on every screen', async ({ page }) => {
  await jump(page);
  await open(page);
  for (const [width, height] of [[1280, 800], [1100, 500], [900, 700], [390, 740], [360, 640], [740, 340]] as const) {
    await page.setViewportSize({ width, height });
    if (!(await stepList(page).isVisible())) await stepsButton(page).click();
    await expectListFits(page, width >= 1024);
  }
});

// @spec BOARD-065, BOARD-040, SCENE-043
test('without 3D the list of steps and a step are within the screen', async ({ page }) => {
  await no3d(page);
  await page.goto('/');
  await expect(page.getByText(cannotDraw)).toBeVisible();
  for (const [width, height] of [[1280, 800], [390, 740], [740, 340]] as const) {
    await page.setViewportSize({ width, height });
    if (!(await stepList(page).isVisible())) await stepsButton(page).click();
    await expectListFits(page, false);
    await stepItem(page, 'gate').click();
    await expect(stepPanel(page)).toBeInViewport({ ratio: 1 });
    await expect(entry(page, 'a')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(stepPanel(page)).toBeHidden();
  }
});

// @spec BOARD-067
test('on a phone held sideways a step has room', async ({ page, factory, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  factory.send(several.slice(0, 2)); // nothing to replay, which takes a line of its own
  await open(page);
  // the page measures itself anew a moment after the window has changed
  const room = (what: string) => expect(async () => {
    const free = await page.evaluate(() => {
      const [header, footer] = [document.querySelector('header')!, document.querySelector('footer')!].map((e) => e.getBoundingClientRect());
      return (footer!.top - header!.bottom) / innerHeight;
    });
    const { top, bottom, heading, lines } = await wordLines(page);
    expect([what, free >= 0.4, heading >= top, lines.slice(0, 3).every((l) => l <= bottom)]).toEqual([what, true, true, true]);
  }).toPass({ timeout: 10_000 });
  const longest = PLACES.reduce((a, b) => (wordsAt(a).length >= wordsAt(b).length ? a : b));
  for (const [width, height] of [[640, 340], [740, 360], [932, 430]] as const) {
    await page.setViewportSize({ width, height });
    await pick(page, longest);
    await room(`${width}, live`);
    await expect(entry(page, 'a')).toBeHidden();
    await stepsButton(page).click();
    await room(`${width}, with the list`);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(entry(page, 'a')).toBeVisible();
  }
  await page.setViewportSize({ width: 640, height: 340 });
  await pick(page, longest);
  // the longest line of BOARD-030, measured at once, before the page puts its present words back
  await expect(page.getByText('Nothing to replay yet', { exact: true })).toBeVisible();
  expect(await page.locator('.standing span').evaluate((e) => {
    e.textContent = 'The factory sent something this page does not understand. This is how things stood at 28 December, 10:45 PM.';
    return (document.querySelector('footer')!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom) / innerHeight;
  })).toBeGreaterThanOrEqual(0.4);
  await page.getByRole('button', { name: 'Busy day' }).click();
  await room('the made-up day');
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await room('a replay of the made-up day');
  await expect(page.getByRole('slider')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('slider')).toBeVisible();
});
// @spec BOARD-113
test('words that do not fit are marked, and can be scrolled to', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  await open(page);
  const mark = stepPanel(page).locator('.goes-on');
  const longest = PLACES.reduce((a, b) => (wordsAt(a).length >= wordsAt(b).length ? a : b));
  for (const flat of [false, true]) {
    if (flat) await page.getByRole('button', { name: 'Flat view' }).press('Enter');
    for (const [width, height] of [[360, 550], [640, 340]] as const) {
      const where = `${width}${flat ? ', flat' : ''}`;
      await page.setViewportSize({ width, height });
      await pick(page, longest);
      await expect(mark, where).toBeVisible();
      // a click goes through it
      expect(await mark.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
      await stepPanel(page).getByRole('button', { name: 'Close the step' }).focus();
      await page.keyboard.press('ArrowDown');
      expect(await stepPanel(page).evaluate((e) => e.scrollTop), where).toBeGreaterThan(20);
      for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
      await expect(mark, where).toBeHidden();
      const { bottom, lines } = await wordLines(page);
      const above = flat ? await page.locator('.stepper button').first().evaluate((e) => e.getBoundingClientRect().top) : bottom;
      expect(lines.at(-1)!, where).toBeLessThanOrEqual(above + 1);
      await page.keyboard.press('ArrowUp');
      await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf(longest));
      await page.keyboard.press('Escape');
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await pick(page, longest);
  await expect(mark).toBeHidden();
});

/** Twenty places, the most that the first view has room for. */
const LONGEST = describedAs('intake', 'change-order', 'build', 'gate', 'preview', 'deploy-prod', ...Array.from({ length: 12 }, (_, i) => `more-${i}`));
LONGEST.steps.forEach((s) => (s.approval = describedWith().steps.find(({ id }) => id === s.id)?.approval ?? null));
// @spec SCENE-001, SCENE-030, SCENE-038, SCENE-022
for (const [places, line] of [[15, LONGER], [20, LONGEST]] as const) test(`a line of ${places} places is whole in the picture, with its shelf`, async ({ page, factory, isMobile }) => {
  test.skip(isMobile, 'the sizes are its own');
  await jump(page);
  factory.line(line, several);
  await open(page);
  const { all, spots } = placesFrom(line);
  expect(all).toHaveLength(places);
  await expect(page.locator('[data-place]')).toHaveText(spots.map((s) => s.name));
  for (const [width, height] of [[1024, 640], [1280, 800], [1920, 1080]] as const) {
    await page.setViewportSize({ width, height });
    await settled(page);
    const v = await view(page);
    expect(Object.keys(v.places)).toEqual(all);
    const free = await freePart(page);
    expectInside(`the shelf, ${width}`, v.shelf, free);
    for (const place of all) {
      const { x, y } = v.places[place]!;
      expectInside(`${place}, ${width}`, { left: x, right: x, top: y, bottom: y }, free);
    }
  }
});
// @spec SCENE-037, SCENE-038, SCENE-052
test('a step the page does not know is shown whole as well, and has its show', async ({ page, factory }) => {
  await jump(page);
  factory.line(LONGER, several);
  await open(page);
  await expect.poll(async () => 'news' in (await view(page)).places).toBe(true);
  for (const place of ['design', 'design-barrier', 'news']) {
    await stepsButton(page).press('Enter');
    await stepItem(page, place).press('Enter');
    await settled(page);
    await expectShown(page, place);
    await page.keyboard.press('Escape');
    if (await stepList(page).isVisible()) await page.keyboard.press('Escape');
  }
  // where less motion is asked for there is no show
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await expect(entry(page, 'a')).toBeVisible();
  await expect.poll(async () => 'news' in (await view(page)).places).toBe(true);
  await stepsButton(page).press('Enter');
  await stepItem(page, 'news').press('Enter');
  await expect.poll(async () => (await view(page)).show, { timeout: 30_000 }).toBe('news');
});

// @spec SCENE-060, BOARD-112, PLAY-071, FEED-041
test('the picture follows a line that changes, and gives back what the old one took', async ({ page, factory }) => {
  test.setTimeout(240_000);
  await jump(page);
  await page.clock.install();
  await open(page);
  await stopClock(page);
  await pick(page, 'gate');
  const shown = async (factory: object) => {
    const { all } = placesFrom(factory);
    await bySeconds(page, async () => Object.keys((await view(page)).places), all);
    expect(await page.locator('[data-place]').evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset['place']))).toEqual(all);
    return (await view(page)).memory;
  };
  const taken: View['memory'][] = [];
  for (let i = 0; i < 5; i++) for (const line of [LONGER, describedWith()]) {
    factory.line(line, several);
    taken.push(await shown(line));
  }
  // the same line takes the same room, however often it came
  expect(taken[9]!.geometries).toBeLessThanOrEqual(taken[1]!.geometries);
  expect(taken[9]!.textures).toBeLessThanOrEqual(taken[1]!.textures);
  expect(taken[8]!.geometries).toBeLessThanOrEqual(taken[2]!.geometries);
  // the step that was chosen still is, and is in view
  await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf('gate'));
  await page.clock.runFor(1000);
  await expectShown(page, 'gate');
  // one that goes is let go
  await pick(page, 'deploy-dev');
  factory.line(SHORTER, several);
  await shown(SHORTER);
  await expect(stepPanel(page)).toBeHidden();
  expect((await view(page)).chosenStep).toBeNull();
});

// @spec SCENE-034, SCENE-060
test('a camera the viewer has moved stays when the line changes', async ({ page, factory, isMobile }) => {
  test.skip(isMobile, 'a phone has no mouse');
  await jump(page);
  await open(page);
  await settled(page);
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, -300);
  await settled(page);
  const { camera } = await view(page);
  factory.line(LONGER, several);
  await expect.poll(async () => Object.keys((await view(page)).places).length, { timeout: 30_000 }).toBe(placesFrom(LONGER).all.length);
  await settled(page);
  expect(apart((await view(page)).camera, camera)).toBeLessThan(0.05);
});

// @spec BOARD-001, BOARD-002, BOARD-067, BOARD-070
test('on a phone held upright a step has room', async ({ page, factory, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  factory.send(several.slice(0, 2)); // nothing to replay, which takes a line of its own
  await open(page);
  const free = () => page.evaluate(() => {
    const [header, panel, footer] = ['header', 'aside.step', 'footer'].map((s) => document.querySelector(s)!.getBoundingClientRect());
    return (Math.min(panel!.top, footer!.top) - header!.bottom) / innerHeight;
  });
  const longest = PLACES.reduce((a, b) => (wordsAt(a).length >= wordsAt(b).length ? a : b));
  const sizes = [[360, 550], [390, 664], [700, 900]] as const;
  const room = async (what: string) => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      // the page measures itself anew a moment after the window has changed
      await expect(async () => expect([what, width, await free() >= 0.3]).toEqual([what, width, true])).toPass({ timeout: 10_000 });
    }
  };
  await page.setViewportSize({ width: 360, height: 550 });
  const sentence = page.getByText("Requests for Andrei's apps ride this line");
  await expect(sentence).toBeVisible();
  await stepsButton(page).click();
  await expect(entry(page, 'a')).toBeHidden();
  await stepItem(page, longest).click();
  await expect(entry(page, 'a')).toBeHidden();
  await expect(sentence).toBeHidden();
  await expect(page.getByText('Nothing to replay yet', { exact: true })).toBeVisible();
  await room('live');
  // the longest line of BOARD-030, measured at once, before the page puts its present words back
  await page.setViewportSize({ width: 360, height: 550 });
  await page.waitForTimeout(300);
  expect(await page.locator('.standing span').evaluate(async (e) => {
    e.textContent = 'The factory sent something this page does not understand. This is how things stood at 28 December, 10:45 PM.';
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const [header, panel] = ['header', 'aside.step'].map((s) => document.querySelector(s)!.getBoundingClientRect());
    return (panel!.top - header!.bottom) / innerHeight;
  })).toBeGreaterThanOrEqual(0.3);
  await page.getByRole('button', { name: 'Busy day' }).click();
  await room('the made-up day');
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await room('a replay of the made-up day');
  await expect(page.getByRole('slider')).toBeHidden();
  await stepPanel(page).getByRole('button', { name: 'Close the step' }).click();
  await expect(page.getByRole('slider')).toBeVisible();
  // the made-up day has runs that shipped, so the invitation to the walk stands there until it is put away
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(sentence).toBeVisible();
  // a wider screen keeps them
  await page.setViewportSize({ width: 768, height: 1024 });
  await pick(page, 'gate');
  await expect(page.getByRole('slider')).toBeVisible();
});

/** The place whose show is on, a moment later by the stopped clock. */
const showAfter = async (page: Page, milliseconds: number) => {
  await page.clock.fastForward(milliseconds);
  return (await view(page)).show;
};
/** Lets the camera arrive by the stopped clock, whose frames count for a quarter of a second at most. */
const arrive = async (page: Page) => {
  for (let i = 0; i < 16; i++) await page.clock.fastForward(250);
};

// @spec SCENE-050, SCENE-051
test('a picked step puts on its show, from the list, from its name and again, but not where a crate is', { tag: '@painted-on-phone' }, async ({ page }) => {
  await page.clock.install();
  await open(page);
  await stopClock(page);
  await pick(page, 'build');
  expect(await showAfter(page, 100)).toBe('build');
  expect(await showAfter(page, 1700)).toBe('build');
  await pick(page, 'build');
  expect(await showAfter(page, 100)).toBe('build');
  expect(await showAfter(page, 1700)).toBe('build');
  expect(await showAfter(page, 1200)).toBeNull();
  // a crate is at work at the gate, and one waits at the second barrier
  for (const place of ['gate', 'behavior-barrier'] as const) {
    await pick(page, place);
    expect(await showAfter(page, 100)).toBeNull();
    expect(await showAfter(page, 700)).toBeNull();
  }
  await pick(page, 'intake');
  expect(await showAfter(page, 100)).toBe('intake');
  await page.keyboard.press('Escape');
  await expect(stepPanel(page)).toBeHidden();
  expect(await showAfter(page, 100)).toBeNull();
  await page.locator('[data-place="change-order"]').dispatchEvent('click');
  await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf('change-order'));
  expect(await showAfter(page, 100)).toBe('change-order');
});

// @spec SCENE-051
test('a crate that comes ends the show of its place', async ({ page, factory }) => {
  await page.clock.install();
  await open(page);
  await stopClock(page);
  // To just after the page has taken in an answer, which the list shows by a crate's new ticket: it asks next in the middle of the show.
  factory.send([reached('gate', { id: 'a', ticket: 'APP-9' }), ...several.slice(1)]);
  while (!(await entry(page, 'a').textContent())!.includes('APP-9')) await page.clock.fastForward(100);
  await page.clock.fastForward(ASKS - 1000);
  const asked = factory.asked;
  // a new ticket comes in through Intake
  factory.send([...several, reached('build', { id: 'd', ticket: 'APP-4' })]);
  await pick(page, 'intake');
  expect(await showAfter(page, 100)).toBe('intake');
  let shown = 100;
  while ((await showAfter(page, 50)) && shown < 2300) shown += 50;
  expect(factory.asked).toBe(asked + 1);
  // it would have gone on for more than two seconds
  expect(shown).toBeLessThan(2000);
  expect(Object.keys((await view(page)).crates)).toContain('d');
});

// @spec SCENE-054
test('a show takes the same time in a paused replay and leaves the camera alone', async ({ page, factory }) => {
  factory.send([shipped('c', 30)]);
  await page.clock.install();
  await open(page, 'c');
  await stopClock(page);
  await bySeconds(page, () => page.getByRole('button', { name: 'Pause' }).count(), 1);
  await page.getByRole('button', { name: 'Pause' }).dispatchEvent('click');
  await pick(page, 'check-and-record');
  await arrive(page);
  const { camera, target } = await view(page);
  const names = () => page.locator('[data-name]:visible').allTextContents();
  const [named, panel] = [await names(), await stepPanel(page).boundingBox()];
  await pick(page, 'check-and-record');
  for (const [after, show] of [[100, 'check-and-record'], [900, 'check-and-record'], [900, 'check-and-record'], [1000, null]] as const) {
    expect(await showAfter(page, after)).toBe(show);
    const now = await view(page);
    expect([now.camera, now.target]).toEqual([camera, target]);
    expect(await names()).toEqual(named);
    expect(await stepPanel(page).boundingBox()).toEqual(panel);
  }
});

// @spec SCENE-036
test('with less motion a picked step puts on no show', async ({ page }) => {
  await jump(page);
  await page.clock.install();
  await open(page);
  await stopClock(page);
  await pick(page, 'build');
  expect(await showAfter(page, 100)).toBeNull();
  expect(await showAfter(page, 700)).toBeNull();
});

/** The drawing in the step's panel: its room, and how long what moves in it goes on. */
const drawing = (page: Page) => stepPanel(page).locator('svg').evaluate((svg) => {
  const box = (e: Element) => (({ left, right, top, bottom }) => ({ left, right, top, bottom }))(e.getBoundingClientRect());
  const panel = svg.closest('aside')!;
  const range = document.createRange();
  // the lines of text, not the boxes they stand in
  const texts = [...panel.querySelectorAll('h2, p')].flatMap((e) => (range.selectNodeContents(e), [...range.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))));
  const moving = svg.getAnimations({ subtree: true });
  return { room: box(svg), panel: box(panel), covered: [...texts, box(panel.querySelector('button')!)], overflow: getComputedStyle(svg).overflow, moving: moving.length, ends: Math.max(0, ...moving.map((a) => Number(a.effect!.getComputedTiming().endTime))) };
});
// @spec BOARD-068, BOARD-069
test('without 3D a picked step has a drawing that moves once', async ({ page }) => {
  await no3d(page);
  await page.goto('/');
  await expect(entry(page, 'a')).toBeVisible();
  for (const place of PLACES) {
    await pick(page, place);
    const d = await drawing(page);
    expect([place, d.moving > 0]).toEqual([place, place !== 'gate' && place !== 'behavior-barrier']);
    if (d.moving) {
      expect(d.ends).toBeGreaterThanOrEqual(2000);
      expect(d.ends).toBeLessThan(3000);
    }
    expect(d.overflow).toBe('hidden');
    expect(d.room.right - d.room.left).toBeGreaterThan(60);
    expect(d.room.left >= d.panel.left && d.room.right <= d.panel.right).toBe(true);
    for (const c of d.covered) expect([place, d.room.right <= c.left + 0.5 || c.right <= d.room.left + 0.5 || d.room.bottom <= c.top + 0.5 || c.bottom <= d.room.top + 0.5]).toEqual([place, true]);
  }
  await pick(page, 'build');
  const { room } = await drawing(page);
  await expect.poll(async () => (await drawing(page)).moving).toBe(0);
  expect((await drawing(page)).room).toEqual(room);
});

// @spec BOARD-068
test('without 3D and with less motion the drawing stands still', async ({ page }) => {
  await no3d(page);
  await jump(page);
  await page.goto('/');
  await expect(entry(page, 'a')).toBeVisible();
  for (const place of ['build', 'intake'] as const) {
    await pick(page, place);
    expect((await drawing(page)).moving).toBe(0);
  }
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
  await pick(page, 'gate');
  const there = await page.evaluate(() => new Promise<View>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(window.floorView!())))));
  await settled(page);
  expect(apart((await view(page)).camera, there.camera)).toBeLessThan(0.05);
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

const cannotDraw = 'This browser cannot draw the floor. Here it is flat, with the same information.';
/** The flat floor stands where the picture would, above the tickets, and the button that would bring the picture back is not there. */
const expectFlat = async (page: Page) => {
  const flat = page.getByRole('region', { name: 'The line, laid flat' });
  await expect(flat).toBeVisible();
  await expect(page.getByRole('button', { name: 'Flat view' })).toHaveCount(0);
  const [boxes, list] = [(await flat.boundingBox())!, (await entry(page, 'a').boundingBox())!];
  expect(boxes.y + boxes.height).toBeLessThanOrEqual(list.y);
};
// @spec SCENE-043, BOARD-034
test('without 3D the flat floor stands in, with the list below it', async ({ page }) => {
  await no3d(page);
  await page.goto('/');
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await expectFlat(page);
  await entry(page, 'a').click();
  await expect(page.locator('aside:visible')).toHaveCount(1);
});
// @spec BOARD-085
test('without 3D a ticket and "How it works" open within the screen', async ({ page }) => {
  await no3d(page);
  await page.goto('/');
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await page.getByRole('button', { name: 'Busy day' }).click();
  const lies = (name: string) => page.evaluate((label) => {
    const panel = document.querySelector<HTMLElement>(`.sheet[aria-label="${label}"]`)!;
    const close = panel.querySelector<HTMLElement>('.close')!;
    const [header, button, p, c] = ['header', '.steps-button'].map((s) => document.querySelector(s)!).concat(panel, close).map((e) => e.getBoundingClientRect());
    const whole = (r: DOMRect) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    return {
      whole: whole(p!) && whole(c!),
      closable: close.contains(document.elementFromPoint(c!.left + c!.width / 2, c!.top + c!.height / 2)),
      offHeader: p!.top >= header!.bottom,
      offButton: p!.top >= button!.bottom || p!.left >= button!.right,
      roomy: p!.height + 1 >= Math.min(0.3 * innerHeight, panel.scrollHeight),
    };
  }, name);
  const panels = [
    ['The chosen ticket', () => page.locator('button[data-run]').first(), 'Close the ticket'],
    ['How it works', () => page.getByRole('button', { name: 'How it works' }), 'Close the explanation'],
  ] as const;
  for (const text of ['usual', 'twice as large']) {
    if (text !== 'usual') await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    for (const [width, height] of [[360, 550], [390, 664], [390, 844], [640, 340], [740, 340], [768, 1024], [1280, 600], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      for (const [name, opener, close] of panels) {
        const where = `${name}, ${width} × ${height}, ${text}`;
        // very large text makes the header cover what a phone held sideways could tap; the keyboard gets there
        if (text === 'usual') await opener().click();
        else await opener().press('Enter');
        await expect.poll(async () => {
          const l = await lies(name);
          return text === 'usual' ? l : { ...l, offHeader: true, offButton: true };
        }, where).toEqual({ whole: true, closable: true, offHeader: true, offButton: true, roomy: true });
        const panel = page.locator(`.sheet[aria-label="${name}"]`);
        await panel.evaluate((e) => e.scrollTo(0, e.scrollHeight));
        await expect(panel.locator(':scope > :last-child'), where).toBeInViewport();
        await panel.evaluate((e) => e.scrollTo(0, 0));
        if (width === 390) await page.keyboard.press('Escape');
        else await page.getByRole('button', { name: close }).click();
        await expect(panel, where).toBeHidden();
      }
    }
  }
});
// @spec BOARD-089, BOARD-092
test('the headline numbers of a ticket can be read at every size', async ({ page, factory }) => {
  await jump(page);
  // the longest forms: days, two digits, every number there is
  const waits = Array.from({ length: 12 }, (_, i) => looked('change-order', 11 + i / 4, 11 + i / 4 + 220, true));
  factory.send([shipped('a', 80, { startedAt: at(-40_000), tokens: 1_234_500_000, waits })]);
  await open(page);
  for (const text of ['usual', 'twice as large']) {
    if (text !== 'usual') await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    for (const [width, height] of [[360, 640], [640, 340], [1280, 800]] as const) {
      const where = `${width} × ${height}, ${text}`;
      await page.setViewportSize({ width, height });
      await entry(page, 'a').press('Enter');
      const numbers = page.locator('.numbers');
      await expect(numbers, where).toBeVisible();
      const { said, cut, over } = await numbers.evaluate((e) => {
        const all = [...e.querySelectorAll('p')];
        const panel = e.closest('aside')!.getBoundingClientRect();
        const range = document.createRange();
        const texts = all.flatMap((p) => [...p.querySelectorAll('strong, span')].map((t) => (range.selectNodeContents(t), range.getBoundingClientRect())));
        const meet = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
        return {
          said: all.map((p) => p.textContent),
          cut: texts.some((t) => t.left < panel.left || t.right > panel.right) || all.some((p) => p.scrollWidth > p.clientWidth),
          over: texts.some((a, i) => texts.slice(i + 1).some((b) => meet(a, b))),
        };
      });
      expect({ said, cut, over }, where).toEqual({ said: ['27 d 20 h Took', '1 Iteration', '12 Times a person stepped in', '1 d 20 h For approvals', '1234.5M Tokens'], cut: false, over: false });
      await page.keyboard.press('Escape');
      await expect(numbers, where).toBeHidden();
    }
  }
  await entry(page, 'a').press('Enter');
  await expect(page.locator('.numbers')).toMatchAriaSnapshot(`
    - paragraph:
      - strong: 27 d 20 h
      - text: Took
  `);
});
// @spec SCENE-043, BOARD-034
test('when 3D is lost the flat floor stands in', { tag: '@painted-on-phone' }, async ({ page }) => {
  await open(page);
  await page.locator('canvas').first().evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.getByText(cannotDraw)).toBeVisible();
  await expectFlat(page);
  await entry(page, 'a').click();
  await expect(page.locator('aside:visible')).toHaveCount(1);
  await expect(page.locator('aside:visible')).toBeInViewport({ ratio: 1 });
});

// The browser says that 3D is lost only after a frame may have been drawn without it.
// @spec SCENE-043
test('losing 3D just before a frame is drawn raises no error', { tag: '@painted' }, async ({ page }) => {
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
test('the made-up day replaces the real runs and gives them back', { tag: '@painted-on-phone' }, async ({ page }) => {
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
  await expect(entry(page, 'a')).toContainText(`Moving to ${nameOf('deploy-dev')}`, { timeout: 30_000 });
  await expect(entry(page, 'a')).not.toContainText('Moving to');
  await expect(entry(page, 'a')).toContainText(nameOf('deploy-dev'));
});

// @spec BOARD-040
test('everything can be reached and used with a keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has no Tab key');
  await open(page);
  await stepsButton(page).focus();
  await page.keyboard.press('Enter');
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
  await stepItem(page, 'gate').focus();
  await page.keyboard.press('Enter');
  await expect(stepPanel(page)).toBeVisible();
  await stepPanel(page).getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(stepPanel(page)).toBeHidden();
  await expect(stepItem(page, 'gate')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(stepList(page)).toBeHidden();
  await expect(stepsButton(page)).toBeFocused();
});

// @spec BOARD-082
test('the list of steps shows that it goes on', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  await open(page);
  const mark = page.locator('nav > .goes-on');
  const list = stepList(page);
  const end = () => list.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  const goesOn = async () => {
    await expect(mark).toBeVisible();
    await expect(mark).toHaveAttribute('aria-hidden', 'true');
    await end();
    await expect(mark).toBeHidden();
    await expect(stepItem(page, PLACES.at(-1)!)).toBeInViewport({ ratio: 1 });
    await list.evaluate((e) => e.scrollTo(0, 0));
    await expect(mark).toBeVisible();
  };
  await page.setViewportSize({ width: 1280, height: 1100 });
  await stepsButton(page).click();
  await expect(stepItem(page, PLACES.at(-1)!)).toBeInViewport({ ratio: 1 });
  await expect(mark).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 600 });
  await goesOn();
  // the focused step is never under the mark
  await stepItem(page, PLACES[0]!).focus();
  for (const place of PLACES) {
    await expect(stepItem(page, place)).toBeFocused();
    // the mark goes in the frame after the list has scrolled
    await expect.poll(() => page.evaluate(() => {
      const [m, f] = [document.querySelector('nav > .goes-on')!.getBoundingClientRect(), document.activeElement!.getBoundingClientRect()];
      return m.height > 0 && f.bottom > m.top + 1;
    }), { message: place, timeout: 2_000 }).toBe(false);
    await page.keyboard.press('Tab');
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: 'Busy day' }).click();
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await list.evaluate((e) => e.scrollTo(0, 0));
  await goesOn();
  // a click on the mark chooses the step beneath it
  const box = (await mark.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const beneath = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[data-step]')?.getAttribute('data-step'), [x, y]);
  expect(PLACES).toContain(beneath);
  await page.mouse.click(x, y);
  await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf(beneath as Place));
});

const way = (page: Page, name: 'Back' | 'Forward') => page.getByRole('button', { name: `${name} one step` });
/** Where the buttons Back and Forward lie, whether each is whole in sight and on top all over, and which words or controls lie under them. */
const ways = (page: Page) => page.evaluate(() => {
  const buttons = [...document.querySelectorAll<HTMLElement>('.stepper button')];
  const rects = buttons.map((b) => b.getBoundingClientRect());
  const range = document.createRange();
  const under = new Set<string>();
  const words = document.createTreeWalker(document.querySelector('#page')!, NodeFilter.SHOW_TEXT);
  const add = (r: DOMRect, e: Element, what: string) => {
    // what its own container has scrolled away is not there
    let [top, bottom] = [r.top, r.bottom];
    for (let p: Element | null = e; p && p.id !== 'page'; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') {
      const c = p.getBoundingClientRect();
      [top, bottom] = [Math.max(top, c.top), Math.min(bottom, c.bottom)];
    }
    if (r.width > 0 && bottom - top > 1 && rects.some((b) => r.left < b.right - 1 && r.right > b.left + 1 && top < b.bottom - 1 && bottom > b.top + 1)) under.add(what);
  };
  while (words.nextNode()) {
    const e = words.currentNode.parentElement!;
    if (!words.currentNode.textContent!.trim() || e.closest('.stepper, [hidden], .spoken') || getComputedStyle(e).visibility !== 'visible') continue;
    range.selectNodeContents(words.currentNode);
    for (const r of range.getClientRects()) add(r, e, words.currentNode.textContent!);
  }
  for (const e of document.querySelectorAll('#page :is(button, input, a)')) if (!e.closest('.stepper, [hidden]')) add(e.getBoundingClientRect(), e, e.getAttribute('aria-label') ?? e.textContent!);
  return {
    at: rects.map((r) => [r.left, r.top, r.width, r.height].map(Math.round)),
    whole: rects.every((r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight),
    onTop: buttons.every((b, i) => [0.1, 0.5, 0.9].every((x) => [0.15, 0.5, 0.85].every((y) => b.contains(document.elementFromPoint(rects[i]!.left + rects[i]!.width * x, rects[i]!.top + rects[i]!.height * y))))),
    under: [...under],
  };
});
// @spec BOARD-096
test('Back and Forward stay at one spot, whole and clear of everything', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  test.setTimeout(240_000);
  await jump(page);
  await open(page);
  await page.getByRole('button', { name: 'Busy day' }).click();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  /** Each with the way back from it. */
  const states: [string, () => Promise<unknown>, () => Promise<unknown>][] = [
    ['nothing', async () => {}, async () => {}],
    ['a step', () => pick(page, 'build'), () => page.keyboard.press('Escape')],
    ['the last step', () => pick(page, 'check-and-record'), () => page.keyboard.press('Escape')],
    ['a ticket', () => page.locator('button[data-run]').first().press('Enter'), () => page.keyboard.press('Escape')],
    ['the list of steps', () => stepsButton(page).press('Enter'), () => stepsButton(page).press('Enter')],
    ['How it works', () => button('How it works').press('Enter'), () => page.keyboard.press('Escape')],
  ];
  /** The longest line of BOARD-030. A footer that holds more than it can show is scrolled to its end. */
  const long = () => page.locator('.standing span').evaluate((e) => void (e.textContent = 'The factory sent something this page does not understand. This is how things stood at 28 December, 10:45 PM.'));
  const toEnd = () => page.locator('footer').evaluate((e) => e.scrollTo(0, e.scrollHeight));
  for (const text of ['usual', 'twice as large']) {
    if (text !== 'usual') await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    for (const [width, height] of [[360, 550], [390, 664], [390, 844], [640, 340], [740, 360], [932, 430], [768, 1024], [1280, 600], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      let first: number[][] | null = null;
      for (const mode of ['Live', 'Replay']) {
        await button(mode).press('Enter');
        for (const [state, there, back] of states) {
          await there();
          const where = `${text}, ${width} × ${height}, ${mode}, ${state}`;
          const good = async () => {
            const now = await ways(page);
            first ??= now.at;
            expect(now, where).toMatchObject({ whole: true, onTop: true, ...(text === 'usual' ? { at: first, under: [] } : {}) });
            if (text === 'usual') expect(now.at.every(([, , w, h]) => w! >= 44 && h! >= 44), where).toBe(true);
          };
          await expect(good).toPass({ timeout: 10_000 });
          await expect(async () => {
            await long();
            await toEnd();
            await good();
          }, 'the longest line').toPass({ timeout: 10_000 });
          await back();
        }
      }
    }
  }
});
// Pins scene § The camera: a chosen step is shown by the camera (SCENE-037).
// @spec BOARD-094, BOARD-095
test('Forward and Back take the camera along the line', async ({ page, isMobile }) => {
  await jump(page);
  await open(page);
  for (const place of PLACES) {
    if (isMobile) await way(page, 'Forward').tap();
    else if (place === 'gate') await page.keyboard.press('ArrowRight');
    else await way(page, 'Forward').click();
    await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf(place));
    await settled(page);
    await expectShown(page, place);
  }
  await expect(way(page, 'Forward')).toBeDisabled();
  await way(page, 'Back').press('Enter');
  await expect(stepPanel(page).getByRole('heading')).toHaveText(nameOf(PLACES.at(-2)!));
  await expect(way(page, 'Back')).toBeFocused();
});
// @spec BOARD-095
test('the arrow keys move the slider of a replay while it has the focus', async ({ page, factory }) => {
  await jump(page);
  factory.send(several);
  await open(page);
  // with less motion it does not play by itself
  await page.getByRole('button', { name: 'Replay', exact: true }).press('Enter');
  const slider = page.getByRole('slider');
  await slider.focus();
  const before = Number(await slider.inputValue());
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(before);
  await expect(stepPanel(page)).toBeHidden();
});

// @spec BOARD-083
test('the button for the steps stays in reach with text at twice its size', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the sizes are the same on both');
  await jump(page);
  await open(page);
  await page.getByRole('button', { name: 'Busy day' }).click();
  const sizes = [[360, 550], [390, 664], [390, 844]] as const;
  const scrolls = () => page.evaluate(() => ['header', 'footer'].filter((s) => ((e) => e.scrollHeight > e.clientHeight + 1)(document.querySelector(s)!)));
  const inReach = () => page.evaluate(() => {
    const button = document.querySelector('.steps-button')!;
    const b = button.getBoundingClientRect();
    const top = (x: number, y: number) => button.contains(document.elementFromPoint(b.left + b.width * x, b.top + b.height * y));
    return b.top >= 0 && b.bottom <= innerHeight && top(0.5, 0.5) && top(0.1, 0.15) && top(0.9, 0.85);
  });
  const whole = () => page.evaluate(() => {
    const [header, list] = ['header', '#steps'].map((s) => document.querySelector(s)!.getBoundingClientRect());
    return list!.top >= header!.bottom && [...document.querySelectorAll('#steps button')].some((e) => ((r) => r.top >= list!.top && r.bottom <= Math.min(list!.bottom, innerHeight))(e.getBoundingClientRect()));
  });
  const replay = page.getByRole('button', { name: 'Replay', exact: true });
  for (const mode of ['live', 'replay']) {
    if (mode === 'replay') await replay.click();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect.poll(scrolls, `${mode}, ${width}`).toEqual([]);
    }
  }
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  for (const mode of ['replay', 'live']) {
    if (mode === 'live') await page.getByRole('button', { name: 'Live', exact: true }).click();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await expect.poll(inReach, `${mode}, ${width}`).toBe(true);
      await stepsButton(page).click();
      await expect.poll(whole, `${mode}, ${width}`).toBe(true);
      await stepsButton(page).click();
      for (const last of [replay, page.locator('button[data-run]').last()]) {
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport();
      }
    }
  }
});

// Setting the room between header and footer while the browser still tells their sizes is an error in Safari, which fails any test here.
// @spec BOARD-083
test('the page follows the size of its text and of the screen without an error', async ({ page }) => {
  await open(page);
  const room = () => page.evaluate(() => {
    const set = (name: string) => document.documentElement.style.getPropertyValue(name);
    return set('--top') === `${document.querySelector<HTMLElement>('header')!.offsetHeight}px` && set('--bottom') !== '';
  });
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  for (const round of [1, 2]) {
    for (const [width, height] of [[360, 550], [390, 664], [390, 844], [640, 340], [740, 340], [768, 1024], [1280, 600], [1280, 800]] as const) {
      await page.setViewportSize({ width, height });
      await expect.poll(room, `${width} × ${height}, round ${round}`).toBe(true);
      await page.waitForTimeout(100);
    }
  }
});

// @spec BOARD-043
test('nothing scrolls sideways', async ({ page }) => {
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await entry(page, 'a').click();
  expect(await over()).toBeLessThanOrEqual(0);
  await pick(page, 'gate');
  await stepsButton(page).click();
  expect(await over()).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  if (!(await stepList(page).isVisible())) await stepsButton(page).click();
  expect(await over()).toBeLessThanOrEqual(0);
  expect(await page.locator('nav button, aside.step').evaluateAll((es) => es.filter((e) => e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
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
  await pick(page, 'gate');
  if (!(await stepList(page).isVisible())) await stepsButton(page).click();
  await stepItem(page, 'intake').hover();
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
