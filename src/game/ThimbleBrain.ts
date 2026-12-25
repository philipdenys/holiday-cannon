import { CONFIG, type ElfKind, type Random } from './config';
import { ahead, type Stop } from './route';

export type ThimbleState =
  | 'entering' // steps out from behind the middle pine
  | 'reading' // looks the courier up in her register; nothing can be hit yet
  | 'hidden'
  | 'shaking' // shakes her tree, so falling labels hide which side she leaves from
  | 'peeking'
  | 'exposed'
  | 'retreating'
  | 'dashing' // to a neighbouring tree
  | 'snowed' // stuck in snow from a branch
  | 'startled' // a parcel is on its way
  | 'reeling' // holds the parcel she just got, unopened
  | 'stepping' // walks into the open, for good
  | 'waiting' // stands there until the player fires
  | 'defeated';

type Point = { x: number; z: number };
type Side = 1 | -1;
/** A hat on a stick, held out by someone from the village. */
export type Hat = Point & { cover: number; side: Side; kind: ElfKind; t: number };

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const KINDS: ElfKind[] = ['pincher', 'skitter', 'wick', 'hatstand', 'stacker'];

/** Thimble, First Sorter. Hides behind the pines, then behind her village's hats, and finally behind nothing at all. */
export class ThimbleBrain {
  state: ThimbleState = 'entering';
  t = 0;
  duration: number = CONFIG.thimble.enter;
  x: number;
  z: number;
  /** 0: alone and fast. 1: the village holds up hats for her. 2: out in the open. */
  phase = 0;
  /** Hits still needed in this phase. */
  left: number = CONFIG.thimble.phases[0].hits;
  cover = 1;
  side: Side = 1;
  hats: Hat[] = [];
  /** Seconds that labels keep falling around `showerAt`. */
  shower = 0;
  showerAt = 1;
  /** Just hit: she cannot be hit again until she has been behind a tree. */
  private guarded = true;
  /** Decided as soon as she hides, so the hats can keep clear of the spot where she comes out. */
  private next: { side: Side; to: number | null; shake: boolean } = { side: 1, to: null, shake: false };
  private hatsShown = false;
  private legs: Point[] = [];
  private from: Point;
  private to: Point;

  constructor(private random: Random, readonly stop: Stop) {
    const f = stop.frames[1];
    this.x = f.ax;
    this.z = f.az;
    this.from = { x: this.x, z: this.z };
    this.to = this.beside(1, 1);
  }

  get tuning() {
    return CONFIG.thimble.phases[this.phase];
  }

  /** Parcels still needed to end the fight. */
  get hitsLeft() {
    if (this.state === 'defeated') return 0;
    return this.left + CONFIG.thimble.phases.slice(this.phase + 1).reduce((sum, p) => sum + p.hits, 0);
  }

  get progress() {
    return this.duration > 0 ? clamp(this.t / this.duration) : 1;
  }

  /** The dead mailbox in the middle of the clearing. She makes her stand beside it. */
  get mailbox() {
    return ahead(this.stop, ...CONFIG.thimble.mailbox);
  }

  /** -1 when moving to the player's left, 1 to the right, 0 when standing. */
  get heading() {
    if (!['entering', 'dashing', 'retreating', 'stepping'].includes(this.state)) return 0;
    const dx = this.x - this.stop.x;
    const dz = this.z - this.stop.z;
    return Math.sign((this.to.x - this.from.x) * -dz + (this.to.z - this.from.z) * dx);
  }

  get hittable() {
    return !this.guarded && ['peeking', 'exposed', 'retreating', 'dashing', 'snowed', 'waiting'].includes(this.state);
  }

  /** Head first: that is where a parcel is aimed. */
  get body() {
    const { x, z } = this;
    return CONFIG.thimble.body.map(([y, r]) => ({ x, y, z, r }));
  }

  /** What a parcel must hit, or null when she is out of reach. */
  get weakPoint() {
    return this.hittable ? this.body[0] : null;
  }

