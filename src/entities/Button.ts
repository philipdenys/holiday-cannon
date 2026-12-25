import { CylinderGeometry, Group, RingGeometry } from 'three';
import { COLORS } from '../scene/palette';
import { createKeepsake, createParcel } from './Cannon';
import { createHead } from './ElfView';
import { ball, box, clamp, mesh } from './parts';

const torso = new CylinderGeometry(0.19, 0.3, 0.42, 8);
const limb = new CylinderGeometry(0.075, 0.09, 0.26, 6).translate(0, -0.13, 0);
const scarf = new CylinderGeometry(0.24, 0.26, 0.13, 8);

/** Height of his seat on the sledge, below the camera. */
const SEAT = -1.17;

/** Button, the first elf she hit. He rides on the sledge, studies blank labels and points at anything that giggles. */
export class Button {
  readonly root = new Group();
  private face = createHead();
  private arms: Group[] = [];
  private parcel = createParcel(1.1);
  /** Seconds until he has climbed aboard. */
  boarding = 0;
  private clock = 0;
  private pointing = 0;
  private side = 0;
  private cheering = 0;
  private showing = 0;
  /** An old postmark beside the label, too faded to read. */
  private stamp = new Group();
  private turn = 0;
  /** The oldest parcel stands beside him, and goes up beside his hat for as long as he shows it. */
  private bow = createKeepsake();
  private bowing = 0;
  private bowUp = 0;
  /** Seconds since he began to wonder whether there is one for him, or null. */
  wondering: number | null = null;

  constructor() {
    const { root, face } = this;
    // Left of the cannon, low enough to stay out of the trees.
    root.position.set(-1.2, SEAT, -2.35);
    root.scale.setScalar(0.43);
    root.add(mesh(torso, COLORS.elfCoat, 0, 0.38, 0), mesh(scarf, COLORS.mitten, 0, 0.61, 0));
    const end = mesh(box, COLORS.mitten, 0.14, 0.45, 0.25, 0.13, 0.32, 0.04);
    end.rotation.x = -0.25;
    root.add(end);
    for (const s of [-1, 1]) {
      const arm = new Group();
      arm.position.set(s * 0.22, 0.54, 0);
      arm.add(mesh(limb, COLORS.elfCoat), mesh(ball, COLORS.leather, 0, -0.3, 0, 0.09));
      this.arms.push(arm);
      root.add(arm);
    }
    face.head.position.y = 0.92;
    face.mouth.visible = face.tongue.visible = false;
    // Two sizes too big, and over one eye.
    face.hat[0].position.set(0.05, 0.08, 0.02);
    face.hat[0].rotation.set(0.12, 0, -0.3);
    face.hat[0].scale.setScalar(1.2);
    this.parcel.position.set(0, 0.5, 0.42);
    const ring = mesh(new RingGeometry(0.034, 0.042, 14), COLORS.red);
    this.stamp.add(ring, mesh(new RingGeometry(0.02, 0.024, 12), COLORS.red));
    for (const y of [-0.014, 0, 0.014]) this.stamp.add(mesh(box, COLORS.red, 0.052, y, 0, 0.05, 0.004, 0.002));
    this.stamp.scale.setScalar(1.5);
    this.stamp.position.set(0.088, 0.02, 0.134);
    this.stamp.rotation.z = Math.PI + 0.25;
    this.stamp.visible = false;
    this.parcel.add(this.stamp);
    this.bow.visible = false;
    root.add(face.head, this.parcel, this.bow);
    // He is part of the view, like the cannon, and casts no shadow on the snow.
    root.traverse((o) => (o.castShadow = false));
  }

  /** Something giggled over there: -1 far left, 1 far right. */
  point(side: number) {
    this.pointing = 1.1;
    this.side = Math.max(-1, Math.min(1, side));
  }

  /** Holds the parcel up to Tove, with the stamp towards her. */
  showStamp() {
    this.showing = 5;
    this.stamp.visible = true;
  }

  /** Holds up the parcel with the double bow, and puts it back. */
  showBow() {
    this.bowing = 4;
  }

  set keepsake(on: boolean) {
    this.bow.visible = on;
  }

  reset() {
    this.pointing = this.cheering = this.showing = this.bowing = this.bowUp = 0;
    this.wondering = null;
    this.stamp.visible = false;
  }

