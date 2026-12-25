import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, TorusGeometry } from 'three';
import { CONFIG, type ElfKind } from '../game/config';
import type { FrankerBrain, Porter } from '../game/FrankerBrain';
import { addOutline } from '../scene/outline';
import { COLORS } from '../scene/palette';
import { Kit } from './Buildings';
import { createKeepsake, createParcel } from './Cannon';
import { createHead } from './ElfView';
import { FrankView } from './FrankView';
import { ball, box, clamp, mesh, pop } from './parts';
import { glow } from './Street';

const F = CONFIG.franker;
const painted = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
const tube = new CylinderGeometry(1, 1, 1, 9);
const loop = new TorusGeometry(0.2, 0.06, 5, 8);
const spectacle = new TorusGeometry(0.085, 0.014, 4, 10);
const torso = new CylinderGeometry(0.24, 0.44, 0.8, 8);
const limb = new CylinderGeometry(0.075, 0.09, 0.26, 6).translate(0, -0.13, 0);

/** Letters of five by seven bulbs. */
const FONT: Record<string, string[]> = {
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
};
const SIGN = 'NO SUCH ADDRESS';
const PITCH = 0.142;
const LIT = new Color(COLORS.lantern);
const UNLIT = new Color('#54433C');

/** The machine itself: three storeys of iron and brass, and everything on it that never moves. */
function createFront(snow: string) {
  const k = new Kit();
  const { half: w, deep, top } = F;
  k.box(COLORS.mail, [0, top / 2, -deep / 2], [w * 2, top, deep]);
  k.box(COLORS.iron, [0, 0.14, 0.05], [w * 2 + 0.3, 0.28, 0.5]);
  for (const y of [2.12, 3.97, top - 0.06]) k.box(COLORS.brass, [0, y, 0.04], [w * 2 + 0.16, 0.13, 0.2]);
  for (const s of [-1, 1]) {
    k.box(COLORS.brass, [s * (w - 0.08), top / 2, 0.03], [0.2, top, 0.2]);
    // Pipes up the sides, with a cap each.
    k.box(COLORS.iron, [s * (w + 0.35), 2.9, -0.9], [0.4, 5.8, 0.4]).box(COLORS.brass, [s * (w + 0.35), 5.9, -0.9], [0.56, 0.24, 0.56]).box(snow, [s * (w + 0.35), 6.06, -0.9], [0.5, 0.1, 0.5]);
    k.box(COLORS.brass, [s * (w + 0.35), 1.6, -0.9], [0.5, 0.16, 0.5]).box(COLORS.brass, [s * (w + 0.35), 4.2, -0.9], [0.5, 0.16, 0.5]);
  }
  // Behind the arms: a dial on each storey, and a block for the stamp to land on.
  F.arms.forEach((x, i) => {
    for (const y of [3.05, 4.95]) k.wheel(COLORS.brass, [x, y, 0.03], 0.34, 0.1).wheel(COLORS.cream, [x, y, 0.06], 0.27, 0.1).box(COLORS.navy, [x, y + 0.07, 0.115], [0.04, 0.19, 0.02], [0, 0, i * 0.8 + y]);
    k.box(COLORS.woodDark, [x, 0.35, 2], [0.95, 0.7, 0.9]).box(COLORS.iron, [x, 0.73, 2], [1.05, 0.1, 1]);
    k.box(COLORS.iron, [x, 2.35, 0.2], [0.5, 0.34, 0.5]);
  });
  // The board with the lights.
  k.box(COLORS.navy, [0, top + 0.78, -0.2], [13.4, 1.4, 0.2]).box(COLORS.brass, [0, top + 1.5, -0.18], [13.6, 0.1, 0.28]).box(snow, [0, top + 1.59, -0.2], [13.5, 0.12, 0.34]);
  for (const x of [-5, 0, 5]) k.box(COLORS.iron, [x, top + 0.5, -0.45], [0.16, 1.2, 0.3]);
  k.box(snow, [0, top + 0.05, -deep / 2 - 0.3], [w * 2, 0.16, deep - 0.6]);
  const m = new Mesh(k.geometry(), painted);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** One hatch: a dark mouth behind a brass flap, like the one a Frank has. */
class Hatch {
  readonly root = new Group();
  private flap = new Group();
  /** The machine's own light, seen through the open hatch. */
  private light = new Mesh(box, glow);
  private wrapping = new Group();
  private outline: (on: boolean) => void;
  private gape = 0;

  constructor({ x, y }: { x: number; y: number }) {
    const { half: w, tall: h } = F.hatch;
    const { root, flap, wrapping } = this;
    root.position.set(x, y, 0);
    const mouth = new Group();
    mouth.add(mesh(box, COLORS.leather, 0, 0, 0.06, w * 2 + 0.24, h * 2 + 0.24, 0.14), mesh(box, COLORS.barnHole, 0, 0, 0.12, w * 2, h * 2, 0.06));
    flap.position.set(0, h, 0.2);
    flap.add(mesh(box, COLORS.brass, 0, -h, 0, w * 2 + 0.04, h * 2, 0.08), mesh(box, COLORS.leather, 0, -h * 1.55, 0.06, 0.6, 0.1, 0.06), mesh(box, COLORS.label, 0, -h * 0.8, 0.05, 0.62, 0.34, 0.02));
    this.light.position.z = 0.13;
    this.light.scale.set(w * 2 - 0.1, h * 2 - 0.1, 0.06);
    root.add(mouth, flap, this.light);
    this.outline = addOutline(mouth);

    wrapping.add(mesh(box, COLORS.teal, 0, 0, 0.2, 0.26, h * 2 + 0.34, 0.2), mesh(box, COLORS.teal, 0, 0, 0.2, w * 2 + 0.34, 0.26, 0.2), mesh(ball, COLORS.teal, 0, h + 0.2, 0.32, 0.13));
    for (const s of [-1, 1]) {
      const bow = mesh(loop, COLORS.teal, s * 0.26, h + 0.26, 0.3, 1.25, 0.95, 1.3);
      bow.rotation.z = s * 0.4;
      wrapping.add(bow);
    }
    const parcel = createParcel(2.6);
    parcel.position.set(0.05, 0, 0.46);
    parcel.rotation.set(0.15, 0.3, 0.2);
    wrapping.add(parcel);
    root.add(wrapping);
  }

  update(dt: number, clock: number, now: { open: boolean; rattling: boolean; jammed: boolean; choking: number | null }) {
    this.gape += ((now.open || now.jammed ? 1 : 0) - this.gape) * (dt ? Math.min(1, dt * 16) : 1);
    this.flap.rotation.x = -1.75 * this.gape - (now.rattling ? Math.abs(Math.sin(clock * 31)) * 0.2 : 0);
    this.outline(now.open);
    this.light.visible = now.open;
    this.wrapping.visible = now.jammed;
    const t = now.choking;
    this.wrapping.scale.setScalar(t === null ? 1 : 0.6 + 0.4 * pop(t / 0.3));
    this.root.rotation.z = t === null ? 0 : Math.sin(clock * 46) * 0.06 * clamp(1 - t / 0.9);
  }
}

/** A drawer beside each hatch. An elf comes up out of it to point the right one out. */
class Caller {
  readonly root = new Group();
  private drawer = new Group();
  private elf = new Group();
  private arms: Group[] = [];
  private face;
  private up = 0;

  constructor({ x, y }: { x: number; y: number }, kind: ElfKind) {
    const { root, drawer, elf } = this;
    root.position.set(x + F.caller.x, y, 0);
    drawer.add(mesh(box, COLORS.stoneDark, 0, -0.32, -0.36, 0.84, 0.6, 0.8), mesh(box, COLORS.barnHole, 0, -0.01, -0.34, 0.72, 0.04, 0.68), mesh(box, COLORS.iron, 0, -0.32, 0.06, 0.92, 0.66, 0.08));
    drawer.add(mesh(box, COLORS.label, 0, -0.24, 0.11, 0.44, 0.2, 0.02), mesh(box, COLORS.brass, 0, -0.46, 0.13, 0.3, 0.07, 0.08));
    this.face = createHead(kind);
    this.face.head.position.y = 0.5;
    elf.add(mesh(torso, COLORS.elfCoat, 0, 0, 0, 0.75, 0.8, 0.75), this.face.head);
    for (const s of [-1, 1]) {
      const arm = new Group();
      arm.position.set(s * 0.24, 0.2, 0);
      arm.add(mesh(limb, COLORS.elfCoat), mesh(ball, COLORS.leather, 0, -0.3, 0, 0.09));
      this.arms.push(arm);
      elf.add(arm);
    }
    this.face.tongue.visible = false;
    root.add(drawer, elf);
  }

  update(dt: number, clock: number, calling: boolean) {
    this.up += ((calling ? 1 : 0) - this.up) * (dt ? Math.min(1, dt * 11) : 1);
    const { up, elf, drawer, arms, face } = this;
    drawer.position.z = 0.02 + 0.75 * clamp(up * 1.6);
    elf.visible = up > 0.2;
    elf.position.set(0, -0.75 + 0.75 * up + Math.abs(Math.sin(clock * 9)) * 0.06 * up, drawer.position.z - 0.34);
    elf.scale.setScalar(0.4 + 0.6 * clamp(up * 1.4));
    // One arm points at the hatch, the other waves.
    arms[0].rotation.set(-0.2, 0, -1.65 + Math.sin(clock * 14) * 0.16);
    arms[1].rotation.set(0, 0, 2.6 + Math.sin(clock * 17) * 0.35);
    face.mouth.visible = calling;
    face.smile.visible = !calling;
    face.head.rotation.set(0, -0.35, Math.sin(clock * 9) * 0.1);
  }
}

/** Postmaster Hobb, from the chest up: cap, spectacles, buttoned to the chin. */
export function createHobb() {
  const root = new Group();
  const head = new Group();
  head.position.y = 0.72;
  head.add(mesh(ball, COLORS.skin, 0, 0, 0, 0.23, 0.33, 0.25), mesh(box, '#DDAE8A', 0, -0.03, 0.27, 0.07, 0.18, 0.12));
  head.add(mesh(tube, COLORS.navy, 0, 0.29, 0, 0.29, 0.17, 0.29), mesh(tube, COLORS.navy, 0, 0.4, -0.01, 0.35, 0.09, 0.35), mesh(box, '#141A2E', 0, 0.21, 0.27, 0.42, 0.04, 0.2), mesh(ball, COLORS.brass, 0, 0.32, 0.29, 0.06, 0.07, 0.03));
  const eyes: Mesh[] = [];
  const glasses = new Group();
  head.add(glasses);
  const brows: Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = mesh(ball, COLORS.navy, s * 0.105, 0.04, 0.225, 0.032, 0.042, 0.02);
    const brow = mesh(box, COLORS.stone, s * 0.11, 0.155, 0.235, 0.13, 0.03, 0.03);
    brow.rotation.z = -s * 0.35;
    eyes.push(eye);
    brows.push(brow);
    glasses.add(mesh(spectacle, COLORS.brass, s * 0.105, 0.04, 0.25));
    head.add(mesh(ball, COLORS.label, s * 0.105, 0.04, 0.2, 0.075, 0.075, 0.03), eye, brow, mesh(ball, COLORS.stone, s * 0.23, 0.04, -0.05, 0.05, 0.12, 0.12));
  }
  const mouth = mesh(box, '#6B3A34', 0, -0.2, 0.215, 0.12, 0.03, 0.03);
  head.add(mouth);
  root.add(mesh(torso, COLORS.coat, 0, 0, 0), mesh(tube, COLORS.coat, 0, 0.43, 0, 0.2, 0.16, 0.2), head);
  for (const y of [0.24, 0.04, -0.16]) for (const s of [-1, 1]) root.add(mesh(ball, COLORS.brass, s * 0.1, y, 0.33 - y * 0.2, 0.032));
  const hands = [-1, 1].map((s) => {
    const hand = new Group();
    hand.add(mesh(ball, COLORS.skin, 0, 0, 0, 0.09, 0.1, 0.07), mesh(tube, COLORS.coat, s * 0.06, -0.2, -0.05, 0.1, 0.32, 0.1));
    root.add(hand);
    return hand;
  });
  return { root, head, eyes, brows, mouth, hands, glasses };
}

