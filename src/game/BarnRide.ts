import { CONFIG, type Random } from './config';
import { CritterBrain } from './CritterBrain';
import { ElfBrain, type Nook } from './ElfBrain';
import type { Pose, Stop } from './route';
import type { Difficulty } from './Settings';

const { barn } = CONFIG;
const mix = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, Math.max(0, k));

/** World position in the barn: `x` right of the track, `d` along it from where the ride begins. */
export const inBarn = (x: number, d: number) => ({ x, z: barn.end.z + CONFIG.barn.length - d });

/** Sledge speed at every moment, as [time, units per second]. Straight lines in between. */
const speedAt = (t: number) => {
  const i = Math.max(1, barn.speed.findIndex(([at]) => t <= at));
  const [t0, v0] = barn.speed[i - 1];
  const [t1, v1] = barn.speed[i];
  return mix(v0, v1, (t - t0) / (t1 - t0));
};

/** How far the sledge has come. */
export function travelled(t: number) {
  let d = 0;
  for (let i = 1; i < barn.speed.length; i++) {
    const [t0] = barn.speed[i - 1];
    const [t1] = barn.speed[i];
    if (t <= t0) break;
    const to = Math.min(t, t1);
    // The area under a straight line.
    d += ((speedAt(t0 + 1e-9) + speedAt(to)) / 2) * (to - t0);
  }
  return d;
}

/** He looks straight down the track; the three hiding places of a normal stop do not exist here. */
function stopAt(x: number, d: number): Stop {
  const at = inBarn(x, d);
  const frame = { ax: at.x, az: at.z, rx: 1, rz: 0 };
  return { x: 0, z: at.z + 8, yaw: 0, up: 0, tilt: 0, trees: [at, at, at], frames: [frame, frame, frame] };
}

/** A raccoon jumps off a beam, looks up at the sledge and waddles out of the way. */
class BeamRaccoon extends CritterBrain {
  constructor() {
    const { from, to, d } = barn.raccoon;
    const [a, b] = [inBarn(from, d), inBarn(to, d)];
    const frames = [a, b].map(({ x, z }) => ({ ax: x, az: z, rx: Math.sign(to - from), rz: 0 }));
    super('raccoon', { x: 0, z: a.z + 8, yaw: 0, up: 0, tilt: 0, trees: [a, b], frames }, 0, 1);
  }

  get y() {
    if (this.state === 'waiting') return barn.raccoon.height;
    return this.state === 'peeking' ? barn.raccoon.height * (1 - Math.min(1, this.t / 0.42) ** 2) : 0;
  }
}

/** The way through the old sorting barn: when the doors open and who pops up where. Nothing in here can be lost. */
export class BarnRide {
  t = 0;
  private due = [...barn.elves];
  private raccoonDue = true;

  constructor(private random: Random, private difficulty?: Difficulty) {}

  get pose(): Pose {
    const d = Math.min(barn.length, travelled(this.t));
    return { ...inBarn(0, d), yaw: 0, stop: 0, gliding: true, leaving: false, progress: this.t / barn.wave.duration!, left: Math.max(0, barn.wave.duration! - this.t) };
  }

  /** 0 shut, 1 wide open. */
  get doors() {
    const open = (at: number) => Math.min(1, Math.max(0, (this.t - at) / barn.doorTime));
    return { front: open(barn.frontDoors), back: open(barn.backDoors) };
  }

  /** Under the roof, where no snow falls. */
  get inside() {
    const d = travelled(this.t);
    return d > barn.front - 1.2 && d < barn.back - 1;
  }

  /** Moves on, and returns whoever gets ready to show himself. */
  update(dt: number): { elves: ElfBrain[]; raccoon: CritterBrain | null } {
    this.t += dt;
    const { warning } = barn;
    const elves: ElfBrain[] = [];
    while (this.due.length && this.t >= this.due[0].at - warning) elves.push(this.elf(this.due.shift()!));
    const raccoon = this.raccoonDue && this.t >= barn.raccoon.at - CONFIG.critter.warning;
    if (raccoon) this.raccoonDue = false;
    return { elves, raccoon: raccoon ? new BeamRaccoon() : null };
  }

  private elf({ x, d, up, place, kind }: (typeof barn.elves)[number]) {
    const { floor, loft } = barn;
    const side = Math.sign(x);
    const show = { ...inBarn(x, d), y: place === 'loft' ? loft : floor };
    // In the loft he comes from behind the hay at the back; below he straightens up.
    const hide = place === 'loft' ? { ...inBarn(x + side * 1.7, d + 0.3), y: loft } : { ...show, y: CONFIG.crates.crouch };
    const nook: Nook = { hide, show, land: inBarn(side * 2.1, d - 1.9), wait: barn.warning, up };
    return new ElfBrain(this.random, stopAt(x, d), { kind, nook, difficulty: this.difficulty });
  }
}
