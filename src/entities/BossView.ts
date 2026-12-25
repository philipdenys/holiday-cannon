import { CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { BossBrain } from '../game/BossBrain';
import { CONFIG } from '../game/config';
import { addOutline } from '../scene/outline';
import { createHead } from './ElfView';
import { ball, box, clamp, mesh, pop } from './parts';
import { createPile } from './SnowLoadView';

const GREY = '#8A8F98';
const GREY_DARK = '#666B75';
const BRASS = '#C8963E';
const PAINT = '#3A2A22';
const TOP = 0.42;
const BOTTOM = 0.76;
/** One unit tall, so its height can be stretched. */
const cloth = new CylinderGeometry(TOP, BOTTOM, 1, 10, 3).translate(0, 0.5, 0);
const upperSleeve = new CylinderGeometry(0.13, 0.16, 0.5, 7).translate(0, -0.25, 0);
const lowerSleeve = new CylinderGeometry(0.155, 0.19, 0.5, 7).translate(0, -0.22, 0);
const collar = new CylinderGeometry(0.5, 0.4, 0.24, 9, 1, true);
const puddle = new SphereGeometry(1, 11, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const curl = new TorusGeometry(0.1, 0.032, 5, 7, Math.PI * 1.2);

/** Two swirls of paint that fool nobody. */
export function moustache() {
  const g = new Group();
  for (const s of [-1, 1]) {
    const half = new Group();
    const swirl = mesh(curl, PAINT, 0.24, 0.05, 0);
    swirl.rotation.z = -Math.PI * 0.85;
    half.add(mesh(ball, PAINT, 0.09, 0, 0, 0.12, 0.055, 0.03), swirl);
    half.scale.x = s;
    g.add(half);
  }
  return g;
}

/** The long grey coat and whoever is still in it. Reads the brain, never changes it. */
export class BossView {
  readonly root = new Group();
  private lean = new Group();
  private coat = new Group();
  private cloth = mesh(cloth, GREY);
  private front = mesh(box, GREY_DARK, 0, 0, 0, 0.16, 1, 0.05);
  private buttons = [0, 1, 2, 3].map(() => mesh(ball, BRASS, 0, 0, 0, 0.07, 0.07, 0.04));
  private bulges = [0, 1, 2].map(() => mesh(ball, GREY, 0, 0, 0, 0.3));
  private pockets = [-1, 1].map((s) => this.pocket(s));
  private collar = mesh(collar, GREY_DARK);
  private arms: Group[] = [];
  private elbows: Group[] = [];
  private boots: Group[] = [];
  private train = new Group();
  private pile = createPile();
  private face = createHead();
  private headRoot = new Group();
  private whiskers = moustache();
  /** After the top elf is gone, the coat keeps up appearances by itself. */
  private fakeWhiskers = moustache();
  private cap = new Group();
  private notice = new Group();
  private setOutline: (on: boolean) => void;
  private clock = 0;
  private height: number;
  private flinching = 0;
  private spilt = false;
  /** The coat has collapsed and its pockets burst open. */
  onSpill: (at: Vector3) => void = () => {};

  constructor(private brain: BossBrain) {
    this.height = brain.tuning.height;
    const { coat, lean, face } = this;
    coat.add(this.cloth, this.front, this.collar, ...this.buttons, ...this.bulges, ...this.pockets);
    for (const s of [-1, 1]) {
      const arm = new Group();
      const elbow = new Group();
      elbow.position.y = -0.48;
      elbow.add(mesh(lowerSleeve, GREY), mesh(new CylinderGeometry(0.2, 0.21, 0.14, 7), GREY_DARK, 0, -0.46, 0));
      arm.add(mesh(upperSleeve, GREY), elbow);
      this.arms.push(arm);
      this.elbows.push(elbow);
      coat.add(arm);
      const boot = new Group();
      boot.position.set(s * 0.26, 0.09, 0.62);
      boot.add(mesh(box, '#7D533B', 0, 0, 0, 0.24, 0.18, 0.36));
      this.boots.push(boot);
    }
    this.train.add(mesh(puddle, GREY, 0, 0, 0, 1.05, 0.3, 0.8), mesh(puddle, GREY_DARK, -0.95, 0, 0.05, 0.8, 0.2, 0.55), mesh(puddle, GREY, -1.65, 0, 0, 0.5, 0.13, 0.36));

    this.whiskers.position.set(0, -0.12, 0.38);
    face.head.add(this.whiskers);
    this.headRoot.add(face.head);
    this.setOutline = addOutline(this.headRoot);

    this.cap.add(mesh(new CylinderGeometry(0.46, 0.36, 0.2, 9), '#353E50', 0, 0.14, 0));
    this.cap.add(mesh(new CylinderGeometry(0.37, 0.37, 0.1, 9), '#1D2747', 0, 0.02, 0));
    this.cap.add(mesh(box, '#1D2747', 0, -0.02, 0.36, 0.44, 0.04, 0.26), mesh(ball, BRASS, 0, 0.15, 0.42, 0.08, 0.08, 0.04));

    // His forged notice, stamped upside down.
    this.notice.add(mesh(box, '#F5F1E8', 0, 0, 0, 0.72, 0.92, 0.02));
    for (const [y, w] of [[0.3, 0.5], [0.16, 0.56], [0.04, 0.44]]) this.notice.add(mesh(box, '#1D2747', 0, y, 0.015, w, 0.045, 0.01));
    const stamp = mesh(new TorusGeometry(0.12, 0.022, 4, 10), '#D9483B', 0.14, -0.25, 0.02);
    this.notice.add(stamp);

    lean.add(coat, this.headRoot, this.cap, this.fakeWhiskers, this.notice, ...this.boots);
    this.root.add(lean, this.train, this.pile);
  }

  /** The coat took a parcel. */
  flinch() {
    this.flinching = 0.35;
  }

  private pocket(s: number) {
    const g = new Group();
    g.add(mesh(box, GREY_DARK, 0, 0, 0, 0.26, 0.2, 0.05));
    // Blank labels stick out; nobody mentions them yet.
    const a = mesh(box, '#F5F1E8', -0.05, 0.13, -0.01, 0.1, 0.15, 0.015);
    const b = mesh(box, '#F4E9CF', 0.06, 0.12, -0.015, 0.1, 0.13, 0.015);
    a.rotation.z = 0.2 * s;
    b.rotation.z = -0.25 * s;
    g.add(a, b);
    return g;
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, face, clock: c } = this;
    const { state, phase, t } = brain;
    this.clock += dt;
    this.flinching = Math.max(0, this.flinching - dt);
    const ended = state === 'defeated';
    this.root.position.set(brain.x, 0, brain.z);
    this.root.rotation.y = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    this.setOutline(brain.weakPoint !== null);

    // The empty coat draws itself up, salutes and sinks into the snow.
    const rise = ended ? pop(t / 0.5) : 0;
    const sink = ended ? clamp((t - 2.5) / 0.55) : 0;
    const goal = ended ? 0.9 + 1.4 * rise : brain.tuning.height;
    this.height = ended ? goal * (1 - sink * sink) + 0.12 * sink : this.height + (goal - this.height) * Math.min(1, dt * 9);
    const h = this.height;
    const flat = 1 + sink * 0.9;

    const walking = ['walking', 'entering', 'retreating'].includes(state);
    const pace = phase === 2 ? 22 : phase === 1 ? 13 : 8;
    const step = walking ? Math.sin(c * pace) : 0;
    const shock = state === 'wobbling' || state === 'splitting' ? Math.sin(t * 26) * 0.16 * Math.max(0, 1 - t / 0.6) : 0;
    const sway = step * (phase === 2 ? 0.09 : 0.055) + shock + Math.sin(this.flinching * 40) * this.flinching * 0.2;
    const peek = ['peeking', 'exposed'].includes(state) ? -brain.side * 0.05 : 0;
    this.lean.rotation.z = -brain.tilt + sway + peek;
    this.lean.position.y = walking ? Math.abs(step) * 0.05 : 0;

    this.cloth.scale.set(flat, h, flat);
    const slope = Math.atan((BOTTOM - TOP) / h);
    const radiusAt = (k: number) => (BOTTOM + (TOP - BOTTOM) * k) * flat;
    this.front.scale.y = h * 0.96;
    this.front.position.set(0, h * 0.5, radiusAt(0.5) - 0.02);
    this.front.rotation.x = -slope;
    this.buttons.forEach((b, i) => {
      const k = 0.2 + i * 0.2;
      b.position.set(0, h * k, radiusAt(k) + 0.02);
      // The face needs a hole to look through.
      b.visible = !ended && !(phase === 1 && Math.abs(h * k - CONFIG.boss.buttonhole) < 0.4) && h > 0.6;
    });
    // Elbows and knees push out in the wrong places while they walk.
    this.bulges.forEach((b, i) => {
      const k = 0.24 + i * 0.27;
      const side = Math.sin(c * pace * 0.5 + i * 2.1);
      const busy = ended || i >= 3 - phase ? 0 : walking ? 1 : 0.35;
      b.visible = busy > 0;
      b.position.set(side * radiusAt(k) * (0.55 + 0.3 * busy), h * k, 0.12);
      b.scale.setScalar(0.22 + 0.12 * busy * Math.abs(side));
    });
    this.pockets.forEach((p, i) => {
      const s = i ? 1 : -1;
      p.position.set(s * 0.36 * flat, h * 0.3, radiusAt(0.3) * 0.88);
      p.rotation.set(-slope, s * 0.5, 0);
      p.visible = h > 1;
    });
    this.collar.position.y = h;
    this.collar.scale.setScalar(phase === 2 && !ended ? 0.8 : 1);
    this.collar.visible = sink < 0.6;

    const salute = ended ? pop((t - 0.75) / 0.3) * (t > 0.75 ? 1 : 0) * (1 - sink) : 0;
    const showing = state === 'presenting' ? Math.min(pop(t / 0.3), clamp((brain.duration - t) / 0.2)) : 0;
    this.arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.scale.setScalar(Math.min(1, Math.max(0.6, h * 0.55)));
      a.position.set(s * radiusAt(0.9), h * 0.88, 0);
      const up = i === 1 ? showing : 0;
      a.rotation.set(-1.25 * up - (walking ? step * s * 0.3 : 0), 0, s * (0.22 + (state === 'pausing' && phase === 2 ? 1.3 : 0) + (i === 1 ? 1.5 * salute : 0)));
      // Bent back so the cuff meets the cap.
      this.elbows[i].rotation.z = i === 1 ? 2.45 * salute : 0;
      a.visible = sink < 0.8;
    });
    this.boots.forEach((b, i) => {
      b.visible = !ended;
      b.position.y = 0.09 + Math.max(0, (i ? 1 : -1) * step) * 0.14;
    });
    this.notice.visible = showing > 0.05;
    this.notice.position.set(0.5, h * 0.8, 1.05);
    this.notice.rotation.z = Math.sin(c * 3) * 0.05;
    this.notice.scale.setScalar(Math.max(0.01, showing));

    // Far too much coat trails behind the last elf.
    const drag = brain.heading || brain.side;
    this.train.visible = phase === 2 && !ended;
    this.train.scale.set(drag, 1 + Math.abs(step) * 0.25, 1);
    if (state === 'splitting') this.train.scale.multiplyScalar(clamp(t / 0.4) || 0.01);

    this.pile.visible = state === 'snowed';
    this.pile.scale.set(2.1, 1.1, 2).multiplyScalar(pop(t / 0.18));

    const out = brain.faceOut;
    this.headRoot.visible = !ended && !(phase === 1 && out === 0);
    this.headRoot.scale.setScalar(CONFIG.elf.scale * (phase === 1 ? 0.55 + 0.45 * out : state === 'splitting' ? clamp(t / 0.5) || 0.01 : 1));
    if (phase === 1) this.headRoot.position.set(0, CONFIG.boss.buttonhole, 0.25 + (CONFIG.boss.faceReach - 0.25) * out);
    else this.headRoot.position.set(0, h + 0.36, 0);
    this.whiskers.visible = phase === 0;
    const hit = ['startled', 'wobbling', 'snowed'].includes(state);
    face.mouth.visible = hit || (state === 'pausing' && phase === 2);
    face.smile.visible = !face.mouth.visible && phase > 0;
    face.tongue.visible = false;
    for (const e of face.eyes) e.scale.set(0.045 * (hit ? 1.5 : 1), 0.06 * (hit ? 1.5 : 1), 0.03);
    face.head.rotation.set(phase === 1 ? 0.12 : 0, 0, -sway * 1.5 + (state === 'exposed' ? Math.sin(c * 4) * 0.06 : 0));
    face.hat.forEach((g, i) => i && (g.rotation.z = -0.5 * brain.side - brain.heading * -0.6 + Math.sin(c * 5 + i) * 0.04));

    // With nobody left on top, cap and painted moustache do the inspecting.
    const headless = phase === 1 || ended;
    this.cap.visible = headless;
    this.cap.position.set(0, h + 0.18, sink * 0.3);
    this.cap.rotation.set(0, 0, Math.sin(c * 3) * 0.04 + sink * 0.35 - sway);
    this.fakeWhiskers.visible = headless && sink < 0.5;
    this.fakeWhiskers.position.set(0, h - 0.12, radiusAt(0.95) + 0.04);
    this.fakeWhiskers.scale.setScalar(1.1);

    if (sink > 0.5 && !this.spilt) {
      this.spilt = true;
      this.onSpill(new Vector3(brain.x, 0.5, brain.z));
    }
  }
}
