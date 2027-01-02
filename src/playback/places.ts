// The places on the line, as they follow from the factory's steps.
import type { Line, Step } from '../feed/format';

/** Of a machine the identifier of its step, of a barrier one of its own. */
export type Place = string;
export interface Spot {
  place: Place;
  /** The step whose machine this is, or at whose end the approval is. */
  step: Step;
  barrier: boolean;
  /** The factory's name and explanation of the step or the approval. */
  name: string;
  text: string;
  gate: boolean;
  /** The machine a gate, or another step, sends a change back to. */
  backTo: Place | null;
  /** The names of the steps that run at the same time. */
  beside: string[];
}
/** The barriers the page knows by a name of their own. */
const BARRIERS = new Map<Step, Place>([['change-order', 'intent-barrier'], ['preview', 'behavior-barrier']]);
/** Names that stand for something else beside the places. */
const TAKEN = ['entrance', 'shipped'];

// @spec PLAY-001
export class Places {
  readonly spots: readonly Spot[];
  readonly all: readonly Place[];
  /** Whether this is the page's own line, which does not say where a person decides. */
  readonly own: boolean;
  private readonly at: ReadonlyMap<Place, number>;
  private readonly machines: ReadonlyMap<Step, Place>;
  private readonly barriers: ReadonlyMap<Step, Place>;

  constructor({ steps, own }: Line) {
    const taken = new Set([...TAKEN, ...steps.map((s) => s.id)]);
    const free = (name: string): Place => {
      let place = name;
      for (let i = 2; taken.has(place); i++) place = `${name}-${i}`;
      taken.add(place);
      return place;
    };
    const names = new Map(steps.map((s) => [s.id, s.name]));
    this.machines = new Map(steps.map((s) => [s.id, TAKEN.includes(s.id) ? free(s.id) : s.id]));
    this.barriers = new Map(steps.filter((s) => s.approval).map((s) => [s.id, free(BARRIERS.get(s.id) ?? `${s.id}-barrier`)]));
    this.spots = steps.flatMap((s): Spot[] => [
      { place: this.machines.get(s.id)!, step: s.id, barrier: false, name: s.name, text: s.description, gate: s.gate, backTo: (s.backTo !== null && this.machines.get(s.backTo)) || null, beside: s.beside.map((id) => names.get(id)!) },
      ...(s.approval ? [{ place: this.barriers.get(s.id)!, step: s.id, barrier: true, name: s.approval.name, text: s.approval.description, gate: false, backTo: null, beside: [] }] : []),
    ]);
    this.all = this.spots.map((s) => s.place);
    this.at = new Map(this.all.map((p, i) => [p, i]));
    this.own = own;
  }
  /** The position of a place, from 0; the entrance, which is none, comes before all. */
  order(place: Place): number {
    return this.at.get(place) ?? -1;
  }
  has(place: Place): boolean {
    return this.at.has(place);
  }
  /** Of a place on this line. */
  spot(place: Place): Spot {
    return this.spots[this.order(place)]!;
  }
  machineOf(step: Step): Place | null {
    return this.machines.get(step) ?? null;
  }
  /** Where an approval at the end of a step is given: at its barrier, or at its machine where there is none. */
  // @spec PLAY-003, PLAY-007
  approvalOf(step: Step): Place | null {
    return this.barriers.get(step) ?? this.machineOf(step);
  }
  /** Where a person always is. */
  // @spec PLAY-008
  get people(): Place[] {
    return this.own ? [] : [...this.barriers.values()];
  }
}
/** Whether two lines have the same places in the same order. */
export const sameWay = (a: Places, b: Places): boolean => a.all.length === b.all.length && a.all.every((p, i) => p === b.all[i]);
/** Whether two lines are drawn the same way: the places, their names, and the gate with its way back. */
export const drawnAlike = (a: Places, b: Places): boolean => {
  const drawn = ({ spots }: Places) => JSON.stringify(spots.map((s) => [s.place, s.step, s.barrier, s.name, s.gate, s.backTo]));
  return a === b || drawn(a) === drawn(b);
};
/** Whether two lines are the same in everything they say. */
export const sameWords = (a: Places, b: Places): boolean => a === b || JSON.stringify(a.spots) === JSON.stringify(b.spots);
