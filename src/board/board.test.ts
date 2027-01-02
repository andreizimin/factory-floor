// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { at, attempt, describedAs, DESCRIBED, describedWith, feed, LINE, lineFrom, LONGER, looked, ms, nameOf, PLACES, placesFrom, reached, run, shipped, SHORTER, wait, wordsAt } from '../testing/runs';
import type { FeedView } from '../feed/feed';
import type { Outcome, Run } from '../feed/format';
import { Playback, type Where } from '../playback/playback';
import { AMBER, RED } from '../scene/look';
import type { Place } from '../playback/places';
import { Board, type Actions } from './board';
import { OWN_LINE } from '../feed/own-line';
import { Flat } from '../flat/flat';
import { besideAs, entries, invitationTo, headlines as headlinesOn, nowAt as nowOn, panelStays as panelStaysOn, tokensAs, standing, titleOf, toldAt, whereabouts, wordsOf } from './words';

const panelStays = (r: Run, until: number) => panelStaysOn(r, until, LINE);
const headlines = (r: Run, until: number) => headlinesOn(r, until, LINE);
const nowAt = (r: Run) => nowOn(r, LINE);
const walkAt = (place: Place) => toldAt(LINE.spot(place));
const live = (runs: Run[], now: number, over: Partial<FeedView> = {}) => {
  const p = new Playback({ reducedMotion: false });
  const f = feed(runs, now, over);
  p.update(f, now);
  return { p, f, floor: p.floor(now) };
};
const ended = (outcome: Outcome): Run => ({ ...reached('build'), status: 'ended', outcome, endedAt: at(25) });

describe('words', () => {
  // @spec BOARD-013, BOARD-014
  it.each([['[folding-app] [Bug] Cards jump', 'Cards jump'], ['No tags [here]', 'No tags [here]'], ['[only]', '[only]'], [null, 'Title not public yet']])('title %s', (title, shown) => {
    expect(titleOf(run({ title }))).toBe(shown);
  });
  // @spec BOARD-012
  it.each<[Where, string]>([
    [{ kind: 'at', place: 'build', state: 'working', queue: 0 }, 'Build'],
    [{ kind: 'at', place: 'intent-barrier', state: 'waiting', queue: 0 }, 'Waiting for Andrei to approve the plan'],
    [{ kind: 'at', place: 'behavior-barrier', state: 'waiting', queue: 0 }, 'Waiting for Andrei to approve the result'],
    [{ kind: 'at', place: 'build', state: 'asking', queue: 0 }, 'Waiting for an answer from Andrei'],
    [{ kind: 'at', place: 'deploy-prod', state: 'stopped', queue: 0 }, `Stopped at ${nameOf('deploy-prod')}, needs Andrei`],
    [{ kind: 'at', place: 'gate', state: 'failed', queue: 0 }, 'Gate did not pass'],
    [{ kind: 'way', from: 'build', to: 'gate', progress: 0.5, back: false, afterFailure: false }, 'Moving to Gate'],
    [{ kind: 'way', from: 'gate', to: 'build', progress: 0.5, back: true, afterFailure: true }, 'Sent back to Build'],
  ])('%o', (where, words) => {
    const r = run();
    const { floor } = live([r], ms(1));
    expect(whereabouts({ run: r, where, arrived: true }, r, floor)).toBe(words);
  });
  // @spec BOARD-012
  it.each<[Outcome, string]>([['shipped', 'Shipped'], ['rejected', 'Turned down'], ['abandoned', 'Given up'], ['reverted', 'Taken back out']])('%s is "%s"', (outcome, words) => {
    const r = ended(outcome);
    expect(whereabouts(null, r, live([r, run({ id: 'x' })], ms(26)).floor)).toBe(words);
  });
  // @spec BOARD-003
  it('says of a place what the factory says of it', () => {
    const factory = describedWith();
    factory.steps.forEach(({ id, name, description, approval }) => {
      expect(LINE.spot(id)).toMatchObject({ name, text: description });
      expect(wordsOf(LINE.spot(id))).toEqual([description]);
      if (approval) expect(wordsOf(LINE.spot(LINE.approvalOf(id)!))).toEqual([approval.description]);
    });
    expect(['intent-barrier', 'behavior-barrier'].map(nameOf)).toEqual(['Intent approval', 'Behavior approval']);
  });
  // @spec BOARD-012, BOARD-090
  it('names an approval the page does not know by its own name', () => {
    const r = run({ step: 'design', status: 'waiting-approval', stepStartedAt: at(0) });
    expect(entries(live([r], ms(1), { line: lineFrom(LONGER) }).floor, [r])[0]!.words).toBe('Waiting for Andrei at Design approval');
    expect(nowOn(r, placesFrom(LONGER))).toBe('Design approval, waiting for Andrei');
  });
  // @spec BOARD-062
  it('says with which steps one runs', () => {
    const line = placesFrom(LONGER);
    expect(wordsOf(line.spot('safety'))).toEqual(['Does the safety. It is a new step.', 'At the same time as The speed']);
    expect(wordsOf(line.spot('speed'))[1]).toBe('At the same time as The safety');
    expect([['A'], ['A', 'B'], ['A', 'B', 'C']].map(besideAs)).toEqual(['At the same time as A', 'At the same time as A and B', 'At the same time as A, B and C']);
  });
  // @spec BOARD-110, BOARD-089, BOARD-090
  it("names a step that is gone as the page's own line does, or by its id", () => {
    const r = run({ step: 'build', stepStartedAt: at(40), steps: [attempt('intake', 0, 10), attempt('deploy-dev', 10, 20), attempt('odd-step', 20, 30), attempt('gate', 30, 40)] });
    const line = placesFrom(describedAs('intake', 'build', 'gate'));
    const own = (id: string) => describedWith().steps.find((s) => s.id === id)!.name;
    expect(panelStaysOn(r, ms(41), line).map((s) => s.place)).toEqual([own('intake'), own('deploy-dev'), 'odd-step', own('gate'), own('build')]);
    expect(headlinesOn(r, ms(41), line)[1]).toEqual({ number: '2', words: 'Iterations' });
    expect(nowOn({ ...r, step: 'odd-step' }, line)).toBe('odd-step');
    // without the step that came back, nothing went back
    expect(headlinesOn(r, ms(41), placesFrom(describedAs('intake', 'build')))[1]).toEqual({ number: '1', words: 'Iteration' });
  });
  // @spec BOARD-073
  it('tells of a place the walk has no line for how its description begins', () => {
    const spot = (text: string) => ({ ...LINE.spot('gate'), place: 'new', text });
    expect(['One. Two.', 'Version 2.0 is made. Then more.', 'No stop at all', 'Ends here.', 'Two\nlines. More.'].map((t) => toldAt(spot(t)))).toEqual(['One.', 'Version 2.0 is made.', 'No stop at all', 'Ends here.', 'Two\nlines.']);
    expect(toldAt({ ...spot('x'), place: 'constructor' })).toBe('x');
  });
  // @spec BOARD-111
  it('invites to a walk as long as it is', () => {
    const said = (factory: object) => invitationTo(shipped('a', 80), placesFrom(factory));
    expect(said(describedWith())).toBe("New here? Follow one request for Andrei's projects through the factory, in about a minute.");
    expect(said(LONGER)).toMatch(/, in about two minutes\.$/);
    const many = describedAs(...Array.from({ length: 100 }, (_, i) => `s${i}`), 'build');
    expect(said(many)).toMatch(/, in about 13 minutes\.$/);
  });
});

describe('the list', () => {
  // Pins playback § Live: the floor is playback's own.
  // @spec BOARD-010
  it('has those that need Andrei first, then open ones, then the five that ended last', () => {
    const runs = [
      ...Array.from({ length: 7 }, (_, i) => shipped(`s${i}`, i)),
      reached('build', { id: 'open-old' }), reached('gate', { id: 'open-new' }),
      reached('change-order', { id: 'asks', status: 'waiting-answer' }), reached('deploy-prod', { id: 'stopped', status: 'stopped' }), reached('preview', { id: 'waits', status: 'waiting-approval' }),
    ];
    const list = entries(live(runs, ms(90)).floor, runs);
    expect(list.map((e) => e.run.id)).toEqual(['stopped', 'waits', 'asks', 'open-new', 'open-old', 's6', 's5', 's4', 's3', 's2']);
    expect(list.map((e) => e.needsAndrei)).toEqual([true, true, true, ...Array(7).fill(false)]);
  });
  // @spec BOARD-011, BOARD-015
  it('has the replayed runs in their order, with what is over and what is not yet', () => {
    const runs = [1, 2, 3].map((i) => shipped(`s${i}`, i * 100));
    const { p } = live(runs, ms(900));
    p.seekRun('s2', ms(900));
    const list = entries(p.floor(ms(900) + 100), runs);
    expect(list.map((e) => e.run.id)).toEqual(['s1', 's2', 's3']);
    expect([list[0]!.words, list[2]!.words]).toEqual(['Shipped', 'Not yet']);
    expect(list[1]!.words).toMatch(/Intake/);
  });
  // The words follow the crate, not the record.
  // @spec BOARD-012
  it('says where the crate is, not where the run is', () => {
    const { p } = live([reached('build')], ms(45));
    const next = [reached('deploy-dev')];
    p.update(feed(next, ms(45)), ms(45));
    expect(entries(p.floor(ms(45) + 200), next)[0]!.words).toBe('Moving to Gate');
  });
});

