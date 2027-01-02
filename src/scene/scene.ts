// Draws what playback says. Decides nothing about runs.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { PLACE_NAMES } from '../board/words';
import { changedAt, type Floor } from '../playback/playback';
import { PLACES, type Place } from '../playback/stays';
import { CrateModel } from './crate';
import { buildLine } from './line';
import { along, crateLook, distanceFor, paceOf, personAt, personLook, placeLook, positionOf, Shows, thumbHeight, thumbLook, type Colors, type CrateLook } from './look';
import { buildMachine, type Machine } from './machines';
import { placeNames, type Name } from './names';
import { EYE, PersonModel, THUMB, ThumbModel } from './people';
import { pickAt, type Picked } from './pick';
import { Smooth, type Effect } from './smooth';
import type { View } from './view';

const BACKGROUND = '#0f4a50';
const FROM = new T.Vector3(-0.13, 0.74, 0.95).normalize();
/** The longest press, in pixels moved, that is still a click. */
const CLICK = 6;
/** Between a chosen step's machine and what stands around the free part of the screen, in pixels. */
const MARGIN = 10;
/** Above a chosen step's machine, where another place's name would still seem to be the machine's, in pixels. */
const ABOVE = 48;
/** What the camera looks at to show the whole line; and, where that does not fit, the part where it begins. */
const [LINE, BEGINNING] = [new T.Vector3(-1.5, 0.3, 0.6), new T.Vector3(-13, 0.3, -0.6)];
/** How near and how far the camera itself goes. */
const [NEAR, FAR] = [9, 92];

export interface Hooks {
  colors: Colors;
  reducedMotion: () => boolean;
  chooseRun(id: string): void;
  chooseStep(place: Place): void;
  cannotDraw(): void;
  /** Pixels at the edges that the board covers. */
  covered(): { top: number; bottom: number; left: number; right: number };
  /** Where the board's buttons and its hint lie over the picture, in pixels of the screen. */
  over(): { top: number; bottom: number; left: number; right: number }[];
  /** The viewer has turned the camera or moved it closer or away. Said again with each frame until the camera goes back. */
  cameraMoved(): void;
}
/** What the viewer has chosen: a run, a step or nothing. `choice` changes with each choice, also when it is the same again. */
export interface Chosen { run: string | null; step: Place | null; choice: number }
/** What the camera shows. */
type Shown = Omit<Chosen, 'choice'> & { choice: number | string };
/** During the guided walk the camera goes to each stop as to a step chosen when it begins. */
// @spec SCENE-039
const shownIn = (floor: Floor, chosen: Chosen): Shown => (floor.walk ? { run: null, step: floor.walk.stop?.place ?? null, choice: `stop ${floor.walk.stop?.number ?? 'none'}` } : chosen);
interface Free { width: number; height: number }
interface Label { element: HTMLElement; width: number; height: number }

/** The point on the floor that a place's name hangs from. */
function nameAt(place: Place): T.Vector3 {
  const { x, z } = positionOf(place);
  return new T.Vector3(x - (place === 'change-order' ? 0.5 : 0), 0.1, z + (place === 'build' || place === 'gate' ? 2.9 : 1.55));
}
const corners = ({ min, max }: T.Box3) => [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new T.Vector3(x, y, z))));

export class Scene {
  private readonly scene = new T.Scene();
  private readonly camera = new T.PerspectiveCamera(32, 1, 0.5, 250);
  private readonly orbit: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly sun = new T.DirectionalLight('#ffe2b8', 2.1);
  private readonly fog = new T.Fog(BACKGROUND, 55, 110);
  private readonly machines = new Map<Place, Machine>();
  private readonly work = new Map<Place, number>();
  private readonly shows = new Shows();
  private readonly crates = new Map<string, CrateModel>();
  private readonly people = new Map<Place, PersonModel>();
  private readonly thumbs = new Map<Place, ThumbModel>();
  private readonly labels = new Map<string, Label>();
  private readonly moveBelt: (time: number) => void;
  private readonly smooth = new Smooth();
  private lost = false;
  private frames = 0;
  private last: number | null = null;
  private time = 0;
  private pulse = 0;
  private size = { width: 1, height: 1 };

