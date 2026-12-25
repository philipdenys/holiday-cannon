import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../game/config';
import { bridgeHeight, mailboxSpots, type BuildingKind, type Perch } from '../game/route';
import { COLORS } from '../scene/palette';
import { fadedName } from './Street';
import { createTreeGeometry, paint } from './tree';

const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
type V3 = [number, number, number];

/** Painted boxes and lumps, gathered into one mesh. +z faces the player, +x is the player's right. */
export class Kit {
  private parts: BufferGeometry[] = [];

  box(color: string, [x, y, z]: V3, [w, h, d]: V3, [rx, ry, rz]: V3 = [0, 0, 0]) {
    this.parts.push(paint(new BoxGeometry(w, h, d).toNonIndexed().rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), color));
    return this;
  }

  lump(color: string, [x, y, z]: V3, [w, h, d]: V3) {
    this.parts.push(paint(new IcosahedronGeometry(1, 1).scale(w, h, d).translate(x, y, z), color));
    return this;
  }

  add(g: BufferGeometry) {
    this.parts.push(g);
    return this;
  }

  wheel(color: string, [x, y, z]: V3, r: number, deep = 0.12) {
    this.parts.push(paint(new CylinderGeometry(r, r, deep, 10).toNonIndexed().rotateX(Math.PI / 2).translate(x, y, z), color));
    return this;
  }

  geometry() {
    // Lumps carry no texture coordinates worth keeping, so all parts are cut down to the same few.
    for (const p of this.parts) p.deleteAttribute('uv');
    const g = mergeGeometries(this.parts);
    g.computeVertexNormals();
    return g;
  }
}

type Tints = { tree: string; snow: string };
const { cottage, stall, cart, hollow, post, wall, machine, logs, bank } = CONFIG.buildings;

/** A small elf cottage, gable to the street: door on the left, window on the right, and a chimney wide enough for an elf. */
function cottageGeometry(snow: string) {
  const k = new Kit();
  const { half: w, deep: d, wall, ridge, door, window, chimney } = cottage;
  k.box(COLORS.plaster, [0, wall / 2, 0], [w * 2, wall, d * 2]);
  // The gable, in steps small enough to pass for a slope behind the edge of the roof.
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const h = (ridge - wall) / steps;
    k.box(COLORS.plaster, [0, wall + h * (i + 0.5), 0], [w * 2 * (1 - (i + 0.6) / steps), h, d * 2]);
  }
  // Timber frame.
  for (const x of [-w + 0.08, w - 0.08]) k.box(COLORS.woodDark, [x, wall / 2, d], [0.17, wall, 0.1]);
  k.box(COLORS.woodDark, [0, wall, d], [w * 2, 0.16, 0.12]).box(COLORS.woodDark, [0, 0.1, d], [w * 2, 0.2, 0.12]).box(COLORS.woodDark, [0, (wall + ridge) / 2, d], [0.14, ridge - wall, 0.1]);
  // Dark inside: nobody has lived here for years.
  k.box(COLORS.barnHole, [door.x, 1.02, d + 0.02], [0.92, 2.04, 0.06]).box(COLORS.barnHole, [window.x, window.edge + 0.5, d + 0.02], [0.86, 1.05, 0.06]);
  k.box(COLORS.woodDark, [door.x, 2.09, d + 0.05], [1.12, 0.13, 0.14]).box(COLORS.woodDark, [window.x, window.edge + 1.05, d + 0.05], [1.04, 0.11, 0.14]);
  // The window box hides whatever of an elf is below the sill.
  k.box(COLORS.wood, [window.x, window.edge - 0.27, d + 0.4], [1.12, 0.52, 0.78]).lump(snow, [window.x, window.edge - 0.02, d + 0.45], [0.55, 0.1, 0.36]);
  // Doorstep.
  k.box(COLORS.iron, [door.x, 0.05, d + 0.3], [1.05, 0.12, 0.6]);
  const slope = Math.atan2(ridge - wall, w);
  const long = Math.hypot(ridge - wall, w) + 0.32;
  for (const s of [-1, 1]) {
    const turn: V3 = [0, 0, -s * slope];
    k.box(COLORS.woodDark, [s * (w / 2 + 0.1), (wall + ridge) / 2 - 0.02, 0], [long, 0.12, d * 2 + 0.4], turn);
    k.box(snow, [s * (w / 2 + 0.1), (wall + ridge) / 2 + 0.15, 0], [long + 0.05, 0.24, d * 2 + 0.52], turn);
  }
  k.box(COLORS.stone, [chimney.x, (wall + chimney.edge) / 2, chimney.z], [0.98, chimney.edge - wall, 0.98]).box(COLORS.stoneDark, [chimney.x, chimney.edge - 0.1, chimney.z], [1.1, 0.2, 1.1]);
  k.box(COLORS.barnHole, [chimney.x, chimney.edge + 0.005, chimney.z], [0.8, 0.02, 0.8]);
  for (const s of [-1, 1]) k.box(snow, [chimney.x + s * 0.48, chimney.edge + 0.03, chimney.z], [0.16, 0.09, 1.1]).box(snow, [chimney.x, chimney.edge + 0.03, chimney.z + s * 0.48], [0.9, 0.09, 0.16]);
  return k.geometry();
}

