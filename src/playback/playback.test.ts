import { describe, expect, it } from 'vitest';
import { accept, type Outcome, type Run, type Step } from '../feed/format';
import type { FeedView } from '../feed/feed';
import { fileAt, LENGTH } from '../feed/made-up-day';
import { OWN_LINE } from '../feed/own-line';
import sample from '../feed/sample.json';
import { at, attempt, describedAs, DESCRIBED, describedWith, feed, LINE, lineFrom, LONGER, looked, ms, PLACES, placesFrom, reached, run, shipped, SHORTER, wait } from '../testing/runs';
import { crateLook, Layout } from '../scene/look';
import { buildMachine } from '../scene/machines';
import { Scene as Stage } from 'three';
import { changedAt, isFree, Playback, type Crate, type Floor, type Where } from './playback';
import type { Place } from './places';
import { staysOf as staysOn } from './stays';

const S = 1000;
const staysOf = (r: Run) => staysOn(r, LINE);
const brief = (r: Run) => staysOf(r).map((s) => [s.place, s.state, s.start && (Date.parse(s.start) - ms(0)) / 60_000, s.end && (Date.parse(s.end) - ms(0)) / 60_000, ...(s.failed ? ['failed'] : []), ...(s.present ? ['now'] : [])]);
const ended = (r: Run, outcome: Outcome, minute: number): Run => ({ ...r, status: 'ended', outcome, endedAt: at(minute) });

describe('places', () => {
  // Pins the conductor's order of steps (RUN-001), with the two approvals where APP asks for them.
  // @spec PLAY-001
  it('are ten today, in order', () => {
    expect(PLACES).toEqual(['intake', 'change-order', 'intent-barrier', 'build', 'gate', 'deploy-dev', 'preview', 'behavior-barrier', 'deploy-prod', 'check-and-record']);
  });
  // @spec PLAY-001
  it.each<[object, string[]]>([
    [describedAs('intake'), ['intake']], [describedAs('build', 'news'), ['build', 'news']],
    [SHORTER, ['intake', 'change-order', 'intent-barrier', 'build', 'gate', 'preview', 'behavior-barrier', 'deploy-prod', 'check-and-record']],
    [LONGER, ['intake', 'change-order', 'intent-barrier', 'design', 'design-barrier', 'build', 'gate', 'safety', 'speed', 'deploy-dev', 'preview', 'behavior-barrier', 'deploy-prod', 'check-and-record', 'news']],
    [describedWith('gate'), ['intake', 'change-order', 'build', 'gate', 'gate-barrier', 'deploy-dev', 'preview', 'deploy-prod', 'check-and-record']],
  ])('follow from the steps and their approvals, whatever they are', (factory, places) => {
    const line = placesFrom(factory);
    expect(line.all).toEqual(places);
    expect(places.map((p) => line.order(p))).toEqual(places.map((_, i) => i));
  });
  // @spec PLAY-001
  it('have each a name of its own, also for a step that is called like something else', () => {
    const steps = ['entrance', 'shipped', 'a', 'a-barrier', 'intent-barrier', 'change-order', 'constructor'].map((id) => ({ id, name: id, description: id, approval: { name: 'x', description: 'x' } }));
    const line = placesFrom({ steps });
    expect(new Set(line.all).size).toBe(14);
    for (const taken of ['entrance', 'shipped']) expect(line.all).not.toContain(taken);
    for (const { id } of steps) expect([id, line.spot(line.machineOf(id)!).step, line.spot(line.approvalOf(id)!).barrier]).toEqual([id, id, true]);
  });
  // @spec PLAY-002, PLAY-003, PLAY-004, PLAY-005, PLAY-007
  it.each<[Partial<Run>, string, string]>([
    [{ step: 'build' }, 'build', 'working'], [{ step: 'change-order', status: 'waiting-approval' }, 'intent-barrier', 'waiting'], [{ step: 'preview', status: 'waiting-approval' }, 'behavior-barrier', 'waiting'],
    [{ step: 'gate', status: 'waiting-approval' }, 'gate', 'waiting'], [{ step: 'change-order', status: 'waiting-answer' }, 'change-order', 'asking'], [{ step: 'deploy-dev', status: 'stopped' }, 'deploy-dev', 'stopped'],
  ])('%o is at %s, %s', (over, place, state) => {
    expect(staysOf(run(over)).at(-1)).toMatchObject({ place, state, present: true, end: null });
  });
});

