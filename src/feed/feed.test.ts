import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { at, describedAs, describedWith, LONGER, looked, PLACES, reached, run, SHORTER } from '../testing/runs';
import { Feed, type Answer, type FeedView } from './feed';
import { accept, KINDS, lineOf, OUTCOMES, STATUSES, type PublicFile, type Run } from './format';
import { askMadeUpDay, dayLineOf, fileAt, LENGTH, moments, type DayLine } from './made-up-day';
import { OWN_LINE } from './own-line';
import { Places } from '../playback/places';
import { staysOf } from '../playback/stays';
import sample from './sample.json';
import sampleReview from './sample-review.json';

const file = (sent = 0, runs: Run[] = [run()]): PublicFile => ({ format: 1, sentAt: at(sent), runs });
const with_ = (over: object) => ({ ...file(), runs: [{ ...reached('gate'), ...over }] });

describe('what the feed accepts', () => {
  // Pins the factory's floor § The public file (FLOOR-001 to FLOOR-007) and conductor § Steps, § Run status and outcome:
  // the sample was made by the factory's own code from its real records.
  // @spec FEED-010, FEED-011
  it('takes a file the factory made', () => {
    expect(accept(sample)).toEqual(sample);
    expect(sample.runs.length).toBeGreaterThan(2);
  });

  // @spec FEED-011
  it('takes every name the factory defines', () => {
    for (const { id: step } of OWN_LINE.steps) expect(accept(with_({ step }))).not.toBeNull();
    for (const status of STATUSES) expect(accept(with_({ status }))).not.toBeNull();
    for (const outcome of OUTCOMES) expect(accept(with_({ outcome }))).not.toBeNull();
    for (const kind of KINDS) expect(accept(with_({ waits: [{ kind, step: 'gate', shownAt: at(1), dealtAt: at(2) }] }))).not.toBeNull();
  });

  // @spec FEED-010
  it.each([['no object', 'x'], ['null', null], ['another format', { ...file(), format: 2 }], ['no time', { ...file(), sentAt: 'soon' }], ['no list of runs', { ...file(), runs: {} }]])('refuses %s', (_, raw) => {
    expect(accept(raw)).toBeNull();
  });

  const attempt = reached('gate').steps[0]!;
  const wait = reached('gate').waits[0]!;
  // @spec FEED-011, FEED-012
  it.each<[string, object]>([
    ['a step that is not on the line', { step: 'dance' }], ['a step that is no text', { step: 3 }], ['an unknown status', { status: 'x' }], ['an unknown outcome', { outcome: 'x' }], ['an unknown size', { size: 'huge' }],
    ['a time that is none', { startedAt: 'x' }], ['an end that is none', { endedAt: 'x' }], ['a title that is no text', { title: 3 }], ['a missing identifier', { id: undefined }], ['a must-stop that is no yes or no', { mustStop: 'no' }],
    ['an attempt at a step without a name', { steps: [{ ...attempt, step: ' ' }] }], ['a wait at a step without a name', { waits: [{ ...wait, step: '' }] }], ['an attempt without a result', { steps: [{ ...attempt, passed: undefined }] }], ['an attempt without an end', { steps: [{ ...attempt, endedAt: null }] }],
    ['a wait of an unknown kind', { waits: [{ ...wait, kind: 'x' }] }], ['a wait without a time', { waits: [{ ...wait, shownAt: 'x' }] }], ['no waits', { waits: undefined }],
  ])('refuses the whole file for one run with %s', (_, over) => {
    expect(accept({ ...file(), runs: [run(), { ...reached('gate'), ...over }] })).toBeNull();
  });

  // @spec FEED-016
  it('takes whether Andrei reviewed a change, and nothing else in its place', () => {
    const read = (reviewed: unknown) => accept({ ...file(), runs: [run({ waits: [{ ...wait, reviewed } as never] })] })!.runs[0]!.waits[0]!.reviewed;
    expect([true, false].map(read)).toEqual([true, false]);
    for (const other of [undefined, null, 'yes', 1, {}]) expect(read(other)).toBeUndefined();
    expect(accept({ ...file(), runs: [run({ waits: [looked('preview', 1, 2, false)] })] })!.runs[0]!.waits[0]).toEqual(looked('preview', 1, 2, false));
  });

  // Pins the factory's floor § The public file (FLOOR-018): a file it sent while reviewers looked at a run.
  // @spec FEED-011, FEED-017
  it('takes the review under way from a file the factory made', () => {
    const { runs } = accept(sampleReview)!;
    expect(runs).toEqual(sampleReview.runs);
    expect(runs.map((r) => r.review).filter(Boolean)).toEqual([{ startedAt: expect.stringMatching(/^20.*Z$/), of: 2, done: 0 }]);
  });
  // @spec FEED-017
  it('takes a review only as a whole, and no review in place of one it cannot use', () => {
    const read = (over: object) => {
      const taken = accept({ ...file(), runs: [{ ...run(), ...over }] });
      expect(taken).not.toBeNull();
      return taken!.runs[0]!.review ?? null;
    };
    const good = { startedAt: at(1), of: 4, done: 3 };
    for (const review of [good, { ...good, done: 0 }, { ...good, done: 4 }, { ...good, of: 1, done: 0 }]) expect(read({ review })).toEqual(review);
    expect(read({})).toBeNull();
    const bad = [null, undefined, 'x', 3, true, [], {}, { ...good, startedAt: 'soon' }, { ...good, startedAt: undefined }, { ...good, of: 0, done: 0 }, { ...good, of: 2.5 }, { ...good, of: '4' }, { ...good, done: 5 }, { ...good, done: -1 }, { ...good, done: 1.5 }, { ...good, done: null }];
    for (const review of bad) expect(read({ review })).toBeNull();
  });

  // @spec FEED-011, FEED-018
  it('takes tokens that are a whole number, and none in place of anything else', () => {
    const read = (over: object) => {
      const taken = accept({ ...file(), runs: [{ ...run(), ...over }] });
      expect(taken).not.toBeNull();
      return taken!.runs[0]!.tokens ?? null;
    };
    for (const tokens of [0, 1, 21_300_000]) expect(read({ tokens })).toBe(tokens);
    expect(read({})).toBeNull();
    for (const tokens of [null, undefined, -1, 1.5, '640000', '', true, [], {}, [3]]) expect(read({ tokens })).toBeNull();
  });

  // @spec FEED-014
  it('ignores parts it does not know', () => {
    const more = { ...file(), extra: 1, runs: [{ ...run(), extra: { a: 1 } }] };
    expect(accept(more)).toMatchObject(file());
  });
});

