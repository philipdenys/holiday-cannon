import { ConeGeometry, Group, Mesh } from 'three';
import type { SnowLoad } from '../game/SnowLoad';
import { COLORS } from '../scene/palette';
import { ball, box, mesh } from './parts';

/** Points along +x, thick end at the trunk. */
const bough = new ConeGeometry(0.62, 2.5, 7).rotateZ(-Math.PI / 2).translate(1.25, 0, 0);

/** A lump of snow, on its branch or on its way down. */
export function createLump(color: string = COLORS.snow) {
  const g = new Group();
  g.add(mesh(ball, color, 0, 0, 0, 0.5, 0.27, 0.46), mesh(ball, color, -0.42, 0.04, 0.05, 0.4, 0.24, 0.4), mesh(ball, color, -0.1, 0.17, 0, 0.32, 0.2, 0.28));
  return g;
}

/** Snow around someone's boots, up to his neck when he is an elf. */
export function createPile() {
  const g = new Group();
  g.add(mesh(ball, COLORS.snow, 0, 0.1, 0, 0.52, 0.42, 0.46), mesh(ball, COLORS.snow, 0.3, 0.03, 0.18, 0.3, 0.2, 0.26), mesh(ball, COLORS.snow, -0.32, 0.03, 0.12, 0.28, 0.22, 0.26));
  return g;
}

/** A branch that sags under its snow and springs up once it is free. */
export class SnowLoadView {
  readonly root = new Group();
  private arm = new Group();
  private lump: Group;
  private angle = 0;
  private speed = 0;
  private clock = Math.random() * 9;

  constructor(private load: SnowLoad, colors: { tree: string; snow: string } = COLORS) {
    this.lump = createLump(colors.snow);
    const { x, z } = load.stop.trees[load.cover];
    const { rx, rz } = load.stop.frames[load.cover];
    const { y } = load.position;
    this.root.position.set(x, y - 0.12, z);
    this.root.rotation.y = Math.atan2(-rz * load.side, rx * load.side);
    // On a building it is a board sticking out from under the roof.
    const kind = load.stop.buildings?.[load.cover];
    const built = !!kind && kind !== 'hollow' && kind !== 'post';
    const needles: Mesh = built ? mesh(box, COLORS.woodDark, 1, 0, 0, 2.2, 0.12, 0.5) : mesh(bough, colors.tree);
    if (!built) needles.scale.set(1, 0.62, 0.9);
    this.arm.position.x = 0.35;
    this.lump.position.set(Math.hypot(load.position.x - x, load.position.z - z) - 0.35, 0.24, 0);
    this.arm.add(needles, this.lump);
    this.root.add(this.arm);
    this.update(0);
    this.angle = this.rest;
  }

  private get rest() {
    return this.load.ready ? -0.1 : 0.28 - 0.38 * this.load.size;
  }

  update(dt: number) {
    this.clock += dt;
    this.speed += ((this.rest - this.angle) * 160 - this.speed * 7) * dt;
    this.angle += this.speed * dt;
    // A slow nod now and then says: this one is loose.
    const nod = this.load.ready ? Math.max(0, Math.sin(this.clock * 1.3)) * Math.sin(this.clock * 9) * 0.03 : 0;
    this.arm.rotation.z = this.angle + nod;
    // Fresh snow only shows once there is a fair amount of it.
    const grown = Math.max(0, (this.load.size - 0.4) / 0.6);
    this.lump.visible = grown > 0;
    this.lump.scale.setScalar(Math.max(0.01, grown));
  }
}
