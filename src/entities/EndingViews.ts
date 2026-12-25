import { CylinderGeometry, Group, Matrix4, Mesh, PlaneGeometry, Quaternion, TorusGeometry, Vector3, type PerspectiveCamera } from 'three';
import { CONFIG, type ElfKind } from '../game/config';
import type { Scene } from '../game/Ending';
import type { FrankerBrain } from '../game/FrankerBrain';
import { ahead, type Pose, type Stop } from '../game/route';
import { ThimbleBrain } from '../game/ThimbleBrain';
import { COLORS } from '../scene/palette';
import { moustache } from './BossView';
import { createParcel } from './Cannon';
import { createHead } from './ElfView';
import { createPaper, EndingLabel } from './EndingLabel';
import { createHobb, type FrankerView } from './FrankerView';
import { FrankView } from './FrankView';
import { ball, box, clamp, mesh, pop } from './parts';
import { createOdile, createSledge, createTove, HIP, type Person } from './People';
import { createRegister, ThimbleView } from './ThimbleView';

/** What the camera, the props and the people do during one scene. */
export interface EndingView {
  readonly root: Group;
  /** The view is from the sledge, with the cannon and Button in front. */
  readonly aboard: boolean;
  /** Where snow falls and shadows are sharp, if not around the sledge. */
  readonly pose?: Pose;
  /** How far the cannon still has to come up into view, from 1 to 0, and the parcels beside it. */
  readonly sunk?: number;
  readonly ammo?: number;
  update(dt: number): void;
  aim(camera: PerspectiveCamera): void;
  dispose(): void;
}

const UP = new Vector3(0, 1, 0);
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const torso = new CylinderGeometry(0.19, 0.3, 0.42, 8);
const limb = new CylinderGeometry(0.075, 0.09, 0.26, 6).translate(0, -0.13, 0);
const scarf = new CylinderGeometry(0.24, 0.26, 0.13, 8);
const loop = new TorusGeometry(0.06, 0.014, 4, 8);
const { mittens: M, morning: D, map: W } = CONFIG.ending;

type Shot = { position: Vector3; turn: Quaternion };
export const look = (position: Vector3, at: Vector3, up = UP): Shot => ({ position, turn: new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, at, up)) });
export const take = (camera: PerspectiveCamera, a: Shot, b = a, k = 1) => {
  camera.position.lerpVectors(a.position, b.position, k);
  camera.quaternion.slerpQuaternions(a.turn, b.turn, k);
  camera.updateMatrixWorld();
};

/** An elf standing about, from hat to boots. */
function createElf(kind: Parameters<typeof createHead>[0], coat: string = COLORS.elfCoat) {
  const root = new Group();
  const body = new Group();
  const face = createHead(kind);
  face.tongue.visible = face.mouth.visible = false;
  face.head.position.y = 0.86;
  body.add(face.head, mesh(torso, coat, 0, 0.38, 0));
  const arms = [-1, 1].map((s) => {
    const arm = new Group();
    arm.position.set(s * 0.22, 0.54, 0);
    arm.add(mesh(limb, coat), mesh(ball, COLORS.leather, 0, -0.3, 0, 0.09));
    body.add(arm);
    return arm;
  });
  const legs = [-1, 1].map((s) => {
    const leg = mesh(box, COLORS.leather, s * 0.12, 0.07, 0.04, 0.17, 0.14, 0.25);
    body.add(leg);
    return leg;
  });
  root.add(body);
  root.scale.setScalar(CONFIG.elf.scale * (kind === 'skitter' ? 0.75 : 1));
  return { root, body, face, arms, legs };
}
type Elf = ReturnType<typeof createElf>;

/** Button away from the sledge: the hat over one eye, and the scarf. */
function createButton() {
  const b = createElf('pincher');
  b.face.hat[0].position.set(0.05, 0.08, 0.02);
  b.face.hat[0].rotation.set(0.05, 0, -0.3);
  b.face.hat[0].scale.setScalar(1.2);
  const end = mesh(box, COLORS.mitten, 0.14, 0.45, 0.25, 0.13, 0.32, 0.04);
  end.rotation.x = -0.25;
  b.body.add(mesh(scarf, COLORS.mitten, 0, 0.61, 0), end);
  b.root.scale.setScalar(CONFIG.elf.scale * 0.88);
  return b;
}

/** A knitted mitten, made by many small hands. */
function createMitten(size: number) {
  const g = new Group();
  g.add(mesh(ball, COLORS.teal, 0, 0, -0.02, 0.1, 0.045, 0.13), mesh(ball, COLORS.teal, 0.095, 0, 0.02, 0.04, 0.035, 0.065), mesh(box, COLORS.cream, 0, 0, 0.12, 0.16, 0.075, 0.07));
  for (const z of [-0.07, 0, 0.06]) g.add(mesh(box, COLORS.cream, 0, 0.034, z, 0.12, 0.02, 0.014));
  g.scale.setScalar(size);
  return g;
}