describe('asking', () => {
  let asked: { signal: AbortSignal; answer: (a: Answer) => void; fail: () => void }[];
  let last: FeedView;
  let feed: Feed;
  const settle = () => vi.advanceTimersByTimeAsync(0);
  const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
  const answer = async (body: unknown, status = 200) => {
    asked.at(-1)!.answer({ status, body: typeof body === 'string' ? body : JSON.stringify(body) });
    await settle();
  };
  const fail = async () => {
    asked.at(-1)!.fail();
    await settle();
  };
  const next = () => pass(5);
  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse(at(0)) });
    asked = [];
    last = { state: 'waiting', runs: [], sentAt: null, knownUntil: null, line: OWN_LINE };
    feed = new Feed((signal) => new Promise((resolve, reject) => asked.push({ signal, answer: resolve, fail: () => reject(new Error('no network')) })), (v) => (last = v));
  });
  afterEach(() => {
    feed.close();
    vi.useRealTimers();
  });

  // @spec FEED-001
  it('asks at once, and again five seconds after each answer', async () => {
    feed.open(true);
    expect(asked).toHaveLength(1);
    await pass(3);
    await answer(file());
    await pass(4.9);
    expect(asked).toHaveLength(1);
    await pass(0.2);
    expect(asked).toHaveLength(2);
  });

  // @spec FEED-002
  it('gives up after eight seconds', async () => {
    feed.open(true);
    await pass(7.9);
    expect(asked[0]!.signal.aborted).toBe(false);
    await pass(0.2);
    expect(asked[0]!.signal.aborted).toBe(true);
    await next();
    expect(asked).toHaveLength(2);
  });

  // @spec FEED-003, FEED-004
  it('does not ask while the page is hidden, and asks at once when it is shown', async () => {
    feed.open(true);
    feed.visible(false);
    await answer(file());
    await pass(60);
    expect(asked).toHaveLength(1);
    feed.visible(true);
    expect(asked).toHaveLength(2);
    feed.visible(false);
    feed.visible(true);
    expect(asked).toHaveLength(2);
  });

  // @spec FEED-020, FEED-021, FEED-026, FEED-027
  it('is waiting until an answer, then current with the runs and their times', async () => {
    feed.open(true);
    expect(last.state).toBe('waiting');
    await answer(file(3));
    expect(last).toEqual({ state: 'current', runs: file(3).runs, sentAt: at(3), knownUntil: Date.now(), line: OWN_LINE });
    await next();
    await pass(1);
    await answer(file(3));
    expect(last).toMatchObject({ state: 'current', sentAt: at(3), knownUntil: Date.now() });
  });

  // @spec FEED-013, FEED-021
  it('keeps the newer of two files that arrive out of order', async () => {
    feed.open(true);
    await answer(file(5, [reached('gate')]));
    await next();
    await answer(file(4, [reached('build')]));
    expect(last).toMatchObject({ state: 'current', sentAt: at(5), runs: [{ step: 'gate' }] });
  });

  // @spec FEED-020, FEED-022, FEED-025, FEED-027
  it('says it cannot reach the factory after three failures in a row, and keeps the runs', async () => {
    feed.open(true);
    await answer(file());
    const known = last.knownUntil;
    for (const [i, failing] of [fail, () => answer('', 500), fail].entries()) {
      await next();
      expect(last.state).toBe('current');
      await failing();
      expect(last.state).toBe(i < 2 ? 'current' : 'unreachable');
    }
    expect(last).toMatchObject({ runs: file().runs, knownUntil: known });
    await next();
    await answer(file(1));
    expect(last.state).toBe('current');
    await next();
    await fail();
    expect(last.state).toBe('current');
  });

  // @spec FEED-020, FEED-022
  it('stays waiting while the first requests fail, up to the third', async () => {
    feed.open(true);
    for (const state of ['waiting', 'waiting', 'unreachable']) {
      await fail();
      expect(last.state).toBe(state);
      await next();
    }
  });

  // @spec FEED-012, FEED-023, FEED-025
  it('says when it does not understand, and keeps the runs', async () => {
    feed.open(true);
    await answer(file());
    for (const bad of ['{', { ...file(9), format: 2 }, { ...file(9), runs: [run(), { id: 1 }] }]) {
      await next();
      await answer(bad);
      expect(last).toMatchObject({ state: 'not-understood', runs: file().runs, sentAt: at(0) });
    }
  });

  // @spec FEED-024
  it('is empty when there is no file, unless there was one', async () => {
    feed.open(true);
    await answer('', 404);
    expect(last).toMatchObject({ state: 'empty', runs: [] });
    await next();
    await answer(file());
    for (const state of ['current', 'current', 'unreachable']) {
      await next();
      await answer('', 404);
      expect(last.state).toBe(state);
    }
  });
});