describe('an approval', () => {
  const now = ms(45);
  const after = (r: Run, before = reached('change-order', { status: 'waiting-approval' })) => {
    const { p } = live([before], now);
    p.update(feed([r], now), now);
    return (s: number) => entries(p.floor(now + s * 1000), [r])[0]!;
  };
  // Pins playback § Live: the floor here is playback's own.
  // @spec BOARD-012, BOARD-016, BOARD-027
  it('stands in the entry of its run as long as the thumbs up', () => {
    for (const [w, words] of [[looked('change-order', 14, 20, true), 'Reviewed and approved'], [looked('change-order', 14, 20, false), 'Approved without looking'], [wait('approval', 'change-order', 14, 20), 'Approved']] as const) {
      const entry = after(reached('build', { waits: [w] }));
      expect([entry(0.5).approved, entry(3).approved, entry(4.1).approved]).toEqual([words, words, null]);
      expect(entry(3).words).toBe('Build');
    }
  });
  // @spec BOARD-016
  it('does not hide that Andrei is needed', () => {
    for (const status of ['waiting-answer', 'stopped'] as const) {
      const entry = after(reached('build', { status }));
      expect(entry(0.5).approved).toBe('Approved');
      expect(entry(3).approved).toBeNull();
    }
  });
  // @spec BOARD-015, BOARD-016
  it('is the one given last, and none of a run whose turn in a replay is over', () => {
    const r = reached('deploy-prod', { waits: [looked('change-order', 14, 20, true), looked('preview', 54, 60, false)] });
    const { p } = live([reached('change-order', { status: 'waiting-approval' })], now);
    p.hidden(now);
    p.shown(now + 61_000);
    p.update(feed([r], now + 61_000), now + 61_000);
    const floor = p.floor(now + 62_000);
    expect(floor.thumbs).toHaveLength(2);
    for (const thumbs of [floor.thumbs, [...floor.thumbs].reverse()]) expect(entries({ ...floor, thumbs }, [r])[0]!.approved).toBe('Approved without looking');
    const old = [shipped('s1', 0), shipped('s2', 100)];
    const { p: q } = live(old, ms(900));
    q.seekRun('s2', ms(900));
    const replay = q.floor(ms(900) + 100);
    expect(entries({ ...replay, thumbs: floor.thumbs.map((t) => ({ ...t, run: 's1' })) }, old)[0]).toMatchObject({ words: 'Shipped', approved: null });
  });
});

describe('a review under way', () => {
  const review = (done: number, of = 4) => ({ startedAt: at(51), of, done });
  // Pins feed § What it accepts: how many reviewers there are and are done.
  // @spec BOARD-079
  it('is counted in the entry of its run, where the crate is worked on', () => {
    const said = (over: Partial<Run>, step: Run['step'] = 'preview') => {
      const r = reached(step, over);
      return entries(live([r], ms(55)).floor, [r])[0]!.reviewers;
    };
    expect([0, 3, 4].map((done) => said({ review: review(done) }))).toEqual(['0 of 4 reviewers done', '3 of 4 reviewers done', '4 of 4 reviewers done']);
    expect(said({ review: review(0, 1) })).toBe('0 of 1 reviewer done');
    expect(said({ review: review(2) }, 'change-order')).toBe('2 of 4 reviewers done');
    for (const none of [{}, { review: null }, { review: review(4), status: 'waiting-approval' }, { review: review(1), status: 'waiting-answer' }, { review: review(1), status: 'stopped' }] as const) expect(said(none)).toBeNull();
  });
  // @spec BOARD-079
  it('is not counted before the crate is there, nor in a replay', () => {
    const now = ms(55);
    const { p } = live([reached('build')], now);
    const next = [reached('preview', { review: review(1) })];
    p.update(feed(next, now), now);
    const later = (s: number) => entries(p.floor(now + s * 1000), next)[0]!;
    expect(later(0.3)).toMatchObject({ words: 'Moving to Gate', reviewers: null });
    expect(later(20)).toMatchObject({ words: 'Preview', reviewers: '1 of 4 reviewers done' });
    const old = [shipped('s1', 0, { review: review(1) })];
    const q = live(old, ms(900)).p;
    for (let t = 0; t < 60_000; t += 500) expect(entries(q.floor(ms(900) + t), old)[0]!.reviewers).toBeNull();
  });
  // @spec BOARD-080
  it('has a line in the panel right after the present stay, with its time', () => {
    const lines = (over: Partial<Run>, now = ms(55)) => panelStays(reached('preview', over), now).slice(-2).map((s) => [s.place, s.ended, s.took, s.present]);
    for (const done of [0, 3, 4]) expect(lines({ review: review(done) })).toEqual([['Preview', 'Now', '5 min', true], ['Reviewers', `${done} of 4 done`, '4 min', false]]);
    expect(lines({ review: review(0, 1) })[1]).toEqual(['Reviewers', '0 of 1 done', '4 min', false]);
    expect(lines({ review: review(0) }, ms(50.5))[1]).toEqual(['Reviewers', '0 of 4 done', '0 s', false]);
    for (const none of [{}, { review: null }, { review: review(4), status: 'waiting-approval' }, { review: review(4), status: 'stopped' }, { review: review(4), status: 'ended', outcome: 'abandoned', endedAt: at(54) }] as const) expect(panelStays(reached('preview', none), ms(55)).map((s) => s.place)).not.toContain('Reviewers');
  });
});

describe('the panel', () => {
  // Pins playback § The past of a run: an approval nobody waited for has no stay.
  // @spec BOARD-028
  it('has a line for an approval given before it was shown', () => {
    const r = reached('build', { waits: [looked('change-order', 20, 20, false)] });
    expect(panelStays(r, ms(25)).map((s) => [s.place, s.ended, s.took])).toEqual([
      ['Intake', 'Passed', '10 min'], ['Change order', 'Passed', '10 min'], [nameOf('intent-barrier'), 'Approved without looking', null], ['Build', 'Now', '5 min'],
    ]);
    const waited = reached('build', { waits: [looked('change-order', 14, 20, false)] });
    expect(panelStays(waited, ms(25)).filter((s) => s.place === nameOf('intent-barrier'))).toHaveLength(1);
    const questioned = reached('build', { waits: [looked('change-order', 12, 14, true), wait('question', 'change-order', 15, 16)] });
    expect(panelStays(questioned, ms(25)).filter((s) => s.place === nameOf('intent-barrier'))).toHaveLength(1);
  });
  // @spec BOARD-023, BOARD-025
  it('gives each stay, how it ended and how long it took', () => {
    const r = run({
      step: 'gate', stepStartedAt: at(90), waits: [wait('question', 'change-order', 2, 5), wait('approval', 'change-order', 10, 80)],
      steps: [attempt('intake', 0, 0.5), attempt('change-order', 0.5, 80), attempt('build', 80, 85, false), attempt('build', 85, 90, true, 2)],
    });
    expect(panelStays(r, ms(97)).map((s) => [s.place, s.ended, s.took])).toEqual([
      ['Intake', 'Passed', '30 s'], ['Change order', 'Interrupted', '1 min 30 s'], ['Change order', 'Answered', '3 min'], ['Change order', 'Passed', '5 min'],
      [nameOf('intent-barrier'), 'Approved', '1 h 10 min'], ['Build', 'Did not pass', '5 min'], ['Build', 'Passed', '5 min'], ['Gate', 'Now', '7 min'],
    ]);
  });
  // Pins feed § What it accepts: whether Andrei looked is `reviewed`.
  // @spec BOARD-027
  it('says whether Andrei looked at what he approved', () => {
    const end = (w: Run['waits'][number], passed = true, over: Partial<Run> = {}) => panelStays(run({ step: 'build', stepStartedAt: at(20), waits: [w], steps: [attempt('change-order', 0, 20, passed)], ...over }), ms(99))[1]!.ended;
    expect(end(looked('change-order', 4, 20, true))).toBe('Reviewed and approved');
    expect(end(looked('change-order', 4, 20, false))).toBe('Approved without looking');
    expect(end(wait('approval', 'change-order', 4, 20))).toBe('Approved');
    for (const reviewed of [true, false]) {
      expect(end(looked('change-order', 4, 20, reviewed), false, { step: 'change-order' })).toBe('Did not go on');
      for (const outcome of ['abandoned', 'reverted'] as const) expect(end(looked('change-order', 4, 20, reviewed), true, { step: 'change-order', status: 'ended', outcome, stepStartedAt: at(0), endedAt: at(21), steps: [] })).toBe('Did not go on');
      expect(end(looked('change-order', 4, 20, reviewed), false, { step: 'change-order', status: 'ended', outcome: 'rejected', stepStartedAt: at(0), endedAt: at(20) })).toBe('Turned down');
    }
  });
  // @spec BOARD-023
  it('leaves out what the record does not hold', () => {
    const r = run({ step: 'change-order', status: 'waiting-approval', stepStartedAt: at(0) });
    expect(panelStays(r, ms(9)).map((s) => s.took)).toEqual([null, null]);
  });
  // @spec BOARD-023
  it('tells the ends of an approval and of a stop apart', () => {
    const waits = [wait('approval', 'change-order', 4, 20)];
    const words = (r: Run) => panelStays(r, ms(99)).map((s) => s.ended);
    expect(words(run({ step: 'change-order', stepStartedAt: at(20), waits, steps: [attempt('change-order', 0, 20, false)] }))[1]).toBe('Did not go on');
    expect(words(run({ step: 'change-order', status: 'ended', outcome: 'rejected', endedAt: at(20), waits, steps: [attempt('change-order', 0, 20, false)] }))[1]).toBe('Turned down');
    expect(words(run({ step: 'gate', stepStartedAt: at(30), steps: [attempt('gate', 0, 10, false)], waits: [wait('rescue', 'gate', 10, 30)] }))).toEqual(['Did not pass', 'Dealt with', 'Now']);
  });
});