/** The parcel on the sill, with its label, its string and what was in it. */
class Present {
  readonly root = new Group();
  readonly label = new EndingLabel('hobb');
  private shut = new Group();
  private bow = new Group();
  private string = new Group();
  private open = new Group();
  readonly mittens = [createMitten(1), createMitten(1.14)];
  private card = createPaper(0.3, [420, 280]);

  constructor() {
    const { root, shut, bow, string, open } = this;
    shut.add(mesh(box, COLORS.parcel, 0, 0, 0, 0.96, 0.3, 0.52));
    this.label.mesh.position.set(0.13, 0.152, 0);
    this.label.mesh.scale.setScalar(1.05);
    shut.add(this.label.mesh);
    string.add(mesh(box, COLORS.cream, -0.34, 0, 0, 0.022, 0.312, 0.532));
    for (const s of [-1, 1]) {
      for (const [out, turn] of [[0.075, 0.2], [0.05, 0.9]]) {
        const l = mesh(loop, COLORS.cream, s * out, 0.03, 0, 1.25, 0.9, 1.2);
        l.rotation.set(-1.25, 0, s * turn);
        bow.add(l);
      }
      const end = mesh(box, COLORS.cream, s * 0.05, -0.01, 0.08, 0.016, 0.01, 0.15);
      end.rotation.y = s * 0.5;
      bow.add(end);
    }
    bow.position.set(-0.34, 0.17, 0);

    open.add(mesh(box, COLORS.parcel, 0, -0.13, 0, 0.96, 0.04, 0.52), mesh(box, '#A87C4E', 0, -0.1, 0, 0.9, 0.03, 0.46));
    for (const s of [-1, 1]) {
      open.add(mesh(box, COLORS.parcel, s * 0.47, -0.02, 0, 0.03, 0.24, 0.52), mesh(box, COLORS.parcel, 0, -0.02, s * 0.25, 0.96, 0.24, 0.03));
      const flap = mesh(box, '#B58B5F', s * 0.6, 0.08, 0, 0.26, 0.015, 0.5);
      flap.rotation.z = -s * 0.35;
      open.add(flap);
    }
    this.mittens.forEach((m, i) => {
      m.position.set(-0.32 + i * 0.27, 0.01, 0.01);
      m.rotation.set(0, i ? 0.1 : -0.08, 0);
      if (!i) m.scale.x *= -1;
      open.add(m);
    });
    this.card.draw((g) => {
      g.fillStyle = COLORS.label;
      g.fillRect(0, 0, 420, 280);
      g.fillStyle = COLORS.navy;
      g.font = "62px 'Patrick Hand', cursive";
      g.textAlign = 'center';
      g.fillText('For the cold', 210, 126);
      g.fillText('mornings.', 210, 200);
    });
    this.card.mesh.position.set(0.27, 0.075, 0);
    this.card.mesh.rotation.y = -0.07;
    open.add(this.card.mesh);
    root.add(shut, string, bow, open);
  }

  update(scene: Scene) {
    this.label.update(scene);
    const pulled = scene.from(M.untie, 0.7);
    this.bow.scale.setScalar(Math.max(0.01, 1 - pulled));
    this.string.position.x = -0.7 * scene.from(M.untie + 0.45, 0.5);
    this.string.visible = this.bow.visible = pulled < 1;
    const open = scene.t >= M.open;
    this.shut.visible = !open;
    this.open.visible = open;
    const k = open ? pop((scene.t - M.open) / 0.3) : 1;
    this.open.scale.set(0.9 + 0.1 * k, 1, 0.9 + 0.1 * k);
    this.mittens[1].visible = scene.t < M.mitten;
  }

  dispose() {
    this.label.dispose();
    this.card.dispose();
  }
}

/** For the cold mornings: Hobb at his window, with the parcel the elves sent him. */
export class MittensView implements EndingView {
  readonly root = new Group();
  private present = new Present();
  private crowd: Elf[] = [];
  private outside = new Group();
  private lever = new Group();
  private worn = createMitten(1.15);
  private rest: Shot;
  private clock = 0;

