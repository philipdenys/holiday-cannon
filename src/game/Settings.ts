import { CONFIG } from './config';
import { browserStore } from './Progress';

/** Every setting with its choices. */
export const CHOICES = {
  difficulty: ['gentle', 'normal', 'tough'],
  speed: ['full', 'slower', 'slowest'],
  hold: ['off', 'on'],
  text: ['normal', 'large'],
  outlines: ['normal', 'strong'],
  motion: ['system', 'less'],
  captions: ['off', 'on'],
  volume: ['off', 'half', 'full'],
} as const;

export type Values = { -readonly [K in keyof typeof CHOICES]: (typeof CHOICES)[K][number] };
export type Setting = keyof Values;
export type Difficulty = (typeof CONFIG.difficulty)[Values['difficulty']];

const DEFAULTS: Values = { difficulty: 'normal', speed: 'full', hold: 'off', text: 'normal', outlines: 'normal', motion: 'system', captions: 'off', volume: 'full' };
const KEY = 'holiday-cannon-settings';

/** What the player has chosen, remembered by the browser between visits. */
export class Settings {
  readonly values: Values = { ...DEFAULTS };
  onChange = () => {};
  /** What M goes back to. */
  private loud: Values['volume'] = 'full';

  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore()) {
    let saved: Record<string, unknown> | null = null;
    try {
      saved = JSON.parse(this.store?.getItem(KEY) ?? 'null');
    } catch {
      // Unreadable settings count as none.
    }
    for (const name of Object.keys(CHOICES) as Setting[]) {
      const value = saved?.[name];
      if ((CHOICES[name] as readonly unknown[]).includes(value)) Object.assign(this.values, { [name]: value });
    }
    if (this.values.volume !== 'off') this.loud = this.values.volume;
  }

  set<K extends Setting>(name: K, value: Values[K]) {
    this.values[name] = value;
    if (this.values.volume !== 'off') this.loud = this.values.volume;
    try {
      this.store?.setItem(KEY, JSON.stringify(this.values));
    } catch {
      // Storage may be full or blocked; the choice then lasts for this visit.
    }
    this.onChange();
  }

  /** Sound off, or back to how loud it was. */
  toggleMute() {
    this.set('volume', this.values.volume === 'off' ? this.loud : 'off');
  }

  get difficulty(): Difficulty {
    return CONFIG.difficulty[this.values.difficulty];
  }

  /** How fast time passes while playing. */
  get speed(): number {
    return CONFIG.speed[this.values.speed];
  }

  get volume(): number {
    return CONFIG.volume[this.values.volume];
  }
}
