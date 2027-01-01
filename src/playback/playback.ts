// What the floor shows at a moment. Holds no clock and knows nothing of 3D.
import type { FeedView } from '../feed/feed';
import type { Run, Step } from '../feed/format';
import { barrierOf, PLACES, staysOf, type Approval, type Place, type Stay, type StayState } from './stays';
import { travel, whereIn, type Piece, type Timing } from './travel';
import { approvalsIn, approvedBy, planWalk, type WalkPlan, type WalkStop } from './walk';

export type Where =
  | { kind: 'at'; place: Place; state: StayState | 'failed'; queue: number }
  | { kind: 'way'; from: Place | 'entrance'; to: Place; progress: number; back: boolean; afterFailure: boolean }
  | { kind: 'to-shelf'; from: Place; progress: number }
  | { kind: 'leaving'; from: Place; progress: number }
  | { kind: 'shelf'; slot: number };
export interface Crate {
  run: Run;
  where: Where;
  /** It is where its run is now, not still on its way there. */
  arrived: boolean;
}
/** A thumbs up above a place, `seconds` after it appeared. */
export interface Thumb extends Approval { seconds: number }
export interface Replay {
  runs: Run[];
  /** The one on the line; null between two runs. */
  playing: string | null;
  /** Those whose turn is over in this loop. */
  over: string[];
  /** In replay seconds at normal speed. */
  moment: number;
  length: number;
  paused: boolean;
  speed: number;
}
/** The guided walk while it is on. */
export interface Walk {
  /** As its record was when the walk began. */
  run: Run;
  /** Null at the walk's end. */
  stop: WalkStop | null;
  /** Whether the thumbs up of the stop's approval has appeared. */
  approved: boolean;
  paused: boolean;
}
export interface Floor {
  mode: 'live' | 'replay' | 'walk';
  chosenByViewer: boolean;
  /** Whether what is shown is known to be how things are now. Always true in a replay and in the guided walk. */
  current: boolean;
  /** Up to when present stays are known to last, in milliseconds. */
  until: number;
  openRuns: number;
  crates: Crate[];
  /** Seconds since the rocket left, for ten seconds; otherwise null. */
  rocket: number | null;
  /** Where a person always is, because the factory has an approval there. */
  people: Place[];
  /** Where a person is needed now. */
  needed: Place[];
  /** At most one at a place. */
  thumbs: Thumb[];
  replay: Replay | null;
  walk: Walk | null;
}
export type Speed = 0.5 | 1 | 2 | 4;


const SECOND = 1000;
const QUIET = 60 * SECOND;
const AWAY = 60 * SECOND;
const SHELF = 15;
const REPLAYED = 5;
const WAY = 2;
const HOLD = 1;
const ROCKET = 10;
const THUMB = 4;
/** Seconds between the end of a run's turn in a replay and the next. */
const GAP = 0.8;

const isOpen = (r: Run) => r.status !== 'ended';
/** Whether there is anything to replay: only runs that have ended are. */
// @spec PLAY-048
export const canReplay = (runs: Run[]): boolean => !runs.every(isOpen);
/** Whether there is a run for the guided walk to follow. */
// @spec PLAY-060
export const canWalk = (runs: Run[]): boolean => runs.some((r) => r.outcome === 'shipped');
const endOf = (r: Run) => (r.endedAt ? Date.parse(r.endedAt) : changedAt(r));
/** Open, or ended less than a minute ago. */
const isRecent = (r: Run, now: number) => isOpen(r) || now - endOf(r) < QUIET;
const byEnd = (a: Run, b: Run) => endOf(a) - endOf(b);
const exit = (r: Run) => (isOpen(r) ? null : r.outcome === 'shipped' ? 'to-shelf' : 'leaving');
const shelfOf = (runs: Run[]): Crate[] =>
  runs.filter((r) => r.outcome === 'shipped').sort(byEnd).slice(-SHELF).map((run, slot) => ({ run, where: { kind: 'shelf', slot }, arrived: true }));