  constructor(private scene: Scene, private machine: FrankerView, brain: FrankerBrain, camera: PerspectiveCamera) {
    this.rest = { position: camera.position.clone(), turn: camera.quaternion.clone() };
    machine.staged = true;
    // Everything stands where the machine stands: its window is at `F.window`, and +z looks out.
    const at = brain.at({ x: 0, y: 0 });
    this.root.position.set(at.x, 0, at.z);
    this.root.rotation.y = brain.stop.yaw;
    this.present.root.position.set(0, 4.42, 0.74);
    this.present.root.rotation.x = 0.8;
    this.lever.position.set(0.74, 4.5, 0.34);
    this.lever.add(mesh(box, COLORS.iron, 0, 0.27, 0, 0.05, 0.6, 0.05), mesh(ball, COLORS.brass, 0, 0.6, 0, 0.08), mesh(box, COLORS.brass, 0, -0.02, 0, 0.18, 0.12, 0.2));
    this.root.add(this.present.root, this.lever, this.outside);

    // They have come out of the drawers, and look up.
    const kinds: ElfKind[] = ['skitter', 'pincher', 'wick', 'hatstand', 'pincher', 'stacker', 'pincher', 'skitter', 'pincher'];
    kinds.forEach((kind, i) => {
      const elf = createElf(kind);
      const row = i % 2;
      elf.root.position.set(-4 + i * 1 + row * 0.2, 0, 5 + row * 1.5 + (i % 3) * 0.3);
      elf.root.rotation.y = Math.PI - elf.root.position.x * 0.09;
      elf.face.head.rotation.x = -0.42;
      this.crowd.push(elf);
      this.outside.add(elf.root);
    });
    const button = createButton();
    button.root.position.set(1.1, 0, 9.2);
    button.root.rotation.y = Math.PI;
    button.face.head.rotation.x = -0.35;
    this.crowd.push(button);
    const tove = createTove();
    tove.root.position.set(-0.4, 0, 9.6);
    tove.root.rotation.y = Math.PI;
    tove.head.rotation.x = -0.28;
    const sledge = createSledge();
    sledge.position.set(0.4, 0, 12.6);
    sledge.rotation.y = Math.PI - 0.5;
    this.outside.add(button.root, tove.root, sledge);
    machine.hobb.hands[1].add(this.worn);
    this.worn.rotation.set(1.4, 0, 0);
    this.worn.visible = false;
  }

  get aboard() {
    return this.scene.shot === 'sign' || (this.scene.shot === 'window' && this.scene.since < 0.7 && !this.scene.instant);
  }

  update(dt: number) {
    const { scene, machine, present, lever } = this;
    const { hobb } = machine;
    this.clock += dt;
    const c = this.clock;
    const { t, shot } = scene;
    present.update(scene);
    this.outside.visible = shot === 'outside';
    // From out there, he would be in the way.
    hobb.root.visible = shot !== 'outside';
    machine.window.visible = shot !== 'outside';

    // First he does not dare; then his hands come down to the string.
    const brave = scene.from(M.untie - 0.7, 0.6);
    const bare = scene.from(M.spectacles, 0.6);
    const up = scene.from(M.spectacles + 0.8, 0.6);
    const pull = scene.from(M.lever, 0.22);
    const gloved = t >= M.mitten + 0.5;
    this.worn.visible = gloved;
    // In his hand, until we see what he sees.
    hobb.glasses.visible = t < M.shots[4].from;
    hobb.glasses.position.set(0.3 * bare, -0.36 * bare, 0.16 * bare);
    hobb.hands[1].children[0].visible = !gloved;
    hobb.head.rotation.set(0.4 * (1 - up) + 0.06, 0.12 * Math.sin(c * 0.7), 0);
    hobb.brows.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * (0.35 + 0.12 * up)));
    hobb.mouth.scale.set(0.09, scene.line?.who === 'Hobb' && t - scene.line.at < 1 ? 0.03 + 0.03 * Math.abs(Math.sin(c * 13)) : 0.02, 0.03);
    hobb.root.position.set(0, -0.5, 0.16);
    hobb.root.rotation.z = 0;
    // [left hand, right hand], as we see them.
    const tremble = Math.sin(c * 19) * 0.006;
    const shy = [v(-0.24, 0.3 + tremble, 0.36), v(0.24, 0.3 - tremble, 0.36)];
    const untie = [v(-0.42 - 0.2 * scene.from(M.untie, 0.6), 0.16, 0.5), v(0.42 + 0.22 * scene.from(M.untie - 0.5, 0.4), 0.16, 0.42)];
    hobb.hands.forEach((hand, i) => hand.position.lerpVectors(shy[i], untie[i], brave));
    if (bare > 0 && t < M.shots[4].from) hobb.hands[1].position.set(0.2 + 0.1 * bare, 0.68 - 0.32 * bare, 0.36);
    if (shot === 'lever') {
      const reach = scene.from(M.mitten + 0.5, 0.5);
      // Along with the knob, down to the sill.
      const knob = v(0.78, 0.66 - 0.5 * pull, 0.12 + 0.42 * pull);
      hobb.hands[1].position.lerpVectors(v(0.28, 0.32, 0.42), knob, reach);
      hobb.head.rotation.set(0.05, 0.45 * reach, 0);
    }
    lever.rotation.x = -0.15 + 1.6 * pull;
    machine.lights = t < M.nosuch ? 'all' : t < M.address ? 'address' : 'none';
    machine.lamp = pull < 1;
    machine.droop = scene.from(M.lever, 1.4);
    // Whoever plays it at once sees no gliding eyes either.
    this.crowd.forEach((e, i) => (e.body.position.y = Math.max(0, Math.sin(c * 2.1 + i * 1.7)) * 0.015));
  }

  aim(camera: PerspectiveCamera) {
    const { scene, rest } = this;
    const world = (p: Vector3) => this.root.localToWorld(p);
    this.root.updateMatrixWorld(true);
    const window = look(world(v(0, 5.05, 4.4)), world(v(0, 4.92, 0)));
    const { root } = this.present;
    const out = v(0, 1, 0).transformDirection(root.matrixWorld);
    const up = v(0, 0, -1).transformDirection(root.matrixWorld);
    const paper = root.localToWorld(v(0.13, 0.15, 0));
    const label = look(paper.clone().addScaledVector(out, 0.62), paper, up);
    switch (scene.shot) {
      case 'window':
        return take(camera, rest, window, scene.glide(2.4));
      case 'label':
        return take(camera, window, label, scene.glide(1.7));
      case 'present': {
        const middle = root.localToWorld(v(0, 0, 0));
        return take(camera, label, look(middle.clone().addScaledVector(out, 1.25), middle, up), scene.glide(0.9));
      }
      case 'face':
        return take(camera, look(world(v(0.3, 5.15, 2.5)), world(v(0, 4.98, 0.4))), look(world(v(0.25, 5.15, 2.15)), world(v(0, 5, 0.4))), scene.glide(2.8));
      case 'outside':
        return take(camera, look(world(v(0, 5, 0.9)), world(v(0.1, 0.9, 7.6))), look(world(v(0, 4.75, 1.3)), world(v(0.1, 0.95, 7.6))), scene.glide(2.7));
      case 'lever':
        return take(camera, look(world(v(0.35, 5.1, 2.6)), world(v(0.22, 4.92, 0.3))));
      default:
        return take(camera, rest);
    }
  }

  dispose() {
    const [, hand] = this.machine.hobb.hands;
    hand.remove(this.worn);
    hand.children[0].visible = true;
    this.present.dispose();
  }
}

