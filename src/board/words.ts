// Everything the board says.
import type { FeedView } from '../feed/feed';
import type { Outcome, Run, Step } from '../feed/format';
import { OWN_LINE } from '../feed/own-line';
import { changedAt, type Crate, type Floor, type Where } from '../playback/playback';
import type { Place, Places, Spot } from '../playback/places';
import { staysOf, type Stay } from '../playback/stays';
import { stopsOf, type WalkStop } from '../playback/walk';

/** The name of a place, or of a step the line no longer has. */
// @spec BOARD-110
const nameOf = (line: Places, { place, step }: { place: Place | null; step: Step }): string => (place !== null ? line.spot(place).name : (OWN_LINE.steps.find((s) => s.id === step)?.name ?? step));
/** What a step's panel, "How it works" and a screen reader say of a place. */
// @spec BOARD-003, BOARD-062
export const wordsOf = ({ text, beside }: Spot): string[] => [text, ...(beside.length ? [besideAs(beside)] : [])];
/** With which steps one runs. */
// @spec BOARD-062, FLAT-002
export const besideAs = (names: string[]): string => `At the same time as ${names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`}`;
/** What the guided walk says at the places the page knows: what happens there and why. */
const WALK = new Map<Place, string>(Object.entries({
  intake: "A request for one of Andrei's projects comes in. It gets a copy to work on, so that nothing live can break.",
  'change-order': 'The factory writes down what will change, so that there is a plan to agree on before any work is done.',
  'intent-barrier': 'Andrei is asked to approve the plan. Without his yes, nothing is built.',
  build: 'AI makes the change and writes its tests first, so that the work can be checked.',
  gate: 'Every check must pass, so that faults stop here. A change that fails goes back to the build.',
  'deploy-dev': 'The change is put where it can be tried, so that the live version stays untouched.',
  preview: 'AI reviewers who did not build the change look for faults, because fresh eyes see more.',
  'behavior-barrier': 'Andrei is asked to approve the result. Without his yes, nothing is released.',
  'deploy-prod': 'Only now does the change go live, so that nobody gets anything untested.',
  'check-and-record': 'The live version is checked, because a release can still go wrong.',
}));
/** What the guided walk says at a stop, whatever its ticket; at a place the page does not know, how the factory's explanation begins. */
// @spec BOARD-073
export const toldAt = ({ place, text }: Spot): string => WALK.get(place) ?? /^.*?\.(?=\s|$)/s.exec(text)?.[0] ?? text;
const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** What invites to the walk. */
// @spec BOARD-070, BOARD-111
export function invitationTo(run: Run, line: Places): string {
  const seconds = stopsOf(run, line).at(-1)!.to;
  const minutes = Math.round(seconds / 60);
  return `New here? Follow one request for Andrei's projects through the factory, in about ${seconds < 90 ? 'a minute' : `${NUMBERS[minutes - 1] ?? minutes} minutes`}.`;
}
const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** What happened to the walk's ticket at a stop, as far as the record says. */
// @spec BOARD-073
export function happened({ stood, sentBack, approval }: WalkStop): string[] {
  const said: string[] = sentBack ? [`This ticket was sent back from here ${times(sentBack)}.`] : [];
  if (!approval && !stood) said.push('This ticket did not stop here.');
  return said;
}
/** What the walk says of an approval recorded at a stop, once its thumbs up is there. */
// @spec BOARD-081
export function approvedHere({ stood, approval }: WalkStop): string | null {
  if (!approval) return null;
  if (!stood) return 'Andrei had already approved this one, so it did not wait here.';
  return approval.reviewed === null ? 'Andrei approved this one.' : approval.reviewed ? 'Andrei reviewed and approved this one.' : 'Andrei approved this one without looking.';
}
/** What the walk says at its end. */
// @spec BOARD-075
export const walked = (run: Run): string[] => ['That is the whole line. This ticket went live.', ...(run.endedAt ? [`It took ${length(Date.parse(run.endedAt) - Date.parse(run.startedAt))} from start to end.`] : [])];
export const DECIDES = 'A person decides here';
const OUTCOMES: Record<Outcome, string> = { shipped: 'Shipped', rejected: 'Turned down', abandoned: 'Given up', reverted: 'Taken back out' };
const ended = (run: Run) => (run.outcome ? OUTCOMES[run.outcome] : 'Ended');

// @spec BOARD-013, BOARD-014
export const titleOf = (run: Run): string => (run.title === null ? 'Title not public yet' : run.title.replace(/^(\s*\[[^\]]*\])+\s*(?=\S)/, ''));

