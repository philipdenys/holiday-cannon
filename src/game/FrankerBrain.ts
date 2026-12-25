import { CONFIG, type Random } from './config';
import { ahead, type Stop } from './route';

export type FrankerState =
  | 'entering' // the yard goes dark and the lights spell it out
  | 'idle'
  | 'raising' // all the stamp arms go up
  | 'stamping' // they fall one after the other, and somewhere behind them a hatch opens
  | 'open'
  | 'startled' // a parcel is on its way
  | 'jamming' // the hatch chokes on its parcel
  | 'breaking' // a phase ends
  | 'empty' // nothing left to load, until Button gives up the parcel he kept
  | 'opening' // the blind goes up, slowly
  | 'waiting' // Hobb stands there until the player fires
  | 'defeated';

type Spot = { x: number; y: number };
const F = CONFIG.franker;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** One of the Franks who march past the machine in a queue. All he does is walk, and stand in the way. */
export class Porter {
  readonly state = 'marching';
  readonly open = false;
  readonly jams = false;
  readonly side = 1;
  readonly heading = 1;
  readonly progress = 0;
  t = 0;
  x = 0;
  z = 0;
  steps = 0;
  beat = 0;

  constructor(private stop: Stop, public along: number) {
    this.update(0);
  }

  update(dt: number) {
    this.t += dt;
    this.along += CONFIG.frank.speed * dt;
    this.steps = Math.floor(this.t / CONFIG.frank.beat);
    this.beat = (this.t / CONFIG.frank.beat) % 1;
    Object.assign(this, ahead(this.stop, this.along, F.queue.ahead));
  }
}

/** Hobb, locked inside the Great Franker. Places on the machine are given as seen from the sledge: right of its middle, and up. */
export class FrankerBrain {
  state: FrankerState = 'entering';
  t = 0;
  duration: number = F.enter;
  /** 0: hatches open behind the arms. 1: several rattle, and an elf points out the real one. 2: only Hobb is left. */
  phase = 0;
  /** Hits still needed in this phase. */
  left: number = F.phases[0].hits;
  /** The hatch that opens next, or is open now. */
  next = F.first;
  /** Hatches with a parcel in the works. They stay that way. */
  readonly jammed: number[] = [];
  /** Hatches that rattle before the arms fall. Only one of them will open. */
  rattling: number[] = [];
  /** Which way the arms fall: 1 is from left to right. */
  direction: 1 | -1 = 1;
  /** Seconds since the arms began to fall, or null once they are back in place. */
  sweep: number | null = null;
  porters: Porter[] = [];

  constructor(private random: Random, readonly stop: Stop) {}

  get tuning() {
    return F.phases[this.phase];
  }

  get hitsLeft() {
    if (this.state === 'defeated') return 0;
    return this.left + F.phases.slice(this.phase + 1).reduce((sum, p) => sum + p.hits, 0);
  }

  get progress() {
    return this.duration > 0 ? clamp(this.t / this.duration) : 1;
  }

  /** How much of the sign is lit. */
  get lit() {
    if (this.state === 'defeated') return clamp(1 - (this.t - F.dying.from) / F.dying.time);
    return this.state === 'entering' ? clamp((this.t - F.lights.from) / F.lights.time) : 1;
  }

  /** How dark the yard is. */
  get dark() {
    return this.state === 'entering' ? clamp(this.t / 0.4) * clamp((this.duration - this.t) / 0.7) : 0;
  }

  /** The elf who points at the hatch that opens next. */
  get caller(): number | null {
    return this.phase === 1 && ['raising', 'stamping', 'open'].includes(this.state) ? this.next : null;
  }

  /** How far the blind over Hobb's window has gone up. */
  get blind() {
    if (this.state === 'opening') return this.progress;
    const seen = this.state === 'waiting' || this.state === 'defeated' || (this.state === 'startled' && this.phase === 2);
    return seen ? 1 : 0;
  }

  /** Where arm `i` is: 1 is straight up, 0 is down on the table. */
  arm(i: number) {
    if (this.state === 'raising') return F.rest + (1 - F.rest) * clamp(this.t / 0.35);
    if (this.state === 'defeated') return F.rest * clamp(1 - (this.t - F.dying.from));
    if (this.sweep === null) return F.rest;
    const since = this.sweep - this.passes(F.arms[i]);
    if (since < 0) return 1;
    return since < F.fall ? 1 - (since / F.fall) ** 2 : F.rest * clamp((since - F.fall - 0.3) / 0.7);
  }

