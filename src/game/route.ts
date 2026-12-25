import { CONFIG, type Level, type Region } from './config';

type Point = { x: number; z: number };
/** Hiding spot (a) behind a tree as seen from the stop, and the player's right (r) there. */
type Frame = { ax: number; az: number; rx: number; rz: number };
export type BuildingKind = 'cottage' | 'stall' | 'cart' | 'hollow' | 'post' | 'wall' | 'machine';
type Spot = Point & { y: number };
/** A place in or on a building where an elf shows himself. */
export type Perch = {
  name: string;
  level: Level;
  hide: Spot;
  show: Spot;
  /** He looks over an edge this high; his feet stay below it, however tall he is. */
  edge?: number;
  /** He comes up behind and climbs over, rather than straight out. */
  over?: boolean;
  /** Where he sits after a hit. */
  land: Point;
  /** A belt carries him from `show` to `out` while he is in view, and then into another cover. */
  ride?: { out: Spot; hide: Spot; cover: number; time: number };
};
export type Stop = { x: number; z: number; yaw: number; trees: Point[]; frames: Frame[]; /** Middle of the crates in front of each tree, if any. */ crates?: (Point | null)[]; /** Buildings instead of trees, and where elves appear in each. */ buildings?: BuildingKind[]; perches?: Perch[][]; /** Ends of each rope bridge. */ bridges?: [Point, Point][]; /** Ends of each conveyor belt, in the direction it runs. */ belts?: [Point, Point][]; /** How far elves lean out here, if more than usual. */ reach?: number };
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

/** Turns a building's own places into places in the world. */
function perchesOf(kind: BuildingKind, at: Point, { rx, rz }: Frame): Perch[] {
  // (-rz, rx) points back towards the player.
  const spot = (x: number, z: number) => ({ x: at.x + rx * x - rz * z, z: at.z + rz * x + rx * z });
  const { cottage, stall, cart, hollow, post, wall, machine } = CONFIG.buildings;
  if (kind === 'cottage') {
    const { deep, door, window, chimney } = cottage;
    return [
      { name: 'window', level: 'crates', hide: { ...spot(window.x, 0.2), y: window.edge - 1 }, show: { ...spot(window.x, deep + 0.42), y: 0 }, edge: window.edge, land: spot(window.x, 3) },
      { name: 'door', level: 'crates', hide: { ...spot(door.x, 0.2), y: 0.1 }, show: { ...spot(door.x, deep + 0.75), y: 0.1 }, land: spot(door.x, 3.1) },
      { name: 'chimney', level: 'tree', hide: { ...spot(chimney.x, chimney.z), y: chimney.edge - 2.6 }, show: { ...spot(chimney.x, chimney.z), y: 0 }, edge: chimney.edge, land: spot(chimney.x, 3) },
    ];
  }
  if (kind === 'stall') {
    const { counter, roof } = stall;
    return [
      { name: 'counter', level: 'crates', hide: { ...spot(0, 0.2), y: CONFIG.crates.crouch }, show: { ...spot(0, 0.25), y: 0 }, edge: counter.edge, land: spot(0.3, 2.9) },
      { name: 'awning', level: 'tree', hide: { ...spot(0.5, -1.5), y: 0.9 }, show: { ...spot(0.5, 0.1), y: roof + 0.06 }, over: true, land: spot(0.6, 2.9) },
    ];
  }
  if (kind === 'hollow' || kind === 'post') {
    const hatch = (name: string, level: Level, { edge, front }: typeof hollow.low): Perch => ({ name, level, hide: { ...spot(0, 0.1), y: edge - 0.6 }, show: { ...spot(0, front + 0.4), y: 0 }, edge, land: spot(0.5, 3.4) });
    const high = hatch('high hatch', 'tree', hollow.high);
    if (kind === 'hollow') return [hatch('low hatch', 'crates', hollow.low), high];
    const behind = post.front - 0.6;
    return [
      { name: 'mailbox', level: 'crates', hide: { ...spot(0, behind), y: CONFIG.crates.crouch }, show: { ...spot(0, behind), y: 0 }, edge: post.edge, land: spot(0.2, post.front + 1.2) },
      // Clear of the mailboxes.
      { ...high, land: spot(0.2, post.front + 1.2) },
    ];
  }
  if (kind === 'wall' || kind === 'machine') {
    const { deep, top } = CONFIG.buildings[kind];
    const [name, x, edge] = kind === 'wall' ? (['gap', wall.gap.x, wall.gap.edge] as const) : (['shutter', 0, machine.shutter.edge] as const);
    return [
      { name, level: 'crates', hide: { ...spot(x, 0.2), y: edge - 1 }, show: { ...spot(x, deep + 0.42), y: 0 }, edge, land: spot(x, 3.2) },
      { name: 'top', level: 'tree', hide: { ...spot(0, 0), y: top - 2.6 }, show: { ...spot(0, 0), y: 0 }, edge: top + 0.1, land: spot(0.3, 3.2) },
    ];
  }
  const { side, heap } = cart;
  return [
    { name: 'side', level: 'crates', hide: { ...spot(-0.2, 0.3), y: CONFIG.crates.crouch }, show: { ...spot(-0.2, 0.35), y: 0 }, edge: side.edge, land: spot(-0.2, 2.8) },
    { name: 'heap', level: 'tree', hide: { ...spot(0.3, -1.5), y: 0.4 }, show: { ...spot(0.3, -0.4), y: heap.y }, over: true, land: spot(0.5, 2.8) },
  ];
}

