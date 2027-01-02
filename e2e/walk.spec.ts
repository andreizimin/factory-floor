import { expect, test as base, type Page } from '@playwright/test';
import type { PublicFile, Run } from '../src/feed/format';
import { toldAt } from '../src/board/words';
import type { Place } from '../src/playback/places';
import type { View } from '../src/scene/view';
import { at, attempt, describedWith, LINE, LONGER, looked, nameOf, PLACES, placesFrom, reached, shipped } from '../src/testing/runs';

// The guided walk in a browser. Its times and its words are tested without one, in src/playback and src/board.
// The page's clock is stopped, so that a slow machine sees the same moments, and less motion is asked for, so that
// the camera is at once where it goes.

const TITLE = 'Every list in the garden planner keeps its order when the page is opened once more';
/** A run with the most to say: sent back from everywhere, and the longest words for both approvals. */
const long = shipped('b', 80, {
  ticket: 'ZZF-1234', project: 'software-factory', title: TITLE,
  steps: [
    attempt('intake', 0, 1), attempt('change-order', 1, 5, false), attempt('intake', 5, 6), attempt('change-order', 6, 10), attempt('build', 10, 11, false), attempt('change-order', 11, 12), attempt('build', 12, 15),
    attempt('gate', 15, 20, false), attempt('build', 20, 21), attempt('gate', 21, 25), attempt('deploy-dev', 25, 26, false), attempt('build', 26, 27), attempt('gate', 27, 28), attempt('deploy-dev', 28, 30),
    attempt('preview', 30, 35, false), attempt('build', 35, 40), attempt('gate', 40, 41), attempt('deploy-dev', 41, 42), attempt('preview', 42, 50, false), attempt('build', 50, 51), attempt('gate', 51, 52), attempt('deploy-dev', 52, 53),
    attempt('preview', 53, 60), attempt('deploy-prod', 60, 61, false), attempt('gate', 61, 62), attempt('deploy-prod', 62, 70), attempt('check-and-record', 70, 71, false), attempt('deploy-prod', 71, 72), attempt('check-and-record', 72, 80),
  ],
  waits: [looked('change-order', 3, 5, false), looked('change-order', 8, 10, false), looked('preview', 45, 50, false), looked('preview', 56, 60, false)],
});
const runs = [reached('gate', { id: 'a', ticket: 'APP-1' }), shipped('c', 30), { ...long, startedAt: at(0) }];

const test = base.extend<{ send: (runs: Run[], factory?: object) => void }>({
  send: async ({ page, baseURL, isMobile }, use, { tags }) => {
    // As in floor.spec.ts: only what looks at the picture is painted, because painting is slow without a graphics chip.
    if (!tags.includes('@painted') && !(isMobile && tags.includes('@painted-on-phone'))) await page.addInitScript(() => {
      for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements'] as const) WebGL2RenderingContext.prototype[draw] = () => undefined;
    });
    let file: PublicFile;
    const send = (runs: Run[], factory: object = describedWith()) => void (file = { format: 1, sentAt: at(90), runs, factory });
    send(runs);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route((url) => url.origin !== baseURL, (route) =>
      route.request().url().endsWith('/data/runs.json') ? route.fulfill({ json: file, headers: { 'access-control-allow-origin': '*' } }) : route.abort());
    await use(send);
    expect(errors).toEqual([]);
  },
});
test.describe.configure({ mode: 'parallel' });