describe('another line', () => {
  const now = ms(200);
  const longer = { line: lineFrom(LONGER) };
  const shorter = { line: lineFrom(SHORTER) };
  /** Where the crates of a player are for the following minute, each place or way once. */
  const wayOf = (p: Playback, from: number, seconds = 60) => {
    const seen: string[] = [];
    for (let x = 0; x < seconds * S; x += 50) {
      const w = p.floor(from + x).crates.find((c) => c.where.kind !== 'shelf')?.where;
      const is = !w ? 'none' : w.kind === 'at' ? w.place : w.kind === 'way' ? `${w.from}>${w.to}` : w.kind;
      if (is !== seen.at(-1)) seen.push(is);
    }
    return seen;
  };
  // @spec PLAY-003, PLAY-011
  it('has a new approval at its own barrier', () => {
    const line = placesFrom(LONGER);
    const waits = run({ step: 'design', stepStartedAt: at(20), status: 'waiting-approval', steps: [attempt('intake', 0, 10)] });
    expect(staysOn(waits, line).at(-1)).toMatchObject({ place: 'design-barrier', state: 'waiting', present: true });
    const given = run({ step: 'build', stepStartedAt: at(30), steps: [attempt('design', 10, 30)], waits: [wait('approval', 'design', 15, 30)] });
    expect(staysOn(given, line).map((x) => [x.place, x.state])).toEqual([['design', 'working'], ['design-barrier', 'waiting'], ['build', 'working']]);
  });
  // @spec PLAY-070, PLAY-010
  it('keeps a stay at a step that is gone, without a place', () => {
    const stays = staysOn(reached('deploy-prod'), placesFrom(SHORTER));
    expect(stays.map((x) => [x.step, x.place])).toEqual([['intake', 'intake'], ['change-order', 'change-order'], ['change-order', 'intent-barrier'], ['build', 'build'], ['gate', 'gate'], ['deploy-dev', null], ['preview', 'preview'], ['preview', 'behavior-barrier'], ['deploy-prod', 'deploy-prod']]);
    const without = placesFrom(describedAs('intake', 'build'));
    expect(staysOn(reached('build'), without).map((x) => [x.step, x.place, x.state])).toEqual([['intake', 'intake', 'working'], ['change-order', null, 'working'], ['change-order', null, 'waiting'], ['build', 'build', 'working']]);
  });
  // @spec PLAY-070, PLAY-021
  it('leads a crate past a step that is gone, live and in a replay', () => {
    const p = player();
    p.update(feed([reached('gate')], now, shorter), now);
    p.update(feed([reached('deploy-prod')], now, shorter), now);
    expect(wayOf(p, now, 15)).toEqual(['gate>preview', 'preview', 'preview>behavior-barrier', 'behavior-barrier', 'behavior-barrier>deploy-prod', 'deploy-prod']);
    const q = player();
    q.update(feed([shipped('a', 80)], now, shorter), now);
    const way = wayOf(q, now, 130);
    expect(q.floor(now).mode).toBe('replay');
    expect(way).toContain('gate>preview');
    expect(way.join()).not.toContain('deploy-dev');
  });
  // @spec PLAY-070
  it('gives no thumbs up for an approval at a step that is gone, and sends the crate off from the last place it has', () => {
    const over = { line: lineFrom(describedAs('intake', 'build', 'gate')) };
    const p = player();
    p.update(feed([shipped('a', 80)], now, over), now);
    const way = wayOf(p, now, 130);
    for (const where of ['intake', 'build', 'gate', 'to-shelf']) expect(way).toContain(where);
    for (let x = 130; x < 260; x += 0.1) expect(p.floor(now + x * S)).toMatchObject({ thumbs: [], rocket: null });
  });
  // @spec PLAY-070, PLAY-041, PLAY-048, PLAY-060
  it('has nothing to replay or to walk along for a run that was at none of its places, which stands on the shelf', () => {
    const over = { line: lineFrom(describedAs('news')) };
    const old = shipped('a', 80);
    const p = player();
    p.update(feed([old], now, over), now);
    p.choose('replay', now);
    p.startWalk(now);
    expect(p.floor(now)).toMatchObject({ mode: 'live', walk: null, crates: [{ where: { kind: 'shelf' } }] });
    const q = player();
    const fresh = { ...shipped('b', 100), steps: [attempt('news', 90, 100)], waits: [], step: 'news', startedAt: at(90), stepStartedAt: at(90) };
    q.update(feed([fresh, old, { ...old, id: 'c', outcome: 'abandoned' }], now, over), now);
    expect(q.floor(now).replay!.runs.map((r) => r.id)).toEqual(['b']);
    q.startWalk(now);
    expect(q.floor(now).walk!.run.id).toBe('b');
  });
  // @spec PLAY-025
  it('lets a new run enter at its first place', () => {
    const over = { line: lineFrom(describedAs('triage', 'build')) };
    const p = player();
    p.update(feed([], now, over), now);
    p.update(feed([run({ step: 'build', startedAt: at(190), stepStartedAt: at(195), steps: [attempt('triage', 190, 195)] })], now, over), now);
    expect(wayOf(p, now, 8).slice(0, 4)).toEqual(['entrance>triage', 'triage', 'triage>build', 'build']);
  });
  // @spec PLAY-061
  it('has a stop for every place in the walk, longer at every approval', () => {
    const p = player();
    p.update(feed([shipped('a', 80)], now, longer), now);
    p.startWalk(now);
    const { all } = placesFrom(LONGER);
    const lasts = new Map<string, number>();
    for (let x = 0; x < 130; x += 0.5) {
      const place = p.floor(now + x * S).walk?.stop?.place;
      if (place) lasts.set(place, (lasts.get(place) ?? 0) + 0.5);
    }
    expect([...lasts.keys()]).toEqual(all);
    // eight where there is an approval or the release, and where this run has no stay
    expect([...lasts]).toEqual(all.map((place) => [place, /barrier|deploy-prod|design|safety|speed|news/.test(place) ? 8 : 7]));
  });

  describe('that comes while the page is open', () => {
    const old = [shipped('a', 80), shipped('b', 90)];
    // @spec PLAY-071
    it('puts every crate in its place at once, without a journey', () => {
      const p = player();
      p.update(feed([reached('build')], now), now);
      p.update(feed([reached('preview')], now), now);
      expect(p.floor(now + 500).crates[0]!.where.kind).not.toBe('shelf');
      p.update(feed([reached('preview')], now + 600, longer), now + 600);
      expect(p.floor(now + 600)).toMatchObject({ line: { all: placesFrom(LONGER).all }, crates: [{ arrived: true, where: { kind: 'at', place: 'preview' } }], rocket: null });
      expect(wayOf(p, now + 600, 10)).toEqual(['preview']);
    });
    // @spec PLAY-071, PLAY-036
    it('shows what was approved in the same file', () => {
      const p = player();
      p.update(feed([reached('change-order', { status: 'waiting-approval' })], now), now);
      p.update(feed([reached('build')], now, longer), now);
      expect(p.floor(now + 1000).thumbs).toMatchObject([{ place: 'intent-barrier', seconds: 1 }]);
    });
    // @spec PLAY-071
    it('moves nothing when only words, the gate or the way back are others', () => {
      const p = player();
      p.update(feed([reached('build')], now, { line: DESCRIBED }), now);
      p.update(feed([reached('gate')], now, { line: DESCRIBED }), now);
      const before = p.floor(now + 1000).crates;
      const renamed = { own: false, steps: DESCRIBED.steps.map((x) => ({ ...x, name: `${x.name}!`, description: 'Other.', gate: false, backTo: null })) };
      p.update(feed([reached('gate')], now + 1000, { line: renamed }), now + 1000);
      expect(before[0]!.where.kind).toBe('way');
      expect(p.floor(now + 1000).crates).toEqual(before);
      expect(p.floor(now + 1000).line.spot('gate')).toMatchObject({ name: 'Gate!', gate: false });
    });
    // @spec PLAY-071
    it('is the same object as long as it says the same', () => {
      const p = player();
      p.update(feed(old, now, { line: DESCRIBED }), now);
      const { line } = p.floor(now);
      p.update(feed(old, now, { line: lineFrom(describedWith()) }), now);
      expect(p.floor(now).line).toBe(line);
    });
    // @spec PLAY-071, PLAY-052
    it('begins a replay anew, paused or not and as fast as it was', () => {
      const p = player();
      p.update(feed(old, now), now);
      p.speed(4, now);
      p.seek(20, now);
      p.pause(now);
      p.update(feed([...old, shipped('c', 95)], now, longer), now);
      expect(p.floor(now + 5000).replay).toMatchObject({ moment: 0, paused: true, speed: 4, runs: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] });
      p.resume(now + 5000);
      p.update(feed(old, now + 8000, shorter), now + 8000);
      expect(p.floor(now + 9000).replay).toMatchObject({ moment: 4, paused: false, runs: [{ id: 'a' }, { id: 'b' }] });
    });
    // @spec PLAY-001, PLAY-071
    it('waits for the end of a guided walk', () => {
      const p = player();
      const open = (step: Step) => reached(step, { id: 'open' });
      p.update(feed([...old, open('build')], now), now);
      p.startWalk(now);
      p.update(feed([...old, open('preview')], now + S, shorter), now + S);
      expect(p.floor(now + 2 * S)).toMatchObject({ mode: 'walk', line: { all: PLACES } });
      p.update(feed([...old, open('deploy-prod')], now + 39 * S, shorter), now + 39 * S);
      expect(p.floor(now + 40 * S).walk!.stop!.place).toBe('deploy-dev');
      p.leaveWalk(now + 40 * S);
      expect(p.floor(now + 40 * S)).toMatchObject({ mode: 'live', line: { all: placesFrom(SHORTER).all }, walk: null });
      expect(p.floor(now + 40 * S).crates[0]).toMatchObject({ arrived: true, where: { kind: 'at', place: 'deploy-prod' } });
      // a walk that is started anew goes along the new line
      p.startWalk(now + 41 * S);
      p.update(feed(old, now + 42 * S, longer), now + 42 * S);
      p.startWalk(now + 43 * S);
      expect(p.floor(now + 43 * S).line.all).toEqual(placesFrom(LONGER).all);
    });
  });
});

describe('people', () => {
  const now = ms(45);
  // Pins feed § What it says: the steps come as the feed passes them on.
  // @spec PLAY-008
  it.each<[string, FeedView['line'], string[]]>([['has an approval', DESCRIBED, ['intent-barrier', 'behavior-barrier']], ['has another one', lineFrom(describedWith('gate')), ['gate-barrier']], ['does not say', OWN_LINE, []]])('always stand where the factory %s', (_, line, places) => {
    const p = player();
    p.update(feed([], now, { line }), now);
    expect(p.floor(now)).toMatchObject({ people: places, needed: [] });
    // also in a replay
    p.update(feed([shipped('a', 40)], ms(1000), { line }), ms(1000));
    expect(p.floor(ms(1000))).toMatchObject({ mode: 'replay', people: places });
  });
  // @spec PLAY-009
  it.each<[Partial<Run>, string[]]>([
    [{ step: 'change-order', status: 'waiting-approval' }, ['intent-barrier']], [{ step: 'gate', status: 'waiting-approval' }, ['gate']], [{ step: 'build', status: 'waiting-answer' }, ['build']],
    [{ step: 'deploy-dev', status: 'stopped' }, ['deploy-dev']], [{ step: 'build' }, []],
  ])('are needed for %o at %o, whatever the factory says', (over, places) => {
    const p = player();
    p.update(feed([run(over)], now), now);
    expect(p.floor(now)).toMatchObject({ people: [], needed: places });
    p.update(feed([run(over)], now, { state: 'unreachable' }), now);
    expect(p.floor(now).needed).toEqual(places);
  });
});

