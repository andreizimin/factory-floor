import { describe, expect, it } from 'vitest';
import type { Run } from '../feed/format';
import { Playback } from '../playback/playback';
import { at, attempt, describedAs, DESCRIBED, feed, LINE, lineFrom, LONGER, looked, ms, PLACES, placesFrom, reached, run, shipped, SHORTER, wait } from '../testing/runs';
import { boxesOf, homeOf, rowsOf, type Box, type BoxName } from './flat';

/** The floor that playback gives for these runs, and the boxes of it. */
const floorOf = (runs: Run[], now = ms(90), over: Parameters<typeof feed>[2] = {}) => {
  const p = new Playback({ reducedMotion: false });
  p.update(feed(runs, now, over), now);
  return p;
};
const box = (boxes: Box[], name: BoxName): Box => boxes.find((b) => b.name === name)!;
const inside = (boxes: Box[]) => Object.fromEntries(boxes.filter((b) => b.tickets.length).map((b) => [b.name, b.tickets.map((t) => [t.run.id, t.words, t.tone])]));
const live = (runs: Run[], chosen: string | null = null, now = ms(90)) => boxesOf(floorOf(runs, now).floor(now), runs, chosen);

describe('the boxes', () => {
  // Pins playback § Places (PLAY-001, PLAY-008).
  // @spec FLAT-001, FLAT-002
  it('are the places in their order and "Shipped", and say where a person always decides', () => {
    const now = ms(90);
    const boxes = boxesOf(floorOf([], now, { line: DESCRIBED }).floor(now), [], null);
    expect(boxes.map((b) => b.name)).toEqual([...PLACES, 'shipped']);
    expect(boxes.filter((b) => b.decides).map((b) => b.name)).toEqual(['intent-barrier', 'behavior-barrier']);
    expect(boxesOf(floorOf([], now, { line: lineFrom(LONGER) }).floor(now), [], null).map((b) => b.name)).toEqual([...placesFrom(LONGER).all, 'shipped']);
  });
  // Pins board § The list of tickets (BOARD-079).
  // @spec FLAT-003, FLAT-004
  it('hold each open ticket where it is, with its state', () => {
    const runs = [
      reached('build', { id: 'works' }), reached('change-order', { id: 'waits', status: 'waiting-approval' }), reached('preview', { id: 'waits-too', status: 'waiting-approval' }),
      reached('gate', { id: 'asks', status: 'waiting-answer' }), reached('deploy-prod', { id: 'stopped', status: 'stopped' }),
      reached('preview', { id: 'reviewed', review: { startedAt: at(62), of: 4, done: 3 } } as Partial<Run>),
    ];
    expect(inside(live(runs))).toEqual({
      'intent-barrier': [['waits', 'Waiting for Andrei', 'needs']], build: [['works', 'Working', 'plain']], gate: [['asks', 'Waiting for an answer from Andrei', 'needs']],
      preview: [['reviewed', 'Working, 3 of 4 reviewers done', 'plain']], 'behavior-barrier': [['waits-too', 'Waiting for Andrei', 'needs']], 'deploy-prod': [['stopped', 'Stopped, needs Andrei', 'needs']],
    });
  });
  // Pins playback § Live: the floor is playback's own.
  // @spec FLAT-003, FLAT-004, FLAT-014
  it('hold a ticket on its way in the box it goes to, after those that are there, and one that failed until it goes back', () => {
    const before = [reached('build', { id: 'a', ticket: 'A' }), reached('gate', { id: 'b', ticket: 'B' })];
    const now = ms(45);
    const p = floorOf(before, now);
    const failed = { ...before[1]!, step: 'build', stepStartedAt: at(44), steps: [...before[1]!.steps, attempt('gate', 40, 44, false)] } as Run;
    const after = [reached('gate', { id: 'a', ticket: 'A' }), reached('gate', { id: 'c', ticket: 'C' }), failed];
    p.update(feed(after, now), now);
    const seen = new Set<string>();
    for (let s = 0; s < 20; s += 0.25) {
      const floor = p.floor(now + s * 1000);
      const boxes = boxesOf(floor, after, null);
      expect(boxes.flatMap((b) => b.tickets).map((t) => t.run.id).sort()).toEqual(floor.crates.map((c) => c.run.id).sort());
      for (const b of boxes) {
        for (const t of b.tickets) seen.add(`${t.run.id} ${b.name} ${t.words} ${t.tone}`);
        const ways = b.tickets.map((t) => /way|back/.test(t.words));
        expect(ways).toEqual([...ways].sort((x, y) => Number(x) - Number(y)));
      }
    }
    for (const s of ['a gate On its way here plain', 'a gate Working plain', 'b gate Did not pass failed', 'b build Sent back here plain', 'b build Working plain']) expect([...seen]).toContain(s);
  });
  // @spec FLAT-003, FLAT-005
  it('hold the five that shipped last, the latest first, with one on its way there before them, and one that leaves where it was', () => {
    const old = Array.from({ length: 7 }, (_, i) => shipped(`s${i}`, i));
    const open = reached('check-and-record', { id: 'new' });
    const gone = reached('build', { id: 'gone' });
    const now = ms(81);
    const p = floorOf([...old, open, gone], now);
    const after = [...old, { ...shipped('new', 80), startedAt: open.startedAt }, { ...gone, status: 'ended', outcome: 'abandoned', endedAt: at(81) } as Run];
    p.update(feed(after, now), now);
    const first = boxesOf(p.floor(now + 1000), after, null);
    expect(box(first, 'shipped').tickets.map((t) => [t.run.id, t.words])).toEqual([['new', 'On its way here'], ...['s6', 's5', 's4', 's3', 's2'].map((id) => [id, ''])]);
    expect(box(first, 'build').tickets.map((t) => [t.run.id, t.words])).toEqual([['gone', 'Given up']]);
    const later = boxesOf(p.floor(now + 30_000), after, null);
    expect(box(later, 'shipped').tickets.map((t) => t.run.id)).toEqual(['new', 's6', 's5', 's4', 's3']);
    expect(box(later, 'build').tickets).toEqual([]);
  });
  // Pins playback § Live (PLAY-034) and board § Choosing a run (BOARD-027).
  // @spec FLAT-006
  it('say how an approval ended for as long as its thumbs up stands', () => {
    const now = ms(45);
    const p = floorOf([reached('change-order', { ticket: 'ZZF-7', status: 'waiting-approval' })], now);
    const after = [reached('build', { ticket: 'ZZF-7', waits: [looked('change-order', 14, 20, true)] })];
    p.update(feed(after, now), now);
    expect(box(boxesOf(p.floor(now + 500), after, null), 'intent-barrier').thumb).toBe('ZZF-7: Reviewed and approved');
    expect(box(boxesOf(p.floor(now + 5000), after, null), 'intent-barrier').thumb).toBeNull();
  });
});

