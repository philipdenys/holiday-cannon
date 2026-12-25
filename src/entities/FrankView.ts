import { CylinderGeometry, Group, Mesh, TorusGeometry } from 'three';
import { CONFIG } from '../game/config';
import type { FrankBrain } from '../game/FrankBrain';
import { addOutline } from '../scene/outline';
import { COLORS } from '../scene/palette';
import { createParcel } from './Cannon';
import { ball, box, clamp, mesh, pop } from './parts';

const tube = new CylinderGeometry(1, 1, 1, 9);
const loop = new TorusGeometry(0.16, 0.05, 5, 8);
/** Length of the arm when it is folded away and when it is raised. */
const ARM = { short: 0.18, long: 0.72 };

/** What there is to see of a Frank. */
type Walking = Pick<FrankBrain, 'state' | 't' | 'x' | 'z' | 'open' | 'heading' | 'side' | 'steps' | 'beat' | 'progress' | 'jams'>;

/** A franking machine on two short legs: brass box, letter slot, and one huge stamp arm. Reads his brain, never changes it. */
export class FrankView {
  readonly root = new Group();
  private body = new Group();
  private legs: Group[] = [];
  /** Turns at the top of the box; the stamp sits at its end. */
  private arm = new Group();
  private rod: Mesh;
  private stamp = new Group();
  private flap = new Group();
  private pupils: Mesh[] = [];
  private wrapping = new Group();
  private setOutline: (on: boolean) => void;
  private clock = Math.random() * 10;
  private stride = 0;
  private raised = 0;

  constructor(private brain: Walking) {
    const { root, body, arm, stamp, flap, wrapping } = this;
    // The box, with darker edges and a counter on his chest.
    body.add(mesh(box, COLORS.brass, 0, 1.12, 0, 1.1, 1.36, 0.8));
    body.add(mesh(box, COLORS.leather, 0, 0.46, 0, 1.18, 0.12, 0.88), mesh(box, COLORS.leather, 0, 1.79, 0, 1.18, 0.1, 0.88));
    for (const s of [-1, 1]) {
      body.add(mesh(ball, COLORS.iron, s * 0.6, 1.12, 0, 0.1, 0.2, 0.2));
      // Two dials for eyes, under one straight brow: he takes no pleasure in it.
      const dial = mesh(tube, COLORS.cream, s * 0.24, 1.52, 0.41, 0.16, 0.05, 0.16);
      dial.rotation.x = Math.PI / 2;
      const pupil = mesh(ball, COLORS.navy, s * 0.24, 1.5, 0.45, 0.06, 0.06, 0.03);
      this.pupils.push(pupil);
      const leg = new Group();
      leg.position.set(s * 0.28, 0.42, 0);
      leg.add(mesh(tube, COLORS.iron, 0, -0.16, 0, 0.09, 0.32, 0.09), mesh(box, COLORS.navy, 0, -0.35, 0.06, 0.34, 0.14, 0.5));
      this.legs.push(leg);
      body.add(dial, pupil, leg);
    }
    body.add(mesh(box, COLORS.navy, 0, 1.66, 0.44, 0.86, 0.09, 0.1));
    // The slot is his mouth. Its flap stays shut until he needs it.
    body.add(mesh(box, COLORS.leather, 0, 1.1, 0.4, 0.86, 0.46, 0.06), mesh(box, COLORS.barnHole, 0, 1.1, 0.42, 0.74, 0.34, 0.06));
    flap.position.set(0, 1.28, 0.46);
    flap.add(mesh(box, COLORS.brass, 0, -0.18, 0, 0.74, 0.35, 0.04), mesh(box, COLORS.leather, 0, -0.3, 0.03, 0.3, 0.05, 0.03));
    body.add(flap);

    arm.position.set(0, 1.84, 0);
    this.rod = mesh(tube, COLORS.iron, 0, 0.5, 0, 0.09, 1, 0.09);
    stamp.add(mesh(tube, COLORS.wood, 0, 0.1, 0, 0.15, 0.24, 0.15), mesh(box, COLORS.navy, 0, 0.3, 0, 0.84, 0.2, 0.62), mesh(box, COLORS.red, 0, 0.43, 0, 0.76, 0.08, 0.54));
    arm.add(this.rod, stamp);
    body.add(arm);
    this.setOutline = addOutline(body);

    // Gift-wrapped: ribbon both ways, a bow on top, and the parcel sticking out of his mouth.
    wrapping.add(mesh(box, COLORS.teal, 0, 1.12, 0, 0.2, 1.5, 0.92), mesh(box, COLORS.teal, 0, 0.82, 0, 1.22, 0.2, 0.92), mesh(ball, COLORS.teal, 0, 1.94, 0.2, 0.1));
    for (const s of [-1, 1]) {
      const bow = mesh(loop, COLORS.teal, s * 0.2, 2, 0.2, 1.25, 0.95, 1.3);
      bow.rotation.z = s * 0.4;
      wrapping.add(bow);
    }
    const parcel = createParcel(1.7);
    parcel.position.set(0.04, 1.14, 0.62);
    parcel.rotation.set(0.15, 0.25, 0.2);
    wrapping.add(parcel);
    body.add(wrapping);
    root.add(body);
    root.scale.setScalar(CONFIG.frank.scale);
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, root, body, arm, legs, wrapping } = this;
    const { state, t } = brain;
    this.clock += dt;
    const c = this.clock;
    root.position.set(brain.x, 0, brain.z);
    root.visible = state !== 'gone';
    this.setOutline(brain.open);