type Given = Pick<Piece, 'from' | 'approval'>;
/** The thumbs up that stand at a moment, of those that appear when the pieces begin; the latest one at each place. */
// @spec PLAY-034
function thumbsAt(given: Given[], moment: number, second: number): Thumb[] {
  const at = new Map<Place, Thumb>();
  for (const { from, approval } of [...given].sort((a, b) => a.from - b.from)) {
    const seconds = (moment - from) / second;
    if (approval && seconds >= 0 && seconds < THUMB) at.set(approval.place, { ...approval, seconds });
  }
  return [...at.values()];
}
interface Turn { run: Run; from: number; to: number; pieces: Piece[]; shelf: Run[] }
// @spec PLAY-009
const neededBy = (crates: Crate[]): Place[] =>
  PLACES.filter((p) => crates.some(({ where: w }) => w.kind === 'at' && w.place === p && (w.state === 'waiting' || w.state === 'asking' || w.state === 'stopped')));
interface Loop { turns: Turn[]; length: number; moment: number; since: number; paused: boolean; speed: Speed }

interface Walking { run: Run; shelf: Run[]; plan: WalkPlan; moment: number; since: number; paused: boolean }

// @spec PLAY-050, PLAY-051
export class Playback {
  private runs: Run[] = [];
  private known = true;
  private knownUntil: number | null = null;
  /** The crates on the line, by run. */
  private tracks = new Map<string, { run: Run; pieces: Piece[] }>();
  private launched = -Infinity;
  /** Pieces a thumbs up began with, kept when their crate's way is worked out anew. */
  private given: Given[] = [];
  /** When the last crate on its way to its end is there and the last thumbs up is gone. */
  private doneAt = -Infinity;
  /** When the file in use was sent. */
  private sentAt: number | null = null;
  private approvals: Step[] = [];
  private place = true;
  private hiddenAt: number | null = null;
  private chosen: 'live' | 'replay' | null = null;
  private quietSince = 0;
  private loop: Loop | null = null;
  private walk: Walking | null = null;

  constructor(private readonly o: { reducedMotion: boolean; madeUp?: boolean }) {}

  // @spec PLAY-020, PLAY-024, PLAY-025, PLAY-032, PLAY-033, PLAY-035, PLAY-036, PLAY-037, PLAY-045
  update(feed: FeedView, now: number): void {
    const answered = feed.state === 'current' || feed.state === 'empty';
    this.known = feed.state !== 'unreachable' && feed.state !== 'not-understood';
    this.knownUntil = feed.knownUntil;
    const wasOpen = this.runs.some(isOpen) || this.runs.length === 0;
    const before = new Map(this.runs.map((r) => [r.id, r]));
    this.runs = feed.runs;
    if (this.walk && feed.runs.some((r) => r.id === this.walk!.run.id && r.title === null)) this.walk.run = { ...this.walk.run, title: null };
    this.approvals = feed.approvals;
    for (const { pieces } of this.tracks.values()) for (const p of pieces) if (p.launch && p.from <= now) this.launched = Math.max(this.launched, p.from);
    this.given = this.thumbPieces().filter((p) => p.from <= now && now - p.from < THUMB * SECOND);
    const place = this.place && answered;
    if (place) {
      this.place = false;
      this.launched = -Infinity;
      this.given = [];
    }
    if (this.chosen !== 'replay') this.given.push(...this.missed(before, now, place));
    this.sentAt = feed.sentAt === null ? null : Date.parse(feed.sentAt);
    const tracks = new Map<string, { run: Run; pieces: Piece[] }>();
    for (const run of this.runs) {
      const track = this.tracks.get(run.id);
      let pieces: Piece[] = [];
      if (place) pieces = this.inPlace(run);
      else if (track) pieces = this.goOn(track, run, now);
      else if (!before.has(run.id) && isRecent(run, now)) pieces = this.travelOn(run, staysOf(run), { next: 0, at: 'entrance', left: null, held: false, since: now, start: now });
      if (pieces.length) tracks.set(run.id, { run, pieces });
    }
    this.tracks = tracks;
    const ends = [...tracks.values()].map((t) => t.pieces.at(-1)!.to).filter((to) => to < Infinity);
    this.doneAt = Math.max(-Infinity, ...ends, ...this.thumbPieces().map((p) => p.from + THUMB * SECOND));
    if (wasOpen && !this.runs.some(isOpen)) this.quietSince = now;
    if (this.mode(now) === 'live') this.loop = null;
  }