/** A market stall, closed for the season: counter, back wall and a striped awning heavy with snow. */
function stallGeometry(snow: string) {
  const k = new Kit();
  const { half: w, deep: d, counter, roof } = stall;
  for (let i = 0; i < 5; i++) k.box(i % 2 ? COLORS.wood : COLORS.woodDark, [-w + 0.32 + i * 0.64, (roof - 0.1) / 2, -d], [0.62, roof - 0.1, 0.12]);
  for (const s of [-1, 1]) {
    k.box(COLORS.woodDark, [s * (w - 0.07), (roof - 0.2) / 2, d], [0.15, roof - 0.2, 0.15]);
    k.box(COLORS.wood, [s * (w - 0.05), 0.55, 0], [0.1, 1.1, d * 2]);
  }
  for (let i = 0; i < 4; i++) k.box(i % 2 ? COLORS.crate : COLORS.wood, [0, 0.16 + i * 0.29, d], [w * 2, 0.27, 0.1]);
  k.box(COLORS.woodDark, [0, counter.edge - 0.04, d], [w * 2 + 0.1, 0.1, 0.42]);
  // Left behind: a pair of scales and an empty crate.
  k.box(COLORS.brass, [-1.1, counter.edge + 0.16, d], [0.07, 0.34, 0.07]).box(COLORS.brass, [-1.1, counter.edge + 0.32, d], [0.46, 0.04, 0.05]);
  for (const s of [-1, 1]) k.box(COLORS.brass, [-1.1 + s * 0.2, counter.edge + 0.2, d], [0.17, 0.04, 0.17]);
  k.box(COLORS.crate, [1.12, counter.edge + 0.15, d], [0.5, 0.3, 0.34]);
  const tilt = 0.13;
  for (let i = 0; i < 6; i++) {
    const x = -w + 0.27 + i * 0.54;
    const color = i % 2 ? COLORS.cream : COLORS.tealFaded;
    k.box(color, [x, roof - 0.12, 0.1], [0.54, 0.08, d * 2 + 0.5], [tilt, 0, 0]);
    k.box(color, [x, roof - 0.42, d + 0.33], [0.54, 0.3, 0.05]);
  }
  k.box(snow, [0, roof, 0], [w * 2 + 0.06, 0.18, d * 2 + 0.3], [tilt, 0, 0]);
  return k.geometry();
}

/** The old mail cart, parked for good, with sacks piled up against its back board. */
function cartGeometry(snow: string) {
  const k = new Kit();
  const { half: w, deep: d, side, heap } = cart;
  for (const x of [-w + 0.55, w - 0.55]) {
    k.wheel(COLORS.woodDark, [x, 0.5, d + 0.12], 0.5).wheel(COLORS.brass, [x, 0.5, d + 0.16], 0.14).wheel(COLORS.wood, [x, 0.5, d + 0.14], 0.36);
  }
  k.box(COLORS.woodDark, [0, 0.45, 0], [w * 2 - 0.2, 0.7, d * 2 - 0.2]);
  for (let i = 0; i < 3; i++) k.box(COLORS.mail, [0, 0.72 + i * 0.27, d], [w * 2, 0.25, 0.1]);
  k.box(COLORS.brass, [0, side.edge - 0.03, d], [w * 2 + 0.04, 0.07, 0.14]);
  // The depot's post horn, worn off to a brass ring.
  k.wheel(COLORS.brass, [0, 0.98, d + 0.02], 0.24).wheel(COLORS.mail, [0, 0.98, d + 0.03], 0.15);
  for (const s of [-1, 1]) k.box(COLORS.mail, [s * w, 1.05, 0], [0.1, 0.9, d * 2]);
  k.box(COLORS.woodDark, [0, heap.y / 2 + 0.2, -d], [w * 2, heap.y, 0.12]);
  for (const [x, y, z, s] of [[-1.05, 1.35, -0.45, 0.62], [0, 1.4, -0.5, 0.66], [1.05, 1.32, -0.45, 0.62], [-0.55, 2, -0.52, 0.56], [0.55, 2, -0.52, 0.56]]) {
    k.lump(COLORS.sack, [x, y, z], [s, s * 0.86, 0.46]);
    k.box(COLORS.leather, [x, y + s * 0.8, z], [0.16, 0.12, 0.16]);
  }
  k.lump(snow, [0, heap.y - 0.08, -0.55], [1.45, 0.2, 0.48]);
  // Shafts resting on the snow.
  for (const z of [-0.4, 0.4]) k.box(COLORS.woodDark, [w + 0.3, 0.34, z], [0.75, 0.09, 0.09], [0, 0, -0.5]);
  return k.geometry();
}

