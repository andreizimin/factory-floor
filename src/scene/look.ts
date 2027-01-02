// How the floor looks, worked out without drawing: what moves, glows and stands where.
import { isFree, type Crate, type Floor, type Where } from '../playback/playback';
import type { Place } from '../playback/stays';

export interface Point { x: number; y: number; z: number }
export interface PlaceLook { moving: boolean; barrierDown: boolean; lamp: boolean; scan: 'off' | 'pass' | 'fail' }
export interface CrateLook { at: Point; color: string; glow: 'none' | 'amber' | 'red'; shakes: boolean; asks: boolean; bands: boolean; visible: boolean }
/** `calm` is there with its hands down, `calls` has a hand raised. */
export type PersonLook = 'none' | 'calm' | 'calls';
export const AMBER = '#ffc933';
export const RED = '#ff2a10';

// The belt: along the back, around the bend, along the front. `s` is the way along it.
const BACK = 30;
const BEND = Math.PI * 5;
const FRONT = 33.5;
export const BELT = BACK + BEND + FRONT;
export const CRATE_HEIGHT = 1.32;
export function along(s: number): Point & { turn: number } {
  if (s < BACK) return { x: -17 + s, y: CRATE_HEIGHT, z: -5, turn: 0 };
  if (s < BACK + BEND) {
    const a = (s - BACK) / 5;
    return { x: 13 + 5 * Math.sin(a), y: CRATE_HEIGHT, z: -5 * Math.cos(a), turn: -a };
  }
  return { x: 13 - (s - BACK - BEND), y: CRATE_HEIGHT, z: 5, turn: -Math.PI };
}
const back = (x: number) => x + 17;
const front = (x: number) => BACK + BEND + 13 - x;
// @spec SCENE-001
const STOPS: Record<Place | 'entrance', number> = {
  entrance: -1, intake: back(-13), 'change-order': back(-7), 'intent-barrier': back(-2.4), build: back(3), gate: back(9.5),
  'deploy-dev': front(9.5), preview: front(3.5), 'behavior-barrier': front(-2), 'deploy-prod': front(-7.5), 'check-and-record': front(-14),
};
/** Between two crates that wait at one place. */
const QUEUE = 1.45;
/** How far in front of the belt the rail back to the build runs. */
export const RAIL = 2.1;

const point = ({ x, y, z }: Point): Point => ({ x, y, z });
export function positionOf(place: Place): Point {
  return point(along(STOPS[place]));
}

// @spec SCENE-003, SCENE-004, SCENE-005
export function placeLook(place: Place, floor: Floor): PlaceLook {
  const states = floor.crates.flatMap((c) => (c.where.kind === 'at' && c.where.place === place ? [c.where.state] : []));
  const moving = floor.current && states.includes('working');
  const waiting = place.endsWith('-barrier') && states.includes('waiting');
  return { moving, barrierDown: waiting, lamp: waiting, scan: states.includes('failed') ? 'fail' : moving ? 'pass' : 'off' };
}

// @spec SCENE-009, SCENE-018
export function personLook(place: Place, floor: Floor): PersonLook {
  return floor.needed.includes(place) ? 'calls' : floor.people.includes(place) ? 'calm' : 'none';
}
/** Beside the barrier's post or the machine, behind the belt. */
export function personAt(place: Place): Point {
  const { x, z } = positionOf(place);
  return { x: x - (place === 'intent-barrier' ? 0.75 : place === 'behavior-barrier' ? -0.75 : 2.9), y: 0, z: z - 1.9 };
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
function whereabouts(where: Where): Point {
  switch (where.kind) {
    case 'at':
      return point(along(STOPS[where.place] - where.queue * QUEUE));
    case 'shelf':
      return { x: -20.7, y: 0.97 + Math.floor(where.slot / 5) * 1.4, z: 3.6 - (where.slot % 5) * 1.8 };
    case 'leaving':
      return { ...positionOf(where.from), y: CRATE_HEIGHT + 16 * where.progress * where.progress };
    case 'to-shelf':
      return point(along(mix(STOPS[where.from], BELT, ease(where.progress))));
    case 'way': {
      const u = ease(where.progress);
      if (!where.back || where.from === 'entrance') return point(along(mix(STOPS[where.from], STOPS[where.to], u)));
      const [a, b] = [positionOf(where.from), positionOf(where.to)];
      const straight = { x: mix(a.x, b.x, u), y: a.y, z: mix(a.z, b.z, u) };
      if (where.from === 'gate' && where.to === 'build') return { ...straight, z: straight.z + RAIL * Math.min(1, 6 * u, 6 * (1 - u)) };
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
export function crateLook(crate: Crate, o: { color: string; reducedMotion: boolean }): CrateLook {
  const { where } = crate;
  const state = where.kind === 'at' ? where.state : null;
  const red = state === 'stopped' || state === 'failed' || (where.kind === 'way' && where.afterFailure);
  return {
    at: whereabouts(where), color: o.color, glow: red ? 'red' : state === 'waiting' || state === 'asking' ? 'amber' : 'none',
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
  private given = new Map<string, string>();
  /** Gives colors by another list, which has all of them to itself, until the next call. */
  use(given: Map<string, string>): void {
    this.given = given;
  }
  of(project: string): string {
    const color = this.given.get(project) ?? PALETTE[this.given.size % PALETTE.length]!;
    this.given.set(project, color);
    return color;
  }
}