  /** The thumbs up for what was approved since the file before and no crate tells of, the attempt that ended last at the end. */
  // @spec PLAY-036, PLAY-037
  private missed(before: Map<string, Run>, now: number, place: boolean): Given[] {
    const approved = (run: Run) => staysOf(run).filter((s) => s.approval);
    const sentAt = this.sentAt ?? Infinity;
    return this.runs
      .flatMap((run) => {
        const was = before.get(run.id);
        if (was) return place ? approved(run).slice(approved(was).length) : [];
        return place || !isRecent(run, now) ? approved(run).filter((s) => Date.parse(s.end!) > sentAt) : [];
      })
      .sort((a, b) => Date.parse(a.end!) - Date.parse(b.end!))
      .map(({ approval }) => ({ from: now, approval }));
  }

  private inPlace(run: Run): Piece[] {
    if (!isOpen(run)) return [];
    const stays = staysOf(run);
    const stay = stays.at(-1)!;
    const since = Date.parse(stay.start ?? run.stepStartedAt);
    return [{ from: -Infinity, to: Infinity, is: { kind: 'at', place: stay.place, state: stay.state }, stay: stays.length - 1, since, launch: false, approval: null }];
  }

  // @spec PLAY-021, PLAY-023
  private goOn(track: { run: Run; pieces: Piece[] }, run: Run, now: number): Piece[] {
    if (JSON.stringify(track.run) === JSON.stringify(run)) return track.pieces;
    const now_ = track.pieces.find((p) => now < p.to);
    if (!now_) return [];
    const { is } = now_;
    const stays = staysOf(run);
    // An approval of the stay before, which the crate left or never stood at before this file told of it.
    const owed = staysOf(track.run)[now_.stay - 1]?.approval ? null : (stays[now_.stay - 1]?.approval ?? null);
    if (is.kind === 'way') return [now_, ...this.travelOn(run, stays, { next: now_.stay, at: is.to, left: null, held: false, owed, since: now_.to, start: now_.to })];
    if (is.kind !== 'at') return track.pieces;
    const stay = stays[now_.stay];
    const held = is.state === 'failed';
    const same = !!stay && stay.place === is.place && (held || stay.state === is.state);
    if (same && stay.present) return [{ ...now_, to: Infinity }];
    const start = now_.to === Infinity ? now : now_.to;
    const stood = { ...now_, to: start };
    return [...(start > now ? [stood] : []), ...this.travelOn(run, stays, { next: same ? now_.stay + 1 : now_.stay, at: is.place, left: same ? stay : null, held, owed, since: now_.since, start })];
  }

  // @spec PLAY-022, PLAY-029, PLAY-030
  private travelOn(run: Run, stays: Stay[], from: { next: number; at: Place | 'entrance'; left: Stay | null; held: boolean; owed?: Approval | null; since: number; start: number }): Piece[] {
    const over = stays.slice(from.next).filter((s) => !s.present).length;
    const each = (over > 8 ? 8 / over : 1) * SECOND;
    const timing: Timing = {
      way: (s) => (s.present ? WAY * SECOND : each / 2),
      stay: (s, travelled) => (s.present ? Infinity : travelled ? each / 2 : each),
      failed: HOLD * SECOND,
      end: WAY * SECOND,
    };
    return travel({ ...from, stays, end: exit(run), timing, reducedMotion: this.o.reducedMotion });
  }

