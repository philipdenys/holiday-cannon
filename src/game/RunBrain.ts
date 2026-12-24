import { CONFIG, type Random } from './config';

export type RunState =
  | 'entering' // bursts out of a snowbank and catches up
  | 'hailing' // the captain has something to say
  | 'bracing' // "Brace!" Everyone is down
  | 'salvo' // the crew pops up, one after the other
  | 'breaking' // nobody left to send up: the plan changes
  | 'steering' // the captain alone at the tiller
  | 'coasting' // beaten, on the way to a clear stretch of road
  | 'sinking'; // goes down with the ship, one foot deep

export type SailorState = 'down' | 'up' | 'startled' | 'hit' | 'gone';
export type Sailor = { x: number; state: SailorState; t: number; /** 0 behind the cargo, 1 in full view. */ rise: number };
type Ball = { x: number; y: number; z: number; r: number };
/** What a parcel can hit: a crew member by number, or the captain. */
export type Weak = Ball & { who: number | 'captain' };

const toward = (v: number, goal: number, step: number) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));

/** The Label Run: Captain Brindle's sledge races Tove's down the hill, with rows of trees rushing by in between.
 *  Both sledges stay put and the world goes past to the left, towards -x. Knows nothing about rendering. */
export class RunBrain {
  state: RunState = 'entering';
  t = 0;
  phase = 0;
  /** Hits still needed in this phase. */
  left: number = CONFIG.run.phases[0].hits;
  /** Middle of the sledge, along the road. */
  x: number = CONFIG.run.enterFrom;
  /** Units per second at which the world goes by, and how far it has gone. */
  speed: number = CONFIG.run.speed;
  distance = 0;
  readonly crew: Sailor[] = CONFIG.run.slots.map((x) => ({ x, state: 'down', t: 0, rise: 0 }));
  /** How far the captain stands up from behind the stern, 0 to 1. */
  captain = 1;
  captainStartled = false;
  /** Trees beside the road, from left to right. */
  trees: { x: number; z: number }[] = [];
  /** Units the sledge still slides before it runs into the last drift. */
  runway = 0;
  private guard = 0;
  /** Seconds she keeps her head down after a parcel that came too early. */
  private dodge = 0;
  private order: number[] = [];
  private wait = 0;
  private inRow = 0;

  constructor(private random: Random) {
    for (let x = -4; x < CONFIG.run.edge; x += CONFIG.run.phases[0].gap) this.trees.push({ x, z: CONFIG.run.treeLine });
  }

  get tuning() {
    return CONFIG.run.phases[this.phase];
  }

  get beaten() {
    return this.state === 'coasting' || this.state === 'sinking';
  }

  get hitsLeft() {
    return this.beaten ? 0 : this.left + CONFIG.run.phases.slice(this.phase + 1).reduce((sum, p) => sum + p.hits, 0);
  }

  /** The farewell has been said and everything lies still. */
  get over() {
    return this.state === 'sinking' && this.t > CONFIG.run.farewell;
  }

  /** Everything a parcel can hit right now. */
  get weakPoints(): Weak[] {
    const { z, headHeight: y, headRadius: r, stern, crouch } = CONFIG.run;
    if (this.phase === 2) {
      const open = this.state === 'steering' && !this.captainStartled && this.guard === 0 && this.captain > 0.6;
      return open ? [{ x: this.x + stern, y: y - (1 - this.captain) * crouch, z, r, who: 'captain' }] : [];
    }
    if (this.state !== 'salvo') return [];
    return this.crew.flatMap((s, who) => (s.state === 'up' && s.rise > 0.55 ? [{ x: this.x + s.x, y: y - (1 - s.rise) * crouch, z, r, who }] : []));
  }

  /** The captain's head while it cannot be hit yet: she sees the parcel coming. */
  get dodger(): Ball | null {
    if (this.phase === 2 || this.beaten || this.captain < 0.6) return null;
    const { stern, headHeight: y, z, headRadius: r } = CONFIG.run;
    return { x: this.x + stern, y, z, r };
  }

  duck() {
    this.dodge = 0.7;
  }

  /** Hull and cargo, which stop a parcel. */
  get hull(): Ball[] {
    const { z, length } = CONFIG.run;
    return Array.from({ length: 9 }, (_, i) => ({ x: this.x + (i / 8 - 0.5) * (length - 1.2), y: 0.95, z, r: 0.72 }));
  }

