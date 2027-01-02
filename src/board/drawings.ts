// The flat drawings of the machines, for a step's panel and the boxes of the flat floor. Each shows the machine and the action
// of the scene's table of shows. How the parts move, by their class, is in the styles.
import type { Spot } from '../playback/places';

const C = { bone: '#ecd9b8', coral: '#f2553a', dark: '#17363b', steel: '#8fb0b2', paper: '#ffffff', light: '#7df0ff', table: '#17636a' };
type Part = SVGElement;
function part(tag: string, attributes: Record<string, string | number>, ...children: Part[]): Part {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) e.setAttribute(name, String(value));
  e.append(...children);
  return e;
}
const box = (x: number, y: number, width: number, height: number, fill: string, more: Record<string, string | number> = {}) => part('rect', { x, y, width, height, fill, rx: 2, ...more });
const disc = (cx: number, cy: number, r: number, fill: string, more: Record<string, string | number> = {}) => part('circle', { cx, cy, r, fill, ...more });
const path = (d: string, fill: string, more: Record<string, string | number> = {}) => part('path', { d, fill, ...more });
/** Parts that move together, in the way the styles give to `name`; `after` is by how many seconds later than the first. */
const moving = (name: string, after: number, ...parts: Part[]) => part('g', after ? { class: name, style: `animation-delay: ${after}s` } : { class: name }, ...parts);

const stampOn = (x: number, name: string) => moving(name, 0, box(x - 3, 22, 6, 18, C.steel), disc(x, 20, 6, C.coral), box(x - 13, 38, 26, 8, C.dark));
/** The post with its lamp dark and its arm up, and a sheet to be stamped. */
const barrier = () => [
  box(18, 44, 16, 38, C.bone), disc(26, 38, 8, C.steel), box(23, 6, 6, 26, C.coral), box(23, 14, 6, 6, C.bone),
  path('M46 84 L55 63 H97 L106 84 z', C.steel), path('M53 81 L60 66 H92 L99 81 z', C.paper),
  moving('d-mark', 0, part('ellipse', { cx: 76, cy: 73.5, rx: 10, ry: 4, fill: 'none', stroke: C.dark, 'stroke-width': 2.5 })), stampOn(76, 'd-stamp'),
];

