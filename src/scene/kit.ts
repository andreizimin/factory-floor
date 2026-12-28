// The materials and simple shapes everything on the floor is made of.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mat = (color: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, ...o });
export const M = {
  bone: mat('#ecd9b8'), coral: mat('#f2553a'), dark: mat('#17363b'), steel: mat('#8fb0b2', { metalness: 0.7, roughness: 0.3 }),
  belt: mat('#1b2b2e', { roughness: 0.85 }), slat: mat('#35565a', { roughness: 0.7 }), floor: mat('#17636a', { roughness: 0.95 }), sun: mat('#ffc933'),
};
export const glow = (color: string, strength = 0) => new T.MeshStandardMaterial({ color: '#222233', emissive: color, emissiveIntensity: strength });
export function add<G extends T.BufferGeometry, Mt extends T.Material>(to: T.Object3D, shape: G, material: Mt, x = 0, y = 0, z = 0): T.Mesh<G, Mt> {
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  to.add(mesh);
  return mesh;
}
export const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cylinder = (top: number, bottom: number, h: number, sides = 28) => new T.CylinderGeometry(top, bottom, h, sides);
export const ball = (r: number) => new T.SphereGeometry(r, 20, 14);
export function group(to: T.Object3D, x: number, y: number, z: number): T.Group {
  const g = new T.Group();
  g.position.set(x, y, z);
  to.add(g);
  return g;
}
