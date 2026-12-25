import { CONFIG, WAVES } from './config';
import { browserStore, type Progress } from './Progress';

/** What Auntie can wear. All but the first are won with a challenge: `line` is what Odile says then, in at most eight words. */
export const SKINS = [
  { id: 'plain', name: 'Her own wood', note: 'Wood, brass and a red bow.' },
  { id: 'sunday', name: 'Sunday best', challenge: 'Challenge 1', note: 'From the paint cupboard of Depot 9.', line: 'Found her good paint. Hold still, Auntie.' },
  { id: 'night', name: 'Night shift', challenge: 'Challenge 2', note: 'With a lantern that swings at every shot.', line: 'Hung a light on her. Just in case.' },
  { id: 'cosy', name: 'Knitted cosy', challenge: 'Challenge 3', note: 'Knitted by the village.', line: 'They knitted her a cosy. She likes it.' },
  { id: 'notes', name: 'Thank-you notes', challenge: 'Challenge 4', note: 'One from everybody.', line: 'Everyone wrote to her. She’s gone quiet.' },
] as const;
export type Skin = (typeof SKINS)[number];
export type SkinId = Skin['id'];

const KEY = 'holiday-cannon-skin';

/** Which skins are won, and the one she wears. They change nothing but her looks. */
export class Skins {
  private chosen: SkinId = 'plain';

  /** With `preview` all of them can be tried on and nothing is saved. */
  constructor(private progress: Pick<Progress, 'best'>, private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore(), private preview = false) {
    try {
      const saved = this.store?.getItem(KEY);
      this.chosen = SKINS.find((s) => s.id === saved)?.id ?? 'plain';
    } catch {
      // Storage may be blocked: she wears her own wood.
    }
  }

  isOpen(skin: Skin) {
    return !('challenge' in skin) || this.preview || this.progress.best[WAVES.findIndex((w) => w.name === skin.challenge)].stars > 0;
  }

  get worn(): SkinId {
    return this.isOpen(SKINS.find((s) => s.id === this.chosen)!) ? this.chosen : 'plain';
  }

  wear(id: SkinId) {
    if (!this.isOpen(SKINS.find((s) => s.id === id)!)) return;
    this.chosen = id;
    if (this.preview) return;
    try {
      this.store?.setItem(KEY, id);
    } catch {
      // The choice then lasts for this visit.
    }
  }
}

/** The skin won with this wave, if it is a challenge. */
export const prize = (wave: string) => SKINS.find((s) => 'challenge' in s && s.challenge === wave) as Extract<Skin, { challenge: string }> | undefined;
export const challengeTitle = (name: string) => CONFIG.challenges.find((c) => c.name === name)!.title;