/** Sits a grown-up down in the snow, `k` of the way. */
function sit(p: Person, k: number) {
  p.body.position.y = -(HIP - 0.16) * k;
  p.legs.forEach((l, i) => l.rotation.set(-1.45 * k, (i ? 1 : -1) * 0.22 * k, 0, 'YXZ'));
}

/** The sledge: the register is put right, and the last parcel finds its owner. */
export class MorningView implements EndingView {
  readonly root = new Group();
  readonly aboard = false;
  private hobb = createHobb();
  private button = createButton();
  private queue: Elf[] = [];
  private frank: FrankView;
  private thimble: ThimbleView;
  private tove = createTove();
  private seated = new Group();
  private label = new EndingLabel('tove');
  private parcel = new Group();
  private lap = createParcel(2.1);
  private string = new Group();
  private end = mesh(box, COLORS.cream, 0, 0, 0, 0.04, 0.012, 0.012);
  private pen = mesh(box, COLORS.cream, 0, 0.1, 0, 0.02, 0.26, 0.02);
  private clock = 0;

  constructor(private scene: Scene, machine: FrankerView, stop: Stop) {
    const { root, hobb, button } = this;
    const at = ahead(stop, 0, 0);
    // From here on: x to the right of the sledge, -z ahead of it.
    root.position.set(at.x, 0, at.z);
    root.rotation.y = stop.yaw;
    machine.staged = true;
    machine.hobb.root.visible = false;
    // The one that is left stands in the queue.
    machine.yard.visible = false;
    machine.lights = 'none';
    machine.lamp = false;
    machine.droop = 1;

    // Hobb behind a crate, turned a little our way.
    const desk = new Group();
    desk.position.set(-3, 0, -13.4);
    desk.rotation.y = 0.85;
    hobb.root.position.set(0, 1.3, -0.62);
    hobb.root.scale.setScalar(1.3);
    const book = createRegister(true);
    book.position.set(0, 1.22, 0.04);
    book.rotation.y = 0;
    book.scale.setScalar(1.25);
    const mitten = createMitten(1.15);
    mitten.rotation.set(1.4, 0, 0);
    hobb.hands[0].children[0].visible = false;
    hobb.hands[0].add(mitten);
    hobb.hands[1].add(this.pen);
    desk.add(hobb.root, book, mesh(box, COLORS.crate, 0, 0.57, 0, 1.7, 1.14, 0.85), mesh(box, COLORS.woodDark, 0, 1.16, 0, 1.78, 0.06, 0.93), mesh(box, COLORS.coat, 0, 0.55, -0.62, 0.7, 1.1, 0.4));
    for (const y of [0.3, 0.84]) desk.add(mesh(box, COLORS.woodDark, 0, y, 0.44, 1.74, 0.07, 0.03));
    desk.add(mesh(box, COLORS.navy, 0.62, 1.25, 0.1, 0.14, 0.14, 0.14));
    root.add(desk);

    // Button stands on a parcel, to see it being written.
    button.root.position.set(-1.75, 0.42, -12.15);
    button.root.rotation.y = -2.35;
    const step = mesh(box, COLORS.parcel, -1.75, 0.21, -12.15, 0.9, 0.42, 0.7);
    step.rotation.y = 0.8;
    root.add(button.root, step);

    // The rest of the queue. Three of them came in one coat, once.
    const kinds: Parameters<typeof createHead>[0][] = ['skitter', 'wick', 'pincher', 'pincher', 'pincher', 'captain', 'hatstand', 'stacker', 'skitter', 'pincher', 'wick'];
    kinds.forEach((kind, i) => {
      const elf = createElf(kind, kind === 'captain' ? COLORS.navy : undefined);
      elf.root.position.set(-0.3 + i * 1.12 + (i > 5 ? 1.9 : 0), 0, -12.1 + Math.sin(i * 1.3) * 0.3);
      elf.root.rotation.y = -1 + Math.sin(i * 2.1) * 0.25;
      this.queue.push(elf);
      root.add(elf.root);
    });
    const [first, second, third] = [2, 3, 4].map((i) => this.queue[i]);
    const whiskers = moustache();
    whiskers.position.set(0, -0.12, 0.38);
    first.face.head.add(whiskers);
    // Folded, and carried between them.
    const folded = new Group();
    folded.add(mesh(box, '#8A8F98', 0, 0, 0, 0.6, 0.2, 0.36), mesh(box, '#666B75', 0, 0.11, 0, 0.5, 0.05, 0.3));
    folded.position.set(0, 0.5, 0.42);
    second.body.add(folded);
    second.arms.forEach((a) => a.rotation.set(-1.1, 0, 0));
    third.face.smile.visible = true;

    // A Frank with his ribbon still on, and a load of parcels in tow.
    const spot = { x: 6.95, z: -12.5 };
    this.frank = new FrankView({ state: 'leaving', jams: true, open: false, heading: -1, side: 1, steps: 0, beat: 0, progress: 0, t: 5, ...spot });
    const load = new Group();
    load.position.set(8.55, 0, -12.6);
    load.add(mesh(box, COLORS.woodDark, 0, 0.12, 0, 1.3, 0.1, 0.8));
    for (const [x, y, turn] of [[-0.32, 0.38, 0.1], [0.33, 0.38, -0.15], [0, 0.8, 0.3]]) {
      const p = createParcel(2.1);
      p.position.set(x, y, 0);
      p.rotation.y = turn;
      load.add(p);
    }
    root.add(this.frank.root, load);

    // Thimble has the reins now.
    const sledge = createSledge();
    this.seated.position.set(3.6, 0, -3);
    this.seated.rotation.y = 0.35;
    this.seated.add(sledge);
    const brain = new ThimbleBrain(() => 0.5, { ...stop, x: 0, z: 0 });
    brain.state = 'waiting';
    brain.x = 0;
    brain.z = 0.75;
    this.thimble = new ThimbleView(brain, false);
    this.seated.add(this.thimble.root);
    for (const s of [-1, 1]) {
      const rein = mesh(box, COLORS.leather, s * 0.42, 1.15, 1.75, 0.03, 0.03, 1.5);
      rein.rotation.x = 0.35;
      this.seated.add(rein);
    }
    root.add(this.seated);

    // The label, held up close somewhere nobody else is.
    this.parcel.position.set(0, 30, 0);
    this.label.mesh.position.y = 0.152;
    this.parcel.add(mesh(box, COLORS.parcel, 0, 0, 0, 1.4, 0.3, 0.9), this.label.mesh);
    root.add(this.parcel);

    this.tove.root.position.set(-0.2, 0, -4.4);
    this.lap.position.set(0, 1.02, 0.42);
    for (const m of [mesh(box, COLORS.cream, 0, 0, 0, 0.02, 0.206, 0.266), mesh(box, COLORS.cream, 0, 0, 0, 0.306, 0.206, 0.02), mesh(ball, COLORS.cream, 0, 0.115, 0, 0.018)]) this.string.add(m);
    this.lap.add(this.string, this.end);
    this.tove.body.add(this.lap);
    root.add(this.tove.root);
  }