describe('the past of a run', () => {
  // @spec PLAY-018
  it('knows which attempts were approved, and whether Andrei looked', () => {
    const approvals = (r: Run) => staysOf(r).flatMap((s) => (s.approval ? [s.approval] : []));
    const plan = (waits: Run['waits'], passed = true) => run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20, passed)], waits });
    expect(approvals(plan([wait('approval', 'change-order', 5, 20)]))).toMatchObject([{ place: 'intent-barrier', reviewed: null }]);
    expect(approvals(plan([looked('change-order', 5, 20, true)]))).toMatchObject([{ place: 'intent-barrier', reviewed: true }]);
    // the last one counts, and one given before it was shown counts too
    expect(approvals(plan([looked('change-order', 5, 9, true), looked('change-order', 19, 19, false)]))).toMatchObject([{ place: 'intent-barrier', reviewed: false }]);
    expect(approvals(plan([looked('change-order', 5, 20, true)], false))).toMatchObject([]);
    expect(approvals(plan([wait('question', 'change-order', 5, 9)]))).toMatchObject([]);
    expect(approvals(run({ step: 'change-order', status: 'waiting-approval' }))).toMatchObject([]);
    expect(approvals(shipped('a', 80)).map((a) => a.place)).toMatchObject(['intent-barrier', 'behavior-barrier']);
  });
  // Pins run-record § Step-ins (REC-020, REC-022).
  // @spec PLAY-010, PLAY-011, PLAY-015
  it('puts an approval at the barrier from when it was shown', () => {
    expect(brief(reached('gate'))).toEqual([['intake', 'working', 0, 10], ['change-order', 'working', 10, 14], ['intent-barrier', 'waiting', 14, 20], ['build', 'working', 20, 30], ['gate', 'working', 30, null, 'now']]);
  });
  // @spec PLAY-011
  it('does not send a crate back to the machine for the moment after its approval', () => {
    const r = run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [wait('approval', 'change-order', 5, 19)] });
    expect(brief(r).map((s) => s[0])).toEqual(['change-order', 'intent-barrier', 'build']);
  });
  // @spec PLAY-012
  it('passes the barrier when the approval was given unseen', () => {
    const r = run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [wait('approval', 'change-order', 15, 15)] });
    expect(brief(r)).toEqual([['change-order', 'working', 0, 20], ['build', 'working', 20, null, 'now']]);
  });
  // @spec PLAY-013
  it('works, asks and works again', () => {
    const r = run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [wait('question', 'change-order', 3, 8), wait('approval', 'change-order', 12, 20)] });
    expect(brief(r)).toEqual([['change-order', 'working', 0, 3], ['change-order', 'asking', 3, 8], ['change-order', 'working', 8, 12], ['intent-barrier', 'waiting', 12, 20], ['build', 'working', 20, null, 'now']]);
  });
  // @spec PLAY-010, PLAY-013
  it('shows a stop after the attempt that ended in it', () => {
    const r = run({ step: 'gate', stepStartedAt: at(30), steps: [attempt('deploy-dev', 0, 10, false)], waits: [wait('rescue', 'deploy-dev', 12, 29)] });
    expect(brief(r)).toEqual([['deploy-dev', 'working', 0, 10, 'failed'], ['deploy-dev', 'stopped', 12, 29], ['gate', 'working', 30, null, 'now']]);
  });
  // @spec PLAY-010
  it('has a stay for every attempt', () => {
    const r = run({ step: 'deploy-dev', stepStartedAt: at(40), steps: [attempt('build', 0, 10), attempt('gate', 10, 20, false), attempt('build', 20, 30, true, 2), attempt('gate', 30, 40, true, 2)] });
    expect(brief(r).map((s) => [s[0], s.includes('failed')])).toEqual([['build', false], ['gate', true], ['build', false], ['gate', false], ['deploy-dev', false]]);
  });
  // GitHub's clock is not the factory's.
  // @spec PLAY-014
  it('cuts times that overlap', () => {
    const r = run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [wait('approval', 'change-order', 5, 21)] });
    const stays = staysOf(r);
    for (const [i, s] of stays.entries()) {
      if (s.end) expect(Date.parse(s.end)).toBeGreaterThanOrEqual(Date.parse(s.start!));
      if (i) expect(Date.parse(s.start!)).toBeGreaterThanOrEqual(Date.parse(stays[i - 1]!.end!));
    }
  });
  // @spec PLAY-016
  it('does not know since when a run has been waiting', () => {
    expect(brief(run({ step: 'change-order', status: 'waiting-approval', stepStartedAt: at(0) }))).toEqual([['change-order', 'working', 0, null], ['intent-barrier', 'waiting', null, null, 'now']]);
    expect(brief(run({ step: 'build', status: 'waiting-answer', stepStartedAt: at(0) }))).toEqual([['build', 'working', 0, null], ['build', 'asking', null, null, 'now']]);
  });
  // Pins the factory's records as they really are.
  // @spec PLAY-010, PLAY-014
  it("makes sense of the factory's own runs", () => {
    for (const r of accept(sample)!.runs) {
      const stays = staysOf(r);
      expect(stays.filter((s) => s.present)).toHaveLength(r.status === 'ended' ? 0 : 1);
      if (r.outcome === 'shipped') expect(stays.map((s) => s.place)).toEqual(PLACES);
    }
  });
});

const player = (o: { reducedMotion?: boolean; madeUp?: boolean } = {}) => new Playback({ reducedMotion: false, ...o });
const crate = (p: Playback, now: number, id = 'app-T-1-1'): Crate | undefined => p.floor(now).crates.find((c) => c.run.id === id);
/** The places and states a crate is seen at between two moments, looking every 20 milliseconds. */
function seen(p: Playback, from: number, to: number, id?: string): string[] {
  const out: string[] = [];
  for (let t = from; t <= to; t += 20) {
    const w = crate(p, t, id)?.where;
    const is = !w ? 'gone' : w.kind === 'at' ? `${w.place} ${w.state}` : w.kind === 'way' ? (w.back ? 'back' : 'way') : w.kind;
    if (is !== out.at(-1)) out.push(is);
  }
  return out;
}
const launches = (p: Playback, from: number, to: number) => {
  let n = 0;
  for (let t = from, was: number | null = null; t <= to; t += 100) {
    const r = p.floor(t).rocket;
    if (r !== null && (was === null || r < was)) n++;
    was = r;
  }
  return n;
};

/** The thumbs up seen, each as its place, its kind and how long it was there, in seconds. */
const thumbs = (p: Playback, from: number, to: number) => {
  const out: { place: string; reviewed: boolean | null; seen: number }[] = [];
  let was = new Map<string, number>();
  for (let t = from; t <= to; t += 100) {
    const is = new Map<string, number>();
    for (const { place, reviewed, seconds } of p.floor(t).thumbs) {
      is.set(place, seconds);
      if (!was.has(place) || seconds < was.get(place)!) out.push({ place, reviewed, seen: 0 });
      out.findLast((o) => o.place === place)!.seen += 0.1;
    }
    was = is;
  }
  return out.map((o) => ({ ...o, seen: Math.round(o.seen) }));
};

