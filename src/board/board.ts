// The page around the picture.
import type { FeedView } from '../feed/feed';
import type { Run } from '../feed/format';
import { canReplay, type Floor, type Speed } from '../playback/playback';
import { PLACES, type Place } from '../playback/stays';
import { approvedAs, DECIDES, entries, HOW, panelStays, PLACE_NAMES, standing, titleOf, type Entry } from './words';

export interface Actions {
  choose(mode: 'live' | 'replay'): void;
  pause(): void;
  resume(): void;
  seek(moment: number): void;
  speed(speed: Speed): void;
  seekRun(id: string): void;
  madeUpDay(on: boolean): void;
}
const SPEEDS: Speed[] = [0.5, 1, 2, 4];

/** Makes an element. Text goes in as text, never as HTML. */
// @spec BOARD-044
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: { text?: string; class?: string; hidden?: boolean; click?: () => void } & Record<`aria-${string}` | `data-${string}` | 'type' | 'tabindex' | 'role' | 'id', string> | object = {}, ...children: Node[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === 'text') e.textContent = value;
    else if (name === 'click') e.addEventListener('click', value);
    else if (name === 'hidden') e.hidden = value;
    else e.setAttribute(name, value);
  }
  e.append(...children);
  return e;
}
const say = (e: HTMLElement, text: string) => {
  if (e.textContent !== text) e.textContent = text;
};
const press = (e: HTMLElement, on: boolean) => {
  if (e.getAttribute('aria-pressed') !== String(on)) e.setAttribute('aria-pressed', String(on));
};
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

// @spec BOARD-001, BOARD-002, BOARD-005, BOARD-006, BOARD-040
export class Board {
  private run: string | null = null;
  private last: { feed: FeedView; floor: Floor; now: number } | null = null;
  private readonly items = new Map<string, HTMLButtonElement>();
  /** Where the screen reader last heard each run to be; null when that has to be learned without speaking. */
  private heard: Map<string, string> | null = null;
  /** The thumbs up a screen reader was told of, with how long each stood when last seen. */
  private told = new Map<string, number>();
  private madeUp = false;

  private readonly live = el('button', { text: 'Live', click: () => this.actions.choose('live') });
  private readonly replay = el('button', { text: 'Replay', click: () => this.actions.choose('replay') });
  private readonly noReplay = el('p', { id: 'no-replay', class: 'no-replay', hidden: true, text: 'Nothing to replay yet' });
  private readonly standing = el('span');
  private readonly toLive = el('button', { text: 'Go to live', class: 'link', hidden: true, click: () => this.actions.choose('live') });
  private readonly noPicture = el('p', { class: 'no-picture', hidden: true, text: 'This browser cannot draw the floor. The list has the same information.' });
  private readonly list = el('div', { class: 'list', role: 'group', 'aria-label': 'Tickets' });
  private readonly play = el('button', { text: 'Pause', click: () => (this.last?.floor.replay?.paused ? this.actions.resume() : this.actions.pause()) });
  private readonly bar = el('input', { type: 'range', min: '0', step: '1', 'aria-label': 'Moment of the replay' });
  private readonly speeds = SPEEDS.map((s) => el('button', { text: s === 0.5 ? '½×' : `${s}×`, 'data-speed': String(s), 'aria-label': s === 0.5 ? 'Half speed' : `${s} times speed`, click: () => this.actions.speed(s) }));
  private readonly controls = el('div', { class: 'controls', hidden: true }, this.play, this.bar, el('div', { class: 'choice', role: 'group', 'aria-label': 'Speed' }, ...this.speeds));
  private readonly details = el('div');
  private readonly panel = el('aside', { class: 'sheet', hidden: true, 'aria-label': 'The chosen ticket' }, el('button', { class: 'close', text: '×', 'aria-label': 'Close the ticket', click: () => this.letGo() }), this.details);
  private readonly decides = new Map(PLACES.map((p) => [p, el('p', { class: 'decides', hidden: true, text: DECIDES })]));
  private readonly how = el('section', { class: 'sheet how', hidden: true, 'aria-label': 'How it works' },
    el('button', { class: 'close', text: '×', 'aria-label': 'Close the explanation', click: () => this.closeHow() }),
    el('h2', { text: 'How it works' }),
    ...PLACES.map((p) => el('div', { 'data-how': p, tabindex: '-1' }, el('h3', { text: PLACE_NAMES[p] }), this.decides.get(p)!, el('p', { text: HOW[p] }))));
  private readonly howButton = el('button', { text: 'How it works', class: 'plain', click: () => this.openHow() });
  private readonly spoken = el('p', { class: 'spoken', 'aria-live': 'polite' });
  private readonly footer = el('footer');
  private readonly actions: Actions;
  private shownRun = '';

