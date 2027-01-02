import { describe, expect, it } from 'vitest';
import { PLACE_NAMES } from '../board/words';
import type { Run } from '../feed/format';
import { Playback } from '../playback/playback';
import { PLACES } from '../playback/stays';
import { at, attempt, feed, looked, ms, reached, run, shipped, wait } from '../testing/runs';
import { boxesOf, homeOf, type Box, type BoxName } from './flat';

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
  it('are the ten places in their order and "Shipped", and say where a person always decides', () => {
    const now = ms(90);
    const boxes = boxesOf(floorOf([], now, { approvals: ['change-order', 'preview', 'deploy-prod'] }).floor(now), [], null);
    expect(boxes.map((b) => b.name)).toEqual([...PLACES, 'shipped']);
    expect(boxes.filter((b) => b.decides).map((b) => b.name)).toEqual(['intent-barrier', 'behavior-barrier', 'deploy-prod']);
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
  it('has its home where it is, where it ended, or in "Shipped"', () => {
    expect([reached('gate'), reached('preview', { status: 'waiting-approval' }), shipped('a', 1), { ...reached('build'), status: 'ended', outcome: 'abandoned', endedAt: at(25) } as Run].map(homeOf)).toEqual(['gate', 'behavior-barrier', 'shipped', 'build']);
    expect(Object.keys(PLACE_NAMES)).toEqual([...PLACES]);
  });
});
