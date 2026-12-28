// The table, the belt, the rail back to the build and the shelf.
import * as T from 'three';
import { add, box, cylinder, group, M } from './kit';
import { along, BELT, CRATE_HEIGHT, crateLook } from './look';
import type { Crate } from '../playback/playback';

/** Builds it all; answers with what moves the belt. */
// @spec SCENE-001, SCENE-006
export function buildLine(scene: T.Scene): (time: number) => void {
  add(scene, box(47, 1, 25, 0.5), M.floor, -1, -0.5, 0);
  add(scene, box(49, 0.8, 27, 0.4), M.dark, -1, -1.1, 0);
  for (const [x, z, w] of [[-2.5, -5, 31], [-3.75, 5, 33.5]] as const) {
    add(scene, box(w, 0.5, 1.75, 0.1), M.bone, x, 0.42, z);
    add(scene, box(w, 0.12, 1.35, 0.03), M.belt, x, 0.7, z);
  }
  const ring = (inner: number, outer: number, depth: number) => {
    const s = new T.Shape();
    s.absarc(0, 0, outer, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(0, 0, inner, Math.PI / 2, -Math.PI / 2, true);
    return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2);
  };
  add(scene, ring(4.125, 5.875, 0.5), M.bone, 13, 0.17, 0);
  add(scene, ring(4.325, 5.675, 0.12), M.belt, 13, 0.64, 0);
  for (let s = 1; s < BELT; s += 3.2) {
    const p = along(s);
    for (const side of [-0.6, 0.6]) add(scene, cylinder(0.09, 0.09, 0.4, 10), M.steel, p.x + Math.sin(p.turn) * side, 0.1, p.z + Math.cos(p.turn) * side);
  }

  // Two coral tracks along the way a crate takes back.
  const way = (progress: number) => crateLook({ run: {}, arrived: false, where: { kind: 'way', from: 'gate', to: 'build', progress, back: true, afterFailure: true } } as Crate, { color: '', reducedMotion: false }).at;
  for (const side of [-0.38, 0.38]) {
    const points = Array.from({ length: 50 }, (_, i) => {
      const p = way(i / 49);
      return new T.Vector3(p.x, CRATE_HEIGHT - 0.63, p.z + side);
    });
    add(scene, new T.TubeGeometry(new T.CatmullRomCurve3(points), 80, 0.07, 8), M.coral);
  }
  for (const x of [4.2, 6.2, 8.2]) add(scene, box(0.16, 0.6, 1, 0.04), M.dark, x, 0.3, way(0.5).z);

  const shelf = group(scene, -20.7, 0, 0);
  for (const x of [-0.75, 0.75]) for (const z of [-4.6, 0, 4.6]) add(shelf, box(0.14, 3.7, 0.14, 0.03), M.steel, x, 1.85, z);
  for (const y of [0.35, 1.75, 3.15]) add(shelf, box(1.7, 0.12, 9.4, 0.03), M.bone, 0, y, 0);

  const n = 116;
  const slats = new T.InstancedMesh(new T.BoxGeometry(0.13, 0.05, 1.2), M.slat, n);
  slats.receiveShadow = true;
  slats.frustumCulled = false;
  scene.add(slats);
  const [at, turn, up, whole, matrix] = [new T.Vector3(), new T.Quaternion(), new T.Vector3(0, 1, 0), new T.Vector3(1, 1, 1), new T.Matrix4()];
  return (time) => {
    for (let i = 0; i < n; i++) {
      const p = along(((i / n) * BELT + time * 1.3) % BELT);
      matrix.compose(at.set(p.x, 0.775, p.z), turn.setFromAxisAngle(up, p.turn), whole);
      slats.setMatrixAt(i, matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
  };
}
