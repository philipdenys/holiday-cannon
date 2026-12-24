import { CylinderGeometry, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { CONFIG } from '../game/config';
import type { RunBrain } from '../game/RunBrain';
import { addOutline } from '../scene/outline';
import { COLORS } from '../scene/palette';
import { createGift, createHead } from './ElfView';
import { ball, box, clamp, mesh, pop } from './parts';
import { glass, glow, roof } from './Street';

const torso = new CylinderGeometry(0.19, 0.3, 0.5, 8);
const limb = new CylinderGeometry(0.075, 0.09, 0.26, 6).translate(0, -0.13, 0);
const curl = new TorusGeometry(0.55, 0.07, 5, 8, Math.PI * 0.75);
const rod = new CylinderGeometry(0.04, 0.05, 1, 6).translate(0, 0.5, 0);
/** From the feet to the middle of the head. */
const NECK = 0.95;
const TARP = '#7C8398';

/** Someone aboard, from the waist up most of the time. */
class Hand {
  readonly root = new Group();
  readonly arms: Group[] = [];
  readonly face;
  readonly outline: (on: boolean) => void;
  private gift: Group;
  private clock = Math.random() * 9;

  constructor(kind: Parameters<typeof createHead>[0], coat: string, gift: number) {
    const body = new Group();
    this.face = createHead(kind);
    this.face.head.position.y = NECK;
    body.add(mesh(torso, coat, 0, 0.42, 0), this.face.head);
    for (const s of [-1, 1]) {
      const arm = new Group();
      arm.position.set(s * 0.24, 0.62, 0);
      arm.add(mesh(limb, coat), mesh(ball, COLORS.leather, 0, -0.3, 0, 0.09));
      this.arms.push(arm);
      body.add(arm);
    }
    this.outline = addOutline(body);
    this.gift = createGift(gift);
    this.gift.position.set(0, 1.75, 0.1);
    this.root.add(body, this.gift);
    this.root.scale.setScalar(CONFIG.elf.scale);
  }

  /** `mood`: what the arms and the face do. */
  update(dt: number, mood: 'steer' | 'taunt' | 'shock' | 'joy' | 'salute' | 'order') {
    this.clock += dt;
    const c = this.clock;
    const { face, arms } = this;
    const wave = Math.sin(c * 18) * 0.2;
    const pose: Record<typeof mood, [forward: number[], out: number[]]> = {
      steer: [[1, 1], [0.1, 0.1]],
      taunt: [[0, 0], [2.4 + wave, 2.4 - wave]],
      shock: [[0, 0], [1.3, 1.3]],
      joy: [[0.2, 0.2], [2.8, 2.8]],
      salute: [[0.5, 0], [0.1, 2.3]],
      order: [[0, 1.5], [0.3, 0.6 + wave]],
    };
    const [forward, out] = pose[mood];
    arms.forEach((a, i) => a.rotation.set(-forward[i], 0, (i ? 1 : -1) * out[i]));
    this.gift.visible = mood === 'joy';
    const open = mood === 'steer' || mood === 'salute' ? 0 : mood === 'order' ? 0.6 + Math.sin(c * 20) * 0.4 : 1;
    face.mouth.visible = open > 0;
    face.mouth.scale.set(0.1, 0.115 * Math.max(0.2, open), 0.07);
    face.smile.visible = open === 0;
    face.tongue.visible = mood === 'taunt';
    const wide = mood === 'shock' || mood === 'joy' ? 1.4 : 1;
    for (const e of face.eyes) e.scale.set(0.045 * wide, 0.06 * wide, 0.03);
    face.head.rotation.z = mood === 'taunt' || mood === 'joy' ? Math.sin(c * 9) * 0.14 : 0;
    // The wind of the ride pulls every hat back.
    face.hat.forEach((h, i) => i && (h.rotation.z = 0.4 + Math.sin(c * 9 + i) * 0.08));
  }
}

/** The long sledge, its cargo and everyone aboard. Reads the brain, never changes it. */
export class RunView {
  readonly root = new Group();
  private hull = new Group();
  private crew: Hand[];
  private captain = new Hand('captain', COLORS.navy, 0);
  private lamp = new Group();
  private bank = new Group();
  private drift = new Group();
  private lid = new Group();
  private clock = 0;
  private burst = false;
  private spilt = false;
  private spray = 0;
  private jolt = 0;
  onBurst: (at: Vector3) => void = () => {};
  onSpray: (at: Vector3) => void = () => {};
  onSpill: (at: Vector3) => void = () => {};

  constructor(private brain: RunBrain) {
    const { hull, lamp } = this;
    const { length, slots, stern } = CONFIG.run;
    const half = length / 2;
    for (const z of [-0.55, 0.62]) {
      hull.add(mesh(box, COLORS.iron, 0, 0.1, z, length, 0.09, 0.1));
      const front = mesh(curl, COLORS.iron, half, 0.65, z);
      front.rotation.z = -Math.PI / 2;
      hull.add(front);
      for (let x = -half + 0.8; x < half; x += 1.9) hull.add(mesh(box, COLORS.woodDark, x, 0.3, z, 0.1, 0.4, 0.1));
    }
    // Planked like a ship, with a raised bow and stern.
    for (let i = 0; i < 3; i++) hull.add(mesh(box, i % 2 ? COLORS.woodDark : COLORS.wood, 0, 0.55 + i * 0.22, 0.05, length - 0.3 + i * 0.22, 0.2, 1.5 + i * 0.08));
    const bow = mesh(box, COLORS.wood, half + 0.05, 1.1, 0.05, 0.9, 0.24, 1.3);
    bow.rotation.z = 0.5;
    hull.add(bow, mesh(box, COLORS.woodDark, stern, 1.22, 0.68, 1.3, 0.62, 0.14), mesh(box, COLORS.brass, stern, 1.55, 0.7, 1.4, 0.07, 0.18));

    // Crates and sacks along the near side: what the crew ducks behind.
    const heights = [0.72, 0.6, 0.74, 0.62, 0.7, 0.55];
    heights.forEach((h, i) => {
      const x = -2.9 + i * 1.25;
      if (i % 2) hull.add(mesh(ball, TARP, x, 1.35, 0.42, 0.66, h * 0.72, 0.42));
      else {
        hull.add(mesh(box, COLORS.wood, x, 1.1 + h / 2, 0.42, 1.12, h, 0.7), mesh(box, COLORS.woodDark, x, 1.1 + h / 2, 0.78, 0.1, h, 0.04));
        for (const y of [0.14, 0.86]) hull.add(mesh(box, COLORS.woodDark, x, 1.1 + h * y, 0.78, 1.14, 0.08, 0.04));
      }
    });
    // Hides the feet of whoever ducks.
    hull.add(mesh(box, COLORS.woodDark, 0.3, 1.3, 0.12, 7.4, 0.5, 0.1));
    this.lid.add(mesh(box, TARP, 0, 0, 0, 1.2, 0.08, 0.75));
    this.lid.position.set(0.85, 1.9, 0.42);
    hull.add(this.lid);

    // The one lantern, at the bow.
    lamp.position.set(half - 0.35, 2.95, 0);
    const light = new Mesh(glass, glow);
    light.position.y = -0.42;
    lamp.add(mesh(roof, COLORS.brass, 0, -0.14, 0), light, mesh(box, COLORS.brass, 0, -0.64, 0, 0.3, 0.05, 0.3));
    hull.add(mesh(rod, COLORS.woodDark, half - 0.75, 1.1, 0, 1, 1.95, 1), mesh(box, COLORS.woodDark, half - 0.55, 2.98, 0, 0.5, 0.06, 0.06), lamp);
    // Tiller
    const tiller = mesh(box, COLORS.woodDark, stern - 0.35, 1.75, 0.2, 0.9, 0.08, 0.08);
    tiller.rotation.z = 0.35;
    hull.add(tiller);

    this.crew = slots.map((_, i) => new Hand((['pincher', 'skitter', 'wick', 'pincher'] as const)[i], COLORS.elfCoat, i % 3));
    hull.add(this.captain.root, ...this.crew.map((h) => h.root));

    const heap = (parent: Group, size: number) => {
      for (const [x, y, z, s] of [[0, 0, 0, 1], [-1.1, -0.1, 0.3, 0.75], [1.1, -0.15, 0.2, 0.7], [0.3, 0.1, 0.8, 0.6]]) parent.add(mesh(ball, '#A9B8D6', x * size, y * size, z * size, 1.1 * s * size, 0.95 * s * size, 0.9 * s * size));
    };
    heap(this.bank, 1.9);
    heap(this.drift, 1);
    // One foot deep, and not an inch more.
    this.drift.scale.y = 0.42;
    this.root.add(hull, this.bank, this.drift);
  }

  /** A parcel hit wood. */
  bump() {
    this.jolt = 1;
  }

  update(dt: number) {
    const { brain, hull } = this;
    const { z, slots, stern, headHeight, crouch, length, enter } = CONFIG.run;
    this.clock += dt;
    this.jolt = Math.max(0, this.jolt - dt * 4);
    const c = this.clock;
    const { state, t } = brain;
    const pace = brain.speed / CONFIG.run.speed;
    const sinking = state === 'sinking' ? clamp((t - CONFIG.run.stopTime) / 1.2) : 0;
    hull.position.set(brain.x, Math.abs(Math.sin(c * 6.5)) * 0.07 * pace - sinking * 0.3, z);
    hull.rotation.z = Math.sin(c * 4.1) * 0.012 * pace - sinking * 0.09 + Math.sin(this.jolt * 14) * this.jolt * 0.015;
    this.lamp.rotation.z = 0.35 * pace + Math.sin(c * 5) * 0.12;

    const weak = brain.weakPoints;
    const place = (h: Hand, x: number, rise: number) => {
      h.root.visible = rise > 0;
      h.root.position.set(x, headHeight - NECK * CONFIG.elf.scale - (1 - pop(rise)) * crouch, 0);
    };
    brain.crew.forEach((s, i) => {
      place(this.crew[i], slots[i], s.rise);
      this.crew[i].outline(weak.some((w) => w.who === i));
      this.crew[i].update(dt, s.state === 'startled' ? 'shock' : s.state === 'hit' ? 'joy' : 'taunt');
    });
    place(this.captain, stern, Math.max(0.35, brain.captain));
    this.captain.outline(weak.some((w) => w.who === 'captain'));
    this.captain.update(dt, brain.captainStartled ? 'shock' : brain.beaten ? 'salute' : ['hailing', 'bracing', 'breaking'].includes(state) ? 'order' : 'steer');

    // The snowbank she comes through on her way in.
    const wall = -3 - (brain.distance - CONFIG.run.speed * enter * 0.4);
    this.bank.position.set(wall, 0.3, z);
    this.bank.visible = !this.burst;
    if (!this.burst && brain.x + length / 2 > wall) {
      this.burst = true;
      this.onBurst(new Vector3(wall, 1.2, z + 0.8));
    }
    // The last drift meets the bow just as the sledge comes to rest.
    this.drift.visible = state === 'sinking';
    this.drift.position.set(brain.x + length / 2 + 0.5 + brain.runway, 0, z + 0.4);
    this.spray -= dt * pace;
    if (this.spray <= 0) {
      this.spray = 0.11;
      this.onSpray(new Vector3(brain.x + length / 2 + 0.2, 0.15, z + 0.7));
    }
    const spill = state === 'sinking' ? clamp((t - 2.6) / 0.3) : 0;
    this.lid.rotation.z = spill * 1.9;
    this.lid.position.set(0.85 - spill * 0.8, 1.9 + spill * 0.35, 0.42);
    if (spill === 1 && !this.spilt) {
      this.spilt = true;
      this.onSpill(new Vector3(brain.x + 0.9, 2, z + 0.7));
    }
  }
}
