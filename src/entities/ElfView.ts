import {
  AdditiveBlending, CircleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { CONFIG, type ElfKind } from '../game/config';
import type { ElfBrain } from '../game/ElfBrain';
import { addOutline } from '../scene/outline';
import { COLORS } from '../scene/palette';
import { ball, box, clamp, mesh, pop } from './parts';
import { createPile } from './SnowLoadView';
import { createNameSign, createPool, createVoidStamp, glass, glow, NAMES, roof } from './Street';

const torso = new CylinderGeometry(0.19, 0.3, 0.42, 8);
const limb = new CylinderGeometry(0.075, 0.09, 0.26, 6).translate(0, -0.13, 0);
const ear = new ConeGeometry(0.09, 0.32, 5);
/** Half a ball, flat side up: a big laughing mouth. */
const laugh = new SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
const smile = new TorusGeometry(0.1, 0.018, 4, 8, Math.PI).rotateZ(Math.PI);
const hatParts = [
  new CylinderGeometry(0.25, 0.36, 0.2, 9).translate(0, 0.1, 0),
  new CylinderGeometry(0.17, 0.25, 0.24, 9).translate(0, 0.06, 0),
  new CylinderGeometry(0.1, 0.17, 0.24, 9).translate(0, 0.06, 0),
  new ConeGeometry(0.11, 0.32, 9).translate(0, 0.1, 0),
];
const hatHeights = [0.2, 0.18, 0.18];
const beanie = new SphereGeometry(0.37, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const brim = new CylinderGeometry(0.385, 0.37, 0.12, 9);
/** A Wick's hat: a broad flat brim under a short, blunt crown. */
const wideBrim = new CylinderGeometry(0.6, 0.66, 0.06, 10);
const crown = [new CylinderGeometry(0.24, 0.34, 0.24, 9).translate(0, 0.12, 0), new CylinderGeometry(0.1, 0.24, 0.2, 9).translate(0, 0.1, 0)];
/** Half a disc, flat side down. */
const bicorne = new CylinderGeometry(0.62, 0.62, 0.2, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(-Math.PI / 2);
const porter = new CylinderGeometry(0.42, 0.36, 0.2, 9);
const rod = new CylinderGeometry(0.028, 0.034, 1, 6).translate(0, 0.5, 0);
const halo = new CircleGeometry(1, 14);
const haze = new MeshBasicMaterial({ color: COLORS.lantern, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, fog: false });

export function createGift(kind: number) {
  const g = new Group();
  if (kind === 0) {
    // rubber duck
    g.add(mesh(ball, COLORS.yellow, 0, 0.12, 0, 0.17, 0.13, 0.2), mesh(ball, COLORS.yellow, 0, 0.3, 0.08, 0.11));
    g.add(mesh(box, '#F0803C', 0, 0.28, 0.2, 0.1, 0.04, 0.09));
    g.add(mesh(ball, COLORS.navy, 0.06, 0.34, 0.16, 0.022), mesh(ball, COLORS.navy, -0.06, 0.34, 0.16, 0.022));
  } else if (kind === 1) {
    // toy bear
    g.add(mesh(ball, COLORS.wood, 0, 0.13, 0, 0.14), mesh(ball, COLORS.wood, 0, 0.33, 0, 0.12));
    for (const s of [-1, 1]) {
      g.add(mesh(ball, COLORS.wood, s * 0.09, 0.43, 0, 0.05), mesh(ball, COLORS.wood, s * 0.14, 0.17, 0.05, 0.055));
      g.add(mesh(ball, COLORS.navy, s * 0.045, 0.36, 0.1, 0.02));
    }
    g.add(mesh(ball, COLORS.label, 0, 0.3, 0.1, 0.045));
  } else {
    // blue mug
    g.add(mesh(new CylinderGeometry(0.14, 0.12, 0.28, 8), COLORS.blue, 0, 0.16, 0));
    g.add(mesh(new CylinderGeometry(0.11, 0.11, 0.02, 8), COLORS.leather, 0, 0.3, 0));
    g.add(mesh(new TorusGeometry(0.08, 0.025, 5, 8), COLORS.blue, 0.17, 0.16, 0));
  }
  return g;
}

const shawl = new CylinderGeometry(0.25, 0.29, 0.15, 8);
/** Something to wear, put on straight away: a scarf, earmuffs or mittens. */
function wear(kind: number, body: Group, head: Group, arms: Group[]) {
  const parts: Mesh[] = [];
  const put = (on: Group, m: Mesh) => {
    parts.push(m);
    on.add(m);
  };
  if (kind === 0) {
    put(body, mesh(shawl, COLORS.blue, 0, 0.6, 0));
    const end = mesh(box, COLORS.blue, 0.13, 0.42, 0.27, 0.14, 0.34, 0.05);
    end.rotation.x = -0.25;
    put(body, end);
    put(body, mesh(box, COLORS.cream, 0.13, 0.3, 0.305, 0.145, 0.06, 0.052));
  } else if (kind === 1) for (const s of [-1, 1]) put(head, mesh(ball, COLORS.yellow, s * 0.36, 0.02, 0.02, 0.13, 0.17, 0.17));
  else for (const arm of arms) {
    put(arm, mesh(ball, COLORS.mitten, 0, -0.32, 0, 0.14, 0.15, 0.14));
    put(arm, mesh(ball, COLORS.cream, 0, -0.2, 0, 0.11, 0.05, 0.11));
  }
  return parts.map((part) => ({ part, size: part.scale.clone() }));
}

/** Who is next to hold up his name. */
let turnOf = 0;

/** Stolen mail: bright gift wrap, unlike the cannon's plain brown parcels. */
export function createStolenParcel(kind: number) {
  const g = new Group();
  g.add(mesh(box, kind % 2 ? COLORS.magenta : COLORS.teal, 0, 0, 0, 0.42, 0.34, 0.34));
  g.add(mesh(box, COLORS.cream, 0, 0, 0, 0.07, 0.35, 0.35), mesh(box, COLORS.cream, 0, 0, 0, 0.43, 0.35, 0.07));
  g.add(mesh(box, COLORS.label, 0.12, -0.08, 0.176, 0.14, 0.1, 0.01));
  return g;
}

const shine = new MeshBasicMaterial({ color: '#FFF8DC' });
/** Express mail. The bow on top tells it apart without its colour. */
export function createGoldenParcel() {
  const g = new Group();
  g.add(mesh(box, COLORS.gold, 0, 0, 0, 0.42, 0.34, 0.34));
  g.add(mesh(box, COLORS.bow, 0, 0, 0, 0.08, 0.35, 0.35), mesh(box, COLORS.bow, 0, 0, 0, 0.43, 0.35, 0.08));
  for (const s of [-1, 1]) {
    const loop = mesh(ball, COLORS.bow, s * 0.15, 0.26, 0, 0.16, 0.1, 0.07);
    loop.rotation.z = s * 0.45;
    g.add(loop);
  }
  g.add(mesh(ball, COLORS.bow, 0, 0.21, 0, 0.07, 0.07, 0.07));
  return g;
}

/** A Stacker's tower, taller than he is himself. Stolen mail, every one. */
export function createTower() {
  let y: number = CONFIG.tower.base;
  return CONFIG.tower.parcels.map((h, i) => {
    const g = new Group();
    const w = 0.62 - i * 0.05;
    g.add(mesh(box, i % 2 ? COLORS.magenta : COLORS.teal, 0, h / 2, 0, w, h, 0.46), mesh(box, COLORS.cream, 0, h / 2, 0, 0.08, h + 0.012, 0.472), mesh(box, COLORS.label, w * 0.28, h * 0.4, 0.236, 0.15, 0.11, 0.01));
    g.rotation.y = (i % 2 ? 1 : -1) * 0.12;
    g.position.y = y;
    y += h;
    return g;
  });
}

/** An elf's head: a Pincher's long red hat, which the boss wears too, a Skitter's blue bobble hat, a Wick's wide lilac one, a Hatstand's puffy orange cap or a Stacker's flat yellow one. */
export function createHead(kind: ElfKind | 'captain' = 'pincher') {
  const head = new Group();
  const hat: Group[] = [];
  const eyes: Mesh[] = [];
  const grin = mesh(smile, COLORS.woodDark, 0, -0.13, 0.285);
  const mouth = mesh(laugh, '#6B3A34', 0, -0.13, 0.25, 0.09, 0.07, 0.05);
  const tongue = mesh(box, '#D98A86', 0, -0.23, 0.29, 0.07, 0.1, 0.03);
  head.add(mesh(ball, COLORS.skin, 0, 0, 0, 0.34, 0.31, 0.31));
  head.add(mesh(ball, '#E0A585', 0, -0.04, 0.33, 0.085));
  for (const s of [-1, 1]) {
    const e = mesh(ear, COLORS.skin, s * 0.42, 0.02, -0.02, 1, 1, 0.6);
    e.rotation.z = -s * 1.2;
    const eye = mesh(ball, COLORS.navy, s * 0.125, 0.05, 0.275, 0.045, 0.06, 0.03);
    eyes.push(eye);
    head.add(e, eye);
  }
  head.add(grin, mouth, tongue);

  if (kind === 'skitter') {
    const cap = new Group();
    cap.position.y = 0.1;
    cap.add(mesh(beanie, COLORS.blue), mesh(brim, COLORS.blue, 0, 0.03, 0));
    const bobble = new Group();
    bobble.position.y = 0.36;
    bobble.add(mesh(ball, COLORS.blue, 0, 0.13, 0, 0.17));
    cap.add(bobble);
    head.add(cap);
    hat.push(cap, bobble);
    return { head, hat, eyes, smile: grin, mouth, tongue };
  }
  if (kind === 'hatstand') {
    const { cap, puff } = puffyCap();
    cap.position.y = 0.1;
    head.add(cap);
    hat.push(cap, puff);
    return { head, hat, eyes, smile: grin, mouth, tongue };
  }
  if (kind === 'stacker') {
    // A loading-bay porter's cap: flat, so things stay on it.
    const cap = new Group();
    cap.position.y = 0.1;
    cap.add(mesh(porter, COLORS.yellow, 0, 0.13, 0), mesh(box, COLORS.yellow, 0, 0.06, 0.4, 0.44, 0.05, 0.24));
    head.add(cap);
    hat.push(cap);
    return { head, hat, eyes, smile: grin, mouth, tongue };
  }
  if (kind === 'captain') {
    // A ship captain's hat, worn sideways like an admiral, and a permanent frown.
    const base = new Group();
    base.position.y = 0.2;
    base.add(mesh(bicorne, COLORS.cream, 0, 0, 0, 1.06, 1.08, 0.7), mesh(bicorne, COLORS.navy, 0, 0, 0.03), mesh(ball, COLORS.brass, 0, 0.24, 0.15, 0.09, 0.09, 0.04));
    head.add(base);
    for (const s of [-1, 1]) {
      const brow = mesh(box, COLORS.cream, s * 0.13, 0.14, 0.29, 0.16, 0.045, 0.05);
      brow.rotation.z = s * 0.35;
      head.add(brow);
    }
    return { head, hat, eyes, smile: grin, mouth, tongue };
  }
  if (kind === 'wick') {
    const base = new Group();
    base.position.y = 0.14;
    base.add(mesh(wideBrim, COLORS.lilac), mesh(crown[0], COLORS.lilac));
    const tip = new Group();
    tip.position.y = 0.22;
    tip.add(mesh(crown[1], COLORS.lilac));
    base.add(tip);
    head.add(base);
    hat.push(base, tip);
    return { head, hat, eyes, smile: grin, mouth, tongue };
  }
  let parent: Group = head;
  hatParts.forEach((g, i) => {
    const segment = new Group();
    segment.position.y = i === 0 ? 0.12 : hatHeights[i - 1];
    segment.add(mesh(g, COLORS.red));
    parent.add(segment);
    hat.push(segment);
    parent = segment;
  });
  return { head, hat, eyes, smile: grin, mouth, tongue };
}

function puffyCap() {
  const cap = new Group();
  const puff = new Group();
  puff.position.y = 0.16;
  puff.add(mesh(ball, COLORS.orange, 0.08, 0.1, 0, 0.52, 0.27, 0.47), mesh(ball, COLORS.orange, 0.08, 0.38, 0, 0.09));
  cap.add(mesh(brim, COLORS.orange, 0, 0.08, 0), puff);
  return { cap, puff };
}

/** His other hat, on a stick with a snowball for a face. Its eyes are buttons, so it never blinks. */
export function createDecoy() {
  const g = new Group();
  const { cap } = puffyCap();
  cap.position.y = 0.98;
  g.add(mesh(rod, COLORS.woodDark, 0, 0, 0, 1, 0.8, 1), mesh(ball, COLORS.snow, 0, 0.88, 0, 0.32, 0.3, 0.3), cap);
  for (const s of [-1, 1]) g.add(mesh(ball, COLORS.navy, s * 0.12, 0.93, 0.27, 0.05, 0.05, 0.03));
  return g;
}

/** Everything visible about one Pincher. Reads his brain, never changes it. */
export class ElfView {
  readonly root = new Group();
  /** Turns with him; the stolen parcel does not. */
  private figure = new Group();
  private stolen: Group | null = null;
  private outlineStolen: (on: boolean) => void = () => {};
  /** The light that passes over a golden parcel. */
  private glint: Mesh | null = null;
  /** Less motion: the glint stays where it is. */
  calm = false;
  private body = new Group();
  private face: ReturnType<typeof createHead>;
  private head: Group;
  private hat: Group[];
  private arms: Group[] = [];
  private legs: Group[] = [];
  private eyes: Mesh[];
  private parcel = new Group();
  private flaps: Group[] = [];
  private gift: Group;
  private setOutline: (on: boolean) => void;
  private clock = Math.random() * 10;
  private last: { x: number; z: number };
  private pile = createPile();
  private decoy: Group | null = null;
  /** A Stacker's parcels, from the bottom up. */
  private tower: Group[] = [];
  /** A Wick's lantern on its pole, and the light it throws. */
  private pole: Group | null = null;
  private lamp = new Group();
  private light = new Group();
  private clump = mesh(ball, COLORS.snow, 0.04, 0.3, 0.12, 0.3, 0.12, 0.28);
  /** His name on a stick, for as long as he waits for his mail, and what he puts on afterwards. */
  private sign: Group | null = null;
  private stamped = createVoidStamp();
  private clothes: ReturnType<typeof wear> = [];
  /** Set when he tears the wrapping, once per delivery. */
  private torn = false;
  onTear: (at: Vector3) => void = () => {};

  constructor(private brain: ElfBrain, giftKind: number) {
    this.last = { x: brain.x, z: brain.z };
    this.face = createHead(brain.kind);
    this.head = this.face.head;
    this.hat = this.face.hat;
    this.eyes = this.face.eyes;
    const { body, head } = this;

    // Two heads tall: 0.6 of body, 0.6 of head. The hat goes on top.
    body.add(mesh(torso, COLORS.elfCoat, 0, 0.38, 0));
    body.add(mesh(new CylinderGeometry(0.262, 0.272, 0.06, 8), COLORS.leather, 0, 0.32, 0));
    body.add(mesh(box, COLORS.brass, 0, 0.32, 0.26, 0.09, 0.07, 0.03));
    for (const s of [-1, 1]) {
      const leg = new Group();
      leg.position.set(s * 0.12, 0.22, 0);
      leg.add(mesh(limb, COLORS.elfTrousers, 0, 0, 0, 1.15, 0.6, 1.15));
      leg.add(mesh(box, COLORS.leather, 0, -0.17, 0.04, 0.17, 0.12, 0.25));
      const arm = new Group();
      arm.position.set(s * 0.22, 0.54, 0);
      arm.add(mesh(limb, COLORS.elfCoat));
      arm.add(mesh(ball, COLORS.leather, 0, -0.3, 0, 0.09));
      if (s === 1) arm.add(mesh(new CylinderGeometry(0.094, 0.1, 0.07, 6), COLORS.cream, 0, -0.1, 0));
      this.legs.push(leg);
      this.arms.push(arm);
      body.add(leg, arm);
    }

    head.position.y = 0.86;
    body.add(head);

    if (brain.kind === 'hatstand') this.root.add((this.decoy = createDecoy()));
    if (brain.kind === 'wick') {
      this.pole = new Group();
      const lampLight = new Mesh(glass, glow);
      lampLight.position.y = -0.4;
      this.lamp.add(mesh(roof, COLORS.brass, 0, -0.12, 0), lampLight, mesh(box, COLORS.brass, 0, -0.62, 0, 0.3, 0.05, 0.3));
      this.lamp.position.set(0.24, 1.62, 0.05);
      this.lamp.scale.setScalar(0.72);
      this.pole.add(mesh(rod, COLORS.woodDark, 0, 0, 0, 1, 1.68, 1), mesh(box, COLORS.woodDark, 0.11, 1.64, 0, 0.3, 0.05, 0.05), this.lamp);
      body.add(this.pole);
      this.light.add(createPool(1.5, 0.9), new Mesh(halo, haze));
      this.root.add(this.light);
    }

    if (brain.kind === 'stacker') {
      this.tower = createTower();
      body.add(...this.tower);
    }

    // Outline covers the elf only, not the parcel he opens later.
    this.setOutline = addOutline(body);

    this.parcel.add(mesh(box, COLORS.parcel, 0, 0.13, 0, 0.42, 0.26, 0.34));
    this.parcel.add(mesh(box, COLORS.label, 0, 0.14, 0.172, 0.18, 0.11, 0.01));
    for (const s of [-1, 1]) {
      const flap = new Group();
      flap.position.set(s * 0.21, 0.265, 0);
      flap.add(mesh(box, COLORS.parcel, -s * 0.105, 0, 0, 0.21, 0.015, 0.34));
      this.flaps.push(flap);
      this.parcel.add(flap);
    }
    this.gift = createGift(giftKind);
    this.parcel.position.set(0, 0.16, 0.4);
    this.parcel.visible = this.gift.visible = false;

    if (brain.willing) {
      this.sign = createNameSign(NAMES.flat()[turnOf++ % 9]);
      this.sign.add(this.stamped);
      body.add(this.sign);
      this.clothes = wear(giftKind, body, head, this.arms);
    }
    // Added after the outline, which follows the elf and not the snow on him.
    head.add(this.clump);
    this.figure.add(body, this.parcel, this.gift, this.pile);
    this.root.add(this.figure);
    if (brain.carrying) {
      this.stolen = brain.golden ? createGoldenParcel() : createStolenParcel(giftKind);
      this.outlineStolen = addOutline(this.stolen);
      if (brain.golden) {
        this.glint = new Mesh(box, shine);
        this.glint.scale.set(0.05, 0.33, 0.01);
        this.stolen.add(this.glint);
      }
      this.root.add(this.stolen);
    }
    this.root.scale.setScalar(brain.tuning.scale);
  }

  update(dt: number, eye: { x: number; z: number }) {
    const { brain, body, head, hat, arms, legs, eyes } = this;
    this.clock += dt;
    const c = this.clock;
    this.root.position.set(brain.x, brain.y, brain.z);
    this.setOutline(brain.hittable);
    // Nothing may stick out of the branches or the crates.
    this.root.visible = !(brain.aloft && brain.state === 'hidden');

    // Pose for this frame; each state overrides what it needs.
    const facePlayer = Math.atan2(eye.x - brain.x, eye.z - brain.z);
    let turn = facePlayer;
    let lean = 0;
    let lift = 0;
    let squash = 1;
    const running = brain.state === 'dashing' || brain.state === 'escaping';
    const careful = brain.kind === 'wick';
    let droop = 0.55;
    let headTilt = 0;
    let headNod = 0;
    let wide = 1;
    let open = 0;
    let tongue = false;
    let sad = false;
    let armOut = [0.35, 0.35];
    let armForward = [0, 0];
    let legForward = [0, 0];
    let legSpread = 0;
    this.gift.visible = this.parcel.visible = false;

    switch (brain.state) {
      case 'peeking':
      case 'retreating':
        // The hat tips out first; the rest follows.
        lean = -brain.side * 0.5 * (brain.state === 'peeking' ? 1 - 0.6 * brain.progress : 0.4);
        break;
      case 'exposed': {
        lean = -brain.side * 0.2;
        if (careful) {
          // No taunts: he holds up his light and looks slowly from left to right.
          lean = -brain.side * 0.08;
          headTilt = Math.sin(c * 2.4) * 0.12;
          headNod = 0.08;
          break;
        }
        if (brain.tower !== null) {
          // Far too busy balancing to pull faces.
          lean = -brain.side * 0.05;
          armOut = [2.5, 2.5];
          wide = 1.2;
          headNod = -0.1;
          break;
        }
        if (brain.afraid) {
          // Hands clasped to his chest, and he shakes.
          lean = -brain.side * 0.12;
          armForward = [1.3, 1.3];
          armOut = [-0.5, -0.5];
          headTilt = Math.sin(c * 40) * 0.035;
          headNod = 0.1;
          squash = 0.93;
          // A Hatstand's cap would hang over his whole face.
          if (brain.kind !== 'hatstand') droop = 0.95;
          break;
        }
        if (brain.t > 0.25) {
          tongue = true;
          open = 0.8;
          const wiggle = Math.sin(c * 22) * 0.18;
          armOut = [2.45 + wiggle, 2.45 - wiggle];
          headTilt = Math.sin(c * 9) * 0.16;
          lift = Math.abs(Math.sin(c * 9)) * 0.05;
        }
        break;
      }
      case 'resting':
        if (brain.kind === 'pincher') {
          // Stops in the open just to pull a face.
          tongue = true;
          open = 0.8;
          armOut = [2.45 + Math.sin(c * 22) * 0.18, 2.45 - Math.sin(c * 22) * 0.18];
          headTilt = Math.sin(c * 9) * 0.16;
          break;
        }
        if (brain.tower !== null) {
          armOut = [2.5, 2.5];
          wide = 1.2 + 0.3 * brain.progress;
          open = brain.progress > 0.6 ? 0.7 : 0;
          break;
        }
        if (careful) {
          // Sweeps his light over the snow before he goes on.
          headTilt = Math.sin(c * 4) * 0.12;
          headNod = 0.15;
          break;
        }
        // Hands on his knees, puffing.
        armForward = [0.7, 0.7];
        headNod = 0.12;
        open = 0.7 + Math.sin(c * 16) * 0.3;
        squash = 1 + Math.sin(c * 16) * 0.05;
        break;
      case 'cornered':
        // Nowhere to go: both arms over his head.
        armOut = [2.75, 2.75];
        armForward = [0.35, 0.35];
        headNod = 0.22;
        headTilt = Math.sin(c * 40) * 0.035;
        squash = 0.88;
        wide = 1.45;
        sad = true;
        break;
      case 'snowed':
        // Shivers, and wriggles harder just before he gets loose.
        wide = 1.3;
        open = brain.t < 0.5 ? 1 : 0;
        droop = 0.9;
        headTilt = Math.sin(c * 38) * (brain.progress > 0.75 ? 0.16 : 0.05);
        break;
      case 'dazzled':
        // One arm over his eyes.
        armForward = [2.1, 2.1];
        armOut = [-0.45, -0.45];
        headNod = 0.25;
        wide = 0.5;
        open = brain.t < 0.6 ? 1 : 0.4;
        headTilt = Math.sin(c * 14) * 0.08;
        break;
      case 'escaping':
        tongue = !careful;
        open = 0.8;
        if (brain.aloft) break;
      // falls through
      case 'dashing': {
        turn = facePlayer + brain.heading * 1.25;
        const beat = (careful || brain.tower !== null) && brain.state === 'dashing' ? 11 : 20;
        const stride = Math.sin(c * beat);
        legForward = [stride, -stride];
        armForward = [-stride * 0.9, stride * 0.9];
        lift = Math.abs(Math.cos(c * beat)) * (beat < 20 ? 0.05 : 0.12);
        droop = 0.25;
        if (brain.tower !== null) {
          armOut = [2.5, 2.5];
          armForward = [0, 0];
          tongue = false;
        }
        break;
      }
      case 'laughing': {
        // One hand on his belly and the other one pointing at the player; now and then he doubles up.
        const ha = Math.abs(Math.sin(c * 11));
        const doubled = clamp(Math.sin(c * 1.9) * 3 - 1.6);
        armForward = [1.55 * (1 - doubled) + 0.8 * doubled, 0.8];
        armOut = [0.05 - 0.4 * doubled, -0.45];
        headNod = -0.3 + 0.75 * doubled;
        headTilt = Math.sin(c * 5.5) * 0.12;
        lift = ha * 0.07;
        squash = 1 - 0.05 * ha - 0.08 * doubled;
        open = 0.8 + 0.5 * ha;
        wide = 0.45;
        droop = 0.5 + ha * 0.15;
        break;
      }
      case 'startled':
        lift = 0.06;
        wide = 1.45;
        open = 1;
        armOut = [1.3, 1.3];
        droop = 0.1;
        break;
      case 'delivered': {
        const t = brain.t;
        const sit = pop(t / 0.3);
        if (brain.rolling && !brain.sliding) lean = (1 - brain.rolling) * Math.PI * 2;
        lift = -0.19 * sit + (t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.3 : 0);
        squash = 1 - 0.22 * Math.max(0, 1 - Math.abs(t - 0.34) / 0.12);
        legForward = [1.45 * sit, 1.45 * sit];
        legSpread = 0.75 * sit;
        armForward = [1.15, 1.15];
        armOut = [-0.1, -0.1];
        headNod = 0.3;
        this.parcel.visible = true;
        this.parcel.scale.setScalar(pop(t / 0.25));
        if (t > 0.6 && t < 1.15) {
          // Tearing at the wrapping
          const tug = Math.sin(c * 34);
          armForward = [1.1 + tug * 0.25, 1.1 - tug * 0.25];
          this.parcel.rotation.z = tug * 0.07;
          wide = 1.2;
        }
        const opened = pop((t - 1.15) / 0.25) * (t > 1.15 ? 1 : 0);
        this.flaps[0].rotation.z = opened * 2.2;
        this.flaps[1].rotation.z = -opened * 2.2;
        if (t > 1.15) {
          if (!this.torn) {
            this.torn = true;
            this.onTear(new Vector3(brain.x, 0.6, brain.z));
          }
          const joy = clamp((t - 1.35) / 0.2);
          const bounce = Math.abs(Math.sin((t - 1.35) * 8)) * joy * clamp((4.2 - t) / 0.8);
          this.gift.visible = true;
          this.gift.position.set(0, 0.32 + 0.98 * pop((t - 1.15) / 0.35), 0.4);
          this.gift.rotation.y = Math.sin(t * 3) * 0.4;
          this.gift.scale.setScalar(pop((t - 1.15) / 0.3));
          armForward = [1.15 + 1.35 * joy, 1.15 + 1.35 * joy];
          armOut = [-0.1 + 0.45 * joy, -0.1 + 0.45 * joy];
          headNod = 0.3 - 0.55 * joy;
          headTilt = Math.sin(t * 5) * 0.18 * joy;
          lift += bounce * 0.1;
          squash = 1 + bounce * 0.05;
          legForward = [1.45 + Math.sin(t * 16) * 0.22 * joy, 1.45 - Math.sin(t * 16) * 0.22 * joy];
          wide = 1.35;
          open = 1.25;
          droop = 0.45 + Math.sin(t * 12) * 0.15;
        }
        break;
      }
      case 'leaving': {
        turn = facePlayer + brain.heading * 0.9;
        const step = Math.sin(c * 12);
        legForward = [step * 0.6, -step * 0.6];
        armForward = [2.9, 2.9];
        lift = Math.abs(step) * 0.06;
        this.gift.visible = true;
        this.gift.position.set(0, 1.5 + lift, 0);
        this.gift.scale.setScalar(1);
        droop = 1.2;
        break;
      }
    }

    if (brain.afraid && ['peeking', 'exposed', 'retreating', 'dashing', 'resting', 'escaping'].includes(brain.state)) {
      wide = 1.45;
      // The corners of his mouth turn down; on the run he gasps for air.
      sad = brain.state === 'exposed' || brain.state === 'resting';
      open = sad ? 0 : 0.4;
      tongue = false;
    }

    const { sign } = this;
    if (sign) {
      sign.visible = ['peeking', 'exposed', 'retreating', 'dashing', 'resting', 'startled'].includes(brain.state);
      if (sign.visible) {
        // The name goes up on the open side, and the other arm waves. A Wick has his pole on that side.
        const s = (brain.heading || brain.side) * (careful ? -1 : 1);
        const [held, free] = s > 0 ? [1, 0] : [0, 1];
        const wave = Math.sin(c * 11);
        tongue = false;
        armOut[held] = 2.45;
        armOut[free] = 2.35 + wave * 0.5;
        armForward = [0, 0];
        headTilt = wave * 0.07;
        headNod = -0.08;
        wide = 1.15;
        droop = 0.4;
        if (brain.state === 'exposed' || brain.state === 'resting') {
          // On his toes, calling out now and then.
          lift = Math.abs(Math.sin(c * 5.5)) * 0.08;
          open = Math.sin(c * 5.5) > -0.2 ? 0.75 : 0;
          squash = 1;
        }
        if (brain.state === 'startled') {
          // It is coming. It is really coming.
          open = 1.2;
          wide = 1.4;
          armOut[free] = 2.6;
        }
        // Clear of a Wick's wide brim.
        sign.position.set(s * (careful ? 0.74 : 0.52), careful ? 0.7 : 0.86, 0.06);
        sign.rotation.z = -s * 0.2 + wave * 0.03;
      }
      if (brain.state === 'escaping') {
        // Nobody came. He walks home.
        sad = true;
        tongue = false;
        open = 0;
        wide = 1;
        headNod = 0.35;
        armOut = [0.1, 0.1];
        droop = 1;
      }
      sign.rotation.y = 0;
      this.stamped.visible = brain.voided;
      if (brain.voided && brain.state === 'escaping') {
        // Stamped. He carries his name home, hanging down.
        sign.visible = true;
        const s = brain.heading || brain.side;
        // On the side turned to the player, and facing him.
        sign.position.set(-s * 0.46, 0.12, 0.2);
        sign.rotation.set(0, -s * 1.25, s * 0.3);
        armForward = [0.8, 0.8];
      }
      const worn = brain.state === 'leaving' ? 1 : brain.state === 'delivered' ? pop((brain.t - 1.2) / 0.3) * (brain.t > 1.2 ? 1 : 0) : 0;
      this.gift.visible = false;
      for (const { part, size } of this.clothes) {
        part.visible = worn > 0;
        part.scale.copy(size).multiplyScalar(Math.max(0.01, worn));
      }
      // Both hands free to wave goodbye.
      if (brain.state === 'leaving') armOut = [0.35 + Math.sin(c * 9) * 0.35, 0.35 - Math.sin(c * 9) * 0.35];
    }

    this.pile.visible = this.clump.visible = brain.state === 'snowed';
    this.pile.scale.set(1.15, 1.25, 1.05).multiplyScalar(pop(brain.t / 0.18));

    if (this.stolen) {
      this.stolen.visible = brain.carrying && !['escaping', 'delivered', 'leaving'].includes(brain.state);
      this.outlineStolen(brain.hittable);
      const p = brain.parcelPosition;
      const s = brain.tuning.scale;
      this.stolen.position.set((p.x - brain.x) / s, (p.y - brain.y) / s + lift, (p.z - brain.z) / s);
      this.stolen.rotation.y = facePlayer + 0.35;
      if (this.glint) {
        const pass = this.calm ? 0.25 : (c % 1) / 0.3;
        this.glint.visible = pass < 1;
        this.glint.position.set(-0.18 + pass * 0.36, 0, 0.178);
      }
      if (brain.carrying && brain.hittable) {
        // One arm hugs the parcel
        const i = (brain.heading || brain.side) > 0 ? 1 : 0;
        armOut[i] = 0.75;
        armForward[i] = 0.5;
      }
    }

    const sway = brain.tower;
    this.tower.forEach((p, i) => {
      p.visible = sway !== null;
      if (sway === null) return;
      // Every parcel lags a little behind the one below it.
      const swing = Math.sin(c * 7 - i * 0.7) * sway;
      p.position.x = swing * 0.055 * (i + 1);
      p.rotation.z = -swing * 0.1;
    });
    if (this.decoy) {
      const hat = brain.decoy;
      this.decoy.visible = !!hat;
      if (hat) {
        const s = brain.tuning.scale;
        // Held at an angle from behind the tree, and shaken a little too evenly.
        this.decoy.position.set((hat.x - brain.x) / s, 0.05 * Math.sign(Math.sin(c * 9)), (hat.z - brain.z) / s);
        this.decoy.rotation.set(0, facePlayer, -hat.side * 0.16);
      }
    }
    if (this.pole) {
      // In the hand on the side where he leans out, or planted in the snow while he unwraps.
      const s = brain.state === 'delivered' ? 1 : brain.heading || brain.side;
      const busy = ['delivered', 'leaving', 'dazzled'].includes(brain.state);
      this.pole.position.set(s * (busy ? 0.62 : 0.44), -lift, 0.12);
      this.pole.scale.x = s;
      this.lamp.rotation.z = Math.sin(c * (brain.flaring ? 9 : 2.6)) * (brain.flaring ? 0.3 : 0.12);
      if (!busy) {
        armForward[s > 0 ? 1 : 0] = 1.1;
        armOut[s > 0 ? 1 : 0] = 0.55;
      }
      // Behind the tree the light spreads past it on both sides; out in the open it stays around the lamp.
      const hidden = brain.state === 'hidden';
      const flicker = 1 + Math.sin(c * 11) * 0.02;
      const [floor, glare] = this.light.children;
      floor.scale.setScalar((hidden ? 1.2 + brain.glow * 1.2 : 1) * flicker);
      glare.scale.setScalar((hidden ? 1.4 + brain.glow * 1.3 : 0.6) * flicker);
      glare.position.set(hidden ? 0 : s * 0.62, hidden ? 0.8 : 1.3, 0);
      this.light.rotation.y = facePlayer;
    }

    // Speed to the player's right, which makes the hat trail.
    const speed = ((brain.x - this.last.x) * Math.cos(facePlayer) - (brain.z - this.last.z) * Math.sin(facePlayer)) / Math.max(dt, 1e-3);
    this.last = { x: brain.x, z: brain.z };

    this.figure.rotation.y += (turn - this.figure.rotation.y) * Math.min(1, dt * 18);
    body.rotation.z = lean;
    body.position.y = lift;
    body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    head.rotation.set(headNod, 0, headTilt);
    // The hat trails behind sideways movement and hangs to one side when still.
    const trail = Math.max(-0.5, Math.min(0.5, speed * 0.07));
    const flop = running ? 0 : -droop * (brain.side || 1);
    hat.forEach((h, i) => {
      if (i) h.rotation.z += (flop + trail + Math.sin(c * 5 + i) * 0.03 - h.rotation.z) * Math.min(1, dt * 12);
      if (i) h.rotation.x = running ? -0.3 : 0;
    });
    arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.rotation.set(-armForward[i], 0, s * armOut[i]);
    });
    legs.forEach((l, i) => l.rotation.set(-legForward[i], (i ? 1 : -1) * legSpread, 0, 'YXZ'));
    const blink = c % 3.1 < 0.1 && wide === 1 ? 0.15 : 1;
    eyes.forEach((e) => e.scale.set(0.045 * wide, 0.06 * wide * blink, 0.03));
    this.face.smile.visible = open === 0;
    this.face.smile.rotation.z = sad ? Math.PI : 0;
    this.face.smile.position.y = sad ? -0.24 : -0.13;
    this.face.mouth.visible = open > 0;
    this.face.mouth.scale.set(0.1 * Math.max(open, 0.6), 0.115 * open, 0.07);
    this.face.tongue.visible = tongue;
  }
}
