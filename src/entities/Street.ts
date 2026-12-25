import { BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry } from 'three';
import { CONFIG } from '../game/config';
import type { StreetLight } from '../game/StreetLight';
import { COLORS } from '../scene/palette';
import { box, mesh } from './parts';

export const glow = new MeshBasicMaterial({ color: COLORS.lantern, fog: false });
const unlit = new MeshBasicMaterial({ color: '#2A3048' });
const pools = [0.26, 0.34].map((opacity) => new MeshBasicMaterial({ color: COLORS.lantern, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
const disc = new CircleGeometry(1, 14).rotateX(-Math.PI / 2);
const ARM = CONFIG.streetLight.arm;

/** Light on the snow: two flat discs, no gradient. */
export function createPool(...sizes: number[]) {
  const pool = new Group();
  sizes.forEach((size, i) => {
    const p = new Mesh(disc, pools[i]);
    p.scale.setScalar(size);
    p.position.y = 0.035 + i * 0.01;
    pool.add(p);
  });
  return pool;
}

const post = new CylinderGeometry(0.07, 0.11, 1, 6).translate(0, 0.5, 0);
export const roof = new CylinderGeometry(0.03, 0.3, 0.2, 6);
export const glass = new CylinderGeometry(0.2, 0.15, 0.4, 6);

/** A street lantern. Its light is painted on the snow: the scene keeps to two real lights. */
export class Lantern {
  readonly root = new Group();
  private lamp = new Group();
  private pool = createPool(2.5, 1.5);
  private phase = Math.random() * 6;
  private shine = new Mesh(glass, glow);
  /** The power is out: it only burns while it swings. */
  dark = false;

  constructor(readonly light: StreetLight) {
    this.root.position.set(light.foot.x, 0, light.foot.z);
    // The arm reaches towards the middle of the view.
    this.root.rotation.y = light.stop.yaw + (light.arm < 0 ? Math.PI : 0);
    this.root.add(mesh(post, COLORS.woodDark, 0, 0, 0, 1, 3.5, 1), mesh(box, COLORS.woodDark, 0.34, 3.4, 0, 0.8, 0.09, 0.09));
    const brace = mesh(box, COLORS.woodDark, 0.2, 3.17, 0, 0.5, 0.06, 0.06);
    brace.rotation.z = 0.8;
    // Snow on the arm and the lamp.
    this.root.add(brace, mesh(box, COLORS.snow, 0.34, 3.47, 0, 0.7, 0.06, 0.12));
    this.lamp.position.set(ARM, 3.36, 0);
    const { shine } = this;
    shine.position.y = -0.5;
    this.lamp.add(mesh(box, COLORS.iron, 0, -0.1, 0, 0.02, 0.2, 0.02), mesh(roof, COLORS.brass, 0, -0.22, 0), shine, mesh(box, COLORS.brass, 0, -0.72, 0, 0.3, 0.05, 0.3));
    this.root.add(this.lamp, this.pool);
  }

  update(time: number) {
    const { t, reach, target } = this.light;
    const lit = !this.dark || reach > 0;
    this.shine.material = lit ? glow : unlit;
    this.pool.visible = lit;
    // A hit sends it swinging hard, dying down until it can be hit again.
    const kick = t < CONFIG.streetLight.rest ? Math.sin(t * 6) * 0.95 * Math.exp(-t * 0.7) : 0;
    const sway = Math.sin(time * 1.3 + this.phase) * 0.07 + kick;
    this.lamp.rotation.z = sway;
    this.pool.position.set(ARM + sway * 2.6, 0, 0);
    if (!target || !reach) return;
    // The light jumps to the hiding place first, then settles back.
    const { foot, stop, arm } = this.light;
    const [dx, dz] = [target.x - foot.x, target.z - foot.z];
    const [sin, cos] = [Math.sin(stop.yaw), Math.cos(stop.yaw)];
    this.pool.position.x += ((dx * cos - dz * sin) * arm - this.pool.position.x) * reach;
    this.pool.position.z = (dx * sin + dz * cos) * arm * reach;
  }
}

/** Elves who once lived along Lantern Row, three to a stop. */
export const NAMES = [['Bramble', 'Tansy', 'Pip'], ['Nutmeg', 'Clove', 'Fern'], ['Sorrel', 'Figgy', 'Juniper']];

const board = new BoxGeometry(0.84, 0.36, 0.035);
const stick = new CylinderGeometry(0.02, 0.024, 0.6, 6);
/** What a Frank leaves on a name: a red ring and a bar across it. */
export function createVoidStamp() {
  const g = new Group();
  g.add(mesh(new TorusGeometry(0.15, 0.022, 4, 14), COLORS.red), mesh(new BoxGeometry(0.62, 0.05, 0.02), COLORS.red));
  g.position.set(0.04, 0.42, 0.04);
  g.rotation.z = 0.28;
  return g;
}

/** A sign with a name on it, held up by its stick: this is who I am, and I live here. */
export function createNameSign(name: string) {
  const g = new Group();
  const ink = fadedName(name, COLORS.navy, 1);
  ink.position.set(0, 0.42, 0.024);
  g.add(mesh(stick, COLORS.woodDark, 0, 0.05, 0), mesh(board, COLORS.label, 0, 0.42, 0), ink);
  return g;
}

const inked = new Map<string, MeshBasicMaterial>();
/** What was painted on a board, as far as it can still be read. */
export function fadedName(name: string, color = COLORS.cream, opacity = 0.62) {
  const plane = new PlaneGeometry(0.88, 0.22);
  const known = inked.get(name + color);
  if (known) return new Mesh(plane, known);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const font = "54px 'Patrick Hand'";
  const draw = () => {
    g.clearRect(0, 0, 256, 64);
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(name, 128, 34, 244);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts.load(font).then(draw);
  const material = new MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false });
  inked.set(name + color, material);
  return new Mesh(plane, material);
}

/** A worn signpost. Most have weathered to a scratch; on the oldest ones the names of elves still show. */
export class Signpost {
  readonly root = new Group();
  private scratches = new Group();
  private names = new Group();

  constructor(turn: number, names: readonly string[]) {
    const g = this.root;
    g.add(mesh(post, COLORS.woodDark, 0, 0, 0, 0.9, 1.85, 0.9));
    [[1.6, 0.24, 0.05], [1.2, -0.2, -0.07], [0.82, 0.18, 0.03]].forEach(([y, x, tilt], i) => {
      const board = mesh(box, i % 2 ? COLORS.woodDark : COLORS.wood, x, y, 0.09, 1.1 - i * 0.06, 0.28, 0.05);
      const scratch = mesh(box, '#7F5F47', x, y, 0.118, 0.5 - i * 0.1, 0.035, 0.01);
      const name = fadedName(names[i]);
      name.position.set(x, y, 0.12);
      board.rotation.z = scratch.rotation.z = name.rotation.z = tilt;
      g.add(board);
      this.scratches.add(scratch);
      this.names.add(name);
    });
    g.add(mesh(box, COLORS.snow, 0.24, 1.76, 0.09, 0.9, 0.06, 0.1), this.scratches, this.names);
    g.rotation.y = turn;
    this.readable = false;
  }

  set readable(on: boolean) {
    this.names.visible = on;
    this.scratches.visible = !on;
  }
}