/** A wooden dormer that sticks out of the foliage, with a little balcony that hides whatever of an elf is below the sill. */
function dormer(k: Kit, snow: string, { edge, front }: typeof hollow.low) {
  const { half: w, opening: h } = hollow;
  k.box(COLORS.wood, [0, edge + h / 2, front / 2], [w * 2, h, front]);
  k.box(COLORS.barnHole, [0, edge + h / 2, front + 0.01], [w * 2 - 0.2, h - 0.08, 0.04]);
  for (const s of [-1, 1]) k.box(COLORS.woodDark, [s * (w - 0.04), edge + h / 2, front + 0.02], [0.14, h, 0.12]);
  k.box(COLORS.woodDark, [0, edge + h, front - 0.1], [w * 2 + 0.24, 0.13, 0.5]).box(snow, [0, edge + h + 0.13, front - 0.2], [w * 2 + 0.3, 0.18, 0.62]);
  k.box(COLORS.wood, [0, edge - 0.27, front + 0.38], [w * 2 + 0.1, 0.54, 0.78]).box(COLORS.woodDark, [0, edge - 0.02, front + 0.78], [w * 2 + 0.18, 0.09, 0.08]);
}

/** The giant pine. No trunk shows; the hatches open in the foliage. */
function pine(k: Kit, tints: Tints) {
  // Turned a little, so no seam faces the sledge: a parcel aimed dead centre could slip through one.
  k.add(createTreeGeometry(10, tints).rotateY(0.15).scale(hollow.wide, hollow.tall, hollow.wide));
  dormer(k, tints.snow, hollow.high);
}

function hollowGeometry(snow: string, tree: string) {
  const k = new Kit();
  pine(k, { snow, tree });
  dormer(k, snow, hollow.low);
  return k.geometry();
}

/** Mailboxes in front of the pine, doors hanging open. Nobody has written in years. */
function postGeometry(snow: string, tree: string) {
  const k = new Kit();
  pine(k, { snow, tree });
  const z = post.front;
  for (const x of [-0.95, 0.95]) k.box(COLORS.woodDark, [x, 0.4, z], [0.18, 0.8, 0.18]);
  // Planks down to the snow, or his boots would show.
  for (let i = 0; i < 2; i++) k.box(i % 2 ? COLORS.wood : COLORS.woodDark, [0, 0.18 + i * 0.32, z - 0.1], [2.1, 0.3, 0.08]);
  k.box(COLORS.woodDark, [0, 0.72, z], [2.5, 0.12, 0.7]);
  for (const [i, x] of [-0.82, 0, 0.82].entries()) {
    const color = i % 2 ? COLORS.stone : COLORS.tealFaded;
    k.box(color, [x, 0.95, z], [0.7, 0.36, 0.72]).wheel(color, [x, 1.1, z], 0.35, 0.72);
    k.box(COLORS.barnHole, [x, 0.96, z + 0.37], [0.54, 0.3, 0.02]).wheel(COLORS.barnHole, [x, 1.1, z + 0.365], 0.27, 0.02);
    // The door, hanging down from its lower edge.
    k.box(color, [x, 0.6, z + 0.41], [0.6, 0.38, 0.04], [0.16, 0, 0]);
    k.lump(snow, [x, 1.42, z], [0.3, 0.09, 0.34]);
  }
  return k.geometry();
}

/** One parcel seen from the front: brown paper, a label that went blank, and the red stamp that kept it here. */
function stamped(k: Kit, [x, y, z]: V3, [w, h, d]: V3, n: number) {
  const paper = [COLORS.parcel, COLORS.crate, '#BE8E5C'][n % 3];
  // `z` is the front; every other one sticks out a little.
  const front = z + (n % 4) * 0.025;
  k.box(paper, [x, y, front - d / 2], [w - 0.03, h - 0.03, d]);
  k.box(COLORS.label, [x - w * 0.14, y - h * 0.08, front + 0.005], [w * 0.44, h * 0.42, 0.02]);
  k.wheel(COLORS.red, [x + w * 0.27, y + h * 0.12, front + 0.004], 0.1, 0.02).wheel(paper, [x + w * 0.27, y + h * 0.12, front + 0.009], 0.066, 0.02);
}

/** Rows of parcels between two edges, `skip` leaving room for a gap. */
function pile(k: Kit, from: number, to: number, [bottom, top]: number[], z: number, seed: number) {
  const high = 0.65;
  for (let row = 0; bottom + row * high < top - 0.05; row++) {
    const h = Math.min(high, top - bottom - row * high);
    const count = Math.max(1, Math.round((to - from) / 0.78) + ((row + seed) % 2 && to - from > 1.4 ? -1 : 0));
    const w = (to - from) / count;
    for (let i = 0; i < count; i++) stamped(k, [from + (i + 0.5) * w, bottom + row * high + h / 2, z], [w, h, 0.5], row * 7 + i * 5 + seed);
  }
}