describe('a thumbs up', () => {
  const now = ms(45);
  const waiting = run({ step: 'change-order', status: 'waiting-approval' });
  const approved = (w: Run['waits'][number], over: Partial<Run> = {}) => run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [w], ...over });
  const news = (before: Run, after: Run, o = {}) => {
    const p = player(o);
    p.update(feed([before], now), now);
    p.update(feed([after], now), now);
    return p;
  };
  // @spec PLAY-034
  it.each([[true, looked('change-order', 5, 20, true)], [false, looked('change-order', 5, 20, false)], [null, wait('approval', 'change-order', 5, 20)], [false, looked('change-order', 20, 20, false)]])('stands for four seconds once Andrei approved (reviewed: %s)', (reviewed, w) => {
    for (const o of [{}, { reducedMotion: true }]) expect(thumbs(news(waiting, approved(w), o), now, now + 20 * S)).toEqual([{ place: 'intent-barrier', reviewed, seen: 4 }]);
  });
  // @spec PLAY-034
  it('comes for a crate that was still on its way or worked on, and stays when more news comes', () => {
    const p = news(run({ step: 'change-order' }), waiting);
    p.update(feed([approved(looked('change-order', 20, 20, true))], now + S), now + S);
    expect(thumbs(p, now + S, now + 3 * S)).toMatchObject([{ place: 'intent-barrier', reviewed: true }]);
    p.update(feed([approved(looked('change-order', 20, 20, true), { step: 'gate', stepStartedAt: at(30), steps: [attempt('change-order', 0, 20), attempt('build', 20, 30)] })], now + 3 * S), now + 3 * S);
    expect(thumbs(p, now + 3 * S, now + 20 * S)).toEqual([{ place: 'intent-barrier', reviewed: true, seen: expect.closeTo(3, -0.5) }]);
    expect(thumbs(news(run({ step: 'change-order' }), approved(wait('approval', 'change-order', 5, 20))), now, now + 20 * S)).toHaveLength(1);
  });
  // @spec PLAY-034
  it('does not come for an approval that was refused', () => {
    const w = [looked('change-order', 5, 20, true)];
    const refused = [attempt('change-order', 0, 20, false)];
    expect(thumbs(news(waiting, run({ step: 'change-order', stepStartedAt: at(20), steps: refused, waits: w })), now, now + 20 * S)).toEqual([]);
    expect(thumbs(news(waiting, ended(run({ step: 'change-order', steps: refused, waits: w }), 'rejected', 20)), now, now + 20 * S)).toEqual([]);
  });
  // @spec PLAY-035
  it('does not come for what was already past', () => {
    const p = player();
    p.update(feed([approved(looked('change-order', 5, 20, true))], now), now);
    expect(thumbs(p, now, now + 20 * S)).toEqual([]);
    p.update(feed([approved(looked('change-order', 5, 20, true), { step: 'gate', stepStartedAt: at(30), steps: [attempt('change-order', 0, 20), attempt('build', 20, 30)] })], now), now);
    expect(thumbs(p, now, now + 20 * S)).toEqual([]);
  });
  // @spec PLAY-034
  it('gives way to a later one at the same place', () => {
    const b = (r: Run): Run => ({ ...r, id: 'b' });
    const p = player();
    p.update(feed([waiting, b(waiting)], now), now);
    p.update(feed([approved(looked('change-order', 5, 20, true)), b(waiting)], now), now);
    p.update(feed([approved(looked('change-order', 5, 20, true)), b(approved(looked('change-order', 5, 20, false)))], now + S), now + S);
    expect(p.floor(now + 2 * S).thumbs).toMatchObject([{ run: 'b', reviewed: false }]);
  });
  /** The page is hidden with the first runs and comes back to the others. */
  const back = (before: Run[], after: Run[], o: { hidden?: number; act?: (p: Playback) => void; from?: number } = {}) => {
    const from = o.from ?? now;
    const p = player();
    p.update(feed(before, from), from);
    o.act?.(p);
    p.floor(from);
    p.hidden(from);
    const then = from + (o.hidden ?? 61) * S;
    p.shown(then);
    p.update(feed(after, then), then);
    return { p, then };
  };
  const both = reached('deploy-prod', { waits: [looked('change-order', 14, 20, true), looked('preview', 54, 60, false)] });
  // @spec PLAY-036
  it('comes for what was approved while the page was hidden, and not for what was approved before', () => {
    const one = back([waiting], [approved(looked('change-order', 5, 20, true))]);
    expect(thumbs(one.p, one.then, one.then + 20 * S)).toEqual([{ place: 'intent-barrier', reviewed: true, seen: 4 }]);
    const two = back([waiting], [both]);
    expect(thumbs(two.p, two.then, two.then + 20 * S)).toEqual([{ place: 'intent-barrier', reviewed: true, seen: 4 }, { place: 'behavior-barrier', reviewed: false, seen: 4 }]);
    const second = back([reached('preview', { status: 'waiting-approval' })], [both]);
    expect(thumbs(second.p, second.then, second.then + 20 * S)).toEqual([{ place: 'behavior-barrier', reviewed: false, seen: 4 }]);
    const none = back([both], [both]);
    expect(thumbs(none.p, none.then, none.then + 20 * S)).toEqual([]);
    // of a run it had not seen, only what was approved after the file before was sent
    const fresh = back([], [{ ...both, id: 'new' }]);
    expect(thumbs(fresh.p, fresh.then, fresh.then + 20 * S)).toEqual([{ place: 'behavior-barrier', reviewed: false, seen: 4 }]);
  });
  // @spec PLAY-036
  it('is that of the attempt that ended last where several were approved at one place', () => {
    const early = approved(looked('change-order', 5, 20, true));
    const late = { ...approved(looked('change-order', 5, 30, false), { steps: [attempt('change-order', 0, 30)], stepStartedAt: at(30) }), id: 'late' };
    for (const after of [[early, late], [late, early]]) {
      const { p, then } = back([waiting, { ...waiting, id: 'late' }], after);
      expect(p.floor(then + S).thumbs).toMatchObject([{ place: 'intent-barrier', run: 'late', reviewed: false }]);
    }
  });
  // @spec PLAY-036, PLAY-040
  it('comes before the replay when the run has ended long ago, and the replay then begins at its start', () => {
    const from = ms(900);
    for (const before of [[shipped('old', 0), { ...shipped('a', 1000), status: 'waiting-approval', step: 'preview', outcome: null, endedAt: null, stepStartedAt: at(970), steps: shipped('a', 1000).steps.slice(0, 5), waits: shipped('a', 1000).waits.slice(0, 1) } as Run], [shipped('old', 0)]]) {
      const { p, then } = back(before, [shipped('old', 0), shipped('a', 1000)], { from, hidden: 300 * 60 });
      expect(p.floor(then).mode).toBe('live');
      expect(p.floor(then).thumbs.map((t) => [t.run, t.place])).toContainEqual(['a', 'behavior-barrier']);
      expect(p.floor(then + 3.9 * S).mode).toBe('live');
      const after = p.floor(then + 4.5 * S);
      expect(after.mode).toBe('replay');
      expect(after.replay!.moment).toBeCloseTo(0.5, 1);
    }
  });
  // @spec PLAY-036, PLAY-040
  it('does not end a replay the viewer chose', () => {
    const from = ms(900);
    const { p, then } = back([shipped('old', 0)], [shipped('old', 0), shipped('a', 1000)], { from, hidden: 300 * 60, act: (x) => x.choose('replay', from) });
    expect(p.floor(then).mode).toBe('replay');
  });
  /** The page stays in sight, has its last file before the outage at `from`, and the next one `outage` minutes later. */
  const found = (before: Run[], after: Run[], o: { act?: (p: Playback) => void; outage?: number } = {}) => {
    const from = ms(900);
    const p = player();
    p.update(feed(before, from), from);
    o.act?.(p);
    const then = from + (o.outage ?? 300) * 60 * S;
    p.update(feed(before, from, { state: 'unreachable' }), then - 5 * S);
    p.floor(then - 5 * S);
    p.update(feed(after, then), then);
    return { p, then };
  };
  const whole = shipped('a', 1000);
  const open: Run = { ...whole, status: 'waiting-approval', step: 'preview', outcome: null, endedAt: null, stepStartedAt: at(970), steps: whole.steps.slice(0, 5), waits: whole.waits.slice(0, 1) };
  /** When the replay begins, and where in the loop it then is, in seconds. */
  const replayed = (p: Playback, from: number) => {
    let t = from;
    while (p.floor(t).mode === 'live' && t < from + 60 * S) t += 100;
    return { after: (t - from) / S, moment: p.floor(t).replay!.moment };
  };
  // @spec PLAY-034, PLAY-040
  it('comes on the way of a crate whose run shipped while the page had lost the factory, before the replay', () => {
    const { p, then } = found([shipped('old', 0), open], [shipped('old', 0), whole]);
    expect(thumbs(p, then, then + 6 * S)).toEqual([{ place: 'behavior-barrier', reviewed: null, seen: 4 }]);
    const { after, moment } = replayed(p, then);
    expect(after).toBeGreaterThanOrEqual(4);
    expect(after).toBeLessThan(12);
    expect(p.floor(then + (after - 0.2) * S).crates.find((c) => c.run.id === 'a')!.where.kind).toBe('to-shelf');
    expect(moment).toBeLessThan(0.2);
  });
  // @spec PLAY-037, PLAY-040
  it('comes for a run that began and ended while the page had lost the factory, though no crate moves', () => {
    const { p, then } = found([shipped('old', 0)], [shipped('old', 0), whole]);
    expect(p.floor(then).crates.every((c) => c.where.kind === 'shelf')).toBe(true);
    expect(thumbs(p, then, then + 3.9 * S)).toMatchObject([{ place: 'intent-barrier' }, { place: 'behavior-barrier' }]);
    const { after, moment } = replayed(p, then);
    expect(after).toBeCloseTo(4, 1);
    expect(moment).toBeLessThan(0.2);
    // also when it cuts into a replay that is going on, but not one the viewer chose
    const chosen = found([shipped('old', 0)], [shipped('old', 0), whole], { act: (x) => x.choose('replay', ms(900)) });
    expect(chosen.p.floor(chosen.then).mode).toBe('replay');
  });
  // @spec PLAY-037
  it('is that of the attempt that ended last, of all runs that began and ended meanwhile', () => {
    for (const after of [[whole, shipped('b', 1010)], [shipped('b', 1010), whole]]) {
      const { p, then } = found([shipped('old', 0)], [shipped('old', 0), ...after]);
      expect(p.floor(then).thumbs.map((t) => [t.run, t.place]).sort()).toEqual([['b', 'behavior-barrier'], ['b', 'intent-barrier']]);
    }
  });
  // @spec PLAY-037
  it('does not come for an old run that a file brings back, nor with the first runs of all', () => {
    const old = found([shipped('old', 0)], [shipped('old', 0), shipped('older', 890)]);
    expect(thumbs(old.p, old.then, old.then + 3 * S)).toEqual([]);
    expect(old.p.floor(old.then).mode).toBe('replay');
    const p = player();
    p.update(feed([], now, { state: 'empty', sentAt: null }), now);
    p.update(feed([shipped('a', 0)], now + 5 * S), now + 5 * S);
    expect(p.floor(now + 5 * S)).toMatchObject({ mode: 'replay' });
  });
  // Pins feed § The made-up day.
  // @spec PLAY-037
  it('does not come for what was over before the made-up day starts again', () => {
    const p = player({ madeUp: true });
    const start = ms(0);
    const day = (since: number) => {
      const file = accept(JSON.parse(JSON.stringify(fileAt(start + Math.floor(since / LENGTH) * LENGTH, since % LENGTH))))!;
      p.update(feed(file.runs, start + since, { sentAt: file.sentAt }), start + since);
      return file.runs;
    };
    day(LENGTH - 5 * S);
    const over = day(LENGTH).filter((r) => r.status === 'ended').map((r) => r.id);
    expect(over.length).toBeGreaterThan(0);
    expect(p.floor(start + LENGTH).thumbs.filter((t) => over.includes(t.run))).toEqual([]);
  });
  // @spec PLAY-041
  it('comes for each approval of a replay, on the time of the replay', () => {
    const p = player();
    const old = ms(1000);
    p.update(feed([shipped('a', 100)], old), old);
    const { length } = p.floor(old).replay!;
    expect(thumbs(p, old, old + length * S - 1).map((t) => t.place)).toEqual(['intent-barrier', 'behavior-barrier']);
    let t = old;
    while (p.floor(t).thumbs.length === 0) t += 100;
    p.pause(t);
    expect(p.floor(t + 60 * S).thumbs).toHaveLength(1);
  });
});

