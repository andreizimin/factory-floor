// The guided walk: one run's way along the line, told once from place to place. In seconds from its start.
import type { Run } from '../feed/format';
import { PLACES, staysOf, type Approval, type Place } from './stays';
import type { Piece } from './travel';

/** One of the ten stops, and what happened to the run at its place. The flat floor reads the second part. */
export interface WalkStop {
  place: Place;
  /** Its position among the stops, from 1. */
  number: number;
  from: number;
  to: number;
  /** Whether the run has a stay here, in any attempt. */
  stood: boolean;
  /** How often the run went from here to an earlier place. */
  sentBack: number;
  /** Of the last approved attempt whose approval is given here. */
  approval: Approval | null;
}
export interface WalkPlan { stops: WalkStop[]; pieces: Piece[]; length: number }

const STOP = 7;
const LONG_STOP = 8;
const WAY = 2;
/** From the start of a stop to the approval or the release that is seen there. */
const MIDDLE = 4;
const isBarrier = (p: Place) => p === 'intent-barrier' || p === 'behavior-barrier';
const isSpecial = (p: Place) => isBarrier(p) || p === 'deploy-prod';

// @spec PLAY-061, PLAY-065
export function stopsOf(run: Run): WalkStop[] {
  const stays = staysOf(run);
  const order = (p: Place) => PLACES.indexOf(p);
  let clock = 0;
  return PLACES.map((place, i) => {
    const stood = stays.some((s) => s.place === place);
    const sentBack = stays.filter((s, k) => s.place === place && stays[k + 1] && order(stays[k + 1]!.place) < i).length;
    const approval = stays.findLast((s) => s.approval?.place === place)?.approval ?? null;
    const from = clock;
    clock += isSpecial(place) || sentBack || !stood ? LONG_STOP : STOP;
    return { place, number: i + 1, from, to: clock, stood, sentBack, approval };
  });
}

// @spec PLAY-062, PLAY-063, PLAY-066
export function planWalk(run: Run, reducedMotion: boolean): WalkPlan {
  const stops = stopsOf(run);
  const length = stops.at(-1)!.to;
  const seats = stops.filter((s) => s.stood);
  const pieces: Piece[] = [];
  const add = (from: number, to: number, stay: number, is: Piece['is'], launch = false) => pieces.push({ from, to, is, stay, since: from, launch, approval: null });
  let at: Place | 'entrance' = 'entrance';
  let leaves = seats[0]?.from ?? length;
  seats.forEach((seat, i) => {
    const arrives = reducedMotion ? leaves : leaves + WAY;
    if (!reducedMotion) add(leaves, arrives, i, { kind: 'way', from: at, to: seat.place, back: false, afterFailure: false }, at === 'deploy-prod');
    // It goes on in the middle of the first stop from here on where that is to be seen, else with the next stop.
    const next = seats[i + 1];
    const special = stops.slice(seat.number - 1, next ? next.number - 1 : undefined).find((s) => isSpecial(s.place));
    leaves = !next ? length : special ? special.from + MIDDLE : stops[seat.number]!.from;
    add(arrives, leaves, i, { kind: 'at', place: seat.place, state: isBarrier(seat.place) ? 'waiting' : 'working' });
    at = seat.place;
  });
  if (at !== 'entrance' && !reducedMotion) add(length, length + WAY, seats.length, { kind: 'to-shelf', from: at }, at === 'deploy-prod');
  return { stops, pieces, length };
}
/** When the thumbs up of a stop's approval appears. */
const thumbAt = (stop: WalkStop): number => stop.from + MIDDLE;
/** The approvals with the moments at which their thumbs up appear. */
export const approvalsIn = (plan: WalkPlan): Pick<Piece, 'from' | 'approval'>[] => plan.stops.filter((s) => s.approval).map((s) => ({ from: thumbAt(s), approval: s.approval }));
/** Whether the thumbs up of the stop's approval has appeared by now. */
// @spec PLAY-065
export const approvedBy = (stop: WalkStop | null, moment: number): boolean => !!stop?.approval && moment >= thumbAt(stop);
