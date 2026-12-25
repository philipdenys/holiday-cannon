import { CONFIG, type Random } from './config';
import type { Stop } from './route';

type Side = 1 | -1;
type Place = { cover: number; side: Side };
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A hat on a stick with nobody under it. It slides out as an elf would. */
export class FalseHat {
  /** 0: behind its cover. 1: all the way out. */
  private k = 0;
  out = true;

  constructor(readonly stop: Stop, readonly cover: number, readonly side: Side, private pace: number) {}

  get x() {
    return beside(this.stop, this, smooth(this.k)).x;
  }

  get z() {
    return beside(this.stop, this, smooth(this.k)).z;
  }

  get gone() {
    return !this.out && this.k === 0;
  }

  update(dt: number) {
    this.k = Math.min(1, Math.max(0, this.k + ((this.out ? 1 : -1) * dt * this.pace) / CONFIG.elf.peek));
  }
}

function beside(stop: Stop, { cover, side }: Place, k = 1) {
  const { ax, az, rx, rz } = stop.frames[cover];
  const reach = (stop.reach ?? CONFIG.elf.peekReach) * side * k;
  return { x: ax + rx * reach, z: az + rz * reach };
}

/** Hats off: at every turn three hats come up, and one of them has an elf under it. Knows nothing about rendering. */
export class HatTurns {
  hats: FalseHat[] = [];
  /** A turn is going on. */
  private up = false;
  private wait: number = CONFIG.hatTurns.pause;

  constructor(private random: Random) {}

  /** Returns where the elf comes up when a turn starts. `stop` is null when there is no time for one, `about` says whether the last elf is
   *  still in play, and `taken` whether somebody sits in a spot. */
  update(dt: number, stop: Stop | null, about: boolean, pace: number, taken: (x: number, z: number) => boolean): Place | null {
    for (const h of this.hats) h.update(dt);
    this.hats = this.hats.filter((h) => !h.gone);
    if (this.up && (!about || !stop)) {
      this.up = false;
      this.wait = Math.max(this.wait, CONFIG.hatTurns.pause);
      for (const h of this.hats) h.out = false;
    }
    if (this.up || !stop) return null;
    this.wait -= dt;
    if (this.wait > 0 || about || this.hats.length) return null;
    const places = this.pick(stop, taken);
    // Somebody is still unwrapping: a moment later there is room again.
    if (!places) return null;
    this.up = true;
    this.wait = 0;
    const [elf, ...others] = places;
    this.hats = others.map((p) => new FalseHat(stop, p.cover, p.side, pace));
    return elf;
  }

  /** A parcel took this one. Everybody laughs, and that takes time. */
  fooled(hat: FalseHat) {
    if (!this.up || !this.hats.includes(hat)) return false;
    this.hats = this.hats.filter((h) => h !== hat);
    for (const h of this.hats) h.out = false;
    this.up = false;
    this.wait = CONFIG.hatTurns.laugh;
    return true;
  }

  /** Three places far enough apart to tell the hats from each other, in any order. */
  private pick(stop: Stop, taken: (x: number, z: number) => boolean) {
    const { apart, hats } = CONFIG.hatTurns;
    const free = stop.frames.flatMap((_, cover) => ([-1, 1] as const).map((side) => ({ cover, side, ...beside(stop, { cover, side }) }))).filter((p) => !taken(p.x, p.z));
    const chosen: typeof free = [];
    while (chosen.length < hats && free.length) {
      const [p] = free.splice(Math.floor(this.random() * free.length), 1);
      if (chosen.every((c) => Math.hypot(c.x - p.x, c.z - p.z) >= apart)) chosen.push(p);
    }
    if (chosen.length < hats) return null;
    // The first one chosen has the elf: every place is as likely as any other.
    return chosen;
  }
}