describe('the line', () => {
  const read = async (factory: unknown, runs: Run[] = [run()]) => {
    vi.useFakeTimers();
    let view: FeedView | undefined;
    const f = new Feed(async () => ({ status: 200, body: JSON.stringify({ ...file(0, runs), factory }) }), (v) => (view = v));
    f.open(true);
    await vi.advanceTimersByTimeAsync(0);
    f.close();
    vi.useRealTimers();
    return view!;
  };
  const step = (id: string, over: object = {}) => ({ id, name: `The ${id}`, description: `Does ${id}.`, approval: null, ...over });
  const plain = { approval: null, gate: false, backTo: null, beside: [] };

  // Pins the factory's shape § Steps (SHAPE-002) and floor § The public file (FLOOR-014): the sample is a file the factory sent.
  // @spec FEED-015, FEED-040
  it("is the factory's own, whose words the page has a copy of", async () => {
    const { line } = await read(sampleReview.factory);
    expect(line.own).toBe(false);
    expect(line.steps.map((s) => [s.id, s.name, s.description, s.approval?.name, s.approval?.description, s.gate, s.backTo])).toEqual(
      sampleReview.factory.steps.map((s) => [s.id, s.name, s.description, s.approval?.name, s.approval?.description, s.gate, s.backTo]),
    );
    expect(OWN_LINE).toEqual({ steps: line.steps, own: true });
    expect(line.steps.flatMap((s) => (s.approval ? [s.id] : []))).toEqual(['change-order', 'preview']);
  });
  // @spec FEED-015
  it('has the steps in the order of the description, whatever they are', async () => {
    const asked = { name: 'The yes', description: 'Somebody says yes.' };
    const { line, state } = await read({ steps: [step('b', { after: 'z' }), step('a', { approval: { kind: 'k', ...asked }, gate: true, backTo: 'b' }), step('c', { after: 'z', backTo: 'a' })] }, [run({ step: 'a' })]);
    expect(state).toBe('current');
    expect(line).toEqual({
      own: false,
      steps: [
        { ...plain, id: 'b', name: 'The b', description: 'Does b.', beside: ['c'] },
        { ...plain, id: 'a', name: 'The a', description: 'Does a.', approval: asked, gate: true, backTo: 'b' },
        { ...plain, id: 'c', name: 'The c', description: 'Does c.', backTo: 'a', beside: ['b'] },
      ],
    });
  });
  // @spec FEED-015
  it.each<[string, object, object]>([
    ['a gate that is not true', { gate: 'yes' }, {}], ['a way back to a later step', { backTo: 'c' }, {}], ['a way back to itself', { backTo: 'b' }, {}], ['a way back to no step', { backTo: 'x' }, {}], ['a way back that is no text', { backTo: 1 }, {}],
    ['an `after` that is no text', { after: null }, {}], ['an `after` of its own', { after: 'x' }, {}], ['an approval that is a list', { approval: [] }, {}], ['an approval that is `true`', { approval: true }, {}],
  ])('leaves out %s and uses the rest', async (_, over, rest) => {
    const { line } = await read({ steps: [step('intake', { after: null }), step('b', over), step('c', { after: 1 })] });
    expect(line).toMatchObject({ own: false, steps: [{ id: 'intake' }, { ...plain, ...rest, id: 'b' }, { id: 'c', beside: [] }] });
  });
  // @spec FEED-015
  it.each<[string, unknown]>([
    ['no description', undefined], ['null', null], ['a text', 'x'], ['a list', [step('intake')]], ['no steps', {}], ['steps that are no list', { steps: {} }], ['an empty list', { steps: [] }],
    ['a step that is no object', { steps: [step('intake'), null] }], ['a step that is a text', { steps: [step('intake'), 'build'] }], ['a step without an identifier', { steps: [step('intake'), step('b', { id: undefined })] }],
    ['a step without a name', { steps: [step('intake'), step('b', { name: undefined })] }], ['a blank name', { steps: [step('intake'), step('b', { name: '  ' })] }], ['a step without an explanation', { steps: [step('intake'), step('b', { description: 3 })] }],
    ['two steps of one identifier', { steps: [step('intake'), step('b'), step('b')] }], ['an approval without a name', { steps: [step('intake', { approval: { description: 'x' } })] }], ['an approval with a blank explanation', { steps: [step('intake', { approval: { name: 'x', description: '' } })] }],
  ])("is the page's own with %s, and the runs are still used", async (_, factory) => {
    expect(await read(factory)).toMatchObject({ state: 'current', line: OWN_LINE, runs: [run()] });
  });
  // @spec FEED-011
  it('has the step at which an open run is, or the file is refused', () => {
    const factory = SHORTER;
    const at_ = (over: Partial<Run>) => accept({ ...file(0, [{ ...reached('preview'), ...over }]), factory });
    expect(at_({})).not.toBeNull();
    for (const status of STATUSES.filter((s) => s !== 'ended')) expect([status, at_({ step: 'deploy-dev', status })]).toEqual([status, null]);
    expect(at_({ step: 'deploy-dev', status: 'ended', outcome: 'abandoned', endedAt: at(99) })).not.toBeNull();
    // the page's own line stands in for a description that cannot be used, here too
    expect(accept({ ...file(0, [run({ step: 'design' })]), factory: { steps: [{ id: 'design' }] } })).toBeNull();
    expect(accept({ ...file(0, [run({ step: 'design' })]), factory: LONGER })).not.toBeNull();
  });
  // @spec FEED-011, FEED-015
  it('changes with the file, and an older page refuses a run at a step it does not have', async () => {
    const names = async (factory: object) => (await read(factory)).line.steps.map((s) => s.id);
    expect(await names(LONGER)).toHaveLength(12);
    expect(await names(SHORTER)).not.toContain('deploy-dev');
    expect(await names(describedAs('intake'))).toEqual(['intake']);
    expect((await read(describedWith(), [run({ step: 'design' })])).state).toBe('not-understood');
  });
});

