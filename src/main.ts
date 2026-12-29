// Puts the parts of the page together: the feed's runs go to playback, and what playback shows goes to the picture and the board.
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import { RUN_DATA, stageName } from '../deploy/hosting';
import { Board } from './board/board';
import { Feed, type Ask, type FeedView } from './feed/feed';
import { Playback } from './playback/playback';
import { Colors } from './scene/look';
import { Scene } from './scene/scene';
import './style.css';

/** How often the words follow the picture, in milliseconds. */
const WORDS = 125;
const byId = (id: string) => document.getElementById(id)!;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = new Colors();
// The production build has neither this file nor a way to choose it.
// @spec FEED-033
const madeUpDay = import.meta.env.VITE_STAGE !== 'production' ? await import('./feed/made-up-day') : null;
const askFactory: Ask = async (signal) => {
  const answer = await fetch(RUN_DATA, { signal, cache: 'no-cache' });
  return { status: answer.status, body: await answer.text() };
};

let view: FeedView;
let playback: Playback;
let feed: Feed | undefined;
/** Drops all runs and begins as if the page had just been opened. */
// @spec FEED-035
function begin(ask: Ask, madeUp: boolean): void {
  feed?.close();
  view = { state: 'waiting', runs: [], sentAt: null, knownUntil: null, approvals: [] };
  playback = new Playback({ reducedMotion: motion.matches, madeUp });
  feed = new Feed(ask, (v) => {
    view = v;
    playback.update(v, Date.now());
  });
  feed.open(!document.hidden);
}

const board = new Board(byId('page'), {
  color: (project) => colors.of(project),
  madeUpDay: import.meta.env.VITE_STAGE !== 'production',
  stage: stageName(import.meta.env.VITE_STAGE),
  actions: {
    choose: (mode) => act(() => playback.choose(mode, Date.now())),
    pause: () => act(() => playback.pause(Date.now())),
    resume: () => act(() => playback.resume(Date.now())),
    seek: (moment) => act(() => playback.seek(moment, Date.now())),
    speed: (speed) => act(() => playback.speed(speed, Date.now())),
    seekRun: (id) => playback.seekRun(id, Date.now()),
    madeUpDay: (on) => {
      if (madeUpDay) act(() => begin(on ? madeUpDay.askMadeUpDay(Date.now) : askFactory, on));
    },
  },
});
const showWords = () => board.show(view, playback.floor(Date.now()), Date.now());
/** The words follow at once what the viewer does. */
function act(what: () => void): void {
  what();
  showWords();
}
begin(askFactory, false);
await Promise.race([document.fonts.load('700 66px "Barlow Semi Condensed"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});

const header = document.querySelector('header')!;
const scene = Scene.start(byId('view'), byId('names'), {
  colors,
  reducedMotion: () => motion.matches,
  chooseRun: (id) => board.chooseRun(id),
  explain: (place) => board.explain(place),
  cannotDraw: () => board.cannotDraw(),
  // On a tall screen the panel stands under the chosen crate, not beside it.
  covered: () => ({ top: header.offsetHeight, bottom: board.covered + (innerWidth <= innerHeight ? board.panelHeight : 0) }),
});
if (import.meta.env.VITE_STAGE !== 'production' && scene) window.floorView = () => scene.view();

// The panels stand between the header and the footer, whose heights follow their text.
const measure = new ResizeObserver(() => {
  document.documentElement.style.setProperty('--top', `${header.offsetHeight}px`);
  document.documentElement.style.setProperty('--bottom', `${board.covered}px`);
});
measure.observe(header);
measure.observe(document.querySelector('footer')!);

let frame = 0;
let worded = 0;
function draw(now: number): void {
  frame = requestAnimationFrame(draw);
  if (now - worded >= WORDS) {
    worded = now;
    showWords();
  }
  scene?.draw(playback.floor(Date.now()), board.chosen, now);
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
  feed?.visible(!document.hidden);
});
if (!document.hidden) frame = requestAnimationFrame(draw);
