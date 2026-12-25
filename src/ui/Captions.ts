import type { Cue } from '../systems/Sound';

/** Sounds that tell the player something. The rest only decorates what can be seen as well. */
const WORDS: Partial<Record<Cue, string>> = {
  giggle: 'Giggling', laugh: 'Laughing', gasp: 'A gasp', hail: '“Yoo-hoo!”', jingle: 'Little bells', express: 'A counter bell', squeak: 'Squeaking', snort: 'A stifled laugh', cardboard: 'Creaking boxes',
  clunk: 'Iron feet', creak: 'Creaking wood', rustle: 'Rustling', brace: '“Brace!”', chitter: 'A raccoon', thump: 'A hare', hoot: 'An owl', snuffle: 'A badger', topple: 'Parcels tumbling', squeal: 'Loudspeakers', doors: 'Barn doors', bells: 'Sleigh bells',
};
const SECONDS = 1.6;

/** Sounds in words, on the side they come from. */
export class Captions {
  on = false;
  private root = document.createElement('div');
  /** One place for each side, so a busy moment never fills the screen. */
  private places = ['left', 'middle', 'right'].map((side) => {
    const el = document.createElement('div');
    el.className = `paper small ${side}`;
    el.hidden = true;
    this.root.append(el);
    return { el, left: 0 };
  });

  constructor() {
    this.root.id = 'captions';
    document.body.append(this.root);
  }

  /** `pan` runs from -1, left, to 1, right. */
  hear(cue: Cue, pan: number) {
    const words = WORDS[cue];
    if (!this.on || !words) return;
    const place = this.places[pan < -0.2 ? 0 : pan > 0.2 ? 2 : 1];
    place.el.textContent = pan < -0.2 ? `◂ ${words}` : pan > 0.2 ? `${words} ▸` : words;
    place.el.hidden = false;
    place.left = SECONDS;
  }

  update(dt: number) {
    for (const p of this.places) if (p.left > 0 && (p.left -= dt) <= 0) p.el.hidden = true;
  }

  clear() {
    for (const p of this.places) {
      p.left = 0;
      p.el.hidden = true;
    }
  }
}
