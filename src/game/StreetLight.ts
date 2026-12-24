import { CONFIG } from './config';
import { ahead, type Stop } from './route';

type Point = { x: number; z: number };

/** A street lantern that a parcel can set swinging, so its light reaches behind the trees beside it. No rendering here. */
export class StreetLight {
  /** Seconds since it was hit. */
  t = Infinity;
  /** Hiding place its light swings to. */
  target: Point | null = null;
  readonly foot: Point;
  /** Which way the arm points, seen from the stop. */
  readonly arm: 1 | -1;
  /** Trees on either side of it, with the side of each tree that faces the lantern. */
  readonly beside: { cover: number; side: 1 | -1 }[];

  constructor(readonly stop: Stop, right: number, forward: number) {
    this.foot = ahead(stop, right, forward);
    this.arm = right > 0 ? -1 : 1;
    // Compared by direction from the sledge: what the player sees next to each other.
    const angle = ({ x, z }: Point) => {
      const dx = x - stop.x;
      const dz = z - stop.z;
      return Math.atan2(dx * Math.cos(stop.yaw) - dz * Math.sin(stop.yaw), -dx * Math.sin(stop.yaw) - dz * Math.cos(stop.yaw));
    };
    const here = angle(this.lamp);
    const next = stop.trees.findIndex((t) => angle(t) > here);
    const first = next < 0 ? stop.trees.length : next;
    this.beside = [
      { cover: first - 1, side: 1 as const },
      { cover: first, side: -1 as const },
    ].filter(({ cover }) => cover >= 0 && cover < stop.trees.length);
  }

  /** Middle of the glass. */
  get lamp() {
    const { arm, height } = CONFIG.streetLight;
    return { ...ahead({ ...this.foot, yaw: this.stop.yaw }, arm * this.arm, 0), y: height };
  }

  get ready() {
    return this.t >= CONFIG.streetLight.rest;
  }

  /** How far the light reaches towards the target, 0 to 1. */
  get reach() {
    const k = this.t / CONFIG.streetLight.swing;
    return k < 1 ? Math.min(1, this.t / 0.2) * Math.min(1, (1 - k) * 3) : 0;
  }

  /** Returns false while it is still swinging from the last parcel. */
  hit(target: Point) {
    if (!this.ready) return false;
    this.t = 0;
    this.target = target;
    return true;
  }

  reset() {
    this.t = Infinity;
    this.target = null;
  }

  update(dt: number) {
    this.t += dt;
  }
}