// @spec BOARD-012, BOARD-015
export function whereabouts(crate: Crate | null, run: Run, floor: Floor): string {
  if (floor.replay && floor.replay.playing !== run.id) return floor.replay.over.includes(run.id) ? ended(run) : 'Not yet';
  const { where } = crate ?? {};
  if (where?.kind === 'way') return `${where.back ? 'Sent back to' : 'Moving to'} ${floor.line.spot(where.to).name}`;
  if (where?.kind !== 'at') return ended(run);
  const { name, barrier } = floor.line.spot(where.place);
  switch (where.state) {
    case 'working': return name;
    case 'waiting': return where.place === 'intent-barrier' ? 'Waiting for Andrei to approve the plan' : where.place === 'behavior-barrier' ? 'Waiting for Andrei to approve the result' : barrier ? `Waiting for Andrei at ${name}` : 'Waiting for Andrei';
    case 'asking': return 'Waiting for an answer from Andrei';
    case 'stopped': return `Stopped at ${name}, needs Andrei`;
    case 'failed': return `${name} did not pass`;
  }
}

const STATES: Record<Extract<Where, { kind: 'at' }>['state'], string> = {
  working: 'Working', waiting: 'Waiting for Andrei', asking: 'Waiting for an answer from Andrei', stopped: 'Stopped, needs Andrei', failed: 'Did not pass',
};
/** A ticket's state in its box of the flat floor, which says by itself which place it is. */
// @spec FLAT-004
export function stateOf({ run, where }: Crate): string {
  switch (where.kind) {
    case 'at': return STATES[where.state];
    case 'way': return where.back ? 'Sent back here' : 'On its way here';
    case 'to-shelf': return 'On its way here';
    case 'leaving': case 'shelf': return ended(run);
  }
}
/** How a run stands at each place by its record. */
// @spec FLAT-007
export function stoodAt(run: Run, line: Places): Map<Place, string[]> {
  const stays = staysOf(run, line);
  const furthest = Math.max(...stays.map((s) => (s.place === null ? -1 : line.order(s.place))));
  return new Map(stopsOf(run, line).map(({ place, approval, sentBack }, i) => {
    const last = stays.findLastIndex((s) => s.place === place);
    const stay = stays[last];
    const how = stay ? (stay.present ? `Now: ${STATES[stay.state]}` : endOf(stay, stays[last + 1], run)) : approval ? approvedAs(approval.reviewed) : furthest > i ? 'Did not stop here' : 'Not reached';
    return [place, [how, ...(sentBack ? [`Sent back from here ${times(sentBack)}`] : [])]];
  }));
}

export interface Entry {
  run: Run;
  title: string;
  /** Where the run is. */
  words: string;
  /** How an approval ended, to be shown in place of where the run is. */
  approved: string | null;
  /** How far a review is, to be shown after where the run is. */
  reviewers: string | null;
  needsAndrei: boolean;
}
// @spec BOARD-016
function approvedNow(run: Run, crate: Crate | undefined, floor: Floor): string | null {
  if (floor.replay && floor.replay.playing !== run.id) return null;
  if (crate?.where.kind === 'at' && ['waiting', 'asking', 'stopped'].includes(crate.where.state)) return null;
  const last = floor.thumbs.filter((t) => t.run === run.id).sort((a, b) => Date.parse(a.given) - Date.parse(b.given)).at(-1);
  return last ? approvedAs(last.reviewed) : null;
}
// @spec BOARD-079
export function reviewedNow(run: Run, crate: Crate | undefined, floor: Floor): string | null {
  const { review } = run;
  if (!review || floor.replay || !crate?.arrived || crate.where.kind !== 'at' || crate.where.state !== 'working') return null;
  return `${review.done} of ${review.of} ${review.of === 1 ? 'reviewer' : 'reviewers'} done`;
}
// @spec BOARD-010, BOARD-011
export function entries(floor: Floor, runs: Run[]): Entry[] {
  const latest = (list: Run[]) => list.sort((a, b) => changedAt(b) - changedAt(a));
  const needs = (r: Run) => r.status !== 'ended' && r.status !== 'running';
  const shown = floor.replay
    ? floor.replay.runs
    : [...latest(runs.filter(needs)), ...latest(runs.filter((r) => r.status === 'running')), ...latest(runs.filter((r) => r.status === 'ended')).slice(0, 5)];
  const crates = new Map(floor.crates.map((c) => [c.run.id, c]));
  return shown.map((run) => ({ run, title: titleOf(run), words: whereabouts(crates.get(run.id) ?? null, run, floor), approved: approvedNow(run, crates.get(run.id), floor), reviewers: reviewedNow(run, crates.get(run.id), floor), needsAndrei: needs(run) }));
}

