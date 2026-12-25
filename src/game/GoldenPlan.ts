import { CONFIG, type Random, type Wave } from './config';

/** Decides who in a wave carries the golden parcel: one elf, at the second or third stop. */
export class GoldenPlan {
  private stop: number;
  private after: number;
  private due: boolean;

  /** `now` is for a look at it: the first elf brings it. */
  constructor(random: Random, wave: Wave, private now = false) {
    this.due = !!wave.golden;
    this.stop = random() < 0.5 ? 1 : 2;
    this.after = random() * CONFIG.golden.wait;
  }

  /** Whether the elf who comes out now brings it. `since` and `left` are the seconds spent at this stop and still to go. */
  take(stop: number, since: number, left: number) {
    if (!this.due) return false;
    if (!this.now) {
      if (stop < this.stop || left < CONFIG.golden.left) return false;
      // The last stop is the last chance, so nobody waits there.
      if (stop < 2 && since < this.after) return false;
    }
    this.due = false;
    return true;
  }
}
