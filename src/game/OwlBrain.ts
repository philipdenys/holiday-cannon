import { CONFIG, type Random } from './config';
import { CritterBrain } from './CritterBrain';
import type { Stop } from './route';
import type { SnowLoad } from './SnowLoad';

const O = CONFIG.critter.owl;
/** Feet above the middle of the snow, where the branch is once it has sprung back. */
const PERCH = 0.2;

/** Comes down on a branch full of snow, looks about and leaves. The snow falls: that is up to the game. */
export class OwlBrain extends CritterBrain {
  /** The game has let the snow fall. */
  shaken = false;
  private height = 0;
  private a = { x: 0, y: 0, z: 0 };
  private b = { x: 0, y: 0, z: 0 };

  constructor(stop: Stop, readonly load: SnowLoad) {
    super('owl', stop, load.cover, load.cover);
    this.b = this.branch;
    this.a = this.sky;
    this.fly(0);
  }

  /** Null when no branch here has snow on it. */
  static land(stop: Stop, loads: SnowLoad[], random: Random) {
    const ready = loads.filter((l) => l.stop === stop && l.ready);
    return ready.length ? new OwlBrain(stop, ready[Math.floor(random() * ready.length)]) : null;
  }

  override get y() {
    return this.height;
  }

  get flying() {
    return this.state === 'landing' || this.state === 'fleeing';
  }

  override update(dt: number) {
    this.t += dt;
    const done = this.t >= this.duration;
    const k = this.progress;
    if (this.state === 'landing') this.fly(k * (2 - k));
    if (this.state === 'fleeing') this.fly(k * k);
    if (!done) return;
    if (this.state === 'waiting') this.enter('landing', O.land);
    else if (this.state === 'landing') this.enter('perched', O.perch);
    else if (this.state === 'perched' || this.state === 'reacting') this.flee();
    else if (this.state === 'fleeing') this.enter('gone', 0);
  }

  /** Puffs up, looks all the way round, and goes. */
  override hit() {
    this.enter('reacting', 0.9);
  }

  override flee() {
    if (this.state === 'fleeing' || this.state === 'gone') return;
    if (this.state === 'waiting') return this.enter('gone', 0);
    this.a = { x: this.x, y: this.height, z: this.z };
    this.b = this.sky;
    this.enter('fleeing', O.leave);
  }

  private get branch() {
    const { x, y, z } = this.load.position;
    return { x, y: y + PERCH, z };
  }

  /** High up on the outside of the branch, so it never flies through a tree. */
  private get sky() {
    const { x, y, z } = this.branch;
    const { rx, rz } = this.stop.frames[this.cover];
    const out = O.from.out * this.load.side;
    return { x: x + rx * out, y: y + O.from.up, z: z + rz * out };
  }

  private fly(k: number) {
    const { a, b } = this;
    this.x = a.x + (b.x - a.x) * k;
    this.height = a.y + (b.y - a.y) * k;
    this.z = a.z + (b.z - a.z) * k;
  }
}
