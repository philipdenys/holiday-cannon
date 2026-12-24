import { CONFIG, type Region } from './config';

type Point = { x: number; z: number };
/** Hiding spot (a) behind a tree as seen from the stop, and the player's right (r) there. */
type Frame = { ax: number; az: number; rx: number; rz: number };
export type Stop = { x: number; z: number; yaw: number; trees: Point[]; frames: Frame[]; /** Middle of the crates in front of each tree, if any. */ crates?: (Point | null)[] };
export type Pose = {
  x: number;
  z: number;
  yaw: number;
  /** Stop the sledge is at, or is gliding towards. */
  stop: number;
  gliding: boolean;
  /** Gliding away at the end of the wave. */
  leaving: boolean;
  /** Progress through this stop or glide, 0 to 1. */
  progress: number;
  /** Seconds until this stop or glide ends. */
  left: number;
};

/** World position a number of units right of and ahead of a pose. */
export function ahead(from: Point & { yaw: number }, right: number, forward: number): Point {
  const sin = Math.sin(from.yaw);
  const cos = Math.cos(from.yaw);
  return { x: from.x + cos * right - sin * forward, z: from.z - sin * right - cos * forward };
}

function frame(tree: Point, eye: Point): Frame {
  const dx = tree.x - eye.x;
  const dz = tree.z - eye.z;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  return { ax: tree.x + ux * CONFIG.hideDepth, az: tree.z + uz * CONFIG.hideDepth, rx: -uz, rz: ux };
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Run = { from: Point; to: Point; cover: number; time: number };

/** The way the sledge takes through one region, and where elves can run along it. */
export class Route {
  readonly stops: Stop[];

  constructor(readonly region: Region) {
    this.stops = region.stops.map((s, i) => {
      const trees = s.trees.map(([right, forward]) => ahead(s, right, forward));
      const frames = trees.map((t) => frame(t, s));
      const { front } = CONFIG.crates;
      // (-rz, rx) points back towards the player.
      const crates = trees.map((t, c) => (region.crates?.[i].includes(c) ? { x: t.x - frames[c].rz * front, z: t.z + frames[c].rx * front } : null));
      return { x: s.x, z: s.z, yaw: s.yaw, trees, frames, crates };
    });
  }

  /** Where the sledge is after `t` seconds of a wave. */
  poseAt(t: number): Pose {
    let start = 0;
    for (let i = 0; i < this.stops.length; i++) {
      const { time } = this.region.stops[i];
      if (t < start + time) {
        const { x, z, yaw } = this.stops[i];
        return { x, z, yaw, stop: i, gliding: false, leaving: false, progress: (t - start) / time, left: start + time - t };
      }
      start += time;
      const last = i === this.stops.length - 1;
      const length = last ? CONFIG.exit.time : CONFIG.glide.time;
      if (t < start + length || last) return this.glidePose(i, Math.min(1, (t - start) / length), length);
      start += length;
    }
    throw new Error('The route needs at least one stop');
  }

  private glidePose(from: number, progress: number, length: number): Pose {
    const { bend } = this.region;
    const a = this.stops[from];
    const leaving = from === this.stops.length - 1;
    const { right, forward, turn } = CONFIG.exit;
    const b = leaving ? { ...ahead(a, right * bend, forward), yaw: a.yaw + turn * bend } : this.stops[from + 1];
    // The track leaves a stop straight ahead, then bends.
    const via = leaving ? ahead(a, bend, 4) : ahead(a, 4 * bend, 5);
    // The exit only speeds up; it is cut off before the sledge slows down again.
    const k = leaving ? progress * progress : progress * progress * (3 - 2 * progress);
    const curve = (p: number, q: number, r: number) => mix(mix(p, q, k), mix(q, r, k), k);
    return {
      x: curve(a.x, via.x, b.x),
      z: curve(a.z, via.z, b.z),
      yaw: mix(a.yaw, b.yaw, k),
      stop: leaving ? from : from + 1,
      gliding: true,
      leaving,
      progress,
      left: (1 - progress) * length,
    };
  }

  /** Tree on the inside of the bend, and the one on the outside, where runners arrive. */
  private edges(stop: number) {
    const last = this.stops[stop].frames.length - 1;
    return this.region.bend > 0 ? { inner: last, outer: 0 } : { inner: 0, outer: last };
  }

  private run(fromStop: number, toStop: number, time: number): Run {
    const from = this.stops[fromStop].frames[this.edges(fromStop).inner];
    const cover = this.edges(toStop).outer;
    const to = this.stops[toStop].frames[cover];
    return { from: { x: from.ax, z: from.az }, to: { x: to.ax, z: to.az }, cover, time };
  }

  /** An elf races the sledge from one stop to the next. */
  runnerPath(toStop: number): Run {
    return this.run(toStop - 1, toStop, CONFIG.glide.time - 0.6);
  }

  /** The sprint across the last stop. */
  lastDashPath(): Run {
    const last = this.stops.length - 1;
    return this.run(last, last, CONFIG.lastDash - 0.2);
  }
}

/** One route per region. */
export const ROUTES = CONFIG.regions.map((r) => new Route(r));
