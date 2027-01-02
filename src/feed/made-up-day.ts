// A made-up busy day with every situation in it, for previews. Never part of the production build.
import type { Ask } from './feed';
import { STEPS, type Attempt, type Outcome, type PublicFile, type Review, type Run, type Status, type Step, type Wait } from './format';

type Doing = 'work' | 'review' | 'approve' | 'ask';
/** How many look at a change in the made-up day. */
const REVIEWERS = 3;
/** A step's attempt as what happens in it, in seconds; or a stop that Andrei has to deal with. */
type Turn = { step: Step; does: [Doing, number][]; passed: boolean } | { stop: number };
interface Story { project: string; ticket: string; title: string; size: Run['size']; mustStop?: boolean; /** Whether Andrei looked before he approved; left out where the record does not say. */ reviewed?: boolean; /** What the factory counted when the run ended; left out where it has no count. */ tokens?: number; starts: number; outcome?: Outcome; turns: Turn[] }

const turn = (step: Step, ...does: [Doing, number][]): Turn => ({ step, does, passed: true });
const work = (step: Step, seconds: number): Turn => turn(step, ['work', seconds]);
const failed = (step: Step, ...does: [Doing, number][]): Turn => ({ step, does, passed: false });
const plan = (seconds: number, wait: number): Turn[] => [work('intake', 1), turn('change-order', ['work', seconds], ['approve', wait])];
const release = (wait: number): Turn[] => [work('deploy-dev', 5), turn('preview', ['work', 8], ['approve', wait]), work('deploy-prod', 9), work('check-and-record', 5)];
const HOUR = 3600;
const old = (hours: number, project: string, ticket: string, title: string, size: Run['size'] = 'small'): Story => ({
  project, ticket, title, size, starts: -hours * HOUR,
  turns: [work('intake', 1), turn('change-order', ['work', 140], ['approve', 400]), work('build', 300), work('gate', 480), work('deploy-dev', 5), turn('preview', ['work', 120], ['approve', 900]), work('deploy-prod', 510), work('check-and-record', 5)],
});

const STORIES: Story[] = [
  old(30, 'folding-app', 'DAY-1', '[folding-app] Fold with two fingers'),
  old(27, 'kangaroo', 'DAY-2', '[kangaroo] A softer landing sound'),
  { ...old(8, 'slingshot', 'DAY-3', '[slingshot] Show how far the stone flew', 'medium'), tokens: 31_420_000 },
  { ...old(6, 'dima-quiz', 'DAY-4', '[dima-quiz] Questions about the sea', 'medium'), tokens: 18_050_000, outcome: 'reverted' },
  { project: 'kangaroo', ticket: 'DAY-5', title: '[kangaroo] Two players at once', size: 'medium', starts: -5 * HOUR, outcome: 'rejected', turns: [work('intake', 1), failed('change-order', ['work', 200], ['approve', 600])] },
  { project: 'slingshot', ticket: 'DAY-6', title: '[slingshot] A new sky', size: 'small', starts: -4 * HOUR, outcome: 'abandoned', turns: [...plan(90, 200), work('build', 400), failed('gate', ['work', 300]), { stop: 500 }] },
  { project: 'folding-app', ticket: 'DAY-10', title: '[folding-app] Save a drawing as a picture', size: 'small', tokens: 860_000, starts: -34, turns: [...plan(8, 6), work('build', 21), work('gate', 10), ...release(12)] },
  { project: 'learn-mandalorian', ticket: 'DAY-11', title: '[learn-mandalorian] Practice only the letters I miss', size: 'medium', reviewed: true, tokens: 24_700_000, starts: -26, turns: [...plan(8, 5), work('build', 18), failed('gate', ['work', 9]), work('build', 12), work('gate', 9), ...release(14)] },
  { project: 'slingshot', ticket: 'DAY-12', title: '[slingshot] Keep my best score after an update', size: 'medium', mustStop: true, reviewed: true, starts: 4, turns: [...plan(10, 16), work('build', 14), work('gate', 9), ...release(16)] },
  { project: 'dima-quiz', ticket: 'DAY-13', title: '[dima-quiz] [Bug] Bigger answer buttons on phones', size: 'small', reviewed: false, starts: 15, turns: [work('intake', 1), turn('change-order', ['work', 7], ['ask', 9], ['work', 6], ['approve', 7]), work('build', 12), work('gate', 9), failed('deploy-dev', ['work', 5]), { stop: 14 }, ...release(8)] },
  { project: 'kangaroo', ticket: 'DAY-14', title: '[kangaroo] The jump feels late on old phones', size: 'small', starts: 40, outcome: 'rejected', turns: [work('intake', 1), failed('change-order', ['work', 9], ['approve', 12])] },
  { project: 'folding-app', ticket: 'DAY-15', title: '[folding-app] Undo more than one step', size: 'medium', reviewed: false, starts: 58, turns: [...plan(9, 8), work('build', 13), work('gate', 9), ...release(9)] },
  { project: 'slingshot', ticket: 'DAY-16', title: '[slingshot] Stars that fall when a level is won', size: 'medium', reviewed: true, starts: -48, turns: [...plan(9, 7), work('build', 18), work('gate', 9), work('deploy-dev', 5), turn('preview', ['work', 2], ['review', 32], ['approve', 8]), work('deploy-prod', 9), work('check-and-record', 5)] },
];
/** How long after something was asked Andrei sees it, in seconds. */
const UNSEEN = 1;

