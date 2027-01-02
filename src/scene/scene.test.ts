import { describe, expect, it } from 'vitest';
import { describedAs, DESCRIBED, feed, LINE, LONGER, ms, PLACES, placesFrom, reached, run, shipped, SHORTER } from '../testing/runs';
import { isFree, Playback, type Crate, type Floor, type Where } from '../playback/playback';
import type { Place, Places } from '../playback/places';
import { AMBER, atTheBack, Colors, crateLook, distanceFor, Layout, paceOf, personLook, placeLook, RED, rocketLook, Shows, STILL, thumbHeight, thumbLook, type ShowLook } from './look';
import { buildLine } from './line';
import { buildMachine as build } from './machines';
import { PersonModel, ThumbModel } from './people';
import { pickAt } from './pick';
import * as T from 'three';
import { Scene as Stage } from 'three';
import { placeNames, type Name } from './names';
import { EFFECTS, Smooth } from './smooth';

const layout = new Layout(LINE);
const positionOf = (place: Place) => layout.positionOf(place);
const buildMachine = (stage: T.Object3D, place: Place) => build(stage, layout, place);
const crate = (where: Where, over = {}): Crate => ({ run: run(over), where, arrived: true });
const at = (place: Place, state: 'working' | 'waiting' | 'asking' | 'stopped' | 'failed' = 'working', queue = 0): Where => ({ kind: 'at', place, state, queue });
const way = (from: Place, to: Place, progress: number, back = false, afterFailure = false): Where => ({ kind: 'way', from, to, progress, back, afterFailure });
const floor = (crates: Crate[], current = true): Floor => ({ line: LINE, mode: 'live', chosenByViewer: false, current, until: 0, openRuns: crates.length, crates, rocket: null, people: [], needed: [], thumbs: [], replay: null, walk: null });
const look = (where: Where, over = {}, reducedMotion = false) => crateLook(crate(where, over), { layout, color: '#3388aa', reducedMotion });