  // @spec PLAY-040, PLAY-045, PLAY-048, PLAY-049
  private mode(now: number): 'live' | 'replay' {
    if (!canReplay(this.runs) || this.chosen === 'live') return 'live';
    if (this.chosen === 'replay') return 'replay';
    return this.o.madeUp || now < this.doneAt || this.runs.some((r) => isRecent(r, now)) ? 'live' : 'replay';
  }

  floor(now: number): Floor {
    const mode = this.mode(now);
    const openRuns = this.runs.filter(isOpen).length;
    const people = PLACES.filter((p) => this.approvals.some((s) => barrierOf(s) === p));
    if (this.walk) return { mode: 'walk', chosenByViewer: false, current: true, until: now, openRuns, people, replay: null, ...this.walked(this.walk, now) };
    if (mode === 'replay') return { mode, walk: null, chosenByViewer: this.chosen === 'replay', current: true, until: now, openRuns, people, ...this.replayed(now) };
    const until = this.known ? now : (this.knownUntil ?? now);
    const crates = this.live(now);
    return { mode, chosenByViewer: this.chosen === 'live', current: this.known, until, openRuns, people, needed: neededBy(crates), crates, rocket: this.rocket(now), thumbs: thumbsAt(this.thumbPieces(), now, SECOND), replay: null, walk: null };
  }

  private thumbPieces(): Given[] {
    return [...new Set([...this.given, ...[...this.tracks.values()].flatMap((t) => t.pieces)])].filter((p) => p.approval);
  }

  // @spec PLAY-006, PLAY-031
  private live(now: number): Crate[] {
    const onLine: { crate: Crate; since: number }[] = [];
    for (const { run, pieces } of this.tracks.values()) {
      const piece = pieces.find((p) => now < p.to);
      if (piece) onLine.push({ crate: { run, where: whereIn(piece, now), arrived: piece.to === Infinity }, since: piece.since });
    }
    const queues = new Map<Place, number>();
    for (const { crate } of onLine.sort((a, b) => a.since - b.since)) {
      if (crate.where.kind !== 'at') continue;
      const queue = queues.get(crate.where.place) ?? 0;
      queues.set(crate.where.place, queue + 1);
      crate.where = { ...crate.where, queue };
    }
    const moving = new Set(onLine.map((c) => c.crate.run.id));
    return [...onLine.map((c) => c.crate), ...shelfOf(this.runs).filter((c) => !moving.has(c.run.id))];
  }

  // @spec PLAY-027, PLAY-028
  private rocket(now: number): number | null {
    if (this.o.reducedMotion) return null;
    let last = this.launched;
    for (const { pieces } of this.tracks.values()) for (const p of pieces) if (p.launch && p.from <= now) last = Math.max(last, p.from);
    const seconds = (now - last) / SECOND;
    return seconds < ROCKET ? seconds : null;
  }

  // @spec PLAY-041, PLAY-042, PLAY-043
  private newLoop(): Pick<Loop, 'turns' | 'length'> {
    const ended = this.runs.filter((r) => !isOpen(r)).sort(byEnd);
    const timing: Timing = {
      way: () => WAY,
      stay: (s) => Math.min(13, Math.max(1.6, s.start && s.end ? ((Date.parse(s.end) - Date.parse(s.start)) / 60_000) * 1.35 : 0)),
      failed: HOLD,
      end: WAY,
    };
    let clock = 0;
    const turns = ended.slice(-REPLAYED).map((run): Turn => {
      const from = clock;
      const pieces = travel({ stays: staysOf(run), next: 0, at: 'entrance', left: null, held: false, since: from, start: from, end: exit(run), timing, reducedMotion: this.o.reducedMotion });
      const to = pieces.at(-1)?.to ?? from;
      clock = to + GAP;
      return { run, from, to, pieces, shelf: ended.filter((r) => r.id !== run.id && endOf(r) <= Date.parse(run.startedAt)) };
    });
    return { turns, length: clock };
  }