describe('a chosen run', () => {
  const stood = (r: Run) => Object.fromEntries(live([r], r.id).filter((b) => b.name !== 'shipped').map((b) => [b.name, b.stood]));
  const went = (r: Run) => live([r], r.id).filter((b) => b.wentOn).map((b) => b.name);
  /** Sent back from the gate twice and from the preview once, with both approvals. */
  const back = run({
    id: 'b', step: 'preview', stepStartedAt: at(60), status: 'running',
    steps: [attempt('intake', 0, 1), attempt('change-order', 1, 5), attempt('build', 5, 10), attempt('gate', 10, 11, false), attempt('build', 11, 20), attempt('gate', 20, 21, false), attempt('build', 21, 30), attempt('gate', 30, 31), attempt('deploy-dev', 31, 32), attempt('preview', 32, 40, false), attempt('build', 40, 50), attempt('gate', 50, 51), attempt('deploy-dev', 51, 60)],
    waits: [looked('change-order', 3, 5, false)],
  });
  // Pins board § Choosing a run (BOARD-023, BOARD-025, BOARD-027) and playback § The guided walk (PLAY-065).
  // @spec FLAT-007
  it('has in every box how it stands there', () => {
    expect(stood(back)).toEqual({
      intake: ['Passed'], 'change-order': ['Passed'], 'intent-barrier': ['Approved without looking'], build: ['Passed'], gate: ['Passed', 'Sent back from here twice'], 'deploy-dev': ['Passed'],
      preview: ['Now: Working', 'Sent back from here once'], 'behavior-barrier': ['Not reached'], 'deploy-prod': ['Not reached'], 'check-and-record': ['Not reached'],
    });
    expect(stood(reached('preview', { status: 'waiting-approval' }))).toMatchObject({ 'behavior-barrier': ['Now: Waiting for Andrei'], 'deploy-prod': ['Not reached'] });
    expect(stood({ ...reached('build'), status: 'ended', outcome: 'abandoned', endedAt: at(25) })).toMatchObject({ build: ['Interrupted'], gate: ['Not reached'] });
  });
  // @spec FLAT-007
  it('did not stop at a barrier it was approved for before, and says so of a place it went past', () => {
    const early = { ...shipped('e', 80), waits: [wait('approval', 'change-order', 14, 14)] };
    expect(stood(early)).toMatchObject({ 'intent-barrier': ['Approved'], 'behavior-barrier': ['Did not stop here'], 'check-and-record': ['Passed'] });
  });
  // @spec FLAT-008
  it('marks the arrows it went over, also past a place it did not stop at, and the one back', () => {
    expect(went(back)).toEqual(['intake', 'change-order', 'intent-barrier', 'build', 'gate', 'deploy-dev']);
    expect(live([back], 'b').filter((b) => b.wentBack).map((b) => b.name)).toEqual(['gate']);
    expect(went({ ...shipped('e', 80), waits: [] })).toEqual([...PLACES]);
    expect(live([shipped('e', 80)], 'e').some((b) => b.wentBack)).toBe(false);
    expect(went({ ...reached('build'), status: 'ended', outcome: 'abandoned', endedAt: at(25) })).toEqual(['intake', 'change-order', 'intent-barrier']);
  });
  // @spec FLAT-007, FLAT-014
  it('is its whole record also in a replay, while the tickets are where the replay has them', () => {
    const runs = [shipped('x', 100), shipped('y', 200)];
    const p = floorOf(runs, ms(900));
    p.seekRun('y', ms(900));
    const floor = p.floor(ms(900) + 100);
    const boxes = boxesOf(floor, runs, 'y');
    expect(box(boxes, 'check-and-record').stood).toEqual(['Passed']);
    expect(boxes.flatMap((b) => b.tickets.map((t) => [t.run.id, b.name]))).toEqual([['y', 'intake'], ['x', 'shipped']]);
  });
  // Pins playback § The guided walk.
  // @spec FLAT-014
  it('shows the ticket of the guided walk at its stop', () => {
    const runs = [shipped('x', 30)];
    const p = floorOf(runs, ms(900));
    p.startWalk(ms(900));
    const floor = p.floor(ms(900) + 4000);
    expect(floor.walk!.stop!.place).toBe('intake');
    expect(inside(boxesOf(floor, runs, null))).toEqual({ intake: [['x', 'Working', 'plain']] });
  });
  // @spec FLAT-012, FLAT-007, FLAT-008
  it('has its home where it is, where it ended, or in "Shipped"', () => {
    expect([reached('gate'), reached('preview', { status: 'waiting-approval' }), shipped('a', 1), { ...reached('build'), status: 'ended', outcome: 'abandoned', endedAt: at(25) } as Run].map((r) => homeOf(r, LINE))).toEqual(['gate', 'behavior-barrier', 'shipped', 'build']);
    // on a line that has lost the step it ended at, and one that has none of its steps
    const gone = { ...reached('deploy-dev'), status: 'ended', outcome: 'abandoned', endedAt: at(45) } as Run;
    expect([SHORTER, describedAs('news')].map((f) => homeOf(gone, placesFrom(f)))).toEqual(['gate', null]);
    const boxes = boxesOf(floorOf([gone], ms(90), { line: lineFrom(SHORTER) }).floor(ms(90)), [gone], gone.id);
    expect([box(boxes, 'gate').stood, box(boxes, 'preview').stood, boxes.filter((b) => b.wentOn).map((b) => b.name)]).toEqual([['Passed'], ['Not reached'], ['intake', 'change-order', 'intent-barrier', 'build']]);
  });
});