describe('the headline numbers', () => {
  const said = (r: Run, now = ms(99)) => headlines(r, now).map((h) => `${h.number} ${h.words}`);
  // Pins feed § What it accepts: a run's tokens, and the order of the steps.
  // @spec BOARD-089
  it('sum up an open run so far', () => {
    expect(said(run(), ms(3))).toEqual(['3 min So far', '1 Iteration', '0 Times a person stepped in']);
    expect(said(reached('gate'), ms(35))).toEqual(['35 min So far', '1 Iteration', '1 Time a person stepped in', '6 min For approvals']);
  });
  // @spec BOARD-089
  it('sum up a run that has ended, whatever the moment', () => {
    for (const now of [ms(81), ms(5000)]) expect(said(shipped('s', 80, { tokens: 21_260_000 }), now)).toEqual(['1 h 20 min Took', '1 Iteration', '2 Times a person stepped in', '12 min For approvals', '21.3M Tokens']);
    expect(said(shipped('s', 80, { tokens: null }))).toHaveLength(4);
    expect(said(shipped('s', 80, { tokens: 0 }))).toContain('0 Tokens');
    expect(said(shipped('s', 80, { waits: [] }))).toEqual(['1 h 20 min Took', '1 Iteration', '0 Times a person stepped in']);
  });
  // @spec BOARD-089
  it('count every kind of step-in, and the time of approvals alone', () => {
    const waits = [wait('question', 'change-order', 1, 5), wait('approval', 'change-order', 6, 8), looked('change-order', 20, 20, true), wait('rescue', 'gate', 30, 50)];
    expect(said(run({ step: 'build', waits }))).toEqual(['1 h 39 min So far', '1 Iteration', '4 Times a person stepped in', '2 min For approvals']);
    expect(said(run({ step: 'build', waits: waits.slice(2, 3) }))).toContain('0 s For approvals');
  });
  // @spec BOARD-089
  it('count an iteration each time the run went back, not each attempt', () => {
    const iterations = (step: Run['step'], ...steps: Run['step'][]) => said(run({ step, steps: steps.map((s, i) => attempt(s, i, i + 1)) }))[1];
    expect(iterations('gate', 'intake', 'change-order', 'build')).toBe('1 Iteration');
    expect(iterations('build', 'build', 'gate')).toBe('2 Iterations');
    expect(iterations('preview', 'build', 'gate', 'build', 'gate', 'deploy-dev', 'preview', 'change-order', 'build', 'gate', 'deploy-dev')).toBe('3 Iterations');
    expect(iterations('gate', 'build', 'gate')).toBe('1 Iteration');
  });
  // Pins playback § The past of a run: the present stay and its state.
  // @spec BOARD-090
  it('say where an open run is, and that it waits', () => {
    expect(nowAt(reached('build'))).toBe('Build');
    expect(nowAt(reached('preview', { status: 'waiting-approval' }))).toBe(`${nameOf('behavior-barrier')}, waiting for Andrei`);
    expect(nowAt(reached('change-order', { status: 'waiting-answer' }))).toBe('Change order, waiting for Andrei');
    expect(nowAt(reached('gate', { status: 'stopped' }))).toBe('Gate, stopped');
    for (const outcome of ['shipped', 'rejected', 'abandoned', 'reverted'] as const) expect(nowAt(ended(outcome))).toBeNull();
  });
  // @spec BOARD-091
  it.each([[0, '0'], [999, '999'], [1000, '1K'], [1499, '1K'], [1500, '2K'], [999_499, '999K'], [999_500, '1.0M'], [21_260_000, '21.3M'], [1_200_000_000, '1200.0M']])('%i tokens are %s', (n, words) => {
    expect(tokensAs(n)).toBe(words);
  });
});

describe('how things stand', () => {
  const zone = { zone: 'UTC' };
  const say = (runs: Run[], over: Partial<FeedView> = {}, act: (p: Playback) => void = () => {}, now = ms(45)) => {
    const { p, f } = live(runs, now, over);
    act(p);
    return standing(f, p.floor(now), now, zone);
  };
  // Pins feed § What it says: one line for each of its states.
  // @spec BOARD-030, BOARD-031, BOARD-032, BOARD-036
  it('is told for each state', () => {
    const open = [reached('gate')];
    expect(say(open).text).toBe('Live. Last word from the factory at 12:45.');
    expect(say(open, { state: 'unreachable' }).text).toBe('Cannot reach the factory. This is how things stood at 12:45.');
    expect(say(open, { state: 'not-understood' }).text).toBe('The factory sent something this page does not understand. This is how things stood at 12:45.');
    expect(say([], { state: 'waiting', sentAt: null, knownUntil: null }).text).toBe('Asking the factory');
    for (const state of ['empty', 'current'] as const) expect(say([], { state }).text).toBe('No runs yet.');
    expect(say([], { state: 'unreachable', sentAt: null, knownUntil: null }).text).toBe('Cannot reach the factory.');
  });
  // @spec BOARD-030, BOARD-031, BOARD-033
  it('is told for a replay', () => {
    const old = [shipped('s', 0)];
    expect(say(old).text).toBe('Nothing is running. Replaying recent runs.');
    expect(say(old, { state: 'unreachable' }).text).toMatch(/^Cannot reach the factory\..*12:45/);
    const chosen = say([...old, reached('gate')], {}, (p) => p.choose('replay', ms(45)));
    expect(chosen).toEqual({ text: 'Replay. A run is in progress now', toLive: true });
    expect(say(old).toLive).toBe(false);
  });
  // @spec BOARD-030, BOARD-031, BOARD-033
  it('is told for the guided walk, unless something is wrong', () => {
    const { p } = live([shipped('ZZF-1', 80), reached('build', { id: 'open' })], ms(95));
    p.choose('replay', ms(95));
    p.startWalk(ms(95));
    const told = (state: FeedView['state']) => standing(feed([shipped('ZZF-1', 80)], ms(95), { state }), p.floor(ms(95)), ms(95), { zone: 'UTC' });
    expect(told('current')).toEqual({ text: 'Guided walk. This is how ZZF-1 went through the factory.', toLive: false });
    expect(told('unreachable')).toEqual({ text: 'Cannot reach the factory. This is how things stood at 13:35.', toLive: false });
    expect(told('not-understood').text).toMatch(/^The factory sent something this page does not understand/);
  });
  // @spec BOARD-035
  it("gives times in the viewer's zone, with the date when it is not today", () => {
    const { f, floor } = live([reached('gate')], ms(45));
    expect(standing(f, floor, ms(45), { zone: 'America/New_York' }).text).toContain('07:45');
    const later = standing({ ...f, state: 'unreachable' }, floor, ms(45 + 24 * 60), zone).text;
    expect(later).toMatch(/1 Dec/);
    expect(later).toContain('12:45');
  });
});

