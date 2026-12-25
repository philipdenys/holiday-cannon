import { CONFIG } from './config';
import type { Spoken } from './Twist';

export type SceneId = 'opening' | 'mittens' | 'morning' | 'title' | 'map';

type Script = {
  /** Remembered between visits together with the conversations; also its name in `?talk=`. */
  id: SceneId;
  end: number;
  shots: readonly { shot: string; from: number }[];
  spoken: Spoken[];
  /** What rises on the label, and when. */
  ink?: { from: number; each: number; lines: string[] };
};

const { mittens, morning, title, map } = CONFIG.ending;
const { opening } = CONFIG;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Number 1 in `docs/conversations.md`; then the ending, numbers 18 to 20 with the title card in between, in this order. */
export const SCRIPTS: Record<Script['id'], Script> = {
  opening: {
    id: 'opening', ...opening,
    spoken: [
      { at: 6.4, who: 'Hobb', text: 'One night. One route. Ignore the shed.' },
      { at: 9.8, who: 'Tove', text: 'What’s in the shed?' },
      { at: 12.9, who: 'Hobb', text: 'Nothing with an address.' },
      { at: 18.5, who: 'Odile', text: 'That giggling was tonight’s mail, leaving.' },
      { at: 20.5, who: 'Odile', text: 'Take the cannon.' },
      { at: 21.8, who: 'Tove', text: 'And fire what?' },
      { at: 23.6, who: 'Odile', text: 'Whatever’s in the shed.' },
      { at: 25.8, who: 'Odile', text: 'She holds five. Be polite to her.' },
    ],
  },
  mittens: {
    id: 'mittens', ...mittens,
    ink: { ...mittens.ink, lines: ['Postmaster Hobb', 'Depot 9'] },
    spoken: [
      { at: 14.9, who: 'Hobb', text: 'There were too many.' },
      { at: 17.3, who: 'Hobb', text: 'I only meant one year.' },
      { at: 24.4, who: 'Tove', text: 'Delivered.' },
    ],
  },
  morning: {
    id: 'morning', ...morning,
    ink: { ...morning.ink, lines: ['Tove Brandt', 'The sledge, Depot 9'] },
    spoken: [
      { at: 3.4, who: 'Button', text: 'Button. Two Ts.' },
      { at: 5.7, who: 'Hobb', text: 'Address?' },
      { at: 7.4, who: 'Button', text: 'The sledge.' },
      { at: 13.2, who: 'Thimble', text: 'This one’s been looking for you.' },
      { at: 24.6, who: 'Odile', text: 'Well, Stamps? Open it.' },
    ],
  },
  title: { id: 'title', ...title, spoken: [] },
  map: { id: 'map', ...map, spoken: [{ at: 5.4, who: 'Odile', text: 'Stamps? Pack something light.' }] },
};

/** Where Tove lived, in the order she left. */
export const MOVES = ['2 Mill Lane', '14 Harbour St', 'The Old Dairy', '7b Station Rd', '31 Birch Row', 'Flat 9, Kiln Yard', '5 Chapel Hill', 'c/o Mrs Lund', '88 North Quay', '3 Ferry Steps', '12 Lantern Row'];

/** One scene of the opening or the ending. Only knows what happens when, nothing about pictures or sound. */
export class Scene {
  t = 0;
  private skipped = false;

  /** `instant` cuts instead of gliding and shows all the ink at once, for players who prefer less motion. */
  constructor(readonly script: Script, readonly instant = false) {}

  update(dt: number) {
    this.t = Math.min(this.script.end, this.t + dt);
  }

  get done() {
    return this.skipped || this.t >= this.script.end;
  }

  /** On to what comes after it, unless it is only the last shot of someone still firing. */
  skip() {
    if (this.t < CONFIG.ending.guard) return;
    this.skipped = true;
    this.t = this.script.end;
  }

  private get current() {
    return this.script.shots.filter((s) => this.t >= s.from).at(-1)!;
  }

  get shot() {
    return this.current.shot;
  }

  /** Seconds since this view began. */
  get since() {
    return this.t - this.current.from;
  }

  /** From 0 to 1 over the first `time` seconds of this view. */
  glide(time: number) {
    if (this.instant) return 1;
    const k = clamp(this.since / time);
    return k * k * (3 - 2 * k);
  }

  /** From 0 to 1, starting `at` seconds into the scene. */
  from(at: number, time: number) {
    const k = clamp((this.t - at) / time);
    return k * k * (3 - 2 * k);
  }

  get letters() {
    const { ink } = this.script;
    if (!ink || this.t < ink.from) return 0;
    const all = ink.lines.join('').length;
    return this.instant ? all : Math.min(all, 1 + Math.floor((this.t - ink.from) / ink.each));
  }

  /** The line being said, if any, and how many of its words have begun. */
  get line() {
    const line = this.script.spoken.filter((l) => this.t >= l.at).at(-1);
    if (!line) return null;
    return { ...line, words: Math.min(line.text.split(' ').length, 1 + Math.floor((this.t - line.at) / 0.2)) };
  }
}