  update(dt: number) {
    const { scene, hobb, button, tove } = this;
    this.clock += dt;
    const c = this.clock;
    const { t, shot, line } = scene;
    const says = (who: string) => line?.who === who && t - line.at < line.text.split(' ').length * 0.24;

    // He looks at the page, and up when he has a question.
    const asks = scene.from(5.4, 0.35) * (1 - scene.from(9.4, 0.4));
    hobb.head.rotation.set(0.42 - 0.36 * asks, 0.5 * asks, 0);
    hobb.mouth.scale.set(0.09, says('Hobb') ? 0.05 : 0.02, 0.03);
    hobb.brows.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * 0.2));
    const writes = 1 - asks;
    hobb.hands[0].position.set(-0.32, 0.04, 0.42);
    hobb.hands[1].position.set(0.12 + Math.sin(c * 5) * 0.05 * writes, 0.08 + 0.1 * asks + Math.abs(Math.sin(c * 11)) * 0.015 * writes, 0.5);
    this.pen.rotation.set(-0.4, 0, -0.5);

    // Up on his toes; then round to Tove, and an arm out towards the sledge.
    const point = scene.from(D.point, 0.35);
    const near = shot === 'snow';
    if (!near) {
      button.root.position.set(-1.75, 0.42, -12.15);
      button.root.rotation.y = -2.35 + 2.75 * scene.from(D.point - 0.7, 0.4);
      button.body.position.y = Math.abs(Math.sin(c * 5)) * 0.03;
      button.face.head.rotation.set(0.12 * (1 - point), 0, Math.sin(c * 2) * 0.05);
      button.arms[0].rotation.set(-0.9 * (1 - point), 0, -0.2);
      button.arms[1].rotation.set(-0.9 * (1 - point) - 1.5 * point, 0, 0.2 + 0.3 * point);
    }
    button.face.mouth.visible = says('Button');
    button.face.smile.visible = !says('Button');

    this.queue.forEach((e, i) => {
      e.body.position.y = Math.max(0, Math.sin(c * 3.1 + i * 1.9)) * 0.05;
      e.face.head.rotation.z = Math.sin(c * 1.4 + i) * 0.07;
    });
    // The captain never misses an occasion.
    this.queue[5].arms[1].rotation.set(-0.5, 0, 2.3);
    this.queue[5].root.rotation.y = 0.15;
    this.frank.update(dt, { x: 4, z: 0 });

    this.thimble.offer(scene.from(D.offer, 0.6), dt);
    this.label.update(scene);

    // Down she goes, exactly like the first elf.
    const down = clamp((t - D.sit) / 0.4);
    sit(tove, down ? pop(down) : 0);
    const nod = scene.from(D.sit + 0.5, 0.5);
    const up = scene.from(24.7, 0.4) * (1 - scene.from(26.6, 0.4));
    tove.head.rotation.set(0.12 + 0.3 * nod - 0.4 * up, 0.35 * scene.from(D.join + 0.3, 0.4) * (1 - scene.from(25.6, 0.4)), 0);
    tove.smile.visible = t > 25.4;
    tove.lips.visible = !tove.smile.visible;
    const pull = scene.from(D.pull, 1.2);
    tove.arms[0].rotation.set(-1.02, 0, 0.42);
    tove.arms[1].rotation.set(-1.02 - 0.35 * pull, 0, -0.42 + 0.5 * pull);
    this.lap.rotation.set(0.25, 0, 0);
    // One end of the bow follows her hand; then all of it lets go.
    this.string.visible = pull < 0.75;
    this.end.position.set(0.05 + 0.05 * pull, 0.12 + 0.03 * pull, 0);
    this.end.scale.x = 0.04 + 0.16 * pull;
    this.end.rotation.z = 0.5 * pull;
    // Until then the view was hers.
    tove.root.visible = near;
    if (near) {
      // Button comes running, and sits down beside her.
      const run = scene.from(D.join - 1.1, 1.1);
      const sat = clamp((t - D.join) / 0.35);
      button.root.position.set(4.2 - 3.2 * run, Math.abs(Math.sin(c * 13)) * 0.1 * (run < 1 ? 1 : 0) - 0.12 * pop(sat) * (sat > 0 ? 1 : 0), -4.2);
      button.root.rotation.y = sat > 0 ? 0.12 : -1.4;
      button.body.position.y = 0;
      button.legs.forEach((l, i) => l.position.set((i ? 1 : -1) * 0.14, 0.12, sat > 0 ? 0.36 : 0.04));
      button.face.head.rotation.set(-0.06, -0.3 * sat, 0.1);
      button.arms.forEach((a, i) => a.rotation.set(-0.7, 0, (i ? -1 : 1) * 0.3));
    }
  }

  aim(camera: PerspectiveCamera) {
    const { scene } = this;
    this.root.updateMatrixWorld(true);
    const world = (x: number, y: number, z: number) => this.root.localToWorld(v(x, y, z));
    switch (scene.shot) {
      case 'desk':
        return take(camera, look(world(2.6, 2.9, -4), world(1.4, 1.5, -13)), look(world(1.2, 2.6, -5.2), world(0, 1.45, -13)), scene.glide(3));
      case 'register':
        return take(camera, look(world(-1.6, 2.15, -8.6), world(-2.4, 1.6, -12.8)), look(world(-1.5, 2.1, -9), world(-2.35, 1.6, -12.8)), scene.glide(5));
      case 'queue':
        return take(camera, look(world(0.6, 1.8, -7.8), world(0.6, 1, -12.4)), look(world(6.6, 1.9, -7.8), world(6.4, 1.1, -12.4)), scene.glide(2.9));
      case 'thimble': {
        const at = this.seated.localToWorld(v(0, 2.25, 1));
        return take(camera, look(this.seated.localToWorld(v(0.4, 2.6, 4.9)), at), look(this.seated.localToWorld(v(0.3, 2.55, 4.2)), at), scene.glide(3.4));
      }
      case 'label': {
        const at = this.parcel.localToWorld(v(0, 0.152, 0));
        const up = v(0, 0, -1).transformDirection(this.parcel.matrixWorld);
        return take(camera, look(at.clone().add(v(0, 0.66, 0)), at, up), look(at.clone().add(v(0, 0.54, 0)), at, up), scene.glide(4.5));
      }
      default:
        return take(camera, look(world(1.1, 1.9, 1.2), world(0.25, 1.15, -4.4)), look(world(0.8, 1.5, -0.2), world(0.2, 0.95, -4.4)), scene.glide(6.5));
    }
  }

  dispose() {
    this.label.dispose();
    this.thimble.dispose();
  }
}

