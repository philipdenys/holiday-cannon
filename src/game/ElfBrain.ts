import { CONFIG, type Random } from './config';
import type { Run, Stop } from './route';

export type ElfState =
  | 'hidden'
  | 'peeking'
  | 'exposed'
  | 'retreating'
  | 'dashing'
  | 'snowed' // up to his neck in snow from a branch
  | 'startled' // a parcel is on its way to him
  | 'delivered'
  | 'leaving'
  | 'escaping'
  | 'gone';

const smooth = (t: number) => t * t * (3 - 2 * t);
const HITTABLE: ElfState[] = ['peeking', 'exposed', 'retreating', 'dashing', 'snowed'];

export type ElfOptions = {
  /** Says whether an earlier elf is still sitting at a spot. */
  occupied?: (x: number, z: number) => boolean;
  /** Trees that already have someone behind them. */
  avoid?: number[];
  carrying?: boolean;
  pace?: number;
  dashPace?: number;
};

/** Decides where one elf is and what he is doing. Knows nothing about rendering. */
export class ElfBrain {
  state: ElfState = 'hidden';
  /** Seconds spent in the current state. */
  t = 0;
  duration = 0.5;
  x: number;
  z: number;
  side: 1 | -1 = 1;
  cover: number;
  /** Seconds in view he has left before the ring stamps shut. */
  ringLeft: number;
  ringTotal: number;
  /** True once his ring has stamped shut. */
  gotAway = false;
  carrying: boolean;
  private pace: number;
  private dashPace: number;
  private occupied: (x: number, z: number) => boolean;
  /** Set when he fell out of the boss's coat. */
  private drop = 0;
  private settle = 0.25;
  private dashTo: number | null = null;
  private from = { x: 0, z: 0 };
  private to = { x: 0, z: 0 };

  constructor(private random: Random, readonly stop: Stop, options: ElfOptions = {}) {
    this.occupied = options.occupied ?? (() => false);
    this.carrying = options.carrying ?? false;
    this.pace = options.pace ?? 1;
    this.dashPace = options.dashPace ?? 1;
    this.ringTotal = this.ringLeft = CONFIG.elf.ringTime / this.pace;
    const all = stop.frames.map((_, i) => i);
    const free = all.filter((i) => !options.avoid?.includes(i));
    const choices = free.length ? free : all;
    this.cover = choices[Math.floor(random() * choices.length)];
    this.x = this.stop.frames[this.cover].ax;
    this.z = this.stop.frames[this.cover].az;
  }

  get hittable() {
    return HITTABLE.includes(this.state);
  }

  /** Progress through the current state, 0 to 1. */
  get progress() {
    return this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
  }

  /** -1 when running to the player's left, 1 to the right, 0 when not running. */
  get heading() {
    if (this.state !== 'dashing' && this.state !== 'leaving' && this.state !== 'escaping') return 0;
    const { rx, rz } = this.stop.frames[this.cover];
    return Math.sign((this.to.x - this.from.x) * rx + (this.to.z - this.from.z) * rz);
  }

  /** Where he is, or where he will be once he has leaned out. Nobody else may use that spot. */
  get spot() {
    if (this.state !== 'peeking') return { x: this.x, z: this.z };
    const f = this.stop.frames[this.cover];
    const reach = CONFIG.elf.peekReach * this.side;
    return { x: f.ax + f.rx * reach, z: f.az + f.rz * reach };
  }

  /** Middle of the stolen parcel. It stays behind him until he has leaned out, so the hat shows first. */
  get parcelPosition() {
    const { rx, rz } = this.stop.frames[this.cover];
    const out = this.state === 'peeking' ? this.progress : this.state === 'exposed' || this.state === 'dashing' || this.state === 'snowed' ? 1 : 0;
    const reach = (this.heading || this.side) * (0.1 + 0.42 * out) * CONFIG.elf.scale;
    // (-rz, rx) points back towards the player.
    const near = 0.2 * CONFIG.elf.scale;
    return { x: this.x + rx * reach - rz * near, y: 0.42 * CONFIG.elf.scale, z: this.z + rz * reach + rx * near };
  }

