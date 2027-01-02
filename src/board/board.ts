// The page around the picture.
import type { FeedView } from '../feed/feed';
import type { Run } from '../feed/format';
import { OWN_LINE } from '../feed/own-line';
import { canReplay, isFree, walkedOf, type Floor, type Speed, type Walk } from '../playback/playback';
import { Places, sameWords, type Place } from '../playback/places';
import { drawingOf } from './drawings';
import { approvedAs, approvedHere, DECIDES, entries, happened, headlines, invitationTo, nowAt, panelStays, standing, titleOf, toldAt, walked, wordsOf, type Entry, type Headline } from './words';

export interface Actions {
  choose(mode: 'live' | 'replay'): void;
  pause(): void;
  resume(): void;
  seek(moment: number): void;
  speed(speed: Speed): void;
  seekRun(id: string): void;
  madeUpDay(on: boolean): void;
  startWalk(): void;
  pauseWalk(): void;
  resumeWalk(): void;
  leaveWalk(): void;
}
/** Milliseconds after which a drawing that was set going stands still again; the styles let none move for longer. */
const DRAWN = 2900;
const SPEEDS: Speed[] = [0.5, 1, 2, 4];
/** How far an arrow key scrolls a step's panel, in pixels. */
const KEY = 40;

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
  /** The line the words are about. */
  private line = new Places(OWN_LINE);
  private run: string | null = null;
  private place: Place | null = null;
  /** Counts what the viewer chooses and lets go, so that the same step chosen again is a new choice. */
  private choices = 0;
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
  private readonly noPicture = el('p', { class: 'no-picture', hidden: true, text: 'This browser cannot draw the floor. Here it is flat, with the same information.' });
  private readonly list = el('div', { class: 'list', role: 'group', 'aria-label': 'Tickets' });
  private readonly play = el('button', { text: 'Pause', click: () => (this.last?.floor.replay?.paused ? this.actions.resume() : this.actions.pause()) });
  private readonly bar = el('input', { type: 'range', min: '0', step: '1', 'aria-label': 'Moment of the replay' });
  private readonly speeds = SPEEDS.map((s) => el('button', { text: s === 0.5 ? '½×' : `${s}×`, 'data-speed': String(s), 'aria-label': s === 0.5 ? 'Half speed' : `${s} times speed`, click: () => this.actions.speed(s) }));
  private readonly controls = el('div', { class: 'controls', hidden: true }, this.play, this.bar, el('div', { class: 'choice', role: 'group', 'aria-label': 'Speed' }, ...this.speeds));
  private readonly details = el('div');
  private readonly panel = el('aside', { class: 'sheet', hidden: true, 'aria-label': 'The chosen ticket' }, el('button', { class: 'close', text: '×', 'aria-label': 'Close the ticket', click: () => this.letGo() }), this.details);
  private readonly decides = new Map<Place, HTMLElement>();
  private readonly how = el('section', { class: 'sheet how', hidden: true, 'aria-label': 'How it works' },
    el('button', { class: 'close', text: '×', 'aria-label': 'Close the explanation', click: () => this.closeHow() }),
    el('h2', { text: 'How it works' }));
  private readonly howButton = el('button', { text: 'How it works', class: 'plain', click: () => this.openHow() });
  private readonly stepItems = new Map<Place, HTMLButtonElement>();
  private readonly stepList = el('ol');
  private readonly goesOn = el('span', { class: 'goes-on', hidden: true, 'aria-hidden': 'true' });
  private readonly steps = el('nav', { id: 'steps', class: 'steps', hidden: true, 'aria-label': 'Steps' }, this.stepList, this.goesOn);
  private readonly stepsButton = el('button', { text: 'Steps', class: 'plain steps-button', 'aria-expanded': 'false', 'aria-controls': 'steps', click: () => (this.steps.hidden ? this.showSteps() : this.hideSteps()) });
  private readonly stepName = el('h2', { id: 'step-name' });
  private readonly stepText = el('div', { class: 'words' });
  /** Shows that the words go on below. */
  private readonly readOn = el('span', { class: 'goes-on', hidden: true, 'aria-hidden': 'true' });
  private readonly stepPanel = el('aside', { class: 'sheet step', hidden: true, tabindex: '-1', 'aria-labelledby': 'step-name' }, el('button', { class: 'close', text: '×', 'aria-label': 'Close the step', click: () => this.letGo() }), this.stepName, this.stepText, this.readOn);
  /** The chosen step's machine, while the flat floor is shown; `since` is when it was first seen going. */
  private drawing: { element: SVGElement; goes: boolean; since: number | null } | null = null;
  private readonly sentence = el('p', { text: "Requests for Andrei's apps ride this line from an idea to a live release. Machines do the work, and nothing passes a barrier without his approval." });
  private readonly inviting = el('span');
  /** What the invitation was written for. */
  private invited: { run: Run; line: Places } | null = null;
  private readonly invitation = el('div', { class: 'invitation', hidden: true },
    this.inviting,
    el('div', {}, el('button', { text: 'Start the walk', class: 'plain first', click: () => this.startWalk() }), el('button', { text: 'Not now', class: 'link', click: () => this.notNow() })));
  /** Whether the invitation still stands: until a walk was started or the viewer put it away. */
  private invites = true;
  private readonly walkButton = el('button', { text: 'Guided walk', class: 'plain', hidden: true, click: () => this.startWalk() });
  /** One button for all three, so that the focus stays where it is. */
  private readonly walkPlay = el('button', { class: 'plain', click: () => {
    const walk = this.last?.floor.walk;
    if (!walk?.stop) this.actions.startWalk();
    else if (walk.paused) this.actions.resumeWalk();
    else this.actions.pauseWalk();
  } });
  private readonly walkWords = el('div');
  private readonly walkPanel = el('aside', { class: 'sheet walk', hidden: true, 'aria-label': 'Guided walk' }, this.walkWords, el('div', { class: 'keys' }, this.walkPlay, el('button', { text: 'Leave the walk', class: 'plain', click: () => this.actions.leaveWalk() })));
  /** The flat floor is shown in the scene's place, by the viewer's choice or because the scene cannot draw. */
  private isFlat = false;
  private readonly flatButton = el('button', { text: 'Flat view', class: 'plain', 'aria-pressed': 'false', click: () => this.lay(!this.isFlat) });
  private readonly corner = el('div', { class: 'corner' }, this.stepsButton, this.flatButton, this.walkButton);
  /** How the picture is moved, on a tall screen, until the viewer has done it. */
  private readonly hint = el('p', { class: 'hint', 'aria-hidden': 'true', text: 'Drag to look around' });
  private hints = true;
  /** What the guided walk leaves out besides what has its own reason to be there. */
  private readonly besides: HTMLElement[] = [];
  /** The stop the walk's panel shows; null while no walk is on. */
  private walkAt: string | null = null;
  private walkShown = '';
  /** Whether the words about the stop's approval were there when the panel was last written. */
  private walkApproved = false;
  private readonly spoken = el('p', { class: 'spoken', 'aria-live': 'polite' });
  private readonly footer = el('footer');
  /** From step to step along the line. An end of the line stays in the keyboard's reach. */
  private readonly back = el('button', { class: 'plain', 'aria-label': 'Back one step', click: () => this.go(-1) }, el('span', { class: 'sign', 'aria-hidden': 'true', text: '‹' }), el('span', { class: 'word', text: 'Back' }));
  private readonly forward = el('button', { class: 'plain', 'aria-label': 'Forward one step', click: () => this.go(1) }, el('span', { class: 'word', text: 'Forward' }), el('span', { class: 'sign', 'aria-hidden': 'true', text: '›' }));
  private readonly stepper = el('div', { class: 'stepper', role: 'group', 'aria-label': 'From step to step' }, this.back, this.forward);
  private readonly actions: Actions;
  private shownRun = '';
  private stepWords = '';
  /** What a screen reader was last told of a chosen step; gone when the step is let go, so that it is heard again when it is chosen again. */
  private toldStep = '';

  constructor(private readonly root: HTMLElement, private readonly o: { actions: Actions; madeUpDay: boolean; stage: string | null; small: () => boolean; color: (project: string) => string; flat: HTMLElement; laidFlat: (on: boolean) => void }) {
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
    this.writeLine();
    this.offerReplay([], 'waiting');
    this.reshaped();
    for (const e of [this.steps, this.stepPanel]) e.addEventListener('scroll', () => this.measured());
    this.stepPanel.addEventListener('keydown', (e) => this.scrollStep(e));
    buttons.append(el('div', {}, el('div', { class: 'choice', role: 'group', 'aria-label': 'What the floor shows' }, this.live, this.replay), this.noReplay));
    this.footer.append(o.flat, this.list, this.controls);
    const name = el('div', { class: 'name' }, el('h1', { text: 'Factory floor' }));
    if (o.stage) name.append(el('span', { text: o.stage, 'data-stage': '' }));
    root.append(
      el('header', {}, el('div', { class: 'title' }, name, this.sentence, this.invitation), buttons),
      this.hint, this.corner, this.steps, this.how, this.panel, this.stepPanel, this.walkPanel, this.footer, this.stepper, this.spoken,
    );
    this.besides.push(this.sentence, buttons, this.list, this.corner, this.stepper);
    this.showEnds();
    document.addEventListener('keydown', (e) => {
      if (!root.isConnected) return;
      if (e.key === 'Escape') this.closeTop();
      const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || this.last?.floor.walk || (e.target as Element).closest?.('input, .list')) return;
      e.preventDefault();
      this.go(way);
    });
  }

  /** The height of what stands over the lower edge of the picture. */
  get covered(): number {
    return this.footer.offsetHeight;
  }
  /** Where the panel of the chosen run or step, or of the guided walk, stands, if there is one. */
  get openPanel(): DOMRect | null {
    const open = [this.panel, this.stepPanel, this.walkPanel].find((p) => !p.hidden);
    return open?.getBoundingClientRect() ?? null;
  }
  /** What of the screen nothing stands over while the page scrolls. */
  // @spec FLAT-012, BOARD-088
  get free(): { top: number; bottom: number } {
    const header = this.root.querySelector('header')!.getBoundingClientRect().bottom;
    const panel = this.openPanel;
    const over = panel && !(innerWidth > innerHeight && !this.o.small());
    return { top: this.corner.hidden ? header : Math.max(header, this.corner.getBoundingClientRect().bottom), bottom: over ? panel.top : innerHeight };
  }
  /** Where the buttons and the hint stand that lie over the picture; empty while they are left out. */
  get overPicture(): DOMRect[] {
    return [this.corner, this.hint].map((e) => e.getBoundingClientRect());
  }
  /** How far an open panel that stands on the footer reaches above it. */
  // @spec SCENE-025, SCENE-038
  get panelHeight(): number {
    const foot = window.innerHeight - this.covered;
    return Math.max(0, ...[this.panel, this.stepPanel, this.walkPanel, this.how].filter((e) => !e.hidden).map((e) => foot - e.getBoundingClientRect().top));
  }
  /** How far the list of steps reaches into the picture; on a small screen it only lies over it for a moment. */
  // @spec SCENE-038
  get stepsReach(): number {
    return this.steps.hidden || this.o.small() ? 0 : this.steps.getBoundingClientRect().right;
  }

  show(feed: FeedView, floor: Floor, now: number): void {
    this.last = { feed, floor, now };
    this.follow(floor.line);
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
    if (!floor.walk) {
      const list = entries(floor, feed.runs);
      this.showList(list);
      this.announce(list, floor);
    }
    this.showPanel();
    this.restDrawing(floor, now);
    const walked = walkedOf(feed.runs, floor.line);
    const can = !!walked;
    if (walked && (walked !== this.invited?.run || floor.line !== this.invited.line)) {
      this.invited = { run: walked, line: floor.line };
      say(this.inviting, invitationTo(walked, floor.line));
    }
    this.showWalk(floor.walk, can);
    this.showHint();
    // @spec BOARD-008
    for (const [place, mark] of this.decides) mark.hidden = !floor.people.includes(place);
  }

  // @spec BOARD-086
  private showHint(): void {
    const open = this.last!.floor.walk || this.run || this.place || !this.steps.hidden || !this.how.hidden;
    this.hint.hidden = !this.hints || !!open || this.isFlat;
  }
  /** The viewer has moved the picture, so they know how. */
  cameraMoved(): void {
    this.hints = false;
    this.hint.hidden = true;
  }

  // @spec BOARD-070, BOARD-071, BOARD-072, BOARD-076
  private showWalk(walk: Walk | null, can: boolean): void {
    const was = this.walkAt !== null;
    this.root.classList.toggle('walking', !!walk);
    for (const e of this.besides) e.hidden = !!walk;
    this.walkButton.hidden = !can;
    this.invitation.hidden = !!walk || !can || !this.invites;
    this.root.classList.toggle('invites', !this.invitation.hidden);
    this.walkPanel.hidden = !walk;
    this.besidePanel();
    if (walk) {
      this.showStop(walk);
      if (!was) this.walkPlay.focus();
      return;
    }
    this.walkAt = null;
    this.walkShown = '';
    if (was && !this.run && !this.place) this.focusWalkButton();
  }
  // @spec BOARD-073, BOARD-074, BOARD-075, BOARD-077, BOARD-078, BOARD-081
  private showStop({ run, stop, approved, paused }: Walk): void {
    say(this.walkPlay, !stop ? 'Start again' : paused ? 'Go on' : 'Pause');
    const at = `${run.id} ${stop?.number ?? 'end'}`;
    const decides = !!stop && this.last!.floor.people.includes(stop.place);
    const spot = stop && this.line.spot(stop.place);
    const now = JSON.stringify([at, run.title, decides, approved]);
    if (now === this.walkShown) return;
    this.walkShown = now;
    const approval = stop && approvedHere(stop);
    const which = `${run.ticket}, ${run.project}`;
    const number = stop ? [`Stop ${stop.number} of ${this.line.all.length}`] : [];
    const told = spot ? [toldAt(spot), ...happened(stop!)] : walked(run);
    this.walkWords.replaceChildren(
      el('div', { class: 'which' }, el('p', { text: which }), ...number.map((text) => el('p', { text }))),
      el('h2', { text: titleOf(run), ...(stop && stop.number > 1 ? { class: 'later' } : {}) }),
      ...(spot ? [el('div', { class: 'where' }, el('h3', { text: spot.name }), ...(decides ? [el('p', { class: 'decides', text: DECIDES })] : []))] : []),
      ...told.map((text, i) => el('p', { text, ...(i && stop ? { class: 'happened' } : {}) })),
      // Its room is there from the beginning, so that nothing moves when it appears.
      ...(approval ? [el('p', { text: approval, class: approved ? 'happened' : 'happened later-on' })] : []),
    );
    if (at === this.walkAt) {
      if (approval && approved && !this.walkApproved) say(this.spoken, approval);
      this.walkApproved = approved;
      return;
    }
    this.walkApproved = approved;
    this.walkAt = at;
    this.walkPanel.scrollTop = 0;
    // What moved on the floor meanwhile is not told afterwards.
    this.heard = null;
    this.told.clear();
    say(this.spoken, `${[which, ...number, titleOf(run), ...(spot ? [spot.name] : [])].join('. ')}. ${[...told, ...(approval && approved ? [approval] : [])].join(' ')}`);
  }
  // @spec BOARD-070, BOARD-071
  private startWalk(): void {
    this.invites = false;
    this.closeHow();
    this.hideSteps();
    this.letGo();
    this.actions.startWalk();
  }
  // @spec BOARD-070, BOARD-076
  private notNow(): void {
    this.invites = false;
    this.invitation.hidden = true;
    this.root.classList.remove('invites');
    this.focusWalkButton();
  }
  private focusWalkButton(): void {
    (this.walkButton.hidden ? this.howButton : this.walkButton).focus();
  }
  /** Something was chosen in the scene during the walk: the walk ends, and the focus goes with the choice. */
  // @spec BOARD-074
  private leaveWalkFor(run: string | null, place: Place | null): void {
    const inside = this.walkPanel.contains(document.activeElement);
    this.choose(run, place);
    this.actions.leaveWalk();
    if (!inside) return;
    if (this.place) this.stepPanel.focus();
    else if (this.run) (this.items.get(this.run) ?? this.walkButton).focus();
  }

  /** The button stays in the keyboard's reach, where `disabled` would take its reason from a screen reader. Pressing it does nothing (PLAY-048). */
  // @spec BOARD-007
  private offerReplay(runs: Run[], state: FeedView['state']): void {
    const can = canReplay(runs, this.line);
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
    list.forEach(({ run, title, words, approved, reviewers, needsAndrei }, i) => {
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
      say(where!, approved ?? (reviewers ? `${words}, ${reviewers}` : words));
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
  /** The step the viewer has chosen; never together with a run. */
  get step(): Place | null {
    return this.place;
  }
  get choice(): number {
    return this.choices;
  }
  // @spec BOARD-020, BOARD-021, BOARD-026
  chooseRun(id: string): void {
    if (this.run === id) return this.letGo();
    if (this.last?.floor.walk) this.leaveWalkFor(id, null);
    else this.choose(id, null);
    if (this.last?.floor.mode === 'replay') this.actions.seekRun(id);
  }
  // @spec BOARD-004, BOARD-061, BOARD-062, BOARD-084
  chooseStep(place: Place): void {
    // The picture can be a moment ahead of the words when the line has changed.
    if (!this.line.has(place)) return;
    const again = place === this.place;
    this.closeHow();
    if (this.last?.floor.walk) this.leaveWalkFor(null, place);
    else this.choose(null, place);
    if (!again) this.tellStep(place);
  }
  private go(way: -1 | 1): void {
    const { all } = this.line;
    const next = this.place ? all[this.line.order(this.place) + way] : way === 1 ? all[0] : undefined;
    if (next) this.chooseStep(next);
  }
  private showEnds(): void {
    this.back.setAttribute('aria-disabled', String(!this.place || this.place === this.line.all[0]));
    this.forward.setAttribute('aria-disabled', String(this.place === this.line.all.at(-1)));
  }
  private choose(run: string | null, place: Place | null): void {
    [this.run, this.place] = [run, place];
    this.choices++;
    this.refresh();
    this.draw(true);
    this.makeWay();
    if (!place && this.toldStep && this.spoken.textContent === this.toldStep) say(this.spoken, '');
  }
  /** Where the focus moves to the step's panel, a screen reader reads that by itself. */
  private tellStep(place: Place): void {
    if (this.stepPanel.contains(document.activeElement)) return;
    const spot = this.line.spot(place);
    this.toldStep = `${spot.name}. ${wordsOf(spot).join(' ')}`;
    say(this.spoken, this.toldStep);
  }
  // @spec BOARD-021, BOARD-022, BOARD-063, BOARD-066
  private letGo(): void {
    if (!this.run && !this.place) return;
    const { run, place } = this;
    const inPanel = [this.panel, this.stepPanel].some((p) => p.contains(document.activeElement));
    this.choose(null, null);
    if (!inPanel) return;
    if (run) this.items.get(run)?.focus();
    else ((!this.steps.hidden && this.stepItems.get(place!)) || this.stepsButton).focus();
  }
  private refresh(): void {
    for (const [id, item] of this.items) press(item, id === this.run);
    this.showPanel();
    this.showStep();
  }
  /** The thumbs up that a screen reader has not been told of yet. */
  // @spec BOARD-046
  private newApprovals(floor: Floor): string[] {
    const before = this.told;
    this.told = new Map(floor.thumbs.map((t) => [`${t.place} ${t.run}`, t.seconds]));
    return floor.thumbs
      .filter((t) => t.seconds < (before.get(`${t.place} ${t.run}`) ?? Infinity))
      .map((t) => `${this.last!.feed.runs.find((r) => r.id === t.run)?.ticket}, ${this.line.spot(t.place).name}: ${approvedAs(t.reviewed)}`);
  }
  /** Drops what it knows about the runs, as if the page had just been opened. */
  private forget(): void {
    if (this.run) this.letGo();
    this.heard = null;
  }

  private showStep(): void {
    for (const [p, item] of this.stepItems) if (p === this.place) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    this.stepPanel.hidden = !this.place;
    this.showEnds();
    const spot = this.place === null ? null : this.line.spot(this.place);
    const words = spot ? wordsOf(spot) : [];
    say(this.stepName, spot?.name ?? '');
    if (JSON.stringify([this.place, words]) !== this.stepWords) {
      this.stepWords = JSON.stringify([this.place, words]);
      this.stepText.replaceChildren(...words.map((text) => el('p', { text })));
      this.stepPanel.scrollTop = 0;
    }
    this.putStepsFirst();
    this.measured();
  }
  /** The browser scrolls a panel with the arrow keys only while the panel itself has the focus. */
  // @spec BOARD-113
  private scrollStep(e: KeyboardEvent): void {
    const way = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    this.stepPanel.scrollTop += way * KEY;
  }
  /** Goes over to the line that the floor shows now, where its words or places are others. */
  // @spec BOARD-112
  private follow(line: Places): void {
    if (line === this.line) return;
    const alike = sameWords(line, this.line);
    this.line = line;
    if (alike) return;
    const focused = document.activeElement;
    const gone = this.place !== null && !line.has(this.place);
    this.writeLine();
    if (gone) this.letGo();
    else {
      this.showStep();
      this.draw(false);
    }
    // An item that was put in its place again has lost the focus on its way.
    if (focused instanceof HTMLElement && focused !== document.activeElement && document.activeElement === document.body) (focused.isConnected ? focused : this.stepsButton).focus();
    // What is called otherwise now has not moved.
    this.heard = null;
  }
  /** Writes the list of steps and "How it works" for the line. */
  // @spec BOARD-003, BOARD-060
  private writeLine(): void {
    const { spots } = this.line;
    for (const p of this.stepItems.keys()) if (!this.line.has(p)) this.stepItems.delete(p);
    for (const { place, name } of spots) {
      if (!this.stepItems.has(place)) this.stepItems.set(place, el('button', { 'data-step': place, click: () => this.chooseStep(place) }));
      say(this.stepItems.get(place)!, name);
    }
    this.stepList.replaceChildren(...spots.map(({ place }) => el('li', {}, this.stepItems.get(place)!)));
    this.decides.clear();
    for (const { place } of spots) this.decides.set(place, el('p', { class: 'decides', hidden: true, text: DECIDES }));
    this.how.querySelectorAll('[data-how]').forEach((e) => e.remove());
    this.how.append(...spots.map((s) => el('div', { 'data-how': s.place }, el('h3', { text: s.name }), this.decides.get(s.place)!, ...wordsOf(s).map((text) => el('p', { text })))));
    this.measured();
  }
  /** Puts the chosen step's drawing into its panel while the flat floor is shown, and sets it going if it was just chosen and nothing is at its place. */
  // @spec BOARD-068
  private draw(chosen: boolean): void {
    this.drawing?.element.remove();
    this.drawing = null;
    if (!this.place || !this.isFlat) return;
    const goes = chosen && !!this.last && isFree(this.place, this.last.floor);
    const element = drawingOf(this.line.spot(this.place));
    element.classList.toggle('acts', goes);
    this.drawing = { element, goes, since: null };
    this.stepPanel.append(element);
  }
  // @spec BOARD-068
  private restDrawing(floor: Floor, now: number): void {
    if (!this.drawing?.goes) return;
    this.drawing.since ??= now;
    if (isFree(this.place!, floor) && now - this.drawing.since < DRAWN) return;
    this.drawing.goes = false;
    this.drawing.element.classList.remove('acts');
  }
  /** On a low screen the styles leave out what the steps need the room of. */
  // @spec BOARD-067
  private putStepsFirst(): void {
    this.root.classList.toggle('steps-first', !this.steps.hidden || !!this.place);
    this.root.classList.toggle('steps-open', !this.steps.hidden);
    this.besidePanel();
  }
  // @spec BOARD-060
  private showSteps(): void {
    this.steps.hidden = false;
    this.stepsButton.setAttribute('aria-expanded', 'true');
    this.putStepsFirst();
    this.measured();
  }
  /** To be called when the list of steps or a step's panel may have got another size. */
  // @spec BOARD-082, BOARD-113
  measured(): void {
    const s = this.steps;
    this.goesOn.hidden = s.scrollHeight - s.clientHeight - s.scrollTop < 8;
    const edge = this.stepPanel.getBoundingClientRect().bottom;
    // Beside the flat floor, Back and Forward stand over the lower end of the panel.
    const inSight = this.isFlat ? Math.min(edge, this.stepper.getBoundingClientRect().top) : edge;
    this.readOn.hidden = this.stepText.getBoundingClientRect().bottom <= inSight + 1;
  }
  // @spec BOARD-066
  private hideSteps(): void {
    const inside = this.steps.contains(document.activeElement);
    this.steps.hidden = true;
    this.stepsButton.setAttribute('aria-expanded', 'false');
    this.putStepsFirst();
    if (inside) (this.place ? this.stepPanel : this.stepsButton).focus();
  }
  /** The list of steps makes way where there is no room for it beside what the viewer looks at. */
  // @spec BOARD-064
  private makeWay(): void {
    if (this.o.small() && !this.steps.hidden && (this.run || this.place || !this.how.hidden)) this.hideSteps();
  }
  /** To be called when `small` may have changed. */
  // @spec BOARD-064
  reshaped(): void {
    this.root.classList.toggle('small', this.o.small());
    this.makeWay();
  }
  /** Closes what lies on top. */
  // @spec BOARD-063
  private closeTop(): void {
    if (this.last?.floor.walk) return this.actions.leaveWalk();
    const chosen = this.run || this.place;
    if (!this.how.hidden) this.closeHow();
    else if (chosen && !this.steps.hidden && this.o.small()) this.hideSteps();
    else if (chosen) this.letGo();
    else if (!this.steps.hidden) this.hideSteps();
  }

  // @spec BOARD-023, BOARD-024, BOARD-089, BOARD-090
  private showPanel(): void {
    const run = this.last?.feed.runs.find((r) => r.id === this.run);
    if (this.panel.hidden !== !run) this.panel.hidden = !run;
    this.root.classList.toggle('has-panel', !!run);
    this.besidePanel();
    if (!run) {
      this.shownRun = '';
      return;
    }
    const stays = panelStays(run, this.last!.floor.until, this.line);
    const numbers = headlines(run, this.last!.floor.until, this.line);
    const at = nowAt(run, this.line);
    const now = JSON.stringify([run.id, run.title, numbers, stays, at]);
    if (now === this.shownRun) return;
    this.shownRun = now;
    this.details.replaceChildren(...this.describe(run, at, numbers, stays));
  }
  private describe(run: Run, at: string | null, numbers: Headline[], stays: ReturnType<typeof panelStays>): Node[] {
    return [
      el('h2', { text: titleOf(run) }),
      el('p', { text: `${run.ticket}, ${run.project}, ${run.size}` }),
      ...(run.mustStop ? [el('p', { class: 'must-stop', text: 'This change touches something sensitive, so Andrei is asked to review it in full.' })] : []),
      ...(at ? [el('p', { class: 'at', text: `Now: ${at}` })] : []),
      // One paragraph each, so that a number is read out together with its words.
      el('div', { class: 'numbers' }, ...numbers.map((n) => el('p', {}, el('strong', { text: n.number }), document.createTextNode(' '), el('span', { text: n.words })))),
      el('ol', {}, ...stays.map((s) => el('li', s.present ? { class: 'now' } : {}, el('span', { text: s.place }), el('span', { text: s.ended }), el('span', { text: s.took ?? '' })))),
    ];
  }

  private openHow(): void {
    this.how.hidden = false;
    this.besidePanel();
    this.how.querySelector<HTMLElement>('button')!.focus();
    this.makeWay();
  }
  private closeHow(): void {
    const inside = this.how.contains(document.activeElement);
    this.how.hidden = true;
    this.besidePanel();
    if (inside) this.howButton.focus();
  }
  /** Takes the keyboard's focus to where every step can be reached. */
  toSteps(): void {
    this.stepsButton.focus();
  }
  get flat(): boolean {
    return this.isFlat;
  }
  /** Shows the flat floor or the scene. */
  // @spec BOARD-087
  private lay(flat: boolean): void {
    if (this.isFlat === flat) return;
    this.isFlat = flat;
    press(this.flatButton, flat);
    this.root.classList.toggle('flat', flat);
    this.o.flat.hidden = !flat;
    this.root.scrollTop = 0;
    this.draw(false);
    if (this.last) this.showHint();
    else this.hint.hidden = flat;
    this.measured();
    this.o.laidFlat(flat);
  }
  /** On a wide screen the page that scrolls leaves the width of an open panel free; the styles say how. */
  // @spec BOARD-088
  private besidePanel(): void {
    this.root.classList.toggle('beside', [this.panel, this.stepPanel, this.walkPanel, this.how].some((p) => !p.hidden));
  }
  // @spec BOARD-034
  cannotDraw(): void {
    this.noPicture.hidden = false;
    const focused = document.activeElement === this.flatButton;
    this.flatButton.hidden = true;
    if (focused) this.stepsButton.focus();
    this.lay(true);
  }
}