describe('live', () => {
  const now = ms(45);
  // @spec PLAY-020, PLAY-028
  it('starts with every crate in place and no rocket', () => {
    const p = player();
    const old = reached('check-and-record', { id: 'b' });
    p.update(feed([reached('gate'), old], now), now);
    expect(crate(p, now)).toMatchObject({ arrived: true, where: { kind: 'at', place: 'gate', state: 'working', queue: 0 } });
    expect(launches(p, now, now + 20 * S)).toBe(0);
  });
  // @spec PLAY-021, PLAY-022
  it('takes two seconds to the next place', () => {
    const p = player();
    p.update(feed([reached('gate')], now), now);
    p.update(feed([reached('deploy-dev')], now + 5 * S), now + 5 * S);
    expect(crate(p, now + 6 * S)).toMatchObject({ arrived: false, where: { kind: 'way', from: 'gate', to: 'deploy-dev', back: false } });
    const w = crate(p, now + 6 * S)!.where;
    expect(w.kind === 'way' && w.progress).toBeCloseTo(0.5, 1);
    expect(crate(p, now + 7.05 * S)).toMatchObject({ arrived: true, where: { kind: 'at', place: 'deploy-dev' } });
  });
  // @spec PLAY-017, PLAY-021, PLAY-022, PLAY-026
  it('goes through all it missed, a second each, also back from a failed gate', () => {
    const p = player();
    const steps = reached('gate').steps;
    p.update(feed([reached('build')], now), now);
    p.update(feed([run({ step: 'deploy-dev', stepStartedAt: at(44), waits: reached('gate').waits, steps: [...steps, attempt('gate', 30, 34, false), attempt('build', 34, 40, true, 2), attempt('gate', 40, 44, true, 2)] })], now), now);
    expect(seen(p, now, now + 7 * S)).toEqual(['way', 'gate working', 'gate failed', 'back', 'build working', 'way', 'gate working', 'way', 'deploy-dev working']);
    // three stays of a second each, a second as failed, and the last way
    expect(crate(p, now + 5.9 * S)!.arrived).toBe(false);
    expect(crate(p, now + 6.05 * S)!.arrived).toBe(true);
  });
  // @spec PLAY-017
  it('stands failed for a second before it goes back', () => {
    const p = player();
    p.update(feed([reached('gate')], now), now);
    p.update(feed([reached('build', { stepStartedAt: at(45), steps: [...reached('gate').steps, attempt('gate', 30, 45, false)] })], now), now);
    expect(crate(p, now + 0.9 * S)!.where).toMatchObject({ kind: 'at', place: 'gate', state: 'failed' });
    expect(crate(p, now + 2 * S)!.where).toMatchObject({ kind: 'way', to: 'build', back: true, afterFailure: true });
    expect(crate(p, now + 3.05 * S)!.arrived).toBe(true);
  });
  // @spec PLAY-022
  it('shares eight seconds when it missed more than eight', () => {
    const p = player();
    p.update(feed([run()], now), now);
    p.update(feed([reached('check-and-record')], now), now);
    expect(crate(p, now + 7.5 * S)!.arrived).toBe(false);
    expect(crate(p, now + 10.1 * S)!.arrived).toBe(true);
  });
  // @spec PLAY-023
  it('goes on from where it is when news comes on the way', () => {
    const p = player();
    p.update(feed([reached('build')], now), now);
    p.update(feed([reached('gate')], now), now);
    const before = crate(p, now + S)!.where;
    p.update(feed([reached('deploy-dev')], now + S), now + S);
    expect(crate(p, now + S)!.where).toEqual(before);
    expect(seen(p, now + S, now + 8 * S)).toEqual(['way', 'gate working', 'way', 'deploy-dev working']);
  });
  // @spec PLAY-021
  it('goes on when an approval was given unseen', () => {
    const p = player();
    p.update(feed([run({ step: 'change-order', status: 'waiting-approval' })], now), now);
    p.update(feed([run({ step: 'build', stepStartedAt: at(20), steps: [attempt('change-order', 0, 20)], waits: [wait('approval', 'change-order', 20, 20)] })], now), now);
    expect(seen(p, now, now + 3 * S)).toEqual(['way', 'build working']);
  });
  // @spec PLAY-006
  it('queues crates in the order they came', () => {
    const p = player();
    p.update(feed([reached('gate', { id: 'late', stepStartedAt: at(40) }), reached('gate', { id: 'early', stepStartedAt: at(30) })], now), now);
    expect([crate(p, now, 'early')!.where, crate(p, now, 'late')!.where]).toMatchObject([{ queue: 0 }, { queue: 1 }]);
    p.update(feed([reached('gate', { id: 'late', stepStartedAt: at(40) }), reached('deploy-dev', { id: 'early' })], now), now);
    expect(crate(p, now + 3 * S, 'late')!.where).toMatchObject({ queue: 0 });
  });
  // @spec PLAY-025
  it('lets a new run enter at the start, but not one that ended long ago', () => {
    const p = player();
    p.update(feed([reached('gate', { id: 'other' })], now), now);
    p.update(feed([reached('gate', { id: 'other' }), run({ step: 'change-order', steps: [attempt('intake', 0, 0)] }), shipped('old', 40)], now), now);
    expect(crate(p, now)!.where).toMatchObject({ kind: 'way', from: 'entrance', to: 'intake' });
    expect(seen(p, now, now + 5 * S)).toEqual(['way', 'intake working', 'way', 'change-order working']);
    expect(crate(p, now, 'old')!.where.kind).toBe('shelf');
  });
  // @spec PLAY-027
  it('launches the rocket once when a production deploy has passed', () => {
    const p = player();
    p.update(feed([reached('deploy-prod')], now), now);
    p.update(feed([reached('check-and-record')], now), now);
    expect(launches(p, now, now + 10 * S)).toBe(1);
    p.update(feed([reached('check-and-record')], now + 15 * S), now + 15 * S);
    expect(launches(p, now + 15 * S, now + 40 * S)).toBe(0);
  });
  // @spec PLAY-027
  it('launches none when the deploy failed', () => {
    const p = player();
    p.update(feed([reached('deploy-prod')], now), now);
    p.update(feed([reached('deploy-prod', { status: 'stopped', stepStartedAt: at(70), steps: [...reached('deploy-prod').steps, attempt('deploy-prod', 60, 70, false)] })], now), now);
    expect(launches(p, now, now + 20 * S)).toBe(0);
  });
  // @spec PLAY-021, PLAY-029
  it('takes a shipped crate to the shelf, through all it missed', () => {
    const p = player();
    const end = ms(80);
    p.update(feed([reached('deploy-prod')], end), end);
    p.update(feed([shipped('app-T-1-1', 80)], end), end);
    expect(seen(p, end, end + 8 * S)).toEqual(['way', 'check-and-record working', 'to-shelf', 'shelf']);
    expect(launches(p, end, end + 8 * S)).toBe(1);
  });
  // @spec PLAY-030
  it.each<Outcome>(['rejected', 'abandoned', 'reverted'])('lifts a crate off the line when its run is %s', (outcome) => {
    const p = player();
    p.update(feed([reached('build')], now), now);
    p.update(feed([ended(reached('build'), outcome, 45)], now), now);
    expect(seen(p, now, now + 5 * S)).toEqual(['leaving', 'gone']);
  });
  // @spec PLAY-031
  it('has the fifteen latest shipped runs on the shelf', () => {
    const p = player();
    const old = Array.from({ length: 20 }, (_, i) => shipped(`s${i}`, i));
    p.update(feed([...old, ended(run({ id: 'no' }), 'rejected', 30), reached('gate')], now), now);
    const shelf = p.floor(now).crates.filter((c) => c.where.kind === 'shelf');
    expect(shelf.map((c) => c.run.id).sort()).toEqual(old.slice(5).map((r) => r.id).sort());
    expect(new Set(shelf.map((c) => c.where.kind === 'shelf' && c.where.slot)).size).toBe(15);
  });
  // @spec PLAY-024, PLAY-028
  it('puts everything in place after a minute out of sight', () => {
    const away = (seconds: number) => {
      const p = player();
      p.update(feed([reached('deploy-prod'), reached('build', { id: 'b' })], now), now);
      p.hidden(now);
      const back = now + seconds * S;
      p.shown(back);
      p.update(feed([reached('check-and-record'), ended(reached('build', { id: 'b' }), 'abandoned', 45), run({ id: 'new', step: 'build' })], back), back);
      return { p, back };
    };
    const long = away(61);
    expect(long.p.floor(long.back).crates.map((c) => [c.run.id, c.where.kind, c.arrived]).sort()).toEqual([['app-T-1-1', 'at', true], ['new', 'at', true]]);
    expect(launches(long.p, long.back, long.back + 15 * S)).toBe(0);
    const short = away(30);
    expect(crate(short.p, short.back)!.arrived).toBe(false);
  });
  // @spec PLAY-032
  it('knows when it does not know', () => {
    const p = player();
    p.update(feed([reached('gate')], now), now);
    expect(p.floor(now + 9 * S)).toMatchObject({ current: true, until: now + 9 * S });
    for (const state of ['unreachable', 'not-understood'] as const) {
      p.update(feed([reached('gate')], now, { state, knownUntil: now + 10 * S }), now + 30 * S);
      expect(p.floor(now + 60 * S)).toMatchObject({ current: false, until: now + 10 * S });
    }
  });
});

