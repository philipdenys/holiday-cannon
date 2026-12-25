import { CylinderGeometry, Group, Vector3 } from 'three';
import { CONFIG, type ElfKind } from '../game/config';
import type { Hat, ThimbleBrain } from '../game/ThimbleBrain';
import type { Twist } from '../game/Twist';
import { addOutline } from '../scene/outline';
import { COLORS } from '../scene/palette';
import { createDeadMailbox } from './Buildings';
import { createHead } from './ElfView';
import { ball, box, clamp, mesh, pop } from './parts';
import { createPile } from './SnowLoadView';
import { TwistLabel } from './TwistLabel';

const torso = new CylinderGeometry(0.18, 0.31, 0.74, 8);
const collar = new CylinderGeometry(0.2, 0.17, 0.12, 8);
const sleeve = new CylinderGeometry(0.075, 0.095, 0.44, 6).translate(0, -0.22, 0);
const leg = new CylinderGeometry(0.09, 0.09, 0.5, 6).translate(0, -0.25, 0);
const band = new CylinderGeometry(0.105, 0.11, 0.1, 7);
const rod = new CylinderGeometry(0.03, 0.036, 1.15, 6).translate(0, 0.57, 0);
const HAIR = '#4A3527';
const PATCH = '#8E3A3C';
/** Height of her hips. */
const HIP = 0.54;

/** The old sorting register, `open` in her hands or shut on her back. */
export function createRegister(open: boolean) {
  const g = new Group();
  if (open) {
    for (const s of [-1, 1]) {
      const half = new Group();
      half.add(mesh(box, COLORS.leather, s * 0.17, 0, 0, 0.35, 0.03, 0.44), mesh(box, COLORS.cream, s * 0.16, 0.035, 0, 0.31, 0.05, 0.4));
      for (const z of [-0.12, -0.04, 0.04, 0.12]) half.add(mesh(box, COLORS.navy, s * 0.16, 0.062, z, 0.22, 0.006, 0.014));
      half.rotation.z = s * 0.16;
      g.add(half);
    }
    return g;
  }
  g.add(mesh(box, COLORS.leather, 0, 0, 0, 0.62, 0.7, 0.2), mesh(box, COLORS.cream, 0.02, 0, 0, 0.62, 0.64, 0.14));
  for (const y of [-0.2, 0.2]) g.add(mesh(box, COLORS.woodDark, 0, y, 0, 0.65, 0.07, 0.22));
  return g;
}

/** Somebody's own hat, held up on a stick by a hand that stays out of sight. */
export function createHat(kind: ElfKind) {
  const g = new Group();
  const { hat } = createHead(kind);
  hat[0].position.set(0, 1, 0);
  // A little larger than life, to be seen from the sledge.
  hat[0].scale.setScalar(1.25);
  g.add(mesh(rod, COLORS.woodDark), hat[0]);
  g.scale.setScalar(CONFIG.elf.scale);
  return g;
}

/** Thimble, the hats of her village and the dead mailbox. Reads the brain, never changes it. */
export class ThimbleView {
  readonly root = new Group();
  private figure = new Group();
  private body = new Group();
  private face = createHead();
  private brows: ReturnType<typeof mesh>[] = [];
  private lips = mesh(box, COLORS.woodDark, 0, -0.19, 0.275, 0.13, 0.022, 0.03);
  private arms: Group[] = [];
  private legs: Group[] = [];
  private back = createRegister(false);
  private book = createRegister(true);
  private parcel = new Group();
  private pile = createPile();
  private hats = new Map<Hat, Group>();
  private setOutline: (on: boolean) => void;
  private clock = 0;
  /** Set when the last parcel is the one that tells her. */
  private twist: Twist | null = null;
  private label: TwistLabel | null = null;

