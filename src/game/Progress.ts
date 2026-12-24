import { CONFIG } from './config';

type Best = { stars: number; score: number };
const KEY = 'holiday-cannon-progress';

/** Best result per wave, remembered by the browser between visits. */
export class Progress {
  readonly best: Best[];

  /** With `preview` every wave is open and nothing is saved. */
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore(), private preview = false) {
    let saved: unknown = null;
    try {
      saved = JSON.parse(this.store?.getItem(KEY) ?? 'null');
    } catch {
      // Unreadable progress counts as none.
    }
    this.best = CONFIG.waves.map((_, i) => {
      const b = Array.isArray(saved) ? saved[i] : null;
      return { stars: Number(b?.stars) || 0, score: Number(b?.score) || 0 };
    });
  }

  /** A wave opens once the one before it has been finished. */
  isOpen(wave: number) {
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
      this.store?.setItem(KEY, JSON.stringify(this.best));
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