describe('replay', () => {
  const now = ms(1000);
  const five = Array.from({ length: 7 }, (_, i) => shipped(`r${i}`, 100 + i * 100));
  const replaying = (runs = five, o = {}) => {
    const p = player(o);
    p.update(feed(runs, now), now);
    return p;
  };
  // @spec PLAY-040
  it('waits for a crate that is still on its way, also of a run that was new when it had just ended', () => {
    const p = player();
    const end = ms(1000);
    p.update(feed([shipped('old', 0)], end), end + S);
    const then = end + 55 * S;
    p.update(feed([shipped('old', 0), shipped('a', 1000)], then), then);
    expect(p.floor(end + 61 * S)).toMatchObject({ mode: 'live' });
    const seen: string[] = [];
    let t = then;
    for (let f = p.floor(t); f.mode === 'live' && t < then + 60 * S; f = p.floor((t += 100))) seen.push(f.crates.find((c) => c.run.id === 'a')!.where.kind);
    // It got to the end, and the thumbs up of its last approval was not cut off either.
    expect(seen).toContain('to-shelf');
    expect(seen.at(-1)).toBe('shelf');
    expect(p.floor(t).replay!.moment).toBeLessThan(0.2);
  });
  // @spec PLAY-040, PLAY-045
  it('begins a minute after the last run ended, and ends when one opens', () => {
    const p = player();
    const end = ms(700);
    p.update(feed(five, end), end + 30 * S);
    expect(p.floor(end + 59 * S).mode).toBe('live');
    expect(p.floor(end + 61 * S).mode).toBe('replay');
    p.update(feed([...five, run({ startedAt: at(702), stepStartedAt: at(702) })], end + 100 * S), end + 100 * S);
    expect(p.floor(end + 100 * S)).toMatchObject({ mode: 'live', chosenByViewer: false, openRuns: 1 });
    // the one that just started enters the line
    expect(crate(p, end + 100 * S)!.where).toMatchObject({ kind: 'way', from: 'entrance' });
  });
  // @spec PLAY-041
  it('plays the five that ended last, oldest first, with their rockets, and starts again', () => {
    const p = replaying();
    const { length, runs } = p.floor(now).replay!;
    expect(runs.map((r) => r.id)).toEqual(['r2', 'r3', 'r4', 'r5', 'r6']);
    const order: string[] = [];
    for (let t = 0; t < length; t += 0.5) {
      const { replay, crates } = p.floor(now + t * S);
      if (replay!.playing && replay!.playing !== order.at(-1)) order.push(replay!.playing);
      expect(crates.filter((c) => c.where.kind !== 'shelf').length).toBeLessThanOrEqual(1);
    }
    expect(order).toEqual(['r2', 'r3', 'r4', 'r5', 'r6']);
    expect(launches(p, now, now + length * S - 1)).toBe(5);
    expect(p.floor(now + (length + 1) * S).replay).toMatchObject({ playing: 'r2', over: [] });
  });
  // @spec PLAY-041
  it('goes through all stays to the shelf or off the line', () => {
    const p = replaying([ended(run({ steps: [attempt('intake', 0, 1), attempt('change-order', 1, 5, false)], step: 'change-order' }), 'rejected', 5)]);
    expect(seen(p, now, now + p.floor(now).replay!.length * S - 100)).toEqual(['way', 'intake working', 'way', 'change-order working', 'leaving', 'gone']);
  });
  // @spec PLAY-042
  it('shortens stays within limits', () => {
    const r = ended(run({ step: 'gate', steps: [attempt('intake', 0, 0), attempt('build', 0, 4), attempt('gate', 4, 400)] }), 'abandoned', 400);
    const p = replaying([r]);
    const lasts = { intake: 0, build: 0, gate: 0 } as Record<string, number>;
    for (let t = 0; t < p.floor(now).replay!.length; t += 0.01) {
      const w = p.floor(now + t * S).crates[0]?.where;
      if (w?.kind === 'at') lasts[w.place]! += 0.01;
    }
    expect(lasts['intake']).toBeCloseTo(1.6, 1);
    expect(lasts['build']).toBeCloseTo(5.4, 1);
    expect(lasts['gate']).toBeCloseTo(13, 1);
  });
  // @spec PLAY-043
  it('has on the shelf what had shipped before', () => {
    const p = replaying();
    p.seekRun('r4', now);
    const shelf = p.floor(now + 100).crates.filter((c) => c.where.kind === 'shelf').map((c) => c.run.id);
    expect(shelf.sort()).toEqual(['r0', 'r1', 'r2', 'r3']);
  });
  // @spec PLAY-044, PLAY-046
  it('can be paused, moved and sped up, which makes it the choice of the viewer', () => {
    const open = [...five, run({ startedAt: at(1000), stepStartedAt: at(1000) })];
    for (const act of [(p: Playback) => p.pause(now), (p: Playback) => p.seek(20, now), (p: Playback) => p.speed(2, now), (p: Playback) => p.choose('replay', now)]) {
      const p = replaying();
      act(p);
      p.update(feed(open, now + S), now + S);
      expect(p.floor(now + S)).toMatchObject({ mode: 'replay', chosenByViewer: true, openRuns: 1 });
      p.choose('live', now + 2 * S);
      expect(p.floor(now + 2 * S).mode).toBe('live');
    }
    const p = replaying();
    p.pause(now + 3 * S);
    expect(p.floor(now + 60 * S).replay).toMatchObject({ moment: 3, paused: true });
    p.resume(now + 60 * S);
    p.speed(4, now + 61 * S);
    expect(p.floor(now + 63 * S).replay!.moment).toBeCloseTo(3 + 1 + 8);
    p.seek(p.floor(now).replay!.length - 1, now + 63 * S);
    expect(p.floor(now + 63 * S).replay!.over).toHaveLength(4);
  });
  // @spec PLAY-046
  it('leaves the floor live when that is chosen', () => {
    const p = replaying();
    p.choose('live', now);
    expect(p.floor(now + 500 * S)).toMatchObject({ mode: 'live', openRuns: 0 });
  });
  // @spec PLAY-052
  it('takes in a run that ended meanwhile at the next loop', () => {
    const p = replaying();
    const { length } = p.floor(now).replay!;
    p.update(feed([...five, shipped('new', 990)], now + S), now + S);
    expect(p.floor(now + 2 * S).replay!.runs.at(-1)!.id).toBe('r6');
    expect(p.floor(now + (length + 1) * S).replay!.runs.map((r) => r.id)).toEqual(['r3', 'r4', 'r5', 'r6', 'new']);
  });
  // @spec PLAY-033
  it('keeps the live floor going behind it', () => {
    const p = replaying();
    p.choose('replay', now);
    p.update(feed([...five, reached('gate')], now + S), now + S);
    p.choose('live', now + 60 * S);
    expect(crate(p, now + 60 * S)).toMatchObject({ arrived: true, where: { place: 'gate' } });
  });
  // @spec PLAY-047
  it('stands still for those who ask for less motion', () => {
    const p = replaying(five, { reducedMotion: true });
    expect(p.floor(now + 60 * S).replay).toMatchObject({ paused: true, moment: 0 });
    const live = player({ reducedMotion: true });
    live.update(feed([reached('deploy-prod')], now), now);
    live.update(feed([shipped('app-T-1-1', 1000)], now), now);
    expect(seen(live, now, now + 5 * S)).toEqual(['check-and-record working', 'shelf']);
    expect(launches(live, now, now + 10 * S)).toBe(0);
  });
  // @spec PLAY-048
  it('does not exist without runs', () => {
    expect(replaying([]).floor(now)).toMatchObject({ mode: 'live', crates: [], replay: null });
  });
  // @spec PLAY-048
  it('cannot be chosen before a run has ended, and the attempt is not remembered', () => {
    const open = reached('gate', { id: 'open' });
    const p = replaying([open]);
    p.choose('replay', now);
    expect(p.floor(now)).toMatchObject({ mode: 'live', chosenByViewer: false, replay: null });
    p.update(feed([open, shipped('s', 1000)], now + S), now + S);
    expect(p.floor(now + S)).toMatchObject({ mode: 'live', chosenByViewer: false });
    p.choose('replay', now + S);
    expect(p.floor(now + S).mode).toBe('replay');
  });
  // @spec PLAY-049
  it('comes only when chosen on the made-up day', () => {
    const p = replaying(five, { madeUp: true });
    expect(p.floor(now + 300 * S).mode).toBe('live');
    p.choose('replay', now);
    expect(p.floor(now).mode).toBe('replay');
  });
});