/** Where a belt runs in or out, on either side. */
function belthole(k: Kit, w: number, top: number) {
  for (const s of [-1, 1]) {
    k.box(COLORS.barnHole, [s * w, (CONFIG.belt.height + top) / 2 - 0.12, -0.3], [0.06, top - CONFIG.belt.height + 0.02, 1.1]);
  }
}

/** Eleven years of mail in a wall as high as a house, with one gap where somebody has pulled some out. */
function wallGeometry(snow: string) {
  const k = new Kit();
  const { half: w, deep: d, top, gap } = wall;
  k.box(COLORS.woodDark, [0, top / 2, -0.06], [w * 2, top, d * 2 - 0.12]);
  belthole(k, w, top);
  const [left, right, over] = [gap.x - gap.wide / 2, gap.x + gap.wide / 2, gap.edge + gap.tall];
  pile(k, -w, left, [0, top], d, 0);
  pile(k, right, w, [0, top], d, 3);
  pile(k, left, right, [over, top], d, 5);
  k.box(COLORS.barnHole, [gap.x, gap.edge + gap.tall / 2, d - 0.03], [gap.wide, gap.tall, 0.06]);
  // What was pulled out stands in front and hides whatever of an elf is below the edge.
  pile(k, gap.x - 0.72, gap.x + 0.72, [0, gap.edge], d + 0.8, 1);
  k.box(COLORS.woodDark, [gap.x, gap.edge / 2 - 0.02, d + 0.2], [1.36, gap.edge - 0.06, 0.5]);
  for (const s of [-1, 1]) k.box(snow, [s * 1.12, top + 0.05, 0], [0.96, 0.16, d * 2 + 0.1]);
  k.box(snow, [0, top + 0.02, 0], [w * 2, 0.08, d * 2]);
  return k.geometry();
}

/** A sorting machine: square, brass and symmetrical, with a shutter in front and a hopper on top. */
function machineGeometry(snow: string) {
  const k = new Kit();
  const { half: w, deep: d, top, shutter } = machine;
  k.box(COLORS.mail, [0, top / 2, 0], [w * 2, top, d * 2]);
  belthole(k, w, top);
  k.box(COLORS.iron, [0, 0.12, 0], [w * 2 + 0.16, 0.24, d * 2 + 0.16]);
  for (const s of [-1, 1]) {
    k.box(COLORS.brass, [s * (w - 0.06), top / 2, d], [0.16, top, 0.14]);
    // Drawers that nobody has emptied, one label each.
    for (let i = 0; i < 4; i++) {
      const y = 0.62 + i * 0.52;
      k.box(COLORS.stoneDark, [s * 1.1, y, d + 0.03], [0.62, 0.44, 0.08]).box(COLORS.label, [s * 1.1, y + 0.08, d + 0.075], [0.26, 0.13, 0.02]).box(COLORS.brass, [s * 1.1, y - 0.1, d + 0.09], [0.2, 0.05, 0.06]);
    }
    k.wheel(COLORS.brass, [s * 1.02, 3.2, d + 0.03], 0.36, 0.1).wheel(COLORS.cream, [s * 1.02, 3.2, d + 0.06], 0.29, 0.1).box(COLORS.navy, [s * 1.02, 3.28, d + 0.115], [0.04, 0.2, 0.02]);
  }
  k.box(COLORS.brass, [0, top - 0.06, d], [w * 2 + 0.1, 0.14, 0.18]).box(COLORS.brass, [0, shutter.edge + shutter.tall + 0.09, d + 0.06], [shutter.wide + 0.24, 0.18, 0.2]);
  k.box(COLORS.barnHole, [0, shutter.edge + shutter.tall / 2, d + 0.01], [shutter.wide, shutter.tall, 0.06]);
  // The tray under the shutter hides whatever of an elf is below the edge.
  k.box(COLORS.stoneDark, [0, shutter.edge / 2, d + 0.4], [shutter.wide + 0.1, shutter.edge, 0.78]).box(COLORS.brass, [0, shutter.edge - 0.04, d + 0.78], [shutter.wide + 0.18, 0.09, 0.08]);
  k.wheel(COLORS.red, [0, 0.62, d + 0.78], 0.3, 0.04).wheel(COLORS.stoneDark, [0, 0.62, d + 0.79], 0.22, 0.04).box(COLORS.red, [0, 0.62, d + 0.81], [0.66, 0.1, 0.02], [0, 0, 0.16]);
  // The hopper: four brass lips around a dark mouth.
  k.box(COLORS.barnHole, [0, top + 0.01, 0], [1.3, 0.04, 1.2]);
  for (const s of [-1, 1]) k.box(COLORS.brass, [s * 0.7, top + 0.05, 0], [0.12, 0.2, 1.4]).box(COLORS.brass, [0, top + 0.05, s * 0.64], [1.4, 0.2, 0.12]).box(snow, [s * 1.2, top + 0.07, 0], [0.78, 0.14, d * 2]);
  return k.geometry();
}

