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
export interface Wait {
  kind: Kind;
  step: Step;
  shownAt: string;
  dealtAt: string;
  /** On an approval: whether Andrei reviewed the change. Missing where the file does not say. */
  reviewed?: boolean;
}
/** Reviewers at work on the run. */
export interface Review { startedAt: string; of: number; done: number }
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
  /** The review under way. Missing or null where there is none or the file does not say. */
  review?: Review | null;
  /** How many the run used in all. Missing or null where the file does not say. */
  tokens?: number | null;
}
export interface PublicFile { format: 1; sentAt: string; runs: Run[]; factory?: unknown }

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

const isReview: Check = (v) => {
  const { startedAt, of, done } = (v ?? {}) as Record<string, unknown>;
  return time(startedAt) && Number.isInteger(of) && Number.isInteger(done) && (of as number) >= 1 && (done as number) >= 0 && (done as number) <= (of as number);
};

const isCount: Check = (v) => Number.isInteger(v) && (v as number) >= 0;

/** The file, if everything in it can be used; otherwise null. */
// @spec FEED-010, FEED-011, FEED-012, FEED-014, FEED-016, FEED-017, FEED-018
export function accept(raw: unknown): PublicFile | null {
  if (!isFile(raw)) return null;
  const file = raw as PublicFile;
  const known = (w: Wait): Wait => (!('reviewed' in w) || (w.kind === 'approval' && yesNo(w.reviewed)) ? w : { ...w, reviewed: undefined });
  return { ...file, runs: file.runs.map((r) => ({ ...r, waits: r.waits.map(known), ...('review' in r && !isReview(r.review) ? { review: null } : {}), ...('tokens' in r && !isCount(r.tokens) ? { tokens: null } : {}) })) };
}

const isObject: Check = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** The steps at which Andrei approves, by the factory's description of itself; none when the file has no usable one. */
// @spec FEED-015
export function approvalsOf(file: PublicFile): Step[] {
  const steps = isObject(file.factory) ? (file.factory as { steps?: unknown }).steps : null;
  if (!listOf(isObject)(steps)) return [];
  const approved = (steps as { id?: unknown; approval?: unknown }[]).filter((s) => isObject(s.approval)).map((s) => s.id);
  return STEPS.filter((s) => approved.includes(s));
}