/** Nobody sees this: the title card covers it. */
export class TitleView implements EndingView {
  readonly root = new Group();
  readonly aboard = false;
  update() {}
  aim(camera: PerspectiveCamera) {
    take(camera, look(v(0, 24, 0), v(0, 27, -30)));
  }
  dispose() {}
}

/** Where the map hangs: high above everything, where no snow falls. */
const LOFT = 200;
const [MW, MH] = [4.6, 2.9];
/** The nearest depot, on the map. */
const PIN: [number, number] = [0.62, -0.42];

/** The map: Odile's workshop, dozens of depots, and a pin in a desert. */
export class MapView implements EndingView {
  readonly root = new Group();
  readonly aboard = false;
  private map = createPaper(MW, [1472, 928], '#4d4a42');
  private odile = createOdile();
  private cloth: Mesh<PlaneGeometry>;
  private folds: Float32Array;
  private clock = 0;

  constructor(private scene: Scene) {
    const { root, odile } = this;
    root.position.y = LOFT;
    for (let i = 0; i < 17; i++) root.add(mesh(box, i % 2 ? COLORS.barn : COLORS.barnLight, -8 + i, 2.4, -0.2, 0.98, 6, 0.2));
    root.add(mesh(box, COLORS.barnDark, 0, 2.4, -0.4, 18, 7, 0.1));
    root.add(mesh(box, COLORS.barnDark, 0, -0.1, 3, 18, 0.2, 7), mesh(box, COLORS.barnDark, 0, 4.7, 0, 18, 0.3, 0.3));
    this.map.draw((g) => drawMap(g));
    this.map.mesh.rotation.x = Math.PI / 2;
    this.map.mesh.position.set(0, 2.6, 0.02);
    root.add(this.map.mesh);
    for (const s of [-1, 1]) root.add(mesh(box, COLORS.woodDark, 0, 2.6 + s * (MH / 2 + 0.05), 0, MW + 0.3, 0.12, 0.12), mesh(box, COLORS.woodDark, s * (MW / 2 + 0.08), 2.6, 0, 0.12, MH + 0.2, 0.12));
    // A bench with what mechanics leave lying about.
    root.add(mesh(box, COLORS.wood, 3.9, 1, 0.7, 2, 0.12, 1), mesh(box, COLORS.woodDark, 3.2, 0.5, 0.7, 0.14, 1, 0.8), mesh(box, COLORS.iron, 3.7, 1.12, 0.8, 0.6, 0.08, 0.1), mesh(ball, COLORS.brass, 4.2, 1.2, 0.7, 0.14));
    odile.root.position.set(-2.55, 0, 1.05);
    root.add(odile.root);
    const sheet = new PlaneGeometry(MW + 0.7, MH + 0.8, 14, 10);
    this.cloth = new Mesh(sheet, mesh(box, COLORS.barnCard).material);
    this.folds = Float32Array.from(sheet.attributes.position.array);
    this.cloth.position.set(0, 2.55, 0.3);
    root.add(this.cloth);
  }