describe('the line', () => {
  // @spec SCENE-001
  it('runs to the right at the back and to the left at the front', () => {
    const back = PLACES.slice(0, 5).map(positionOf);
    const front = PLACES.slice(5).map(positionOf);
    for (const row of [back, front]) expect(new Set(row.map((p) => p.z)).size).toBe(1);
    expect(front[0]!.z).toBeGreaterThan(back[0]!.z);
    for (let i = 1; i < 5; i++) {
      expect(back[i]!.x).toBeGreaterThan(back[i - 1]!.x);
      expect(front[i]!.x).toBeLessThan(front[i - 1]!.x);
    }
  });
  // @spec SCENE-001
  it('has the ten places of today where the design has them', () => {
    const x = [-13, -7, -2.4, 3, 9.5, 9.5, 3.5, -2, -7.5, -14];
    PLACES.forEach((p, i) => {
      expect(positionOf(p).x).toBeCloseTo(x[i]!, 2);
      expect(positionOf(p).z).toBeCloseTo(i < 5 ? -5 : 5, 2);
    });
    expect([layout.shelf, layout.edge, layout.ends.back, layout.ends.front].map((n) => +n.toFixed(2))).toEqual([-20.7, -24.5, -17, -20.5]);
  });
  /** A line of so many places, with a gate at one of them that goes back to another, and approvals in between. */
  const made = (n: number, gate = -1, back = gate - 1, approvals = 0): Places => {
    const steps = Array.from({ length: n - approvals }, (_, i) => ({ id: `s${i}`, name: `S${i}`, description: 'x', approval: i < approvals ? { name: 'x', description: 'x' } : null, gate: i === gate, backTo: `s${back}` }));
    return placesFrom({ steps });
  };
  // @spec SCENE-001
  it('has room for every place on a line of any length', () => {
    const gaps = (l: Layout) => l.line.all.slice(1).map((p, i) => Math.hypot(l.positionOf(p).x - l.positionOf(l.line.all[i]!).x, l.positionOf(p).z - l.positionOf(l.line.all[i]!).z));
    const least = Math.min(...gaps(layout));
    for (let n = 1; n <= 20; n++)
      for (const approvals of [0, Math.floor(n / 3)]) {
        const line = made(n, -1, -2, approvals);
        const l = new Layout(line);
        expect([n, line.all.length]).toEqual([n, n]);
        for (const gap of gaps(l)) expect(gap).toBeGreaterThanOrEqual(least - 1e-9);
        const rows = [line.all.filter((p) => l.isBack(p)), line.all.filter((p) => !l.isBack(p))];
        expect([n, rows[0]!.length]).toEqual([n, Math.ceil(n / 2)]);
        // the belt goes past all of them, and the shelf stands beyond its end
        for (const p of line.all) expect(l.stop(p)).toBeGreaterThan(0);
        expect(l.stop(line.all.at(-1)!)).toBeLessThan(l.belt);
        for (const p of line.all) expect(l.positionOf(p).x - l.shelf).toBeGreaterThan(5);
        expect(l.along(l.belt).x).toBeCloseTo(l.ends.front, 5);
      }
  });
  // @spec SCENE-001, SCENE-006
  it('keeps a gate and the step it goes back to in one row where one place more or fewer does it', () => {
    expect([atTheBack(LINE), atTheBack(placesFrom(LONGER)), atTheBack(placesFrom(SHORTER))]).toEqual([5, 8, 5]);
    // between the fifth and the sixth of ten: the gate comes along to the back
    expect(atTheBack(made(10, 5))).toBe(6);
    // two places lie between them, and one more at the back is not enough, but one fewer is
    expect(atTheBack(made(10, 6, 4))).toBe(4);
    // nothing brings them together, so half it is, and there is no rail
    const apart = made(10, 8, 1);
    expect([atTheBack(apart), new Layout(apart).rail]).toEqual([5, null]);
    expect(layout.rail).toEqual({ from: 'gate', to: 'build' });
    expect(new Layout(made(6)).rail).toBeNull();
  });
  // @spec SCENE-006
  it('carries a crate back along the rail where there is one, and over the line otherwise', () => {
    const [line, apart] = [made(10, 3, 1), made(10, 8, 1)];
    const at = (l: Places, from: string, to: string) => crateLook(crate(way(from, to, 0.5, true)), { layout: new Layout(l), color: '', reducedMotion: false }).at;
    const belt = new Layout(line).positionOf('s0');
    expect(at(line, 's3', 's1').y).toBeCloseTo(belt.y);
    expect(at(line, 's3', 's1').z).toBeGreaterThan(belt.z + 1);
    for (const where of [at(line, 's3', 's0'), at(line, 's5', 's3'), at(apart, 's8', 's1')]) expect(where.y).toBeGreaterThan(belt.y + 3);
  });
  // @spec SCENE-002, SCENE-060
  it('is built whole for any line', () => {
    for (const factory of [LONGER, SHORTER, describedAs('news'), describedAs('a', 'b')]) {
      const stage = new Stage();
      const l = new Layout(placesFrom(factory));
      buildLine(stage, l)(1);
      for (const place of l.line.all) build(stage, l, place);
      const names: string[] = [];
      stage.traverse((o) => names.push(o.name));
      expect(names.filter((n) => n === 'barrier-arm')).toHaveLength(l.line.spots.filter((x) => x.barrier).length);
    }
  });
  // @spec SCENE-003
  it('moves only machines at work', () => {
    const f = floor([crate(at('build')), crate(way('gate', 'deploy-dev', 0.5)), crate(at('deploy-prod', 'stopped')), crate(at('preview', 'asking'))]);
    expect(PLACES.filter((p) => placeLook(p, f).moving)).toEqual(['build']);
    expect(PLACES.filter((p) => placeLook(p, { ...f, current: false }).moving)).toEqual([]);
  });
  // Pins playback § Places and § Live: the floor here is playback's own.
  // @spec SCENE-003, SCENE-004
  it('agrees with playback', () => {
    const p = new Playback({ reducedMotion: false });
    p.update(feed([reached('gate', { id: 'a' }), reached('preview', { id: 'b', status: 'waiting-approval' })], ms(99)), ms(99));
    const f = p.floor(ms(99));
    expect(PLACES.filter((x) => placeLook(x, f).moving)).toEqual(['gate']);
    expect(PLACES.filter((x) => placeLook(x, f).barrierDown)).toEqual(['behavior-barrier']);
  });
  // Pins playback § The guided walk and § Replay: the floors are playback's own.
  // @spec SCENE-003, SCENE-039
  it('lets the machines stand still while a walk or a replay is paused or the floor is not current', () => {
    const p = new Playback({ reducedMotion: false });
    p.update(feed([shipped('a', 80)], ms(999)), ms(999));
    expect(paceOf(p.floor(ms(999)))).toBe(1);
    p.speed(4, ms(999));
    expect(paceOf(p.floor(ms(999)))).toBe(2);
    p.pause(ms(999));
    expect(paceOf(p.floor(ms(999)))).toBe(0);
    p.startWalk(ms(999));
    expect(paceOf(p.floor(ms(999) + 3000))).toBe(1);
    p.pauseWalk(ms(999) + 3000);
    expect(paceOf(p.floor(ms(999) + 4000))).toBe(0);
    expect([true, false].map((current) => paceOf(floor([], current)))).toEqual([1, 0]);
  });
  // @spec SCENE-004
  it('lowers and lights a barrier while a crate waits there', () => {
    const f = floor([crate(at('intent-barrier', 'waiting'))]);
    expect(placeLook('intent-barrier', f)).toMatchObject({ barrierDown: true, lamp: true });
    expect(placeLook('behavior-barrier', f)).toMatchObject({ barrierDown: false, lamp: false });
  });
  // @spec SCENE-005
  it('scans red when the gate fails', () => {
    expect(placeLook('gate', floor([crate(at('gate', 'failed'))])).scan).toBe('fail');
    expect(placeLook('gate', floor([crate(at('gate'))])).scan).toBe('pass');
    expect(placeLook('gate', floor([])).scan).toBe('off');
  });
  // @spec SCENE-007
  it('sends the rocket up and has one back within ten seconds', () => {
    expect(rocketLook(null)).toEqual({ height: 0, visible: true });
    expect(rocketLook(2).height).toBeGreaterThan(rocketLook(1).height);
    expect(rocketLook(1).height).toBeGreaterThan(0);
    expect(rocketLook(10)).toEqual({ height: 0, visible: true });
  });
});