/** Firewood for a winter that nobody came back for. The sawn ends face the sledge. */
function logsGeometry(snow: string) {
  const k = new Kit();
  const { radius: r, long, rows, turn } = logs;
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const [x, y] = [(i - (count - 1) / 2) * r * 2.04, r + row * r * 1.76];
      // No two are quite as long.
      const end = long / 2 + ((row * 5 + i * 3) % 4) * 0.05;
      k.add(paint(new CylinderGeometry(r, r, end * 2, 8).toNonIndexed().rotateX(Math.PI / 2).translate(x, y, 0), COLORS.woodDark));
      for (const s of [-1, 1]) k.wheel(COLORS.parcel, [x, y, s * end], r * 0.84, 0.03).wheel(COLORS.wood, [x, y, s * (end + 0.01)], r * 0.4, 0.03);
    }
  });
  // Snow on the top row, and on what sticks out below it.
  k.lump(snow, [0, logs.top - 0.1, 0], [r * 0.95, 0.16, long / 2 + 0.04]);
  rows.slice(0, -1).forEach((count, row) => {
    for (const s of [-1, 1]) k.lump(snow, [s * ((count - 1) / 2) * r * 2.12, r * 1.95 + row * r * 1.76, 0], [r * 0.62, 0.11, long / 2 + 0.02]);
  });
  return k.geometry().rotateY(turn);
}

/** Snow a plough left beside the road: rounded at the end near the middle of the view, and running on past the other edge. */
const bankGeometry = (away: 1 | -1) => (snow: string) => {
  const k = new Kit();
  const { wide, high, deep, off } = bank;
  k.add(paint(new IcosahedronGeometry(1, 3).scale(wide, high, deep).translate(away * off, 0, 0), snow));
  k.lump(snow, [away * (off + 1.2), 0, 1.5], [3.4, 0.9, 1.6]).lump(snow, [away * (off + 5), 0, -0.6], [4, 2.1, 2.2]);
  return k.geometry();
};

/** Cottages with their lights on, too far away to see more of them. */
export function createVillage(snow: string) {
  const root = new Group();
  const k = new Kit();
  const lit = new Kit();
  for (const [x, z, s] of [[-5.2, 1, 1], [-2.6, -1, 1.25], [0.3, 0.6, 1], [2.7, -1.2, 1.35], [5.3, 0.4, 1.05]]) {
    k.box('#2A3A60', [x, s, z], [2 * s, 2 * s, 1.6 * s]).box(snow, [x - 0.56 * s, 2.3 * s, z], [1.5 * s, 0.2 * s, 1.9 * s], [0, 0, 0.7]).box(snow, [x + 0.56 * s, 2.3 * s, z], [1.5 * s, 0.2 * s, 1.9 * s], [0, 0, -0.7]);
    for (const w of [-0.42, 0.42]) lit.box(COLORS.lantern, [x + w * s, 1.05 * s, z + 0.82 * s], [0.42 * s, 0.56 * s, 0.05]);
  }
  // The lights reach further than the houses.
  root.add(new Mesh(k.geometry(), material), new Mesh(lit.geometry(), new MeshBasicMaterial({ vertexColors: true, fog: false })));
  return root;
}

/** A heap of undelivered mail for the background. Seen from the front only. */
export function createHeapGeometry(snow: string) {
  const k = new Kit();
  [[2.4, 0], [1.7, 1], [0.9, 2]].forEach(([half, row]) => {
    pile(k, -half, half, [row * 0.65, row * 0.65 + 0.65], 0.6 - row * 0.12, row);
    k.box(COLORS.woodDark, [0, row * 0.65 + 0.3, -0.2], [half * 2 - 0.06, 0.6, 1]).box(snow, [0, row * 0.65 + 0.66, 0], [half * 2, 0.1, 1.1]);
  });
  return k.geometry();
}

/** A depot hall far behind the yard: brick-dark, with a sawtooth roof, lit windows and a chimney. */
export function createHall(snow: string) {
  const k = new Kit();
  k.box('#4A4244', [0, 3, 0], [22, 6, 5]);
  for (let i = 0; i < 4; i++) {
    const x = -8.25 + i * 5.5;
    k.box('#3E3739', [x, 6.3, 0], [5.3, 1.7, 4.9], [0, 0, 0.26]).box(snow, [x - 0.1, 7.2, 0], [5.3, 0.22, 5], [0, 0, 0.26]);
    for (const s of [-1, 1]) k.box(COLORS.lantern, [x + s * 1.2, 3.6, 2.52], [1.3, 1.6, 0.06]).box('#4A4244', [x + s * 1.2, 3.6, 2.57], [0.1, 1.6, 0.06]).box('#4A4244', [x + s * 1.2, 3.6, 2.57], [1.3, 0.1, 0.06]);
  }
  k.box('#4A4244', [9.2, 7.5, -0.6], [1.5, 9, 1.5]).box(COLORS.brass, [9.2, 11.8, -0.6], [1.8, 0.3, 1.8]);
  return new Mesh(k.geometry(), material);
}

