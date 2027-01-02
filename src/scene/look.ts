// How the floor looks, worked out without drawing: what moves, glows and stands where.
import { isFree, type Crate, type Floor, type Where } from '../playback/playback';
import type { Place, Places } from '../playback/places';

export interface Point { x: number; y: number; z: number }
export interface PlaceLook { moving: boolean; barrierDown: boolean; lamp: boolean; scan: 'off' | 'pass' | 'fail' }
export interface CrateLook { at: Point; color: string; glow: 'none' | 'amber' | 'red'; shakes: boolean; asks: boolean; bands: boolean; visible: boolean }
/** `calm` is there with its hands down, `calls` has a hand raised. */
export type PersonLook = 'none' | 'calm' | 'calls';
export const AMBER = '#ffc933';
export const RED = '#ff2a10';

/** The half circle that joins the rows. */
const BEND = Math.PI * 5;
/** Where the bend begins: both rows end there at the right, whatever the line. */
const TURN = 13;
/** The place before the bend and the one after it. */
const LAST = 9.5;
export const CRATE_HEIGHT = 1.32;
/** Between two crates that wait at one place. */
const QUEUE = 1.45;
/** How far in front of the belt the return rail runs. */
const RAIL = 2.1;
/** From the place before to each of these; a crate and the machine beside it need it. */
const ROOM = new Map<Place, number>([['intent-barrier', 4.6], ['build', 5.4], ['gate', 6.5], ['deploy-prod', 5.5], ['check-and-record', 6.5]]);
const point = ({ x, y, z }: Point): Point => ({ x, y, z });
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);

/** How many places stand at the back: half, or so many that the gate and the step it goes back to stand in one row. */
// @spec SCENE-001
export function atTheBack({ spots, all }: Places): number {
  const half = Math.ceil(all.length / 2);
  const gate = spots.find((s) => s.gate);
  const parted = (back: number) => !!gate?.backTo && all.indexOf(gate.place) >= back && all.indexOf(gate.backTo) < back;
  return [half, half + 1, half - 1].find((back) => back > 0 && back <= all.length && !parted(back)) ?? half;
}

/** Where everything on a line stands. */
// @spec SCENE-001
export class Layout {
  /** How long the belt is. */
  readonly belt: number;
  /** Where its row at the back and the one at the front end at the left. */
  readonly ends: { back: number; front: number };
  /** The shelf, and the left edge of the table. */
  readonly shelf: number;
  readonly edge: number;
  /** The gate and the step the return rail leads to. */
  // @spec SCENE-006
  readonly rail: { from: Place; to: Place } | null;
  /** The way along the belt to each place. */
  private readonly stops = new Map<Place | 'entrance', number>([['entrance', -1]]);
  private readonly back: ReadonlySet<Place>;

  constructor(readonly line: Places) {
    const count = atTheBack(line);
    const rows = [line.spots.slice(0, count), line.spots.slice(count)] as const;
    this.back = new Set(rows[0].map((s) => s.place));
    const gate = line.spots.find((s) => s.gate);
    this.rail = gate?.backTo && this.back.has(gate.place) === this.back.has(gate.backTo) ? { from: gate.place, to: gate.backTo } : null;
    // The shorter row gets more room between its places, so that both end below each other, the front one a little further on.
    const rooms = rows.map((row) => row.slice(1).map((s) => ROOM.get(s.place) ?? (s.barrier ? 5.5 : 6)));
    const long = Math.max(sum(rooms[0]!), sum(rooms[1]!) - 1);
    const first = LAST - long;
    this.ends = { back: first - 4, front: first - 7.5 };
    this.shelf = first - 7.7;
    this.edge = this.shelf - 3.8;
    const bend = TURN - this.ends.back;
    this.belt = bend + BEND + TURN - this.ends.front;
    rows.forEach((row, k) => {
      const more = (k ? long + 1 : long) / (sum(rooms[k]!) || 1);
      row.forEach((s, i) => {
        const gone = more * sum(rooms[k]!.slice(0, i));
        this.stops.set(s.place, k ? bend + BEND + TURN - LAST + gone : 4 + gone);
      });
    });
  }
  /** `s` is the way along the belt: along the back, around the bend, along the front. */
  along(s: number): Point & { turn: number } {
    const back = TURN - this.ends.back;
    if (s < back) return { x: this.ends.back + s, y: CRATE_HEIGHT, z: -5, turn: 0 };
    if (s < back + BEND) {
      const a = (s - back) / 5;
      return { x: TURN + 5 * Math.sin(a), y: CRATE_HEIGHT, z: -5 * Math.cos(a), turn: -a };
    }
    return { x: TURN - (s - back - BEND), y: CRATE_HEIGHT, z: 5, turn: -Math.PI };
  }
  stop(place: Place | 'entrance'): number {
    return this.stops.get(place)!;
  }
  positionOf(place: Place): Point {
    return point(this.along(this.stop(place)));
  }
  isBack(place: Place): boolean {
    return this.back.has(place);
  }
  /** Beside the barrier's post or the machine, behind the belt. */
  personAt(place: Place): Point {
    const { x, z } = this.positionOf(place);
    return { x: x - (this.line.spot(place).barrier ? (this.isBack(place) ? 0.75 : -0.75) : 2.9), y: 0, z: z - 1.9 };
  }
  /** The point on the floor that a place's name hangs from: in front of the belt, and of the rail where that runs. */
  nameAt(place: Place): Point {
    const { x, z } = this.positionOf(place);
    const [at, rail] = [this.line.order(place), this.rail];
    const railed = !!rail && at >= this.line.order(rail.to) && at <= this.line.order(rail.from);
    return { x: x - (place === 'change-order' ? 0.5 : 0), y: 0.1, z: z + (railed ? 2.9 : 1.55) };
  }
}

