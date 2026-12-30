// Where a person is involved: the figure of a person, and the thumbs up for what was approved.
import * as T from 'three';
import type { Thumb } from '../playback/playback';
import { add, ball, box, cylinder, group, M } from './kit';
import { thumbLook, type PersonLook } from './look';

const paint = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.7 });
const SKIN = paint('#f0b58c');
const HAIR = paint('#4a2c1a');
const JACKET = paint('#2f62d9');
const TROUSERS = paint('#2a3350');
const WHITE = paint('#ffffff');
const INK = paint('#0a3237');
const DOWN = 0.18;
const UP = 2.65;

export class PersonModel {
  readonly group = new T.Group();
  /** The arm that is raised. */
  readonly arm: T.Group;
  look: PersonLook = 'none';
  private here = 0;
  private raised = 0;

  constructor() {
    this.group.name = 'person';
    const g = this.group;
    add(g, cylinder(0.85, 0.95, 0.12, 36), M.bone, 0, 0.06, 0);
    for (const x of [-0.19, 0.19]) {
      add(g, box(0.27, 0.85, 0.3, 0.1), TROUSERS, x, 0.52, 0);
      add(g, box(0.29, 0.16, 0.46, 0.07), M.dark, x, 0.18, 0.07);
    }
    add(g, box(0.86, 0.95, 0.5, 0.2), JACKET, 0, 1.38, 0);
    add(g, box(0.2, 0.5, 0.06, 0.02), WHITE, 0, 1.55, 0.24);
    add(g, cylinder(0.13, 0.13, 0.2, 14), SKIN, 0, 1.92, 0);
    add(g, ball(0.38), SKIN, 0, 2.28, 0);
    add(g, new T.SphereGeometry(0.42, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), HAIR, 0, 2.34, -0.05).rotation.x = -0.35;
    for (const x of [-0.13, 0.13]) add(g, ball(0.045), INK, x, 2.27, 0.355);
    const arm = (side: number) => {
      const shoulder = group(g, side * 0.5, 1.72, 0);
      add(shoulder, box(0.24, 0.85, 0.26, 0.11), JACKET, 0, -0.36, 0);
      add(shoulder, ball(0.15), SKIN, 0, -0.86, 0);
      shoulder.rotation.z = side * DOWN;
      return shoulder;
    };
    arm(-1);
    this.arm = arm(1);
  }

  // @spec SCENE-018, SCENE-036
  show(look: PersonLook, time: number, soft: number, calm: boolean): void {
    this.look = look;
    this.here += ((look === 'none' ? 0 : 1) - this.here) * soft;
    this.raised += ((look === 'calls' ? 1 : 0) - this.raised) * soft;
    this.group.visible = this.here > 0.02;
    this.group.scale.setScalar(1.25 * this.here || 0.001);
    this.arm.rotation.z = DOWN + this.raised * (UP - DOWN + (calm ? 0 : 0.28 * Math.sin(time * 7)));
  }
}

/** How much room a thumbs up takes, around its middle, before it is made as large as the picture asks for. */
export const THUMB = { width: 2.5, height: 3.3 };
/** Where the eye is in it, or would be. */
export const EYE = { x: -0.22, y: -0.5, width: 1.2, height: 0.9 };
export class ThumbModel {
  readonly group = new T.Group();
  readonly open = new T.Group();
  readonly closed = new T.Group();
  thumb: Thumb | null = null;
  /** How far it has come up, to 1. */
  grown = 0;

  // @spec SCENE-019
  constructor() {
    const g = this.group;
    // the fist, with four fingers across it, the thumb, and the sleeve of the jacket
    add(g, box(1.55, 1.75, 0.8, 0.3), SKIN, -0.05, -0.55, 0);
    for (let i = 0; i < 4; i++) add(g, box(0.95, 0.42, 0.5, 0.2), SKIN, 0.6, 0.08 - i * 0.42, 0.3);
    const thumb = add(g, new T.CapsuleGeometry(0.31, 1.05, 8, 18), SKIN, -0.3, 0.83, 0.05);
    thumb.rotation.z = -0.12;
    add(g, box(0.5, 1.5, 0.95, 0.14), JACKET, -0.98, -0.55, 0);

    const eye = (to: T.Group) => {
      to.position.set(EYE.x, EYE.y, 0.62);
      g.add(to);
    };
    eye(this.open);
    add(this.open, ball(0.48), WHITE).scale.set(1.15, 0.72, 0.3);
    add(this.open, ball(0.23), JACKET, 0, 0, 0.09).scale.z = 0.4;
    add(this.open, ball(0.11), INK, 0, 0, 0.17).scale.z = 0.4;
    eye(this.closed);
    add(this.closed, new T.TorusGeometry(0.42, 0.06, 8, 24, Math.PI * 0.8), INK, 0, 0.2, 0).rotation.z = Math.PI * 1.1;
    for (const angle of [-0.75, -0.25, 0.25, 0.75]) add(this.closed, cylinder(0.045, 0.045, 0.24, 8), INK, 0.53 * Math.sin(angle), 0.2 - 0.53 * Math.cos(angle), 0).rotation.z = angle;
    g.traverse((o) => (o.castShadow = false));
    g.visible = false;
  }

  // @spec SCENE-019, SCENE-036
  show(thumb: Thumb | null, calm: boolean, size = 1): void {
    this.thumb = thumb;
    this.group.visible = thumb !== null;
    if (!thumb) return;
    this.grown = thumbLook(thumb.seconds, calm).scale;
    this.group.scale.setScalar(size * this.grown);
    this.open.visible = thumb.reviewed === true;
    this.closed.visible = thumb.reviewed === false;
  }
}