describe('people', () => {
  // Pins playback § Places: the floor here is playback's own.
  // @spec SCENE-009, SCENE-018
  it('stand where one always is or is needed, with a hand up only when needed', () => {
    const p = new Playback({ reducedMotion: false });
    p.update(feed([reached('gate', { id: 'a', status: 'waiting-answer' }), reached('preview', { id: 'b', status: 'waiting-approval' })], ms(99), { line: DESCRIBED }), ms(99));
    const f = p.floor(ms(99));
    expect(Object.fromEntries(PLACES.map((x) => [x, personLook(x, f)]).filter(([, l]) => l !== 'none'))).toEqual({ 'intent-barrier': 'calm', gate: 'calls', 'behavior-barrier': 'calls' });
  });
  const inside = (place: Place) => {
    const names: string[] = [];
    const stage = new Stage();
    buildMachine(stage, place);
    stage.traverse((o) => o.name && names.push(o.name));
    return names;
  };
  // @spec SCENE-009
  it('are the only ones with a human form: the reviewers are robots', () => {
    for (const part of ['robot', 'wheel', 'antenna', 'visor']) expect(inside('preview').filter((n) => n === part).length).toBeGreaterThanOrEqual(3);
    for (const place of PLACES) expect(inside(place)).not.toContain('person');
  });
  // @spec SCENE-018, SCENE-036
  it('raise a hand and wave it, or hold it still with less motion', () => {
    const person = new PersonModel();
    const arm = (time: number, look: 'calm' | 'calls', calm = false) => {
      person.show(look, time, 1, calm);
      return person.arm.rotation.z;
    };
    const down = arm(0, 'calm');
    expect(arm(0.4, 'calm')).toBe(down);
    const waves = [0, 0.1, 0.2, 0.3].map((t) => arm(t, 'calls'));
    expect(new Set(waves).size).toBeGreaterThan(1);
    for (const w of waves) expect(Math.abs(w - down)).toBeGreaterThan(1.5);
    expect(new Set([0, 0.1, 0.2, 0.3].map((t) => arm(t, 'calls', true))).size).toBe(1);
    person.show('none', 0, 1, false);
    expect(person.group.visible).toBe(false);
  });
  // @spec SCENE-019
  it('give a thumbs up with an open eye, a closed one or none', () => {
    const thumb = new ThumbModel();
    const eyes = ([true, false, null] as const).map((reviewed) => {
      thumb.show({ place: 'intent-barrier', reviewed, seconds: 2, run: 'a', given: '2026-12-01T12:00:00.000Z', waited: true }, false);
      return [thumb.open.visible, thumb.closed.visible];
    });
    expect(eyes).toEqual([[true, false], [false, true], [false, false]]);
    expect(thumb.group.visible).toBe(true);
    thumb.show(null, false);
    expect(thumb.group.visible).toBe(false);
  });
  // @spec SCENE-025, SCENE-026
  it('make the thumb as high as the free part of the picture allows', () => {
    const pixel = 0.02;
    expect(thumbHeight(450, pixel) / pixel).toBeGreaterThan(90);
    expect(thumbHeight(450, pixel) / pixel).toBeLessThan(150);
    expect(thumbHeight(450, 0.008)).toBeGreaterThanOrEqual(2 * 1.3);
    expect(thumbHeight(70, 0.02) / 0.02).toBeCloseTo(70);
    expect(thumbHeight(60, pixel)).toBeGreaterThan(0);
    expect(thumbHeight(59, pixel)).toBe(0);
    // no higher than its width lets it be, however near the camera is
    expect(thumbHeight(450, 0.005, 300) / 0.005).toBeCloseTo(300);
  });
  // @spec SCENE-019, SCENE-036
  it('let the thumb rise and go, or stand still with less motion', () => {
    expect(thumbLook(0, false).scale).toBeLessThan(0.2);
    expect(thumbLook(2, false).scale).toBeCloseTo(1, 1);
    expect(thumbLook(3.99, false).scale).toBeLessThan(0.2);
    expect(thumbLook(0.2, false).height).toBeLessThan(thumbLook(2, false).height);
    for (const s of [0, 2, 3.99]) expect(thumbLook(s, true)).toEqual({ scale: 1, height: thumbLook(2, true).height });
  });
});

describe('crates', () => {
  // @spec SCENE-006
  it('go back by rail from the gate and through the air from elsewhere', () => {
    const start = look(at('gate')).at;
    const heights = (from: Place, to: Place) => [0.25, 0.5, 0.75].map((p) => look(way(from, to, p, true)).at.y - start.y);
    expect(Math.max(...heights('preview', 'build'))).toBeGreaterThan(3);
    for (const h of heights('gate', 'build')) expect(h).toBeLessThan(1.5);
    // beside the belt, not on it
    expect(look(way('gate', 'build', 0.5, true)).at.z).not.toBeCloseTo(start.z, 1);
    expect(look(way('build', 'gate', 0.5)).at.z).toBeCloseTo(start.z, 1);
  });
  it('start and end each way where they stand', () => {
    for (const [from, to, back] of [['build', 'gate', false], ['gate', 'deploy-dev', false], ['gate', 'build', true], ['preview', 'change-order', true]] as const) {
      for (const [progress, place] of [[0, from], [1, to]] as const) {
        const [a, b] = [look(way(from, to, progress, back)).at, look(at(place)).at];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.05);
      }
    }
  });
  it('do not stand in each other', () => {
    const [a, b] = [look(at('gate', 'working', 0)).at, look(at('gate', 'working', 1)).at];
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(1);
  });
  // @spec SCENE-008
  it('are lifted out of sight when they leave the line', () => {
    const up = (progress: number) => look({ kind: 'leaving', from: 'build', progress });
    expect(up(0.5).at.y).toBeGreaterThan(up(0.1).at.y);
    expect(up(0.5).visible).toBe(true);
    expect(up(1).visible).toBe(false);
  });
  // @spec SCENE-014, SCENE-017
  it.each([['working', 'none'], ['waiting', 'amber'], ['asking', 'amber'], ['stopped', 'red'], ['failed', 'red']] as const)('%s glows %s', (state, glow) => {
    expect(look(at('gate', state))).toMatchObject({ glow, asks: state === 'asking' });
  });
  // @spec SCENE-014
  it('glow red on the way back only after a failure', () => {
    expect(look(way('gate', 'build', 0.5, true, true)).glow).toBe('red');
    expect(look(way('preview', 'build', 0.5, true, false)).glow).toBe('none');
  });
  // @spec SCENE-015
  it('carry bands in a must-stop run, wherever they are', () => {
    for (const where of [at('gate'), way('build', 'gate', 0.5), { kind: 'shelf', slot: 3 } as const]) {
      expect(look(where, { mustStop: true }).bands).toBe(true);
      expect(look(where).bands).toBe(false);
    }
  });
  // @spec SCENE-016
  it('shake when stopped, unless less motion is asked for', () => {
    expect(look(at('gate', 'stopped')).shakes).toBe(true);
    expect(look(at('gate', 'stopped'), {}, true).shakes).toBe(false);
    expect(look(at('gate')).shakes).toBe(false);
  });
});