const view = (page: Page): Promise<View> => page.evaluate(() => window.floorView!());
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const panel = (page: Page) => page.locator('aside.walk');
const invitation = (page: Page) => page.locator('.invitation');
const sentence = (page: Page) => page.getByText("Requests for Andrei's apps ride this line");
const heading = (page: Page) => panel(page).getByRole('heading', { level: 3 });
const open = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await expect(button(page, 'Guided walk')).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 5_000));
};
/** Lets the page's clock run on, and the page draw what it then shows. */
const wait = async (page: Page, seconds: number) => {
  await page.clock.fastForward(seconds * 1000);
  await page.clock.runFor(400);
};
/** Starts the walk and goes from stop to stop; each stop of the long run lasts eight seconds. */
const start = async (page: Page) => {
  await button(page, 'Guided walk').press('Enter');
  await page.clock.runFor(400);
  await expect(heading(page)).toHaveText(nameOf('intake'));
};
const toNext = (page: Page) => wait(page, 7.6);
/** What the walk's panel and the page around it leave of the screen. */
const room = (page: Page) => page.evaluate(() => {
  const e = document.querySelector('aside.walk')!;
  const [header, p, footer] = ['header', 'aside.walk', 'footer'].map((s) => document.querySelector(s)!.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
  return {
    scrolls: e.scrollHeight > e.clientHeight,
    inside: p.left >= 0 && p.right <= innerWidth && p.top >= header.bottom && p.bottom <= innerHeight,
    aboveFooter: p.bottom <= footer.top,
    upright: (Math.min(p.top, footer.top) - header.bottom) / innerHeight,
    sideways: (footer.top - header.bottom) / innerHeight,
  };
});
const no3d = (page: Page) => page.addInitScript(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
    return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
  } as typeof get;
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

// The invitation takes the sentence's place on a narrow screen, so the header is measured with either.
// @spec BOARD-070
test('the invitation stands under the sentence, or in its place on a narrow screen', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'the sizes are its own');
  send(runs);
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await expect(sentence(page)).toBeVisible();
  await expect(invitation(page)).toBeVisible();
  const [above, below] = [await sentence(page).boundingBox(), await invitation(page).boundingBox()];
  expect(below!.y).toBeGreaterThanOrEqual(above!.y + above!.height);
  const header = () => page.evaluate(() => document.querySelector('header')!.offsetHeight);
  const narrow = [[360, 640], [390, 664], [480, 800], [700, 900]] as const;
  const withIt: number[] = [];
  for (const [width, height] of narrow) {
    await page.setViewportSize({ width, height });
    await expect(sentence(page)).toBeHidden();
    await expect(invitation(page)).toBeVisible();
    withIt.push(await header());
  }
  await page.setViewportSize({ width: 390, height: 664 });
  await page.locator('button[data-run="a"]').press('Enter');
  await expect(invitation(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(invitation(page)).toBeVisible();
  await button(page, 'Steps').press('Enter');
  await expect(invitation(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(invitation(page)).toBeHidden();
  await expect(button(page, 'Guided walk')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 664 });
  await button(page, 'Not now').press('Enter');
  await expect(button(page, 'Guided walk')).toBeFocused();
  for (const [i, [width, height]] of narrow.entries()) {
    await page.setViewportSize({ width, height });
    await expect(sentence(page)).toBeVisible();
    expect([width, withIt[i]! - (await header()) <= 32]).toEqual([width, true]);
  }
});

// @spec BOARD-078
for (const [kind, sizes] of [['upright', [[360, 640], [390, 664], [820, 1180]]], ['sideways', [[640, 340], [740, 360], [1280, 800]]]] as const)
  for (const drawn of [true, false])
    test(`all of the walk's panel is in sight on an ${kind} screen${drawn ? '' : ' without 3D'}`.replace('an s', 'a s'), async ({ page, isMobile, send }) => {
      test.skip(isMobile, 'the sizes are its own');
      send(runs);
      if (!drawn) await no3d(page);
      await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
      await open(page);
      await start(page);
      // The notice of the made-up day takes room as well.
      await page.locator('.made-up').evaluate((e: HTMLElement) => ((e.hidden = false), (e.textContent = 'Everything shown is made up.')));
      for (const place of [...PLACES, 'the end'] as const) {
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          await expect(async () => {
            await page.clock.runFor(50);
            const { scrolls, inside, aboveFooter, upright, sideways } = await room(page);
            expect({ place, width, scrolls, inside, free: !drawn || (aboveFooter && (kind === 'upright' ? upright >= 0.3 : sideways >= 0.4)) }).toEqual({ place, width, scrolls: false, inside: true, free: true });
          }).toPass({ timeout: 10_000 });
          for (const name of [place === 'the end' ? 'Start again' : 'Pause', 'Leave the walk']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
          await expect(panel(page).getByRole('heading', { level: 2 })).toBeVisible({ visible: height >= 480 || place === 'intake' || place === 'the end' });
        }
        if (place === 'the end') await expect(panel(page)).toContainText('This ticket went live.');
        else await expect(panel(page)).toContainText(toldAt(LINE.spot(place)));
        if (place !== 'the end') await toNext(page);
      }
    });

// @spec BOARD-073, BOARD-078, PLAY-061
for (const [kind, width, height] of [['upright', 360, 640], ['sideways', 640, 340]] as const)
  test(`a longer line with long names fits the walk's panel: ${kind}`, async ({ page, isMobile, send }) => {
    test.skip(isMobile, 'the sizes are its own');
    test.setTimeout(120_000);
    const name = (s: string) => `${s} of everything there is now`.slice(0, 30);
    const factory = { ...LONGER, steps: LONGER.steps.map((s) => ({ ...s, name: name(s.name), description: `${'What this step does is told in many words '.repeat(3).slice(0, 109)}. And more.`, approval: s.approval && { name: name(s.approval.name), description: `${'Who decides here is told in many words '.repeat(3).slice(0, 109)}. And more.` } })) };
    send(runs, factory);
    await page.setViewportSize({ width, height });
    await open(page);
    await button(page, 'Guided walk').press('Enter');
    await page.clock.runFor(400);
    const { all, spots } = placesFrom(factory);
    for (const [i, place] of all.entries()) {
      await expect(heading(page)).toHaveText(spots[i]!.name);
      await expect(panel(page)).toContainText(`Stop ${i + 1} of ${all.length}`);
      await expect(panel(page)).toContainText(toldAt(spots[i]!));
      await expect(panel(page)).not.toContainText('And more.');
      await expect(async () => {
        await page.clock.runFor(50);
        const { scrolls, inside, aboveFooter, upright, sideways } = await room(page);
        expect({ place, scrolls, inside, aboveFooter, free: kind === 'upright' ? upright >= 0.3 : sideways >= 0.4 }).toEqual({ place, scrolls: false, inside: true, aboveFooter: true, free: true });
      }).toPass({ timeout: 10_000 });
      await toNext(page);
    }
    await expect(panel(page)).toContainText('This ticket went live.');
  });

// @spec BOARD-081
test('the words about an approval come without moving anything', async ({ page, send }) => {
  // Short words, and none before them: the room that is kept is then theirs alone.
  send([shipped('b', 80)]);
  await open(page);
  await start(page);
  // a plain run's first stops last seven seconds
  await wait(page, 14.5);
  await expect(heading(page)).toHaveText(nameOf('intent-barrier'));
  const places = () => panel(page).evaluate((e) => [e, ...e.querySelectorAll('h3, .decides, .keys, button')].map((x) => (({ top, left, width, height }) => [top, left, width, height])(x.getBoundingClientRect())));
  const words = panel(page).getByText('Andrei approved this one.');
  await expect(words).toBeHidden();
  const before = await places();
  await wait(page, 3.5);
  await expect(words).toBeVisible();
  expect(await places()).toEqual(before);
});

// @spec BOARD-043, BOARD-078
test('with large text the panel scrolls and keeps its buttons in sight', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'the sizes are its own');
  send(runs);
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page);
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await over()).toBeLessThanOrEqual(0);
  await page.addStyleTag({ content: 'html { font-size: 175% !important }' });
  expect(await over()).toBeLessThanOrEqual(0);
  await start(page);
  await expect.poll(async () => (await room(page)).scrolls).toBe(true);
  expect(await over()).toBeLessThanOrEqual(0);
  for (const name of ['Pause', 'Leave the walk']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  await panel(page).evaluate((e) => (e.scrollTop = 50));
  await toNext(page);
  await expect(heading(page)).toHaveText(nameOf('change-order'));
  expect(await panel(page).evaluate((e) => e.scrollTop)).toBe(0);
});