describe('the rows', () => {
  type Spots = Parameters<typeof rowsOf>[0];
  const spots = (n: number, gate = -1, back = gate - 1): Spots => Array.from({ length: n }, (_, i) => ({ place: `p${i}`, step: `p${i}`, barrier: false, name: '', text: '', beside: [], gate: i === gate, backTo: i === gate ? `p${back}` : null }));
  /** Every way to cut so many boxes into rows of at most five. */
  const all = (n: number): number[][] => (n === 0 ? [[]] : [1, 2, 3, 4, 5].filter((k) => k <= n).flatMap((k) => all(n - k).map((rest) => [k, ...rest])));
  // @spec FLAT-010
  it('are two of five for the line of today, and the longest first otherwise', () => {
    expect(rowsOf(LINE.spots)).toEqual([5, 5]);
    expect([1, 4, 5, 6, 7, 9, 11, 14].map((n) => rowsOf(spots(n)))).toEqual([[1], [4], [5], [3, 3], [4, 3], [5, 4], [4, 4, 3], [5, 5, 4]]);
  });
  // @spec FLAT-010
  it('are as few and as even as they can be without parting two boxes that an arrow back joins', () => {
    for (let n = 1; n <= 13; n++)
      for (let gate = 0; gate < n; gate++) {
        const rows = rowsOf(spots(n, gate));
        const ends = (r: number[]) => r.slice(0, -1).map((_, i) => r.slice(0, i + 1).reduce((a, b) => a + b, 0));
        const allowed = all(n).filter((r) => gate === 0 || !ends(r).includes(gate));
        const rank = (r: number[]) => [r.length, Math.max(...r) - Math.min(...r), ...r.map((k) => 5 - k)];
        const before = (a: number[], b: number[]) => a.map((v, i) => v - (b[i] ?? 0)).find((d) => d !== 0) ?? 0;
        expect([n, gate, rows]).toEqual([n, gate, allowed.sort((a, b) => before(rank(a), rank(b)))[0]]);
      }
  });
  // @spec FLAT-010
  it('are found at once for a long line, and part a gate from a step further away', () => {
    const before = performance.now();
    for (const n of [20, 30]) expect(rowsOf(spots(n, 15)).every((k) => k > 0 && k <= 5)).toBe(true);
    expect(performance.now() - before).toBeLessThan(1000);
    expect(rowsOf(spots(10, 5, 2))).toEqual([5, 5]);
  });
});
