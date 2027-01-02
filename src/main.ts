// Puts the parts of the page together: the feed's runs go to playback, and what playback shows goes to the picture and the board.
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import { RUN_DATA, stageName } from '../deploy/hosting';
import { Board } from './board/board';
import { Feed, type Ask, type FeedView } from './feed/feed';
import { askMadeUpDay } from './feed/made-up-day';
import { Flat } from './flat/flat';
import { Playback } from './playback/playback';
import { Colors } from './scene/look';
import { Scene } from './scene/scene';
import './style.css';

/** How often the words follow the picture, in milliseconds. */
const WORDS = 125;
const byId = (id: string) => document.getElementById(id)!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
/** Where the list of steps has no room beside a panel. */
// @spec BOARD-064
const small = matchMedia('(max-aspect-ratio: 1), (max-width: 63.99rem)');
const colors = new Colors();
const askFactory: Ask = async (signal) => {
  const answer = await fetch(RUN_DATA, { signal, cache: 'no-cache' });
  return { status: answer.status, body: await answer.text() };
};

let view: FeedView;
let playback: Playback;
let feed: Feed;
let scene: Scene | null = null;
/** The real runs and the demo's: each have a feed, a playback and their projects' colors. */
interface Source { feed: Feed; view: FeedView; playback: Playback; colors: Map<string, string> }
const source = (ask: Ask, madeUp: boolean): Source => {
  const own: Source = {
    view: { state: 'waiting', runs: [], sentAt: null, knownUntil: null, approvals: [] },
    playback: new Playback({ reducedMotion: motion.matches, madeUp }),
    colors: new Map(),
    feed: new Feed(ask, (v) => {
      own.view = v;
      own.playback.update(v, Date.now());
      if (playback === own.playback) view = v;
    }),
  };
  return own;
};
const real = source(askFactory, false);
function use(from: Source): void {
  ({ view, playback, feed } = from);
  colors.use(from.colors);
  feed.open(!document.hidden);
}
/** Begins the demo, or goes back to the real runs, for which the time of the demo is as if the page had been hidden. */
// @spec FEED-030, FEED-035
function demo(on: boolean): void {
  if (on) {
    real.playback.hidden(Date.now());
    real.feed.visible(false);
    return use(source(askMadeUpDay(Date.now), true));
  }
  feed.close();
  real.playback.shown(Date.now());
  use(real);
}

const flat = new Flat({
  color: (project) => colors.of(project),
  chooseRun: (id) => board.chooseRun(id),
  chooseStep: (place) => board.chooseStep(place),
  scroller: byId('page'),
  free: () => board.free,
});
const board: Board = new Board(byId('page'), {
  flat: flat.element,
  // @spec SCENE-042, BOARD-087
  laidFlat: (on) => {
    scene?.rest(on);
    if (on) showWords();
    else flat.hide();
  },
  color: (project) => colors.of(project),
  stage: stageName(import.meta.env.VITE_STAGE),
  small: () => small.matches,
  actions: {
    choose: (mode) => act(() => playback.choose(mode, Date.now())),
    pause: () => act(() => playback.pause(Date.now())),
    resume: () => act(() => playback.resume(Date.now())),
    seek: (moment) => act(() => playback.seek(moment, Date.now())),
    speed: (speed) => act(() => playback.speed(speed, Date.now())),
    seekRun: (id) => playback.seekRun(id, Date.now()),
    startWalk: () => act(() => playback.startWalk(Date.now())),
    pauseWalk: () => act(() => playback.pauseWalk(Date.now())),
    resumeWalk: () => act(() => playback.resumeWalk(Date.now())),
    leaveWalk: () => act(() => playback.leaveWalk(Date.now())),
    madeUpDay: (on) => {
      demo(on);
      // The demo's first file is there at once. Words without it would change the header's height for a moment, and with it the button's place.
      setTimeout(showWords);
    },
  },
});
small.addEventListener('change', () => board.reshaped());
// @spec FLAT-014
function showWords(): void {
  const now = Date.now();
  const floor = playback.floor(now);
  board.show(view, floor, now);
  if (board.flat) flat.show(floor, view.runs, { run: board.chosen, step: board.step, choice: board.choice });
}
/** The words follow at once what the viewer does. */
function act(what: () => void): void {
  what();
  showWords();
}
use(real);
await Promise.race([document.fonts.load('700 66px "Barlow Semi Condensed"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});

const header = document.querySelector('header')!;
scene = Scene.start(byId('view'), byId('names'), {
  colors,
  reducedMotion: () => motion.matches,
  chooseRun: (id) => board.chooseRun(id),
  chooseStep: (place) => board.chooseStep(place),
  cannotDraw: () => board.cannotDraw(),
  over: () => board.overPicture,
  cameraMoved: () => board.cameraMoved(),
  // On a tall screen an open panel stands under the picture, not beside it.
  // @spec SCENE-025, SCENE-038
  covered: () => {
    const panel = board.openPanel;
    const under = innerWidth <= innerHeight;
    return {
      top: header.offsetHeight,
      bottom: board.covered + (under ? board.panelHeight : 0),
      left: board.stepsReach,
      right: panel && !under ? innerWidth - panel.left : 0,
    };
  },
});
if (import.meta.env.VITE_STAGE !== 'production' && scene) window.floorView = () => scene!.view();

// The panels stand between the header and the footer, whose heights follow their text.
const measured = () => {
  document.documentElement.style.setProperty('--top', `${header.offsetHeight}px`);
  document.documentElement.style.setProperty('--bottom', `${board.covered}px`);
  board.measured();
};
// The footer's height can follow from the header's. Setting it while the browser still tells the sizes is an error in Safari, so it waits a frame.
let due = 0;
const measure = new ResizeObserver((changes) => {
  if (due) return;
  if (!changes.some((c) => c.target === header)) return measured();
  due = requestAnimationFrame(() => {
    due = 0;
    measured();
  });
});
measure.observe(header);
measure.observe(document.querySelector('footer')!);
// The list of steps is not observed itself: its room follows from the heights above, and Safari reports a loop.
addEventListener('resize', () => board.measured());

let frame = 0;
let worded = 0;
function draw(now: number): void {
  frame = requestAnimationFrame(draw);
  if (now - worded >= WORDS) {
    worded = now;
    showWords();
  }
  if (!board.flat) scene?.draw(playback.floor(Date.now()), { run: board.chosen, step: board.step, choice: board.choice }, now);
}
// @spec SCENE-042, FEED-003, FEED-004
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(frame);
  if (document.hidden) {
    playback.hidden(Date.now());
    scene?.paused();
  } else {
    playback.shown(Date.now());
    frame = requestAnimationFrame(draw);
  }
  feed.visible(!document.hidden);
});
if (!document.hidden) frame = requestAnimationFrame(draw);
