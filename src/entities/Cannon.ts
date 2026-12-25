import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, TorusGeometry, Vector3 } from 'three';
import { CONFIG } from '../game/config';
import { flat } from '../scene/materials';
import type { SkinId } from '../game/Skins';
import { COLORS } from '../scene/palette';
import { createDress } from './CannonSkins';

const box = new BoxGeometry(1, 1, 1);
const ball = new IcosahedronGeometry(1, 1);
const tube = (r1: number, r2: number, h: number, sides = 10) => new CylinderGeometry(r1, r2, h, sides).rotateX(-Math.PI / 2);

function part(g: BufferGeometry, color: string, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const m = new Mesh(g, flat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

/** The plain brown parcel with its blank label. */
export function createParcel(size = 1) {
  const g = new Group();
  g.add(part(box, COLORS.parcel, 0, 0, 0, 0.3, 0.2, 0.26));
  // Paper folds: thin darker creases, not a ribbon.
  g.add(part(box, '#B58B5F', 0, 0, 0, 0.302, 0.006, 0.262));
  g.add(part(box, COLORS.label, 0.03, 0.1, 0.02, 0.14, 0.006, 0.09), part(box, COLORS.label, 0.02, 0.01, 0.131, 0.13, 0.08, 0.004));
  g.scale.setScalar(size);
  return g;
}

/** The oldest parcel in the shed. Elves tied it, with cream string and a double bow; it goes out last of all. */
export function createKeepsake() {
  const g = createParcel();
  g.add(part(box, COLORS.cream, 0, 0, 0, 0.022, 0.212, 0.272), part(box, COLORS.cream, 0, 0, 0, 0.312, 0.212, 0.022), part(ball, COLORS.cream, 0, 0.12, 0, 0.022));
  const loop = new TorusGeometry(0.042, 0.011, 4, 8);
  for (const s of [-1, 1]) {
    for (const [out, up, turn] of [[0.05, 0.128, 0.25], [0.034, 0.168, 0.95]]) {
      const l = part(loop, COLORS.cream, s * out, up, 0, 1.25, 0.8, 1.2);
      l.rotation.z = s * turn;
      g.add(l);
    }
    const end = part(box, COLORS.cream, s * 0.035, 0.108, 0.05, 0.014, 0.008, 0.1);
    end.rotation.y = s * 0.5;
    g.add(end);
  }
  return g;
}

/** Of the whole thing, against the camera, in a wide window. */
const HEIGHT = 0.06;

/** Cannon, mittens, rack and sledge front. Sits just in front of the camera. */
export class Cannon {
  readonly root = new Group();
  private pivot = new Group();
  private barrel = new Group();
  private rack: Group[] = [];
  /** Once the rack is empty: the parcel with the double bow, when it is there. */
  private last = createKeepsake();
  single = false;
  private muzzle = new Group();
  /** All made at the start, so changing never makes the game stutter. */
  private dresses = { plain: createDress('plain'), sunday: createDress('sunday'), night: createDress('night'), cosy: createDress('cosy'), notes: createDress('notes') } satisfies Record<SkinId, unknown>;
  private clock = 0;
  /** How hard the lantern of the night shift still swings. */
  private swing = 0;
  private recoil = 0;
  private fitted = HEIGHT;
  /** Tove's right hand, on the handle or on top of the parcels. */
  private hand = new Group();
  private resting = new Group();

  constructor() {
    const { root, pivot, barrel, muzzle } = this;
    root.position.set(0, HEIGHT, -0.75);
    pivot.position.set(0.42, -0.86, -2.35);
    // Built pointing down -z, the way the camera looks.
    for (const { root } of Object.values(this.dresses)) barrel.add(root);
    this.wear('plain');
    barrel.add(part(tube(0.15, 0.15, 0.02), COLORS.woodDark, 0, 0, -1.055));
    barrel.add(part(ball, COLORS.iron, 0, 0, 0.42, 0.085));
    const loop = new TorusGeometry(0.075, 0.024, 4, 7);
    for (const s of [-1, 1]) {
      const l = part(loop, COLORS.red, s * 0.085, 0.27, -0.62, 1.1, 0.8, 1.6);
      l.rotation.z = s * 0.45;
      barrel.add(l);
    }
    barrel.add(part(ball, COLORS.red, 0, 0.235, -0.62, 0.05), part(tube(0.214, 0.218, 0.06), COLORS.red, 0, 0, -0.62));
    muzzle.position.z = -1.1;
    barrel.add(muzzle);

    // Mittens on the handles
    for (const s of [-1, 1]) {
      const handle = part(new CylinderGeometry(0.035, 0.035, 0.3, 7).rotateZ(Math.PI / 2), COLORS.woodDark, s * 0.33, -0.04, 0.22);
      const hand = s === 1 ? this.hand : new Group();
      hand.position.set(s * 0.43, -0.03, 0.24);
      hand.add(part(ball, COLORS.mitten, 0, 0, 0, 0.115, 0.1, 0.13), part(ball, COLORS.mitten, -s * 0.085, 0.045, 0.02, 0.05, 0.045, 0.07));
      const sleeve = part(new CylinderGeometry(0.12, 0.17, 0.62, 8), COLORS.coat, s * 0.05, -0.21, 0.36);
      sleeve.rotation.set(-1.0, 0, s * 0.18);
      hand.add(sleeve);
      if (s === -1) {
        // Mended with red string
        for (let i = 0; i < 4; i++) {
          const stitch = part(box, COLORS.red, -0.045 + i * 0.03, 0.098 - Math.abs(i - 1.5) * 0.006, -0.01 + i * 0.016, 0.01, 0.012, 0.05);
          stitch.rotation.y = 0.5;
          hand.add(stitch);
        }
      }
      barrel.add(handle, hand);
    }
    pivot.add(barrel);

    // Mount and sledge front
    root.add(pivot);
    root.add(part(box, COLORS.woodDark, 0.42, -1.16, -2.35, 0.22, 0.42, 0.4));
    for (let i = 0; i < 5; i++) root.add(part(box, i % 2 ? COLORS.wood : COLORS.woodDark, -0.36 + i * 0.42, -1.4, -2.3, 0.4, 0.08, 1.5));

    // Low rack with exactly five parcels
    const rack = new Group();
    rack.position.set(1.38, -1.25, -2.5);
    rack.rotation.y = -0.28;
    rack.scale.setScalar(0.88);
    rack.add(part(box, COLORS.iron, 0.02, -0.02, 0, 1.02, 0.04, 0.36));
    for (const s of [-1, 1]) rack.add(part(box, COLORS.iron, 0.02 + s * 0.5, 0.1, 0, 0.03, 0.26, 0.36));
    const spots = [[-0.31, 0.1], [0.02, 0.1], [0.35, 0.1], [-0.15, 0.31], [0.19, 0.31]];
    spots.forEach(([x, y]) => {
      const p = createParcel();
      p.position.set(x, y, 0);
      this.rack.push(p);
      rack.add(p);
    });
    this.last.scale.setScalar(1.5);
    this.last.position.set(0.02, 0.17, 0);
    this.last.visible = false;
    rack.add(this.last);
    // Only during the twist: her arm comes from the driver's side.
    const toShoulder = new Vector3(-0.75, 0.42, 0.5).normalize();
    const sleeve = part(new CylinderGeometry(0.11, 0.2, 1.8, 8), COLORS.coat);
    sleeve.position.copy(toShoulder).multiplyScalar(0.98);
    sleeve.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), toShoulder);
    this.resting.add(part(ball, COLORS.mitten, 0, 0, 0, 0.12, 0.08, 0.14), part(ball, COLORS.mitten, -0.1, 0, -0.01, 0.05, 0.045, 0.08), sleeve);
    this.resting.visible = false;
    rack.add(this.resting);
    root.add(rack);
  }

  /** Changes how she looks and nothing else. `all` shows every skin at once, to have them ready. */
  wear(id: SkinId | 'all') {
    for (const [name, { root }] of Object.entries(this.dresses)) root.visible = id === 'all' || name === id;
  }

  /** 0: both hands on the cannon. 1: one of them lies on the top parcel. */
  rest(k: number) {
    this.hand.visible = k === 0;
    this.resting.visible = k > 0;
    const rise = 1 - k * (2 - k);
    this.resting.position.set(0.17 - rise * 0.35, 0.49 + rise * 0.4, 0.02 + rise * 0.5);
  }

  muzzlePosition(out = new Vector3()) {
    return this.muzzle.getWorldPosition(out);
  }

  /** Keeps the sledge at the bottom edge when the window is tall. */
  fit(tanHalfFov: number, tanBase: number) {
    this.root.position.y = this.fitted = HEIGHT - (tanHalfFov - tanBase) * 3.1;
  }

  /** At its own height again while the view is elsewhere, whatever the window. */
  set level(on: boolean) {
    this.root.position.y = on ? HEIGHT : this.fitted;
  }

  /** Out of view below the edge, from 1 to 0. */
  set sunk(k: number) {
    this.root.position.y = this.fitted - 2.2 * k;
  }

  fire() {
    this.recoil = 1;
    this.swing = 1;
  }

  /** Points the barrel at a world position and shows the parcels that are left. */
  update(dt: number, target: Vector3, ammo: number, reloadLeft: number) {
    this.recoil = Math.max(0, this.recoil - dt * 5);
    this.clock += dt;
    this.swing *= Math.exp(-dt * 1.8);
    this.dresses.night.lamp?.rotation.set(Math.sin(this.clock * 8) * 0.75 * this.swing, 0, Math.sin(this.clock * 1.7) * 0.05);
    // Object3D.lookAt points +z at the target; the barrel is built along -z.
    this.pivot.lookAt(target);
    this.pivot.rotateY(Math.PI);
    const kick = this.recoil * this.recoil;
    const reload = reloadLeft > 0 ? 1 - reloadLeft / CONFIG.cannon.reload : 0;
    const breath = Math.sin(reload * Math.PI);
    this.barrel.position.z = kick * 0.22;
    this.barrel.rotation.x = kick * 0.12 - breath * 0.22;
    const puff = 1 + breath * 0.05 + kick * 0.04;
    this.barrel.scale.set(puff, puff, 1);
    this.last.visible = this.single && ammo > 0;
    this.rack.forEach((p, i) => {
      // Parcels drop back in one by one during the reload.
      const shown = this.single ? false : reloadLeft > 0 ? i < ammo || reload > 0.25 + i * 0.14 : i < ammo;
      const s = p.scale.x + ((shown ? 1 : 0) - p.scale.x) * Math.min(1, dt * 22);
      p.scale.setScalar(Math.max(s, 0.001));
      p.visible = s > 0.03;
    });
  }
}