  /** Without `home` she has left her clearing, and the old mailbox with it. */
  constructor(private brain: ThimbleBrain, home = true) {
    const { body, face, figure } = this;
    body.add(mesh(torso, COLORS.elfCoat, 0, 0.85, 0), mesh(collar, COLORS.elfCoat, 0, 1.24, 0));
    body.add(mesh(new CylinderGeometry(0.285, 0.295, 0.07, 8), COLORS.leather, 0, 0.66, 0), mesh(box, COLORS.brass, 0, 0.66, 0.285, 0.1, 0.08, 0.03));
    // The strap that carries the register.
    const strap = mesh(box, COLORS.leather, 0, 0.93, 0.235, 0.07, 0.56, 0.03);
    strap.rotation.set(-0.17, 0, 0.62);
    body.add(strap);
    this.back.position.set(0, 0.95, -0.36);
    body.add(this.back);
    for (const s of [-1, 1]) {
      const arm = new Group();
      arm.position.set(s * 0.23, 1.14, 0);
      arm.add(mesh(sleeve, COLORS.elfCoat), mesh(ball, COLORS.leather, 0, -0.48, 0, 0.1));
      // A sorter's armband, tied on by hand.
      if (s === 1) arm.add(mesh(band, COLORS.cream, 0, -0.14, 0), mesh(box, COLORS.cream, 0.11, -0.2, 0, 0.03, 0.13, 0.05));
      this.arms.push(arm);
      const l = new Group();
      l.position.set(s * 0.13, HIP, 0);
      l.add(mesh(leg, COLORS.elfTrousers), mesh(box, COLORS.leather, 0, -0.47, 0.04, 0.18, 0.14, 0.27));
      this.legs.push(l);
      body.add(arm, l);
    }

    face.head.position.y = 1.46;
    // Hair to her collar, and a hat that has been mended more than once.
    face.head.add(mesh(ball, HAIR, 0, -0.06, -0.1, 0.36, 0.36, 0.29));
    for (const s of [-1, 1]) {
      face.head.add(mesh(ball, HAIR, s * 0.27, -0.12, 0.1, 0.07, 0.22, 0.09));
      const brow = mesh(box, HAIR, s * 0.13, 0.145, 0.29, 0.15, 0.035, 0.04);
      this.brows.push(brow);
      face.head.add(brow);
    }
    const patch = mesh(box, PATCH, -0.13, 0.1, 0.3, 0.17, 0.15, 0.03);
    patch.rotation.set(-0.5, -0.4, 0.15);
    face.hat[0].add(patch);
    const stitch = mesh(box, COLORS.cream, 0.1, 0.02, 0.24, 0.12, 0.025, 0.02);
    stitch.rotation.set(-0.4, 0.4, 0.5);
    face.hat[1].add(stitch);
    // A straight line where the others grin.
    face.smile.visible = face.tongue.visible = false;
    face.head.add(this.lips);
    body.add(face.head);
    this.setOutline = addOutline(body);

    this.parcel.add(mesh(box, COLORS.parcel, 0, 0, 0, 0.44, 0.28, 0.34), mesh(box, COLORS.label, 0, 0.142, 0, 0.24, 0.01, 0.16));
    figure.add(body, this.book, this.parcel, this.pile);
    figure.scale.setScalar(CONFIG.elf.scale);

    const mailbox = createDeadMailbox();
    const { x, z } = brain.mailbox;
    mailbox.position.set(x, 0, z);
    mailbox.rotation.y = Math.atan2(brain.stop.x - x, brain.stop.z - z) - 0.35;
    this.root.add(figure);
    if (home) this.root.add(mailbox);
  }

  /** From here on she follows the scene. */
  play(twist: Twist) {
    this.twist = twist;
    this.label = new TwistLabel();
    this.label.mesh.position.y = 0.149;
    this.parcel.add(this.label.mesh);
  }

