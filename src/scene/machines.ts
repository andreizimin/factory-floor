// What stands at each place on the line, and how it moves when it works.
import * as T from 'three';
import type { Place } from '../playback/places';
import { add, ball, box, cylinder, glow, group, M } from './kit';
import { AMBER, glide, RED, rocketLook, STILL, type Layout, type PlaceLook, type ShowLook } from './look';

/** `work` goes from 0 (still) to 1 (at work); `rocket` is seconds since it left. */
type Move = (time: number, work: number, scan: PlaceLook['scan'], rocket: number | null) => void;
export interface Machine {
  /** All that stands there, without the light of a show. */
  body: T.Group;
  /** The room it takes on the floor, whichever way its arm stands. */
  room: T.Box3;
  /** While a show is on, or its machine still comes to rest from it, `show` says how the machine stands; otherwise its work does. */
  move(...at: [...Parameters<Move>, show?: ShowLook]): void;
  /** Sets the lamp and, at a barrier, the arm; `pulse` goes from 0 to 1. */
  signal(look: PlaceLook, trouble: boolean, busy: boolean, pulse: number, soft: number): void;
}

/** How a machine moves when it works and in a show, and what only the show brings, which is not in `g` yet. */
interface Moves { move: Move; show: (look: ShowLook) => void; brought?: T.Object3D }
const PAPER = new T.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.9 });
const TURN = Math.PI * 2;
const named = <O extends T.Object3D>(name: string, o: O): O => Object.assign(o, { name });

/** A cone of white light over a machine, by which a show is told apart from work. It lights nothing itself: a light added to the scene would make the picture stutter. */
// @spec SCENE-052
function spotlight(room: T.Box3): T.Group {
  const size = room.getSize(new T.Vector3());
  const middle = room.getCenter(new T.Vector3());
  const height = room.max.y + 2.2;
  const wide = Math.max(1.5, Math.max(size.x, size.z) / 2 + 0.5);
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const beam = new T.CylinderGeometry(wide * 0.3, wide, height, 48, 1, true).translate(0, height / 2, 0);
  const pool = new T.CircleGeometry(wide, 48).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
  const light = named('cone', new T.Group());
  for (const shape of [beam, pool]) {
    const at = shape.getAttribute('position');
    // brighter towards the lamp
    shape.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => Array<number>(3).fill(0.4 + (0.6 * at.getY(i)) / height)).flat(), 3));
    light.add(named('cone', new T.Mesh(shape, material)));
  }
  light.position.set(middle.x, 0, middle.z);
  return light;
}

/** A machine that can also put on its show. What a show adds takes no part in the room the camera frames. */
// @spec SCENE-003, SCENE-050, SCENE-052, SCENE-053, SCENE-054
function withShow(scene: T.Object3D, g: T.Group, room: T.Box3, { move, show, brought }: Moves, signal: Machine['signal']): Machine {
  const cone = spotlight(room);
  scene.add(cone);
  if (brought) g.add(named('brought', brought));
  const added = brought ? [cone, brought] : [cone];
  const set: Machine['move'] = (time, work, scan, rocket, look = STILL) => {
    for (const o of added) o.visible = look.on;
    if (look.on || (look.amount > work && rocket === null)) show(look);
    else move(time, work, scan, rocket);
  };
  set(0, 0, 'off', null);
  return { body: g, room, move: set, signal };
}

function base(scene: T.Object3D, layout: Layout, place: Place, width: number) {
  const p = layout.positionOf(place);
  const g = group(scene, p.x, 0, p.z - 2.15);
  add(g, box(width, 0.3, 1.9, 0.1), M.dark, 0, 0.15, 0);
  const lamp = glow('#ffc27a');
  add(g, ball(0.14), lamp, width / 2 - 0.25, 0.42, 0.7).name = 'lamp';
  const signal: Machine['signal'] = (_look, trouble, busy, pulse) => {
    lamp.emissive.set(trouble ? RED : '#ffc27a');
    lamp.emissiveIntensity = trouble ? 2 + 3 * pulse : busy ? 2.6 : 0.25;
  };
  return { g, signal };
}

