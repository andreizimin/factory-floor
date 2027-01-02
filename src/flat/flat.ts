// The floor laid flat: the places as boxes joined by arrows, with each ticket in the box where it is.
import { drawingOf } from '../board/drawings';
import { approvedAs, DECIDES, PLACE_NAMES, reviewedNow, stateOf, stoodAt } from '../board/words';
import type { Run } from '../feed/format';
import type { Crate, Floor } from '../playback/playback';
import { PLACES, staysOf, type Place } from '../playback/stays';
import { stopsOf } from '../playback/walk';

export type BoxName = Place | 'shipped';
const BOXES: BoxName[] = [...PLACES, 'shipped'];
const SHELF = 5;

export interface Ticket {
  run: Run;
  /** Empty in "Shipped", whose name says it, except for one on its way there. */
  words: string;
  tone: 'plain' | 'needs' | 'failed';
}
export interface Box {
  name: BoxName;
  tickets: Ticket[];
  /** A person always decides here. */
  decides: boolean;
  /** The approval that has just been given here. */
  thumb: string | null;
  /** How the chosen run stands here. */
  stood: string[];
  /** The chosen run has gone from here to the next box. */
  wentOn: boolean;
  /** The chosen run has gone back from here. Said of Gate, the only box with an arrow back. */
  wentBack: boolean;
}

/** The box a crate is in, and its order there: those at the place by their queue, then those that come or go. */
function boxOf({ where }: Crate): [BoxName, number] {
  switch (where.kind) {
    case 'at': return [where.place, where.queue];
    case 'way': return [where.to, 1000];
    case 'leaving': return [where.from, 1001];
    case 'to-shelf': return ['shipped', -1];
    case 'shelf': return ['shipped', 1000 - where.slot];
  }
}
function toneOf({ where }: Crate): Ticket['tone'] {
  if (where.kind !== 'at' || where.state === 'working') return 'plain';
  return where.state === 'failed' ? 'failed' : 'needs';
}