  constructor(private readonly root: HTMLElement, private readonly o: { actions: Actions; madeUpDay: boolean; stage: string | null; color: (project: string) => string }) {
    this.actions = o.actions;
    this.bar.addEventListener('input', () => this.actions.seek(Number(this.bar.value)));
    const buttons = el('div', { class: 'buttons' }, this.howButton);
    this.footer.append(el('p', { class: 'standing' }, this.standing, this.toLive), this.noPicture);
    if (import.meta.env.VITE_STAGE !== 'production' && o.madeUpDay) {
      const notice = el('p', { class: 'made-up', hidden: true });
      const day = el('button', { class: 'plain', text: 'Busy day', 'aria-pressed': 'false', click: () => {
        this.madeUp = !this.madeUp;
        press(day, this.madeUp);
        notice.hidden = !this.madeUp;
        notice.textContent = this.madeUp ? 'Everything shown is made up.' : '';
        this.forget();
        this.actions.madeUpDay(this.madeUp);
      } });
      buttons.append(day);
      this.footer.append(notice);
    }
    this.offerReplay([], 'waiting');
    buttons.append(el('div', {}, el('div', { class: 'choice', role: 'group', 'aria-label': 'What the floor shows' }, this.live, this.replay), this.noReplay));
    this.footer.append(this.list, this.controls);
    const name = el('div', { class: 'name' }, el('h1', { text: 'Factory floor' }));
    if (o.stage) name.append(el('span', { text: o.stage, 'data-stage': '' }));
    root.append(
      el('header', {}, el('div', { class: 'title' }, name, el('p', { text: "Requests for Andrei's apps ride this line from an idea to a live release. Machines do the work, and nothing passes the two barriers without his approval." })), buttons),
      this.how, this.panel, this.footer, this.spoken,
    );
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !root.isConnected) return;
      if (!this.how.hidden) this.closeHow();
      else this.letGo();
    });
  }

  /** The height of what stands over the lower edge of the picture. */
  get covered(): number {
    return this.footer.offsetHeight;
  }
  /** How far an open panel that stands on the footer reaches above it. */
  // @spec SCENE-025
  get panelHeight(): number {
    const foot = window.innerHeight - this.covered;
    return Math.max(0, ...[this.panel, this.how].filter((e) => !e.hidden).map((e) => foot - e.getBoundingClientRect().top));
  }

  show(feed: FeedView, floor: Floor, now: number): void {
    this.last = { feed, floor, now };
    const replay = floor.replay;
    press(this.live, floor.mode === 'live');
    press(this.replay, floor.mode === 'replay');
    this.offerReplay(feed.runs, feed.state);
    const stands = standing(feed, floor, now);
    say(this.standing, stands.text);
    this.toLive.hidden = !stands.toLive;
    this.controls.hidden = !replay;
    if (replay) {
      say(this.play, replay.paused ? 'Play' : 'Pause');
      this.bar.max = String(Math.floor(replay.length));
      this.bar.value = String(Math.floor(replay.moment));
      this.bar.setAttribute('aria-valuetext', `${clock(replay.moment)} of ${clock(replay.length)}`);
      this.speeds.forEach((b, i) => press(b, SPEEDS[i] === replay.speed));
    }
    if (this.run && !feed.runs.some((r) => r.id === this.run)) this.letGo();
    const list = entries(floor, feed.runs);
    this.showList(list);
    this.announce(list, floor);
    this.showPanel();
    // @spec BOARD-008
    for (const [place, mark] of this.decides) mark.hidden = !floor.people.includes(place);
  }

  /** The button stays in the keyboard's reach, where `disabled` would take its reason from a screen reader. Pressing it does nothing (PLAY-048). */
  // @spec BOARD-007
  private offerReplay(runs: Run[], state: FeedView['state']): void {
    const can = canReplay(runs);
    const explained = !can && state !== 'waiting';
    if (this.replay.getAttribute('aria-disabled') !== String(!can)) this.replay.setAttribute('aria-disabled', String(!can));
    if (this.replay.hasAttribute('aria-describedby') === explained) return;
    if (explained) this.replay.setAttribute('aria-describedby', this.noReplay.id);
    else this.replay.removeAttribute('aria-describedby');
    this.noReplay.hidden = !explained;
  }

  // @spec BOARD-012
  private showList(list: Entry[]): void {
    const ids = new Set(list.map((e) => e.run.id));
    for (const [id, item] of this.items) if (!ids.has(id)) this.items.delete(id), item.remove();
    list.forEach(({ run, title, words, approved, needsAndrei }, i) => {
      let item = this.items.get(run.id);
      if (!item) {
        const swatch = el('i');
        swatch.style.background = this.o.color(run.project);
        item = el('button', { 'data-run': run.id, click: () => this.chooseRun(run.id) }, swatch, el('b'), el('span'), el('small'));
        this.items.set(run.id, item);
      }
      const [, ticket, name, where] = item.children as unknown as HTMLElement[];
      say(ticket!, run.ticket);
      say(name!, title);
      say(where!, approved ?? words);
      item.classList.toggle('needs', needsAndrei && !this.last!.floor.replay);
      press(item, run.id === this.run);
      if (this.list.children[i] !== item) this.list.insertBefore(item, this.list.children[i] ?? null);
    });
  }

  // @spec BOARD-041, BOARD-042
  private announce(list: Entry[], floor: Floor): void {
    if (floor.replay || this.last!.feed.state === 'waiting') {
      this.heard = null;
      this.told.clear();
      return;
    }
    const crates = new Map(floor.crates.map((c) => [c.run.id, c]));
    const first = this.heard === null;
    const heard = (this.heard ??= new Map());
    const news = this.newApprovals(floor);
    for (const { run, words } of list) {
      const crate = crates.get(run.id);
      if (crate ? !crate.arrived : run.status !== 'ended') continue;
      if (heard.get(run.id) !== words && !first) news.push(`${run.ticket}: ${words}`);
      heard.set(run.id, words);
    }
    if (news.length) say(this.spoken, `${news.join('. ')}.`);
  }

  /** The run the viewer has chosen. */
  get chosen(): string | null {
    return this.run;
  }
  // @spec BOARD-020, BOARD-021, BOARD-026
  chooseRun(id: string): void {
    if (this.run === id) return this.letGo();
    this.run = id;
    if (this.last?.floor.mode === 'replay') this.actions.seekRun(id);
    this.refresh();
  }
  // @spec BOARD-021, BOARD-022
  private letGo(): void {
    if (!this.run) return;
    const item = this.items.get(this.run);
    const inPanel = this.panel.contains(document.activeElement);
    this.run = null;
    this.refresh();
    if (inPanel) item?.focus();
  }
  private refresh(): void {
    for (const [id, item] of this.items) press(item, id === this.run);
    this.showPanel();
  }
  /** Drops what it knows, as if the page had just been opened. */
  // @spec BOARD-046
  private newApprovals(floor: Floor): string[] {
    const before = this.told;
    this.told = new Map(floor.thumbs.map((t) => [`${t.place} ${t.run}`, t.seconds]));
    return floor.thumbs
      .filter((t) => t.seconds < (before.get(`${t.place} ${t.run}`) ?? Infinity))
      .map((t) => `${this.last!.feed.runs.find((r) => r.id === t.run)?.ticket}, ${PLACE_NAMES[t.place]}: ${approvedAs(t.reviewed)}`);
  }
  private forget(): void {
    this.letGo();
    this.heard = null;
  }

  // @spec BOARD-023, BOARD-024
  private showPanel(): void {
    const run = this.last?.feed.runs.find((r) => r.id === this.run);
    if (this.panel.hidden !== !run) this.panel.hidden = !run;
    this.root.classList.toggle('has-panel', !!run);
    if (!run) {
      this.shownRun = '';
      return;
    }
    const stays = panelStays(run, this.last!.floor.until);
    const now = JSON.stringify([run.id, run.title, stays]);
    if (now === this.shownRun) return;
    this.shownRun = now;
    this.details.replaceChildren(...this.describe(run, stays));
  }
  private describe(run: Run, stays: ReturnType<typeof panelStays>): Node[] {
    return [
      el('h2', { text: titleOf(run) }),
      el('p', { text: `${run.ticket}, ${run.project}, ${run.size}` }),
      ...(run.mustStop ? [el('p', { class: 'must-stop', text: 'This change touches something sensitive, so Andrei is asked to review it in full.' })] : []),
      el('ol', {}, ...stays.map((s) => el('li', s.present ? { class: 'now' } : {}, el('span', { text: s.place }), el('span', { text: s.ended }), el('span', { text: s.took ?? '' })))),
    ];
  }

  private openHow(): void {
    this.how.hidden = false;
    this.how.querySelector<HTMLElement>('button')!.focus();
  }
  private closeHow(): void {
    const inside = this.how.contains(document.activeElement);
    this.how.hidden = true;
    if (inside) this.howButton.focus();
  }
  // @spec BOARD-004
  explain(place: Place): void {
    this.how.hidden = false;
    const part = this.how.querySelector<HTMLElement>(`[data-how="${place}"]`)!;
    part.scrollIntoView?.({ block: 'center' });
    part.focus();
  }
  // @spec BOARD-034
  cannotDraw(): void {
    this.noPicture.hidden = false;
    this.root.classList.add('no-3d');
  }
}