// @spec SCENE-038, SCENE-039
test('the camera goes to each stop, as to a chosen step, and back at the end', async ({ page, send }) => {
  send(runs);
  await open(page);
  const seen = async (place: Place) => {
    await expect(heading(page)).toHaveText(nameOf(place));
    const { step, free } = await page.evaluate(() => {
      const [header, footer, aside] = ['header', 'footer', 'aside.walk'].map((s) => document.querySelector(s)!.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
      const under = innerWidth <= innerHeight;
      return { step: window.floorView!().chosenStep!, free: { left: 0, top: header.bottom, right: under ? innerWidth : aside.left, bottom: under ? aside.top : footer.top } };
    });
    expect([place, step.left >= free.left - 1, step.right <= free.right + 1, step.top >= free.top - 1, step.bottom <= free.bottom + 1]).toEqual([place, true, true, true, true]);
    await expect(page.locator(`[data-place="${place}"]`)).toBeVisible();
  };
  await start(page);
  for (const place of PLACES) {
    await seen(place);
    await toNext(page);
  }
  await expect(panel(page)).toContainText('This ticket went live.');
  await wait(page, 3);
  const end = await view(page);
  expect(end.chosenStep).toBeNull();
  const upright = page.viewportSize()!.width <= page.viewportSize()!.height;
  if (!upright) expect(end.target).toEqual({ x: -1.5, y: 0.3, z: 0.6 });
  await button(page, 'Leave the walk').press('Enter');
  await wait(page, 1);
  expect((await view(page)).chosenStep).toBeNull();
  await expect(page.locator('[aria-current]')).toHaveCount(0);
});

// @spec SCENE-025, SCENE-038
test('the thumbs up of an approval is in sight above the panel', { tag: '@painted-on-phone' }, async ({ page, send }) => {
  send(runs);
  if (page.viewportSize()!.width > 1000) await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  await start(page);
  await toNext(page);
  await toNext(page);
  await expect(heading(page)).toHaveText(nameOf('intent-barrier'));
  await wait(page, 4.5);
  const { thumb, top, bottom } = await page.evaluate(() => {
    const [header, footer, aside] = ['header', 'footer', 'aside.walk'].map((s) => document.querySelector(s)!.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    return { thumb: window.floorView!().thumbs['intent-barrier'], top: header.bottom, bottom: innerWidth <= innerHeight ? aside.top : footer.top };
  });
  expect(thumb).toMatchObject({ reviewed: false });
  expect([thumb!.top >= top - 1, thumb!.bottom <= bottom + 1, thumb!.left >= 0]).toEqual([true, true, true]);
});

// @spec SCENE-034, SCENE-039
test('the next stop takes back a camera that the viewer has turned', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'the mouse turns it');
  send(runs);
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  await start(page);
  const angle = async () => {
    const { camera: c, target: t } = await view(page);
    return Math.atan2(c.x - t.x, c.z - t.z);
  };
  const front = await angle();
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.move(420, 300, { steps: 4 });
  await page.mouse.up();
  await page.clock.runFor(400);
  expect(Math.abs((await angle()) - front)).toBeGreaterThan(0.1);
  await toNext(page);
  await expect(heading(page)).toHaveText(nameOf('change-order'));
  expect(Math.abs((await angle()) - front)).toBeLessThan(0.01);
});

