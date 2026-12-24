import { CONFIG, type Random } from './config';
import type { Stop } from './route';

export type CritterKind = 'raccoon' | 'hare';
export type CritterState =
  | 'waiting' // behind his tree, already audible
  | 'peeking'
  | 'crossing'
  | 'lurking' // a raccoon behind the elf's tree
  | 'startled' // a parcel is on its way
  | 'reacting'
  | 'fleeing'
  | 'gone';

type Point = { x: number; z: number };
const smooth = (t: number) => t * t * (3 - 2 * t);
/** The hare runs out, doubles back, then goes for it: [time, distance], both 0 to 1. */
const FEINT = [[0, 0], [0.38, 0.6], [0.58, 0.34], [1, 1]];

function feint(k: number) {
  const i = Math.max(1, FEINT.findIndex(([t]) => k <= t));
  const [t0, d0] = FEINT[i - 1];
  const [t1, d1] = FEINT[i];
  return d0 + (d1 - d0) * smooth((k - t0) / (t1 - t0));
}

/** An animal that crosses between two neighbouring trees. Not a target. Knows nothing about rendering. */
export class CritterBrain {
  state: CritterState = 'waiting';
  /** Seconds spent in the current state. */
  t = 0;
  duration: number = CONFIG.critter.warning;
  x: number;
  z: number;
  /** True once the raccoon has run off with a parcel. */
  holding = false;
  /** Each raccoon chases out one elf at most. */
  flushed = false;
  private from: Point;
  private to: Point;

  constructor(readonly kind: CritterKind, readonly stop: Stop, private start: number, readonly cover: number) {
    const f = stop.frames[start];
    this.x = f.ax;
    this.z = f.az;
    this.from = this.to = { x: this.x, z: this.z };
  }

  /** Picks a route. A raccoon heads for the elf's tree; neither animal starts behind it. */
  static enter(kind: CritterKind, stop: Stop, random: Random, elfCover?: number) {
    const pick = (list: number[]) => list[Math.floor(random() * list.length)];
    const all = stop.frames.map((_, i) => i);
    // Trees run from left to right. Neighbours only, so the path never cuts through a third tree.
    const nextTo = (i: number) => all.filter((j) => Math.abs(i - j) === 1);
    if (kind === 'raccoon') {
      const to = elfCover ?? pick(all);
      return new CritterBrain(kind, stop, pick(nextTo(to)), to);
    }
    const from = pick(all.filter((i) => i !== elfCover));
    return new CritterBrain(kind, stop, from, pick(nextTo(from)));
  }

  get hittable() {
    return this.state === 'peeking' || this.state === 'crossing';
  }

  get progress() {
    return this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
  }

  /** Height of his feet above the snow. */
  get y() {
    if (this.kind !== 'hare') return 0;
    if (this.state === 'reacting') return Math.sin(this.progress * Math.PI) * 1.3;
    return this.state === 'crossing' || this.state === 'fleeing' ? Math.abs(Math.sin(this.t * 13)) * 0.35 : 0;
  }

  update(dt: number) {
    this.t += dt;
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'waiting':
        if (!done) break;
        if (this.kind === 'raccoon') this.enter('peeking', CONFIG.critter.raccoonPeek);
        else this.runTo(this.cover, 'crossing', CONFIG.critter.hareSpeed);
        break;
      case 'peeking': {
        const f = this.stop.frames[this.start];
        const reach = (this.stop.reach ?? CONFIG.critter.peekReach) * smooth(Math.min(1, this.t / 0.4)) * Math.sign(this.cover - this.start);
        this.x = f.ax + f.rx * reach;
        this.z = f.az + f.rz * reach;
        if (done) this.runTo(this.cover, 'crossing', CONFIG.critter.raccoonSpeed);
        break;
      }
      case 'crossing':
        this.slide(this.kind === 'hare' ? feint(this.progress) : this.progress);
        if (done) this.enter(this.kind === 'raccoon' ? 'lurking' : 'gone', CONFIG.critter.lurk);
        break;
      case 'lurking':
        if (done) this.enter('gone', 0);
        break;
      case 'reacting':
        if (done) this.flee();
        break;
      case 'fleeing':
        this.slide(this.progress);
        if (done) this.enter('gone', 0);
        break;
    }
  }

  /** A parcel is certain to reach him: he freezes until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** The parcel lands. The raccoon hugs it, the hare jumps over it; then they run. */
  hit() {
    this.holding = this.kind === 'raccoon';
    this.enter('reacting', this.holding ? 0.7 : 0.5);
  }

  /** Runs for the nearest tree and does not come back. */
  flee() {
    if (this.state === 'waiting' || this.state === 'lurking') return this.enter('gone', 0);
    const away = (i: number) => Math.hypot(this.stop.frames[i].ax - this.x, this.stop.frames[i].az - this.z);
    this.runTo(away(this.start) < away(this.cover) ? this.start : this.cover, 'fleeing', CONFIG.critter.fleeSpeed);
  }

  private enter(state: CritterState, duration: number) {
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }

  private runTo(cover: number, state: CritterState, speed: number) {
    const f = this.stop.frames[cover];
    this.from = { x: this.x, z: this.z };
    this.to = { x: f.ax, z: f.az };
    this.enter(state, Math.hypot(f.ax - this.x, f.az - this.z) / speed);
  }

  /** Bows towards the player in the open, to pass in front of any elf sitting there. */
  private slide(k: number) {
    const x = this.from.x + (this.to.x - this.from.x) * k;
    const z = this.from.z + (this.to.z - this.from.z) * k;
    const dx = this.stop.x - x;
    const dz = this.stop.z - z;
    const bow = Math.sin(k * Math.PI) / Math.hypot(dx, dz);
    this.x = x + dx * bow;
    this.z = z + dz * bow;
  }
}