  // @spec PLAY-047, PLAY-052
  private replaying(now: number): Loop {
    const start = Math.max(this.quietSince, this.doneAt, ...(this.chosen ? [] : this.runs.map((r) => endOf(r) + QUIET)));
    const loop = (this.loop ??= { ...this.newLoop(), moment: 0, since: this.chosen ? now : start, paused: this.o.reducedMotion, speed: 1 });
    while (!loop.paused && this.momentOf(loop, now) >= loop.length) {
      loop.since += ((loop.length - loop.moment) / loop.speed) * SECOND;
      loop.moment = 0;
      Object.assign(loop, this.newLoop());
    }
    return loop;
  }
  private momentOf(loop: Loop, now: number): number {
    return loop.paused ? loop.moment : loop.moment + Math.max(0, ((now - loop.since) / SECOND) * loop.speed);
  }

  private replayed(now: number): Pick<Floor, 'crates' | 'needed' | 'rocket' | 'thumbs' | 'replay'> {
    const loop = this.replaying(now);
    const moment = this.momentOf(loop, now);
    const turn = loop.turns.findLast((t) => t.from <= moment)!;
    const playing = moment < turn.to;
    const crates = shelfOf(playing ? turn.shelf : [...turn.shelf, turn.run]);
    const piece = turn.pieces.find((p) => moment < p.to);
    if (piece) crates.unshift({ run: turn.run, where: whereIn(piece, moment), arrived: false });
    const launch = Math.max(...loop.turns.flatMap((t) => t.pieces.filter((p) => p.launch && p.from <= moment).map((p) => p.from)));
    return {
      crates,
      needed: neededBy(crates),
      thumbs: thumbsAt(turn.pieces, moment, 1),
      rocket: !this.o.reducedMotion && moment - launch < ROCKET ? moment - launch : null,
      replay: { runs: loop.turns.map((t) => t.run), playing: playing ? turn.run.id : null, over: loop.turns.filter((t) => t.to <= moment).map((t) => t.run.id), moment, length: loop.length, paused: loop.paused, speed: loop.speed },
    };
  }

  // @spec PLAY-060, PLAY-062
  private walked(walk: Walking, now: number): Pick<Floor, 'crates' | 'needed' | 'rocket' | 'thumbs' | 'walk'> {
    const { run, shelf, plan, paused } = walk;
    const moment = this.walkMoment(walk, now);
    const piece = plan.pieces.find((p) => p.from <= moment && moment < p.to);
    const crates = shelfOf(moment < plan.length || piece ? shelf : [...shelf, run]);
    if (piece) crates.unshift({ run, where: whereIn(piece, moment), arrived: false });
    const stop = plan.stops.find((s) => moment < s.to) ?? null;
    const launch = plan.pieces.find((p) => p.launch)?.from ?? Infinity;
    return {
      crates,
      needed: neededBy(crates),
      thumbs: thumbsAt(approvalsIn(plan), moment, 1),
      rocket: moment >= launch && moment - launch < ROCKET ? moment - launch : null,
      walk: { run, stop, approved: approvedBy(stop, moment), paused },
    };
  }
  private walkMoment(walk: Walking, now: number): number {
    return walk.paused || this.hiddenAt !== null ? walk.moment : walk.moment + Math.max(0, now - walk.since) / SECOND;
  }
  /** Begins the walk of the run that shipped last, also when one is on. */
  // @spec PLAY-060, PLAY-064
  startWalk(now: number): void {
    const run = this.runs.filter((r) => r.outcome === 'shipped').sort(byEnd).at(-1);
    if (!run) return;
    // A replay stands still behind the walk.
    if (!this.walk && this.mode(now) === 'replay') {
      const loop = this.replaying(now);
      loop.moment = this.momentOf(loop, now);
    }
    const shelf = this.runs.filter((r) => r.id !== run.id && !isOpen(r) && endOf(r) <= Date.parse(run.startedAt));
    this.walk = { run, shelf, plan: planWalk(run, this.o.reducedMotion), moment: 0, since: now, paused: false };
  }
  // @spec PLAY-063
  pauseWalk(now: number): void {
    if (this.walk) Object.assign(this.walk, { moment: this.walkMoment(this.walk, now), paused: true });
  }
  resumeWalk(now: number): void {
    if (this.walk?.paused) Object.assign(this.walk, { since: now, paused: false });
  }
  // @spec PLAY-064
  leaveWalk(now: number): void {
    if (!this.walk) return;
    this.walk = null;
    if (this.loop) this.loop.since = now;
  }

