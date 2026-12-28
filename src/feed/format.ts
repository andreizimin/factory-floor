// The factory's public file, format 1, as its `floor` component defines it.
export const STEPS = ['intake', 'change-order', 'build', 'gate', 'deploy-dev', 'preview', 'deploy-prod', 'check-and-record'] as const;
export const STATUSES = ['running', 'waiting-approval', 'waiting-answer', 'stopped', 'ended'] as const;
export const OUTCOMES = ['shipped', 'rejected', 'abandoned', 'reverted'] as const;
export const KINDS = ['approval', 'question', 'rescue'] as const;
export const SIZES = ['small', 'medium'] as const;
export type Step = (typeof STEPS)[number];
export type Status = (typeof STATUSES)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type Kind = (typeof KINDS)[number];

export interface Attempt { step: Step; attempt: number; startedAt: string; endedAt: string; passed: boolean }
export interface Wait { kind: Kind; step: Step; shownAt: string; dealtAt: string }
export interface Run {
  id: string;
  project: string;
  ticket: string;
  title: string | null;
  size: (typeof SIZES)[number];
  mustStop: boolean;
  step: Step;
  status: Status;
  outcome: Outcome | null;
  startedAt: string;
  stepStartedAt: string;
  endedAt: string | null;
  steps: Attempt[];
  waits: Wait[];
}
export interface PublicFile { format: 1; sentAt: string; runs: Run[] }

type Check = (v: unknown) => boolean;
const text: Check = (v) => typeof v === 'string';
const yesNo: Check = (v) => typeof v === 'boolean';
const time: Check = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && !Number.isNaN(Date.parse(v));
const oneOf = (names: readonly string[]): Check => (v) => names.includes(v as string);
const orNull = (check: Check): Check => (v) => v === null || check(v);
const listOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const parts = (checks: Record<string, Check>): Check => (v) => typeof v === 'object' && v !== null && Object.entries(checks).every(([name, check]) => check((v as Record<string, unknown>)[name]));

const isRun = parts({
  id: text, project: text, ticket: text, title: orNull(text), size: oneOf(SIZES), mustStop: yesNo,
  step: oneOf(STEPS), status: oneOf(STATUSES), outcome: orNull(oneOf(OUTCOMES)),
  startedAt: time, stepStartedAt: time, endedAt: orNull(time),
  steps: listOf(parts({ step: oneOf(STEPS), attempt: Number.isInteger, startedAt: time, endedAt: time, passed: yesNo })),
  waits: listOf(parts({ kind: oneOf(KINDS), step: oneOf(STEPS), shownAt: time, dealtAt: time })),
});
const isFile = parts({ format: (v) => v === 1, sentAt: time, runs: listOf(isRun) });

/** The file, if everything in it can be used; otherwise null. */
// @spec FEED-010, FEED-011, FEED-012, FEED-014
export function accept(raw: unknown): PublicFile | null {
  return isFile(raw) ? (raw as PublicFile) : null;
}