  /** Whether the viewer has turned the camera since the last choice; and whether they chose its distance. */
  private turned = false;
  private ownDistance = false;
  private chosen: Shown = { run: null, step: null, choice: 0 };
  private placed = false;
  /** How far the middle of the picture is from the middle of the screen, in pixels. */
  private readonly shift = new T.Vector2();

  constructor(private readonly root: HTMLElement, private readonly names: HTMLElement, private readonly hooks: Hooks, private readonly gl: T.WebGLRenderer) {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFSoftShadowMap;
    gl.toneMapping = T.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    root.append(gl.domElement);
    this.scene.background = new T.Color(BACKGROUND);
    this.scene.fog = this.fog;
    this.scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.35;
    this.scene.add(new T.HemisphereLight('#d9fbff', BACKGROUND, 0.75), this.sun);
    this.sun.position.set(-16, 26, 17);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -28, right: 28, top: 22, bottom: -22, near: 1, far: 80 });

    this.moveBelt = buildLine(this.scene);
    for (const p of PLACES) {
      this.machines.set(p, buildMachine(this.scene, p));
      const name = this.label(p, PLACE_NAMES[p], 'place');
      name.dataset['place'] = p;
      name.addEventListener('click', () => hooks.chooseStep(p));
    }

    this.composer = new EffectComposer(gl, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new T.Vector2(2, 2), 0.38, 0.45, 1.35));
    this.composer.addPass(new OutputPass());

    // @spec SCENE-031
    this.orbit = new OrbitControls(this.camera, gl.domElement);
    Object.assign(this.orbit, { enableDamping: !hooks.reducedMotion(), enablePan: false, maxPolarAngle: 1.35, minDistance: NEAR, maxDistance: 95 });
    this.listenForTurns(gl.domElement);
    gl.domElement.addEventListener('wheel', () => (this.ownDistance = true), { passive: true });
    gl.domElement.addEventListener('touchmove', (e) => (this.ownDistance ||= e.touches.length > 1), { passive: true });
    this.listenForClicks(gl.domElement);
    gl.domElement.addEventListener('webglcontextlost', () => this.stop());
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  /** The scene, or null when the browser cannot draw in 3D. */
  // @spec SCENE-043
  static start(root: HTMLElement, names: HTMLElement, hooks: Hooks): Scene | null {
    try {
      return new Scene(root, names, hooks, new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    } catch {
      root.replaceChildren();
      names.replaceChildren();
      root.hidden = names.hidden = true;
      hooks.cannotDraw();
      return null;
    }
  }
  private stop(): void {
    if (this.lost) return;
    this.lost = true;
    this.root.hidden = this.names.hidden = true;
    this.hooks.cannotDraw();
  }

  private label(id: string, text: string, kind: string): HTMLElement {
    const element = document.createElement('span');
    element.dataset['name'] = id;
    element.className = kind;
    element.textContent = text;
    this.names.append(element);
    this.labels.set(id, { element, width: element.offsetWidth, height: element.offsetHeight });
    return element;
  }

  private resize(): void {
    this.size = { width: innerWidth, height: innerHeight };
    const ratio = this.smooth.given.has('sharpness') ? 1 : Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2);
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(innerWidth, innerHeight);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    for (const l of this.labels.values()) Object.assign(l, { width: l.element.offsetWidth, height: l.element.offsetHeight });
  }
  private giveUp(effect: Effect): void {
    if (effect === 'sharpness') this.resize();
    if (effect === 'shadows') this.sun.castShadow = false;
  }

  /** The next frame after a pause does not count the pause. */
  // @spec SCENE-042
  paused(): void {
    this.last = null;
  }

  /** Out of sight while the flat floor is shown in its place. Its room stays, so that nothing has to be made anew. */
  // @spec SCENE-042
  rest(on: boolean): void {
    if (this.lost) return;
    this.root.style.visibility = on ? 'hidden' : '';
    this.names.hidden = on;
    this.paused();
  }

  draw(floor: Floor, chosen: Chosen, now: number): void {
    // The browser reports the loss only after it has happened.
    if (this.gl.getContext().isContextLost()) this.stop();
    if (this.lost) return;
    const passed = this.last === null ? 16 : now - this.last;
    this.last = now;
    // the first frames are slow because everything is being prepared
    if (this.frames++ > 10) {
      const effect = this.smooth.frame(passed);
      if (effect) this.giveUp(effect);
    }
    const calm = this.hooks.reducedMotion();
    const seconds = Math.min(0.25, passed / 1000);
    this.time += seconds * paceOf(floor);
    this.pulse += seconds;
    const soft = 1 - Math.exp(-seconds * 7);
    const pulse = calm ? 0.6 : 0.5 + 0.5 * Math.sin(this.pulse * 4.5);

    const looks = this.showCrates(floor, pulse, calm ? 1 : 1 - Math.exp(-seconds * 14));
    this.shows.update(chosen, floor, now, calm);
    for (const [place, machine] of this.machines) {
      const look = placeLook(place, floor);
      const work = (this.work.get(place) ?? 0) + ((look.moving ? 1 : 0) - (this.work.get(place) ?? 0)) * soft;
      this.work.set(place, work);
      machine.move(this.time, work, look.scan, floor.rocket, this.shows.of(place));
      const here = floor.crates.flatMap((c) => (c.where.kind === 'at' && c.where.place === place ? [c.where.state] : []));
      machine.signal(look, here.includes('stopped') || here.includes('failed'), here.length > 0, pulse, calm ? 1 : soft);
    }
    this.moveBelt(this.time);
    this.showPeople(floor, calm ? 1 : soft, calm);
    this.moveCamera(floor, shownIn(floor, chosen), calm ? 1 : soft, seconds);
    this.showThumbs(floor, calm);
    if (this.smooth.given.has('glow')) this.gl.render(this.scene, this.camera);
    else this.composer.render();
    this.showNames(floor, looks);
  }

  /** A figure is made when its place first needs one. */
  // @spec SCENE-009, SCENE-018, SCENE-023
  private showPeople(floor: Floor, soft: number, calm: boolean): void {
    for (const place of PLACES) {
      const look = personLook(place, floor);
      let person = this.people.get(place);
      if (!person && look !== 'none') {
        person = new PersonModel();
        const { x, y, z } = personAt(place);
        person.group.position.set(x, y, z);
        this.people.set(place, person);
        this.scene.add(person.group);
      }
      person?.show(look, this.pulse, soft, calm);
      const label = this.labels.get(place)!;
      const always = floor.people.includes(place);
      if (label.element.classList.contains('human') === always) continue;
      label.element.classList.toggle('human', always);
      Object.assign(label, { width: label.element.offsetWidth, height: label.element.offsetHeight });
    }
  }
  /** After the camera has moved, because they face it. */
  // @spec SCENE-019, SCENE-025
  private showThumbs(floor: Floor, calm: boolean): void {
    for (const t of floor.thumbs) {
      if (this.thumbs.has(t.place)) continue;
      const model = new ThumbModel();
      this.thumbs.set(t.place, model);
      this.scene.add(model.group);
    }
    for (const [place, model] of this.thumbs) {
      const thumb = floor.thumbs.find((t) => t.place === place) ?? null;
      if (!thumb) {
        model.show(null, calm);
        continue;
      }
      const { x, z } = positionOf(place);
      const at = new T.Vector3(x, thumbLook(thumb.seconds, calm).height, z);
      const up = new T.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
      const depth = at.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new T.Vector3()));
      /** What a pixel measures at that distance. */
      const pixel = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * depth) / this.size.height;
      const { top, bottom } = this.hooks.covered();
      const height = thumbHeight(this.size.height - top - bottom, pixel, (this.size.width * THUMB.height) / THUMB.width);
      if (!height) {
        model.show(null, calm);
        continue;
      }
      at.addScaledVector(up, height / 2);
      const belt = this.onScreen(new T.Vector3(x, 1, z));
      if (belt.front && belt.x >= 0 && belt.x <= this.size.width && belt.y >= top && belt.y <= this.size.height - bottom) {
        // Its place is in view, so all of it is.
        const { x: middle, y } = this.onScreen(at);
        const high = height / pixel;
        /** Half its size and a little room beside it, as far as there is any. */
        const half = (size: number, room: number) => size / 2 + Math.min(6, (room - size) / 2);
        const [w, h] = [half((high * THUMB.width) / THUMB.height, this.size.width), half(high, this.size.height - top - bottom)];
        const right = new T.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
        at.addScaledVector(right, (Math.min(Math.max(middle, w), this.size.width - w) - middle) * pixel);
        at.addScaledVector(up, (y - Math.min(Math.max(y, top + h), this.size.height - bottom - h)) * pixel);
      }
      model.show(thumb, calm, height / THUMB.height);
      model.group.position.copy(at);
      model.group.quaternion.copy(this.camera.quaternion);
      model.group.updateMatrixWorld();
    }
  }

  /** The room a thumbs up, or its eye, takes on the screen. */
  private roomOf(model: ThumbModel, part = { x: 0, y: 0, ...THUMB }): { left: number; right: number; top: number; bottom: number } {
    const corners = [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((y) => this.onScreen(new T.Vector3(part.x + x * part.width, part.y + y * part.height, 0).applyMatrix4(model.group.matrixWorld))));
    const [xs, ys] = [corners.map((c) => c.x), corners.map((c) => c.y)];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }

  private showCrates(floor: Floor, pulse: number, near: number): Map<string, CrateLook> {
    const looks = new Map<string, CrateLook>();
    for (const crate of floor.crates) {
      const { run } = crate;
      const look = crateLook(crate, { color: this.hooks.colors.of(run.project), reducedMotion: this.hooks.reducedMotion() });
      looks.set(run.id, look);
      let model = this.crates.get(run.id);
      const at = new T.Vector3(look.at.x, look.at.y, look.at.z);
      if (!model) {
        model = new CrateModel(run, look.color);
        model.group.position.copy(at);
        this.crates.set(run.id, model);
        this.scene.add(model.group);
        this.label(run.id, run.ticket, 'crate');
      }
      // Evens out steps, such as moving up in a queue; a jump in a replay is not a movement.
      if (model.group.position.distanceTo(at) > 9) model.group.position.copy(at);
      else model.group.position.lerp(at, near);
      model.show(look, pulse, this.pulse);
    }
    for (const [id, model] of this.crates) {
      if (looks.has(id)) continue;
      model.drop();
      this.crates.delete(id);
      this.labels.get(id)!.element.remove();
      this.labels.delete(id);
    }
    return looks;
  }

  // @spec SCENE-030, SCENE-032, SCENE-033, SCENE-034, SCENE-036, SCENE-037, SCENE-038, SCENE-058
  private moveCamera(floor: Floor, chosen: Shown, soft: number, seconds: number): void {
    if (this.turned || this.ownDistance) this.hooks.cameraMoved();
    if (chosen.choice !== this.chosen.choice) this.turned = this.ownDistance = false;
    this.chosen = chosen;
    const { width, height } = this.size;
    const tall = width <= height;
    const crate = chosen.run ? this.crates.get(chosen.run) : undefined;
    const target = this.orbit.target;
    const step = this.placed ? soft : 1;
    const close = (a: T.Vector3, b: T.Vector3, by: number) => (a.distanceTo(b) < 0.004 ? a.copy(b) : a.lerp(b, by));
    const { top, bottom, left, right } = this.hooks.covered();
    const free = { width: Math.max(1, width - left - right), height: Math.max(1, height - top - bottom) };
    if (chosen.step) {
      const to = this.middleOf(chosen.step, free);
      const offset = this.camera.position.clone().sub(target);
      close(target, to, step);
      const d = offset.length();
      if (!this.turned) offset.divideScalar(d).lerp(FROM, step).setLength(d);
      if (!this.ownDistance) {
        const wanted = this.fit(chosen.step, to, this.turned ? offset.clone().normalize() : FROM, free).distance;
        offset.setLength(Math.abs(d - wanted) < 0.01 ? wanted : d + (wanted - d) * step);
      }
      this.camera.position.copy(target).add(offset);
    } else if (crate) {
      const offset = this.camera.position.clone().sub(target);
      close(target, crate.group.position, step);
      if (!this.ownDistance) {
        const wanted = tall ? 32 : 21;
        const d = offset.length();
        offset.setLength(Math.abs(d - wanted) < 0.01 ? wanted : d + (wanted - d) * step * 0.6);
      }
      this.camera.position.copy(target).add(offset);
    } else if (chosen.run || !(this.turned || this.ownDistance)) {
      const half = Math.tan((this.camera.fov * Math.PI) / 360);
      const latest = tall ? this.latest(floor) : undefined;
      const to = latest ? new T.Vector3(latest.x, 0.3, latest.z) : tall ? BEGINNING : LINE;
      const far = tall ? 40 : Math.min(FAR, (height / half) * Math.max(22.5 / free.width, 9.5 / free.height));
      close(target, to, step);
      close(this.camera.position, FROM.clone().multiplyScalar(far).add(to), step);
    }
    this.placed = true;
    // Coasts as long after a drag on a slow machine as on a fast one.
    this.orbit.dampingFactor = 1 - Math.exp(-seconds * 3.2);
    // The middle of the picture is the middle of what the board leaves free.
    const shift = new T.Vector2((right - left) / 2, (bottom - top) / 2);
    if (this.shift.distanceTo(shift) < 0.5) this.shift.copy(shift);
    else this.shift.lerp(shift, step);
    this.camera.setViewOffset(width, height, this.shift.x, this.shift.y, width, height);
    this.orbit.update();
    const d = this.camera.position.distanceTo(target);
    this.fog.near = d + 18;
    this.fog.far = d + 75;
  }
  /** How far from `to` the camera must stand, looking from `from`, to show all of a step and its name; and by how much, seen from there, they are above the middle. */
  // @spec SCENE-037
  private fit(place: Place, to: T.Vector3, from: T.Vector3, free: Free): { distance: number; above: number } {
    const right = new T.Vector3(0, 1, 0).cross(from).normalize();
    const up = from.clone().cross(right);
    const seen = (p: T.Vector3) => ((v) => ({ x: v.dot(right), y: v.dot(up), z: v.dot(from) }))(p.sub(to));
    const machine = corners(this.machines.get(place)!.room).map(seen);
    const hook = seen(nameAt(place));
    const { width, height } = this.labels.get(place)!;
    const screen = { height: this.size.height, fov: this.camera.fov };
    const inner = { width: free.width - 2 * MARGIN, height: free.height - 2 * MARGIN };
    // the name hangs from its point, so its size counts on the screen, not on the floor
    const all = Math.max(distanceFor(machine, inner, screen), distanceFor([hook], { width: inner.width - width, height: inner.height - 2 * height }, screen));
    const distance = Math.min(FAR, Math.max(NEAR, all));
    const perPixel = (2 * Math.tan((screen.fov * Math.PI) / 360)) / screen.height;
    const top = Math.max(...machine.map((p) => p.y / (distance - p.z)));
    const bottom = Math.min(...machine.map((p) => p.y / (distance - p.z)), hook.y / (distance - hook.z) - height * perPixel);
    return { distance, above: ((top + bottom) / 2) * distance };
  }
  /** The point the camera looks at for a step: from the front, the machine and its name are as far from the upper as from the lower edge. */
  private middleOf(place: Place, free: Free): T.Vector3 {
    const to = this.machines.get(place)!.room.getCenter(new T.Vector3());
    const up = FROM.clone().cross(new T.Vector3(0, 1, 0).cross(FROM).normalize());
    for (let i = 0; i < 4; i++) to.addScaledVector(up, this.fit(place, to, FROM, free).above);
    return to;
  }
  /** Where the crate is that a tall screen shows: the replayed one, the guided walk's, or the one whose run changed last. */
  private latest(floor: Floor): T.Vector3 | undefined {
    const told = floor.walk ? floor.walk.run.id : floor.replay?.playing;
    const shown = told !== undefined ? floor.crates.filter((c) => c.run.id === told) : [...floor.crates].sort((a, b) => changedAt(b.run) - changedAt(a.run));
    return shown[0] && this.crates.get(shown[0].run.id)?.group.position;
  }

  private onScreen(at: T.Vector3): { x: number; y: number; front: boolean } {
    const p = at.clone().project(this.camera);
    return { x: ((p.x + 1) / 2) * this.size.width, y: ((1 - p.y) / 2) * this.size.height, front: p.z < 1 };
  }

  /** What a step's machine or barrier takes of the screen. */
  private boxOf(place: Place): { left: number; right: number; top: number; bottom: number } {
    const at = corners(this.machines.get(place)!.room).map((p) => this.onScreen(p));
    const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }
  /** Whether a place's name would stand on or just above the chosen machine, as if it were that machine's. */
  private wouldLabel(place: Place, box: { left: number; right: number; top: number; bottom: number }): boolean {
    const { x, y } = this.onScreen(nameAt(place));
    const { width, height } = this.labels.get(place)!;
    return x + width / 2 > box.left && x - width / 2 < box.right && y + height > box.top - ABOVE && y < box.bottom;
  }

  // @spec SCENE-020, SCENE-022
  private showNames(floor: Floor, looks: Map<string, CrateLook>): void {
    const { top, bottom } = this.hooks.covered();
    const names: Name[] = [];
    const add = (id: string, kind: Name['kind'], at: T.Vector3, above: boolean) => {
      const { width, height } = this.labels.get(id)!;
      const p = this.onScreen(at);
      if (p.front) names.push({ id, kind, x: Math.round(p.x - width / 2), y: Math.round(p.y - (above ? height : 0) - top), width, height });
    };
    // the chosen step is shown with its name, so that name has its room before the others
    const { step } = this.chosen;
    if (step) add(step, 'crate', nameAt(step), false);
    const own = step && this.boxOf(step);
    for (const c of floor.crates) {
      const look = looks.get(c.run.id)!;
      if (c.where.kind === 'shelf' || !look.visible) continue;
      add(c.run.id, 'crate', this.crates.get(c.run.id)!.group.position.clone().add(new T.Vector3(0, look.asks ? 2.1 : 1, 0)), true);
      this.labels.get(c.run.id)!.element.className = `crate ${look.glow}`;
    }
    // Where a person always is comes first, so that its name stays when another with an equal claim wants the room.
    const human = (p: Place) => floor.people.includes(p);
    for (const p of [...PLACES.filter(human), ...PLACES.filter((x) => !human(x))]) {
      if (p === step || (own && this.wouldLabel(p, own))) continue;
      const busy = floor.crates.some((c) => c.where.kind === 'at' && c.where.place === p);
      add(p, busy ? 'busy-place' : 'place', nameAt(p), false);
    }
    // A place's name does not stand in front of a thumbs up, nor a crate's in front of its eye.
    // @spec SCENE-024
    const thumbs = [...this.thumbs.values()].filter((t) => t.thumb);
    const [hands, eyes] = [thumbs.map((t) => this.roomOf(t)), thumbs.map((t) => this.roomOf(t, EYE))];
    // Nor does any name but the chosen step's stand under a button or the hint.
    // @spec SCENE-022
    const over = this.hooks.over();
    const free = names.filter((n) => [...(n.id === step ? [] : over), ...(this.crates.has(n.id) ? eyes : hands)].every((t) => n.x >= t.right || n.x + n.width <= t.left || n.y + top >= t.bottom || n.y + top + n.height <= t.top));
    const placed = placeNames(free, { width: this.size.width, height: this.size.height - top - bottom });
    const at = new Map(names.map((n) => [n.id, n]));
    for (const [id, { element }] of this.labels) {
      const shown = placed.has(id);
      element.style.visibility = shown ? 'visible' : 'hidden';
      if (shown) element.style.transform = `translate(${at.get(id)!.x}px, ${at.get(id)!.y + top}px)`;
    }
  }

  /** A press that stays in place, as for a click, does not turn the camera. */
  // @spec SCENE-034, SCENE-037
  private listenForTurns(canvas: HTMLCanvasElement): void {
    const held = new Map<number, { x: number; y: number }>();
    canvas.addEventListener('pointerdown', (e) => held.set(e.pointerId, { x: e.clientX, y: e.clientY }));
    canvas.addEventListener('pointermove', (e) => {
      const from = held.get(e.pointerId);
      if (!from || held.size > 1 || Math.hypot(e.clientX - from.x, e.clientY - from.y) <= CLICK) return;
      // the middle button of a mouse moves the camera closer or away
      if (e.buttons === 4) this.ownDistance = true;
      else this.turned = true;
    });
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, (e) => held.delete(e.pointerId));
  }

  // @spec SCENE-035, SCENE-057
  private listenForClicks(canvas: HTMLCanvasElement): void {
    const ray = new T.Raycaster();
    const picked = (e: PointerEvent): Picked => {
      ray.setFromCamera(new T.Vector2((e.clientX / this.size.width) * 2 - 1, 1 - (e.clientY / this.size.height) * 2), this.camera);
      return pickAt(ray, new Map([...this.crates].map(([run, c]) => [run, c.group])), this.machines);
    };
    let down: { x: number; y: number } | null = null;
    canvas.addEventListener('pointerdown', (e) => (down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY } : null));
    canvas.addEventListener('pointermove', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > CLICK) down = null;
      if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = picked(e) ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerup', (e) => {
      const at = down && picked(e);
      down = null;
      if (!at) return;
      if ('run' in at) this.hooks.chooseRun(at.run);
      else this.hooks.chooseStep(at.place);
    });
  }

  /** For the browser tests. */
  view(): View {
    const round = ({ x, y, z }: T.Vector3) => ({ x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) });
    const screen = (v: T.Vector3) => {
      const { x, y } = this.onScreen(v);
      return { x, y };
    };
    const thumbs = [...this.thumbs].flatMap(([place, model]) => (model.thumb ? [[place, { reviewed: model.thumb.reviewed, size: model.grown, ...this.roomOf(model), eye: this.roomOf(model, EYE) }] as const] : []));
    return {
      show: this.shows.at,
      chosenStep: this.chosen.step && this.boxOf(this.chosen.step),
      people: Object.fromEntries([...this.people].flatMap(([p, { look }]) => (look === 'none' ? [] : [[p, look] as const]))),
      thumbs: Object.fromEntries(thumbs),
      places: Object.fromEntries([...this.machines.keys()].map((p) => [p, screen(new T.Vector3().copy(positionOf(p)))])),
      crates: Object.fromEntries([...this.crates].map(([id, c]) => [id, { ...screen(c.group.position), texts: c.texts }])),
      start: { belt: screen(new T.Vector3().copy(along(0))), machine: this.boxOf('intake') },
      camera: round(this.camera.position), target: round(this.orbit.target), frames: this.frames,
    };
  }
}