/** How wide a machine's foot is, and what stands on it. */
type Builder = [number, (g: T.Group) => Moves];
/** The machines of the steps the page knows. */
const BUILDERS = new Map<Place, Builder>(Object.entries<Builder>({
  /** A dock with a roller door. */
  intake: [4.2, (g) => {
    add(g, box(3.6, 3, 1.6, 0.12), M.bone, 0, 1.7, 0);
    add(g, box(4, 0.35, 2, 0.1), M.coral, 0, 3.35, 0);
    const slats = Array.from({ length: 6 }, (_, i) => named('door', add(g, box(2, 0.26, 0.1, 0.03), M.steel, 0, 0.7 + i * 0.29, 0.84)));
    add(g, box(2.3, 0.2, 0.3, 0.05), M.coral, 0, 2.5, 0.85);
    add(g, cylinder(0.95, 0.4, 1, 4), M.steel, 0, 4, 0).rotation.y = Math.PI / 4;
    const door = (open: number) => slats.forEach((s, i) => (s.position.y = 0.7 + i * 0.29 + open * (5 - i) * 0.2465));
    const brought = new T.Group();
    const paper = named('paper', add(brought, box(1.5, 0.03, 1.1, 0.01), PAPER, 0, 1.05, 0.1));
    paper.rotation.x = 0.6;
    for (const [i, w] of [0.7, 1.1, 0.9].entries()) add(paper, new T.BoxGeometry(w, 0.01, 0.07), i ? M.dark : M.coral, (w - 1.1) / 2, 0.02, 0.05 + i * 0.16);
    return {
      move: (_t, work) => door(work),
      show: ({ seconds, amount }) => {
        door(amount * (glide(seconds, 0, 0.45) - glide(seconds, 1.6, 0.4)));
        paper.position.z = 0.1 + 0.95 * amount * (glide(seconds, 0.4, 0.4) - glide(seconds, 1.2, 0.4));
      },
      brought,
    };
  }],
  /** A plotter with a large sheet. */
  'change-order': [4.2, (g) => {
    add(g, box(3.7, 2.7, 0.2), M.bone, 0, 2.1, -0.3).rotation.x = -0.18;
    add(g, box(3.9, 0.3, 0.5, 0.1), M.coral, 0, 0.65, -0.05);
    const sheet = group(g, 0, 2.1, -0.3);
    sheet.rotation.x = -0.18;
    const widths = [2.9, 2.4, 2.8, 1.8, 2.6, 1.4];
    const lines = widths.map((w, i) => named('line', add(sheet, new T.BoxGeometry(w, 0.13, 0.04).translate(w / 2, 0, 0), i ? M.dark : M.coral, -1.5, 0.95 - i * 0.36, 0.13)));
    const pen = add(sheet, cylinder(0.09, 0.02, 0.8, 12), M.sun);
    pen.rotation.x = 0.9;
    const rail = add(sheet, box(3.9, 0.12, 0.12, 0.04), M.steel, 0, 0, 0.62);
    const write = (written: number) => {
      lines.forEach((l, i) => (l.scale.x = Math.max(0.001, Math.min(1, written - i))));
      const i = Math.min(5, Math.floor(written));
      const y = 0.95 - i * 0.36;
      pen.position.set(-1.5 + widths[i]! * Math.min(1, written - i), y + 0.28, 0.42);
      rail.position.y = y + 0.5;
    };
    const [end, now] = [new T.Vector3(), new T.Vector3()];
    return {
      move: (t, work) => write(work > 0.05 ? (t * 1.1) % 6.6 : 6.6),
      show: ({ seconds, amount }) => {
        write(6.6);
        end.copy(pen.position);
        const railEnd = rail.position.y;
        write(Math.min(5.999, Math.max(0, seconds - 0.25) * 3.75));
        now.copy(pen.position);
        // the old lines go while the pen comes up to the first
        const old = Math.max(0, 1 - seconds / 0.25);
        for (const l of lines) l.scale.x = 1 + (Math.max(l.scale.x, old) - 1) * amount;
        pen.position.lerpVectors(end, now, amount);
        rail.position.y = railEnd + (rail.position.y - railEnd) * amount;
      },
    };
  }],
  /** Two robot arms that weld. */
  build: [4.6, (g) => {
    const arm = (x: number, side: number) => {
      const foot = group(g, x, 0.3, 0.1);
      add(foot, cylinder(0.5, 0.62, 0.5), M.dark, 0, 0.25, 0);
      const lower = group(foot, 0, 0.5, 0);
      add(lower, box(0.42, 2, 0.42, 0.15), M.coral, 0, 1, 0);
      const upper = group(lower, 0, 2, 0);
      add(upper, ball(0.34), M.bone);
      add(upper, box(0.32, 1.75, 0.32, 0.12), M.coral, 0, 0.85, 0);
      add(upper, cylinder(0.05, 0.16, 0.5, 12), M.steel, 0, 1.9, 0).name = 'tip';
      return (t: number, work: number) => {
        lower.rotation.set(0.1 + work * 0.2 * Math.sin(t * 2.3 + side), 0, -side * 0.22);
        upper.rotation.set(1.75 + work * 0.28 * Math.sin(t * 3.1 + side * 2), 0, work * 0.3 * Math.sin(t * 2 + side));
      };
    };
    const arms = [arm(-1.35, 1), arm(1.35, -1)];
    const n = 70;
    const at = new Float32Array(n * 3);
    const shape = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(at, 3));
    const sparks = new T.Points(shape, new T.PointsMaterial({ color: new T.Color(5, 2.6, 0.8), size: 0.13, transparent: true }));
    sparks.frustumCulled = false;
    sparks.name = 'sparks';
    const light = named('welding', new T.PointLight('#ffb35a', 0, 7));
    light.position.set(0, 2, 2.2);
    g.add(sparks, light);
    /** `far` is how far the sparks fly. */
    const spray = (t: number, far: number) => {
      for (let i = 0; i < n; i++) {
        const u = (t * 1.5 + i * 0.618) % 1;
        at[i * 3] = (i % 2 ? 0.45 : -0.45) + Math.cos(i * 2.4) * u * 1.3 * far;
        at[i * 3 + 1] = 1.75 + (u * (1.6 + Math.sin(i)) - 3.2 * u * u) * far;
        at[i * 3 + 2] = 2.15 + Math.sin(i * 2.4) * u * 0.9 * far;
      }
      shape.attributes['position']!.needsUpdate = true;
    };
    return {
      move: (t, work) => {
        arms.forEach((a) => a(t, work));
        sparks.visible = work > 0.4;
        light.intensity = work * (6 + 9 * Math.abs(Math.sin(t * 31) * Math.sin(t * 17)));
        if (sparks.visible) spray(t, 1);
      },
      show: ({ on, seconds, amount }) => {
        arms.forEach((a) => a(seconds * 1.6, amount));
        sparks.visible = on && amount > 0.4;
        // the camera is close, so the light swells twice a second instead of flickering
        light.intensity = on ? amount * (10.5 - 4.5 * Math.cos(seconds * 2 * TURN)) : 0;
        if (sparks.visible) spray(seconds, 0.6);
      },
    };
  }],
  /** A scanner arch over the belt. Its front is two slim posts, so that the camera sees between them what is scanned. */
  // @spec SCENE-055
  gate: [3, (g) => {
    add(g, box(1.5, 3.1, 0.32, 0.12), M.bone, 0, 1.7, 1.05);
    for (const x of [-0.84, 0.84]) add(g, box(0.16, 3.1, 0.32, 0.06), M.bone, x, 1.7, 3.25);
    add(g, box(1.8, 0.55, 2.8, 0.15), M.coral, 0, 3.35, 2.15);
    add(g, box(2.2, 2, 1.2, 0.12), M.bone, 0, 1.3, -0.1);
    add(g, box(1.5, 0.9, 0.1, 0.04), M.dark, 0, 1.65, 0.52);
    const bars = Array.from({ length: 7 }, (_, i) => add(g, new T.BoxGeometry(0.12, 1, 0.05).translate(0, 0.5, 0), glow('#7df0ff', 2), -0.55 + i * 0.18, 1.28, 0.59));
    const light = new T.MeshBasicMaterial({ transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false });
    const sheet = named('sheet', new T.Mesh(new T.PlaneGeometry(1.9, 2.2).rotateY(Math.PI / 2), light));
    sheet.position.set(0, 1.95, 2.15);
    g.add(sheet);
    const measure = (t: number, work: number) => bars.forEach((b, i) => (b.scale.y = 0.1 + work * (0.35 + 0.3 * Math.sin(t * 5 + i * 1.3))));
    const move: Move = (t, work, scan) => {
      sheet.position.x = Math.sin(t * 2.6) * 0.85;
      sheet.rotation.y = 0;
      light.opacity = scan === 'fail' ? 0.5 : work * 0.42;
      if (scan === 'fail') light.color.setRGB(4, 0.5, 0.3);
      else light.color.setRGB(0.6, 3, 3.4);
      measure(t, work);
    };
    return {
      move,
      show: ({ on, seconds, amount }) => {
        // wider than in work and turned a little, so that the camera sees its face, not its edge
        sheet.position.x = -1.45 * Math.cos((seconds / 2.1) * TURN);
        sheet.rotation.y = 0.6;
        light.color.setRGB(0.6, 3, 3.4);
        light.opacity = on ? amount * 0.42 : 0;
        measure(seconds, amount);
      },
    };
  }],
  /** A glass dome with a mast. */
  'deploy-dev': [4, (g) => {
    add(g, cylinder(1.35, 1.5, 0.5, 40), M.bone, -0.35, 0.5, 0);
    const glass = new T.MeshPhysicalMaterial({ color: '#bff4ff', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1 });
    add(g, new T.SphereGeometry(1.25, 36, 20, 0, 7, 0, Math.PI / 2), glass, -0.35, 0.75, 0).castShadow = false;
    const model = named('model', add(g, box(0.75, 0.75, 0.75), M.coral, -0.35, 1.25, 0));
    add(g, cylinder(0.06, 0.1, 3.2, 12), M.steel, 1.45, 1.8, -0.3);
    const top = glow('#ffc933', 1);
    add(g, ball(0.17), top, 1.45, 3.45, -0.3);
    const rings = [0, 1, 2].map(() => {
      const ring = add(g, new T.TorusGeometry(1, 0.035, 8, 48), new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.8, 0.5), transparent: true, opacity: 0 }), 1.45, 3.45, -0.3);
      ring.castShadow = false;
      ring.name = 'ring';
      ring.rotation.x = Math.PI / 2.3;
      return ring;
    });
    return {
      move: (t, work) => {
        model.rotation.y = work * t * 2.4;
        model.position.y = 1.3 + work * 0.1 * Math.sin(t * 5);
        model.scale.setScalar(1);
        top.emissiveIntensity = 0.8 + work * 3;
        rings.forEach((r, i) => {
          const u = (t * 0.7 + i / 3) % 1;
          r.scale.setScalar(0.2 + u * 1.7);
          r.material.color.setRGB(2.6, 1.8, 0.5);
          r.material.opacity = work * (1 - u);
        });
      },
      show: ({ on, seconds, amount }) => {
        const up = amount * (glide(seconds, 0, 0.6) - glide(seconds, 1.4, 0.6));
        model.position.y = 1.3 + 0.27 * up;
        // so that it has room under the glass
        model.scale.setScalar(1 - 0.24 * up);
        model.rotation.y = amount * glide(seconds, 0.1, 1.8) * TURN;
        rings.forEach((r, i) => {
          const u = (seconds - 0.2 - i * 0.4) / 1;
          r.scale.setScalar(0.2 + Math.max(0, Math.min(1, u)) * 1.2);
          r.material.color.setRGB(2.2, 2.2, 2.2);
          r.material.opacity = on && u > 0 && u < 1 ? amount * (1 - u) : 0;
        });
      },
    };
  }],
  /** A large screen with three small robots, the reviewers. */
  // @spec SCENE-009
  preview: [4.6, (g) => {
    add(g, box(0.35, 1.3, 0.35), M.steel, 0, 0.9, -0.4);
    add(g, box(4.1, 2.5, 0.25, 0.12), M.dark, 0, 2.65, -0.4);
    const screen = glow('#ffe9c4', 0.5);
    add(g, box(3.8, 2.2, 0.06, 0.02), screen, 0, 2.65, -0.26);
    add(g, box(3.8, 0.3, 0.05, 0.01), M.coral, 0, 3.6, -0.21);
    const parts = ([[-1, 2.75, 1.4, 1, M.sun], [0.75, 3, 1.7, 0.45, M.floor], [0.75, 2.4, 1.7, 0.45, M.floor], [0, 1.85, 3.4, 0.22, M.coral]] as const).map(([x, y, w, h, m]) => named('part', add(g, box(w, h, 0.05, 0.02), m, x, y, -0.2)));
    const visor = glow('#7df0ff', 1.8);
    const reviewers = [M.coral, M.bone, M.sun].map((m, i) => {
      const body = group(g, (i - 1) * 1.5, 0.3, 0.62);
      body.name = 'robot';
      for (const x of [-0.2, 0.2]) Object.assign(add(body, cylinder(0.1, 0.1, 0.12, 16), M.dark, x, 0.1, 0), { name: 'wheel' }).rotation.z = Math.PI / 2;
      add(body, box(0.46, 0.34, 0.36, 0.04), m, 0, 0.32, 0);
      // it has a visor on both sides, so that it is a robot also from behind
      const head = named('head', add(body, box(0.5, 0.32, 0.38, 0.05), M.steel, 0, 0.7, 0));
      for (const z of [-0.2, 0.2]) add(head, box(0.38, 0.12, 0.04, 0.015), visor, 0, 0.02, z).name = 'visor';
      add(head, cylinder(0.02, 0.02, 0.24, 8), M.steel, 0, 0.27, 0).name = 'antenna';
      add(head, ball(0.06), visor, 0, 0.41, 0);
      return { body, head };
    });
    return {
      move: (t, work) => {
        screen.emissiveIntensity = 0.35 + work * 0.4;
        parts.forEach((p, i) => (p.position.z = -0.2 + work * 0.07 * (1 + Math.sin(t * 3 + i))));
        reviewers.forEach(({ body, head }, i) => {
          body.position.y = 0.3 + work * 0.14 * Math.abs(Math.sin(t * 4 + i));
          head.rotation.y = work * 0.7 * Math.sin(t * 1.6 + i * 2);
        });
      },
      show: ({ seconds, amount }) => {
        screen.emissiveIntensity = 0.35 + amount * 0.4;
        parts.forEach((p, i) => (p.position.z = -0.2 + 0.4 * amount * (glide(seconds, i * 0.15, 0.4) - glide(seconds, 1.3 + i * 0.1, 0.4))));
        reviewers.forEach(({ body, head }, i) => {
          body.position.y = 0.3 + 0.26 * amount * Math.abs(Math.sin(seconds * 6 + i));
          head.rotation.y = 0.9 * amount * Math.sin(seconds * 4 + i * 2);
        });
      },
    };
  }],
  /** A rocket on its pad. */
  'deploy-prod': [4.2, (g) => {
    add(g, cylinder(1.25, 1.4, 0.35, 36), M.steel, -0.2, 0.45, 0);
    add(g, box(0.35, 4.6, 0.35, 0.05), M.coral, 1.5, 2.5, -0.3);
    const holders = [1.8, 3.2].map((y) => add(g, box(1, 0.14, 0.2, 0.04), M.steel, 1, y, -0.2));
    const rocket = named('rocket', group(g, -0.2, 0.7, 0));
    add(rocket, cylinder(0.5, 0.58, 2.4, 32), M.bone, 0, 1.4, 0);
    add(rocket, new T.ConeGeometry(0.5, 1.1, 32), M.coral, 0, 3.15, 0);
    add(rocket, new T.TorusGeometry(0.2, 0.06, 10, 24), M.dark, 0, 2, 0.5);
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.094;
      add(rocket, box(0.1, 0.9, 0.6, 0.04), M.coral, Math.sin(angle) * 0.68, 0.55, Math.cos(angle) * 0.68).rotation.y = angle;
    }
    const flame = add(rocket, new T.ConeGeometry(0.36, 1.7, 20).rotateX(Math.PI).translate(0, -0.85, 0), new T.MeshBasicMaterial({ color: new T.Color(5, 2.1, 0.5) }), 0, 0.2, 0);
    flame.castShadow = false;
    flame.name = 'flame';
    const puffs = Array.from({ length: 12 }, () => named('puff', add(g, ball(0.4), new T.MeshStandardMaterial({ color: '#fff6e6', transparent: true }))));
    const steam = (t: number, thick: number) => puffs.forEach((p, i) => {
      const u = (t * 1.4 + i * 0.3) % 1;
      p.visible = thick > 0;
      p.position.set(-0.2 + Math.cos(i * 0.524) * (0.75 + 0.45 * u), 0.5 + 0.35 * u, Math.sin(i * 0.524) * (0.75 + 0.45 * u) * 0.8);
      p.scale.setScalar(0.35 + 0.3 * u);
      p.material.opacity = thick * 0.8 * (1 - u);
    });
    const show: Moves['show'] = ({ on, seconds, amount }) => {
      rocket.position.x = -0.2 + amount * 0.03 * Math.sin(seconds * 50);
      steam(seconds, on ? amount : 0);
    };
    const move: Move = (t, work, _scan, seconds) => {
      const { height, visible } = rocketLook(seconds);
      const up = height > 0;
      rocket.visible = visible;
      rocket.position.set(-0.2 + (work > 0.5 && !up ? Math.sin(t * 50) * 0.012 : 0), 0.7 + height, 0);
      // a new one is put on the pad
      rocket.scale.setScalar(!up && seconds !== null ? Math.min(1, 0.001 + Math.max(0, seconds - 7) / 1.2 + (seconds < 7 ? 1 : 0)) : 1);
      flame.visible = up || work > 0.6;
      flame.scale.y = (up ? 1.5 : 0.35) + 0.2 * Math.sin(t * 40);
      holders.forEach((h) => (h.scale.x = up ? 0.45 : 1));
      const spread = up ? Math.min(1, seconds! / 3) : 0;
      puffs.forEach((p, i) => {
        p.visible = up ? spread < 1 : work > 0.6;
        const far = up ? 0.8 + spread * 2.3 : 0.7 + 0.25 * ((t * 1.4 + i * 0.3) % 1);
        p.position.set(-0.2 + Math.cos(i * 0.524) * far, 0.5 + spread * 0.7, Math.sin(i * 0.524) * far * 0.8);
        p.scale.setScalar(up ? 0.7 + spread * 1.3 : 0.35);
        p.material.opacity = up ? 1 - spread : 0.65;
      });
    };
    return { move, show };
  }],
  /** A stamp. */
  'check-and-record': [3.6, (g) => {
    add(g, box(2.8, 1.7, 1.4, 0.12), M.bone, 0, 1.1, -0.1);
    add(g, box(0.5, 4, 0.5, 0.1), M.coral, 0, 2.3, -0.3);
    add(g, box(0.5, 0.5, 3, 0.1), M.coral, 0, 4.1, 1);
    const stamp = named('stamp', group(g, 0, 3.3, 2.15));
    add(stamp, cylinder(0.12, 0.12, 1.4, 14), M.steel, 0, 0.4, 0);
    add(stamp, box(1.1, 0.3, 1.1), M.dark, 0, -0.35, 0);
    return {
      move: (t, work) => void (stamp.position.y = 3.3 - work * 0.95 * Math.max(0, Math.sin(t * 4.2)) ** 3),
      show: ({ seconds, amount }) => void (stamp.position.y = 3.3 - amount * 1.2 * Math.max(0, Math.sin((seconds - 0.05) * TURN)) ** 2),
    };
  }],
}));
/** The general machine, for any other step: a cabinet with a round window and a wheel behind it. */
const GENERAL: Builder = [4, (g) => {
  add(g, box(3.4, 2.5, 1.6, 0.14), M.bone, 0, 1.5, 0);
  add(g, box(3.8, 0.35, 2, 0.1), M.coral, 0, 2.9, 0);
  add(g, cylinder(0.85, 0.85, 0.12, 36), M.dark, 0, 1.55, 0.8).rotation.x = Math.PI / 2;
  const wheel = named('wheel', group(g, 0, 1.55, 0.9));
  for (let i = 0; i < 3; i++) add(wheel, box(0.18, 1.45, 0.1, 0.04), M.steel).rotation.z = (i * Math.PI) / 3;
  add(wheel, cylinder(0.2, 0.2, 0.16, 20), M.coral).rotation.x = Math.PI / 2;
  return {
    move: (t, work) => void (wheel.rotation.z = -work * t * 2),
    show: ({ seconds, amount }) => void (wheel.rotation.z = -amount * glide(seconds, 0.1, 1.8) * TURN),
  };
}];