// @spec SCENE-003, SCENE-004, SCENE-005
export function placeLook(place: Place, floor: Floor): PlaceLook {
  const states = floor.crates.flatMap((c) => (c.where.kind === 'at' && c.where.place === place ? [c.where.state] : []));
  const moving = floor.current && states.includes('working');
  const waiting = floor.line.spot(place).barrier && states.includes('waiting');
  return { moving, barrierDown: waiting, lamp: waiting, scan: states.includes('failed') ? 'fail' : moving ? 'pass' : 'off' };
}

// @spec SCENE-009, SCENE-018
export function personLook(place: Place, floor: Floor): PersonLook {
  return floor.needed.includes(place) ? 'calls' : floor.people.includes(place) ? 'calm' : 'none';
}
/** How high the lower edge of a thumbs up is: over the crate. */
const HIGH = 2.6;
/** A thumbs up by the seconds since it appeared, until it goes after four. */
// @spec SCENE-019, SCENE-036
export function thumbLook(seconds: number, calm: boolean): { scale: number; height: number } {
  if (calm) return { scale: 1, height: HIGH };
  const u = Math.max(0, Math.min(1, seconds / 0.45, (4 - seconds) / 0.3));
  return { scale: Math.max(0.01, ease(u)), height: HIGH - 1.6 * (1 - ease(Math.min(1, seconds / 0.45))) };
}

/** The least height of a thumbs up: twice that of a crate. */
const THUMB_LEAST = 2.6;
/** How high a thumbs up is, given how many pixels of the picture are free what a pixel measures at its distance, and how many pixels high the widest one is; 0 where there is no room for one. */
// @spec SCENE-025, SCENE-026
export function thumbHeight(free: number, pixel: number, widest = Infinity): number {
  return free < 60 ? 0 : Math.min(Math.max(THUMB_LEAST, pixel * Math.max(90, 0.24 * free)), pixel * Math.min(free, widest));
}

const ease = (u: number) => u * u * (3 - 2 * u);
/** Goes from 0 to 1, softly at both ends, in `length` seconds from `from` on. */
export const glide = (seconds: number, from: number, length: number) => ease(Math.max(0, Math.min(1, (seconds - from) / length)));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// @spec SCENE-006, SCENE-008
function whereabouts(where: Where, layout: Layout): Point {
  const along = (s: number) => point(layout.along(s));
  switch (where.kind) {
    case 'at':
      return along(layout.stop(where.place) - where.queue * QUEUE);
    case 'shelf':
      return { x: layout.shelf, y: 0.97 + Math.floor(where.slot / 5) * 1.4, z: 3.6 - (where.slot % 5) * 1.8 };
    case 'leaving':
      return { ...layout.positionOf(where.from), y: CRATE_HEIGHT + 16 * where.progress * where.progress };
    case 'to-shelf':
      return along(mix(layout.stop(where.from), layout.belt, ease(where.progress)));
    case 'way': {
      const u = ease(where.progress);
      if (!where.back || where.from === 'entrance') return along(mix(layout.stop(where.from), layout.stop(where.to), u));
      const [a, b] = [layout.positionOf(where.from), layout.positionOf(where.to)];
      const straight = { x: mix(a.x, b.x, u), y: a.y, z: mix(a.z, b.z, u) };
      if (where.from === layout.rail?.from && where.to === layout.rail.to) return { ...straight, z: straight.z + RAIL * Math.min(1, 6 * u, 6 * (1 - u)) };
      return { ...straight, y: a.y + 5.5 * Math.sin(Math.PI * u) };
    }
  }
}