  /** On the driver's seat, holding a parcel out, `k` of the way. */
  offer(k: number, dt: number) {
    const { brain, figure, body, face } = this;
    this.update(dt, { x: brain.x, z: brain.z + 5 });
    // She sits on something as high as the seat of the sledge.
    figure.position.y = 1.03 - (HIP - 0.1) * CONFIG.elf.scale;
    figure.rotation.y = 0;
    this.legs.forEach((l, i) => l.rotation.set(-1.3, (i ? 1 : -1) * 0.12, 0, 'YXZ'));
    this.back.visible = false;
    this.arms[0].rotation.set(-0.75 - 0.6 * k, 0, -0.1);
    this.arms[1].rotation.set(-0.75 - 0.6 * k, 0, 0.1);
    this.parcel.visible = true;
    this.parcel.scale.setScalar(0.9);
    this.parcel.position.set(0, 0.78 + 0.28 * k, 0.45 + 0.17 * k);
    this.parcel.rotation.set(0.25, 0, 0);
    body.position.y = 0;
    face.head.rotation.set(0.3 - 0.26 * k, 0, 0.08 * k);
    this.brows.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (0.05 - 0.15 * k)));
    // The first time anybody sees it.
    face.smile.visible = k > 0.8;
    this.lips.visible = k <= 0.8;
  }

  dispose() {
    this.label?.dispose();
  }

  /** Middle of the label, the way it faces and its top edge, in the world. */
  get labelPose() {
    this.root.updateMatrixWorld(true);
    const at = this.parcel.localToWorld(new Vector3(0, 0.15, 0));
    const way = (x: number, y: number, z: number) => new Vector3(x, y, z).transformDirection(this.parcel.matrixWorld);
    return { at, out: way(0, 1, 0), up: way(0, 0, -1) };
  }

  /** Her face, and the way to look her in the eye. */
  get facePose() {
    this.root.updateMatrixWorld(true);
    return { at: this.body.localToWorld(new Vector3(0, 1.5, 0.2)), out: new Vector3(0, 0, 1).transformDirection(this.figure.matrixWorld) };
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, figure, body, face } = this;
    const { state, t, side } = brain;
    this.clock += dt;
    const c = this.clock;
    const facing = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    figure.position.set(brain.x, 0, brain.z);
    this.setOutline(brain.hittable);

    let turn = facing;
    let lean = 0;
    let lift = 0;
    let nod = 0;
    let tilt = 0;
    let frown = 0.3;
    let wide = 1;
    let open = 0;
    let armForward = [0, 0];
    let armOut = [0.16, 0.16];
    let legForward = [0, 0];
    let legSpread = 0;
    let droop = 0.4;
    const running = state === 'dashing' || state === 'retreating';
    this.book.visible = this.parcel.visible = false;

    switch (state) {
      case 'entering':
      case 'stepping': {
        // Upright, in no hurry.
        const step = Math.sin(c * 7);
        if (state === 'entering') turn = facing + brain.heading * 0.7;
        legForward = [step * 0.45, -step * 0.45];
        armForward = [-step * 0.25, step * 0.25];
        lift = Math.abs(Math.cos(c * 7)) * 0.03;
        break;
      }
      case 'reading': {
        const shut = clamp((brain.duration - t) / 0.3);
        const up = pop(t / 0.3) * shut;
        this.book.visible = up > 0.05;
        this.book.scale.setScalar(Math.max(0.01, up));
        this.book.position.set(0, 1.02, 0.52);
        this.book.rotation.set(0.55, 0, 0);
        armForward = [1.05 * up, 1.05 * up];
        armOut = [0.1, 0.1];
        // Reads the line, then looks up at you.
        const looks = t > 1.5;
        nod = looks ? 0.02 : 0.4;
        tilt = looks ? 0 : Math.sin(c * 2.2) * 0.05;
        frown = looks ? 0.42 : 0.2;
        break;
      }
      case 'peeking':
        lean = -side * 0.3 * (1 - 0.6 * brain.progress);
        break;
      case 'exposed':
        // No taunts. She only watches.
        lean = -side * 0.1;
        frown = 0.4;
        break;
      case 'dashing':
      case 'retreating': {
        turn = facing + brain.heading * 1.25;
        const stride = Math.sin(c * 19);
        legForward = [stride * 0.9, -stride * 0.9];
        armForward = [-stride * 0.8, stride * 0.8];
        lift = Math.abs(Math.cos(c * 19)) * 0.09;
        lean = -brain.heading * 0.08;
        droop = 0.1;
        break;
      }
      case 'snowed':
        wide = 1.3;
        open = t < 0.5 ? 0.9 : 0;
        droop = 0.8;
        tilt = Math.sin(c * 38) * 0.05;
        break;
      case 'startled':
        // In the open she sees it coming and stays where she is.
        if (brain.phase === 2) break;
        wide = 1.35;
        open = 0.7;
        armOut = [0.8, 0.8];
        lift = 0.04;
        break;
      case 'reeling': {
        // Everybody else tears it open. She holds it as far away as her arms are long.
        const got = pop(t / 0.22);
        this.parcel.visible = true;
        this.parcel.scale.setScalar(Math.max(0.01, got));
        this.parcel.position.set(0, 1.08, 0.6);
        this.parcel.rotation.set(0.35, Math.sin(t * 2) * 0.1, 0);
        armForward = [1.45, 1.45];
        armOut = [-0.12, -0.12];
        nod = 0.22;
        tilt = -0.14;
        frown = 0.45;
        lift = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) * 0.12 : 0;
        break;
      }
      case 'waiting':
        // Arms at her sides, breathing.
        frown = 0.12;
        armOut = [0.1, 0.1];
        lift = Math.sin(c * 2.2) * 0.008;
        droop = 0.55;
        break;
      case 'defeated': {
        const sit = pop((t - 0.35) / 0.35) * (t > 0.35 ? 1 : 0);
        lift = -(HIP - 0.13) * sit;
        legForward = [1.42 * sit, 1.42 * sit];
        legSpread = 0.3 * sit;
        this.parcel.visible = true;
        this.parcel.scale.setScalar(Math.max(0.01, pop(t / 0.22)));
        this.parcel.position.set(0, 1.04 - 0.46 * sit, 0.5);
        // Over and over, looking for a label that says something.
        const turned = clamp((t - 1.6) / 0.7) + clamp((t - 3) / 0.7);
        this.parcel.rotation.set(0.45, 0, turned * Math.PI);
        armForward = [1.15, 1.15];
        armOut = [-0.1, -0.1];
        nod = 0.42;
        tilt = Math.sin(t * 1.3) * 0.07;
        frown = -0.15;
        droop = 0.9;
        if (!this.twist) break;
        const { t: now, letters, stamp, risen } = this.twist;
        this.label!.update(this.twist);
        tilt *= 1 - clamp((now - 3) / 1);
        // She has found the side with the label, and holds it to the light.
        const lit = clamp((now - 3.6) / 1.2);
        this.parcel.rotation.x = 0.45 + 0.4 * lit;
        // Eyes wide when it says her name; then she looks up.
        wide = letters ? 1.15 : 1;
        frown = stamp ? -0.3 : -0.15;
        const { shots } = CONFIG.twist;
        const up = clamp((now - shots[2].from - 0.7) / 0.7);
        nod = 0.42 - 0.36 * up;
        if (!risen) break;
        // On her feet, the parcel under her arm. Still closed.
        const stand = risen * risen * (3 - 2 * risen);
        lift = -(HIP - 0.13) * (1 - stand);
        legForward = [1.42 * (1 - stand), 1.42 * (1 - stand)];
        legSpread = 0.3 * (1 - stand);
        this.parcel.position.set(-0.4 * stand, 0.58 + 0.34 * stand, 0.5 - 0.42 * stand);
        this.parcel.rotation.set(0.85 * (1 - stand), 0, 1.45 * stand);
        armForward = [1.15 - 0.95 * stand, 1.15 - 1.1 * stand];
        armOut = [-0.1 + 0.75 * stand, -0.1 + 0.25 * stand];
        nod = 0.06 * (1 - stand);
        frown = 0.05;
        droop = 0.5;
        break;
      }
    }

    // She sinks into the pile of snow, not behind it.
    this.pile.visible = state === 'snowed';
    this.pile.scale.set(1.2, 1.5, 1.1).multiplyScalar(pop(t / 0.18));

    figure.rotation.y += (turn - figure.rotation.y) * Math.min(1, dt ? dt * 18 : 1);
    body.position.y = lift;
    body.rotation.z = lean;
    face.head.rotation.set(nod, 0, tilt);
    this.arms.forEach((a, i) => a.rotation.set(-armForward[i], 0, (i ? 1 : -1) * armOut[i]));
    this.legs.forEach((l, i) => l.rotation.set(-legForward[i], (i ? 1 : -1) * legSpread, 0, 'YXZ'));
    const flop = running ? -brain.heading * 0.4 : -droop * side;
    face.hat.forEach((h, i) => i && (h.rotation.z += (flop + Math.sin(c * 4 + i) * 0.03 - h.rotation.z) * Math.min(1, dt * 12)));
    this.brows.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * frown));
    const blink = c % 3.7 < 0.1 && wide === 1 ? 0.15 : 1;
    for (const e of face.eyes) e.scale.set(0.045 * wide, 0.055 * wide * blink, 0.03);
    face.mouth.visible = open > 0;
    face.mouth.scale.set(0.08, 0.09 * Math.max(open, 0.01), 0.06);
    this.lips.visible = open === 0;

    this.updateHats(eye);
  }

  private updateHats(eye: { x: number; z: number }) {
    const { hats, stop } = this.brain;
    for (const [hat, view] of this.hats) {
      if (hats.includes(hat)) continue;
      this.root.remove(view);
      this.hats.delete(hat);
    }
    for (const hat of hats) {
      let view = this.hats.get(hat);
      if (!view) this.hats.set(hat, (view = createHat(hat.kind)));
      this.root.add(view);
      const { up } = CONFIG.thimble.hat;
      // Pushed out from behind the tree, and pulled back in.
      const out = Math.min(pop(hat.t / 0.25), clamp((up - hat.t) / 0.2));
      const { ax, az } = stop.frames[hat.cover];
      view.position.set(ax + (hat.x - ax) * out, 0.04 * Math.sin(hat.t * 22), az + (hat.z - az) * out);
      view.rotation.set(0, Math.atan2(eye.x - hat.x, eye.z - hat.z), -hat.side * (0.2 + Math.sin(hat.t * 9) * 0.1));
    }
  }
}