  update(dt: number) {
    const { scene, odile, folds, cloth } = this;
    this.clock += dt;
    const c = this.clock;
    // One pull at the corner, and all of it comes down.
    const fall = clamp((scene.t - W.drop) / 0.9);
    const pos = cloth.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [x, y] = [folds[i * 3], folds[i * 3 + 1]];
      const down = clamp(fall * 1.7 - (x / MW + 0.5) * 0.6);
      const drop = down * down * 4.2;
      pos.setXYZ(i, x - down * 0.5, Math.max(-2.45 + (y + MH / 2) * 0.12, y - drop), Math.sin(x * 4 + y * 0.7) * 0.07 + Math.sin(x * 9 - c * 14) * 0.12 * down * (1 - fall) + down * 0.35);
    }
    pos.needsUpdate = true;
    cloth.geometry.computeVertexNormals();
    (cloth.material as { side?: number }).side = 2;

    const pull = scene.from(W.drop - 0.5, 0.5) * (1 - scene.from(W.drop + 0.3, 0.6));
    const point = scene.from(3.2, 0.7);
    odile.root.position.x = -2.55 + 2.2 * point;
    odile.root.rotation.y = 0.75 + 1.1 * (1 - point) - 0.4 * point + 1.6 * point;
    odile.arms[1].rotation.set(-1.9 * Math.max(pull, 0) - 1.72 * point - 0.15, 0, 0.1);
    odile.arms[0].rotation.set(-0.1, 0, -0.35);
    // She reads the map, then looks round at whoever is listening.
    const round = scene.from(5, 0.5);
    odile.head.rotation.set(0.04, -0.95 * round, 0);
    odile.smile.visible = round > 0.5;
    odile.lips.visible = round <= 0.5;
  }

  aim(camera: PerspectiveCamera) {
    const { scene } = this;
    const wide = look(v(0.2, LOFT + 2.5, 6.4), v(-0.1, LOFT + 2.35, 0));
    const close = look(v(PIN[0] + 0.05, LOFT + 2.6 + PIN[1] + 0.35, 3.3), v(PIN[0] - 0.3, LOFT + 2.6 + PIN[1] + 0.12, 0));
    take(camera, wide, close, scene.shot === 'pin' ? scene.glide(1.4) : 0);
  }

  dispose() {
    this.map.dispose();
    this.cloth.geometry.dispose();
  }
}