/** The Great Franker, with Hobb in it. Reads its brain, never changes it. */
export class FrankerView {
  readonly root = new Group();
  /** Franks on their way past; they walk in the yard, not on the machine. */
  readonly yard = new Group();
  private body = new Group();
  private hatches: Hatch[];
  private callers: Caller[];
  private arms: Group[];
  private bulbs: InstancedMesh;
  /** The letter each bulb belongs to, from 0 to 1 along the sign. */
  private along: number[] = [];
  private shade: Mesh;
  private shown = -1;
  private blind = new Group();
  private raised = 0;
  readonly hobb = createHobb();
  readonly window = new Group();
  /** A scene of the ending decides what Hobb and the lights do. `droop`: how far the arms have sunk. */
  staged = false;
  lights: 'all' | 'address' | 'none' = 'all';
  lamp = true;
  droop = 0;
  private outline: (on: boolean) => void;
  private gift = createKeepsake();
  private porters = new Map<Porter, FrankView>();
  private clock = 0;

  constructor(private brain: FrankerBrain, snow: string = COLORS.snow) {
    const { root, body } = this;
    const at = brain.at({ x: 0, y: 0 });
    root.position.set(at.x, 0, at.z);
    root.rotation.y = brain.stop.yaw;
    body.add(createFront(snow));
    this.hatches = F.hatches.map((h) => new Hatch(h));
    const kinds: ElfKind[] = ['pincher', 'skitter', 'wick', 'stacker', 'hatstand'];
    this.callers = F.hatches.map((h, i) => new Caller(h, kinds[i % kinds.length]));
    body.add(...this.hatches.map((h) => h.root), ...this.callers.map((c) => c.root));

    this.arms = F.arms.map((x) => {
      const arm = new Group();
      arm.position.set(x, 2.4, 0.5);
      arm.add(mesh(tube, COLORS.iron, 0, 1, 0, 0.13, 2, 0.13), mesh(ball, COLORS.brass, 0, 0, 0, 0.24));
      arm.add(mesh(box, COLORS.navy, 0, 2.05, 0, 0.8, 0.3, 0.8), mesh(box, COLORS.red, 0, 2.24, 0, 0.7, 0.1, 0.7));
      body.add(arm);
      return arm;
    });

    // A bay window: light behind him, a sill in front, and a blind over all of it.
    const { window, hobb, blind } = this;
    window.position.set(F.window.x, F.window.y, 0);
    const frame = new Group();
    for (const s of [-1, 1]) frame.add(mesh(box, COLORS.brass, s * 1.02, 0, 0.4, 0.14, 1.66, 0.8), mesh(box, COLORS.brass, 0, s * 0.8, 0.4, 2.18, 0.14, 0.84));
    window.add(frame, new Mesh(new PlaneGeometry(1.94, 1.5), glow));
    window.children[1].position.z = 0.03;
    this.outline = addOutline(frame);
    hobb.root.position.set(0, -0.5, 0.36);
    hobb.root.scale.setScalar(0.92);
    blind.position.set(0, 0.74, 0.74);
    for (let i = 0; i < 6; i++) blind.add(mesh(box, i % 2 ? COLORS.cream : COLORS.barnCard, 0, -0.125 - i * 0.247, 0, 1.9, 0.247, 0.05));
    this.gift.scale.setScalar(2.1);
    this.gift.position.set(0.3, -0.52, 0.92);
    this.gift.rotation.set(0.3, -0.3, 0);
    window.add(hobb.root, blind, this.gift);
    body.add(window);

    // The lights.
    const spots: [number, number][] = [];
    [...SIGN].forEach((letter, i) =>
      FONT[letter]?.forEach((row, y) =>
        [...row].forEach((dot, x) => {
          if (dot !== '#') return;
          spots.push([(i * 6 + x - (SIGN.length * 6 - 2) / 2) * PITCH, F.top + 0.78 + (3 - y) * PITCH * 1.05]);
          this.along.push(i / SIGN.length);
        }),
      ),
    );
    this.bulbs = new InstancedMesh(ball, new MeshBasicMaterial({ transparent: true, fog: false }), spots.length);
    spots.forEach(([x, y], i) => {
      this.bulbs.setMatrixAt(i, new Matrix4().makeScale(0.066, 0.066, 0.05).setPosition(x, y, -0.06));
      this.bulbs.setColorAt(i, UNLIT);
    });
    this.bulbs.frustumCulled = false;
    this.bulbs.renderOrder = 9;
    body.add(this.bulbs);

    // Night falls over everything but the lights.
    this.shade = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { dark: { value: 0 } },
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'uniform float dark; void main() { gl_FragColor = vec4(0.02, 0.025, 0.06, dark); }',
        transparent: true, depthTest: false, depthWrite: false,
      }),
    );
    this.shade.frustumCulled = false;
    this.shade.renderOrder = 8;
    root.add(body, this.shade);
  }

  /** Something hit the brass, or an arm came down on it. */
  private shudder = 0;
  bump(k = 1) {
    this.shudder = Math.max(this.shudder, k);
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, body, hobb } = this;
    const { state, t } = brain;
    this.clock += dt;
    const c = this.clock;
    this.shudder = Math.max(0, this.shudder - dt * 3);
    const quake = state === 'breaking' ? clamp(1.4 - t) : 0;
    body.position.x = Math.sin(c * 52) * 0.05 * Math.max(this.shudder, quake);
    body.rotation.z = Math.sin(c * 37) * 0.004 * Math.max(this.shudder, quake * 2);

    const open = brain.phase < 2 && (state === 'open' || state === 'startled') ? brain.next : -1;
    this.hatches.forEach((h, i) =>
      h.update(dt, c, {
        open: i === open,
        rattling: brain.rattling.includes(i),
        jammed: brain.jammed.includes(i),
        choking: brain.jammed.at(-1) === i && (state === 'jamming' || state === 'breaking') ? t : null,
      }),
    );
    this.callers.forEach((caller, i) => caller.update(dt, c, brain.caller === i));
    this.arms.forEach((arm, i) => {
      const k = this.staged ? F.rest * (1 - this.droop) : brain.arm(i);
      arm.rotation.x = 2.2 * (1 - k) - 0.12 + (state === 'raising' ? Math.sin(c * 40 + i) * 0.03 : 0);
    });

    const word = this.staged ? { all: 1, address: 2, none: 0 }[this.lights] : 0;
    const lit = this.staged ? word : brain.lit;
    if (lit !== this.shown) {
      this.shown = lit;
      this.along.forEach((a, i) => this.bulbs.setColorAt(i, (lit === 2 ? a > 0.5 : a < lit) ? LIT : UNLIT));
      this.bulbs.instanceColor!.needsUpdate = true;
    }
    (this.shade.material as ShaderMaterial).uniforms.dark.value = brain.dark * 0.72;
    this.shade.visible = brain.dark > 0;

    for (const p of brain.porters) {
      let view = this.porters.get(p);
      if (!view) {
        view = new FrankView(p);
        this.porters.set(p, view);
        this.yard.add(view.root);
      }
      view.update(dt, eye);
    }
    for (const [p, view] of this.porters) {
      if (brain.porters.includes(p)) continue;
      this.yard.remove(view.root);
      this.porters.delete(p);
    }

    this.window.children[1].visible = this.lamp;
    if (this.staged) {
      this.blind.scale.y = 0.05;
      this.gift.visible = false;
      this.outline(false);
      return;
    }
    this.raised += (brain.blind - this.raised) * (dt ? Math.min(1, dt * 9) : 1);
    // It never closes quite all the way: he keeps looking whether anybody is looking.
    const peek = brain.phase < 2 ? 0.1 + 0.08 * clamp(Math.sin(c * 0.8) * 3) : 0;
    this.blind.scale.y = Math.max(0.05, 1 - Math.max(this.raised, peek));
    this.outline(brain.phase === 2 && brain.hittable);

    const got = state === 'defeated';
    this.gift.visible = got;
    // Hands before his face, until there is something to look at.
    const calm = got ? clamp((t - 0.5) / 0.7) : 0;
    hobb.root.position.y = -0.5 + (got && t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.08 : 0);
    hobb.root.rotation.z = Math.sin(c * 23) * 0.012 * (1 - calm);
    hobb.head.rotation.set(0.42 * calm, 0.3 * calm + Math.sin(c * 1.9) * 0.35 * (1 - calm), 0);
    hobb.hands.forEach((h, i) => {
      const s = i ? 1 : -1;
      const shy = { x: s * 0.3, y: 0.42 + Math.sin(c * 21 + i) * 0.012, z: 0.32 };
      const reach = { x: 0.3 + s * 0.27, y: 0.08, z: 0.5 };
      h.position.set(shy.x + (reach.x - shy.x) * calm, shy.y + (reach.y - shy.y) * calm, shy.z + (reach.z - shy.z) * calm);
    });
    hobb.brows.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * 0.35 * (1 - calm * 0.5)));
    hobb.mouth.scale.set(0.12 - 0.03 * calm, 0.05 - 0.025 * calm, 0.03);
  }
}