  get hittable() {
    return this.state === 'open' || this.state === 'waiting' || (this.state === 'opening' && this.progress > F.seen);
  }

  /** What a parcel must hit, or null when everything is shut. */
  get weakPoint(): (Spot & { r: number }) | null {
    if (!this.hittable) return null;
    return this.phase === 2 ? { ...F.window, r: F.window.radius } : { ...F.hatches[this.next], r: F.hatch.radius };
  }

  /** A place on the front of the machine, in the world. */
  at({ x, y }: Spot, out = 0) {
    return { ...ahead(this.stop, x, F.ahead - out), y };
  }

  update(dt: number) {
    this.t += dt;
    if (this.sweep !== null) {
      this.sweep += dt;
      if (this.sweep > F.sweep + F.fall + 1) this.sweep = null;
    }
    this.march(dt);
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'entering':
      case 'idle':
        if (done) this.raise();
        break;
      case 'raising':
        if (!done) break;
        this.sweep = 0;
        this.enter('stamping', this.passes(F.hatches[this.next].x) + F.fall);
        break;
      case 'stamping':
        if (!done) break;
        this.rattling = [];
        this.enter('open', this.tuning.open);
        break;
      case 'open':
      case 'jamming':
        if (done) this.rest();
        break;
      case 'breaking':
        if (!done) break;
        if (this.phase === 2) this.enter('empty', F.empty);
        else this.rest();
        break;
      case 'empty':
        if (done) this.enter('opening', F.opening);
        break;
      case 'opening':
        if (done) this.enter('waiting', Infinity);
        break;
    }
  }

  /** Nothing moves in it any more. */
  get spent() {
    return this.state === 'defeated' && this.t >= F.farewell;
  }

  /** How it stands there afterwards: every hatch jammed, and nobody left to give orders. */
  spend() {
    while (this.free.length) this.jammed.push(this.free[0]);
    this.phase = 2;
    this.left = 0;
    this.enter('defeated', F.farewell);
    this.t = F.farewell;
  }

  /** A parcel is certain to land: nothing closes any more. */
  startle() {
    this.enter('startled', 1);
  }

  /** The parcel lands. Says whether that ends a phase, or the fight. */
  hit(): 'hit' | 'phase' | 'defeated' {
    this.left--;
    if (this.phase === 2) {
      this.enter('defeated', F.farewell);
      return 'defeated';
    }
    this.jammed.push(this.next);
    if (this.left > 0) {
      this.enter('jamming', F.jamming);
      return 'hit';
    }
    this.phase++;
    this.left = this.tuning.hits;
    if (this.phase === 1) for (let i = 0; i < F.queue.count; i++) this.porters.push(new Porter(this.stop, -F.queue.edge - i * F.queue.apart));
    this.enter('breaking', F.breaking);
    return 'phase';
  }

  private get free() {
    return F.hatches.map((_, i) => i).filter((i) => !this.jammed.includes(i));
  }

  private rest() {
    const [min, max] = F.idle;
    this.enter('idle', min + (max - min) * this.random());
  }

  private raise() {
    const fresh = this.jammed.length === 0 && this.next === F.first && this.state === 'entering';
    if (!fresh) this.next = this.pick(this.free.filter((i) => i !== this.next || this.free.length === 1));
    this.direction = fresh || this.random() < 0.5 ? 1 : -1;
    const others = this.free.filter((i) => i !== this.next);
    this.rattling = [this.next];
    while (this.rattling.length <= this.tuning.bluffs && others.length) this.rattling.push(others.splice(Math.floor(this.random() * others.length), 1)[0]);
    this.enter('raising', this.tuning.raise);
  }

  private pick(from: number[]) {
    return from[Math.floor(this.random() * from.length)];
  }

  /** When the falling arms get to `x`, in seconds after the first. */
  private passes(x: number) {
    return ((this.direction * x + F.half) / (2 * F.half)) * F.sweep;
  }

  /** Round and round behind the depot, for as long as Hobb still gives orders. */
  private march(dt: number) {
    const { edge, apart, count } = F.queue;
    for (const p of this.porters) {
      p.update(dt);
      if (this.phase === 1 && p.along > edge) p.along -= Math.max(2 * edge, count * apart);
    }
    this.porters = this.porters.filter((p) => p.along <= edge);
  }

  private enter(state: FrankerState, duration: number) {
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }
}