/** How fast the machines and the belt move: with a replay, and not at all while it or the walk is paused or nothing is known. */
// @spec SCENE-003, SCENE-039
export function paceOf(floor: Floor): number {
  if (floor.walk) return floor.walk.paused ? 0 : 1;
  if (floor.replay) return floor.replay.paused ? 0 : Math.min(2, floor.replay.speed);
  return floor.current ? 1 : 0;
}

// @spec SCENE-014, SCENE-015, SCENE-016, SCENE-017
export function crateLook(crate: Crate, o: { layout: Layout; color: string; reducedMotion: boolean }): CrateLook {
  const { where } = crate;
  const state = where.kind === 'at' ? where.state : null;
  const red = state === 'stopped' || state === 'failed' || (where.kind === 'way' && where.afterFailure);
  return {
    at: whereabouts(where, o.layout), color: o.color, glow: red ? 'red' : state === 'waiting' || state === 'asking' ? 'amber' : 'none',
    shakes: state === 'stopped' && !o.reducedMotion, asks: state === 'asking', bands: crate.run.mustStop, visible: where.kind !== 'leaving' || where.progress < 1,
  };
}

/**
 * How far from the origin a camera must stand to have all points within the free part of the screen, with the origin
 * in its middle. The points are as the camera sees them: x to the right, y up, z towards it.
 */
// @spec SCENE-037
export function distanceFor(points: Point[], free: { width: number; height: number }, screen: { height: number; fov: number }): number {
  const perPixel = (2 * Math.tan((screen.fov * Math.PI) / 360)) / screen.height;
  const [halfWidth, halfHeight] = [free.width, free.height].map((n) => (Math.max(1, n) / 2) * perPixel) as [number, number];
  return Math.max(...points.map((p) => p.z + Math.max(Math.abs(p.x) / halfWidth, Math.abs(p.y) / halfHeight)));
}

/** The rocket's height above its pad, by the seconds since it left (null when it stands there). */
// @spec SCENE-007
export function rocketLook(seconds: number | null): { height: number; visible: boolean } {
  if (seconds === null || seconds >= 7) return { height: 0, visible: true };
  return { height: 1.7 * seconds * seconds, visible: seconds < 5 };
}

/** How far the show at a place is. `seconds` count from where its movement begins; `amount` goes from 0 (all at rest) to 1. */
export interface ShowLook { on: boolean; seconds: number; amount: number }
export const STILL: ShowLook = { on: false, seconds: 0, amount: 0 };
/** Seconds from the choice until the camera has nearly arrived and the movement begins, and for how long it goes on. */
const [BEGINS, ACTS] = [0.5, 2.1];
/** Seconds in which a machine whose show was cut short comes to rest. */
const RESTS = 0.3;
/** The show of the step chosen last, by the viewer's clock, and what is left of the ones before. */
// @spec SCENE-036, SCENE-050, SCENE-051, SCENE-054
export class Shows {
  private choice = 0;
  private place: Place | null = null;
  private since = 0;
  private now = 0;
  /** Machines that come to rest, with how they stood when their show was over. */
  private readonly left = new Map<Place, { at: number; look: ShowLook }>();

  /** `now` is in milliseconds. */
  update(chosen: { step: Place | null; choice: number }, floor: Floor, now: number, calm: boolean): void {
    const again = chosen.choice !== this.choice;
    if (this.place && (again || calm || now - this.since >= (BEGINS + ACTS) * 1000 || !isFree(this.place, floor))) {
      this.left.set(this.place, { at: now, look: this.of(this.place) });
      this.place = null;
    }
    this.now = now;
    if (calm) this.left.clear();
    if (!again) return;
    this.choice = chosen.choice;
    if (calm || !chosen.step || !isFree(chosen.step, floor)) return;
    this.place = chosen.step;
    this.since = now;
  }
  /** Where a show is on. */
  get at(): Place | null {
    return this.place;
  }
  of(place: Place): ShowLook {
    const on = place === this.place;
    const seconds = (this.now - this.since) / 1000 - BEGINS;
    if (on && seconds > 0) return { on, seconds, amount: Math.max(0, Math.min(1, seconds / 0.2, (ACTS - seconds) / 0.25)) };
    const left = this.left.get(place);
    const amount = left ? left.look.amount - (this.now - left.at) / 1000 / RESTS : 0;
    return amount > 0 ? { on, seconds: left!.look.seconds, amount } : { ...STILL, on };
  }
}

const PALETTE = ['#f58a3c', '#4cc3ff', '#f58bd0', '#7ddc7a', '#b98cff', '#4fe0c0', '#b9e04a', '#7f9cff'];
/** Gives each project a color and never changes one it gave. */
// @spec SCENE-011, SCENE-012, SCENE-013
export class Colors {
  private readonly given = new Map<string, string>();
  of(project: string): string {
    const color = this.given.get(project) ?? PALETTE[this.given.size % PALETTE.length]!;
    this.given.set(project, color);
    return color;
  }
}
