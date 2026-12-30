import { describe, expect, it } from 'vitest';
import { feed, ms, reached, run, shipped } from '../testing/runs';
import { Playback, type Crate, type Floor, type Where } from '../playback/playback';
import { PLACES, type Place } from '../playback/stays';
import { AMBER, Colors, crateLook, distanceFor, paceOf, personLook, placeLook, positionOf, RED, rocketLook, thumbHeight, thumbLook } from './look';
import { buildMachine } from './machines';
import { PersonModel, ThumbModel } from './people';
import { Scene as Stage } from 'three';
import { placeNames, type Name } from './names';
import { EFFECTS, Smooth } from './smooth';

const crate = (where: Where, over = {}): Crate => ({ run: run(over), where, arrived: true });
const at = (place: Place, state: 'working' | 'waiting' | 'asking' | 'stopped' | 'failed' = 'working', queue = 0): Where => ({ kind: 'at', place, state, queue });
const way = (from: Place, to: Place, progress: number, back = false, afterFailure = false): Where => ({ kind: 'way', from, to, progress, back, afterFailure });
const floor = (crates: Crate[], current = true): Floor => ({ mode: 'live', chosenByViewer: false, current, until: 0, openRuns: crates.length, crates, rocket: null, people: [], needed: [], thumbs: [], replay: null, walk: null });
const look = (where: Where, over = {}, reducedMotion = false) => crateLook(crate(where, over), { color: '#3388aa', reducedMotion });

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
    p.update(feed([reached('gate', { id: 'a', status: 'waiting-answer' }), reached('preview', { id: 'b', status: 'waiting-approval' })], ms(99), { approvals: ['change-order', 'preview'] }), ms(99));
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