/** A story up to a moment, as the factory would record it; null before it starts. */
function tell(story: Story, start: number, until: number, changes?: (second: number) => void): Run | null {
  if (story.starts > until) return null;
  const at = (second: number) => new Date(start + second * 1000).toISOString();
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
    // Each day has runs of its own, so that none of them seems to go back to its beginning.
    id: `${story.project}-${story.ticket}-${start}`, project: story.project, ticket: story.ticket, title: isPublic ? story.title : null, size: story.size, mustStop: story.mustStop ?? false,
    step, status: over ? 'ended' : status, outcome, startedAt: at(story.starts), stepStartedAt: at(stepStarted), endedAt: over ? at(clock) : null, steps, waits, review,
    ...(over && story.tokens !== undefined ? { tokens: story.tokens } : {}),
  };
}

/** The moments, in milliseconds, at which the day's files change. */
export function moments(): number[] {
  const all = new Set([0]);
  for (const s of STORIES) tell(s, 0, Infinity, (second) => second > 0 && all.add(second * 1000));
  return [...all].sort((a, b) => a - b);
}
/** The factory's description of itself, as far as the page reads it. */
const FACTORY = { steps: STEPS.map((id) => ({ id, approval: id === 'change-order' ? { kind: 'intent' } : id === 'preview' ? { kind: 'behavior' } : null })) };
/** What the factory would have sent `at` milliseconds into a day that began at `start`. */
// @spec FEED-032
export function fileAt(start: number, at: number): PublicFile {
  return { format: 1, sentAt: new Date(start + at).toISOString(), runs: STORIES.flatMap((s) => tell(s, start, at / 1000) ?? []), factory: FACTORY };
}
const MOMENTS = moments();
/** How long the day lasts, in milliseconds, with the last file's ten seconds. */
export const LENGTH = MOMENTS.at(-1)! + 10_000;

// @spec FEED-030, FEED-031, FEED-034
export function askMadeUpDay(now: () => number): Ask {
  const first = now();
  return async () => {
    const since = now() - first;
    const start = first + Math.floor(since / LENGTH) * LENGTH;
    const moment = MOMENTS.findLast((m) => start + m <= now()) ?? 0;
    return { status: 200, body: JSON.stringify(fileAt(start, moment)) };
  };
}