/** Two horns on a tall pole. */
export function createLoudspeakers(snow: string) {
  const k = new Kit();
  k.box(COLORS.woodDark, [0, 3, 0], [0.2, 6, 0.2]).box(COLORS.woodDark, [0, 5.6, 0], [1.1, 0.14, 0.14]);
  for (const s of [-1, 1]) {
    const horn = (color: string, r: number, back: number, length: number, z: number) =>
      k.add(paint(new CylinderGeometry(r, back, length, 10).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0, z).rotateX(0.12).rotateY(s * 0.4).translate(s * 0.55, 5.75, 0.1), color));
    horn(COLORS.iron, 0.5, 0.12, 0.8, 0.45);
    horn(COLORS.navy, 0.42, 0.42, 0.02, 0.86);
    k.lump(snow, [s * 0.65, 6.1, 0.4], [0.26, 0.08, 0.32]);
  }
  return new Mesh(k.geometry(), material);
}

/** Eleven mailboxes in a curve around a stop, one for every year without mail: the first grey and deep in the snow, the last nearly new. */
export function createMailboxRow(stop: { x: number; z: number; yaw: number }, snow: string) {
  const k = new Kit();
  const paints = [COLORS.stoneDark, COLORS.stone, COLORS.tealFaded];
  mailboxSpots(stop).forEach(({ x, z }, i, all) => {
    const age = 1 - i / (all.length - 1);
    const one = new Kit();
    const color = paints[Math.min(2, Math.floor((1 - age) * 3))];
    const y = 0.5 - age * 0.16;
    one.box(COLORS.woodDark, [0, y / 2, 0], [0.09, y, 0.09]);
    one.box(color, [0, y + 0.1, 0], [0.4, 0.2, 0.44]).wheel(color, [0, y + 0.2, 0], 0.2, 0.44);
    one.box(COLORS.barnHole, [0, y + 0.11, 0.225], [0.31, 0.17, 0.02]).wheel(COLORS.barnHole, [0, y + 0.2, 0.225], 0.155, 0.02);
    one.box(color, [0, y - 0.1, 0.25], [0.36, 0.2, 0.03], [0.2, 0, 0]);
    one.lump(snow, [0, y + 0.39, 0], [0.19, 0.04 + age * 0.07, 0.22]).lump(snow, [0, 0, 0], [0.3 + age * 0.12, 0.06 + age * 0.14, 0.26 + age * 0.1]);
    // Leaning a little more the longer they have stood there.
    k.add(one.geometry().rotateZ((i % 2 ? 1 : -1) * age * 0.14).rotateY(Math.atan2(stop.x - x, stop.z - z)).translate(x, 0, z));
  });
  const row = new Mesh(k.geometry(), material);
  row.castShadow = row.receiveShadow = true;
  return row;
}

/** The mailbox in Thimble's clearing: older than the eleven, crooked, its flap long gone. Nobody has been here for years. */
export function createDeadMailbox() {
  const k = new Kit();
  k.box(COLORS.woodDark, [0, 0.45, 0], [0.13, 0.9, 0.13], [0, 0, 0.1]);
  k.box(COLORS.stoneDark, [-0.08, 1.02, 0], [0.56, 0.28, 0.66]).wheel(COLORS.stoneDark, [-0.08, 1.16, 0], 0.28, 0.66);
  k.box(COLORS.barnHole, [-0.08, 1.03, 0.335], [0.44, 0.24, 0.02]).wheel(COLORS.barnHole, [-0.08, 1.16, 0.335], 0.22, 0.02);
  k.lump(COLORS.snow, [-0.08, 1.44, 0], [0.27, 0.12, 0.33]).lump(COLORS.snow, [0, 0, 0], [0.6, 0.24, 0.5]);
  const box = new Mesh(k.geometry().rotateZ(0.12), material);
  box.castShadow = box.receiveShadow = true;
  return box;
}

/** Planks an elf can stand on, in world coordinates; these stop a parcel. */
export function createBridgeGeometry([a, b]: [{ x: number; z: number }, { x: number; z: number }]) {
  return alongBridge(a, b, (k, at, turn, step) => k.box(step % 2 ? COLORS.wood : COLORS.crate, at, [0.4, 0.08, CONFIG.bridge.half * 2], turn), 0.46);
}

