import { CONFIG } from './config';

type Point = { x: number; z: number };
/** Hiding spot (a) behind a tree as seen from the stop, and the player's right (r) there. */
type Frame = { ax: number; az: number; rx: number; rz: number };
export type Stop = { x: number; z: number; yaw: number; trees: Point[]; frames: Frame[] };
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

export const STOPS: Stop[] = CONFIG.stops.map((s) => {
  const trees = s.trees.map(([right, forward]) => ahead(s, right, forward));
  return { x: s.x, z: s.z, yaw: s.yaw, trees, frames: trees.map((t) => frame(t, s)) };
});

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Where the sledge is after `t` seconds of a wave. */
export function poseAt(t: number): Pose {
  let start = 0;
  for (let i = 0; i < STOPS.length; i++) {
    const { time } = CONFIG.stops[i];
    if (t < start + time) {
      const { x, z, yaw } = STOPS[i];
      return { x, z, yaw, stop: i, gliding: false, leaving: false, progress: (t - start) / time, left: start + time - t };
    }
    start += time;
    const last = i === STOPS.length - 1;
    const length = last ? CONFIG.exit.time : CONFIG.glide.time;
    if (t < start + length || last) return glidePose(i, Math.min(1, (t - start) / length), length);
    start += length;
  }
  throw new Error('The route needs at least one stop');
}

function glidePose(from: number, progress: number, length: number): Pose {
  const a = STOPS[from];
  const leaving = from === STOPS.length - 1;
  const { right, forward, turn } = CONFIG.exit;
  const b = leaving ? { ...ahead(a, right, forward), yaw: a.yaw + turn } : STOPS[from + 1];
  // The track leaves a stop straight ahead, then bends right.
  const via = leaving ? ahead(a, 1, 4) : ahead(a, 4, 5);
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

export type Run = { from: Point; to: Point; cover: number; time: number };

function run(from: Frame, to: Frame, cover: number, time: number): Run {
  return { from: { x: from.ax, z: from.az }, to: { x: to.ax, z: to.az }, cover, time };
}

/** An elf races the sledge from the last stop's right-hand tree to the next stop's left-hand one. */
export function runnerPath(toStop: number): Run {
  return run(STOPS[toStop - 1].frames.at(-1)!, STOPS[toStop].frames[0], 0, CONFIG.glide.time - 0.6);
}

/** The sprint across the last stop, right to left. */
export function lastDashPath(): Run {
  const { frames } = STOPS.at(-1)!;
  return run(frames.at(-1)!, frames[0], 0, CONFIG.lastDash - 0.2);
}
