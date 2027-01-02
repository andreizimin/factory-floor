// The demo: a made-up busy day with every situation in it. Its projects and tickets are invented, and each ticket is called DEMO.
import type { Ask } from './feed';
import { STEPS, type Attempt, type Outcome, type PublicFile, type Review, type Run, type Status, type Step, type Wait } from './format';

type Doing = 'work' | 'review' | 'approve' | 'ask';
/** How many look at a change in the made-up day. */
const REVIEWERS = 3;
/** A step's attempt as what happens in it, in seconds; or a stop that Andrei has to deal with. */
type Turn = { step: Step; does: [Doing, number][]; passed: boolean } | { stop: number };
interface Story { project: string; title: string; size: Run['size']; mustStop?: boolean; /** Whether Andrei looked before he approved; left out where the record does not say. */ reviewed?: boolean; /** What the factory counted when the run ended; left out where it has no count. */ tokens?: number; starts: number; outcome?: Outcome; turns: Turn[] }

const turn = (step: Step, ...does: [Doing, number][]): Turn => ({ step, does, passed: true });
const work = (step: Step, seconds: number): Turn => turn(step, ['work', seconds]);
const failed = (step: Step, ...does: [Doing, number][]): Turn => ({ step, does, passed: false });
const plan = (seconds: number, wait: number): Turn[] => [work('intake', 1), turn('change-order', ['work', seconds], ['approve', wait])];
const release = (wait: number): Turn[] => [work('deploy-dev', 5), turn('preview', ['work', 8], ['approve', wait]), work('deploy-prod', 9), work('check-and-record', 5)];
const HOUR = 3600;
const old = (hours: number, project: string, title: string, size: Run['size'] = 'small'): Story => ({
  project, title, size, starts: -hours * HOUR,
  turns: [work('intake', 1), turn('change-order', ['work', 140], ['approve', 400]), work('build', 300), work('gate', 480), work('deploy-dev', 5), turn('preview', ['work', 120], ['approve', 900]), work('deploy-prod', 510), work('check-and-record', 5)],
});

/** The tickets that were over before the demo began. */
const BEFORE: Story[] = [
  old(30, 'paper-boats', '[paper-boats] Fold a boat with two fingers'),
  old(27, 'frog-race', '[frog-race] A softer landing sound'),
  { ...old(8, 'night-sky', '[night-sky] Show how far away a star is', 'medium'), tokens: 31_420_000 },
  { ...old(6, 'pancake-timer', '[pancake-timer] A timer for thick pancakes', 'medium'), tokens: 18_050_000, outcome: 'reverted' },
  { project: 'frog-race', title: '[frog-race] Two frogs at once', size: 'medium', starts: -5 * HOUR, outcome: 'rejected', turns: [work('intake', 1), failed('change-order', ['work', 200], ['approve', 600])] },
  { project: 'night-sky', title: '[night-sky] A new color for the moon', size: 'small', starts: -4 * HOUR, outcome: 'abandoned', turns: [...plan(90, 200), work('build', 400), failed('gate', ['work', 300]), { stop: 500 }] },
];
/** The tickets that come in every round, by the seconds from its beginning. */
const ROUNDS: Story[] = [
  { project: 'paper-boats', title: '[paper-boats] Save a boat as a picture', size: 'small', tokens: 180_000, starts: -34, turns: [...plan(8, 6), work('build', 21), work('gate', 10), ...release(12)] },
  { project: 'word-garden', title: '[word-garden] Practice only the words I miss', size: 'medium', reviewed: true, tokens: 420_000, starts: -26, turns: [...plan(8, 5), work('build', 18), failed('gate', ['work', 9]), work('build', 12), work('gate', 9), ...release(14)] },
  { project: 'night-sky', title: '[night-sky] Keep my stars after an update', size: 'medium', mustStop: true, reviewed: true, starts: 4, turns: [...plan(10, 16), work('build', 14), work('gate', 9), ...release(16)] },
  { project: 'pancake-timer', title: '[pancake-timer] [Bug] Bigger buttons on phones', size: 'small', reviewed: false, starts: 15, turns: [work('intake', 1), turn('change-order', ['work', 7], ['ask', 9], ['work', 6], ['approve', 7]), work('build', 12), work('gate', 9), failed('deploy-dev', ['work', 5]), { stop: 14 }, ...release(8)] },
  { project: 'frog-race', title: '[frog-race] The jump feels late on old phones', size: 'small', starts: 40, outcome: 'rejected', turns: [work('intake', 1), failed('change-order', ['work', 9], ['approve', 12])] },
  { project: 'paper-boats', title: '[paper-boats] Undo more than one step', size: 'medium', reviewed: false, starts: 58, turns: [...plan(9, 8), work('build', 13), work('gate', 9), ...release(9)] },
  { project: 'night-sky', title: '[night-sky] Stars that fall when all are found', size: 'medium', reviewed: true, starts: -48, turns: [...plan(9, 7), work('build', 18), work('gate', 9), work('deploy-dev', 5), turn('preview', ['work', 2], ['review', 32], ['approve', 8]), work('deploy-prod', 9), work('check-and-record', 5)] },
];
/** How long after something was asked Andrei sees it, in seconds. */
const UNSEEN = 1;