// @spec BOARD-078, FLAT-012
test('in the flat view each stop has its box in sight, clear of the panel', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 360, height: 640 } : { width: 1024, height: 640 });
  await open(page);
  await button(page, 'Flat view').press('Enter');
  await start(page);
  for (const [i, place] of PLACES.entries()) {
    if (i > 0) await toNext(page);
    await expect(heading(page)).toHaveText(nameOf(place));
    const shown = await page.evaluate((name) => {
      const b = document.querySelector(`[data-box="${name}"]`)!.getBoundingClientRect();
      const over = [...document.querySelectorAll('header, .corner, aside')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
      return { onScreen: b.top >= 0 && b.bottom <= innerHeight, clear: over.every((r) => b.right <= r.left || b.left >= r.right || b.bottom <= r.top || b.top >= r.bottom) };
    }, place);
    expect(shown, place).toEqual({ onScreen: true, clear: true });
    const { scrolls, inside } = await room(page);
    expect({ scrolls, inside }, place).toEqual({ scrolls: false, inside: true });
  }
});

// @spec BOARD-086
test('how to move the picture is not said during the walk', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await open(page);
  const hint = page.getByText('Drag to look around');
  await page.clock.runFor(400);
  await expect(hint).toBeVisible();
  await start(page);
  await expect(hint).toBeHidden();
});

