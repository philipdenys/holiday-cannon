import { CONFIG, type Level, type Region } from './config';

type Point = { x: number; z: number };
/** Hiding spot (a) behind a tree as seen from the stop, and the player's right (r) there. */
type Frame = { ax: number; az: number; rx: number; rz: number };
export type BuildingKind = 'cottage' | 'stall' | 'cart' | 'hollow' | 'post' | 'wall' | 'machine' | 'logs' | 'leftBank' | 'rightBank';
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
export type Stop = { x: number; z: number; yaw: number; /** How much higher than the snow around it the sledge stands, and how far the view looks up. */ up: number; tilt: number; trees: Point[]; frames: Frame[]; /** Middle of the crates in front of each tree, if any. */ crates?: (Point | null)[]; /** Buildings instead of trees, and where elves appear in each. */ buildings?: (BuildingKind | null)[]; perches?: Perch[][]; /** The side of each cover where nobody can lean out: a snowbank runs on there. */ closed?: (1 | -1 | 0)[]; /** Ends of each rope bridge. */ bridges?: [Point, Point][]; /** Ends of each conveyor belt, in the direction it runs. */ belts?: [Point, Point][]; /** How far elves lean out here, if more than usual. */ reach?: number };
export type Pose = {
  x: number;
  z: number;
  yaw: number;
  up?: number;
  tilt?: number;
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

/** Which way a snowbank runs on, away from the middle of the view; 0 for anything else. */
export const runsOn = (kind?: BuildingKind | null) => (kind === 'leftBank' ? -1 : kind === 'rightBank' ? 1 : 0);

/** Height of a snowbank, `out` from the middle of its cover towards the edge of the view. */
export const bankHeight = (out: number) => {
  const { wide, high, off } = CONFIG.buildings.bank;
  return high * Math.sqrt(Math.max(0, 1 - ((out - off) / wide) ** 2));
};

/** Turns a building's own places into places in the world. */
function perchesOf(kind: BuildingKind, at: Point, { rx, rz }: Frame): Perch[] {
  // (-rz, rx) points back towards the player.
  const spot = (x: number, z: number) => ({ x: at.x + rx * x - rz * z, z: at.z + rz * x + rx * z });
  const { cottage, stall, cart, hollow, post, wall, machine, logs, bank } = CONFIG.buildings;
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
  if (kind === 'logs') {
    const hide = { ...spot(0, -logs.long / 2 - 0.5), y: -0.6 };
    const land = spot(0.3, 3.2);
    return [
      { name: 'logs', level: 'crates', hide, show: { ...hide, y: 0 }, edge: logs.top, land },
      { name: 'top log', level: 'crates', hide, show: { ...spot(0, 0), y: logs.top }, over: true, land },
    ];
  }
  const away = runsOn(kind);
  if (away) {
    return bank.spots.map((out, i) => {
      const [x, top] = [out * away, bankHeight(out)];
      return { name: i ? 'high snow' : 'low snow', level: 'crates' as const, hide: { ...spot(x, 0), y: top - 2.6 }, show: { ...spot(x, 0), y: 0 }, edge: top + (i ? 0 : 0.2), land: spot(x, 3.4) };
    });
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
      const buildings = region.buildings?.[i] ?? undefined;
      const perches = buildings?.map((kind, c) => (kind ? perchesOf(kind, trees[c], frames[c]) : []));
      const closed = buildings?.map(runsOn);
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
      return { x: s.x, z: s.z, yaw: s.yaw, up: s.up ?? 0, tilt: s.tilt ?? 0, trees, frames, crates, buildings, perches, closed, bridges, belts, reach: region.reach };
    });
  }

  /** Where the sledge is after `t` seconds of a wave. */
  poseAt(t: number): Pose {
    let start = 0;
    for (let i = 0; i < this.stops.length; i++) {
      const { time } = this.region.stops[i];
      if (t < start + time) {
        const { x, z, yaw, up, tilt } = this.stops[i];
        return { x, z, yaw, up, tilt, stop: i, gliding: false, leaving: false, progress: (t - start) / time, left: start + time - t };
      }
      start += time;
      const last = i === this.stops.length - 1;
      const length = last ? CONFIG.exit.time : CONFIG.glide.time;
      if (t < start + length || last) return this.glidePose(i, Math.min(1, (t - start) / length), length);
      start += length;
    }
    throw new Error('The route needs at least one stop');
  }

  private slopes: { x: number; z: number; up: number }[] | null = null;

  /** How much the snow rises or sinks here to carry the sledge: under the track, and gone well before the first hiding place. */
  lift(x: number, z: number) {
    if (this.stops.every((s) => !s.up)) return 0;
    this.slopes ??= Array.from({ length: CONFIG.round.duration * 4 }, (_, i) => this.poseAt(i / 4)).map((p) => ({ x: p.x, z: p.z, up: p.up! }));
    let [near, sum, weight] = [Infinity, 0, 0];
    for (const s of this.slopes) {
      const d = Math.hypot(x - s.x, z - s.z);
      near = Math.min(near, d);
      const w = Math.exp(-((d / 2) ** 2)) + 1e-9;
      sum += s.up * w;
      weight += w;
    }
    const k = Math.min(1, Math.max(0, (near - 1.5) / 5));
    return (sum / weight) * (1 - k * k * (3 - 2 * k));
  }

  private glidePose(from: number, progress: number, length: number): Pose {
    const { bend } = this.region;
    const a = this.stops[from];
    const leaving = from === this.stops.length - 1;
    const { right, forward, turn } = CONFIG.exit;
    const b = leaving ? { ...ahead(a, right * bend, forward), yaw: a.yaw + turn * bend, up: 0, tilt: 0 } : this.stops[from + 1];
    // The track leaves a stop straight ahead, then bends.
    const via = leaving ? ahead(a, bend, 4) : ahead(a, 4 * bend, 5);
    // The exit only speeds up; it is cut off before the sledge slows down again.
    const k = leaving ? progress * progress : progress * progress * (3 - 2 * progress);
    const curve = (p: number, q: number, r: number) => mix(mix(p, q, k), mix(q, r, k), k);
    return {
      x: curve(a.x, via.x, b.x),
      z: curve(a.z, via.z, b.z),
      yaw: mix(a.yaw, b.yaw, k),
      up: mix(a.up, b.up, k),
      tilt: mix(a.tilt, b.tilt, k),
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

  private run(fromStop: number, toStop: number, time: number, cover = this.edges(toStop).outer): Run {
    const from = this.stops[fromStop].frames[this.edges(fromStop).inner];
    const to = this.stops[toStop].frames[cover];
    return { from: { x: from.ax, z: from.az }, to: { x: to.ax, z: to.az }, cover, time };
  }

  /** An elf races the sledge from one stop to the next. */
  runnerPath(toStop: number): Run {
    // Behind a snowbank he would be out of sight too soon, so he runs on and shows up again past the end of it.
    const { outer } = this.edges(toStop);
    const cover = this.stops[toStop].closed?.[outer] ? 1 : outer;
    return this.run(toStop - 1, toStop, CONFIG.glide.time - 0.6, cover);
  }

  /** The sprint across the last stop. */
  lastDashPath(): Run {
    const last = this.stops.length - 1;
    return this.run(last, last, CONFIG.lastDash - 0.2);
  }
}

/** One route per region. */
export const ROUTES = CONFIG.regions.map((r) => new Route(r));