  update(dt: number) {
    this.t += dt;
    this.scroll(dt);
    this.moveCrew(dt);
    const { enter, hail, brace, breaking, enterFrom } = CONFIG.run;
    if (this.state !== 'entering' && !this.beaten) this.x += (Math.sin(this.distance * 0.07) * 1.1 - this.x) * Math.min(1, dt * 1.5);
    switch (this.state) {
      case 'entering': {
        const k = Math.min(1, this.t / enter);
        this.x = enterFrom * (1 - k) ** 2;
        if (k === 1) this.enter('hailing');
        break;
      }
      case 'hailing':
        if (this.t >= hail) this.enter('bracing');
        break;
      case 'bracing':
        if (this.t >= brace) this.beginSalvo();
        break;
      case 'salvo':
        this.wait -= dt;
        if (this.order.length && this.wait <= 0) this.sendUp();
        if (!this.order.length && this.crew.every((s) => s.state === 'gone' || (s.state === 'down' && s.rise === 0))) this.enter('bracing');
        break;
      case 'breaking':
        if (this.t < breaking) break;
        this.enter(this.phase === 2 ? 'steering' : 'bracing');
        break;
      case 'steering':
        this.guard = Math.max(0, this.guard - dt);
        break;
      case 'coasting':
        if (this.clearView()) {
          this.enter('sinking');
          this.runway = (this.speed * CONFIG.run.stopTime) / 2;
        }
        break;
      case 'sinking':
        this.speed = CONFIG.run.speed * Math.max(0, 1 - this.t / CONFIG.run.stopTime);
        this.runway = Math.max(0, this.runway - this.speed * dt);
        break;
    }
    this.dodge = Math.max(0, this.dodge - dt);
    const ducked = (this.phase === 2 && this.guard > 0 && !this.captainStartled) || (this.dodge > 0 && this.phase < 2);
    this.captain = toward(this.captain, ducked || this.state === 'bracing' ? 0 : 1, dt / 0.3);
  }

  /** A parcel is certain to reach this one: he freezes until it lands. */
  startle(who: Weak['who']) {
    if (who === 'captain') this.captainStartled = true;
    else this.set(this.crew[who], 'startled');
  }

  /** The parcel lands. `overboard`: he tumbles off the sledge. `beaten`: that was the captain's last. */
  hit(who: Weak['who']): 'hit' | 'overboard' | 'beaten' {
    this.left--;
    const { hits } = CONFIG.run.phases[this.phase];
    if (who === 'captain') {
      this.captainStartled = false;
      this.guard = CONFIG.run.guard;
      if (this.left > 0) return 'hit';
      this.enter('coasting');
      return 'beaten';
    }
    const overboard = hits === this.crew.length && this.phase === 1;
    this.set(this.crew[who], overboard ? 'gone' : 'hit');
    if (this.left === 0) {
      this.order = [];
      for (const s of this.crew) if (s.state === 'up') this.set(s, 'down');
      this.phase++;
      this.left = CONFIG.run.phases[this.phase].hits;
      this.enter('breaking');
    }
    return overboard ? 'overboard' : 'hit';
  }

  private beginSalvo() {
    this.enter('salvo');
    this.wait = 0;
    if (this.phase === 0) {
      this.order = [...CONFIG.run.firstOrder];
      return;
    }
    // A new order every time.
    const able = this.crew.map((_, i) => i).filter((i) => this.crew[i].state !== 'gone');
    for (let i = able.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [able[i], able[j]] = [able[j], able[i]];
    }
    this.order = able;
  }

  private sendUp() {
    const next = this.crew[this.order[0]];
    if (next.state === 'gone') return void this.order.shift();
    if (next.state !== 'down' || next.rise > 0) return;
    this.order.shift();
    this.set(next, 'up');
    this.wait = this.tuning.every;
  }

  private moveCrew(dt: number) {
    for (const s of this.crew) {
      s.t += dt;
      if (s.state === 'up' && s.t >= this.tuning.up) this.set(s, 'down');
      if (s.state === 'hit' && s.t >= CONFIG.run.delight) this.set(s, 'down');
      s.rise = toward(s.rise, s.state === 'down' || s.state === 'gone' ? 0 : 1, dt / CONFIG.run.popTime);
    }
  }

  /** The road goes by; new trees join at the right-hand edge. */
  private scroll(dt: number) {
    const { edge, treeLine, spacing } = CONFIG.run;
    const dx = this.speed * dt;
    this.distance += dx;
    for (const t of this.trees) t.x -= dx;
    this.trees = this.trees.filter((t) => t.x > -edge);
    if (this.beaten) {
      // Nobody plants trees across her last moment.
      this.trees = this.trees.filter((t) => t.x < CONFIG.run.outOfSight);
      return;
    }
    let last = this.trees.at(-1)?.x ?? edge - this.tuning.gap;
    while (last < edge) {
      this.inRow = (this.inRow + 1) % this.tuning.row;
      last += this.inRow === 0 ? this.tuning.gap : spacing;
      this.trees.push({ x: last, z: treeLine });
    }
  }

  private clearView() {
    return this.trees.every((t) => t.x < -CONFIG.run.outOfSight + (this.speed * CONFIG.run.stopTime) / 2);
  }

  private enter(state: RunState) {
    this.state = state;
    this.t = 0;
  }

  private set(s: Sailor, state: SailorState) {
    s.state = state;
    s.t = 0;
  }
}
