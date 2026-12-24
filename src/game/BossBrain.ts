import { CONFIG, type Random } from './config';
import type { Stop } from './route';

export type BossState =
  | 'entering' // walks out and shows his notice; nothing can be hit yet
  | 'presenting'
  | 'hidden'
  | 'peeking'
  | 'exposed'
  | 'retreating'
  | 'walking' // crosses to a neighbouring tree
  | 'pausing' // stops halfway: a face at the buttonhole, or a fall
  | 'snowed' // stuck in snow from a branch
  | 'startled' // a parcel is on its way
  | 'wobbling'
  | 'splitting' // an elf has fallen out and the coat gets shorter
  | 'defeated';

type Ball = { x: number; y: number; z: number; r: number };
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** From the top of the coat to the middle of the head on it. */
const NECK = 0.36;

/** The Tall Order: three elves in one coat. Decides where it is and which part can be hit. */
export class BossBrain {
  state: BossState = 'entering';
  t = 0;
  duration: number;
  x: number;
  z: number;
  /** 0: the top elf. 1: the face at the buttonhole. 2: one elf in far too much coat. */
  phase = 0;
  /** Hits still needed in this phase. */
  left = CONFIG.boss.hits;
  cover = 0;
  side: 1 | -1 = 1;
  /** Lean in radians, positive to the player's right. Only a fall in phase 3 tips the coat. */
  tilt = 0;
  /** Just hit: nothing shows until he has been behind a tree. */
  private guarded = false;
  private walkTo: number | null = null;
  private paused = false;
  private from: { x: number; z: number };
  private to: { x: number; z: number };

  constructor(private random: Random, readonly stop: Stop) {
    const f = stop.frames[0];
    this.x = f.ax;
    this.z = f.az;
    this.from = { x: this.x, z: this.z };
    this.to = this.middle(0, 1);
    this.duration = CONFIG.boss.enter;
  }

  get tuning() {
    return CONFIG.boss.phases[this.phase];
  }

  /** Parcels still needed to beat him. */
  get hitsLeft() {
    if (this.state === 'defeated') return 0;
    return this.left + (CONFIG.boss.phases.length - 1 - this.phase) * CONFIG.boss.hits;
  }

  get progress() {
    return this.duration > 0 ? clamp(this.t / this.duration) : 1;
  }

  /** The player's right, seen from the stop. */
  get right() {
    const dx = this.x - this.stop.x;
    const dz = this.z - this.stop.z;
    const len = Math.hypot(dx, dz);
    return { x: -dz / len, z: dx / len };
  }

  /** -1 when moving to the player's left, 1 to the right, 0 when standing. */
  get heading() {
    if (!['entering', 'walking', 'pausing', 'retreating'].includes(this.state)) return 0;
    const { x, z } = this.right;
    return Math.sign((this.to.x - this.from.x) * x + (this.to.z - this.from.z) * z);
  }

  /** How far the face is out of the buttonhole, 0 to 1. */
  get faceOut() {
    if (this.phase !== 1) return 0;
    if (this.state === 'startled') return 1;
    if (!['exposed', 'pausing', 'snowed'].includes(this.state)) return 0;
    return clamp(Math.min(this.t, this.duration - this.t) / 0.15);
  }

  /** The part a parcel must hit, or null when nothing is showing. */
  get weakPoint(): Ball | null {
    if (this.guarded || !['peeking', 'exposed', 'retreating', 'walking', 'pausing', 'snowed'].includes(this.state)) return null;
    if (this.phase === 1 && this.faceOut < 0.5) return null;
    return this.head;
  }

  /** Where the head is, whether or not it can be hit. */
  get head(): Ball {
    const { x, z } = this.right;
    const r = CONFIG.boss.headRadius;
    if (this.phase === 1) {
      const near = CONFIG.boss.faceReach;
      // (-right.z, right.x) points back towards the player.
      return { x: this.x - z * near, y: CONFIG.boss.buttonhole, z: this.z + x * near, r };
    }
    const reach = this.tuning.height + NECK;
    const across = Math.sin(this.tilt) * reach;
    return { x: this.x + x * across, y: Math.max(0.4, Math.cos(this.tilt) * reach), z: this.z + z * across, r };
  }

  /** The coat itself, from the snow up. */
  get coat(): Ball[] {
    const { height } = this.tuning;
    const { x, z } = this.right;
    const balls: Ball[] = [];
    for (let y = 0.35; y < height; y += 0.5) {
      const across = Math.sin(this.tilt) * y;
      balls.push({ x: this.x + x * across, y: Math.cos(this.tilt) * y, z: this.z + z * across, r: 0.7 - 0.25 * (y / height) });
    }
    return balls;
  }

