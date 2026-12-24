import { CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { COLORS } from '../scene/palette';
import { box, mesh } from './parts';

const glow = new MeshBasicMaterial({ color: COLORS.lantern, fog: false });
const pools = [0.26, 0.34].map((opacity) => new MeshBasicMaterial({ color: COLORS.lantern, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
const disc = new CircleGeometry(1, 14).rotateX(-Math.PI / 2);
const post = new CylinderGeometry(0.07, 0.11, 1, 6).translate(0, 0.5, 0);
const roof = new CylinderGeometry(0.03, 0.3, 0.2, 6);
const glass = new CylinderGeometry(0.2, 0.15, 0.4, 6);

/** A street lantern. Its light is painted on the snow: the scene keeps to two real lights. */
export class Lantern {
  readonly root = new Group();
  private lamp = new Group();
  private pool = new Group();
  private phase = Math.random() * 6;

  constructor() {
    this.root.add(mesh(post, COLORS.woodDark, 0, 0, 0, 1, 3.5, 1), mesh(box, COLORS.woodDark, 0.34, 3.4, 0, 0.8, 0.09, 0.09));
    const brace = mesh(box, COLORS.woodDark, 0.2, 3.17, 0, 0.5, 0.06, 0.06);
    brace.rotation.z = 0.8;
    // Snow on the arm and the lamp.
    this.root.add(brace, mesh(box, COLORS.snow, 0.34, 3.47, 0, 0.7, 0.06, 0.12));
    this.lamp.position.set(0.66, 3.36, 0);
    const light = new Mesh(glass, glow);
    light.position.y = -0.5;
    this.lamp.add(mesh(box, COLORS.iron, 0, -0.1, 0, 0.02, 0.2, 0.02), mesh(roof, COLORS.brass, 0, -0.22, 0), light, mesh(box, COLORS.brass, 0, -0.72, 0, 0.3, 0.05, 0.3));
    for (const [i, size] of [2.5, 1.5].entries()) {
      const p = new Mesh(disc, pools[i]);
      p.scale.setScalar(size);
      p.position.y = 0.035 + i * 0.01;
      this.pool.add(p);
    }
    this.pool.position.x = 0.66;
    this.root.add(this.lamp, this.pool);
  }

  update(time: number) {
    const sway = Math.sin(time * 1.3 + this.phase) * 0.07;
    this.lamp.rotation.z = sway;
    this.pool.position.x = 0.66 + sway * 2.6;
  }
}

/** Worn signposts. Whatever was written on them has faded. */
export function createSignpost(turn: number) {
  const g = new Group();
  g.add(mesh(post, COLORS.woodDark, 0, 0, 0, 0.9, 1.75, 0.9));
  [[1.5, 0.22, 0.05], [1.18, -0.18, -0.07], [0.88, 0.16, 0.03]].forEach(([y, x, tilt], i) => {
    const board = mesh(box, i % 2 ? COLORS.woodDark : COLORS.wood, x, y, 0.09, 0.95 - i * 0.12, 0.22, 0.05);
    board.rotation.z = tilt;
    g.add(board);
    const faded = mesh(box, '#7F5F47', x, y, 0.118, 0.5 - i * 0.1, 0.035, 0.01);
    faded.rotation.z = tilt;
    g.add(faded);
  });
  g.add(mesh(box, COLORS.snow, 0.22, 1.63, 0.09, 0.8, 0.06, 0.1));
  g.rotation.y = turn;
  return g;
}