/** Ropes and knots; far too thin to stop one. */
function ropeGeometry([a, b]: [{ x: number; z: number }, { x: number; z: number }]) {
  return alongBridge(a, b, (k, [x, y, z], turn, step) => {
    const [ox, oz] = [Math.sin(turn[1]) * CONFIG.bridge.half, Math.cos(turn[1]) * CONFIG.bridge.half];
    for (const s of [-1, 1]) {
      k.box(COLORS.sack, [x + ox * s, y + 0.72, z + oz * s], [0.5, 0.05, 0.05], turn);
      if (step % 2) k.box(COLORS.sack, [x + ox * s, y + 0.36, z + oz * s], [0.04, 0.72, 0.04], turn);
    }
  }, 0.46);
}

function alongBridge(a: { x: number; z: number }, b: { x: number; z: number }, put: (k: Kit, at: V3, turn: V3, step: number) => void, every: number) {
  const k = new Kit();
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const count = Math.round(length / every);
  const turn: V3 = [0, Math.atan2(-(b.z - a.z), b.x - a.x), 0];
  for (let i = 0; i < count; i++) {
    const at = (i + 0.5) / count;
    put(k, [a.x + (b.x - a.x) * at, bridgeHeight(at) - 0.02, a.z + (b.z - a.z) * at], turn, i);
  }
  return k.geometry();
}

/** A rope bridge between two pines: `planks` stop parcels, the ropes don't. */
export function createBridge(ends: [{ x: number; z: number }, { x: number; z: number }]) {
  const planks = new Mesh(createBridgeGeometry(ends), material);
  const ropes = new Mesh(ropeGeometry(ends), material);
  planks.castShadow = ropes.castShadow = planks.receiveShadow = true;
  planks.userData.crates = true;
  return { planks, ropes };
}

