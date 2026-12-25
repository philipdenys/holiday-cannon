import { CONFIG, type Random } from './config';
import type { ElfBrain } from './ElfBrain';
import type { Stop } from './route';

export type FrankState =
  | 'marching'
  | 'aiming' // arm up, slot open, somebody cornered beside him
  | 'startled' // a parcel is on its way to the slot
  | 'stamping'
  | 'resting' // the arm comes down again
  | 'jammed'
  | 'leaving'
  | 'gone';

const DUTY: FrankState[] = ['marching', 'aiming', 'startled', 'stamping', 'resting'];

/** One of Hobb's franking machines: he marches along behind the covers, corners an elf and voids his mail. Knows nothing about rendering. */
export class FrankBrain {
  state: FrankState = 'marching';
  /** Seconds spent in the current state. */
  t = 0;
  duration = 0;
  /** Beats of his feet so far; each one is a clunk-clunk. */
  steps = 0;
  /** He has a parcel in the works. */
  jams = false;
  /** Which way he walks: 1 is to the right. */
  heading: 1 | -1;
  /** Side of him on which the elf is. */
  side: 1 | -1 = 1;
  target: ElfBrain | null = null;
  /** Points behind each cover, and how far along his way each one lies. */
  private lane: { x: number; z: number; at: number }[];
  /** The gap he works in, or is on his way to. No other Frank goes there. */
  private claim: number | null = null;
  private at: number;
  private phase = 0;
  private waited = 0;
  /** Somebody he could not get at. He tries another first. */
  private skipped: ElfBrain | null = null;
  /** The second of two walks further back, so they can pass each other. */
  private row: 0 | 1;

  constructor(random: Random, readonly stop: Stop, private elves: () => ElfBrain[], private pace = 1, private franks: () => FrankBrain[] = () => []) {
    this.row = this.others.some((f) => f.row === 0) ? 1 : 0;
    const depth = CONFIG.frank.lane + this.row * CONFIG.frank.behind;
    let at = 0;
    this.lane = stop.frames.map(({ ax, az, rx, rz }, i, all) => {
      // (rz, -rx) points away from the player.
      const point = (f: { ax: number; az: number; rx: number; rz: number }) => ({ x: f.ax + f.rz * depth, z: f.az - f.rx * depth });
      const here = point({ ax, az, rx, rz });
      if (i) {
        const before = point(all[i - 1]);
        at += Math.hypot(here.x - before.x, here.z - before.z);
      }
      return { ...here, at };
    });
    // From behind the last cover on the side where nobody is, so there is time to see him come.
    const prey = this.prey;
    const room = (from: number) => Math.min(...prey.map((e) => Math.abs(this.lane[e.cover].at - from)));
    const left = prey.length ? room(0) : random();
    const right = prey.length ? room(at) : random();
    // Two of them come from both ends.
    const other = this.others.find((f) => f.state === 'marching');
    const fromLeft = other ? other.heading < 0 : left > right;
    this.at = fromLeft ? 0 : at;
    this.heading = fromLeft ? 1 : -1;
  }

  private get others() {
    return this.franks().filter((f) => f !== this && f.stop === this.stop && f.state !== 'gone');
  }

  private get end() {
    return this.lane.at(-1)!.at;
  }

  /** The stretch between two covers he is on now. */
  private get leg() {
    const passed = this.lane.filter((p) => p.at <= this.at).length;
    return Math.min(Math.max(0, passed - 1), this.lane.length - 2);
  }

  private along(axis: 'x' | 'z') {
    const [a, b] = [this.lane[this.leg], this.lane[this.leg + 1]];
    return a[axis] + ((b[axis] - a[axis]) * (this.at - a.at)) / (b.at - a.at);
  }

  get x() {
    return this.along('x');
  }

  get z() {
    return this.along('z');
  }

  /** Progress through the current state, 0 to 1. */
  get progress() {
    return this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
  }

  /** How far he is through the current step, 0 to 1. */
  get beat() {
    return this.phase % 1;
  }

  /** The cover nearest to him. */
  private get nearest() {
    return this.lane.reduce((best, p, i) => (Math.abs(p.at - this.at) < Math.abs(this.lane[best].at - this.at) ? i : best), 0);
  }

  /** The open slot in his front, turned to the player. */
  get slot() {
    const { rx, rz } = this.stop.frames[this.nearest];
    return { x: this.x - rz * 0.6, y: CONFIG.frank.slot.height, z: this.z + rx * 0.6 };
  }

  /** The arm is up: now a parcel jams him. */
  get open() {
    return this.state === 'aiming';
  }

  /** The arm is up or coming down on somebody. */
  get threatens() {
    return this.state === 'aiming' || this.state === 'stamping';
  }

  /** Still at work, so elves keep out of his way. */
  get onDuty() {
    return DUTY.includes(this.state);
  }

  /** Time left before he stamps, 1 to 0. */
  get left() {
    return this.state === 'stamping' ? 0 : 1 - this.progress;
  }

