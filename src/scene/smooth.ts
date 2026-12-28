// Decides when the picture must get simpler.
export const EFFECTS = ['sharpness', 'glow', 'shadows'] as const;
export type Effect = (typeof EFFECTS)[number];
const WATCHED = 2000;
const SLOW = 24;

// @spec SCENE-040, SCENE-041
export class Smooth {
  readonly given = new Set<Effect>();
  private time = 0;
  private frames = 0;
  /** Takes the length of a frame in milliseconds; answers with an effect to give up now, or null. */
  frame(ms: number): Effect | null {
    this.time += ms;
    this.frames++;
    if (this.time < WATCHED) return null;
    const slow = this.time / this.frames > SLOW;
    this.time = this.frames = 0;
    const next = slow ? EFFECTS.find((e) => !this.given.has(e)) : undefined;
    if (next) this.given.add(next);
    return next ?? null;
  }
}
