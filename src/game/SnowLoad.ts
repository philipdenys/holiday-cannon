import { CONFIG, type Random } from './config';
import type { Stop } from './route';

type Point = { x: number; z: number };

/** How high loose snow hangs at a cover, or null where there is nothing for it to hang on. */
export function loadHeight(stop: Stop, cover: number): number | null {
  const kind = stop.buildings?.[cover];
  if (!kind) return CONFIG.snowLoad.height;
  return kind === 'logs' || kind === 'leftBank' || kind === 'rightBank' ? null : CONFIG.buildings[kind].load;
}

/** Snow piled on one branch, above the spot where someone leans out. Knows nothing about rendering. */
export class SnowLoad {
  /** 0 just after it fell, 1 when it can be shot down again. */
  size = 1;

  constructor(readonly stop: Stop, readonly cover: number, readonly side: 1 | -1) {}

  /** One loaded branch per cover that has any, on a side that differs from round to round. */
  static scatter(stops: Stop[], random: Random) {
    return stops.flatMap((stop) => stop.frames.flatMap((_, i) => (loadHeight(stop, i) === null ? [] : new SnowLoad(stop, i, random() < 0.5 ? 1 : -1))));
  }

  get ready() {
    return this.size === 1;
  }

  /** Middle of the snow on the branch. */
  get position() {
    const { x, z } = this.stop.trees[this.cover];
    const { rx, rz } = this.stop.frames[this.cover];
    const reach = CONFIG.snowLoad.reach * this.side;
    return { x: x + rx * reach, y: loadHeight(this.stop, this.cover) ?? 0, z: z + rz * reach };
  }

  /** Where it lands: the spot beside the tree where elves lean out. */
  get landing(): Point {
    const f = this.stop.frames[this.cover];
    const reach = (this.stop.reach ?? CONFIG.elf.peekReach) * this.side;
    return { x: f.ax + f.rx * reach, z: f.az + f.rz * reach };
  }

  /** Returns false when there is not enough snow on the branch. */
  drop() {
    if (!this.ready) return false;
    this.size = 0;
    return true;
  }

  covers({ x, z }: Point) {
    const at = this.landing;
    return Math.hypot(at.x - x, at.z - z) < CONFIG.snowLoad.width;
  }

  update(dt: number) {
    this.size = Math.min(1, this.size + dt / CONFIG.snowLoad.refill);
  }
}
