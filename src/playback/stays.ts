// Where a run has been and is, as places on the line.
import type { Run, Status, Step } from '../feed/format';

export const PLACES = ['intake', 'change-order', 'intent-barrier', 'build', 'gate', 'deploy-dev', 'preview', 'behavior-barrier', 'deploy-prod', 'check-and-record'] as const;
export type Place = (typeof PLACES)[number];
export type StayState = 'working' | 'waiting' | 'asking' | 'stopped';
/** An approval that was given. */
export interface Approval {
  run: string;
  place: Place;
  /** Whether Andrei reviewed the change; null when the record does not say. */
  reviewed: boolean | null;
  /** When it was given. */
  given: string;
  /** The run stood at the barrier for it; false when it was given before it was shown. */
  waited: boolean;
}
export interface Stay {
  place: Place;
  state: StayState;
  /** Null where the file does not hold the time. */
  start: string | null;
  end: string | null;
  /** The attempt this stay ends did not pass. */
  failed: boolean;
  /** The attempt this stay ends passed. */
  passed: boolean;
  /** Where the run is now. */
  present: boolean;
  /** On the last stay of an attempt that was approved. */
  approval: Approval | null;
  /** At a barrier: whether Andrei reviewed the change; null when the record does not say. */
  reviewed: boolean | null;
}

/** Where an approval at the end of a step is given. */
// @spec PLAY-008
export const barrierOf = (step: Step): Place => (step === 'change-order' ? 'intent-barrier' : step === 'preview' ? 'behavior-barrier' : step);
const STATES: Record<Exclude<Status, 'ended'>, StayState> = { running: 'working', 'waiting-approval': 'waiting', 'waiting-answer': 'asking', stopped: 'stopped' };
const time = (t: string) => Date.parse(t);

// @spec PLAY-001, PLAY-002, PLAY-003, PLAY-004, PLAY-005, PLAY-007, PLAY-010, PLAY-011, PLAY-012, PLAY-013, PLAY-015, PLAY-016, PLAY-018
export function staysOf(run: Run): Stay[] {
  const stays: Stay[] = [];
  const add = (place: Place, state: StayState, start: string | null, end: string | null, over: Partial<Stay> = {}) => stays.push({ place, state, start, end, failed: false, passed: false, present: false, approval: null, reviewed: null, ...over });
  // An approval given before it was shown was never waited for.
  const waits = run.waits.filter((w) => w.kind !== 'approval' || time(w.dealtAt) > time(w.shownAt)).sort((a, b) => time(a.shownAt) - time(b.shownAt));
  const last = run.steps.at(-1);
  const open = run.status !== 'ended';
  const stoppedAfter = run.status === 'stopped' && last?.step === run.step && !last.passed;
  // The attempt under way, or the one a run was in when it ended, has no record of its own yet.
  const unfinished = !stoppedAfter && !run.steps.some((s) => s.startedAt === run.stepStartedAt && s.step === run.step) && (open || !last || time(run.stepStartedAt) >= time(last.endedAt));
  const attempts: { step: Step; startedAt: string; endedAt: string | null; passed: boolean | null }[] = [...run.steps];
  if (unfinished || (open && !stoppedAfter)) attempts.push({ step: run.step, startedAt: run.stepStartedAt, endedAt: open ? null : run.endedAt, passed: null });

  const approvalIn = (a: { step: Step; startedAt: string; endedAt: string | null; passed: boolean | null }): Approval | null => {
    if (!a.passed || a.endedAt === null) return null;
    const shown = run.waits.filter((w) => w.kind === 'approval' && w.step === a.step && time(w.shownAt) >= time(a.startedAt) && time(w.shownAt) <= time(a.endedAt!));
    const last = shown.sort((x, y) => time(x.shownAt) - time(y.shownAt)).at(-1);
    return last ? { run: run.id, place: barrierOf(a.step), reviewed: last.reviewed ?? null, given: last.dealtAt, waited: time(last.dealtAt) > time(last.shownAt) } : null;
  };
  const showWait = (w: (typeof waits)[number]) => add(w.kind === 'approval' ? barrierOf(w.step) : w.step, w.kind === 'approval' ? 'waiting' : w.kind === 'question' ? 'asking' : 'stopped', w.shownAt, w.dealtAt, { reviewed: w.reviewed ?? null });
  for (const a of attempts) {
    while (waits[0] && time(waits[0].shownAt) < time(a.startedAt)) showWait(waits.shift()!);
    let from = a.startedAt;
    let approved = false;
    while (waits[0] && waits[0].step === a.step && (a.endedAt === null || time(waits[0].shownAt) < time(a.endedAt))) {
      const w = waits.shift()!;
      add(a.step, 'working', from, w.shownAt);
      showWait(w);
      from = w.dealtAt;
      approved = w.kind === 'approval';
    }
    if (a.endedAt === null) {
      const state = STATES[run.status as Exclude<Status, 'ended'>];
      if (state === 'working') add(a.step, state, from, null, { present: true });
      else {
        add(a.step, 'working', from, null);
        add(state === 'waiting' ? barrierOf(a.step) : a.step, state, null, null, { present: true });
      }
      continue;
    }
    if (!approved) add(a.step, 'working', from, a.endedAt);
    Object.assign(stays.at(-1)!, { failed: a.passed === false, passed: a.passed === true, approval: approvalIn(a) });
  }
  waits.forEach(showWait);
  if (stoppedAfter) add(run.step, 'stopped', stays.at(-1)!.end, null, { present: true });
  return cut(stays);
}

// @spec PLAY-014
function cut(stays: Stay[]): Stay[] {
  let until = -Infinity;
  const notBefore = (t: string | null) => {
    if (t === null) return null;
    until = Math.max(until, time(t));
    return new Date(until).toISOString();
  };
  return stays.map((s) => ({ ...s, start: notBefore(s.start), end: notBefore(s.end) }));
}