describe('the guided walk', () => {
  const now = ms(1000);
  /** Seconds after the walk began. */
  const s = (seconds: number) => now + seconds * S;
  const walking = (runs: Run[], o: { reducedMotion?: boolean } = {}, over = {}) => {
    const p = player(o);
    p.update(feed(runs, now, over), now);
    p.startWalk(now);
    return p;
  };
  /** Where the walk's crate is; null when it is not shown. */
  const crateAt = (p: Playback, seconds: number, id = 'a') => {
    const w = p.floor(s(seconds)).crates.find((c) => c.run.id === id)?.where;
    return !w ? null : w.kind === 'at' ? [w.place, w.state] : w.kind === 'way' ? [w.from, '>', w.to] : [w.kind];
  };
  const plain = shipped('a', 80);
  /** When each stop of a plain run begins, and the end. */
  const STARTS = [0, 7, 14, 22, 29, 36, 43, 50, 58, 66, 73];
  // Failed at the gate, went back, and waited for the second approval twice.
  const messy: Run = {
    ...plain, steps: [
      attempt('intake', 0, 1), attempt('change-order', 1, 10), attempt('build', 10, 15), attempt('gate', 15, 20, false), attempt('build', 20, 25, true, 2), attempt('gate', 25, 30, false, 2), attempt('build', 30, 35, true, 3),
      attempt('gate', 35, 40, true, 3), attempt('deploy-dev', 40, 41), attempt('preview', 41, 50, false), attempt('build', 50, 55, true, 4), attempt('gate', 55, 60, true, 4), attempt('deploy-dev', 60, 61, true, 2),
      attempt('preview', 61, 70, true, 2), attempt('deploy-prod', 70, 75), attempt('check-and-record', 75, 80),
    ],
    waits: [looked('change-order', 4, 10, true), wait('approval', 'preview', 45, 50), looked('preview', 65, 65, false)],
  };

  // @spec PLAY-060
  it('follows the run that shipped last, alone on the line, with what had shipped before it on the shelf', () => {
    const p = walking([shipped('old', 50), shipped('b', 200), { ...shipped('c', 300), outcome: 'reverted' }, reached('build', { id: 'open' })]);
    const f = p.floor(s(3));
    expect(f).toMatchObject({ mode: 'walk', current: true, replay: null, walk: { run: { id: 'b' }, paused: false } });
    expect(f.crates.map((c) => [c.run.id, c.where.kind])).toEqual([['b', 'at'], ['old', 'shelf']]);
  });
  // @spec PLAY-060
  it('does not begin when nothing has shipped', () => {
    const p = walking([reached('build', { id: 'open' }), { ...shipped('c', 300), outcome: 'rejected' }]);
    expect(p.floor(now)).toMatchObject({ mode: expect.not.stringMatching('walk'), walk: null });
  });
  // @spec PLAY-060
  it('keeps to its run as it was, without a title that was held back', () => {
    const p = walking([plain]);
    p.update(feed([{ ...plain, outcome: 'reverted', title: 'Another' }, shipped('later', 990)], s(3)), s(3));
    expect(p.floor(s(4)).walk!.run).toEqual(plain);
    p.update(feed([{ ...plain, title: null }], s(5)), s(5));
    expect(p.floor(s(6)).walk!.run).toEqual({ ...plain, title: null });
    p.update(feed([], s(7)), s(7));
    expect(p.floor(s(8)).walk!.run).toEqual({ ...plain, title: null });
    expect(p.floor(s(8)).crates.map((c) => c.run.id)).toEqual(['a']);
  });
  // @spec PLAY-061
  it('stops at each place once, longer where there is more to see or to say', () => {
    const p = walking([plain]);
    STARTS.slice(0, 10).forEach((from, i) => {
      for (const at of [from, STARTS[i + 1]! - 0.01]) expect(p.floor(s(at)).walk!.stop).toMatchObject({ place: PLACES[i], number: i + 1 });
    });
    expect(p.floor(s(73)).walk!.stop).toBeNull();
    // the gate and the second approval, from which it went back
    const lasts = (run: Run) => PLACES.map((place) => Array.from({ length: 1000 }, (_, i) => i / 10).filter((x) => walking([run]).floor(s(x)).walk!.stop?.place === place).length / 10);
    expect(lasts(messy)).toEqual([7, 7, 8, 7, 8, 7, 7, 8, 8, 7]);
  });
  // @spec PLAY-062
  it('leads the crate through the places, on from an approval and the rocket in the middle of the stop', () => {
    const p = walking([plain]);
    expect(crateAt(p, 1)).toEqual(['entrance', '>', 'intake']);
    PLACES.forEach((place, i) => {
      const next = PLACES[i + 1];
      const early = ['intent-barrier', 'behavior-barrier', 'deploy-prod'].includes(place);
      expect(crateAt(p, STARTS[i]! + 2)).toEqual([place, place.endsWith('barrier') ? 'waiting' : 'working']);
      expect(crateAt(p, STARTS[i]! + 3.9)).toEqual([place, place.endsWith('barrier') ? 'waiting' : 'working']);
      if (!next) return;
      const leaves = early ? STARTS[i]! + 4 : STARTS[i + 1]!;
      expect(crateAt(p, leaves + 1)).toEqual([place, '>', next]);
      expect(crateAt(p, leaves + 2)![0]).toBe(next);
    });
  });
  // @spec PLAY-062
  it('shows the thumbs up and the rocket on its own time', () => {
    const p = walking([messy]);
    const thumbs = (x: number) => p.floor(s(x)).thumbs.map((t) => [t.place, t.reviewed, +t.seconds.toFixed(1)]);
    expect(thumbs(17.9)).toEqual([]);
    expect(thumbs(19)).toEqual([['intent-barrier', true, 1]]);
    expect(thumbs(22.1)).toEqual([]);
    expect(thumbs(56)).toEqual([['behavior-barrier', false, 1]]);
    expect([62.9, 64, 80].map((x) => p.floor(s(x)).rocket)).toEqual([null, 1, null]);
    p.pauseWalk(s(64));
    expect(p.floor(s(500)).rocket).toBe(1);
  });
  // @spec PLAY-062
  it('claims no approval the record does not hold', () => {
    const p = walking([{ ...plain, waits: [] }]);
    for (let x = 0; x < 80; x += 0.5) expect(p.floor(s(x)).thumbs).toEqual([]);
    expect(p.floor(s(15)).walk!.stop).toMatchObject({ place: 'intent-barrier', stood: false, approval: null });
  });
  // @spec PLAY-062, PLAY-061
  it('passes places the run never stood at', () => {
    // approved before it was shown, and a project without the gate
    const p = walking([{ ...plain, steps: plain.steps.filter((x) => x.step !== 'gate'), waits: [looked('change-order', 15, 15, true), plain.waits[1]!] }]);
    expect(crateAt(p, 17)).toEqual(['change-order', 'working']);
    expect(crateAt(p, 19)).toEqual(['change-order', '>', 'build']);
    expect(p.floor(s(19)).thumbs).toMatchObject([{ place: 'intent-barrier', reviewed: true }]);
    expect(p.floor(s(19)).needed).toEqual([]);
    // the gate's stop lasts from 29 to 37
    expect(p.floor(s(36.9)).walk!.stop).toMatchObject({ place: 'gate', stood: false });
    expect(crateAt(p, 30)).toEqual(['build', '>', 'deploy-dev']);
    expect(crateAt(p, 32)).toEqual(['deploy-dev', 'working']);
  });
  // @spec PLAY-062
  it('shows no crate before the first place the run stood at', () => {
    const p = walking([{ ...plain, steps: plain.steps.slice(1), startedAt: at(10) }]);
    expect(p.floor(s(0)).walk!.stop).toMatchObject({ place: 'intake', stood: false });
    expect(crateAt(p, 5)).toBeNull();
    expect(crateAt(p, 9)).toEqual(['entrance', '>', 'change-order']);
  });
  // @spec PLAY-009, PLAY-062
  it('needs a person while the crate waits for an approval', () => {
    const p = walking([plain], {}, { line: DESCRIBED });
    expect(p.floor(s(17))).toMatchObject({ needed: ['intent-barrier'], people: ['intent-barrier', 'behavior-barrier'] });
    expect(p.floor(s(19)).needed).toEqual([]);
  });
  // @spec PLAY-063
  it('stands still while it is paused or the page is hidden', () => {
    const p = walking([plain]);
    p.pauseWalk(s(10));
    expect(p.floor(s(300))).toMatchObject({ walk: { paused: true, stop: { number: 2 } } });
    p.hidden(s(300));
    p.shown(s(400));
    expect(p.floor(s(500)).walk).toMatchObject({ paused: true, stop: { number: 2 } });
    p.resumeWalk(s(500));
    expect(p.floor(s(503.9)).walk!.stop!.number).toBe(2);
    expect(p.floor(s(504.1)).walk!.stop!.number).toBe(3);
    p.hidden(s(505));
    p.shown(s(900));
    expect(p.floor(s(900)).walk!.stop!.number).toBe(3);
    expect(p.floor(s(908)).walk!.stop!.number).toBe(4);
  });
  // @spec PLAY-063
  it('ends with the crate on the shelf and stays there until it is started again', () => {
    const p = walking([shipped('old', -50), plain]);
    expect(crateAt(p, 74)).toEqual(['to-shelf']);
    expect(p.floor(s(5000))).toMatchObject({ mode: 'walk', walk: { stop: null }, crates: [{ run: { id: 'old' }, where: { kind: 'shelf', slot: 0 } }, { run: { id: 'a' }, where: { kind: 'shelf', slot: 1 } }] });
    p.update(feed([plain, shipped('new', 900)], s(5000)), s(5000));
    p.startWalk(s(5001));
    expect(p.floor(s(5001)).walk).toMatchObject({ run: { id: 'new' }, stop: { number: 1 } });
  });
  // @spec PLAY-064, PLAY-045
  it('gives back a live floor as it would have been', () => {
    const [before, after] = [reached('build', { id: 'open' }), reached('gate', { id: 'open' })];
    const plays = [false, true].map((walks) => {
      const p = player();
      p.update(feed([plain, before], now), now);
      if (walks) p.startWalk(s(1));
      p.update(feed([plain, after], s(5)), s(5));
      if (walks) {
        expect(p.floor(s(6)).mode).toBe('walk');
        p.leaveWalk(s(6));
      }
      return [6, 7, 20].map((x) => p.floor(s(x)));
    });
    expect(plays[1]).toEqual(plays[0]);
    expect(plays[1]![0]).toMatchObject({ mode: 'live', walk: null });
  });
  // @spec PLAY-064, PLAY-040
  it('gives back a replay at the moment it had, paused if it was', () => {
    for (const paused of [false, true]) {
      const p = player();
      p.update(feed([plain], now), now);
      if (paused) p.pause(s(4));
      const { moment } = p.floor(s(5)).replay!;
      p.startWalk(s(5));
      p.update(feed([plain], s(30)), s(30));
      p.leaveWalk(s(60));
      expect(p.floor(s(60)).replay).toMatchObject({ paused });
      expect(p.floor(s(60)).replay!.moment).toBeCloseTo(moment, 5);
      expect(p.floor(s(62)).replay!.moment).toBeCloseTo(moment + (paused ? 0 : 2), 5);
    }
  });
  // @spec PLAY-065
  it('says of each place whether the run stood there, how often it went back and what approval is recorded', () => {
    const p = walking([messy]);
    const stop = (place: string) => Array.from({ length: 90 }, (_, x) => p.floor(s(x)).walk!.stop).find((x) => x?.place === place);
    expect(stop('build')).toMatchObject({ stood: true, sentBack: 0, approval: null });
    expect(stop('gate')).toMatchObject({ stood: true, sentBack: 2, approval: null });
    expect(stop('intent-barrier')).toMatchObject({ stood: true, sentBack: 0, approval: { reviewed: true } });
    // It waited here once and did not pass, and was then approved before it was shown.
    expect(stop('behavior-barrier')).toMatchObject({ stood: true, sentBack: 1, approval: { reviewed: false } });
    expect(stop('preview')).toMatchObject({ stood: true, sentBack: 0, approval: null });
  });
  // @spec PLAY-065, PLAY-062
  it('says whether the thumbs up of a stop has appeared, from the same moment as the picture shows it', () => {
    for (const o of [{}, { reducedMotion: true }]) for (const run of [plain, messy]) {
      const p = walking([run], o);
      const moments: number[] = [];
      let was = false;
      for (let x = 0; x < 90; x += 0.1) {
        const { walk, thumbs } = p.floor(s(x));
        if (walk!.approved && !was) moments.push(Math.round(x * 10) / 10);
        was = walk!.approved;
        if (thumbs.length && thumbs[0]!.place === walk!.stop?.place) expect([x, walk!.approved]).toEqual([x, true]);
        if (walk!.approved) expect([walk!.stop!.place, walk!.stop!.approval]).toEqual([expect.stringMatching('barrier'), expect.anything()]);
      }
      expect([run === messy, moments.length]).toEqual([run === messy, 2]);
    }
    const p = walking([plain]);
    expect([14, 17.9, 18.1, 21.9, 22.1].map((x) => p.floor(s(x)).walk!.approved)).toEqual([false, false, true, true, false]);
    const without = walking([{ ...plain, waits: [] }]);
    for (let x = 0; x < 80; x += 0.5) expect(without.floor(s(x)).walk!.approved).toBe(false);
  });
  // @spec PLAY-066
  it('changes place without a way in between when less motion is asked for', () => {
    const p = walking([plain], { reducedMotion: true });
    for (let x = 0; x < 80; x += 0.25) {
      const f = p.floor(s(x));
      expect(f.rocket).toBeNull();
      expect(f.crates.every((c) => c.where.kind === 'at' || c.where.kind === 'shelf')).toBe(true);
    }
    expect(crateAt(p, 0)).toEqual(['intake', 'working']);
    expect(crateAt(p, 18.1)).toEqual(['build', 'working']);
    expect(p.floor(s(72.9)).walk!.stop!.number).toBe(10);
  });
});