/** Forests, a coast, dozens of depots with a shed behind each, and one desert. */
function drawMap(g: CanvasRenderingContext2D) {
  const [w, h] = [1472, 928];
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#E3D3AC';
  g.fillRect(0, 0, w, h);
  const land = (color: string, points: number[][]) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  land('#9FB8BF', [[0, 0], [430, 0], [380, 90], [250, 140], [210, 260], [90, 330], [0, 340]]);
  land('#9FB8BF', [[1472, 620], [1380, 660], [1350, 760], [1240, 830], [1220, 928], [1472, 928]]);
  land('#B9C29A', [[560, 60], [900, 40], [1010, 180], [930, 330], [700, 380], [520, 250]]);
  const px = (x: number) => (x / MW + 0.5) * w;
  const py = (y: number) => (0.5 - y / MH) * h;
  const [dx, dy] = [px(PIN[0]), py(PIN[1])];
  land('#EBC16B', [[dx - 170, dy - 60], [dx - 40, dy - 130], [dx + 150, dy - 100], [dx + 210, dy + 30], [dx + 90, dy + 130], [dx - 110, dy + 110]]);
  // Dunes, and two cactuses.
  g.strokeStyle = '#C99A48';
  g.lineWidth = 5;
  for (const [x, y] of [[-100, 40], [90, 70], [120, -40], [-60, -70]]) {
    g.beginPath();
    g.arc(dx + x, dy + y + 20, 30, Math.PI * 1.2, Math.PI * 1.8);
    g.stroke();
  }
  g.strokeStyle = '#4E7A5A';
  g.lineCap = 'round';
  for (const [x, y, s] of [[-105, -5, 1], [135, 15, 0.8]]) {
    g.lineWidth = 11 * s;
    g.beginPath();
    g.moveTo(dx + x, dy + y + 28 * s);
    g.lineTo(dx + x, dy + y - 30 * s);
    g.moveTo(dx + x - 20 * s, dy + y - 14 * s);
    g.lineTo(dx + x - 20 * s, dy + y + 2 * s);
    g.lineTo(dx + x, dy + y + 2 * s);
    g.moveTo(dx + x + 20 * s, dy + y - 22 * s);
    g.lineTo(dx + x + 20 * s, dy + y - 6 * s);
    g.lineTo(dx + x, dy + y - 6 * s);
    g.stroke();
  }
  const depot = (x: number, y: number, name: string, s = 1) => {
    g.fillStyle = COLORS.navy;
    g.beginPath();
    g.moveTo(x - 22 * s, y + 14 * s);
    g.lineTo(x - 22 * s, y - 8 * s);
    g.lineTo(x, y - 26 * s);
    g.lineTo(x + 22 * s, y - 8 * s);
    g.lineTo(x + 22 * s, y + 14 * s);
    g.fill();
    g.fillStyle = COLORS.brass;
    g.beginPath();
    g.arc(x, y - 28 * s, 8 * s, 0, Math.PI * 2);
    g.fill();
    // The back shed.
    g.fillStyle = COLORS.wood;
    g.fillRect(x + 27 * s, y - 6 * s, 20 * s, 20 * s);
    g.fillStyle = COLORS.woodDark;
    g.fillRect(x + 24 * s, y - 11 * s, 26 * s, 6 * s);
    g.fillStyle = COLORS.navy;
    g.font = `${26 * s}px 'Patrick Hand', cursive`;
    g.textAlign = 'center';
    g.fillText(name, x + 8 * s, y + 42 * s);
  };
  const home: [number, number] = [dx - 250, dy - 165];
  g.setLineDash([14, 12]);
  g.lineWidth = 5;
  g.strokeStyle = COLORS.woodDark;
  g.beginPath();
  g.moveTo(home[0] + 50, home[1] + 25);
  g.quadraticCurveTo(dx - 90, dy - 150, dx - 30, dy - 40);
  g.stroke();
  g.setLineDash([]);
  const placed: [number, number][] = [[dx, dy], home];
  let n = 1;
  for (let i = 0; i < 900 && placed.length < 38; i++) {
    const [x, y] = [70 + rnd() * (w - 150), 60 + rnd() * (h - 130)];
    if (placed.some(([a, b]) => Math.hypot((a - x) * 0.8, b - y) < 92) || Math.hypot(x - dx, y - dy) < 230 || (x < 420 && y < 330 - x * 0.5) || (x > 1200 && y > 600)) continue;
    placed.push([x, y]);
    if (n === 9 || n === 10) n = 11;
    depot(x, y, `${n++}`, 0.8);
  }
  depot(...home, 'Depot 9', 1.1);
  depot(dx, dy, 'Depot 10', 1.25);
}
