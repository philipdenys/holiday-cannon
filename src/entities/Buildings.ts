import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../game/config';
import type { BuildingKind, Perch } from '../game/route';
import { COLORS } from '../scene/palette';
import { fadedName } from './Street';
import { paint } from './tree';

const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
type V3 = [number, number, number];

/** Painted boxes and lumps, gathered into one mesh. +z faces the player, +x is the player's right. */
class Kit {
  private parts: BufferGeometry[] = [];

  box(color: string, [x, y, z]: V3, [w, h, d]: V3, [rx, ry, rz]: V3 = [0, 0, 0]) {
    this.parts.push(paint(new BoxGeometry(w, h, d).toNonIndexed().rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), color));
    return this;
  }

  lump(color: string, [x, y, z]: V3, [w, h, d]: V3) {
    this.parts.push(paint(new IcosahedronGeometry(1, 1).scale(w, h, d).translate(x, y, z), color));
    return this;
  }

  wheel(color: string, [x, y, z]: V3, r: number) {
    this.parts.push(paint(new CylinderGeometry(r, r, 0.12, 10).toNonIndexed().rotateX(Math.PI / 2).translate(x, y, z), color));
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

const { cottage, stall, cart } = CONFIG.buildings;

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

const make = { cottage: cottageGeometry, stall: stallGeometry, cart: cartGeometry };

/** What a parcel and the eye meet; the same shape on screen and in the rules. */
export const createBuildingGeometry = (kind: BuildingKind, snow: string = COLORS.snow) => make[kind](snow);

const cache = new Map<string, BufferGeometry>();

/** One building with whatever opens in it. */
export class Building {
  readonly mesh: Mesh;
  private leaves: { leaf: Group; perch: string; turn: number; at: number }[] = [];
  private name: Mesh | null = null;

  constructor(kind: BuildingKind, snow: string, name: string) {
    let g = cache.get(kind);
    if (!g) cache.set(kind, (g = createBuildingGeometry(kind, snow)));
    this.mesh = new Mesh(g, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.userData.crates = true;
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

  /** Doors and shutters swing open where someone is about to show himself. */
  update(dt: number, stirring: (Perch | undefined)[], cover: Perch[]) {
    for (const l of this.leaves) {
      const open = stirring.some((p) => p && p.name === l.perch && cover.includes(p));
      l.at = Math.min(1, Math.max(0, l.at + (open ? dt / 0.22 : -dt / 0.35)));
      l.leaf.rotation.y = l.turn * l.at * (2 - l.at);
    }
  }
}