/** Where the eleven mailboxes stand, oldest first. */
export const mailboxSpots = (stop: Point & { yaw: number }) => {
  const { radius, groups } = CONFIG.mailboxRow;
  return groups.flatMap(({ count, from, to }) =>
    Array.from({ length: count }, (_, i) => {
      const a = from + ((to - from) * i) / (count - 1);
      return ahead(stop, Math.sin(a) * radius, Math.cos(a) * radius);
    }),
  );
};

/** Height of a rope bridge, `k` of the way across. */
export const bridgeHeight = (k: number) => CONFIG.bridge.height - CONFIG.bridge.sag * 4 * k * (1 - k);

/** An elf comes out of one tree and stops where everyone can see him, short of the middle. */
function bridgePerch(from: Point, to: Point, { rx, rz }: Frame): Perch {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const k = CONFIG.bridge.out / length;
  const at = { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
  return { name: 'bridge', level: 'tree', hide: { ...from, y: CONFIG.bridge.height }, show: { ...at, y: bridgeHeight(k) + 0.05 }, land: { x: at.x - rz * 1.6, z: at.z + rx * 1.6 } };
}

/** He rolls out of one cover, across the gap and into the next. */
function beltPerch(from: Point, to: Point, cover: number, { rx, rz }: Frame): Perch {
  const { height, out, speed } = CONFIG.belt;
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  const at = (d: number) => ({ x: from.x + ((to.x - from.x) * d) / length, z: from.z + ((to.z - from.z) * d) / length, y: height });
  const show = at(out);
  return { name: 'belt', level: 'tree', hide: at(0), show, land: { x: show.x - rz * 1.6, z: show.z + rx * 1.6 }, ride: { out: at(length - out), hide: at(length), cover, time: (length - 2 * out) / speed } };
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
      const buildings = region.buildings?.[i];
      const perches = buildings?.map((kind, c) => perchesOf(kind, trees[c], frames[c]));
      const bridges = region.bridges?.[i].map(([from, to]): [Point, Point] => {
        perches?.[from].push(bridgePerch(trees[from], trees[to], frames[from]));
        return [trees[from], trees[to]];
      });
      const belts = region.belts?.[i].map(([from, to]): [Point, Point] => {
        // (rz, -rx) points away from the player.
        const [a, b] = [from, to].map((c) => ({ x: trees[c].x + frames[c].rz * CONFIG.belt.back, z: trees[c].z - frames[c].rx * CONFIG.belt.back }));
        perches?.[from].push(beltPerch(a, b, to, frames[from]));
        return [a, b];
      });
      return { x: s.x, z: s.z, yaw: s.yaw, trees, frames, crates, buildings, perches, bridges, belts, reach: region.reach };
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
