import { CONFIG } from './config';

type Point = { x: number; z: number };
/** Hiding spot (a) behind a tree as seen from the stop, and the player's right (r) there. */
type Frame = { ax: number; az: number; rx: number; rz: number };
export type Stop = { x: number; z: number; yaw: number; pace: number; trees: Point[]; frames: Frame[] };
export type Pose = {
  x: number;
  z: number;
  yaw: number;
  /** Stop the sledge is at, or is gliding towards. */
  stop: number;
  gliding: boolean;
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
  return { x: s.x, z: s.z, yaw: s.yaw, pace: s.pace, trees, frames: trees.map((t) => frame(t, s)) };
});

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Where the sledge is after `t` seconds of the round. */
export function poseAt(t: number): Pose {
  let start = 0;
  for (let i = 0; i < STOPS.length; i++) {
    const { time } = CONFIG.stops[i];
    const last = i === STOPS.length - 1;
    if (t < start + time || last) {
      const { x, z, yaw } = STOPS[i];
      return { x, z, yaw, stop: i, gliding: false, progress: Math.min(1, (t - start) / time), left: Math.max(0, start + time - t) };
    }
    start += time;
    if (t < start + CONFIG.glide.time) return glidePose(i, (t - start) / CONFIG.glide.time);
    start += CONFIG.glide.time;
  }
  throw new Error('The route needs at least one stop');
}

function glidePose(from: number, progress: number): Pose {
  const a = STOPS[from];
  const b = STOPS[from + 1];
  const { via } = CONFIG.glide;
  const k = progress * progress * (3 - 2 * progress);
  const curve = (p: number, q: number, r: number) => mix(mix(p, q, k), mix(q, r, k), k);
  return {
    x: curve(a.x, via.x, b.x),
    z: curve(a.z, via.z, b.z),
    yaw: mix(a.yaw, b.yaw, k),
    stop: from + 1,
    gliding: true,
    progress,
    left: (1 - progress) * CONFIG.glide.time,
  };
}

/** An elf races the sledge from the last stop's right-hand tree to the next stop's left-hand one. */
export function runnerPath(toStop: number) {
  const from = STOPS[toStop - 1].frames.at(-1)!;
  const to = STOPS[toStop].frames[0];
  return { from: { x: from.ax, z: from.az }, to: { x: to.ax, z: to.az }, cover: 0, time: CONFIG.glide.time - 0.6 };
}
