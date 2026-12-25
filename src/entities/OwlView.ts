import { ConeGeometry, Group } from 'three';
import type { OwlBrain } from '../game/OwlBrain';
import { COLORS } from '../scene/palette';
import { ball, mesh } from './parts';

const cone = new ConeGeometry(1, 1, 5);
/** From the shoulder outwards, along +x. */
const WING = 0.62;

/** An owl, facing +z, with its feet at the origin. */
export class OwlView {
  readonly root = new Group();
  private body = new Group();
  private head = new Group();
  private wings: Group[] = [];

  constructor(private brain: OwlBrain) {
    const { root, body, head } = this;
    body.add(mesh(ball, COLORS.owl, 0, 0.3, 0, 0.24, 0.32, 0.22), mesh(ball, COLORS.cream, 0, 0.26, 0.09, 0.17, 0.24, 0.15));
    for (const [x, y] of [[-0.07, 0.32], [0.07, 0.32], [0, 0.24], [-0.07, 0.16], [0.07, 0.16]]) body.add(mesh(ball, COLORS.owl, x, y, 0.225, 0.022, 0.03, 0.015));
    body.add(mesh(ball, COLORS.raccoonDark, 0, 0.06, -0.2, 0.12, 0.05, 0.18));
    head.position.y = 0.64;
    head.add(mesh(ball, COLORS.owl, 0, 0, 0, 0.23, 0.19, 0.19));
    const beak = mesh(cone, COLORS.iron, 0, -0.035, 0.2, 0.035, 0.09, 0.035);
    beak.rotation.x = Math.PI - 0.35;
    head.add(beak);
    for (const s of [-1, 1]) {
      const tuft = mesh(cone, COLORS.raccoonDark, s * 0.14, 0.18, 0.02, 0.05, 0.14, 0.04);
      tuft.rotation.z = -s * 0.4;
      head.add(mesh(ball, COLORS.cream, s * 0.095, 0.01, 0.13, 0.1, 0.105, 0.07), mesh(ball, COLORS.navy, s * 0.09, 0.015, 0.19, 0.042), tuft);
      const wing = new Group();
      wing.position.set(s * 0.17, 0.42, -0.02);
      wing.add(mesh(ball, COLORS.owl, (s * WING) / 2, 0, 0, WING / 2, 0.05, 0.17), mesh(ball, COLORS.raccoonDark, s * WING * 0.72, -0.01, -0.05, WING / 3.2, 0.035, 0.15));
      this.wings.push(wing);
      body.add(wing);
    }
    body.add(head);
    root.add(body);
    root.scale.setScalar(1.35);
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, root, body, head, wings } = this;
    const { state, t, progress } = brain;
    root.position.set(brain.x, brain.y, brain.z);
    root.rotation.y = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    const flying = brain.flying;
    // Folded wings hang down along the body. The last beats before landing are quick ones.
    const beat = Math.sin(t * 17) * 0.75 + 0.1;
    wings.forEach((w, i) => {
      const s = i ? 1 : -1;
      const wanted = flying ? s * beat : -s * (state === 'reacting' ? 1.05 : 1.42);
      w.rotation.z += (wanted - w.rotation.z) * Math.min(1, dt * (flying ? 30 : 12) || 1);
    });
    body.rotation.x = flying ? 0.35 : 0;
    const puff = state === 'reacting' ? 1 + 0.28 * Math.sin(Math.min(1, progress * 1.6) * Math.PI * 0.5) : 1;
    body.scale.set(puff, 1 + (puff - 1) * 0.4, puff);
    // Left, right, and at a parcel all the way round.
    head.rotation.y = state === 'reacting' ? progress * Math.PI * 2 : state === 'perched' ? Math.sin(t * 2.4) * 0.9 : 0;
  }
}
