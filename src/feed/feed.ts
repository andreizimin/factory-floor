// Brings the public file to the page and says how far it can be trusted.
import { accept, lineOf, type Line, type PublicFile, type Run } from './format';
import { OWN_LINE } from './own-line';

export interface Answer { status: number; body: string }
/** Fetches the file; rejects when there is no answer. */
export type Ask = (signal: AbortSignal) => Promise<Answer>;
export type FeedState = 'waiting' | 'current' | 'unreachable' | 'not-understood' | 'empty';
export interface FeedView {
  state: FeedState;
  runs: Run[];
  sentAt: string | null;
  /** When the page last had a good answer: up to then the runs are known to be right. */
  knownUntil: number | null;
  /** The line of the file in use, or the page's own. */
  line: Line;
}

const PAUSE = 5000;
const LIMIT = 8000;
const FAILURES = 3;

export class Feed {
  private file: PublicFile | null = null;
  private state: FeedState = 'waiting';
  private knownUntil: number | null = null;
  private failures = 0;
  private shown = false;
  private closed = false;
  private asking: AbortController | null = null;
  private next: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly ask: Ask, private readonly onChange: (view: FeedView) => void) {}

  // @spec FEED-001, FEED-003, FEED-004
  open(visible: boolean): void {
    this.visible(visible);
  }
  visible(visible: boolean): void {
    this.shown = visible;
    clearTimeout(this.next);
    if (visible && !this.asking) void this.request();
  }
  close(): void {
    this.closed = true;
    clearTimeout(this.next);
    this.asking?.abort();
  }

  // @spec FEED-002
  private async request(): Promise<void> {
    if (this.closed) return;
    const asking = (this.asking = new AbortController());
    const limit = setTimeout(() => asking.abort(), LIMIT);
    const givenUp = new Promise<null>((resolve) => asking.signal.addEventListener('abort', () => resolve(null)));
    const answer = await Promise.race([this.ask(asking.signal).catch(() => null), givenUp]);
    clearTimeout(limit);
    this.asking = null;
    if (this.closed) return;
    this.take(answer);
    if (this.shown) this.next = setTimeout(() => void this.request(), PAUSE);
    this.onChange({ state: this.state, runs: this.file?.runs ?? [], sentAt: this.file?.sentAt ?? null, knownUntil: this.knownUntil, line: this.file ? lineOf(this.file) : OWN_LINE });
  }

  // @spec FEED-013, FEED-020, FEED-021, FEED-022, FEED-023, FEED-024, FEED-025, FEED-026, FEED-027
  private take(answer: Answer | null): void {
    if (answer?.status === 404 && !this.file) {
      this.failures = 0;
      this.state = 'empty';
      return;
    }
    if (answer?.status !== 200) {
      if (++this.failures >= FAILURES) this.state = 'unreachable';
      return;
    }
    this.failures = 0;
    const file = parse(answer.body);
    if (!file) {
      this.state = 'not-understood';
      return;
    }
    if (!this.file || Date.parse(file.sentAt) >= Date.parse(this.file.sentAt)) this.file = file;
    this.state = 'current';
    this.knownUntil = Date.now();
  }
}

function parse(body: string): PublicFile | null {
  try {
    return accept(JSON.parse(body));
  } catch {
    return null;
  }
}
