// Runs for tests, written as a short history: at(minutes) counts from noon.
import type { FeedView } from '../feed/feed';
import type { Attempt, Kind, Run, Step, Wait } from '../feed/format';

export const NOON = Date.parse('2026-12-01T12:00:00.000Z');
export const ms = (minutes: number): number => NOON + minutes * 60_000;
export const at = (minutes: number): string => new Date(ms(minutes)).toISOString();

export const attempt = (step: Step, from: number, to: number, passed = true, n = 1): Attempt => ({ step, attempt: n, startedAt: at(from), endedAt: at(to), passed });
export const wait = (kind: Kind, step: Step, shown: number, dealt: number) => ({ kind, step, shownAt: at(shown), dealtAt: at(dealt) });
/** An approval that says whether Andrei looked at the change. */
export const looked = (step: Step, shown: number, dealt: number, reviewed: boolean): Wait => ({ ...wait('approval', step, shown, dealt), reviewed });
/** The factory's description of itself, as far as the page reads it, with an approval at the steps given. */
export const describedWith = (...approvals: string[]) => ({
  format: 1,
  steps: ['intake', 'change-order', 'build', 'gate', 'deploy-dev', 'preview', 'deploy-prod', 'check-and-record'].map((id) => ({ id, name: id, approval: approvals.includes(id) ? { kind: 'x', name: 'x', description: 'x' } : null })),
});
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
export const feed = (runs: Run[], now: number, over: Partial<FeedView> = {}): FeedView => ({ state: 'current', runs, sentAt: new Date(now).toISOString(), knownUntil: now, approvals: [], ...over });