/** The deck an elf rides on, in world coordinates; it stops a parcel. */
export function createBeltGeometry([a, b]: [{ x: number; z: number }, { x: number; z: number }]) {
  const { height, half } = CONFIG.belt;
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const k = new Kit().box(COLORS.iron, [0, height - 0.1, 0], [length, 0.2, half * 2]);
  for (const s of [-1, 1]) k.box(COLORS.brass, [0, height - 0.2, s * half], [length, 0.08, 0.1]);
  return k.geometry().rotateY(Math.atan2(-(b.z - a.z), b.x - a.x)).translate((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
}

/** A conveyor belt between two covers, still running after all these years. */
export class Belt {
  readonly root = new Group();
  readonly deck: Mesh;
  private slats: Mesh[] = [];
  private length: number;

  constructor(ends: [{ x: number; z: number }, { x: number; z: number }]) {
    const [a, b] = ends;
    this.length = Math.hypot(b.x - a.x, b.z - a.z);
    this.deck = new Mesh(createBeltGeometry(ends), material);
    this.deck.castShadow = this.deck.receiveShadow = true;
    this.deck.userData.crates = true;
    const slat = new Mesh(new Kit().box(COLORS.cream, [0, CONFIG.belt.height - 0.06, 0], [0.16, 0.1, CONFIG.belt.half * 2 + 0.06]).geometry(), material);
    const run = new Group();
    run.position.set(a.x, 0, a.z);
    run.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let i = 0; i < Math.floor(this.length / 0.62); i++) {
      const s = slat.clone();
      this.slats.push(s);
      run.add(s);
    }
    this.root.add(this.deck, run);
  }

  update(time: number) {
    this.slats.forEach((s, i) => (s.position.x = (i * 0.62 + time * CONFIG.belt.speed) % (this.slats.length * 0.62)));
  }
}

/** Whether a label can hang at this point of a giant pine without covering a hatch. */
export const clearOfHatches = (kind: BuildingKind) => {
  const hatches = kind === 'hollow' ? [hollow.low, hollow.high] : [hollow.high];
  return ({ x, y, z }: { x: number; y: number; z: number }) =>
    z < 0 || Math.abs(x) * hollow.wide > hollow.half + 0.35 || hatches.every(({ edge }) => y * hollow.tall < edge - 0.6 || y * hollow.tall > edge + hollow.opening + 0.55);
};

const make = { cottage: cottageGeometry, stall: stallGeometry, cart: cartGeometry, hollow: hollowGeometry, post: postGeometry, wall: wallGeometry, machine: machineGeometry, logs: logsGeometry, leftBank: bankGeometry(-1), rightBank: bankGeometry(1) };

/** What a parcel and the eye meet; the same shape on screen and in the rules. */
export const createBuildingGeometry = (kind: BuildingKind, { snow, tree }: Tints = COLORS) => make[kind](snow, tree);

const cache = new Map<string, BufferGeometry>();

/** One building with whatever opens in it. */
export class Building {
  readonly mesh: Mesh;
  private leaves: { leaf: Group; perch: string; turn: number; at: number; up?: boolean; rolls?: boolean }[] = [];
  private name: Mesh | null = null;

  constructor(kind: BuildingKind, tints: Tints, name: string) {
    let g = cache.get(kind);
    if (!g) cache.set(kind, (g = createBuildingGeometry(kind, tints)));
    this.mesh = new Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const tree = kind === 'hollow' || kind === 'post';
    // Parcels rustle through a pine; they knock on anything else.
    this.mesh.userData.crates = !tree;
    if (tree) {
      if (kind === 'hollow') this.flap('low hatch', hollow.low);
      this.flap('high hatch', hollow.high);
    }
    if (kind === 'machine') this.shutter();
    if (kind !== 'cottage') return;
    const { deep, door, window } = cottage;
    this.hinge('door', [door.x - 0.45, 1.02, deep + 0.09], 0.9, 1.98, 1, -1.9, COLORS.wood);
    this.hinge('window', [window.x - 0.43, window.edge + 0.5, deep + 0.1], 0.43, 1, 1, -2.8, COLORS.tealFaded);
    this.hinge('window', [window.x + 0.43, window.edge + 0.5, deep + 0.1], 0.43, 1, -1, 2.8, COLORS.tealFaded);
    this.name = fadedName(name);
    this.name.position.set(door.x, 2.36, deep + 0.13);
    const board = new Mesh(paint(new BoxGeometry(1, 0.27, 0.05).toNonIndexed(), COLORS.wood), material);
    board.position.set(door.x, 2.36, deep + 0.09);
    this.mesh.add(board, this.name);
    this.name.visible = false;
  }

  set readable(on: boolean) {
    if (this.name) this.name.visible = on;
  }

  private hinge(perch: string, [x, y, z]: V3, w: number, h: number, to: 1 | -1, turn: number, color: string) {
    const kit = new Kit().box(color, [(to * w) / 2, 0, 0], [w - 0.02, h, 0.06]);
    for (const s of [-1, 1]) kit.box(COLORS.woodDark, [(to * w) / 2, s * h * 0.33, 0.035], [w - 0.08, 0.09, 0.03]);
    const m = new Mesh(kit.geometry(), material);
    m.castShadow = true;
    const leaf = new Group();
    leaf.position.set(x, y, z);
    leaf.add(m);
    this.mesh.add(leaf);
    this.leaves.push({ leaf, perch, turn, at: 0 });
  }

  /** A hatch that swings out and up. */
  private flap(perch: string, { edge, front }: typeof hollow.low) {
    const [w, h] = [hollow.half * 2 - 0.12, hollow.opening - 0.06];
    const kit = new Kit().box(COLORS.tealFaded, [0, -h / 2, 0], [w, h, 0.07]);
    // Upright boards and a crossbar, painted like the shutters the elves left behind.
    for (const x of [-0.18, 0.18]) kit.box(COLORS.woodDark, [x, -h / 2, 0.036], [0.03, h, 0.02]);
    kit.box(COLORS.wood, [0, -h * 0.5, 0.05], [w - 0.04, 0.12, 0.04]);
    kit.box(COLORS.brass, [0, -h * 0.9, 0.06], [0.2, 0.06, 0.06]);
    const m = new Mesh(kit.geometry(), material);
    m.castShadow = true;
    const leaf = new Group();
    leaf.position.set(0, edge + hollow.opening - 0.03, front + 0.12);
    leaf.add(m);
    this.mesh.add(leaf);
    this.leaves.push({ leaf, perch, turn: -2.5, at: 0, up: true });
  }

  /** Iron slats that roll up out of the way. */
  private shutter() {
    const { edge, tall, wide } = machine.shutter;
    const kit = new Kit();
    for (let i = 0; i < 6; i++) kit.box(i % 2 ? COLORS.stone : COLORS.stoneDark, [0, -(i + 0.5) * (tall / 6), 0], [wide - 0.04, tall / 6 - 0.02, 0.06]);
    kit.box(COLORS.brass, [0, -tall + 0.05, 0.04], [wide - 0.04, 0.1, 0.06]);
    const m = new Mesh(kit.geometry(), material);
    const leaf = new Group();
    leaf.position.set(0, edge + tall, machine.deep + 0.08);
    leaf.add(m);
    this.mesh.add(leaf);
    this.leaves.push({ leaf, perch: 'shutter', turn: 0, at: 0, rolls: true });
  }

  /** Doors and shutters swing open where someone is about to show himself. */
  update(dt: number, stirring: (Perch | undefined)[], cover: Perch[]) {
    for (const l of this.leaves) {
      const open = stirring.some((p) => p && p.name === l.perch && cover.includes(p));
      l.at = Math.min(1, Math.max(0, l.at + (open ? dt / 0.22 : -dt / 0.35)));
      if (l.rolls) l.leaf.scale.y = 1 - 0.93 * l.at * (2 - l.at);
      else l.leaf.rotation[l.up ? 'x' : 'y'] = l.turn * l.at * (2 - l.at);
    }
  }
}