describe('colors', () => {
  const hue = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    return d === 0 ? 0 : (60 * (max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 360) % 360;
  };
  const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  // @spec SCENE-011, SCENE-012, SCENE-013
  it('differ for eight projects, stay the same, and are no signal', () => {
    const colors = new Colors();
    const projects = Array.from({ length: 8 }, (_, i) => `project-${i}`);
    const given = projects.map((p) => colors.of(p));
    expect(new Set(given).size).toBe(8);
    for (let i = 0; i < 12; i++) colors.of(`more-${i}`);
    expect(projects.map((p) => colors.of(p))).toEqual(given);
    for (const c of given) for (const signal of [AMBER, RED]) expect(c !== signal && apart(hue(c), hue(signal)) > 10).toBe(true);
  });
});

describe('the distance of the camera', () => {
  const cube = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))));
  const screen = { height: 800, fov: 32 };
  /** Half of the width and height, in pixels, that the points take on the screen, seen along z from a distance. */
  const taken = (points: typeof cube, distance: number) => {
    const scale = screen.height / 2 / Math.tan((screen.fov * Math.PI) / 360);
    return [Math.max(...points.map((p) => (Math.abs(p.x) * scale) / (distance - p.z))), Math.max(...points.map((p) => (Math.abs(p.y) * scale) / (distance - p.z)))];
  };
  // @spec SCENE-037, SCENE-038
  it('is the smallest at which everything fits into the free part', () => {
    for (const free of [{ width: 900, height: 500 }, { width: 200, height: 500 }, { width: 900, height: 90 }]) {
      const d = distanceFor(cube, free, screen);
      const [x, y] = taken(cube, d);
      expect(x).toBeLessThanOrEqual(free.width / 2 + 0.01);
      expect(y).toBeLessThanOrEqual(free.height / 2 + 0.01);
      expect(Math.max(x! / (free.width / 2), y! / (free.height / 2))).toBeCloseTo(1, 3);
    }
  });
  // @spec SCENE-037
  it('stays a number when nothing is free', () => {
    expect(Number.isFinite(distanceFor(cube, { width: 0, height: -20 }, screen))).toBe(true);
  });
});

describe('names', () => {
  const name = (id: string, kind: Name['kind'], x: number, y = 100): Name => ({ id, kind, x, y, width: 80, height: 20 });
  // @spec SCENE-021, SCENE-022
  it('give way in order: crates, busy places, places', () => {
    const screen = { width: 800, height: 400 };
    expect(placeNames([name('p', 'place', 100), name('q', 'place', 300)], screen)).toEqual(new Set(['p', 'q']));
    expect(placeNames([name('p', 'place', 100), name('b', 'busy-place', 130), name('c', 'crate', 160)], screen)).toEqual(new Set(['c']));
    expect(placeNames([name('p', 'place', 100), name('b', 'busy-place', 130)], screen)).toEqual(new Set(['b']));
    expect(placeNames([name('c', 'crate', 100), name('d', 'crate', 110)], screen).size).toBe(1);
  });
});

describe('staying smooth', () => {
  const run2s = (s: Smooth, frame: number) => Array.from({ length: Math.ceil(2100 / frame) }, () => s.frame(frame)).filter(Boolean);
  // @spec SCENE-040, SCENE-041
  it('gives up one thing after two slow seconds, in order, for good', () => {
    const s = new Smooth();
    expect(run2s(s, 16)).toEqual([]);
    expect(run2s(s, 23)).toEqual([]);
    for (const effect of EFFECTS) expect(run2s(s, 40).at(0)).toBe(effect);
    expect(run2s(s, 40)).toEqual([]);
    for (let i = 0; i < 5; i++) run2s(s, 8);
    expect([...s.given]).toEqual([...EFFECTS]);
  });
  it('forgives a single slow frame', () => {
    const s = new Smooth();
    expect([...run2s(s, 16), s.frame(300), ...run2s(s, 16)].filter(Boolean)).toEqual([]);
  });
});