describe('the board', () => {
  let root: HTMLElement;
  let actions: { [K in keyof Actions]: ReturnType<typeof vi.fn> };
  let board: Board;
  let flat: Flat;
  let laidFlat: ReturnType<typeof vi.fn<(on: boolean) => void>>;
  /** Whether the screen has no room for the list of steps beside a panel. */
  let small = false;
  const make = (madeUpDay = false, stage: string | null = null) => {
    document.body.innerHTML = '<div id="page"></div>';
    root = document.querySelector('#page')!;
    actions = { choose: vi.fn(), pause: vi.fn(), resume: vi.fn(), seek: vi.fn(), speed: vi.fn(), seekRun: vi.fn(), madeUpDay: vi.fn(), startWalk: vi.fn(), pauseWalk: vi.fn(), resumeWalk: vi.fn(), leaveWalk: vi.fn() };
    laidFlat = vi.fn();
    flat = new Flat({ color: () => 'red', chooseRun: (id) => board.chooseRun(id), chooseStep: (p) => board.chooseStep(p), scroller: root, free: () => board.free, lostFocus: () => board.toSteps() });
    root.scrollBy = vi.fn();
    board = new Board(root, { actions: actions as unknown as Actions, madeUpDay, stage, small: () => small, color: () => 'rgb(1, 2, 3)', flat: flat.element, laidFlat });
  };
  beforeEach(() => {
    small = false;
    make();
  });
  const show = (runs: Run[], now = ms(95), act: (p: Playback) => void = () => {}) => {
    const { p, f } = live(runs, now);
    act(p);
    board.show(f, p.floor(now), now);
    return p;
  };
  const visible = (e: Element | null): boolean => !!e && !e.closest('[hidden]');
  const button = (name: RegExp) => [...root.querySelectorAll('button')].find((b) => visible(b) && name.test(b.getAttribute('aria-label') ?? b.textContent!.trim()));
  const entry = (id: string) => root.querySelector<HTMLElement>(`button[data-run="${id}"]`)!;
  const panel = () => [...root.querySelectorAll('aside')].find(visible);
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const several = [reached('gate', { id: 'a', title: 'First' }), reached('build', { id: 'b', title: 'Second' })];

  // @spec BOARD-001, BOARD-012
  it('shows the page and its list', () => {
    show(several);
    expect(root.querySelector('h1')!.textContent).toBe('Factory floor');
    expect(root.textContent).toContain("Requests for Andrei's apps ride this line from an idea to a live release. Machines do the work, and nothing passes a barrier without his approval.");
    expect(button(/^Live$/)!.getAttribute('aria-pressed')).toBe('true');
    button(/^Replay$/)!.click();
    expect(actions.choose).toHaveBeenCalledWith('replay');
    expect(root.textContent).toContain('Last word from the factory');
    for (const text of ['T-1', 'First', 'Gate']) expect(entry('a').textContent).toContain(text);
    expect(entry('a').outerHTML).toContain('rgb(1, 2, 3)');
  });
  const numbers = () => [...panel()!.querySelectorAll('.numbers p')].map((p) => p.textContent);
  // @spec BOARD-089, BOARD-090
  it('opens a ticket with its headline numbers, above its steps', () => {
    show([reached('gate', { id: 'a' })], ms(35));
    entry('a').click();
    expect(numbers()).toEqual(['35 min So far', '1 Iteration', '1 Time a person stepped in', '6 min For approvals']);
    expect(panel()!.textContent).toContain('Now: Gate');
    const order = (q: string) => [...panel()!.querySelectorAll('*')].indexOf(panel()!.querySelector(q)!);
    expect(order('.at')).toBeLessThan(order('.numbers'));
    expect(order('.numbers')).toBeLessThan(order('ol'));
    show([reached('gate', { id: 'a' })], ms(36));
    expect(numbers()[0]).toBe('36 min So far');
    const f = live([reached('gate', { id: 'a' })], ms(60), { state: 'unreachable', knownUntil: ms(40) });
    board.show(f.f, f.floor, ms(60));
    expect(numbers()[0]).toBe('40 min So far');
  });
  // @spec BOARD-089
  it('gives the numbers of the whole record in a replay', () => {
    show([shipped('s', 80, { tokens: 640_000 })], ms(95), (p) => p.choose('replay', ms(95)));
    entry('s').click();
    expect(numbers()).toEqual(['1 h 20 min Took', '1 Iteration', '2 Times a person stepped in', '12 min For approvals', '640K Tokens']);
    expect(panel()!.querySelector('.at')).toBeNull();
  });
  const replay = () => button(/^Replay$/)!;
  /** What the page shows and what a screen reader hears of the button. */
  const offered = () => ({
    unavailable: replay().getAttribute('aria-disabled') === 'true',
    shown: [...root.querySelectorAll('header *')].some((e) => visible(e) && e.textContent === 'Nothing to replay yet'),
    heard: document.getElementById(replay().getAttribute('aria-describedby') ?? '')?.textContent ?? null,
  });
  const nothing = { unavailable: true, shown: true, heard: 'Nothing to replay yet' };
  // @spec BOARD-007
  it('says that there is nothing to replay until a run has ended', () => {
    expect(offered()).toEqual({ unavailable: true, shown: false, heard: null });
    const waiting = live([], ms(95), { state: 'waiting', sentAt: null, knownUntil: null });
    board.show(waiting.f, waiting.floor, ms(95));
    expect(offered()).toEqual({ unavailable: true, shown: false, heard: null });
    for (const state of ['empty', 'unreachable', 'not-understood'] as const) {
      const { f, floor } = live([], ms(95), { state, sentAt: null, knownUntil: null });
      board.show(f, floor, ms(95));
      expect(offered()).toEqual(nothing);
    }
    show(several);
    expect(offered()).toEqual(nothing);
    expect(replay().disabled).toBe(false);
    show([...several, shipped('s', 90)]);
    expect(offered()).toEqual({ unavailable: false, shown: false, heard: null });
  });
  // Pins playback § Replay: the button is available exactly when playback can replay.
  // @spec BOARD-007
  it('offers the replay exactly when playback has one', () => {
    for (const runs of [[], several, [ended('rejected')], [...several, shipped('s', 90)], [shipped('s', 90)]]) {
      const p = show(runs, ms(95), (p) => p.choose('replay', ms(95)));
      expect(offered().unavailable).toBe(p.floor(ms(95)).mode === 'live');
    }
  });
  // @spec BOARD-086
  it('says how the picture is moved until the viewer has done it, and makes way for whatever is open', () => {
    const hint = () => [...root.querySelectorAll<HTMLElement>('p')].filter((e) => visible(e) && e.textContent === 'Drag to look around');
    const there = (runs = several) => (show(runs), hint().length === 1);
    make(true);
    expect(there([])).toBe(true);
    expect(there()).toBe(true);
    expect(hint()[0]!.getAttribute('aria-hidden')).toBe('true');
    for (const what of [/^How it works$/, /^Steps$/]) {
      button(what)!.click();
      expect(there()).toBe(false);
      escape();
      expect(there()).toBe(true);
    }
    for (const choose of [() => board.chooseStep('gate'), () => board.chooseRun('a')]) {
      choose();
      expect(there()).toBe(false);
      escape();
      expect(there()).toBe(true);
    }
    board.cameraMoved();
    expect(there()).toBe(false);
    button(/^Busy day$/)!.click();
    expect(there()).toBe(false);
  });
  // @spec BOARD-086
  it('does not say how the picture is moved where there is none', () => {
    board.cannotDraw();
    show(several);
    expect([...root.querySelectorAll('p')].filter((e) => visible(e) && e.textContent === 'Drag to look around')).toEqual([]);
  });
  // @spec BOARD-002
  it('has controls for a replay, and only then', () => {
    show(several);
    expect(button(/^Pause$/)).toBeUndefined();
    const runs = [shipped('s1', 0), shipped('s2', 10)];
    const p = show(runs);
    button(/^Pause$/)!.click();
    expect(actions.pause).toHaveBeenCalled();
    p.pause(ms(95));
    board.show(feed(runs, ms(95)), p.floor(ms(95)), ms(95));
    button(/^Play$/)!.click();
    expect(actions.resume).toHaveBeenCalled();
    for (const speed of [0.5, 1, 2, 4]) {
      root.querySelector<HTMLElement>(`button[data-speed="${speed}"]`)!.click();
      expect(actions.speed).toHaveBeenLastCalledWith(speed);
    }
    const bar = root.querySelector<HTMLInputElement>('input[type=range]')!;
    bar.value = '7';
    bar.dispatchEvent(new Event('input', { bubbles: true }));
    expect(actions.seek).toHaveBeenCalledWith(7);
  });
  // @spec BOARD-003
  it('explains every place', () => {
    show(several);
    const how = () => [...root.querySelectorAll('[data-how]')].filter(visible).map((e) => e.getAttribute('data-how'));
    expect(how()).toEqual([]);
    button(/^How it works$/)!.click();
    expect(how()).toEqual(PLACES);
    button(/^Close/)!.click();
    expect(how()).toEqual([]);
  });

  const steps = () => button(/^Steps$/)!;
  const listed = () => [...root.querySelectorAll<HTMLElement>('button[data-step]')].filter(visible);
  const step = (place: Place) => root.querySelector<HTMLElement>(`button[data-step="${place}"]`)!;
  const marked = () => [...root.querySelectorAll('button[data-step][aria-current=true]')].map((e) => e.getAttribute('data-step'));
  const stepPanel = () => [...root.querySelectorAll<HTMLElement>('aside.step')].find(visible);
  const howIsOpen = () => [...root.querySelectorAll('[data-how]')].some(visible);
  // Pins playback § Places: the list has playback's places in playback's order.
  // @spec BOARD-060
  it('lists the steps in their order, behind a button', () => {
    show(several);
    expect([steps().getAttribute('aria-expanded'), listed()]).toEqual(['false', []]);
    steps().click();
    expect(steps().getAttribute('aria-expanded')).toBe('true');
    expect(listed().map((e) => [e.getAttribute('data-step'), e.textContent])).toEqual(PLACES.map((p) => [p, nameOf(p)]));
    steps().click();
    expect([steps().getAttribute('aria-expanded'), listed()]).toEqual(['false', []]);
  });
  // @spec BOARD-061, BOARD-062, BOARD-020
  it('has one step or one run chosen, never both', () => {
    show(several);
    entry('a').click();
    steps().click();
    step('gate').click();
    expect([board.chosen, board.step, marked(), panel()]).toEqual([null, 'gate', ['gate'], stepPanel()]);
    expect(stepPanel()!.querySelector('h2')!.textContent).toBe(nameOf('gate'));
    expect(stepPanel()!.textContent).toContain(wordsAt('gate'));
    step('intent-barrier').click();
    expect([board.step, marked()]).toEqual(['intent-barrier', ['intent-barrier']]);
    expect(stepPanel()!.textContent).toContain(wordsAt('intent-barrier'));
    expect(stepPanel()!.textContent).not.toContain(wordsAt('gate'));
    entry('b').click();
    expect([board.chosen, board.step, marked(), stepPanel()]).toEqual(['b', null, [], undefined]);
  });
  // @spec BOARD-061
  it('asks for a chosen step anew when it is chosen again', () => {
    show(several);
    board.chooseStep('gate');
    const before = board.choice;
    board.chooseStep('gate');
    expect(board.step).toBe('gate');
    expect(board.choice).not.toBe(before);
    const asked = board.choice;
    show(several, ms(96));
    expect(board.choice).toBe(asked);
  });
  // @spec BOARD-004, BOARD-062
  it('chooses the step whose name was clicked in the scene, in place of the long explanation', () => {
    show(several);
    button(/^How it works$/)!.click();
    board.chooseStep('preview');
    expect([board.step, howIsOpen(), !!stepPanel()]).toEqual(['preview', false, true]);
  });
  // @spec BOARD-061
  it('keeps a chosen step through the made-up day', () => {
    make(true);
    show(several);
    board.chooseStep('build');
    button(/busy day/i)!.click();
    button(/busy day/i)!.click();
    expect([board.step, !!stepPanel()]).toEqual(['build', true]);
  });
  // @spec BOARD-063
  it('lets a step go by its panel, and closes one thing at a time with Escape', () => {
    show(several);
    steps().click();
    step('gate').click();
    stepPanel()!.querySelector<HTMLElement>('button.close')!.click();
    expect([board.step, stepPanel(), listed().length]).toEqual([null, undefined, 10]);
    step('gate').click();
    button(/^How it works$/)!.click();
    const now = () => [howIsOpen(), board.step, listed().length];
    const seen = [now()];
    for (let i = 0; i < 3; i++) {
      escape();
      seen.push(now());
    }
    expect(seen).toEqual([[true, 'gate', 10], [false, 'gate', 10], [false, null, 10], [false, null, 0]]);
  });
  // @spec BOARD-063, BOARD-064
  it('hides a list that lies over a panel before what is under it', () => {
    small = true;
    show(several);
    entry('a').click();
    steps().click();
    expect([listed().length, board.chosen]).toEqual([10, 'a']);
    escape();
    expect([listed().length, board.chosen]).toEqual([0, 'a']);
    escape();
    expect(board.chosen).toBeNull();
  });
  // @spec BOARD-004, BOARD-064
  it('hides the list on a small screen when anything is chosen, and keeps it on a wide one', () => {
    const ways = [() => step('gate').click(), () => board.chooseStep('gate'), () => entry('a').click(), () => board.chooseRun('b'), () => button(/^How it works$/)!.click()];
    for (small of [true, false]) {
      for (const way of ways) {
        make();
        show(several);
        steps().click();
        way();
        expect(listed()).toHaveLength(small ? 0 : 10);
      }
    }
  });
  const heard = () => root.querySelector('[aria-live]')!.textContent;
  const listItem = (place: Place) => root.querySelector<HTMLElement>(`button[data-step="${place}"]`)!;
  const stepWords = (place: Place) => `${nameOf(place)}. ${wordsAt(place)}`;
  // @spec BOARD-084
  it('tells a screen reader of a newly chosen step while the focus stays where it is', () => {
    const p = show([...several, shipped('s', 90)]);
    for (const mode of ['live', 'replay'] as const) {
      p.choose(mode, ms(95));
      board.show(live([...several, shipped('s', 90)], ms(95)).f, p.floor(ms(95)), ms(95));
      button(/^Steps$/)!.click();
      listItem('gate').focus();
      listItem('gate').click();
      expect([mode, heard()]).toEqual([mode, stepWords('gate')]);
      board.chooseStep('build');
      expect(heard()).toBe(stepWords('build'));
      // Choosing it once more is not news, also when something else was told in between.
      root.querySelector('[aria-live]')!.textContent = 'News.';
      listItem('build').click();
      expect(heard()).toBe('News.');
      escape();
      expect(heard()).toBe('News.');
      board.chooseStep('build');
      expect(heard()).toBe(stepWords('build'));
      escape();
      expect(heard()).toBe('');
      board.chooseStep('build');
      expect(heard()).toBe(stepWords('build'));
      board.chooseRun('a');
      expect(heard()).toBe('');
      board.chooseRun('a');
      button(/^Steps$/)!.click();
    }
  });
  // @spec BOARD-084
  it('leaves the telling to the panel where the focus moves there', () => {
    small = true;
    show(several);
    button(/^Steps$/)!.click();
    listItem('gate').focus();
    listItem('gate').click();
    expect(panel()!.contains(document.activeElement)).toBe(true);
    expect(heard()).toBe('');
    escape();
    // From the scene, the focus stays where it was.
    (document.activeElement as HTMLElement).blur();
    board.chooseStep('gate');
    expect(heard()).toBe(stepWords('gate'));
  });
  describe('from step to step', () => {
    const back = () => root.querySelector<HTMLElement>('[aria-label="Back one step"]')!;
    const forward = () => root.querySelector<HTMLElement>('[aria-label="Forward one step"]')!;
    const ends = () => [back(), forward()].map((b) => b.getAttribute('aria-disabled'));
    const inList = () => [...root.querySelectorAll('nav [aria-current="true"]')].map((e) => (e as HTMLElement).dataset['step']);
    const key = (name: string, over: KeyboardEventInit = {}, on: EventTarget = document.body) => {
      const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...over });
      on.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const both = [...several, shipped('s', 90)];

    // Pins playback § The line: the order is playback's own (PLAY-001).
    // @spec BOARD-093, BOARD-094
    it('goes along the whole line and back, with the panel and the list', () => {
      show(several);
      expect([visible(back()), visible(forward()), board.step, ends()]).toEqual([true, true, null, ['true', 'false']]);
      back().click();
      expect(board.step).toBe(null);
      const there = PLACES.map(() => {
        forward().click();
        return [board.step, inList(), panel()!.querySelector('h2')!.textContent, ends()];
      });
      expect(there).toEqual(PLACES.map((p, i) => [p, [p], nameOf(p), [String(i === 0), String(i === PLACES.length - 1)]]));
      const before = board.choice;
      forward().click();
      expect([board.step, board.choice]).toEqual([PLACES.at(-1), before]);
      const home = PLACES.slice(1).map(() => (back().click(), board.step));
      expect(home).toEqual([...PLACES].reverse().slice(1));
      back().click();
      expect([board.step, board.choice]).toEqual([PLACES[0], before + PLACES.length - 1]);
    });
    // @spec BOARD-094
    it('goes on from a step chosen in any way, and from a run to the first step', () => {
      show(several);
      board.chooseStep('build');
      forward().click();
      expect(board.step).toBe('gate');
      button(/^Steps$/)!.click();
      root.querySelector<HTMLElement>('button[data-step="preview"]')!.click();
      back().click();
      expect(board.step).toBe('deploy-dev');
      entry('a').click();
      expect(ends()).toEqual(['true', 'false']);
      back().click();
      expect([board.chosen, board.step]).toEqual(['a', null]);
      forward().click();
      expect([board.chosen, board.step]).toEqual([null, PLACES[0]]);
      button(/^How it works$/)!.click();
      forward().click();
      expect([board.step, panel()!.querySelector('h2')!.textContent]).toEqual([PLACES[1], nameOf(PLACES[1]!)]);
      escape();
      expect([board.step, ends()]).toEqual([null, ['true', 'false']]);
    });
    // Pins what a screen reader hears of a chosen step (BOARD-084).
    // @spec BOARD-094, BOARD-084
    it.each([false, true])('keeps the focus on the button, and a screen reader hears each step (small screen: %s)', (is) => {
      small = is;
      show(several);
      const heard = () => root.querySelector('[aria-live]')!.textContent;
      for (const [b, place] of [[forward(), PLACES[0]], [forward(), PLACES[1]], [back(), PLACES[0]]] as const) {
        b.focus();
        b.click();
        expect([document.activeElement === b, heard()]).toEqual([true, expect.stringContaining(wordsAt(place!))]);
      }
      // At the end of the line the button stays in reach.
      back().focus();
      expect([ends()[0], document.activeElement === back()]).toEqual(['true', true]);
    });
    // @spec BOARD-093
    it('is there live and in a replay, and laid flat', () => {
      for (const mode of ['live', 'replay'] as const) {
        show(both, ms(95), (p) => p.choose(mode, ms(95)));
        expect([mode, visible(back()), visible(forward())]).toEqual([mode, true, true]);
      }
      button(/^Flat view$/)!.click();
      forward().click();
      expect([visible(back()), visible(forward()), board.step]).toEqual([true, true, PLACES[0]]);
    });
    // @spec BOARD-095
    it('does the same with the arrow keys', () => {
      show(several);
      expect([key('ArrowLeft'), board.step]).toEqual([true, null]);
      expect([key('ArrowRight'), board.step]).toEqual([true, PLACES[0]]);
      expect([key('ArrowRight'), board.step]).toEqual([true, PLACES[1]]);
      for (const held of ['shiftKey', 'ctrlKey', 'altKey', 'metaKey']) expect([held, key('ArrowRight', { [held]: true }), board.step]).toEqual([held, false, PLACES[1]]);
      expect([key('ArrowUp'), key('ArrowDown'), board.step]).toEqual([false, false, PLACES[1]]);
      expect([key('ArrowLeft', {}, panel()!.querySelector('button')!), board.step]).toEqual([true, PLACES[0]]);
    });
    // @spec BOARD-095
    it('leaves the arrow keys to the slider and to the list of tickets', () => {
      show(both, ms(95), (p) => p.choose('replay', ms(95)));
      for (const e of [root.querySelector('input[type="range"]')!, root.querySelector('.list')!, entry('s')]) expect([key('ArrowRight', {}, e), board.step]).toEqual([false, null]);
    });
    // @spec BOARD-072, BOARD-095
    it('makes way for the guided walk', () => {
      const p = show(both);
      actions.startWalk.mockImplementation(() => (p.startWalk(ms(95)), board.show(live(both, ms(95)).f, p.floor(ms(95)), ms(95))));
      actions.leaveWalk.mockImplementation(() => (p.leaveWalk(ms(95)), board.show(live(both, ms(95)).f, p.floor(ms(95)), ms(95))));
      button(/^Guided walk$/)!.click();
      expect([visible(back()), visible(forward()), key('ArrowRight'), board.step]).toEqual([false, false, false, null]);
      button(/^Leave the walk$/)!.click();
      expect([visible(back()), visible(forward()), key('ArrowRight'), board.step]).toEqual([true, true, true, PLACES[0]]);
    });
  });
  describe('when the line changes', () => {
    const on = (factory: object, runs = several) => {
      const { f, floor } = live(runs, ms(95), { line: lineFrom(factory) });
      board.show(f, floor, ms(95));
    };
    const how = () => [...root.querySelectorAll('[data-how]')].map((e) => e.getAttribute('data-how'));
    const names = () => listed().map((e) => e.getAttribute('data-step'));
    // @spec BOARD-112, BOARD-060, BOARD-003
    it('has the new places everywhere, and new ends', () => {
      on(describedWith());
      steps().click();
      on(LONGER);
      const { all } = placesFrom(LONGER);
      expect([names(), how()]).toEqual([all, all]);
      root.querySelector<HTMLElement>('[aria-label="Forward one step"]')!.click();
      board.chooseStep('check-and-record');
      const end = () => root.querySelector('[aria-label="Forward one step"]')!.getAttribute('aria-disabled');
      expect(end()).toBe('false');
      on(SHORTER);
      expect([names(), board.step, end()]).toEqual([placesFrom(SHORTER).all, 'check-and-record', 'true']);
    });
    // @spec BOARD-112, BOARD-084
    it('has new words in the open panel, the lists and the entries, with the choice and the focus left alone', () => {
      on(describedWith());
      steps().click();
      step('gate').focus();
      step('gate').click();
      const before = board.choice;
      const other = describedWith();
      const gate = other.steps.find((s) => s.id === 'gate')!;
      Object.assign(gate, { name: 'Checks', description: 'Runs the checks.' });
      on(other);
      expect([stepPanel()!.querySelector('h2')!.textContent, stepPanel()!.textContent!.includes('Runs the checks.'), step('gate').textContent]).toEqual(['Checks', true, 'Checks']);
      expect(entry('a').textContent).toContain('Checks');
      expect(root.querySelector('[data-how="gate"]')!.textContent).toContain('Runs the checks.');
      expect([board.step, board.choice, document.activeElement === step('gate'), marked()]).toEqual(['gate', before, true, ['gate']]);
    });
    // @spec BOARD-112, BOARD-066
    it('lets go a step that is gone, and leaves the focus on a button', () => {
      for (const where of [() => step('deploy-dev'), () => stepPanel()!.querySelector<HTMLElement>('button.close')!]) {
        make();
        on(describedWith());
        steps().click();
        step('deploy-dev').focus();
        step('deploy-dev').click();
        where().focus();
        on(SHORTER);
        expect([board.step, stepPanel(), marked(), document.activeElement === steps()]).toEqual([null, undefined, [], true]);
      }
      // a chosen run and a focus elsewhere stay
      on(describedWith());
      entry('a').focus();
      entry('a').click();
      on(SHORTER);
      expect([board.chosen, document.activeElement === entry('a')]).toEqual(['a', true]);
    });
  });
  // @spec BOARD-113
  it('marks a step whose words go on below the edge, and scrolls them with the arrow keys', () => {
    show(several);
    board.chooseStep('gate');
    const sheet = stepPanel()!;
    const mark = sheet.querySelector<HTMLElement>('.goes-on')!;
    const bottoms = (words: number, edge: number) => {
      sheet.getBoundingClientRect = () => ({ bottom: edge }) as DOMRect;
      sheet.querySelector<HTMLElement>('.words')!.getBoundingClientRect = () => ({ bottom: words }) as DOMRect;
      board.measured();
      return visible(mark);
    };
    expect([bottoms(300, 200), bottoms(200, 200), bottoms(120, 200)]).toEqual([true, false, false]);
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    const key = (name: string, over: KeyboardEventInit = {}) => {
      const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...over });
      sheet.querySelector('button')!.dispatchEvent(e);
      return [e.defaultPrevented, sheet.scrollTop];
    };
    sheet.scrollTop = 0;
    expect([key('ArrowDown'), key('ArrowDown'), key('ArrowUp'), key('ArrowDown', { shiftKey: true })]).toEqual([[true, 40], [true, 80], [true, 40], [false, 40]]);
    expect(board.step).toBe('gate');
  });
  // @spec BOARD-064
  it('hides the list when the screen becomes small under something chosen', () => {
    for (const [choose, left] of [[() => {}, 10], [() => step('gate').click(), 0], [() => entry('a').click(), 0], [() => button(/^How it works$/)!.click(), 0]] as const) {
      small = false;
      make();
      show(several);
      steps().click();
      choose();
      small = true;
      board.reshaped();
      expect(listed()).toHaveLength(left);
    }
  });
  // @spec BOARD-066
  it('never leaves the focus on something hidden', () => {
    show(several);
    steps().click();
    step('gate').focus();
    step('gate').click();
    expect(document.activeElement).toBe(step('gate'));
    stepPanel()!.querySelector<HTMLElement>('button.close')!.focus();
    escape();
    expect(document.activeElement).toBe(step('gate'));
    escape();
    expect(document.activeElement).toBe(steps());

    small = true;
    steps().click();
    step('build').focus();
    step('build').click();
    expect(document.activeElement).toBe(stepPanel());
    escape();
    expect(document.activeElement).toBe(steps());
  });
  // Pins playback § Places: where a person always is.
  // @spec BOARD-008
  it('says where a person decides, and only there', () => {
    const marked = () => [...root.querySelectorAll('[data-how]')].filter((e) => [...e.querySelectorAll('*')].some((x) => visible(x) && x.textContent === 'A person decides here')).map((e) => e.getAttribute('data-how'));
    const told = (line: FeedView['line']) => {
      const { f, floor } = live(several, ms(45), { line });
      board.show(f, floor, ms(45));
    };
    button(/^How it works$/)!.click();
    told(OWN_LINE);
    expect(marked()).toEqual([]);
    told(DESCRIBED);
    expect(marked()).toEqual(['intent-barrier', 'behavior-barrier']);
    told(lineFrom(describedWith('gate')));
    expect(marked()).toEqual(['gate-barrier']);
  });
  // @spec BOARD-005
  it('offers the made-up day only where it exists', () => {
    show(several);
    expect(button(/busy day/i)).toBeUndefined();
    make(true);
    show(several);
    expect(root.textContent).not.toMatch(/everything shown is made up/i);
    button(/busy day/i)!.click();
    expect(actions.madeUpDay).toHaveBeenLastCalledWith(true);
    expect(root.textContent).toMatch(/everything shown is made up/i);
    button(/busy day/i)!.click();
    expect(actions.madeUpDay).toHaveBeenLastCalledWith(false);
  });
  // @spec BOARD-006
  it('names the stage beside the title, where there is a name', () => {
    expect(root.querySelector('[data-stage]')).toBeNull();
    make(false, 'ZZF-110');
    expect(root.querySelector('header [data-stage]')!.textContent).toBe('ZZF-110');
    expect(root.querySelector('h1')!.textContent).toBe('Factory floor');
  });
  // @spec BOARD-020, BOARD-021
  it('has at most one run chosen, and lets it go in every way', () => {
    show(several);
    entry('a').click();
    expect([board.chosen, panel()!.textContent!.includes('First')]).toEqual(['a', true]);
    board.chooseRun('b');
    expect([board.chosen, panel()!.textContent!.includes('Second')]).toEqual(['b', true]);
    for (const letGo of [() => entry('b').click(), () => board.chooseRun('b'), escape, () => button(/^Close/)!.click()]) {
      if (!board.chosen) board.chooseRun('b');
      letGo();
      expect([board.chosen, panel()]).toEqual([null, undefined]);
    }
  });
  // @spec BOARD-022
  it('lets a run go that has left the data', () => {
    show(several);
    entry('a').click();
    show([several[1]!]);
    expect([board.chosen, panel()]).toEqual([null, undefined]);
  });
  // @spec BOARD-023, BOARD-024
  it('tells about the chosen run', () => {
    show([reached('gate', { id: 'a', project: 'folding-app', size: 'medium', mustStop: true }), several[1]!]);
    entry('a').click();
    for (const text of ['A title', 'T-1', 'folding-app', 'medium', 'Intake', '10 min', 'This change touches something sensitive, so Andrei is asked to review it in full.']) expect(panel()!.textContent!.toLowerCase()).toContain(text.toLowerCase());
    entry('b').click();
    expect(panel()!.textContent).not.toContain('sensitive');
  });
  // Pins the factory's floor § When a title is public (FLOOR-010, FLOOR-011): a title held back is null.
  // @spec BOARD-014
  it('says when a title is not public yet', () => {
    show([reached('gate', { id: 'a', title: null })]);
    entry('a').click();
    for (const e of [entry('a'), panel()!]) expect(e.textContent).toContain('Title not public yet');
  });
  // @spec BOARD-026
  it('takes the replay to a chosen run, and keeps the panel of one it does not have', () => {
    const runs = Array.from({ length: 6 }, (_, i) => shipped(`s${i}`, i));
    show(runs);
    entry('s3').click();
    expect(actions.seekRun).toHaveBeenCalledWith('s3');
    board.chooseRun('s0');
    show(runs);
    expect([board.chosen, !!panel()]).toEqual(['s0', true]);
  });
  // @spec BOARD-033
  it('offers the way to live', () => {
    show([shipped('s', 0), reached('gate')], ms(95), (p) => p.choose('replay', ms(95)));
    button(/go to live/i)!.click();
    expect(actions.choose).toHaveBeenCalledWith('live');
  });
  // @spec BOARD-034
  it('stands in for the picture', () => {
    show(several);
    board.cannotDraw();
    expect(root.textContent).toContain('This browser cannot draw the floor. Here it is flat, with the same information.');
    entry('a').click();
    expect(panel()).toBeDefined();
  });
  describe('laid flat', () => {
    const flatButton = () => button(/^flat view$/i);
    const shown = () => [root.classList.contains('flat'), !flat.element.hidden];
    // @spec BOARD-087
    it('is the viewer\'s choice, over and back, and keeps what is chosen', () => {
      show(several);
      expect([shown(), flatButton()!.getAttribute('aria-pressed')]).toEqual([[false, false], 'false']);
      entry('a').click();
      flatButton()!.click();
      expect([shown(), flatButton()!.getAttribute('aria-pressed'), board.flat, board.chosen, !!panel()]).toEqual([[true, true], 'true', true, 'a', true]);
      flatButton()!.click();
      expect([shown(), board.flat, board.chosen]).toEqual([[false, false], false, 'a']);
      expect(laidFlat.mock.calls).toEqual([[true], [false]]);
      for (const a of Object.values(actions)) expect(a).not.toHaveBeenCalled();
      // It stands between the line that says how things stand and the tickets.
      const order = [root.querySelector('.standing')!, flat.element, root.querySelector('.list')!];
      for (const [i, e] of order.slice(1).entries()) expect(order[i]!.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
    // @spec BOARD-034
    it('takes the place of the picture that cannot be drawn, without the button, whatever was shown before', () => {
      for (const before of [false, true]) {
        show(several);
        if (before) flatButton()!.click();
        board.cannotDraw();
        expect([shown(), root.querySelector<HTMLElement>('.corner .plain[aria-pressed]')!.hidden]).toEqual([[true, true], true]);
        make();
      }
    });
    // @spec BOARD-068
    it('has the drawing at rest when it appears while a step is chosen', () => {
      show(several);
      board.chooseStep('build');
      expect(stepPanel()!.querySelector('svg')).toBeNull();
      flatButton()!.click();
      expect(stepPanel()!.querySelector('svg')!.classList.contains('acts')).toBe(false);
      board.chooseStep('intake');
      expect(stepPanel()!.querySelector('svg')!.classList.contains('acts')).toBe(true);
      flatButton()!.click();
      expect(stepPanel()!.querySelector('svg')).toBeNull();
    });
    // @spec FLAT-009
    it('chooses the ticket or the step that is pressed in it, like the lists, and marks it', () => {
      const f = show(several);
      const look = () => flat.show(f.floor(ms(95)), several, { run: board.chosen, step: board.step, choice: board.choice });
      flatButton()!.click();
      look();
      const ticket = flat.element.querySelector<HTMLButtonElement>('[data-ticket="a"]')!;
      ticket.click();
      look();
      expect([board.chosen, !!panel(), ticket.getAttribute('aria-pressed'), entry('a').getAttribute('aria-pressed')]).toEqual(['a', true, 'true', 'true']);
      ticket.click();
      expect(board.chosen).toBeNull();
      const gate = flat.element.querySelector<HTMLElement>('[data-box="gate"]')!;
      gate.querySelector<HTMLButtonElement>('.step-name')!.click();
      look();
      expect([board.step, gate.classList.contains('chosen'), flat.element.querySelectorAll('.box.chosen').length]).toEqual(['gate', true, 1]);
    });
  });
  const drawing = () => stepPanel()?.querySelector('svg') ?? null;
  const acts = () => drawing()!.classList.contains('acts');
  // Pins playback § Places: which place is free is playback's own word.
  // @spec BOARD-068
  it('has a drawing in the panel of a step without 3D, which moves once when the step is chosen and free', () => {
    show(several);
    board.chooseStep('preview');
    expect(drawing()).toBeNull();
    board.cannotDraw();
    // it appears at rest in a panel that is open already
    expect(acts()).toBe(false);
    board.chooseStep('preview');
    const first = drawing();
    expect([acts(), first!.getAttribute('aria-hidden')]).toEqual([true, 'true']);
    board.chooseStep('preview');
    expect(drawing()).not.toBe(first);
    expect(acts()).toBe(true);
    board.chooseStep('gate');
    expect(acts()).toBe(false);
    board.chooseRun('a');
    expect(drawing()).toBeNull();
  });
  // @spec BOARD-068
  it('stops the drawing at once when a crate comes, and does not start it again by itself', () => {
    board.cannotDraw();
    show(several);
    board.chooseStep('preview');
    show(several, ms(95) + 1000);
    expect(acts()).toBe(true);
    show([reached('preview')], ms(95) + 1100);
    expect(acts()).toBe(false);
    show(several, ms(95) + 1200);
    expect(acts()).toBe(false);
    board.chooseStep('preview');
    show(several, ms(95) + 1300);
    show(several, ms(95) + 4300);
    expect(acts()).toBe(false);
  });
  // Pins scene § Crates: the colors here are the scene's own signals.
  // @spec BOARD-068, BOARD-069
  it('has a drawing of its own for each step, with a part that moves and none of the signal colors', () => {
    show([]);
    board.cannotDraw();
    const all = PLACES.map((p) => {
      board.chooseStep(p);
      expect([p, drawing()!.querySelectorAll('[class]').length > 0, acts()]).toEqual([p, true, true]);
      const look = drawing()!.outerHTML.toLowerCase();
      for (const signal of [AMBER, RED, '--sun', 'amber']) expect(look).not.toContain(signal);
      return look;
    });
    // the two approvals have the same barrier and the same stamp
    expect(new Set(all).size).toBe(9);
  });
  // @spec BOARD-068, BOARD-069
  it('has the general drawing for a step the page does not know, and the barrier for its approval', () => {
    const at = (place: Place) => {
      const { f, floor } = live([], ms(95), { line: lineFrom(LONGER) });
      board.show(f, floor, ms(95));
      board.chooseStep(place);
      return drawing()!.outerHTML;
    };
    board.cannotDraw();
    expect(at('safety')).toBe(at('speed'));
    expect(at('safety')).toContain('d-wheel');
    expect(at('build')).not.toBe(at('safety'));
    expect(at('design-barrier')).toBe(at('intent-barrier'));
    expect(acts()).toBe(true);
    for (const signal of [AMBER, RED, '--sun', 'amber']) expect(at('safety').toLowerCase()).not.toContain(signal);
  });
  // @spec BOARD-041, BOARD-042
  it('announces an arrival once, nothing on the way, and nothing in a replay', () => {
    const said: string[] = [];
    const listen = () => {
      const text = root.querySelector('[aria-live=polite]')!.textContent!;
      if (text && text !== said.at(-1)) said.push(text);
    };
    const now = ms(45);
    const { p, f } = live([reached('build')], now);
    board.show(f, p.floor(now), now);
    listen();
    expect(said).toEqual([]);
    const next = feed([reached('preview')], now);
    p.update(next, now);
    for (let t = 0; t < 8000; t += 100) {
      board.show(next, p.floor(now + t), now + t);
      listen();
    }
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/T-1.*Preview/);
    const over = [shipped('s1', 0), shipped('s2', 10)];
    const { p: q, f: g } = live(over, ms(200));
    make();
    said.length = 0;
    for (let t = 0; t < 30_000; t += 200) {
      board.show(g, q.floor(ms(200) + t), ms(200) + t);
      listen();
    }
    expect(said).toEqual([]);
  });
  // @spec BOARD-012, BOARD-041, BOARD-079, BOARD-080
  it('shows how many reviewers are done, and tells a screen reader of none of them', () => {
    const said: string[] = [];
    const where = () => entry('app-T-1-1').querySelector('small')!.textContent;
    const now = ms(55);
    const { p, f } = live([reached('deploy-dev')], now);
    board.show(f, p.floor(now), now);
    board.chooseRun('app-T-1-1');
    const shown = new Set<string | null>();
    for (const done of [0, 1, 2]) {
      const from = now + done * 10_000;
      const next = feed([reached('preview', { review: { startedAt: at(51), of: 2, done } })], from);
      p.update(next, from);
      for (let t = from; t < from + 10_000; t += 100) {
        board.show(next, p.floor(t), t);
        const text = root.querySelector('[aria-live=polite]')!.textContent!;
        if (text && text !== said.at(-1)) said.push(text);
        shown.add(where());
      }
      expect(where()).toBe(`Preview, ${done} of 2 reviewers done`);
      expect(panel()!.textContent).toContain(`Reviewers${done} of 2 done`);
    }
    expect(said).toEqual(['T-1: Preview.']);
  });
  // @spec BOARD-016, BOARD-079
  it('puts how an approval ended before the count', () => {
    const now = ms(45);
    const { p } = live([reached('change-order', { status: 'waiting-approval' })], now);
    const next = feed([reached('build', { review: { startedAt: at(21), of: 2, done: 1 } })], now);
    p.update(next, now);
    const at3 = p.floor(now + 3000);
    board.show(next, at3, now + 3000);
    expect(entries(at3, next.runs)[0]).toMatchObject({ approved: 'Approved', reviewers: '1 of 2 reviewers done' });
    expect(entry('app-T-1-1').querySelector('small')!.textContent).toBe('Approved');
  });
  // @spec BOARD-016, BOARD-041, BOARD-046
  it('tells of an approval once, then of the arrival, each in its own words', () => {
    const said: string[] = [];
    const watch = (p: Playback, f: FeedView, from: number, seconds: number) => {
      const shown = new Set<string>();
      for (let t = from; t < from + seconds * 1000; t += 100) {
        board.show(f, p.floor(t), t);
        const text = root.querySelector('[aria-live=polite]')!.textContent!;
        if (text && text !== said.at(-1)) said.push(text);
        const item = root.querySelector('button[data-run] small');
        if (item) shown.add(item.textContent!);
      }
      return shown;
    };
    const now = ms(45);
    const before = reached('change-order', { status: 'waiting-approval' });
    const next = reached('build', { waits: [looked('change-order', 14, 20, true)] });
    const { p, f } = live([before], now);
    watch(p, f, now, 0.5);
    const g = feed([next], now);
    p.update(g, now + 500);
    expect(watch(p, g, now + 500, 8)).toEqual(new Set(['Reviewed and approved', 'Build']));
    expect(said).toEqual(['T-1, Intent approval: Reviewed and approved.', 'T-1: Build.']);

    make();
    said.length = 0;
    const old = ms(900);
    const { p: q, f: h } = live([shipped('s1', 0)], old);
    watch(q, h, old, 1);
    q.hidden(old + 1000);
    const back = old + 300 * 60_000;
    q.shown(back);
    const late = feed([shipped('s1', 0), shipped('s2', 1000)], back);
    q.update(late, back);
    watch(q, late, back, 6);
    expect(said).toEqual(['s2, Intent approval: Approved. s2, Behavior approval: Approved.']);
  });
  describe('the guided walk', () => {
    const start = ms(200);
    let p: Playback;
    let f: FeedView;
    let time = 0;
    const draw = () => board.show(f, p.floor(time), time);
    /** The page as `main.ts` wires it, on a clock of the test's own. */
    const page = (runs: Run[], over: Partial<FeedView> = {}, madeUpDay = false) => {
      make(madeUpDay);
      time = start;
      ({ p, f } = live(runs, time, over));
      const act = (what: () => void) => () => (what(), draw());
      actions.startWalk.mockImplementation(act(() => p.startWalk(time)));
      actions.pauseWalk.mockImplementation(act(() => p.pauseWalk(time)));
      actions.resumeWalk.mockImplementation(act(() => p.resumeWalk(time)));
      actions.leaveWalk.mockImplementation(act(() => p.leaveWalk(time)));
      draw();
    };
    const later = (seconds: number) => {
      time = start + seconds * 1000;
      draw();
    };
    const send = (runs: Run[]) => {
      f = feed(runs, time);
      p.update(f, time);
      draw();
    };
    const invitation = () => root.querySelector('.invitation');
    /** What the panel shows; words that are kept back only take their room, which the browser tests look at. */
    const seen = () => [...panel()!.querySelectorAll('p, h2, h3')].filter((e) => visible(e) && !e.matches('.later-on')).map((e) => e.textContent);
    const keptBack = () => [...panel()!.querySelectorAll('.later-on')].map((e) => e.textContent);
    const spoken = () => root.querySelector('[aria-live]')!.textContent;
    const one = shipped('ZZF-1', 80, { title: '[app] [Feature] A better list', project: 'garden' });

    // @spec BOARD-070, BOARD-071
    it('is offered where a run has shipped, and not otherwise', () => {
      page([reached('build', { id: 'b' }), ended('rejected')]);
      expect([visible(invitation()), button(/^Guided walk$/)]).toEqual([false, undefined]);
      send([one]);
      expect(visible(invitation())).toBe(true);
      expect(invitation()!.textContent).toContain("New here? Follow one request for Andrei's projects through the factory, in about a minute.");
      button(/^Guided walk$/)!.click();
      expect(actions.startWalk).toHaveBeenCalledTimes(1);
      expect(button(/^Guided walk$/)).toBeUndefined();
    });
    // @spec BOARD-070, BOARD-076
    it('has an invitation that goes away for good', () => {
      page([one], {}, true);
      button(/^Not now$/)!.focus();
      button(/^Not now$/)!.click();
      expect(visible(invitation())).toBe(false);
      expect(document.activeElement).toBe(button(/^Guided walk$/));
      button(/^Busy day$/)!.click();
      draw();
      expect(visible(invitation())).toBe(false);

      page([one]);
      button(/^Start the walk$/)!.click();
      button(/^Leave the walk$/)!.click();
      expect(visible(invitation())).toBe(false);
    });
    // @spec BOARD-071
    it('lets go and closes everything when it starts', () => {
      page([one]);
      button(/^Steps$/)!.click();
      board.chooseStep('gate');
      button(/^How it works$/)!.click();
      button(/^Guided walk$/)!.click();
      expect([board.step, board.chosen, visible(root.querySelector('nav')), visible(root.querySelector('.how'))]).toEqual([null, null, false, false]);
      button(/^Leave the walk$/)!.click();
      expect([visible(root.querySelector('nav')), panel()]).toEqual([false, undefined]);
    });
    // @spec BOARD-072, BOARD-001, BOARD-002, BOARD-003, BOARD-005, BOARD-007, BOARD-034, BOARD-060
    it('has the page to itself', () => {
      page([one], {}, true);
      button(/^Busy day$/)!.click();
      board.cannotDraw();
      p.choose('replay', time);
      draw();
      button(/^Start the walk$/)!.click();
      // What the flat floor has to press is what the scene would have.
      const besides = (e: Element) => visible(e) && !flat.element.contains(e);
      expect([...root.querySelectorAll('button')].filter(besides).map((b) => b.textContent)).toEqual(['Pause', 'Leave the walk']);
      expect([...root.querySelectorAll('header p, input, .list')].filter(visible)).toEqual([]);
      expect(visible(root.querySelector('h1'))).toBe(true);
      expect([...root.querySelectorAll('footer p:not(.standing), .standing > *')].filter(besides).map((e) => e.textContent)).toEqual(['Guided walk. This is how ZZF-1 went through the factory.', 'This browser cannot draw the floor. Here it is flat, with the same information.', 'Everything shown is made up.']);
      button(/^Leave the walk$/)!.click();
      for (const name of [/^How it works$/, /^Busy day$/, /^Steps$/, /^Guided walk$/, /^Live$/, /^Replay$/, /^Pause$/]) expect(button(name)).toBeDefined();
      expect([...root.querySelectorAll('header .title p, input, .list')].every(visible)).toBe(true);
    });
    // @spec BOARD-073
    it('says at each stop what happens there and why', () => {
      page([one], { line: DESCRIBED });
      button(/^Start the walk$/)!.click();
      expect(seen()).toEqual(['ZZF-1, garden', 'Stop 1 of 10', 'A better list', 'Intake', walkAt('intake')]);
      later(19);
      expect(seen()).toEqual(['ZZF-1, garden', 'Stop 3 of 10', 'A better list', 'Intent approval', 'A person decides here', walkAt('intent-barrier'), 'Andrei approved this one.']);
      later(23);
      expect(seen()).toEqual(['ZZF-1, garden', 'Stop 4 of 10', 'A better list', 'Build', walkAt('build')]);
      send([{ ...one, title: null }]);
      expect(seen()).toContain('Title not public yet');
      for (const place of PLACES) {
        expect([place, walkAt(place) === wordsAt(place)]).toEqual([place, false]);
        expect(walkAt(place).split(' ').length).toBeLessThanOrEqual(22);
      }
    });
    // @spec BOARD-073
    it('says what happened to the ticket at a stop, and claims nothing that is not recorded', () => {
      /** The words under the line for each stop. */
      const facts = (run: Run) => {
        page([run]);
        button(/^Start the walk$/)!.click();
        // the last thing a stop says, when its thumbs up has been there for a while
        const found: Record<string, string[]> = {};
        for (let s = 0; s < 90; s++) {
          later(s);
          const { stop } = p.floor(time).walk!;
          if (stop) found[stop.place] = seen().slice(seen().indexOf(walkAt(stop.place)) + 1) as string[];
        }
        return found;
      };
      const base = shipped('a', 80);
      const back = (n: number) => Array.from({ length: n }, (_, i) => [attempt('build', 20 + i, 20.4 + i), attempt('gate', 20.4 + i, 20.8 + i, false)]).flat();
      const sent = (n: number) => facts({ ...base, steps: [...base.steps.slice(0, 2), ...back(n), ...base.steps.slice(2)] })['gate'];
      expect([sent(1), sent(2), sent(3)]).toEqual([['This ticket was sent back from here once.'], ['This ticket was sent back from here twice.'], ['This ticket was sent back from here 3 times.']]);
      const said = (...waits: Run['waits']) => facts({ ...base, waits })['intent-barrier'];
      expect(said(looked('change-order', 14, 20, true))).toEqual(['Andrei reviewed and approved this one.']);
      expect(said(looked('change-order', 14, 20, false))).toEqual(['Andrei approved this one without looking.']);
      expect(said(looked('change-order', 14, 14, true))).toEqual(['Andrei had already approved this one, so it did not wait here.']);
      expect(said()).toEqual(['This ticket did not stop here.']);
      // it waited once, and was then approved before it was shown
      expect(said(wait('approval', 'change-order', 12, 13), looked('change-order', 15, 15, true))).toEqual(['Andrei reviewed and approved this one.']);
    });
    // @spec BOARD-074
    it('pauses, goes on and is left', () => {
      page([one]);
      button(/^Start the walk$/)!.click();
      button(/^Pause$/)!.click();
      later(60);
      expect(seen()).toContain('Stop 1 of 10');
      button(/^Go on$/)!.click();
      later(68);
      expect(seen()).toContain('Stop 2 of 10');
      escape();
      expect(actions.leaveWalk).toHaveBeenCalledTimes(1);
      expect([panel(), visible(root.querySelector('.list'))]).toEqual([undefined, true]);
    });
    // @spec BOARD-074, BOARD-076, BOARD-084
    it('is left for what is clicked in the scene', () => {
      page([one, reached('build', { id: 'b' })]);
      button(/^Start the walk$/)!.click();
      board.chooseRun('ZZF-1');
      expect([p.floor(time).walk, board.chosen, panel()!.getAttribute('aria-label')]).toEqual([null, 'ZZF-1', 'The chosen ticket']);
      expect(visible(document.activeElement)).toBe(true);
      expect(document.activeElement).toBe(entry('ZZF-1'));
      button(/^Guided walk$/)!.click();
      board.chooseStep('gate');
      expect([p.floor(time).walk, board.chosen, board.step]).toEqual([null, null, 'gate']);
      expect(document.activeElement).toBe(panel());
      expect(spoken()).not.toContain(wordsAt('gate'));
      // a replay behind the walk goes to the chosen run
      escape();
      p.choose('replay', time);
      draw();
      button(/^Guided walk$/)!.click();
      board.chooseRun('ZZF-1');
      expect(actions.seekRun).toHaveBeenLastCalledWith('ZZF-1');
      // a run that the page no longer has cannot be chosen
      button(/^Guided walk$/)!.click();
      send([shipped('other', 90)]);
      board.chooseRun('ZZF-1');
      draw();
      expect([p.floor(time).walk, board.chosen, visible(document.activeElement)]).toEqual([null, null, true]);
    });
    // @spec BOARD-075
    it('says at its end that the ticket went live, how long it took, and offers to start again', () => {
      page([one]);
      button(/^Start the walk$/)!.click();
      later(80);
      expect(seen()).toEqual(['ZZF-1, garden', 'A better list', 'That is the whole line. This ticket went live.', 'It took 1 h 20 min from start to end.']);
      expect(button(/^Leave the walk$/)).toBeDefined();
      button(/^Start again$/)!.click();
      expect(seen()).toContain('Stop 1 of 10');
    });
    // @spec BOARD-076
    it('keeps the focus on one button through the walk and gives it back after', () => {
      page([one]);
      button(/^Start the walk$/)!.focus();
      button(/^Start the walk$/)!.click();
      const play = button(/^Pause$/)!;
      expect(document.activeElement).toBe(play);
      later(80);
      expect([document.activeElement === play, play.textContent]).toEqual([true, 'Start again']);
      play.click();
      expect([document.activeElement === play, play.textContent]).toEqual([true, 'Pause']);
      button(/^Leave the walk$/)!.focus();
      button(/^Leave the walk$/)!.click();
      expect(document.activeElement).toBe(button(/^Guided walk$/));
    });
    // @spec BOARD-081, BOARD-073
    it('says that a stop was approved only from its thumbs up on, and keeps the room before', () => {
      const first = shipped('a', 80).waits[0]!;
      for (const [change, words] of [
        [first, 'Andrei approved this one.'],
        [looked('change-order', 14, 20, true), 'Andrei reviewed and approved this one.'],
        [looked('change-order', 14, 20, false), 'Andrei approved this one without looking.'],
        [looked('change-order', 14, 14, true), 'Andrei had already approved this one, so it did not wait here.'],
      ] as const) {
        page([{ ...one, waits: [change, one.waits[1]!] }]);
        button(/^Start the walk$/)!.click();
        for (const [begins, text] of [[14, words], [50, 'Andrei approved this one.']] as const) {
          for (const before of [0.1, 2, 3.9]) later(begins + before), expect([before, seen().includes(text), keptBack()]).toEqual([before, false, [text]]);
          for (const after of [4.1, 6, 7.9]) later(begins + after), expect([after, seen().at(-1), keptBack()]).toEqual([after, text, []]);
          later(begins + 8.1);
          expect([seen().includes(text), keptBack()]).toEqual([false, []]);
        }
      }
      // nothing is kept back where no approval is recorded
      page([{ ...one, waits: [] }]);
      button(/^Start the walk$/)!.click();
      later(14.5);
      expect([seen().at(-1), keptBack()]).toEqual(['This ticket did not stop here.', []]);
    });
    // @spec BOARD-081
    it('keeps the words back for as long as the walk is paused before the thumbs up', () => {
      page([one]);
      button(/^Start the walk$/)!.click();
      later(16);
      button(/^Pause$/)!.click();
      later(60);
      expect(keptBack()).toEqual(['Andrei approved this one.']);
      send([{ ...one, title: null }]);
      expect([seen().includes('Title not public yet'), keptBack()]).toEqual([true, ['Andrei approved this one.']]);
      button(/^Go on$/)!.click();
      later(61);
      expect(keptBack()).toEqual(['Andrei approved this one.']);
      later(62.5);
      expect([seen().at(-1), keptBack()]).toEqual(['Andrei approved this one.', []]);
    });
    // @spec BOARD-077, BOARD-081
    it('tells a screen reader of each stop once, and of an approval when its words appear', () => {
      page([one, reached('build', { id: 'b' })]);
      const said: string[] = [];
      const listen = () => spoken() !== said.at(-1) && said.push(spoken()!);
      button(/^Start the walk$/)!.click();
      listen();
      root.querySelector('[aria-live]')!.textContent = 'not again';
      later(3);
      button(/^Pause$/)!.click();
      button(/^Go on$/)!.click();
      send([one, reached('gate', { id: 'b' })]);
      expect(spoken()).toBe('not again');
      for (let s = 7; s < 85; s++) later(s), listen();
      // ten stops, two approvals and the end
      expect(said).toHaveLength(13);
      expect(said.slice(2, 4)).toEqual([`ZZF-1, garden. Stop 3 of 10. A better list. Intent approval. ${walkAt('intent-barrier')}`, 'Andrei approved this one.']);
      expect(said.at(-1)).toMatch(/That is the whole line\. This ticket went live\. It took 1 h 20 min/);
      // what moved meanwhile is not told afterwards
      button(/^Leave the walk$/)!.click();
      later(90);
      expect(spoken()).toBe(said.at(-1));
    });
    // @spec BOARD-078
    it('begins each stop at the top of its panel', () => {
      page([one]);
      button(/^Start the walk$/)!.click();
      panel()!.scrollTop = 40;
      later(3);
      expect(panel()!.scrollTop).toBe(40);
      later(8);
      expect(panel()!.scrollTop).toBe(0);
    });
  });

  // @spec BOARD-044
  it('shows text from the data as text', () => {
    const bad = '<img src=x onerror=alert(1)>';
    show([reached('gate', { id: 'a', title: bad, project: bad, ticket: bad })]);
    entry('a').click();
    expect(root.querySelector('img')).toBeNull();
    expect(entry('a').textContent).toContain(bad);
    // the factory's words too
    const factory = { steps: [{ id: 'gate', name: bad, description: bad, approval: { name: bad, description: bad } }, { id: 'b', name: 'B', description: bad, after: null }] };
    const { f, floor } = live([reached('gate', { id: 'a' }), { ...shipped('s', 90), steps: [attempt('gate', 1, 2)] }], ms(95), { line: lineFrom(factory) });
    board.show(f, floor, ms(95));
    button(/^How it works$/)!.click();
    for (const place of ['gate', 'gate-barrier', 'b']) {
      board.chooseStep(place);
      expect(stepPanel()!.textContent).toContain(bad);
    }
    button(/^Flat view$/)!.click();
    board.show(f, floor, ms(96));
    button(/^Guided walk$/)?.click();
    expect([...document.querySelectorAll('img')]).toEqual([]);
  });
  // The scene keeps drawing while the list is used: an entry must not be replaced under the pointer or lose the focus.
  it('keeps the entries it has', () => {
    show(several);
    const e = entry('a');
    e.focus();
    show(several, ms(96));
    expect(entry('a')).toBe(e);
    expect(document.activeElement).toBe(e);
  });
});