// @spec SCENE-022
test('no name stands under the buttons at the left edge', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'the sizes are its own');
  await open(page);
  // The camera shows the crate that changed last, and with these steps and sizes the names of the back row come under the buttons.
  for (const step of ['deploy-prod', 'check-and-record'] as const) {
    send([reached(step, { id: `at-${step}`, ticket: 'APP-1' }), shipped('c', 5)]);
    await expect(async () => {
      await page.clock.fastForward(5000);
      await page.clock.runFor(200);
      expect(Object.keys((await view(page)).crates)).toContain(`at-${step}`);
    }).toPass({ timeout: 20_000 });
    await wait(page, 5);
    for (const [width, height] of [[390, 640], [390, 664], [414, 664], [414, 740]] as const) {
      await page.setViewportSize({ width, height });
      // the page learns of its new size a moment after it has it, by the real clock
      await expect.poll(async () => {
        await page.clock.runFor(100);
        return page.evaluate(() => [innerWidth, document.querySelector('canvas')!.clientWidth, getComputedStyle(document.documentElement).getPropertyValue('--top')]);
      }).toEqual([width, width, `${await page.evaluate(() => document.querySelector('header')!.offsetHeight)}px`]);
      await page.clock.runFor(300);
      const covered = await page.evaluate(() => {
        const b = document.querySelector('.corner')!.getBoundingClientRect();
        const names = [...document.querySelectorAll<HTMLElement>('[data-name]')].filter((e) => getComputedStyle(e).visibility === 'visible');
        return { some: names.length > 0, under: names.filter((e) => ((r) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top)(e.getBoundingClientRect())).map((e) => e.textContent) };
      });
      expect.soft([step, width, height, covered]).toEqual([step, width, height, { some: true, under: [] }]);
    }
  }
});

// @spec BOARD-074, BOARD-076, BOARD-040, SCENE-039
test('the walk is used with the keyboard alone', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'a phone has no Tab key');
  send(runs);
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  await button(page, 'Start the walk').focus();
  for (const name of ['Start the walk', 'Not now']) {
    await expect(button(page, name)).toBeFocused();
    expect(await button(page, name).evaluate((e) => parseFloat(getComputedStyle(e).outlineWidth))).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Tab');
  }
  await button(page, 'Start the walk').press('Enter');
  await page.clock.runFor(400);
  await expect(button(page, 'Pause')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Go on')).toBeFocused();
  await wait(page, 30);
  await expect(panel(page)).toContainText('Stop 1 of 10');
  await page.keyboard.press('Enter');
  await toNext(page);
  await expect(panel(page)).toContainText('Stop 2 of 10');
  await page.keyboard.press('Tab');
  await expect(button(page, 'Leave the walk')).toBeFocused();
  expect(await page.locator('button:visible').allTextContents()).toEqual(['Pause', 'Leave the walk']);
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(button(page, 'Guided walk')).toBeFocused();
  await expect(invitation(page)).toBeHidden();
});

// @spec BOARD-074
test("a click on a place's name leaves the walk for that step", async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'once is enough');
  send(runs);
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  await start(page);
  await page.locator('[data-place="intake"]').dispatchEvent('click');
  await expect(page.locator('aside.step')).toBeVisible();
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('aside.step')).toBeFocused();
});

// @spec BOARD-074, SCENE-035
test('a click on a machine leaves the walk for that step', async ({ page, isMobile, send }) => {
  test.skip(isMobile, 'once is enough');
  send(runs);
  await page.setViewportSize({ width: 900, height: 600 });
  await open(page);
  await start(page);
  await wait(page, 2);
  // the walk's first stop shows Intake large, with the place on the belt before it
  const at = (await view(page)).places['intake']!;
  await page.mouse.click(at.x, at.y - 60);
  await expect(page.locator('aside.step').getByRole('heading')).toHaveText(nameOf('intake'));
  await expect(panel(page)).toBeHidden();
});

// @spec BOARD-045
test("the walk's text stands out from what is behind it", async ({ page, send }) => {
  send(runs);
  await open(page);
  await expect(invitation(page)).toBeVisible();
  expect(await weakTexts(page)).toEqual([]);
  await start(page);
  await toNext(page);
  await toNext(page);
  await expect(panel(page)).toContainText('A person decides here');
  expect(await weakTexts(page)).toEqual([]);
});