/** What every box holds at a moment, in the order of the line. */
// @spec FLAT-001, FLAT-002, FLAT-003, FLAT-004, FLAT-005, FLAT-006, FLAT-007, FLAT-008, FLAT-014
export function boxesOf(floor: Floor, runs: Run[], chosen: string | null): Box[] {
  const ticketOf = new Map(runs.map((r) => [r.id, r.ticket]));
  const held = new Map<BoxName, { crate: Crate; order: number }[]>(BOXES.map((b) => [b, []]));
  for (const crate of floor.crates) {
    const [name, order] = boxOf(crate);
    held.get(name)!.push({ crate, order });
  }
  const run = runs.find((r) => r.id === chosen);
  const went = run ? wayOf(run) : null;
  const stood = run ? stoodAt(run) : null;
  return BOXES.map((name, i) => {
    const inside = held.get(name)!.sort((a, b) => a.order - b.order).map(({ crate }) => crate);
    const shelf = inside.filter((c) => c.where.kind === 'shelf').slice(0, SHELF);
    const thumb = floor.thumbs.find((t) => t.place === name);
    return {
      name,
      tickets: [...inside.filter((c) => c.where.kind !== 'shelf'), ...shelf].map((crate) => {
        const reviewers = reviewedNow(crate.run, crate, floor);
        const words = crate.where.kind === 'shelf' ? '' : stateOf(crate);
        return { run: crate.run, words: reviewers ? `${words}, ${reviewers}` : words, tone: toneOf(crate) };
      }),
      decides: name !== 'shipped' && floor.people.includes(name),
      thumb: thumb ? `${ticketOf.get(thumb.run) ?? ''}: ${approvedAs(thumb.reviewed)}` : null,
      stood: stood && name !== 'shipped' ? stood[name] : [],
      wentOn: !!went && went.on.has(i),
      wentBack: !!went && name === 'gate' && went.backFromGate,
    };
  });
}
/** Over which arrows a run went, whether or not it stopped at both ends. */
function wayOf(run: Run): { on: Set<number>; backFromGate: boolean } {
  const way = staysOf(run).map((s) => PLACES.indexOf(s.place));
  if (run.outcome === 'shipped') way.push(PLACES.length);
  const on = new Set<number>();
  way.forEach((to, k) => {
    for (let i = way[k - 1] ?? to; i < to; i++) on.add(i);
  });
  return { on, backFromGate: stopsOf(run).find((s) => s.place === 'gate')!.sentBack > 0 };
}
/** The box a chosen run is about: where it is now, or where it ended. */
export function homeOf(run: Run): BoxName {
  return run.outcome === 'shipped' ? 'shipped' : staysOf(run).at(-1)!.place;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, name: string, text = '', ...children: Node[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (name) e.className = name;
  if (text) e.textContent = text;
  e.append(...children);
  return e;
}
const say = (e: HTMLElement, text: string) => {
  if (e.textContent !== text) e.textContent = text;
  if (e.hidden !== !text) e.hidden = !text;
};
const unseen = <E extends Element>(e: E): E => (e.setAttribute('aria-hidden', 'true'), e);

export interface Choice { run: string | null; step: Place | null; choice: number }
interface Hooks {
  color: (project: string) => string;
  chooseRun: (id: string) => void;
  chooseStep: (place: Place) => void;
  /** What scrolls, and the part of the screen that nothing stands over. */
  scroller: HTMLElement;
  free: () => { top: number; bottom: number };
}
interface Drawn { box: HTMLElement; thumb: HTMLElement; stood: HTMLElement; tickets: HTMLElement; arrows: HTMLElement[]; back: HTMLElement | null }

export class Flat {
  readonly element = el('section', 'flat-floor');
  private readonly drawn = new Map<BoxName, Drawn>();
  private readonly buttons = new Map<string, HTMLButtonElement>();
  private readonly decides = new Map<BoxName, HTMLElement>();
  /** What was last brought into sight, so that it is done once for each choice. */
  private shown = '';

  constructor(private readonly o: Hooks) {
    this.element.setAttribute('aria-label', 'The line, laid flat');
    this.element.hidden = true;
    const list = el('ol', 'boxes');
    BOXES.forEach((name, i) => {
      if (name === 'deploy-dev') list.append(this.turn('turn'));
      if (name === 'shipped') list.append(this.turn('down'));
      list.append(this.box(name, i));
    });
    this.element.append(list);
  }
  /** The arrow to the next row, where the boxes stand in rows. */
  private turn(kind: string): HTMLElement {
    const e = unseen(el('li', `arrow ${kind}`));
    e.setAttribute('role', 'presentation');
    return e;
  }
  private box(name: BoxName, i: number): HTMLElement {
    const box = el('div', 'box');
    box.dataset['box'] = name;
    const [thumb, stood, tickets] = [el('p', 'thumb'), el('div', 'stood'), el('div', 'tickets')];
    const item = el('li', name === 'shipped' ? 'last' : '', '', box);
    const arrows: HTMLElement[] = [];
    let back: HTMLElement | null = null;
    if (name === 'shipped') box.append(el('h3', '', 'Shipped'));
    else {
      const button = el('button', 'step-name', '', unseen(el('span', 'number', String(i + 1))), el('span', '', PLACE_NAMES[name]));
      button.addEventListener('click', () => this.o.chooseStep(name));
      const decides = el('p', 'decides', DECIDES);
      this.decides.set(name, decides);
      box.append(drawingOf(name), el('h3', '', '', button), decides);
      if (name === 'gate') box.append(el('p', 'checks', 'Checks that must pass'));
      if (name === 'intent-barrier' || name === 'behavior-barrier') box.classList.add('barrier');
      const on = unseen(el('span', 'arrow on'));
      arrows.push(on);
      item.append(on);
      if (name === 'build') {
        // It leads here from Gate, and stands beside the one that leads there.
        back = unseen(el('span', 'arrow back'));
        item.append(back);
      }
    }
    box.append(stood, thumb, tickets);
    this.drawn.set(name, { box, thumb, stood, tickets, arrows, back });
    return item;
  }

  // @spec FLAT-001, FLAT-004, FLAT-006, FLAT-007, FLAT-008, FLAT-009
  show(floor: Floor, runs: Run[], chosen: Choice): void {
    const focused = document.activeElement;
    const here = new Set<string>();
    const boxes = boxesOf(floor, runs, chosen.run);
    const back = boxes.find((b) => b.name === 'gate')!.wentBack;
    for (const { name, tickets, decides, thumb, stood, wentOn } of boxes) {
      const d = this.drawn.get(name)!;
      const person = this.decides.get(name);
      if (person && person.hidden !== !decides) person.hidden = !decides;
      say(d.thumb, thumb ?? '');
      const words = stood.join('\n');
      if (d.stood.dataset['words'] !== words) {
        d.stood.dataset['words'] = words;
        d.stood.replaceChildren(...stood.map((text) => el('p', '', text)));
      }
      d.box.classList.toggle('chosen', name === chosen.step);
      for (const a of this.arrowsFrom(name)) a.classList.toggle('went', wentOn);
      d.back?.classList.toggle('went', back);
      tickets.forEach((t, i) => {
        here.add(t.run.id);
        const button = this.ticket(t, t.run.id === chosen.run);
        if (d.tickets.children[i] !== button) d.tickets.insertBefore(button, d.tickets.children[i] ?? null);
      });
    }
    for (const [id, button] of this.buttons) if (!here.has(id)) this.buttons.delete(id), button.remove();
    // A button that has gone to another box has lost the focus on its way.
    if (focused instanceof HTMLElement && focused.isConnected && focused !== document.activeElement && this.element.contains(focused)) focused.focus({ preventScroll: true });
    this.bringIntoSight(floor, runs, chosen);
  }
  /** The arrow beside a box, and the one that leads from it to the next row. */
  private arrowsFrom(name: BoxName): HTMLElement[] {
    const more = name === 'gate' ? '.turn' : name === 'check-and-record' ? '.down' : null;
    return [...this.drawn.get(name)!.arrows, ...(more ? [this.element.querySelector<HTMLElement>(more)!] : [])];
  }
  private ticket({ run, words, tone }: Ticket, chosen: boolean): HTMLButtonElement {
    let button = this.buttons.get(run.id);
    if (!button) {
      const swatch = unseen(el('i', ''));
      swatch.style.background = this.o.color(run.project);
      button = el('button', 'ticket', '', swatch, el('b', ''), document.createTextNode(' '), el('span', ''));
      button.dataset['ticket'] = run.id;
      button.addEventListener('click', () => this.o.chooseRun(run.id));
      this.buttons.set(run.id, button);
    }
    say(button.querySelector('b')!, run.ticket);
    say(button.querySelector('span')!, words);
    for (const t of ['needs', 'failed'] as const) button.classList.toggle(t, tone === t);
    if (button.getAttribute('aria-pressed') !== String(chosen)) button.setAttribute('aria-pressed', String(chosen));
    return button;
  }

  /** To be called when the flat floor is no longer shown: what is chosen then comes into sight again with it. */
  hide(): void {
    this.shown = '';
  }
  // @spec FLAT-012
  private bringIntoSight(floor: Floor, runs: Run[], chosen: Choice): void {
    const run = runs.find((r) => r.id === chosen.run);
    const name = floor.walk ? (floor.walk.stop?.place ?? 'shipped') : (chosen.step ?? (run && homeOf(run)));
    const about = !name ? '' : floor.walk ? `walk ${floor.walk.run.id} ${name}` : `choice ${chosen.choice}`;
    if (about === this.shown) return;
    this.shown = about;
    if (!name) return;
    const { top, bottom } = this.o.free();
    const box = this.drawn.get(name)!.box.getBoundingClientRect();
    if (box.top >= top && box.bottom <= bottom) return;
    // In the middle of what is free, or from its beginning where there is not room for all of it.
    this.o.scroller.scrollBy(0, box.top - top - Math.max(8, (bottom - top - box.height) / 2));
  }
}