  scares(elf: ElfBrain) {
    // Once he is nearly there, his victim knows it on the far side of the cover too.
    const post = elf === this.target ? this.post(elf.cover) : undefined;
    const from = CONFIG.frank.scare + (post && Math.abs(post.at - this.at) < 1.2 ? CONFIG.frank.post : 0);
    return this.onDuty && elf.stop === this.stop && !elf.aloft && Math.hypot(elf.x - this.x, elf.z - this.z) < from;
  }

  /** He cannot reach anyone up high, on the run, or with a parcel on its way. */
  private get prey() {
    return this.elves().filter((e) => e.stop === this.stop && !e.aloft && ['hidden', 'peeking', 'exposed', 'retreating'].includes(e.state) && this.post(e.cover) && !this.others.some((f) => f.target === e));
  }

  /** Where he stands to corner someone at a cover: in a gap, a stamp's reach away. Undefined when other Franks have those gaps. */
  private post(cover: number) {
    const { at } = this.lane[cover];
    const posts = ([1, -1] as const).map((side) => ({ at: at + side * CONFIG.frank.post, side, gap: side > 0 ? cover : cover - 1 }));
    const taken = this.others.map((f) => f.claim);
    return posts
      .filter((p) => p.at > 0 && p.at < this.end && !taken.includes(p.gap))
      .sort((a, b) => Math.abs(a.at - this.at) - Math.abs(b.at - this.at))[0];
  }

  update(dt: number) {
    this.t += dt;
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'marching':
        this.march(dt);
        break;
      case 'aiming':
        // Somebody else gets there first: a parcel is on its way, and he waits to see.
        if (this.target!.state === 'startled') this.t -= dt;
        else if (this.target!.state !== 'cornered') this.rest();
        else if (done) this.enter('stamping', CONFIG.frank.stamp);
        break;
      case 'startled':
        break;
      case 'stamping':
        if (!done) break;
        if (this.target!.state === 'cornered') this.target!.void();
        this.rest();
        break;
      case 'resting':
        if (done) this.enter('marching', 0);
        break;
      case 'jammed':
        if (done) this.enter('leaving', 0);
        break;
      case 'leaving':
        if (this.walk(this.lane[this.nearest].at, dt)) this.enter('gone', 0);
        break;
    }
  }

  private march(dt: number) {
    const { prey } = this;
    if (!this.target || !prey.includes(this.target)) {
      const rest = prey.filter((e) => e !== this.skipped);
      const others = rest.length ? rest : prey;
      const near = (e: ElfBrain) => Math.abs(this.lane[e.cover].at - this.at);
      this.target = others.length ? others.reduce((a, b) => (near(b) < near(a) ? b : a)) : null;
      if (this.target) this.waited = 0;
    }
    const { target } = this;
    if (!target) {
      this.claim = null;
      // Nobody about: on to the far end and out of sight, where he listens for a moment.
      if (!this.walk(this.heading > 0 ? this.end : 0, dt)) return;
      this.waited += dt;
      if (this.waited > CONFIG.frank.patience * 2) this.enter('gone', 0);
      return;
    }
    const post = this.post(target.cover)!;
    // It stays his, also while the elf moves about.
    this.claim = post.gap;
    if (!this.walk(post.at, dt)) return;
    if (target.state === 'hidden' && target.corner(post.side)) {
      this.side = -post.side as 1 | -1;
      this.skipped = null;
      return this.enter('aiming', CONFIG.frank.window / this.pace);
    }
    this.waited += dt;
    if (this.waited < CONFIG.frank.patience) return;
    this.skipped = target;
    this.target = null;
  }

  /** Two stamping feet at a time. True once he is there. */
  private walk(to: number, dt: number) {
    const gap = to - this.at;
    if (Math.abs(gap) < 0.02) return true;
    this.heading = gap > 0 ? 1 : -1;
    const { speed, beat } = CONFIG.frank;
    const before = this.phase;
    this.phase += dt / beat;
    if (Math.floor(this.phase) > Math.floor(before)) this.steps++;
    // He lurches forward on every beat.
    const pace = speed * this.pace * (1 - Math.cos(this.phase * Math.PI * 2));
    this.at += Math.sign(gap) * Math.min(Math.abs(gap), pace * dt);
    return false;
  }

  private rest() {
    this.target = null;
    this.enter('resting', CONFIG.frank.rest / this.pace);
  }

  private enter(state: FrankState, duration: number) {
    if (state === 'leaving' || state === 'gone') this.claim = null;
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }

  /** A parcel is certain to reach the slot: the arm hangs still until it does. */
  startle() {
    if (this.open) this.enter('startled', 1);
  }

  /** Paper in the works. Whoever was cornered is free. */
  jam() {
    this.target?.release();
    this.target = null;
    this.jams = true;
    this.enter('jammed', CONFIG.frank.jammed);
  }

  /** The sledge moves on, and so does he. */
  leave() {
    if (!this.onDuty) return;
    this.target = null;
    this.enter('leaving', 0);
  }
}
