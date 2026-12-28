// Which names in the scene have room.
export interface Name { id: string; kind: 'crate' | 'busy-place' | 'place'; x: number; y: number; width: number; height: number }
const FIRST = ['crate', 'busy-place', 'place'];
const GAP = 3;

// @spec SCENE-021, SCENE-022
export function placeNames(names: Name[], screen: { width: number; height: number }): Set<string> {
  const placed: Name[] = [];
  for (const n of [...names].sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind))) {
    const inside = n.x >= 0 && n.y >= 0 && n.x + n.width <= screen.width && n.y + n.height <= screen.height;
    const free = placed.every((p) => n.x >= p.x + p.width + GAP || p.x >= n.x + n.width + GAP || n.y >= p.y + p.height + GAP || p.y >= n.y + n.height + GAP);
    if (inside && free) placed.push(n);
  }
  return new Set(placed.map((n) => n.id));
}