describe('the made-up day', () => {
  const files = () => moments().map((m) => fileAt(Date.parse(at(0)), m));
  // @spec FEED-031
  it('is made of files the feed accepts, each sent at its moment', async () => {
    expect(files().length).toBeGreaterThan(10);
    for (const [i, f] of files().entries()) {
      expect(accept(JSON.parse(JSON.stringify(f)))).toEqual(f);
      expect(Date.parse(f.sentAt)).toBe(Date.parse(at(0)) + moments()[i]!);
    }
    let now = Date.parse(at(0));
    const ask = askMadeUpDay(() => now);
    now += moments()[2]!;
    expect(accept(JSON.parse((await ask(new AbortController().signal)).body))).toEqual(files()[2]);
  });

  // @spec FEED-032
  it('contains every situation', () => {
    const line = new Places(lineOf(files()[0]!));
    const all = files().flatMap((f) => f.runs);
    const present = files().map((f) => f.runs.filter((r) => r.status !== 'ended').map((r) => staysOf(r, line).at(-1)!));
    expect(new Set(all.flatMap((r) => staysOf(r, line).map((s) => s.place)))).toEqual(new Set(PLACES));
    expect(all.some((r) => r.steps.some((s, i) => s.step === 'gate' && !s.passed && r.steps.slice(i).some((x) => x.step === 'gate' && x.passed)))).toBe(true);
    for (const status of STATUSES) expect(all.some((r) => r.status === status)).toBe(true);
    for (const outcome of OUTCOMES) expect(all.some((r) => r.outcome === outcome)).toBe(true);
    expect(all.some((r) => r.mustStop)).toBe(true);
    expect(all.some((r) => r.title === null)).toBe(true);
    expect(new Set(all.flatMap((r) => r.waits.filter((w) => w.kind === 'approval').map((w) => w.reviewed)))).toEqual(new Set([true, false, undefined]));
    const reviews = all.flatMap((r) => r.review ?? []);
    for (const done of ['none', 'some', 'all']) expect(reviews.some((r) => (r.done === 0 ? 'none' : r.done < r.of ? 'some' : 'all') === done)).toBe(true);
    const counted = (r: Run) => typeof r.tokens === 'number';
    expect([all.some(counted), all.some((r) => r.status === 'ended' && !counted(r)), all.some((r) => r.status !== 'ended' && counted(r))]).toEqual([true, true, false]);
    for (const f of files()) expect(lineOf(f)).toEqual({ ...OWN_LINE, own: false });
    expect(present.some((stays) => new Set(stays.map((s) => s.place)).size < stays.length)).toBe(true);
  });

  // @spec FEED-034
  it('starts again ten seconds after its last file', async () => {
    expect(LENGTH).toBe(moments().at(-1)! + 10_000);
    let now = Date.parse(at(0));
    const ask = askMadeUpDay(() => now);
    const get = async () => accept(JSON.parse((await ask(new AbortController().signal)).body))!;
    now += LENGTH - 1;
    const before = await get();
    now += 1;
    const after = await get();
    expect(after.runs.length).toBe(files()[0]!.runs.length);
    expect(Date.parse(after.sentAt)).toBeGreaterThan(Date.parse(before.sentAt));
    // a crate of the new day is not mistaken for one of the old
    expect(after.runs.map((r) => r.id).filter((id) => before.runs.some((r) => r.id === id))).toEqual([]);
  });

  const other = (line: DayLine) => moments(line).map((m) => fileAt(Date.parse(at(0)), m, line));
  // @spec FEED-041, FEED-032
  it.each<[DayLine, number, number]>([['longer', 12, 3], ['shorter', 7, 2]])('can have a %s line, with runs at every place on it', async (kind, steps, approvals) => {
    const all = other(kind);
    for (const f of all) expect(accept(JSON.parse(JSON.stringify(f)))).toEqual(f);
    const line = lineOf(all[0]!);
    expect([line.own, line.steps.length, line.steps.filter((s) => s.approval).length]).toEqual([false, steps, approvals]);
    const places = new Places(line);
    const been = (runs: Run[]) => new Set(runs.flatMap((r) => staysOf(r, places).map((s) => s.place)));
    expect(new Set(all.flatMap((f) => [...been(f.runs.filter((r) => r.status !== 'ended'))]))).toEqual(new Set(places.all));
    let now = Date.parse(at(0));
    const ask = askMadeUpDay(() => now, kind);
    now += moments(kind)[3]!;
    expect(accept(JSON.parse((await ask(new AbortController().signal)).body))).toEqual(all[3]);
  });
  // @spec FEED-041
  it('has two steps at the same time on the longer line, and a run from before on the shorter one', () => {
    expect(lineOf(other('longer')[0]!).steps.filter((s) => s.beside.length).map((s) => [s.id, s.beside])).toEqual([['security-check', ['speed-check']], ['speed-check', ['security-check']]]);
    const today = OWN_LINE.steps.map((s) => s.id);
    expect(lineOf(other('longer')[0]!).steps.filter((s) => today.includes(s.id)).map((s) => s.id)).toEqual(today);
    expect(lineOf(other('shorter')[0]!).steps.map((s) => s.id)).toEqual(today.filter((s) => s !== 'deploy-dev'));
    for (const f of other('shorter')) expect(f.runs.filter((r) => r.steps.some((s) => s.step === 'deploy-dev')).map((r) => [r.ticket, r.status])).toEqual([['DAY-3', 'ended']]);
  });
  // @spec FEED-041
  it('takes the line from the address', () => {
    expect(['', '?line=longer', '?a=1&line=shorter', '?line=', '?line=dance', '?longer'].map(dayLineOf)).toEqual(['today', 'longer', 'shorter', 'today', 'today', 'today']);
  });
});
