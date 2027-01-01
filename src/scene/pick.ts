// What a point of the picture is on: a crate, a place or nothing.
import * as T from 'three';
import type { Place } from '../playback/stays';
import type { Machine } from './machines';

export type Picked = { run: string } | { place: Place } | null;
type Clickable = Pick<Machine, 'room' | 'body'>;
type Found<K> = { key: K; distance: number } | undefined;

/** How wide a crate is. A machine within half of that from a crate is one the crate stands in. */
const CRATE = 1.12;

/** What comes and goes over a machine and is no part of it: what a show brings, light and smoke. */
const NO_PART = new Set(['brought', 'sheet', 'ring', 'flame', 'puff']);

/** What of an object can be clicked. A crate's question mark is a sprite. */
function solid(o: T.Object3D): T.Object3D[] {
  if (!o.visible || NO_PART.has(o.name)) return [];
  return [...(o instanceof T.Mesh || o instanceof T.Sprite ? [o] : []), ...o.children.flatMap(solid)];
}
const nearer = <K>(found: Found<K>[]): Found<K> => found.reduce((a, b) => (!a || (b && b.distance < a.distance) ? b : a), undefined);

// @spec SCENE-056
export function pickAt(ray: T.Raycaster, crates: ReadonlyMap<string, T.Object3D>, machines: ReadonlyMap<Place, Clickable>): Picked {
  const hit = <K>(key: K, o: T.Object3D): Found<K> => {
    const first = ray.intersectObjects(solid(o), false)[0];
    return first && { key, distance: first.distance };
  };
  const part = (of: [Place, Clickable][]) => nearer(of.map(([place, m]) => hit(place, m.body)));
  const all = [...machines];
  const crate = nearer([...crates].map(([run, o]) => hit(run, o)));
  const first = part(all);
  if (crate) {
    // the crate's box, and half a crate more on every side
    const around = new T.Box3().setFromCenterAndSize(crates.get(crate.key)!.getWorldPosition(new T.Vector3()), new T.Vector3().setScalar(CRATE * 2));
    const before = part(all.filter(([, m]) => !m.room.intersectsBox(around)));
    return before && before.distance < crate.distance ? { place: first!.key } : { run: crate.key };
  }
  const at = new T.Vector3();
  const place = first ?? nearer(all.map(([key, m]) => (ray.ray.intersectBox(m.room, at) ? { key, distance: at.distanceTo(ray.ray.origin) } : undefined)));
  return place ? { place: place.key } : null;
}