describe('a show', () => {
  const FREE = floor([]);
  const pick = (step: Place | null, choice: number) => ({ step, choice });
  const start = (place: Place, now = 0, f = FREE) => {
    const shows = new Shows();
    shows.update(pick(null, 0), f, now, false);
    shows.update(pick(place, 1), f, now, false);
    return shows;
  };

  // @spec SCENE-050, SCENE-054
  it.each([16, 100, 250])('lasts between two and three seconds with a frame every %i ms', (frame) => {
    const shows = start('build');
    const on: number[] = [];
    const moves: number[] = [];
    for (let now = 0; now < 4000; now += frame) {
      shows.update(pick('build', 1), FREE, now, false);
      if (shows.at) on.push(now);
      if (shows.of('build').amount > 0) moves.push(now);
    }
    expect(on[0]).toBe(0);
    expect(on.at(-1)! + frame).toBeGreaterThanOrEqual(2000);
    expect(on.at(-1)! + frame).toBeLessThan(3000);
    expect(moves[0]).toBeGreaterThanOrEqual(400);
    expect(moves[0]).toBeLessThanOrEqual(800);
    expect(shows.of('build')).toEqual(STILL);
  });
  // @spec SCENE-050
  it('starts anew when the same step is chosen again, and only then', () => {
    const shows = start('gate');
    shows.update(pick('gate', 1), FREE, 1500, false);
    expect(shows.of('gate').seconds).toBeGreaterThan(0.5);
    shows.update(pick('gate', 2), FREE, 1500, false);
    shows.update(pick('gate', 2), FREE, 3900, false);
    expect(shows.at).toBe('gate');
    shows.update(pick('gate', 2), FREE, 4500, false);
    shows.update(pick('gate', 2), FREE, 5000, false);
    expect([shows.at, shows.of('gate')]).toEqual([null, STILL]);
  });
  // Pins playback § Places: whether the place is free is playback's own word.
  // @spec SCENE-050, SCENE-051
  it('plays only at a free place, and not when the place becomes free later', () => {
    const busy = floor([crate(at('build', 'asking'))]);
    expect(isFree('build', busy)).toBe(false);
    const shows = start('build', 0, busy);
    expect(shows.at).toBeNull();
    shows.update(pick('build', 1), FREE, 100, false);
    expect([shows.at, shows.of('build')]).toEqual([null, STILL]);
    shows.update(pick('build', 2), FREE, 200, false);
    expect(shows.at).toBe('build');
  });
  // @spec SCENE-051
  it('is over at once when the step is let go, something else is chosen or a crate comes, and does not come back', () => {
    const ends: [string, (s: Shows, now: number) => void, Place | null][] = [
      ['let go', (s, now) => s.update(pick(null, 2), FREE, now, false), null],
      ['another step', (s, now) => s.update(pick('gate', 2), FREE, now, false), 'gate'],
      ['a crate', (s, now) => s.update(pick('build', 1), floor([crate(way('intent-barrier', 'build', 0.1))]), now, false), null],
    ];
    for (const [what, end, next] of ends) {
      const shows = start('build');
      shows.update(pick('build', 1), FREE, 1200, false);
      end(shows, 1210);
      expect([what, shows.at, shows.of('build').on]).toEqual([what, next, false]);
      if (what === 'a crate') {
        shows.update(pick('build', 1), FREE, 1300, false);
        expect(shows.at).toBeNull();
      }
      end(shows, 1710);
      expect([what, shows.of('build')]).toEqual([what, STILL]);
    }
  });
  // @spec SCENE-036
  it('is not there with less motion, and ends at once when the viewer asks for that', () => {
    const shows = new Shows();
    shows.update(pick('build', 1), FREE, 0, true);
    expect(shows.at).toBeNull();
    shows.update(pick('build', 2), FREE, 0, false);
    shows.update(pick('build', 2), FREE, 1500, false);
    shows.update(pick('build', 2), FREE, 1510, true);
    expect([shows.at, shows.of('build')]).toEqual([null, STILL]);
  });

  /** A line with a step nobody has designed a machine for, and an approval of its own. */
  const other = new Layout(placesFrom(LONGER));
  const EVERY = [...PLACES, 'design', 'design-barrier'];
  /** A place with its machine, and its show at any moment of it. The floor's own time stands still, as in a paused replay. */
  const staged = (place: Place) => {
    const stage = new Stage();
    const { line } = PLACES.includes(place) ? layout : other;
    const machine = build(stage, PLACES.includes(place) ? layout : other, place);
    const set = (show: ShowLook) => {
      machine.move(0, 0, 'off', null, show);
      machine.signal(placeLook(place, { ...FREE, line }), false, false, 0, 1);
      stage.updateMatrixWorld(true);
    };
    const visible = (): T.Object3D[] => {
      const found: T.Object3D[] = [];
      stage.traverseVisible((o) => found.push(o));
      return found;
    };
    const named = (name: string) => visible().filter((o) => o.name === name);
    /** Every frame of a show and the second after it, with `look` called in each. */
    const play = (look: (seconds: number, on: boolean) => void) => {
      const shows = start(place);
      for (let now = 0; now <= 3600; now += 20) {
        shows.update(pick(place, 1), FREE, now, false);
        set(shows.of(place));
        look(now / 1000, shows.at !== null);
      }
    };
    set(STILL);
    return { machine, stage, set, visible, named, play };
  };
  type Lit = T.Object3D & { material?: T.Material & { opacity: number; color?: T.Color; emissive?: T.Color; emissiveIntensity?: number }; intensity?: number };
  const seen = (o: Lit) => !(o instanceof T.Mesh || o instanceof T.Points) || o.material!.opacity > 0.001;
  /** All that can be seen of the objects, to compare one moment with another. */
  const state = (objects: T.Object3D[]) =>
    new Map((objects as Lit[]).filter((o) => o.name !== 'cone' && seen(o)).map((o) => [o.uuid, JSON.stringify([o.matrixWorld.elements.map((n) => Math.round(n * 1e4) / 1e4 + 0), o.material?.opacity, o.material?.color?.getHex(), o.material?.emissive?.getHex(), o.material?.emissiveIntensity, o.intensity])]));

  // @spec SCENE-050, SCENE-052, SCENE-054
  it.each(EVERY)('at %s moves after the camera has come, under a white cone, and leaves everything as it was', (place) => {
    const { visible, named, play, machine } = staged(place);
    const before = state(visible());
    const room = machine.room.clone();
    expect(named('cone')).toHaveLength(0);
    let first: Map<string, string> | undefined;
    let moved = Infinity;
    play((seconds, on) => {
      const now = state(visible());
      expect([seconds, named('cone').length > 0]).toEqual([seconds, on]);
      if (!on) expect(named('brought')).toHaveLength(0);
      first ??= now;
      if (JSON.stringify([...now]) !== JSON.stringify([...first])) moved = Math.min(moved, seconds);
      if (seconds >= 3.2) expect(now).toEqual(before);
    });
    expect(moved).toBeGreaterThanOrEqual(0.4);
    expect(moved).toBeLessThanOrEqual(0.8);
    expect(machine.room).toEqual(room);
  });
  // @spec SCENE-052
  it.each(EVERY)('at %s that is cut short takes away at once what it brought, and comes to rest', (place) => {
    const { visible, named, set } = staged(place);
    const before = state(visible());
    for (const cut of [700, 1100, 1500, 1900, 2300]) {
      const shows = start(place);
      shows.update(pick(place, 1), FREE, cut, false);
      set(shows.of(place));
      shows.update(pick(null, 2), FREE, cut + 10, false);
      set(shows.of(place));
      expect([...named('cone'), ...named('brought'), ...named('sparks')]).toEqual([]);
      shows.update(pick(null, 2), FREE, cut + 510, false);
      set(shows.of(place));
      expect(state(visible())).toEqual(before);
    }
  });
  // @spec SCENE-053
  it.each(EVERY)('at %s uses no sign that says something about a run', (place) => {
    const { visible, named, play } = staged(place);
    const signs = () => JSON.stringify([...state([...named('lamp'), ...named('barrier-arm')]).values()]);
    const before = signs();
    const rest = state(visible());
    const pad = named('rocket')[0]?.position.y;
    const lit = new Set<string>();
    play(() => {
      expect(signs()).toBe(before);
      expect(named('flame')).toHaveLength(0);
      expect(named('rocket')[0]?.position.y).toBe(pad);
      for (const o of visible() as Lit[]) {
        const glows = o.material instanceof T.MeshBasicMaterial || (o.material?.emissiveIntensity ?? 0) > 0 || o instanceof T.Light;
        if (!glows || !seen(o) || o.intensity === 0) continue;
        if (state([o]).get(o.uuid) === rest.get(o.uuid)) continue;
        const { r, g, b } = o instanceof T.Light ? o.color : o.material!.emissive && o.material!.emissiveIntensity ? o.material!.emissive : o.material!.color!;
        const most = Math.max(r, g, b);
        // red and amber are strong colors with much red and little blue
        if (r === most && (most - b) / most > 0.7) lit.add(o.name);
      }
    });
    expect([...lit].filter((n) => place !== 'build' || (n !== 'sparks' && n !== 'welding'))).toEqual([]);
  });
  // @spec SCENE-053
  it('does not flash when the arms weld', () => {
    const { named, play } = staged('build');
    const light: number[] = [];
    play(() => light.push((named('welding')[0] as T.PointLight).intensity));
    expect(Math.max(...light)).toBeGreaterThan(5);
    const peaks = light.flatMap((v, i) => (i && v > light[i - 1]! && v >= (light[i + 1] ?? 0) ? [i * 0.02] : []));
    for (const p of peaks) expect(peaks.filter((q) => q >= p && q < p + 1).length).toBeLessThanOrEqual(3);
  });
  // @spec SCENE-054
  it.each(EVERY)('at %s stays within half a crate of its room', (place) => {
    const { machine, visible, play } = staged(place);
    const near = machine.room.clone().expandByScalar(1.12 / 2 + 1e-6);
    // the floor is no part of a machine's room, and nothing goes under it
    near.min.y = -0.001;
    const out = new Set<string>();
    play(() => {
      for (const o of visible() as Lit[]) {
        if (!(o instanceof T.Mesh || o instanceof T.Points) || o.name === 'cone' || !seen(o)) continue;
        const box = new T.Box3().setFromObject(o, true);
        if (!near.containsBox(box)) out.add(`${o.name} ${JSON.stringify([box.min, box.max].map((v) => v.toArray().map((n) => +n.toFixed(2))))} beyond ${JSON.stringify([near.min, near.max].map((v) => v.toArray().map((n) => +n.toFixed(2))))}`);
      }
    });
    expect([...out].join('\n')).toBe('');
  });

  /** What a part did over a show: its place in each frame in which it could be seen. */
  const course = (place: Place, name: string, i = 0) => {
    const { named, play } = staged(place);
    const all: { seconds: number; x: number; y: number; z: number; turn: number; width: number }[] = [];
    play((seconds) => {
      const o = named(name)[i];
      if (o) all.push({ seconds, ...o.getWorldPosition(new T.Vector3()), turn: o.rotation.y, width: o.scale.x });
    });
    return all;
  };
  /** The direction from a chosen step to the camera, as `FROM` in scene.ts. */
  const FROM = new T.Vector3(-0.13, 0.74, 0.95).normalize();
  /** What share of some points the camera sees past all parts of the machine together, from where it looks at a chosen step. */
  const inSight = (stage: T.Object3D, scanned: T.Object3D[], points: T.Vector3[]): number => {
    const machine: T.Object3D[] = [];
    stage.traverseVisible((o) => void (o instanceof T.Mesh && o.name !== 'cone' && !scanned.includes(o) && machine.push(o)));
    const ray = new T.Raycaster();
    return points.filter((p) => (ray.set(p.clone().addScaledVector(FROM, 0.01), FROM), ray.intersectObjects(machine, false).length === 0)).length / points.length;
  };
  const grid = [-0.4, -0.2, 0, 0.2, 0.4].flatMap((a) => [-0.4, -0.2, 0, 0.2, 0.4].map((b) => [a, b] as const));
  // @spec SCENE-055
  it('at gate lets the camera see the sheet of light all the way, and a crate that stands there', () => {
    const { stage, named, play, set } = staged('gate');
    const least = { sheet: 1 };
    play((_, on) => {
      if (!on) return;
      const sheet = named('sheet')[0]!;
      least.sheet = Math.min(least.sheet, inSight(stage, [sheet], grid.map(([a, b]) => new T.Vector3(0, a * 2.2, b * 1.9).applyMatrix4(sheet.matrixWorld))));
    });
    expect(least.sheet).toBeGreaterThanOrEqual(1 / 3);
    set(STILL);
    const { x, y, z } = look(at('gate')).at;
    const faces = grid.flatMap(([a, b]) => [new T.Vector3(x + a, y + b, z + 0.57), new T.Vector3(x + a, y + 0.57, z + b)]);
    expect(inSight(stage, named('sheet'), faces)).toBeGreaterThanOrEqual(0.5);
  });
  /** How often a value goes down to its lowest and up again. */
  const dips = (values: number[]) => {
    const middle = (Math.max(...values) + Math.min(...values)) / 2;
    return values.filter((v, i) => i && v < middle && values[i - 1]! >= middle).length;
  };
  const reach = (values: number[]) => Math.max(...values) - Math.min(...values);
  // @spec SCENE-050
  it('does at each place what the step does', () => {
    const door = course('intake', 'door').map((p) => p.y);
    expect(dips(door.map((y) => -y))).toBe(1);
    const paper = course('intake', 'paper').map((p) => p.z);
    expect(reach(paper)).toBeGreaterThan(0.6);
    expect(paper.at(-1)).toBeCloseTo(paper[0]!, 1);

    const last = course('change-order', 'line', 5).filter((p) => p.width < 0.5);
    const top = course('change-order', 'line', 0).filter((p) => p.width < 0.5);
    expect(Math.max(...top.map((p) => p.seconds))).toBeLessThan(Math.max(...last.map((p) => p.seconds)));

    for (const barrier of ['intent-barrier', 'behavior-barrier'] as const) {
      const stamp = course(barrier, 'stamp');
      expect(dips(stamp.map((p) => p.y))).toBe(1);
      const down = stamp.reduce((a, b) => (b.y < a.y ? b : a)).seconds;
      const mark = course(barrier, 'mark');
      expect(Math.abs(mark[0]!.seconds - down)).toBeLessThan(0.15);
      expect(mark.at(-1)!.seconds).toBeGreaterThan(down + 0.4);
    }

    expect(reach(course('build', 'tip', 0).map((p) => p.y))).toBeGreaterThan(0.1);
    expect(reach(course('build', 'tip', 1).map((p) => p.y))).toBeGreaterThan(0.1);
    expect(course('build', 'sparks').length).toBeGreaterThan(50);
    expect(reach(course('gate', 'sheet').map((p) => p.x))).toBeGreaterThan(1.5);
    expect(reach(course('deploy-dev', 'model').map((p) => p.y))).toBeGreaterThan(0.1);
    expect(reach(course('deploy-dev', 'model').map((p) => p.turn))).toBeGreaterThan(3);
    expect(reach(course('deploy-dev', 'ring').map((p) => p.width))).toBeGreaterThan(0.8);
    for (const i of [0, 1, 2]) {
      expect(reach(course('preview', 'robot', i).map((p) => p.y))).toBeGreaterThan(0.1);
      expect(reach(course('preview', 'head', i).map((p) => p.turn))).toBeGreaterThan(0.5);
    }
    expect(reach(course('preview', 'part').map((p) => p.z))).toBeGreaterThan(0.2);
    expect(reach(course('deploy-prod', 'rocket').map((p) => p.x))).toBeGreaterThan(0.02);
    expect(course('deploy-prod', 'puff').length).toBeGreaterThan(50);
    expect(dips(course('check-and-record', 'stamp').map((p) => p.y))).toBe(2);
  });
  // @spec SCENE-003, SCENE-051
  it('gives way to work: a machine with a crate at work moves by the floor, whatever was left of a show', () => {
    const { named, machine } = staged('check-and-record');
    machine.move(0.37, 1, 'pass', null, { on: false, seconds: 1, amount: 0.2 });
    const mixed = named('stamp')[0]!.position.y;
    machine.move(0.37, 1, 'pass', null);
    expect(named('stamp')[0]!.position.y).toBe(mixed);
  });
});