  // @spec PLAY-063
  hidden(now: number): void {
    if (this.walk) this.walk.moment = this.walkMoment(this.walk, now);
    this.hiddenAt = now;
  }
  shown(now: number): void {
    if (this.hiddenAt !== null && now - this.hiddenAt > AWAY) this.place = true;
    if (this.walk && this.hiddenAt !== null) this.walk.since = now;
    this.hiddenAt = null;
  }

  // @spec PLAY-046, PLAY-048
  choose(mode: 'live' | 'replay', now: number): void {
    if (mode === 'replay' && !canReplay(this.runs)) return;
    const was = this.mode(now);
    if (was === 'replay') this.replaying(now);
    this.chosen = mode;
    if (mode === 'live') this.loop = null;
    else this.replaying(now);
  }
  // @spec PLAY-044
  private control(now: number, change: (loop: Loop) => void): void {
    if (this.mode(now) !== 'replay') return;
    const loop = this.replaying(now);
    this.chosen = 'replay';
    Object.assign(loop, { moment: this.momentOf(loop, now), since: now });
    change(loop);
  }
  pause(now: number): void {
    this.control(now, (loop) => (loop.paused = true));
  }
  resume(now: number): void {
    this.control(now, (loop) => (loop.paused = false));
  }
  seek(moment: number, now: number): void {
    this.control(now, (loop) => (loop.moment = Math.min(Math.max(0, moment), loop.length - 0.001)));
  }
  speed(speed: Speed, now: number): void {
    this.control(now, (loop) => (loop.speed = speed));
  }
  /** Goes to the start of a run's turn; does nothing for a run that is not in the replay. */
  seekRun(id: string, now: number): void {
    if (this.mode(now) !== 'replay') return;
    const turn = this.replaying(now).turns.find((t) => t.run.id === id);
    if (turn) this.seek(turn.from, now);
  }
}
/** From which crate on a queue takes the room of the place before. */
const CROWDS = 2;
/** Whether nothing on the floor is at a place, passes it or has just happened there, so that a show can play. */
// @spec PLAY-053
export function isFree(place: Place, floor: Floor): boolean {
  const here = PLACES.indexOf(place);
  const takes = ({ where: w }: Crate): boolean => {
    switch (w.kind) {
      case 'at':
        return w.place === place || (w.queue >= CROWDS && PLACES.indexOf(w.place) === here + 1);
      case 'way': {
        // the entrance comes before the first place, as -1 does before 0
        const ends = [w.from, w.to].map((p) => PLACES.indexOf(p as Place));
        return here >= Math.min(...ends) && here <= Math.max(...ends);
      }
      case 'to-shelf':
        return here >= PLACES.indexOf(w.from);
      case 'leaving':
        return w.from === place;
      case 'shelf':
        return false;
    }
  };
  return !floor.crates.some(takes) && !floor.thumbs.some((t) => t.place === place) && !(place === 'deploy-prod' && floor.rocket !== null);
}
/** The latest time in a run's record. */
export function changedAt(run: Run): number {
  const times = [run.startedAt, run.stepStartedAt, run.endedAt, ...run.steps.map((s) => s.endedAt), ...run.waits.map((w) => w.dealtAt)];
  return Math.max(...times.map((t) => (t ? Date.parse(t) : 0)));
}