    const walking = state === 'marching' || state === 'leaving';
    const facing = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    const turn = facing + (walking ? brain.heading * 0.75 : 0);
    root.rotation.y += (turn - root.rotation.y) * (dt ? Math.min(1, dt * 9) : 1);

    // One foot, then the other, and the whole box rocks along.
    this.stride += ((walking ? 1 : 0) - this.stride) * Math.min(1, dt * 10);
    const beat = Math.sin(((brain.steps % 2) + brain.beat) * Math.PI) * this.stride;
    legs.forEach((l, i) => {
      l.position.y = 0.42 + Math.max(0, i ? beat : -beat) * 0.2;
      l.rotation.x = (i ? -beat : beat) * 0.35;
    });
    const wrapped = state === 'jammed' || (state === 'leaving' && brain.jams);
    const shake = state === 'jammed' ? Math.max(0, 1 - t / 1.1) : 0;
    body.rotation.z = beat * 0.07 + Math.sin(c * 46) * 0.07 * shake + (wrapped ? -0.09 : 0);
    body.position.y = Math.abs(beat) * 0.05 + (state === 'stamping' ? 0 : Math.abs(Math.sin(c * 30)) * 0.08 * shake);

    // Up it goes; down it comes, on the side where the elf is.
    const up = state === 'aiming' ? pop(t / 0.35) : state === 'startled' || state === 'stamping' ? 1 : 0;
    this.raised = state === 'aiming' || state === 'startled' || state === 'stamping' ? up : this.raised + (0 - this.raised) * Math.min(1, dt * 7);
    const length = ARM.short + (ARM.long - ARM.short) * this.raised;
    this.rod.scale.y = length;
    this.rod.position.y = length / 2;
    this.stamp.position.y = length;
    // The nearer the stamp, the harder the arm trembles.
    const strain = state === 'aiming' ? Math.sin(c * 34) * 0.05 * brain.progress ** 2 : 0;
    const down = state === 'stamping' ? brain.progress ** 2 : state === 'resting' ? clamp(1 - t / 0.35) : 0;
    arm.rotation.z = strain - brain.side * down * 1.75 + (wrapped ? 0.5 : 0);

    const gape = state === 'aiming' ? pop(t / 0.25) : state === 'startled' ? 1 : 0;
    this.flap.rotation.x = -1.5 * gape;
    this.pupils.forEach((p, i) => {
      const s = i ? 1 : -1;
      // He looks at the elf, not at you. Jammed, his eyes go round and round.
      const [x, y] = wrapped && state === 'jammed' ? [Math.cos(c * 13 * s) * 0.07, Math.sin(c * 13 * s) * 0.07] : [brain.open ? brain.side * 0.06 : walking ? brain.heading * 0.04 : 0, -0.02];
      p.position.set(s * 0.24 + x, 1.52 + y, 0.45);
    });
    wrapping.visible = !!wrapped;
    wrapping.scale.setScalar(state === 'jammed' ? 0.7 + 0.3 * pop(t / 0.3) : 1);
  }
}