  update(dt: number) {
    this.t += dt;
    this.shower = Math.max(0, this.shower - dt);
    for (const h of this.hats) h.t += dt;
    this.hats = this.hats.filter((h) => h.t < CONFIG.thimble.hat.up);
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'entering':
        this.slide(smooth(this.progress));
        if (done) this.enter('reading', CONFIG.thimble.read);
        break;
      case 'reading':
        if (!done) break;
        this.go('retreating', this.anchor(this.cover), CONFIG.thimble.retreatSpeed);
        break;
      case 'hidden':
        if (!this.next.shake) this.raiseHats();
        if (!done) break;
        if (this.next.shake) {
          this.enter('shaking', CONFIG.thimble.shake);
          this.shower = CONFIG.thimble.shower;
          this.showerAt = this.cover;
        } else this.comeOut();
        break;
      case 'shaking':
        this.raiseHats();
        if (done) this.comeOut();
        break;
      case 'peeking':
        this.slide(smooth(this.progress));
        if (done) this.enter('exposed', this.range(this.tuning.exposed));
        break;
      case 'exposed':
        if (done) this.go('retreating', this.anchor(this.cover), CONFIG.thimble.retreatSpeed);
        break;
      case 'snowed':
        this.slide(smooth(clamp(this.t / 0.15)));
        if (done) this.go('retreating', this.anchor(this.cover), CONFIG.thimble.retreatSpeed);
        break;
      case 'dashing':
      case 'retreating':
        this.slide(this.state === 'dashing' ? this.progress : smooth(this.progress));
        if (done) this.hide();
        break;
      case 'reeling':
        this.slide(smooth(clamp(this.t / 0.25)));
        if (!done) break;
        if (this.phase < CONFIG.thimble.phases.length - 1) this.go('retreating', this.anchor(this.cover), CONFIG.thimble.retreatSpeed);
        else this.stepOut();
        break;
      case 'stepping':
        this.slide(this.progress);
        if (!done) break;
        if (this.legs.length) this.go('stepping', this.legs.shift()!, CONFIG.thimble.stepSpeed);
        else {
          this.guarded = false;
          // No clock and no way out: only a parcel ends this.
          this.enter('waiting', Infinity);
        }
        break;
    }
  }

  /** A parcel is certain to reach her: she stands still until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** Straight to her last stand, to look at the twist without a fight. */
  giveUp() {
    this.phase = CONFIG.thimble.phases.length - 1;
    this.left = this.tuning.hits;
    Object.assign(this, ahead(this.stop, ...CONFIG.thimble.stand));
    this.guarded = false;
    this.enter('waiting', Infinity);
  }

  /** The parcel lands. Says whether that ends a phase, or the fight. */
  hit(): 'hit' | 'phase' | 'defeated' {
    this.guarded = true;
    this.hats = [];
    if (--this.left > 0) {
      this.stepClear();
      this.enter('reeling', CONFIG.thimble.reel);
      return 'hit';
    }
    if (this.phase === CONFIG.thimble.phases.length - 1) {
      this.enter('defeated', CONFIG.thimble.farewell);
      return 'defeated';
    }
    this.stepClear();
    this.phase++;
    this.left = this.tuning.hits;
    this.enter('reeling', CONFIG.thimble.regroup);
    return 'phase';
  }

  /** The parcel hit a hat on a stick, which is gone. False when it had been pulled in already. */
  dropHat(hat: Hat) {
    const i = this.hats.indexOf(hat);
    if (i >= 0) this.hats.splice(i, 1);
    return i >= 0;
  }

  /** Snow from a branch lands on her, or makes her look out from behind her tree. */
  snow(cover: number, side: Side) {
    this.cover = cover;
    this.side = side;
    this.from = { x: this.x, z: this.z };
    this.to = this.beside(cover, side);
    this.enter('snowed', CONFIG.snowLoad.stuck);
  }

  lookOut(side: Side) {
    if (this.state !== 'hidden') return false;
    this.next = { side, to: null, shake: false };
    this.comeOut();
    return true;
  }

  private hide() {
    // The fight opens with her signature move, so nobody misses it.
    const first = this.state === 'retreating' && this.guarded && this.left === CONFIG.thimble.phases[0].hits && this.phase === 0;
    this.guarded = false;
    this.hatsShown = false;
    // The last ones are pulled in, to make room for the next.
    for (const h of this.hats) h.t = Math.max(h.t, CONFIG.thimble.hat.up - 0.15);
    const to = this.random() < this.tuning.dash || first ? this.neighbour() : null;
    const side: Side = to === null ? (this.random() < 0.5 ? 1 : -1) : to > this.cover ? 1 : -1;
    this.next = { side, to, shake: first || this.random() < this.tuning.shake };
    this.enter('hidden', this.range(CONFIG.thimble.hidden));
  }

  private neighbour() {
    const near = [this.cover - 1, this.cover + 1].filter((i) => this.stop.frames[i]);
    return near[Math.floor(this.random() * near.length)];
  }

  private comeOut() {
    const { side, to } = this.next;
    this.side = side;
    if (to === null) {
      this.go('peeking', this.beside(this.cover, side), 1);
      this.duration = CONFIG.thimble.peek;
    } else {
      this.cover = to;
      this.go('dashing', this.anchor(to), this.tuning.speed);
    }
  }

  /** Just before she comes out, hats go up everywhere she is not. */
  private raiseHats() {
    const { count } = this.tuning;
    const { lead, reach, apart } = CONFIG.thimble.hat;
    if (this.hatsShown || !count || this.duration - this.t > lead) return;
    this.hatsShown = true;
    const taken = [this.beside(this.cover, this.next.side)];
    const spots = this.stop.frames.flatMap((_, cover) => ([-1, 1] as const).map((side) => ({ cover, side, ...this.beside(cover, side, reach) })));
    const kinds = [...KINDS];
    const pick = <T>(from: T[]) => from.splice(Math.floor(this.random() * from.length), 1)[0];
    while (this.hats.length < count && spots.length) {
      const spot = pick(spots);
      if (taken.some((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < apart)) continue;
      taken.push(spot);
      this.hats.push({ ...spot, kind: pick(kinds), t: 0 });
    }
  }

  /** Past the branches first, and then to the mailbox. */
  private stepOut() {
    const { rx, rz } = this.stop.frames[this.cover];
    const { x, z } = this;
    const forward = CONFIG.hideDepth + 3.6;
    this.legs = [ahead(this.stop, ...CONFIG.thimble.stand)];
    // (-rz, rx) points back towards the player.
    this.go('stepping', { x: x - rz * forward, z: z + rx * forward }, CONFIG.thimble.stepSpeed);
  }

  /** Out from behind the tree, so the player sees what the parcel did. */
  private stepClear() {
    this.cover = this.stop.frames.map((f, i) => ({ i, d: Math.hypot(f.ax - this.x, f.az - this.z) })).sort((a, b) => a.d - b.d)[0].i;
    const f = this.stop.frames[this.cover];
    const lateral = (this.x - f.ax) * f.rx + (this.z - f.az) * f.rz;
    this.side = (Math.sign(lateral) || this.side) as Side;
    this.from = { x: this.x, z: this.z };
    this.to = Math.abs(lateral) < this.reach ? this.beside(this.cover, this.side) : { ...this.from };
  }

  private get reach() {
    return this.stop.reach ?? CONFIG.elf.peekReach;
  }

  private anchor(i: number) {
    return { x: this.stop.frames[i].ax, z: this.stop.frames[i].az };
  }

  private beside(cover: number, side: Side, reach = this.reach) {
    const f = this.stop.frames[cover];
    return { x: f.ax + f.rx * side * reach, z: f.az + f.rz * side * reach };
  }

  private go(state: ThimbleState, to: Point, speed: number) {
    this.from = { x: this.x, z: this.z };
    this.to = to;
    this.enter(state, Math.hypot(to.x - this.x, to.z - this.z) / speed);
  }

  private enter(state: ThimbleState, duration: number) {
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
