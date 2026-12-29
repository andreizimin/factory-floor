// The way of a crate through its stays, as pieces of time that follow each other.
import { PLACES, type Approval, type Place, type Stay, type StayState } from './stays';
import type { Where } from './playback';

export interface Piece {
  /** From and to when, in the unit of whoever asked. */
  from: number;
  to: number;
  is:
    | { kind: 'at'; place: Place; state: StayState | 'failed' }
    | { kind: 'way'; from: Place | 'entrance'; to: Place; back: boolean; afterFailure: boolean }
    | { kind: 'to-shelf' | 'leaving'; from: Place };
  /** The position in the run's stays of the one this piece leads to or is. */
  stay: number;
  /** When the crate arrived at the place it is at. */
  since: number;
  /** The rocket leaves when this piece begins. */
  launch: boolean;
  /** The thumbs up for this approval appears when this piece begins. */
  approval: Approval | null;
}
export interface Timing {
  way(stay: Stay): number;
  stay(stay: Stay, travelled: boolean): number;
  failed: number;
  end: number;
}
const order = (p: Place | 'entrance') => (p === 'entrance' ? -1 : PLACES.indexOf(p));

/** The pieces from where a crate stands through the stays from `next` on, and off the line if `end` says how. */
// @spec PLAY-017, PLAY-021, PLAY-026, PLAY-027, PLAY-034
export function travel(o: { stays: Stay[]; next: number; at: Place | 'entrance'; left: Stay | null; held: boolean; owed?: Approval | null; since: number; start: number; end: 'to-shelf' | 'leaving' | null; timing: Timing; reducedMotion: boolean }): Piece[] {
  const pieces: Piece[] = [];
  let { at, left, held, since, start: clock } = o;
  let launch = false;
  let approval = o.owed ?? null;
  const add = (lasts: number, stay: number, is: Piece['is']) => {
    if (lasts <= 0) return;
    pieces.push({ from: clock, to: clock + lasts, is, stay, since, launch, approval });
    launch = false;
    approval = null;
    clock += lasts;
  };
  for (let i = o.next; i < o.stays.length; i++) {
    const stay = o.stays[i]!;
    const moves = stay.place !== at;
    if (moves) {
      const back = order(stay.place) < order(at);
      if (left?.failed && back && !held && at !== 'entrance') add(o.timing.failed, i - 1, { kind: 'at', place: at, state: 'failed' });
      launch ||= left?.place === 'deploy-prod' && left.passed;
      approval ??= left?.approval ?? null;
      if (!o.reducedMotion) add(o.timing.way(stay), i, { kind: 'way', from: at, to: stay.place, back, afterFailure: back && !!left?.failed });
      since = clock;
    }
    add(o.timing.stay(stay, moves && !o.reducedMotion), i, { kind: 'at', place: stay.place, state: stay.state });
    [at, left, held] = [stay.place, stay, false];
  }
  if (o.end && at !== 'entrance') {
    launch ||= left?.place === 'deploy-prod' && left.passed;
    approval ??= left?.approval ?? null;
    if (!o.reducedMotion) add(o.timing.end, o.stays.length, { kind: o.end, from: at });
  }
  return pieces;
}

/** Where a piece has its crate at a moment; the queue is for the caller to work out. */
export function whereIn(piece: Piece, moment: number): Where {
  const progress = Math.min(1, Math.max(0, (moment - piece.from) / (piece.to - piece.from)));
  return piece.is.kind === 'at' ? { ...piece.is, queue: 0 } : { ...piece.is, progress };
}
