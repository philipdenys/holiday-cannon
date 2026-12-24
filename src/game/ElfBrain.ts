import { CONFIG, type Cover, type Random } from './config';

export type ElfState =
  | 'hidden'
  | 'peeking'
  | 'exposed'
  | 'retreating'
  | 'dashing'
  | 'startled' // a parcel is on its way to him
  | 'delivered'
  | 'leaving'
  | 'gone';

type Frame = { ax: number; az: number; rx: number; rz: number };

/** Hiding spot behind a tree as seen from the player, and the sideways direction there. */
export function coverFrame(cover: Cover): Frame {
  const dx = cover.x - CONFIG.eye.x;
  const dz = cover.z - CONFIG.eye.z;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  return { ax: cover.x + ux * CONFIG.hideDepth, az: cover.z + uz * CONFIG.hideDepth, rx: -uz, rz: ux };
}

const FRAMES = CONFIG.covers.map(coverFrame);
const smooth = (t: number) => t * t * (3 - 2 * t);
const HITTABLE: ElfState[] = ['peeking', 'exposed', 'retreating', 'dashing'];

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
  private dashTo: number | null = null;
  private from = { x: 0, z: 0 };
  private to = { x: 0, z: 0 };

  /** `occupied` says whether an earlier elf is still sitting at a spot. */
  constructor(
    private random: Random,
    private occupied: (x: number, z: number) => boolean = () => false,
    avoidCover = -1,
  ) {
    const choices = FRAMES.map((_, i) => i).filter((i) => i !== avoidCover);
    this.cover = choices[Math.floor(random() * choices.length)];
    this.x = FRAMES[this.cover].ax;
    this.z = FRAMES[this.cover].az;
  }

  get hittable() {
    return HITTABLE.includes(this.state);
  }

  /** Progress through the current state, 0 to 1. */
  get progress() {
    return this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
  }

  /** -1 when running left, 1 when running right, 0 when not running. */
  get heading() {
    if (this.state !== 'dashing' && this.state !== 'leaving') return 0;
    return Math.sign(this.to.x - this.from.x);
  }

  update(dt: number) {
    this.t += dt;
    const f = FRAMES[this.cover];
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'hidden':
        if (done) this.beginPeek();
        break;
      case 'peeking':
        this.placeBeside(f, CONFIG.elf.peekReach * smooth(this.progress));
        if (done) this.enter('exposed', this.range(CONFIG.elf.exposed));
        break;
      case 'exposed':
        if (done) {
          if (this.dashTo === null) this.enter('retreating', CONFIG.elf.retreat);
          else this.beginDash(this.dashTo);
        }
        break;
      case 'retreating':
        this.placeBeside(f, CONFIG.elf.peekReach * (1 - smooth(this.progress)));
        if (done) this.hide();
        break;
      case 'dashing':
        this.slide(this.progress);
        if (done) this.hide();
        break;
      case 'delivered':
        this.slide(smooth(Math.min(1, this.t / 0.25)));
        if (done) this.beginLeaving();
        break;
      case 'leaving':
        this.slide(this.progress);
        if (done) this.enter('gone', 0);
        break;
    }
  }

  /** A parcel is certain to reach him: he freezes until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** The parcel lands. He settles where the player can see him. */
  deliver() {
    this.cover = this.nearestCover();
    const f = FRAMES[this.cover];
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
      const others = FRAMES.map((_, i) => i).filter((i) => i !== this.cover);
      this.dashTo = others[Math.floor(this.random() * others.length)];
      this.side = FRAMES[this.dashTo].ax > this.x ? 1 : -1;
    }
    if (this.sideTaken(this.side)) {
      if (this.sideTaken(-this.side)) return this.hide();
      this.side = -this.side as 1 | -1;
      this.dashTo = null;
    }
    this.enter('peeking', CONFIG.elf.peek);
  }

  private sideTaken(side: number) {
    const f = FRAMES[this.cover];
    const s = side * CONFIG.elf.peekReach;
    return this.occupied(f.ax + f.rx * s, f.az + f.rz * s);
  }

  private beginDash(cover: number) {
    this.cover = cover;
    this.runTo(cover, 'dashing', CONFIG.elf.dashSpeed);
  }

  private beginLeaving() {
    this.runTo(this.nearestCover(), 'leaving', CONFIG.elf.dashSpeed * 0.45);
  }

  private runTo(cover: number, state: ElfState, speed: number) {
    this.from = { x: this.x, z: this.z };
    this.to = { x: FRAMES[cover].ax, z: FRAMES[cover].az };
    this.enter(state, Math.hypot(this.to.x - this.x, this.to.z - this.z) / speed);
  }

  private nearestCover() {
    let best = 0;
    FRAMES.forEach((f, i) => {
      const b = FRAMES[best];
      if (Math.hypot(f.ax - this.x, f.az - this.z) < Math.hypot(b.ax - this.x, b.az - this.z)) best = i;
    });
    return best;
  }

  private placeBeside(f: Frame, reach: number) {
    this.x = f.ax + f.rx * reach * this.side;
    this.z = f.az + f.rz * reach * this.side;
  }

  private slide(k: number) {
    this.x = this.from.x + (this.to.x - this.from.x) * k;
    this.z = this.from.z + (this.to.z - this.from.z) * k;
  }
}
