// Runs for tests, written as a short history: at(minutes) counts from noon.
import type { FeedView } from '../feed/feed';
import { lineOf, type Attempt, type Kind, type Line, type LineStep, type Run, type Step, type Wait } from '../feed/format';
import { OWN_LINE } from '../feed/own-line';
import { Places, type Place } from '../playback/places';

export const NOON = Date.parse('2026-12-01T12:00:00.000Z');
export const ms = (minutes: number): number => NOON + minutes * 60_000;
export const at = (minutes: number): string => new Date(ms(minutes)).toISOString();

export const attempt = (step: Step, from: number, to: number, passed = true, n = 1): Attempt => ({ step, attempt: n, startedAt: at(from), endedAt: at(to), passed });
export const wait = (kind: Kind, step: Step, shown: number, dealt: number) => ({ kind, step, shownAt: at(shown), dealtAt: at(dealt) });
/** An approval that says whether Andrei looked at the change. */
export const looked = (step: Step, shown: number, dealt: number, reviewed: boolean): Wait => ({ ...wait('approval', step, shown, dealt), reviewed });
type Told = Pick<LineStep, 'id' | 'name' | 'description' | 'approval'> & { after: Step | null; gate: boolean; backTo: Step | null };
/** The factory's steps as its description of itself has them. */
const told = (steps: Pick<LineStep, 'id' | 'name' | 'description' | 'approval'>[]): Told[] => steps.map((s, i) => ({ gate: false, backTo: null, ...s, after: steps[i - 1]?.id ?? null }));
const TODAY = told(OWN_LINE.steps);
/** The factory's description of itself with an approval at the steps given, or at today's two. */
export const describedWith = (...approvals: Step[]) => ({
  format: 1,
  steps: TODAY.map((s) => ({ ...s, approval: approvals.length === 0 || approvals.includes(s.id) ? (s.approval ?? (approvals.length ? { name: `${s.name} approval`, description: 'Andrei decides.' } : null)) : null })),
});
/** Another line: today's steps by their identifiers, and a step of that name for any other. */
export const describedAs = (...ids: Step[]) => ({
  format: 1,
  steps: told(ids.map((id) => OWN_LINE.steps.find((s) => s.id === id) ?? { id, name: `The ${id}`, description: `Does the ${id}. It is a new step.`, approval: null })).map((s) => (s.backTo && !ids.includes(s.backTo) ? { ...s, backTo: null } : s)),
});
/** Twelve steps, one of them new with an approval, and two that run at the same time. */
export const LONGER = (() => {
  const { steps } = describedAs('intake', 'change-order', 'design', 'build', 'gate', 'safety', 'speed', 'deploy-dev', 'preview', 'deploy-prod', 'check-and-record', 'news');
  const after = (id: Step) => steps.find((s) => s.id === id)!;
  after('design').approval = { name: 'Design approval', description: 'The owner agrees to the design. It is a new approval.' };
  after('speed').after = after('safety').after;
  return { format: 1, steps };
})();
/** Without the step `deploy-dev`. */
export const SHORTER = describedAs('intake', 'change-order', 'build', 'gate', 'preview', 'deploy-prod', 'check-and-record');
export const lineFrom = (factory: object): Line => lineOf({ factory });
export const placesFrom = (factory: object): Places => new Places(lineFrom(factory));
/** Today's line as the factory describes it, where Andrei decides at both approvals. */
export const DESCRIBED = lineFrom(describedWith());
/** The places of today's line, with what the factory says of them. */
export const LINE = new Places(DESCRIBED);
export const PLACES: readonly Place[] = LINE.all;
export const nameOf = (place: Place): string => LINE.spot(place).name;
export const wordsAt = (place: Place): string => LINE.spot(place).text;
export const run = (over: Partial<Run> = {}): Run => ({
  id: 'app-T-1-1', project: 'app', ticket: 'T-1', title: 'A title', size: 'small', mustStop: false, step: 'intake', status: 'running', outcome: null,
  startedAt: at(0), stepStartedAt: at(0), endedAt: null, steps: [], waits: [], ...over,
});

const ORDER: Step[] = ['intake', 'change-order', 'build', 'gate', 'deploy-dev', 'preview', 'deploy-prod', 'check-and-record'];
/** A run that has passed every step before `step`, one each ten minutes, with both approvals. */
export function reached(step: Step, over: Partial<Run> = {}): Run {
  const i = ORDER.indexOf(step);
  return run({
    step, stepStartedAt: at(i * 10), steps: ORDER.slice(0, i).map((s, k) => attempt(s, k * 10, (k + 1) * 10)),
    waits: (['change-order', 'preview'] as const).filter((s) => ORDER.indexOf(s) < i).map((s) => wait('approval', s, ORDER.indexOf(s) * 10 + 4, ORDER.indexOf(s) * 10 + 10)), ...over,
  });
}
/** A run that shipped at the given minute, all its steps in the eighty minutes before. */
export function shipped(id: string, end: number, over: Partial<Run> = {}): Run {
  const whole = reached('check-and-record');
  const shift = (t: string) => new Date(Date.parse(t) + (end - 80) * 60_000).toISOString();
  const steps = [...whole.steps, attempt('check-and-record', 70, 80)].map((s) => ({ ...s, startedAt: shift(s.startedAt), endedAt: shift(s.endedAt) }));
  return { ...whole, id, ticket: id, status: 'ended', outcome: 'shipped', startedAt: shift(at(0)), stepStartedAt: shift(at(70)), endedAt: shift(at(80)), steps, waits: whole.waits.map((w) => ({ ...w, shownAt: shift(w.shownAt), dealtAt: shift(w.dealtAt) })), ...over };
}
export const feed = (runs: Run[], now: number, over: Partial<FeedView> = {}): FeedView => ({ state: 'current', runs, sentAt: new Date(now).toISOString(), knownUntil: now, line: OWN_LINE, ...over });
