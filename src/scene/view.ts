// What the browser tests can ask of the picture, as `window.floorView`. Not part of the production build.
import type { Point } from './look';

export interface View {
  /** Places that have their machine or barrier in the picture, with where they are on the screen. */
  places: Record<string, { x: number; y: number }>;
  /** Crates in the picture by run, with where they are on the screen and what is written on them. */
  crates: Record<string, { x: number; y: number; texts: string[] }>;
  /** Figures of a person that are there, by place. */
  people: Record<string, 'calm' | 'calls'>;
  /** Thumbs up by place, with the room they take on the screen; `size` goes up to 1. */
  thumbs: Record<string, { reviewed: boolean | null; size: number; left: number; right: number; top: number; bottom: number; eye: { left: number; right: number; top: number; bottom: number } }>;
  /** The place whose show is on. */
  show: string | null;
  camera: Point;
  target: Point;
  /** Where the line begins: the open end of the belt, and what the machine of the first place takes of the screen. */
  start: { belt: { x: number; y: number }; machine: { left: number; right: number; top: number; bottom: number } };
  /** What the chosen step's machine or barrier takes of the screen. */
  chosenStep: { left: number; right: number; top: number; bottom: number } | null;
  /** What the shelf takes of the screen. */
  shelf: { left: number; right: number; top: number; bottom: number };
  /** How many shapes and pictures the graphics chip holds. */
  memory: { geometries: number; textures: number };
  frames: number;
}
declare global {
  interface Window { floorView?: () => View }
}