export interface PanelStay { place: string; ended: string; took: string | null; present: boolean }
// @spec BOARD-023, BOARD-025, BOARD-028, BOARD-080
export function panelStays(run: Run, until: number, line: Places): PanelStay[] {
  const stays = staysOf(run, line);
  const reviewers = ({ state, present }: Stay): PanelStay[] =>
    run.review && present && state === 'working' ? [{ place: 'Reviewers', ended: `${run.review.done} of ${run.review.of} done`, took: length(until - Date.parse(run.review.startedAt)), present: false }] : [];
  return stays.flatMap((s, i) => {
    const end = s.present ? until : s.end && Date.parse(s.end);
    const stay: PanelStay = { place: nameOf(line, s), ended: endOf(s, stays[i + 1], run), took: s.start && end ? length(end - Date.parse(s.start)) : null, present: s.present };
    const unseen = s.approval && !s.approval.waited ? s.approval : null;
    return unseen ? [stay, { place: nameOf(line, { place: unseen.place, step: s.step }), ended: approvedAs(unseen.reviewed), took: null, present: false }] : [stay, ...reviewers(s)];
  });
}
export interface Headline { number: string; words: string }
const span = (from: string, to: string) => Date.parse(to) - Date.parse(from);
/** What sums a run up: each number with its words. */
// @spec BOARD-089
export function headlines(run: Run, until: number, line: Places): Headline[] {
  const way = [...run.steps.map((s) => s.step), run.step].flatMap((s) => line.machineOf(s) ?? []).map((p) => line.order(p));
  const iterations = 1 + way.filter((s, i) => i > 0 && s < way[i - 1]!).length;
  const approvals = run.waits.filter((w) => w.kind === 'approval');
  return [
    run.endedAt ? { number: length(span(run.startedAt, run.endedAt)), words: 'Took' } : { number: length(until - Date.parse(run.startedAt)), words: 'So far' },
    { number: `${iterations}`, words: iterations === 1 ? 'Iteration' : 'Iterations' },
    { number: `${run.waits.length}`, words: run.waits.length === 1 ? 'Time a person stepped in' : 'Times a person stepped in' },
    ...(approvals.length > 0 ? [{ number: length(approvals.reduce((sum, w) => sum + span(w.shownAt, w.dealtAt), 0)), words: 'For approvals' }] : []),
    ...(typeof run.tokens === 'number' ? [{ number: tokensAs(run.tokens), words: 'Tokens' }] : []),
  ];
}
// @spec BOARD-091
export const tokensAs = (n: number): string => (n < 1000 ? `${n}` : n < 999_500 ? `${Math.round(n / 1000)}K` : `${(n / 1_000_000).toFixed(1)}M`);
/** Where an open run is, by its record; null once it has ended. */
// @spec BOARD-090
export function nowAt(run: Run, line: Places): string | null {
  const stay = staysOf(run, line).find((s) => s.present);
  if (!stay) return null;
  return nameOf(line, stay) + (stay.state === 'waiting' || stay.state === 'asking' ? ', waiting for Andrei' : stay.state === 'stopped' ? ', stopped' : '');
}
// @spec BOARD-027
export const approvedAs = (reviewed: boolean | null): string => (reviewed === null ? 'Approved' : reviewed ? 'Reviewed and approved' : 'Approved without looking');
function endOf(stay: Stay, next: Stay | undefined, run: Run): string {
  if (stay.present) return 'Now';
  if (stay.state === 'asking') return 'Answered';
  if (stay.state === 'stopped') return 'Dealt with';
  if (stay.state === 'waiting') return !next && run.outcome === 'rejected' ? 'Turned down' : stay.failed || (!next && !stay.passed) ? 'Did not go on' : approvedAs(stay.reviewed);
  if (stay.failed) return 'Did not pass';
  const steppedIn = next ? next.step === stay.step && next.place === stay.place && next.state !== 'working' : true;
  return steppedIn && !stay.passed ? 'Interrupted' : 'Passed';
}
function length(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const parts: [number, string][] = [[Math.floor(s / 86_400), 'd'], [Math.floor(s / 3600) % 24, 'h'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 's']];
  const first = parts.findIndex(([n]) => n > 0);
  if (first < 0) return '0 s';
  return parts.slice(first, first + 2).filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}`).join(' ');
}

// @spec BOARD-035
function clock(time: string, now: number, zone?: string): string {
  const say = (t: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: zone }).format(t);
  const t = Date.parse(time);
  const day = (x: number) => say(x, { dateStyle: 'short' });
  const hour = say(t, { hour: '2-digit', minute: '2-digit' });
  return day(t) === day(now) ? hour : `${say(t, { day: 'numeric', month: 'short' })}, ${hour}`;
}

export interface Standing { text: string; toLive: boolean }
// @spec BOARD-030, BOARD-031, BOARD-032, BOARD-033, BOARD-036
export function standing(feed: FeedView, floor: Floor, now: number, locale: { zone?: string } = {}): Standing {
  const time = feed.sentAt && clock(feed.sentAt, now, locale.zone);
  const stood = time ? ` This is how things stood at ${time}.` : '';
  const toLive = floor.mode === 'replay' && floor.openRuns > 0;
  const text = () => {
    if (feed.state === 'waiting') return 'Asking the factory';
    if (feed.state === 'unreachable') return `Cannot reach the factory.${stood}`;
    if (feed.state === 'not-understood') return `The factory sent something this page does not understand.${stood}`;
    if (floor.walk) return `Guided walk. This is how ${floor.walk.run.ticket} went through the factory.`;
    if (feed.runs.length === 0) return 'No runs yet.';
    if (toLive) return 'Replay. A run is in progress now';
    return floor.mode === 'replay' ? 'Nothing is running. Replaying recent runs.' : `Live. Last word from the factory at ${time}.`;
  };
  return { text: text(), toLive };
}