/** A story up to a moment, as the factory would record it; null before it starts. */
function tell(story: Story, number: number, start: number, until: number, changes?: (second: number) => void): Run | null {
  if (story.starts > until) return null;
  const at = (second: number) => new Date(start + second * 1000).toISOString();
  const ticket = `DEMO-${number}`;
  const steps: Attempt[] = [];
  const waits: Wait[] = [];
  let [clock, step, status, stepStarted]: [number, Step, Status, number] = [story.starts, 'intake', 'running', story.starts];
  let over = true;
  let review: Review | null = null;
  /** Lets time pass; false when the moment lies in it. */
  const pass = (seconds: number): boolean => {
    changes?.(clock);
    if (clock + seconds > until) return (over = false);
    clock += seconds;
    return true;
  };
  for (const t of story.turns) {
    if ('stop' in t) {
      status = 'stopped';
      const from = clock;
      if (!pass(t.stop)) break;
      waits.push({ kind: 'rescue', step, shownAt: at(from + UNSEEN), dealtAt: at(clock) });
      continue;
    }
    step = t.step;
    stepStarted = clock;
    for (const [doing, seconds] of t.does) {
      status = ({ work: 'running', review: 'running', approve: 'waiting-approval', ask: 'waiting-answer' } as const)[doing];
      const from = clock;
      if (doing === 'review') {
        for (let done = 0; done <= REVIEWERS && over; done++) {
          review = { startedAt: at(from), of: REVIEWERS, done };
          pass(seconds / (REVIEWERS + 1));
        }
        if (!over) break;
        review = null;
        continue;
      }
      if (!pass(seconds)) break;
      if (doing !== 'work') waits.push({ kind: doing === 'ask' ? 'question' : 'approval', step, shownAt: at(from + UNSEEN), dealtAt: at(clock), ...(doing === 'approve' && story.reviewed !== undefined ? { reviewed: story.reviewed } : {}) });
    }
    if (!over) break;
    steps.push({ step, attempt: steps.filter((s) => s.step === step).length + 1, startedAt: at(stepStarted), endedAt: at(clock), passed: t.passed });
  }
  changes?.(clock);
  const outcome = over ? (story.outcome ?? 'shipped') : null;
  // The factory holds a title back until the plan is approved, and that of a must-stop change until it has shipped.
  const isPublic = story.mustStop ? outcome === 'shipped' : steps.some((s) => s.step === 'change-order' && s.passed);
  return {
    id: `${story.project}-${ticket}`, project: story.project, ticket, title: isPublic ? story.title : null, size: story.size, mustStop: story.mustStop ?? false,
    step, status: over ? 'ended' : status, outcome, startedAt: at(story.starts), stepStartedAt: at(stepStarted), endedAt: over ? at(clock) : null, steps, waits, review,
    ...(over && story.tokens !== undefined ? { tokens: story.tokens } : {}),
  };
}

/** After how many seconds the next round begins, while the last tickets of the one before are still on their way. */
const ROUND = 100;
/** For how many seconds a ticket stays in the files after it has ended. */
const KEPT = 600;
/** The seconds of a round at which its files change. */
const CHANGES = ROUNDS.flatMap((s) => {
  const all: number[] = [];
  tell(s, 0, 0, Infinity, (second) => all.push(second));
  return all;
});
/** Of a round, from the start of its first ticket to the end of its last, in seconds after its beginning. */
const [FIRST, LAST] = [Math.min(...CHANGES), Math.max(...CHANGES)];
/** The rounds with a ticket in the files at a second of the demo. */
function roundsAt(second: number): number[] {
  const from = Math.max(0, Math.ceil((second - KEPT - LAST) / ROUND));
  const to = Math.max(0, Math.floor((second - FIRST) / ROUND));
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}
/** The moments, in milliseconds, at which the files change in the first two rounds. */
export function moments(): number[] {
  return [...new Set([0, ...[0, 1].flatMap((k) => CHANGES.map((c) => (k * ROUND + c) * 1000))])].filter((m) => m >= 0).sort((a, b) => a - b);
}
/** The factory's description of itself, as far as the page reads it. */
const FACTORY = { steps: STEPS.map((id) => ({ id, approval: id === 'change-order' ? { kind: 'intent' } : id === 'preview' ? { kind: 'behavior' } : null })) };
/** What the factory would have sent `at` milliseconds into a demo that began at `start`. */
// @spec FEED-032, FEED-034, FEED-036, FEED-037
export function fileAt(start: number, at: number): PublicFile {
  const second = at / 1000;
  const before = BEFORE.map((s, i) => tell(s, i + 1, start, second));
  const coming = roundsAt(second).flatMap((k) => ROUNDS.map((s, i) => tell(s, BEFORE.length + k * ROUNDS.length + i + 1, start + k * ROUND * 1000, second - k * ROUND)));
  const kept = (run: Run | null) => run && (!run.endedAt || Date.parse(run.endedAt) + KEPT * 1000 > start + at);
  return { format: 1, sentAt: new Date(start + at).toISOString(), runs: [...before, ...coming.filter(kept)].flatMap((r) => r ?? []), factory: FACTORY };
}

// @spec FEED-030, FEED-031
export function askMadeUpDay(now: () => number): Ask {
  const first = now();
  return async () => {
    const since = now() - first;
    const changes = roundsAt(since / 1000).flatMap((k) => CHANGES.map((c) => (k * ROUND + c) * 1000));
    return { status: 200, body: JSON.stringify(fileAt(first, Math.max(0, ...changes.filter((m) => m <= since)))) };
  };
}