describe('truth', () => {
  // @spec PLAY-050, PLAY-051
  it("shows of the factory's runs only what their records say, and the same each time", () => {
    const runs = accept(sample)!.runs;
    const now = Date.parse(sample.sentAt) + 3_600_000;
    const play = () => {
      const p = player();
      p.update(feed(runs.filter((r) => r.status === 'ended'), now), now);
      return Array.from({ length: 600 }, (_, i) => p.floor(now + i * 500));
    };
    const floors = play();
    expect(play()).toEqual(floors);
    for (const { crates } of floors)
      for (const { run: r, where } of crates)
        if (where.kind === 'at') expect(staysOf(r).some((s) => s.place === where.place && (s.state === where.state || (where.state === 'failed' && s.failed)))).toBe(true);
  });
  it('knows when a run changed last', () => {
    expect(changedAt(reached('gate'))).toBe(ms(30));
    expect(changedAt(shipped('x', 90))).toBe(ms(90));
  });
});

describe('a place that is free for a show', () => {
  const crate = (where: Where): Crate => ({ run: run(), where, arrived: true });
  const floor = (wheres: Where[], over: Partial<Floor> = {}): Floor => ({ line: LINE, mode: 'live', chosenByViewer: false, current: true, until: 0, openRuns: 0, crates: wheres.map(crate), rocket: null, people: [], needed: [], thumbs: [], replay: null, walk: null, ...over });
  const at = (place: Place, queue = 0, state: 'working' | 'waiting' | 'asking' | 'stopped' | 'failed' = 'working'): Where => ({ kind: 'at', place, state, queue });
  const way = (from: Place | 'entrance', to: Place, back = false): Where => ({ kind: 'way', from, to, progress: 0.5, back, afterFailure: false });
  const taken = (wheres: Where[], over?: Partial<Floor>) => PLACES.filter((p) => !isFree(p, floor(wheres, over)));

  // @spec PLAY-053
  it.each<[string, Where[], Place[]]>([
    ['no crate', [], []],
    ['a crate on the shelf', [{ kind: 'shelf', slot: 3 }], []],
    ['a crate at a place, whatever its state', [at('build'), at('gate', 0, 'asking'), at('preview', 0, 'stopped'), at('behavior-barrier', 0, 'waiting')], ['build', 'gate', 'preview', 'behavior-barrier']],
    ['two in a queue', [at('build'), at('build', 1)], ['build']],
    ['three in a queue', [at('build'), at('build', 1), at('build', 2)], ['intent-barrier', 'build']],
    ['a longer queue', [at('build', 4)], ['intent-barrier', 'build']],
    ['a queue at the first place', [at('intake', 2)], ['intake']],
    ['a way to the next place', [way('build', 'gate')], ['build', 'gate']],
    ['a way past places a project leaves out', [way('change-order', 'gate')], ['change-order', 'intent-barrier', 'build', 'gate']],
    ['a way from the entrance', [way('entrance', 'change-order')], ['intake', 'change-order']],
    ['the return rail', [way('gate', 'build', true)], ['build', 'gate']],
    ['a way back through the air', [way('preview', 'change-order', true)], ['change-order', 'intent-barrier', 'build', 'gate', 'deploy-dev', 'preview']],
    ['a way to the shelf', [{ kind: 'to-shelf', from: 'deploy-prod', progress: 0.5 }], ['deploy-prod', 'check-and-record']],
    ['a crate that leaves the line', [{ kind: 'leaving', from: 'preview', progress: 0.5 }], ['preview']],
  ])('%s', (_what, wheres, places) => {
    expect(taken(wheres)).toEqual(places);
  });
  // @spec PLAY-053
  it('is not one with a thumbs up above it, nor the pad after a launch', () => {
    expect(taken([], { rocket: 9.9 })).toEqual(['deploy-prod']);
    expect(taken([], { thumbs: [{ place: 'preview', reviewed: null, seconds: 1, run: 'a', given: '2026-12-01T12:00:00.000Z', waited: true }] })).toEqual(['preview']);
  });
  // @spec PLAY-053
  it('is found so on a floor of playback itself, live and in a replay', () => {
    const p = new Playback({ reducedMotion: false });
    p.update(feed([reached('gate', { id: 'a' })], ms(99)), ms(99));
    expect(PLACES.filter((x) => !isFree(x, p.floor(ms(99))))).toEqual(['gate']);
    p.update(feed([reached('gate', { id: 'a' }), shipped('b', 98)], ms(99.1)), ms(99.1));
    p.choose('replay', ms(99.1));
    const { length } = p.floor(ms(99.1)).replay!;
    const pad = (moment: number) => {
      p.seek(moment, ms(99.1));
      const f = p.floor(ms(99.1));
      return { rocket: f.rocket, free: isFree('deploy-prod', f) };
    };
    const moments = Array.from({ length: 400 }, (_, i) => pad((i / 400) * length));
    expect(moments.some((m) => m.rocket !== null)).toBe(true);
    for (const m of moments) if (m.rocket !== null) expect(m.free).toBe(false);
    expect(moments[0]!.free).toBe(true);
  });
  // Pins scene § The line: the first two crates of a queue are drawn clear of the machine or barrier before.
  // @spec PLAY-053
  it('has room beside the first two crates of the next queue', () => {
    const half = 1.12 / 2;
    PLACES.slice(1).forEach((next, i) => {
      const before = PLACES[i]!;
      const { room } = buildMachine(new Stage(), new Layout(LINE), before);
      const where = at(next, 1);
      expect(isFree(before, floor([where]))).toBe(true);
      const { x, z } = crateLook(crate(where), { layout: new Layout(LINE), color: '', reducedMotion: false }).at;
      // the next place is on the other row only after the gate, where the belt's bend lies in between
      const clear = x - half > room.max.x || x + half < room.min.x || Math.abs(z - room.getCenter(room.min.clone()).z) > 3;
      expect([before, clear]).toEqual([before, true]);
    });
  });
});
