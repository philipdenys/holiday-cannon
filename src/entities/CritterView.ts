import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh } from 'three';
import type { CritterBrain } from '../game/CritterBrain';
import { flat } from '../scene/materials';
import { COLORS } from '../scene/palette';
import { createParcel } from './Cannon';

const ball = new IcosahedronGeometry(1, 1);
const box = new BoxGeometry(1, 1, 1);
const cone = new ConeGeometry(1, 1, 5);
const leg = new CylinderGeometry(0.07, 0.06, 0.26, 6).translate(0, -0.13, 0);

function mesh(geometry: BufferGeometry, color: string, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const m = new Mesh(geometry, flat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

/** An animal, facing +z. No hat and no outline: that is how the player knows not to shoot. */
export class CritterView {
  readonly root = new Group();
  /** Pivots at the hips, so he can sit up. */
  private body = new Group();
  private head = new Group();
  private tail = new Group();
  private legs: Group[] = [];
  private parcel = createParcel(1);
  private last: { x: number; z: number };

  constructor(private brain: CritterBrain) {
    this.last = { x: brain.x, z: brain.z };
    const raccoon = brain.kind === 'raccoon';
    this.body.position.set(0, 0.26, -0.22);
    if (raccoon) this.raccoon();
    else this.hare();
    for (const [x, z] of [[-0.16, 0.42], [0.16, 0.42], [-0.17, 0], [0.17, 0]]) {
      const g = new Group();
      g.position.set(x, 0.02, z);
      g.add(mesh(leg, raccoon ? COLORS.raccoonDark : COLORS.hare));
      this.legs.push(g);
      this.body.add(g);
    }
    // In front of his chest once he sits up
    this.parcel.position.set(0, -0.27, 0.36);
    this.parcel.rotation.x = 0.95;
    this.parcel.visible = false;
    this.body.add(this.head, this.tail, this.parcel);
    this.root.add(this.body);
    this.root.scale.setScalar(raccoon ? 1.35 : 1.15);
  }

  private raccoon() {
    const { body, head, tail } = this;
    body.add(mesh(ball, COLORS.raccoon, 0, 0.16, 0.18, 0.29, 0.27, 0.42));
    head.position.set(0, 0.34, 0.6);
    head.add(mesh(ball, COLORS.raccoon, 0, 0, 0, 0.27, 0.22, 0.21));
    head.add(mesh(ball, COLORS.cream, 0, 0.055, 0.12, 0.2, 0.1, 0.1));
    // The bandit mask
    head.add(mesh(box, COLORS.raccoonDark, 0, 0.02, 0.18, 0.38, 0.1, 0.09));
    head.add(mesh(ball, COLORS.cream, 0, -0.08, 0.2, 0.1, 0.075, 0.12), mesh(ball, COLORS.navy, 0, -0.05, 0.32, 0.04));
    for (const s of [-1, 1]) {
      head.add(mesh(ball, COLORS.cream, s * 0.095, 0.03, 0.225, 0.034), mesh(ball, COLORS.navy, s * 0.095, 0.03, 0.253, 0.017));
      head.add(mesh(cone, COLORS.raccoonDark, s * 0.17, 0.2, 0, 0.08, 0.15, 0.05));
    }
    // Ringed tail
    tail.position.set(0, 0.2, -0.2);
    for (let i = 0; i < 5; i++) {
      tail.add(mesh(ball, i % 2 ? COLORS.raccoonDark : COLORS.raccoon, 0, i * 0.05, -0.08 - i * 0.12, 0.13 - Math.abs(i - 2) * 0.012, 0.13, 0.085));
    }
  }

  private hare() {
    const { body, head, tail } = this;
    body.add(mesh(ball, COLORS.hare, 0, 0.13, 0.18, 0.2, 0.21, 0.36), mesh(ball, COLORS.hare, 0, 0.12, 0, 0.23, 0.23, 0.22));
    head.position.set(0, 0.36, 0.52);
    head.add(mesh(ball, COLORS.hare, 0, 0, 0, 0.16, 0.15, 0.19), mesh(ball, COLORS.cream, 0, -0.05, 0.13, 0.08, 0.06, 0.07));
    head.add(mesh(ball, COLORS.navy, 0, -0.01, 0.195, 0.025));
    for (const s of [-1, 1]) {
      head.add(mesh(ball, COLORS.navy, s * 0.12, 0.04, 0.09, 0.03));
      const ear = new Group();
      ear.position.set(s * 0.075, 0.1, -0.04);
      ear.rotation.set(-0.3, 0, -s * 0.15);
      ear.add(mesh(ball, COLORS.hare, 0, 0.21, 0, 0.055, 0.23, 0.035), mesh(ball, COLORS.raccoonDark, 0, 0.4, 0, 0.04, 0.06, 0.03));
      head.add(ear);
    }
    tail.position.set(0, 0.2, -0.22);
    tail.add(mesh(ball, COLORS.cream, 0, 0, 0, 0.09));
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, root, body, head, tail, legs } = this;
    const { state, t } = brain;
    const raccoon = brain.kind === 'raccoon';
    root.position.set(brain.x, brain.y, brain.z);

    const dx = brain.x - this.last.x;
    const dz = brain.z - this.last.z;
    this.last = { x: brain.x, z: brain.z };
    const running = state === 'crossing' || state === 'fleeing';
    let turn = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    if (running) turn = Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : root.rotation.y;
    // Turn the short way round
    const off = turn - root.rotation.y;
    root.rotation.y += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 14);

    // The raccoon sits up to look at the player and to hug his parcel.
    const upright = raccoon && (!running || brain.holding) ? 0.95 : 0;
    body.rotation.x += (-upright - body.rotation.x) * Math.min(1, dt * 12);
    head.rotation.x = -body.rotation.x * 0.9;
    head.rotation.z = state === 'peeking' ? Math.sin(t * 6) * 0.15 : 0;
    const pace = raccoon ? (state === 'fleeing' ? 22 : 13) : 13;
    const step = running ? Math.sin(t * pace) : 0;
    // The raccoon waddles; the hare bounds with front and back pairs.
    body.rotation.z = raccoon ? step * 0.13 : 0;
    legs.forEach((l, i) => {
      const swing = raccoon ? (i === 0 || i === 3 ? step : -step) * 0.6 : i < 2 ? -step : step;
      l.rotation.x = brain.holding && i < 2 ? -1.1 : swing;
    });
    tail.rotation.set(raccoon ? 0.25 : 0, Math.sin(t * 7) * 0.25, 0);
    this.parcel.visible = brain.holding;
  }
}