  update(dt: number) {
    this.t += dt;
    if (this.hittable && this.state !== 'snowed') {
      this.ringLeft = Math.max(0, this.ringLeft - dt);
      if (this.ringLeft === 0) {
        this.gotAway = true;
        this.flee();
      }
    }
    const f = this.stop.frames[this.cover];
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'hidden':
        if (done) this.beginPeek();
        break;
      case 'peeking':
        this.placeBeside(f, CONFIG.elf.peekReach * smooth(this.progress));
        if (done) this.enter('exposed', this.range(CONFIG.elf.exposed) / this.pace);
        break;
      case 'exposed':
        if (done) {
          if (this.dashTo === null) this.duck();
          else this.beginDash(this.dashTo);
        }
        break;
      case 'retreating':
        this.slide(smooth(this.progress));
        if (done) this.hide();
        break;
      case 'dashing':
        this.slide(this.progress);
        if (done) this.hide();
        break;
      case 'snowed':
        this.slide(smooth(Math.min(1, this.t / 0.15)));
        if (done) this.duck();
        break;
      case 'delivered':
        this.slide(smooth(Math.min(1, this.t / this.settle)));
        if (done) this.beginLeaving();
        break;
      case 'leaving':
      case 'escaping':
        this.slide(this.progress);
        if (done) this.enter('gone', 0);
        break;
    }
  }

  /** Starts him off running from a point towards one of the trees. */
  runIn({ from, cover, time }: Run) {
    this.x = from.x;
    this.z = from.z;
    this.cover = cover;
    this.runTo(cover, 'dashing', 1);
    this.duration = time;
    // The run itself must not use up his time at the next stop.
    this.ringTotal = this.ringLeft += time;
  }

  /** His stolen parcel is gone: he dives for cover but stays in play. */
  loseParcel() {
    this.carrying = false;
    if (!this.hittable) return;
    this.cover = this.nearestCover();
    this.duck();
  }

  /** A raccoon turns up behind his tree: he bolts for another one. Returns false if he is not hiding. */
  flush() {
    if (this.state !== 'hidden') return false;
    const others = this.stop.frames.map((_, i) => i).filter((i) => i !== this.cover);
    const next = others[Math.floor(this.random() * others.length)];
    this.side = next > this.cover ? 1 : -1;
    this.beginDash(next);
    return true;
  }

  /** Snow lands on him beside a tree: he is stuck there for a while. */
  snow(cover: number, side: 1 | -1, at: { x: number; z: number }) {
    this.cover = cover;
    this.side = side;
    this.from = { x: this.x, z: this.z };
    this.to = { ...at };
    this.enter('snowed', CONFIG.snowLoad.stuck);
  }

  /** Snow thumps down beside his hiding place: he looks out at once. Returns false if he cannot. */
  lookOut(side: 1 | -1) {
    if (this.state !== 'hidden' || this.sideTaken(side)) return false;
    this.dashTo = null;
    this.side = side;
    this.enter('peeking', CONFIG.elf.peek / this.pace);
    return true;
  }

  /** Takes time off his ring, but never closes it. Returns false when he is out of play. */
  loseTime(seconds: number) {
    if (!this.hittable && this.state !== 'hidden') return false;
    this.ringLeft = Math.min(this.ringLeft, Math.max(CONFIG.critter.ringFloor, this.ringLeft - seconds));
    return true;
  }

  /** Runs for the nearest tree and does not come back. */
  flee() {
    if (this.state === 'hidden') return this.enter('gone', 0);
    this.cover = this.nearestCover();
    this.runTo(this.cover, 'escaping', CONFIG.elf.escapeSpeed);
  }

  /** A parcel is certain to reach him: he freezes until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** Drops out of the boss's coat and rolls to the front of the nearest tree, where he blocks no gap. */
  tumble(x: number, z: number, height: number) {
    this.x = x;
    this.z = z;
    this.deliver();
    const f = this.stop.frames[this.cover];
    const side = Math.sign((x - f.ax) * f.rx + (z - f.az) * f.rz) || 1;
    // (-rz, rx) points towards the player.
    const near = CONFIG.hideDepth + 2.9;
    this.to = { x: f.ax + f.rx * side * 0.6 - f.rz * near, z: f.az + f.rz * side * 0.6 + f.rx * near };
    this.drop = height;
    this.settle = 0.7;
  }

  /** Height above the snow while he tumbles. */
  get y() {
    return this.rolling ? this.drop * (1 - this.rolling ** 2) + Math.sin(this.rolling * Math.PI) * 0.5 : 0;
  }

  /** Progress of the tumble, 0 when he is not in one. */
  get rolling() {
    return this.drop && this.state === 'delivered' && this.t < this.settle ? Math.max(0.001, this.t / this.settle) : 0;
  }

  /** The parcel lands. He settles where the player can see him. */
  deliver() {
    this.cover = this.nearestCover();
    const f = this.stop.frames[this.cover];
    const lateral = (this.x - f.ax) * f.rx + (this.z - f.az) * f.rz;
    this.from = { x: this.x, z: this.z };
    this.to = { ...this.from };
    if (Math.abs(lateral) < CONFIG.elf.seatReach) {
      const s = (Math.sign(lateral) || this.side) * CONFIG.elf.seatReach;
      this.to = { x: f.ax + f.rx * s, z: f.az + f.rz * s };
    }
    this.enter('delivered', CONFIG.elf.delightTime);
  }

  private enter(state: ElfState, duration: number) {
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }

  private range([min, max]: number[]) {
    return min + (max - min) * this.random();
  }

  private hide() {
    this.enter('hidden', this.range(CONFIG.elf.hidden));
  }

  private beginPeek() {
    this.dashTo = null;
    this.side = this.random() < 0.5 ? 1 : -1;
    if (this.random() < CONFIG.elf.dashChance) {
      const others = this.stop.frames.map((_, i) => i).filter((i) => i !== this.cover);
      this.dashTo = others[Math.floor(this.random() * others.length)];
      this.side = this.stop.frames[this.dashTo].ax > this.x ? 1 : -1;
    }
    if (this.sideTaken(this.side)) {
      if (this.sideTaken(-this.side)) return this.hide();
      this.side = -this.side as 1 | -1;
      this.dashTo = null;
    }
    this.enter('peeking', CONFIG.elf.peek / this.pace);
  }

  private sideTaken(side: number) {
    const f = this.stop.frames[this.cover];
    const s = side * CONFIG.elf.peekReach;
    return this.occupied(f.ax + f.rx * s, f.az + f.rz * s);
  }

  private beginDash(cover: number) {
    this.cover = cover;
    this.runTo(cover, 'dashing', CONFIG.elf.dashSpeed * this.dashPace);
  }

  private duck() {
    this.runTo(this.cover, 'retreating', CONFIG.elf.escapeSpeed);
  }

  private beginLeaving() {
    if (this.drop) {
      // The tree is behind him, so he runs off past the nearest edge.
      const { x, z, frames } = this.stop;
      const { rx, rz } = frames[1];
      const side = Math.sign((this.x - x) * rx + (this.z - z) * rz) || 1;
      this.from = { x: this.x, z: this.z };
      this.to = { x: this.x + rx * side * 14, z: this.z + rz * side * 14 };
      return this.enter('leaving', 14 / CONFIG.elf.dashSpeed);
    }
    this.runTo(this.nearestCover(), 'leaving', CONFIG.elf.dashSpeed * 0.45);
  }

  private runTo(cover: number, state: ElfState, speed: number) {
    this.from = { x: this.x, z: this.z };
    this.to = { x: this.stop.frames[cover].ax, z: this.stop.frames[cover].az };
    this.enter(state, Math.hypot(this.to.x - this.x, this.to.z - this.z) / speed);
  }

  private nearestCover() {
    let best = 0;
    this.stop.frames.forEach((f, i) => {
      const b = this.stop.frames[best];
      if (Math.hypot(f.ax - this.x, f.az - this.z) < Math.hypot(b.ax - this.x, b.az - this.z)) best = i;
    });
    return best;
  }

  private placeBeside(f: Stop['frames'][number], reach: number) {
    this.x = f.ax + f.rx * reach * this.side;
    this.z = f.az + f.rz * reach * this.side;
  }

  private slide(k: number) {
    this.x = this.from.x + (this.to.x - this.from.x) * k;
    this.z = this.from.z + (this.to.z - this.from.z) * k;
  }
}
