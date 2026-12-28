// What the browser tests can ask of the picture, as `window.floorView`. Not part of the production build.
import type { Point } from './look';

export interface View {
  /** Places that have their machine or barrier in the picture, with where they are on the screen. */
  places: Record<string, { x: number; y: number }>;
  /** Crates in the picture by run, with where they are on the screen and what is written on them. */
  crates: Record<string, { x: number; y: number; texts: string[] }>;
  camera: Point;
  target: Point;
  frames: number;
}
declare global {
  interface Window { floorView?: () => View }
}
