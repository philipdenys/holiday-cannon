import { CONFIG } from './config';
import type { Who } from './conversations';

export type Shot = 'sitting' | 'label' | 'face' | 'button' | 'rack' | 'clearing';
export type Spoken = { at: number; who: Who; text: string };

/** What the label turns out to say. */
export const ADDRESS = ['Thimble', 'Third Pine', 'Sorting Pines'];
const LETTERS = ADDRESS.join('').length;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The script is number 13 in `docs/conversations.md`. */
export const SPOKEN: Spoken[] = [
  { at: 15, who: 'Thimble', text: 'That’s my name.' },
  { at: 17.4, who: 'Thimble', text: 'Posted eleven years ago.' },
  { at: 22, who: 'Button', text: 'Is there one for...' },
  { at: 27.2, who: 'Tove', text: 'Get in. We’re behind schedule.' },
];

/** The twist, from the last hit on Thimble to the ledger. Only knows what happens when, nothing about pictures or sound. */
export class Twist {
  /** Remembered between visits together with the conversations. */
  static readonly id = 'twist';
  t = 0;
  private skipped = false;

  /** `instant` shows the whole address at once and cuts instead of gliding, for players who prefer less motion. */
  constructor(readonly instant = false) {}

  update(dt: number) {
    this.t = Math.min(CONFIG.twist.end, this.t + dt);
  }

  get done() {
    return this.skipped || this.t >= CONFIG.twist.end;
  }

  /** Straight to the ledger, unless it is only the last shot of someone still firing. */
  skip() {
    if (this.t < CONFIG.twist.guard) return;
    this.skipped = true;
    this.t = CONFIG.twist.end;
  }

  private get current() {
    return CONFIG.twist.shots.filter((s) => this.t >= s.from).at(-1)!;
  }

  get shot(): Shot {
    return this.current.shot;
  }

  /** How far the view has glided to the label, or from there to her face. */
  get glide() {
    if (this.instant) return 1;
    const k = clamp((this.t - this.current.from) / CONFIG.twist.glide);
    return k * k * (3 - 2 * k);
  }

  /** Letters that have risen out of the paper. */
  get letters() {
    const { from, each } = CONFIG.twist.ink;
    if (this.t < from) return 0;
    return this.instant ? LETTERS : Math.min(LETTERS, 1 + Math.floor((this.t - from) / each));
  }

  /** 0 while the stamp is a red smudge, 1 when it can be read. */
  get stamp() {
    return clamp((this.t - CONFIG.twist.stamp) / 0.2);
  }

  /** 0 while she sits in the snow, 1 when she stands. */
  get risen() {
    return clamp((this.t - CONFIG.twist.rise) / 0.9);
  }

  /** The line being said, if any, and how many of its words have begun. */
  get line() {
    const line = SPOKEN.filter((l) => this.t >= l.at).at(-1);
    if (!line) return null;
    return { ...line, words: Math.min(line.text.split(' ').length, 1 + Math.floor((this.t - line.at) / 0.2)) };
  }
}