  update(dt: number) {
    this.t += dt;
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'entering':
        this.slide(this.progress);
        if (done) this.enter('presenting', CONFIG.boss.present);
        break;
      case 'presenting':
        if (done) {
          this.guarded = true;
          this.cover = 1;
          this.go('retreating', this.anchor(1), this.tuning.speed);
        }
        break;
      case 'hidden':
        if (done) this.beginPeek();
        break;
      case 'peeking':
        this.slide(smooth(this.progress));
        if (done) this.enter('exposed', this.range(this.tuning.exposed));
        break;
      case 'exposed':
        if (!done) break;
        if (this.walkTo === null) this.go('retreating', this.anchor(this.cover), CONFIG.boss.retreatSpeed);
        else {
          const middle = this.middle(this.cover, this.walkTo);
          this.cover = this.walkTo;
          this.paused = this.tuning.pause === 0;
          this.go('walking', this.paused ? this.anchor(this.cover) : middle, this.tuning.speed);
        }
        break;
      case 'snowed':
        this.slide(smooth(clamp(this.t / 0.15)));
        if (done) this.go('retreating', this.anchor(this.cover), CONFIG.boss.retreatSpeed);
        break;
      case 'walking':
        this.slide(this.progress);
        if (!done) break;
        if (this.paused) this.hide();
        else {
          this.paused = true;
          this.enter('pausing', this.tuning.pause);
        }
        break;
      case 'pausing':
        if (this.phase === 2) this.tilt = this.heading * 1.3 * clamp(Math.min(this.t / 0.16, (this.duration - this.t) / 0.22));
        if (done) {
          this.tilt = 0;
          this.go('walking', this.anchor(this.cover), this.tuning.speed);
        }
        break;
      case 'retreating':
        this.slide(smooth(this.progress));
        if (done) this.hide();
        break;
      case 'wobbling':
      case 'splitting':
        this.slide(smooth(clamp(this.t / 0.3)));
        if (done) this.go('retreating', this.anchor(this.cover), CONFIG.boss.retreatSpeed);
        break;
      case 'defeated':
        this.slide(smooth(clamp(this.t / 0.3)));
        break;
    }
  }

  /** Snow from a branch lands on him, or makes him look out from behind his tree. */
  snow(cover: number, side: 1 | -1) {
    this.cover = cover;
    this.side = side;
    this.walkTo = null;
    this.tilt = 0;
    this.from = { x: this.x, z: this.z };
    this.to = this.beside(side);
    this.enter('snowed', CONFIG.snowLoad.stuck);
  }

  lookOut(side: 1 | -1) {
    if (this.state !== 'hidden') return false;
    this.walkTo = null;
    this.side = side;
    this.go('peeking', this.beside(side), 1);
    this.duration = CONFIG.boss.peek;
    return true;
  }

  /** A parcel is certain to reach him: he freezes until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** The parcel lands. Says whether an elf falls out, and whether he was the last. */
  hit(): 'hit' | 'split' | 'defeated' {
    this.guarded = true;
    this.tilt = 0;
    this.stepClear();
    this.left--;
    if (this.left > 0) {
      this.enter('wobbling', CONFIG.boss.wobble);
      return 'hit';
    }
    if (this.phase === CONFIG.boss.phases.length - 1) {
      this.enter('defeated', CONFIG.boss.farewell);
      return 'defeated';
    }
    this.phase++;
    this.left = CONFIG.boss.hits;
    this.enter('splitting', CONFIG.boss.split);
    return 'split';
  }

  private hide() {
    this.guarded = false;
    this.enter('hidden', this.range(CONFIG.boss.hidden));
  }

  private beginPeek() {
    this.walkTo = null;
    const next = [this.cover - 1, this.cover + 1].filter((i) => this.stop.frames[i]);
    if (this.random() < CONFIG.boss.walkChance) {
      this.walkTo = next[Math.floor(this.random() * next.length)];
      this.side = this.walkTo > this.cover ? 1 : -1;
    } else {
      this.side = this.random() < 0.5 ? 1 : -1;
    }
    this.go('peeking', this.beside(this.side), 1);
    this.duration = CONFIG.boss.peek;
  }

  /** Slides out from behind the tree, so the player sees what the parcel did. */
  private stepClear() {
    this.from = { x: this.x, z: this.z };
    this.to = { ...this.from };
    const near = this.stop.frames.map((f, i) => ({ i, d: Math.hypot(f.ax - this.x, f.az - this.z) })).sort((a, b) => a.d - b.d)[0].i;
    this.cover = near;
    const f = this.stop.frames[near];
    const lateral = (this.x - f.ax) * f.rx + (this.z - f.az) * f.rz;
    if (Math.abs(lateral) < CONFIG.boss.clear) this.to = this.beside((Math.sign(lateral) || this.side) as 1 | -1, CONFIG.boss.clear);
  }

  private anchor(i: number) {
    return { x: this.stop.frames[i].ax, z: this.stop.frames[i].az };
  }

  private beside(side: 1 | -1, reach = CONFIG.boss.peekReach) {
    const f = this.stop.frames[this.cover];
    return { x: f.ax + f.rx * side * reach, z: f.az + f.rz * side * reach };
  }

  private middle(a: number, b: number) {
    const p = this.anchor(a);
    const q = this.anchor(b);
    return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
  }

  private go(state: BossState, to: { x: number; z: number }, speed: number) {
    this.from = { x: this.x, z: this.z };
    this.to = to;
    this.enter(state, Math.hypot(to.x - this.x, to.z - this.z) / speed);
  }

  private enter(state: BossState, duration: number) {
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }

  private range([min, max]: number[]) {
    return min + (max - min) * this.random();
  }

  private slide(k: number) {
    this.x = this.from.x + (this.to.x - this.from.x) * k;
    this.z = this.from.z + (this.to.z - this.from.z) * k;
  }
}