const DRAWINGS = new Map<string, () => Part[]>(Object.entries({
  intake: () => [
    box(24, 22, 72, 60, C.bone), box(18, 14, 84, 10, C.coral), box(38, 36, 44, 46, C.dark),
    moving('d-paper', 0, box(48, 60, 24, 18, C.paper), box(52, 65, 14, 2, C.dark), box(52, 70, 10, 2, C.dark)),
    moving('d-door', 0, ...[0, 1, 2, 3, 4].map((i) => box(38, 36 + i * 9.2, 44, 8.4, C.steel))),
    box(24, 24, 72, 12, C.bone),
  ],
  'change-order': () => [
    box(20, 10, 80, 66, C.bone), box(16, 74, 88, 10, C.coral),
    ...[56, 44, 60, 36].map((w, i) => moving('d-line', i * 0.45, box(28, 20 + i * 13, w, 5, i ? C.dark : C.coral))),
    moving('d-pen', 0, path('M28 22 l5 -14 l6 2 l-5 14 z', C.steel)),
  ],
  build: () => [
    ...[-1, 1].map((side) => {
      const x = 60 + side * 34;
      return part('g', {}, box(x - 11, 72, 22, 10, C.dark), box(x - 4, 38, 8, 36, C.coral),
        moving(side < 0 ? 'd-arm' : 'd-arm-right', 0, path(`M${x} 34 L${60 + side * 6} 56 L${60 + side * 9} 61 L${x} 43 z`, C.coral), disc(x, 38, 7, C.bone)));
    }),
    box(44, 72, 32, 10, C.steel),
    ...[0, 1, 2, 3, 4, 5].map((i) => moving(`d-spark-${i % 3}`, (i % 2) * 0.35, disc(60 + (i % 2 ? 2 : -2), 62, 2, '#fff6e6'))),
  ],
  gate: () => [
    box(22, 20, 14, 62, C.bone), box(84, 20, 14, 62, C.bone), box(16, 10, 88, 14, C.coral), box(36, 74, 48, 8, C.dark),
    moving('d-scan', 0, box(38, 25, 5, 48, C.light)),
  ],
  'deploy-dev': () => [
    box(18, 70, 60, 12, C.bone),
    moving('d-model', 0, box(38, 52, 18, 18, C.coral)),
    path('M22 70 a26 34 0 0 1 52 0 z', C.light, { 'fill-opacity': 0.25 }),
    box(92, 32, 4, 50, C.steel), disc(94, 30, 4, C.bone),
    ...[0, 1, 2].map((i) => moving('d-ring', i * 0.4, part('ellipse', { cx: 94, cy: 30, rx: 22, ry: 9, fill: 'none', stroke: C.paper, 'stroke-width': 2 }))),
  ],
  preview: () => [
    box(20, 8, 80, 46, C.dark), box(24, 12, 72, 38, C.bone),
    moving('d-part', 0, box(28, 16, 26, 20, C.steel)), moving('d-part', 0.15, box(60, 16, 32, 8, C.table)), moving('d-part', 0.3, box(60, 28, 32, 8, C.table)), moving('d-part', 0.45, box(28, 41, 64, 5, C.coral)),
    ...[0, 1, 2].map((i) => {
      const x = 32 + i * 28;
      return moving('d-robot', i * 0.2, box(x - 1, 54, 2, 6, C.steel), moving('d-head', i * 0.2, box(x - 8, 59, 16, 9, C.steel), box(x - 5, 62, 10, 3, C.light)), box(x - 7, 69, 14, 9, i % 2 ? C.bone : C.coral), disc(x - 4, 80, 3, C.dark), disc(x + 4, 80, 3, C.dark));
    }),
  ],
  'deploy-prod': () => [
    box(86, 14, 6, 68, C.coral), box(70, 34, 18, 4, C.steel), box(34, 76, 48, 6, C.steel),
    moving('d-rocket', 0, path('M46 34 q12 -34 24 0 z', C.coral), box(46, 32, 24, 40, C.bone), disc(58, 44, 5, C.dark), path('M46 56 l-8 18 h8 z', C.coral), path('M70 56 l8 18 h-8 z', C.coral)),
    ...[0, 1, 2, 3].map((i) => moving(i % 2 ? 'd-steam-right' : 'd-steam', Math.floor(i / 2) * 0.5, disc(i % 2 ? 78 : 38, 74, 7, C.paper))),
  ],
  'check-and-record': () => [
    box(20, 10, 10, 72, C.coral), box(20, 10, 64, 9, C.coral), box(44, 70, 56, 12, C.bone),
    stampOn(72, 'd-stamp-twice'),
  ],
}));
/** The general machine, for any step the page does not know. */
const general = () => [
  box(26, 24, 68, 58, C.bone), box(20, 14, 80, 11, C.coral), disc(60, 53, 20, C.dark),
  moving('d-wheel', 0, ...[0, 60, 120].map((turn) => box(57.5, 36, 5, 34, C.steel, { transform: `rotate(${turn} 60 53)` })), disc(60, 53, 5, C.coral)),
];

/** A step's drawing, at rest. It says nothing the panel's words do not say. */
// @spec BOARD-068, BOARD-069
export function drawingOf({ step, barrier: approval }: Spot): SVGElement {
  return part('svg', { viewBox: '0 0 120 90', 'aria-hidden': 'true' }, box(0, 0, 120, 90, C.table, { rx: 8 }), ...(approval ? barrier : (DRAWINGS.get(step) ?? general))());
}
