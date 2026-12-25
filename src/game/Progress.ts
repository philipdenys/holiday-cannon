import { CONFIG, WAVES } from './config';

type Best = { stars: number; score: number };
const KEY = 'holiday-cannon-progress';
const CHALLENGES = 'holiday-cannon-challenges';

/** Best result per wave, remembered by the browser between visits. */
export class Progress {
  /** In the order of `WAVES`: the story first, then the challenges. */
  readonly best: Best[];

  /** With `preview` every wave is open and nothing is saved. */
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore(), private preview = false) {
    this.best = [...this.read(KEY, CONFIG.waves.length), ...this.read(CHALLENGES, CONFIG.challenges.length)];
  }

  private read(key: string, count: number): Best[] {
    let saved: unknown = null;
    try {
      saved = JSON.parse(this.store?.getItem(key) ?? 'null');
    } catch {
      // Unreadable progress counts as none.
    }
    return Array.from({ length: count }, (_, i) => {
      const b = Array.isArray(saved) ? saved[i] : null;
      return { stars: Number(b?.stars) || 0, score: Number(b?.score) || 0 };
    });
  }

  /** A wave opens once the one before it has been finished, a challenge once the boss of its region is beaten. */
  isOpen(wave: number) {
    const { challenge, region } = WAVES[wave];
    if (challenge) return this.preview || this.best[CONFIG.waves.findIndex((w) => w.boss && w.region === region)].stars > 0;
    return this.preview || wave === 0 || this.best[wave - 1].stars > 0;
  }

  /** Returns true when this is a new best score. */
  record(wave: number, stars: number, score: number): boolean {
    if (stars === 0) return false;
    const b = this.best[wave];
    const better = score > b.score;
    b.stars = Math.max(b.stars, stars);
    b.score = Math.max(b.score, score);
    if (this.preview) return better;
    try {
      const { length } = CONFIG.waves;
      if (wave < length) this.store?.setItem(KEY, JSON.stringify(this.best.slice(0, length)));
      else this.store?.setItem(CHALLENGES, JSON.stringify(this.best.slice(length)));
    } catch {
      // Storage may be full or blocked; the game goes on without saving.
    }
    return better;
  }
}

export function browserStore() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