function roomOf(g: T.Group): T.Box3 {
  g.updateWorldMatrix(true, true);
  return new T.Box3().setFromObject(g, true);
}

function barrier(scene: T.Object3D, layout: Layout, place: Place): Machine {
  const p = layout.positionOf(place);
  const g = group(scene, p.x + (layout.isBack(place) ? 1.05 : -1.05), 0, p.z - 1.35);
  add(g, box(0.6, 1.5, 0.6, 0.1), M.bone, 0, 0.75, 0);
  const lamp = glow(AMBER);
  add(g, ball(0.34), lamp, 0, 1.85, 0).name = 'lamp';
  const arm = named('barrier-arm', group(g, 0, 1.3, 0.3));
  for (let i = 0; i < 6; i++) add(arm, box(0.17, 0.2, 0.42, 0.03), i % 2 ? M.bone : M.coral, 0, 0, 0.2 + i * 0.42);
  const light = new T.PointLight('#ffc040', 0, 8);
  light.position.set(0, 2.4, 0.8);
  g.add(light);
  let open = 1;
  const room = new T.Box3();
  for (const angle of [0, -1.3]) {
    arm.rotation.x = angle;
    room.union(roomOf(g));
  }
  const signal: Machine['signal'] = (look, _trouble, _busy, pulse, soft) => {
    open += ((look.barrierDown ? 0 : 1) - open) * soft;
    arm.rotation.x = -open * 1.3;
    lamp.emissiveIntensity = look.lamp ? 1.2 + 2.8 * pulse : 0.15;
    light.intensity = look.lamp ? 3 + 8 * pulse : 0;
  };
  // An approval: a blank sheet on a tray over the belt, and a stamp that leaves a round mark on it.
  const brought = new T.Group();
  add(brought, box(1.02, 0.06, 0.92, 0.02), M.steel, 0, 0.82, 1.35);
  add(brought, box(0.88, 0.03, 0.78, 0.01), PAPER, 0, 0.87, 1.35);
  const mark = named('mark', add(brought, new T.TorusGeometry(0.2, 0.04, 8, 32).rotateX(Math.PI / 2).scale(1, 0.4, 1), M.dark, 0, 0.89, 1.35));
  const [high, low] = [2.2, 0.98];
  const stamp = named('stamp', group(brought, 0, high, 1.35));
  add(stamp, cylinder(0.27, 0.27, 0.16), M.dark);
  add(stamp, cylinder(0.07, 0.11, 0.42, 14), M.steel, 0, 0.28, 0);
  add(stamp, ball(0.18), M.coral, 0, 0.56, 0);
  const show: Moves['show'] = ({ seconds }) => {
    stamp.position.y = high + (low - high) * (glide(seconds, 0, 0.55) - glide(seconds, 0.75, 0.5));
    mark.visible = seconds >= 0.55;
  };
  return withShow(scene, g, room, { move: () => {}, show, brought }, signal);
}

// @spec SCENE-002
export function buildMachine(scene: T.Object3D, layout: Layout, place: Place): Machine {
  if (layout.line.spot(place).barrier) return barrier(scene, layout, place);
  const [width, build] = BUILDERS.get(place) ?? GENERAL;
  const { g, signal } = base(scene, layout, place, width);
  const moves = build(g);
  moves.move(0, 0, 'off', null);
  return withShow(scene, g, roomOf(g), moves, signal);
}