  /** Between its place on the sledge, whichever way he turns, and his raised hand. */
  private placeBow() {
    const k = this.bowUp;
    const { y } = this.root.rotation;
    // The spot on the sledge is given as the view sees it: to his right, near the cannon.
    const [x, z] = [1.02, 0.25];
    const rest = { x: x * Math.cos(y) - z * Math.sin(y), z: x * Math.sin(y) + z * Math.cos(y) };
    this.bow.position.set(rest.x + (0.78 - rest.x) * k, 0.42 + 0.6 * k, rest.z + (0.3 - rest.z) * k);
    this.bow.rotation.set(0.25 * (1 - k), (0.3 - y) * (1 - k), Math.sin(this.clock * 3) * 0.05 * k);
    this.bow.scale.setScalar(2 + 0.4 * k);
  }

  cheer() {
    this.cheering = 0.9;
  }

  update(dt: number) {
    this.clock += dt;
    const c = this.clock;
    this.pointing = Math.max(0, this.pointing - dt);
    this.cheering = Math.max(0, this.cheering - dt);
    this.showing = Math.max(0, this.showing - dt);
    this.bowing = Math.max(0, this.bowing - dt);
    const bowing = this.bowing > 0;
    if (bowing) this.cheering = 0;
    const showing = (this.showing > 0 || bowing) && !this.cheering;
    if (showing) this.pointing = 0;
    const busy = this.pointing > 0 || this.cheering > 0;
    // Facing the trees is a turn of pi; his face shows a little more while he reads.
    const goal = showing ? 0.35 : this.pointing > 0 ? Math.PI - this.side * 0.75 : this.cheering > 0 ? 0.4 : 0.75 + Math.sin(c * 0.5) * 0.12;
    this.turn += (goal - this.turn) * Math.min(1, dt * 14);
    this.root.rotation.y = this.turn;
    this.boarding = Math.max(0, this.boarding - dt);
    this.root.position.y = SEAT - this.boarding ** 2 * 2.5 + (this.cheering > 0 ? Math.abs(Math.sin(c * 13)) * 0.09 : 0);
    this.parcel.visible = !busy && !bowing;
    this.bowUp += ((bowing ? 1 : 0) - this.bowUp) * Math.min(1, dt * 8);
    this.placeBow();
    // Turns the parcel round and round, in case the name is on the other side.
    const flip = clamp((Math.sin(c * 0.9) - 0.55) * 4);
    this.parcel.rotation.set(0.9 + Math.sin(c * 1.7) * 0.12, flip * Math.PI, 0);
    // Up beside his hat, where she can see it over the edge of the sledge.
    this.parcel.position.set(showing ? 0.78 : 0, showing ? 1.02 : 0.5, showing ? 0.3 : 0.42);
    this.parcel.scale.setScalar(showing ? 2.5 : 1.1);
    if (showing) this.parcel.rotation.set(-0.1, 0, Math.sin(c * 3) * 0.05);
    this.arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      if (this.cheering > 0) a.rotation.set(0, 0, s * (2.5 + Math.sin(c * 20) * 0.2));
      else if (this.pointing > 0) a.rotation.set(i ? -1.55 : 0, 0, s * 0.25);
      else if (showing) a.rotation.set(-0.3, 0, i ? 2 : -0.35);
      else a.rotation.set(-1.15, 0, -s * 0.35);
    });
    this.face.head.rotation.set(busy ? -0.05 : 0.3, 0, busy ? 0 : Math.sin(c * 1.1) * 0.12);
    this.face.mouth.visible = this.cheering > 0;
    this.face.smile.visible = !this.face.mouth.visible;
    this.face.hat[0].rotation.x = this.wondering === null ? 0.12 : -0.2;
    if (this.wondering !== null) {
      // First the parcels behind him, then his own scarf, and he takes hold of the end of it.
      const down = clamp((this.wondering - 1.5) / 0.6);
      this.turn = 1.25 - 0.75 * down;
      this.root.rotation.y = this.turn;
      this.parcel.visible = false;
      this.face.head.rotation.set(0.05 + 0.2 * down, 0, 0);
      this.arms[0].rotation.set(-0.15, 0, -0.2);
      this.arms[1].rotation.set(-0.3 - 0.75 * down, 0, 0.2 - 0.55 * down);
    }
    this.face.hat.forEach((h, i) => i && (h.rotation.z = -0.45 + Math.sin(c * 3 + i) * 0.05));
  }
}