describe('a click', () => {
  const stage = new Stage();
  const machines = new Map(PLACES.map((p) => [p, buildMachine(stage, p)] as const));
  stage.updateMatrixWorld(true);
  const centre = (place: Place) => machines.get(place)!.room.getCenter(new T.Vector3());
  /** A crate without its label, which takes a browser to draw. */
  const crateIn = (x: number, z: number) => {
    const group = new T.Group();
    group.add(new T.Mesh(new T.BoxGeometry(1.12, 1.12, 1.12)));
    group.position.set(x, positionOf('intake').y, z);
    group.updateMatrixWorld(true);
    return group;
  };
  const crateAt = (place: Place) => crateIn(positionOf(place).x, positionOf(place).z);
  /** What the middle of the picture is on for a camera at `from` that looks at `to`. */
  const on = (from: T.Vector3, to: T.Vector3, crates: Record<string, T.Object3D> = {}, all = machines) => {
    const camera = new T.PerspectiveCamera();
    camera.position.copy(from);
    camera.lookAt(to);
    camera.updateMatrixWorld(true);
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(0, 0), camera);
    return pickAt(ray, new Map(Object.entries(crates)), all);
  };
  const before = (to: T.Vector3, side = 0, up = 4, away = 11) => new T.Vector3(to.x + side, to.y + up, to.z + away);

  // @spec SCENE-056
  it.each(PLACES)('from the front on %s is on that place', (place) => {
    expect(on(before(centre(place)), centre(place))).toEqual({ place });
  });
  // @spec SCENE-056
  it('through the arch of the Gate is on the Gate', () => {
    // the belt runs through the arch, so its opening is seen from along the belt
    const arch = new T.Vector3(positionOf('gate').x, 1.9, positionOf('gate').z);
    const from = new T.Vector3(arch.x + 9, arch.y, arch.z);
    const solid: T.Object3D[] = [];
    machines.get('gate')!.body.traverseVisible((o) => o.name !== 'sheet' && solid.push(o));
    expect(new T.Raycaster(from, new T.Vector3(-1, 0, 0), 0, 18).intersectObjects(solid, false)).toEqual([]);
    expect(on(from, arch)).toEqual({ place: 'gate' });
  });
  // @spec SCENE-056
  it.each(PLACES)('on a crate at %s is on the crate, from the front and the sides, and from behind where the crate stands in the machine', (place) => {
    const crate = crateAt(place);
    const inside = ['intent-barrier', 'build', 'gate', 'behavior-barrier', 'check-and-record'].includes(place);
    for (let turn = -180; turn < 180; turn += 15) for (const up of [3, 6, 12]) {
      if (!inside && Math.abs(turn) > 90) continue;
      const a = (turn * Math.PI) / 180;
      const from = new T.Vector3(crate.position.x + 9 * Math.sin(a), up, crate.position.z + 9 * Math.cos(a));
      // only its own machine: at a low angle one of the others can hide it
      expect([turn, up, on(from, crate.position, { a: crate }, new Map([[place, machines.get(place)!]]))]).toEqual([turn, up, { run: 'a' }]);
    }
    expect(on(before(crate.position, 0, 8), crate.position, { a: crate })).toEqual({ run: 'a' });
  });
  // @spec SCENE-056
  it('on a crate in the Gate is on the crate where a post of the Gate is before it', () => {
    const crate = crateAt('gate');
    let covered = 0;
    for (let side = -12; side <= 12; side += 0.5) {
      const from = before(crate.position, side, 1);
      const ray = new T.Raycaster(from, crate.position.clone().sub(from).normalize());
      const [first] = ray.intersectObjects([crate, machines.get('gate')!.body], true);
      if (first!.object.parent !== crate && first!.object.name !== 'sheet') covered++;
      expect([side, on(from, crate.position, { a: crate }, new Map([['gate', machines.get('gate')!]]))]).toEqual([side, { run: 'a' }]);
    }
    expect(covered).toBeGreaterThan(0);
  });
  // @spec SCENE-056
  it('on a machine that hides a crate behind it is on the machine', () => {
    // the line turns back at its end, so Preview's row stands before the one of Build
    const build = crateAt('build');
    const hiding = PLACES.slice(5).filter((p) => {
      const through = centre(p);
      const from = through.clone().sub(build.position).setLength(9).add(through);
      const ray = new T.Raycaster(from, build.position.clone().sub(from).normalize());
      const hit = ray.intersectObject(machines.get(p)!.body, true)[0];
      if (!hit || hit.distance > from.distanceTo(build.position)) return false;
      expect([p, on(from, build.position, { a: build })]).toEqual([p, { place: p }]);
      return true;
    });
    expect(hiding.length).toBeGreaterThan(0);
  });
  // @spec SCENE-056
  it('is on the nearest of two crates, and not on one that is not shown', () => {
    const [near, far] = [crateIn(0, 30), crateIn(0, 27)];
    const from = new T.Vector3(0, near.position.y, 40);
    expect(on(from, far.position, { far, near })).toEqual({ run: 'near' });
    near.visible = false;
    expect(on(from, far.position, { far, near })).toEqual({ run: 'far' });
  });
  // @spec SCENE-056, SCENE-054
  it('during a show is on what it is on without one', () => {
    const points = PLACES.flatMap((p) => [-3, -2, -1, 0, 1, 2, 3].flatMap((x) => [0.5, 2, 3.5, 5].map((y) => new T.Vector3(centre(p).x + x, y, centre(p).z))));
    const look = () => points.map((to) => on(before(to), to));
    const still = look();
    for (const place of PLACES) {
      const { move } = machines.get(place)!;
      // only what the show brings and its light, with the machine itself standing still
      for (const seconds of [0, 1]) {
        move(0, 0, 'off', null, { on: true, seconds, amount: 0 });
        stage.updateMatrixWorld(true);
        expect([place, look()]).toEqual([place, still]);
      }
      move(0, 0, 'off', null);
    }
    stage.updateMatrixWorld(true);
  });
  // @spec SCENE-056
  it('beside the line is on nothing', () => {
    for (const to of [new T.Vector3(0, 0, 40), new T.Vector3(-60, 0, 0), new T.Vector3(0, 30, -30)]) expect(on(new T.Vector3(to.x, 20, to.z + 20), to)).toBeNull();
  });
});
