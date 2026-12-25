import { CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, ShaderMaterial, TorusGeometry, Vector3, type PerspectiveCamera } from 'three';
import { CONFIG } from '../game/config';
import type { Scene } from '../game/Ending';
import type { Pose } from '../game/route';
import { flat } from '../scene/materials';
import { COLORS } from '../scene/palette';
import { createKeepsake } from './Cannon';
import { createPaper } from './EndingLabel';
import { look, take, v, type EndingView } from './EndingViews';
import { createHobb } from './FrankerView';
import { ball, box, clamp, mesh, pop } from './parts';
import { createSledge, createTove } from './People';
import { glow } from './Street';
import { createRegister } from './ThimbleView';
import { createTreeGeometry } from './tree';
import { drawStamp } from './TwistLabel';

const O = CONFIG.opening;
/** The depot stands far from the Clearing, out of sight of it. */
const PLACE = 400;
const PARCELS = 40;
const UP = new Vector3(0, 1, 0);
const tube = new CylinderGeometry(1, 1, 1, 8);
const cone = new CylinderGeometry(0.1, 1, 1, 7);
/** The thieves are shapes and nothing more; the first real elf comes in wave 1.1. */
const dusk = new MeshBasicMaterial({ color: '#080B16', fog: false });
const OUT = '#141A2C';

/** Between two points, as sleeves are. */
function stretch(m: Mesh, a: Vector3, b: Vector3) {
  const along = b.clone().sub(a);
  m.position.copy(a).addScaledVector(along, 0.5);
  m.scale.y = along.length();
  m.quaternion.setFromUnitVectors(UP, along.normalize());
}

/** A window or a door: light behind it that can go out. */
class Light {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  constructor(x: number, y: number, z: number, w: number, h: number) {
    this.mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: COLORS.lantern, fog: false }));
    this.mesh.position.set(x, y, z);
  }
  set on(on: boolean) {
    this.mesh.material.color.set(on ? glow.color : OUT);
  }
}

/** Hobb from cap to shoes, with one arm that reaches as far as it has to. */
function createPostmaster() {
  const root = new Group();
  const hobb = createHobb();
  hobb.root.position.y = 1.72;
  hobb.root.scale.setScalar(1.25);
  root.add(hobb.root, mesh(new CylinderGeometry(0.4, 0.52, 0.8, 8), COLORS.coat, 0, 1.05, 0));
  const legs = [-1, 1].map((s) => {
    const leg = new Group();
    leg.position.set(s * 0.17, 0.85, 0);
    leg.add(mesh(box, '#262B38', 0, -0.38, 0, 0.2, 0.75, 0.22), mesh(box, COLORS.navy, 0, -0.77, 0.09, 0.24, 0.16, 0.44));
    root.add(leg);
    return leg;
  });
  const sleeves = hobb.hands.map((hand) => {
    hand.children[1].visible = false;
    const sleeve = mesh(tube, COLORS.coat, 0, 0, 0, 0.1, 1, 0.1);
    hobb.root.add(sleeve);
    return sleeve;
  });
  const reach = (i: number, to: Vector3) => {
    hobb.hands[i].position.copy(to);
    stretch(sleeves[i], v((i ? 1 : -1) * 0.27, 0.22, 0.05), to);
  };
  return { root, hobb, legs, reach };
}

/** Somebody small with both arms full. */
function createThief(size: number) {
  const g = new Group();
  const part = (geometry: Mesh['geometry'], x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const m = new Mesh(geometry, dusk);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    g.add(m);
  };
  part(tube, 0, 0.42, 0, 0.22, 0.42, 0.2);
  part(ball, 0, 0.86, 0, 0.29, 0.27, 0.28);
  part(cone, 0, 1.24, -0.06, 0.25, 0.55, 0.25);
  g.children[2].rotation.x = -0.35;
  for (const s of [-1, 1]) {
    part(cone, s * 0.42, 0.9, 0, 0.09, 0.36, 0.05);
    g.children.at(-1)!.rotation.z = -s * 1.35;
    part(box, s * 0.13, 0.12, s * 0.12, 0.14, 0.26, 0.2);
  }
  part(box, 0.02, 0.6, 0.4, 0.5, 0.32, 0.36);
  part(box, -0.03, 0.9, 0.42, 0.36, 0.24, 0.3);
  g.scale.setScalar(CONFIG.elf.scale * size);
  return g;
}

/** The opening: Tove takes the job, the mail is stolen, and the cannon needs loading. */
export class OpeningView implements EndingView {
  readonly root = new Group();
  readonly pose: Pose;
  private nine = new Group();
  private tove = createTove();
  private slip = createPaper(0.5, [480, 270], '#8a8a80');
  private hobb = createPostmaster();
  private door = new Group();
  private lights: Light[] = [];
  private mail = new Group();
  private shedDoor = new Group();
  private parcel = createKeepsake();
  private label = createPaper(0.125, [500, 340], '#8a8a80');
  private ledger = createRegister(false);
  private thieves: { root: Group; from: [number, number]; to: [number, number]; at: number }[] = [];
  private shade: Mesh<PlaneGeometry, ShaderMaterial>;
  private sledge = createSledge();
  private lamp = new Mesh(ball, new MeshBasicMaterial({ color: OUT, fog: false }));
  private sheet: Mesh<PlaneGeometry, MeshLambertMaterial>;
  private flat: Float32Array;
  private pile = [new InstancedMesh(box, flat(COLORS.parcel), PARCELS), new InstancedMesh(box, flat(COLORS.label), PARCELS)];
  private spread: { from: Vector3; to: Vector3; turn: number; size: number; at: number }[] = [];
  private clock = 0;

  /** `start` is where wave 1.1 begins; the last shot ends there. */
  constructor(private scene: Scene, private start: Pose) {
    this.pose = { ...start, x: -1, z: PLACE + 14, yaw: 0 };
    const { root } = this;
    root.position.z = PLACE;
    const ground = new Mesh(new PlaneGeometry(190, 190).rotateX(-Math.PI / 2), flat(COLORS.snow));
    ground.receiveShadow = true;
    root.add(ground);
    this.plant();
    this.build();
    this.buildShed();
    this.hang();

    this.slip.draw((g) => {
      g.fillStyle = COLORS.label;
      g.fillRect(0, 0, 480, 270);
      g.fillStyle = COLORS.navy;
      g.font = "118px 'Patrick Hand', cursive";
      g.textAlign = 'center';
      g.fillText('Depot 9', 240, 172);
    });
    this.slip.mesh.position.set(0.22, 1.16, 0.6);
    this.slip.mesh.rotation.set(1.35, 0, 0);
    this.tove.body.add(this.slip.mesh);
    this.ledger.scale.setScalar(0.95);
    root.add(this.tove.root, this.hobb.root, this.ledger);

    // What it says on the label nobody can read yet.
    this.label.draw((g) => {
      g.fillStyle = COLORS.label;
      g.fillRect(0, 0, 500, 340);
      drawStamp(g, 0, [250, 175]);
    });
    this.label.mesh.rotation.x = Math.PI / 2;
    this.label.mesh.position.set(0.083, 0, 0.14);
    this.parcel.add(this.label.mesh);
    this.parcel.scale.setScalar(2.5);
    root.add(this.parcel);

    const runs: [number, number, number, number, number, number][] = [
      [0, 1, -13, 11, 0, 1], [0.3, 1, 12, 9, 0.12, 0.85], [-3, 0.8, -12, 5, 0.25, 1.1], [3, 0.8, 13, 5, 0.3, 1], [0, 1, 4, 15, 0.45, 0.8],
      [-0.2, 1, -8, 14, 0.6, 1], [3.2, 0.8, 11, 12, 0.7, 0.8], [-3, 0.8, -14, 8, 0.85, 0.9], [0, 1, 9, 14, 0.95, 1.1],
    ];
    for (const [x, z, tx, tz, at, size] of runs) {
      const thief = createThief(size);
      thief.rotation.y = Math.atan2(tx - x, tz - z);
      root.add(thief);
      this.thieves.push({ root: thief, from: [x, z], to: [tx, tz], at });
    }

    this.sledge.position.set(-4.5, 0, 9.5);
    this.sledge.rotation.y = 0.46;
    this.lamp.position.set(0.68, 1.3, 1);
    this.lamp.scale.setScalar(0.045);
    const radio = mesh(box, COLORS.mail, 0.5, 1.2, 0.8, 0.52, 0.36, 0.3);
    this.sledge.add(radio, this.lamp, mesh(box, COLORS.iron, 0.3, 1.6, 0.78, 0.02, 0.6, 0.02));
    for (const y of [1.13, 1.2, 1.27]) this.sledge.add(mesh(box, COLORS.navy, 0.42, y, 0.955, 0.24, 0.025, 0.01));
    const cloth = new PlaneGeometry(2.3, 2.7, 14, 14).rotateX(-Math.PI / 2);
    this.flat = Float32Array.from(cloth.attributes.position.array);
    this.sheet = new Mesh(cloth, new MeshLambertMaterial({ color: COLORS.barnCard, flatShading: true, side: DoubleSide }));
    this.sheet.castShadow = true;
    this.sledge.add(this.sheet);
    root.add(this.sledge);

    // Night falls over the yard for a moment.
    this.shade = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { dark: { value: 0 } },
        vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'uniform float dark; void main() { gl_FragColor = vec4(0.03, 0.045, 0.11, dark); }',
        transparent: true, depthTest: false, depthWrite: false,
      }),
    );
    this.shade.frustumCulled = false;
    this.shade.renderOrder = 8;
    root.add(this.shade);
  }

  /** Pines behind the depot and on both sides, never in front of it. */
  private plant() {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots: Matrix4[] = [];
    for (let i = 0; i < 125; i++) {
      const a = Math.PI * (0.7 + rnd() * 1.37);
      const r = 17 + rnd() * 30;
      const size = 0.9 + rnd() * 0.7;
      spots.push(new Matrix4().compose(v(Math.cos(a) * r - 2, -0.2, Math.sin(a) * r * 0.8 + 3), new Quaternion().setFromAxisAngle(UP, rnd() * 6), v(size, size, size)));
    }
    const forest = new InstancedMesh(createTreeGeometry(10), new MeshLambertMaterial({ vertexColors: true, flatShading: true }), spots.length);
    spots.forEach((m, i) => forest.setMatrixAt(i, m));
    this.root.add(forest);
  }

  private build() {
    const { root, lights, mail, door } = this;
    const wall = (x: number, y: number, w: number, h: number) => root.add(mesh(box, COLORS.barn, x, y, -0.15, w, h, 0.3));
    // Around a door in the middle and a wide window on either side.
    for (const s of [-1, 1]) {
      wall(s * 4.95, 2.2, 1.1, 4.4);
      wall(s * 1.22, 2.2, 0.95, 4.4);
      wall(s * 3.05, 0.55, 2.7, 1.1);
      wall(s * 3.05, 3.8, 2.7, 1.2);
      const x = s * 3.05;
      const light = new Light(x, 2.15, -1.7, 3.6, 2.6);
      lights.push(light);
      root.add(light.mesh);
      for (const y of [1.3, 1.95, 2.6]) {
        root.add(mesh(box, COLORS.woodDark, x, y, -1.1, 2.9, 0.07, 0.5));
        for (let i = 0; i < 5; i++) {
          const high = 0.26 + ((i * 7 + y * 10) % 3) * 0.08;
          mail.add(mesh(box, i % 3 ? COLORS.parcel : COLORS.crate, x - 1.1 + i * 0.54 + ((i * 5) % 3) * 0.04, y + 0.035 + high / 2, -1.05, 0.4, high, 0.36));
        }
      }
      root.add(mesh(box, COLORS.woodDark, x, 1.08, 0.08, 2.9, 0.14, 0.3), mesh(box, COLORS.woodDark, x, 3.24, 0.04, 2.9, 0.12, 0.16), mesh(box, COLORS.woodDark, x, 2.15, 0, 0.08, 2.1, 0.08));
      for (const e of [-1, 1]) root.add(mesh(box, COLORS.woodDark, x + e * 1.38, 2.15, 0.04, 0.12, 2.2, 0.16));
      // Up under the roof.
      const attic = new Light(s * 2.6, 5.5, -0.29, 0.8, 0.8);
      lights.push(attic);
      root.add(attic.mesh, mesh(box, COLORS.barn, s * 2.6, 5.5, -1.1, 1.3, 1.4, 1.6));
      for (const e of [-1, 1]) {
        const slope = mesh(box, COLORS.snow, s * 2.6 + e * 0.42, 6.38, -1.05, 1.05, 0.16, 1.9);
        slope.rotation.z = -e * 0.6;
        root.add(slope);
      }
      root.add(mesh(box, COLORS.barnDark, s * 5.45, 2.2, -2.6, 0.2, 4.4, 5));
    }
    wall(0, 3.95, 1.6, 0.9);
    const hall = new Light(0, 1.8, -1.7, 3, 3.6);
    lights.push(hall);
    root.add(hall.mesh, mesh(box, COLORS.barnHole, 0, 2.2, -5, 11, 4.4, 0.2), mesh(box, COLORS.woodDark, 0, 0.06, 0.55, 2.2, 0.12, 1));
    for (const s of [-1, 1]) root.add(mesh(box, COLORS.woodDark, s * 0.82, 1.75, 0.05, 0.16, 3.5, 0.2));
    root.add(mesh(box, COLORS.woodDark, 0, 3.55, 0.05, 1.8, 0.16, 0.2));
    // The roof, and the snow on it.
    const roof = mesh(box, COLORS.woodDark, 0, 5.75, -1.7, 12, 0.25, 4.9);
    const snow = mesh(box, COLORS.snow, 0, 5.98, -1.75, 11.8, 0.28, 4.7);
    roof.rotation.x = snow.rotation.x = 0.72;
    root.add(roof, snow, mesh(box, COLORS.stone, -4.2, 7.2, -2.6, 1, 2.4, 1), mesh(box, COLORS.snow, -4.2, 8.45, -2.6, 1.15, 0.2, 1.15));
    root.add(mail);
    door.position.set(0.74, 0, -0.1);
    door.add(mesh(box, COLORS.mail, -0.74, 1.75, 0, 1.48, 3.44, 0.12), mesh(ball, COLORS.brass, -1.3, 1.65, 0.1, 0.08), mesh(box, COLORS.brass, -0.74, 1.9, 0.07, 0.5, 0.12, 0.03));
    root.add(door);
  }

  private buildShed() {
    const { root, shedDoor } = this;
    const shed = new Group();
    shed.position.set(-9, 0, 0.6);
    for (const s of [-1, 1]) {
      shed.add(mesh(box, COLORS.woodDark, s * 1.5, 1.7, 0, 0.6, 3.4, 0.25), mesh(box, COLORS.wood, s * 1.75, 1.6, -1.5, 0.15, 3.2, 3));
      const slope = mesh(box, COLORS.snow, s * 1.05, 3.85, -1.3, 2.5, 0.26, 3.7);
      slope.rotation.z = -s * 0.42;
      shed.add(slope);
    }
    shed.add(mesh(box, COLORS.woodDark, 0, 3.15, 0, 3.6, 0.7, 0.25), mesh(box, COLORS.barnHole, 0, 1.6, -2.8, 3.4, 3.2, 0.1), mesh(box, COLORS.wood, 0, 3.75, -0.05, 1.6, 0.7, 0.2));
    shedDoor.position.set(-1.2, 0, 0.12);
    for (let i = 0; i < 4; i++) shedDoor.add(mesh(box, i % 2 ? COLORS.wood : COLORS.crate, 0.3 + i * 0.6, 1.42, 0, 0.57, 2.76, 0.12));
    for (const y of [0.6, 2.25]) shedDoor.add(mesh(box, COLORS.woodDark, 1.2, y, 0.09, 2.3, 0.2, 0.08));
    shed.add(shedDoor);
    root.add(shed);

    // Full to the door; and where all of it ends up.
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const boots = v(-5.7, 0, 7);
    for (let i = 0; i < PARCELS; i++) {
      const row = Math.floor(i / 4);
      const from = v(-9 + ((i % 4) - 1.5) * 0.56, 0.24 + (row % 6) * 0.44, 0.25 - Math.floor(row / 6) * 0.55 - rnd() * 0.15);
      const k = 0.12 + 0.88 * Math.pow(rnd(), 0.75);
      const wide = (rnd() - 0.5) * (2.6 - k);
      const heaped = k < 0.45 && i % 3 === 0;
      const to = v(-9 + (boots.x + 9) * k + wide, heaped ? 0.62 : 0.21, 0.9 + (boots.z - 0.9) * k - wide * 0.45);
      this.spread.push({ from, to, turn: (rnd() - 0.5) * 5, size: 0.85 + rnd() * 0.35, at: rnd() * 0.35 + (5 - (row % 6)) * 0.05 });
    }
    for (const m of this.pile) {
      m.castShadow = true;
      m.frustumCulled = false;
      root.add(m);
    }
  }

  /** The board, and a 9 on a single nail. */
  private hang() {
    const { root, nine } = this;
    const board = createPaper(1.75, [1024, 410], '#30281f');
    board.draw((g) => {
      g.fillStyle = COLORS.woodDark;
      g.fillRect(0, 0, 1024, 410);
      g.fillStyle = COLORS.cream;
      g.font = "340px 'Patrick Hand', cursive";
      g.textAlign = 'center';
      g.fillText('DEPOT', 512, 325, 960);
    });
    board.mesh.rotation.x = Math.PI / 2;
    board.mesh.position.set(1.9, 2.4, 6.07);
    root.add(board.mesh, mesh(box, COLORS.woodDark, 2.3, 2.4, 6, 2.75, 0.95, 0.12), mesh(box, COLORS.snow, 2.3, 2.94, 6, 2.9, 0.14, 0.24));
    for (const x of [1.15, 3.45]) root.add(mesh(box, COLORS.wood, x, 1.2, 5.9, 0.16, 2.5, 0.14));
    const color = COLORS.brass;
    nine.add(mesh(new TorusGeometry(0.15, 0.045, 5, 12), color, 0, 0.12, 0), mesh(new TorusGeometry(0.33, 0.045, 5, 8, 1.35).rotateZ(-1.35), color, -0.18, 0.1, 0));
    nine.position.set(3.25, 2.4, 6.12);
    root.add(nine, mesh(ball, COLORS.iron, 3.25, 2.4, 6.2, 0.035));
  }

  get aboard() {
    return this.scene.shot === 'seat';
  }

  /** How far the cannon still has to come up into view. */
  get sunk() {
    return this.scene.instant ? 0 : 1 - this.scene.from(O.shots[7].from + 0.8, 1.7);
  }

  get ammo() {
    return Math.min(CONFIG.cannon.magazine, Math.max(0, Math.floor((this.scene.t - O.load) / 0.32) + 1));
  }

  update(dt: number) {
    const { scene, tove, hobb, start } = this;
    this.clock += dt;
    const c = this.clock;
    const { t, shot, line } = scene;
    const says = (who: string) => line?.who === who && t - line.at < line.text.split(' ').length * 0.24;
    const place = (x: number, z: number, yaw: number) => {
      tove.root.position.set(x, 0, z);
      tove.root.rotation.y = yaw;
    };
    this.root.visible = shot !== 'seat';
    Object.assign(this.pose, shot === 'seat' ? start : { x: -1, z: PLACE + 14, yaw: 0 });

    // She puts it right, and it swings back.
    const back = Math.max(0, t - O.back);
    this.nine.rotation.z = back ? Math.PI * (1 - Math.exp(-3.4 * back) * Math.cos(7.5 * back)) : Math.PI * (1 - scene.from(O.turn, 0.6));

    tove.head.rotation.set(0, 0, 0);
    tove.arms.forEach((a, i) => a.rotation.set(-0.05, 0, (i ? 1 : -1) * 0.12));
    this.slip.mesh.visible = shot === 'sign';
    this.ledger.visible = t < O.shots[2].from && t > O.open;
    this.parcel.visible = t >= O.drop && t < O.shots[4].from;
    hobb.root.visible = t >= O.open && t < O.shots[4].from;
    const { mouth, head, brows } = hobb.hobb;
    mouth.scale.set(0.09, says('Hobb') ? 0.03 + 0.03 * Math.abs(Math.sin(c * 13)) : 0.02, 0.03);
    brows.forEach((b, i) => (b.rotation.z = (i ? -1 : 1) * 0.3));

    if (shot === 'sign') {
      place(4.4, 6.75, -0.5);
      const reach = scene.from(O.turn - 0.45, 0.4) * (1 - scene.from(O.back + 0.35, 0.4));
      // Paper, sign, paper.
      const up = scene.from(1.9, 0.35) * (1 - scene.from(2.6, 0.3)) + scene.from(O.turn - 0.5, 0.3);
      tove.head.rotation.set(0.32 - 0.32 * up, 0.15 - 0.85 * up, 0);
      tove.arms[0].rotation.set(-0.2 * reach, 0, -0.12 - (1.85 - 0.12 * scene.from(O.turn, 0.6)) * reach);
      tove.arms[1].rotation.set(-1.02, 0, -0.1);
    }
    if (shot === 'door') {
      place(0.3, 2.85, Math.PI + 0.12);
      const take = scene.from(O.take - 0.5, 0.4);
      const given = t >= O.take;
      const pull = scene.from(O.take, 0.4);
      tove.arms.forEach((a, i) => a.rotation.set(-1.3 * take, 0, (i ? -1 : 1) * 0.1 * take));
      const out = scene.from(O.open + 0.35, 0.6) * (1 - scene.from(O.take + 0.1, 0.4));
      hobb.root.position.set(-0.2, 0.1, -0.2);
      hobb.root.rotation.y = -0.05;
      hobb.reach(0, v(-0.3, -0.2, 0.2));
      hobb.reach(1, v(0.05, 0.1 - 0.15 * (1 - out), 0.4 + 1.2 * out));
      hobb.legs.forEach((l) => l.rotation.set(0, 0, 0));
      head.rotation.set(0.05, -0.15 + Math.sin(c * 2.3) * 0.1, 0);
      this.ledger.position.set(-0.15 + 0.35 * (given ? 1 : 0) * pull, given ? 1.75 : 1.8 - 0.15 * (1 - out), given ? 1.75 + 0.1 * pull : 0.35 + 1.4 * out);
      this.ledger.rotation.set(-0.1, -0.85, 0);
    }
    this.door.rotation.y = -1.4 * scene.from(O.open, 0.45) * (t < O.shots[4].from ? 1 : 0);

    // It is bulging, and then it bulges a little more.
    const strain = scene.from(O.shots[2].from + 0.2, 0.5);
    const burst = clamp((t - O.burst) / 0.3);
    this.shedDoor.rotation.y = -(0.05 + strain * (0.1 + 0.035 * Math.sin(c * 5)) + 1.95 * pop(burst) * (burst ? 1 : 0));
    this.shedDoor.rotation.z = Math.sin(c * 9) * 0.008 * strain * (1 - burst);
    if (shot === 'shed') {
      place(-4.75, 4.3, -2.15);
      tove.head.rotation.set(0, 0.1, 0);
    }
    const fall = clamp((t - O.drop) / 0.45);
    const kicked = scene.from(O.kick + 0.15, 0.4);
    this.parcel.position.set(-7.95 + 0.35 * fall - 0.45 * kicked, 0.25 + 1.9 * (1 - fall * fall) + Math.max(0, Math.sin(clamp((t - O.drop - 0.45) / 0.25) * Math.PI)) * 0.12, 0.9 + 1.2 * fall - 1.75 * kicked);
    this.parcel.rotation.set((1 - fall) * 1.4, -0.55 + 0.2 * kicked, (1 - fall) * 0.8);
    if (shot === 'shed' || shot === 'kick') hobb.root.visible = shot === 'kick';
    if (shot === 'kick') {
      place(-1, 8, -2);
      const step = scene.from(O.kick - 0.35, 0.3);
      const swing = scene.from(O.kick, 0.3) * (1 - scene.from(O.kick + 0.6, 0.3));
      hobb.root.position.set(-6.7, 0, 3.5 - 0.2 * step);
      hobb.root.rotation.y = -2.3;
      hobb.legs[0].rotation.x = 0.35 * step * (1 - swing) * (1 - scene.from(O.kick + 0.6, 0.3)) - 0.75 * swing;
      hobb.legs[1].rotation.x = 0;
      hobb.reach(0, v(-0.38, -0.32, 0.12));
      hobb.reach(1, v(0.38, -0.32, 0.12));
      // Down at it, then at her.
      const at = scene.from(O.kick + 0.3, 0.3);
      head.rotation.set(0.4 * (1 - at), 1.15 * at, 0);
    }

    // One by one; then nothing for a moment; and then there is nothing left.
    const again = t >= O.light;
    this.lights.forEach((l, i) => {
      const out = O.out + [0, 0.3, 0.45, 0.75, 0.9][i] * (scene.instant ? 0 : 1);
      l.on = t < out || (again && i !== 1 && i !== 3);
    });
    this.mail.visible = t < O.shots[4].from + 1.6;
    this.shade.material.uniforms.dark.value = 0.62 * scene.from(O.out, scene.instant ? 0.01 : 1) * (1 - scene.from(O.light, 0.25));
    this.shade.visible = this.shade.material.uniforms.dark.value > 0;
    for (const { root, from, to, at } of this.thieves) {
      const k = (t - O.run - at) / 1.25;
      root.visible = shot === 'dark' && k > 0 && k < 1;
      root.position.set(from[0] + (to[0] - from[0]) * k, Math.abs(Math.sin(k * 13)) * 0.18, from[1] + (to[1] - from[1]) * k);
      root.rotation.z = Math.sin(k * 13) * 0.12;
    }
    if (shot === 'dark') {
      place(-1.1, 8, Math.PI);
      tove.head.rotation.y = Math.sin(clamp((t - O.run) / 1.9) * Math.PI * 2) * 0.9;
      this.ledger.visible = true;
      this.ledger.position.set(-1.1, 1.5, 7.35);
      this.ledger.rotation.set(0, 0, 0);
      tove.arms.forEach((a, i) => a.rotation.set(-0.8, 0, (i ? -1 : 1) * 0.3));
    }

    // Beside the sledge from here on.
    const beside = (x: number, z: number, yaw: number) => {
      const { x: wx, z: wz } = this.sledge.position;
      const r = this.sledge.rotation.y;
      place(wx + Math.cos(r) * x + Math.sin(r) * z, wz - Math.sin(r) * x + Math.cos(r) * z, r + yaw);
    };
    this.lamp.material.color.set(t > O.radio && (says('Odile') ? Math.sin(c * 24) > -0.4 : true) ? COLORS.yellow : OUT);
    if (shot === 'radio') {
      const pull = scene.from(O.sheet, 0.6);
      beside(-1.75 - 0.35 * pull, -0.5, 1.45);
      tove.head.rotation.set(0.1, -0.75 * (1 - scene.from(O.sheet - 0.5, 0.4)) * -1, 0);
      const grab = scene.from(O.sheet - 0.45, 0.35) * (1 - scene.from(O.sheet + 0.6, 0.4));
      tove.arms.forEach((a, i) => a.rotation.set(-(1.35 - 0.6 * pull) * grab - 0.05, 0, (i ? 1 : -1) * 0.12));
    }
    if (shot === 'load') {
      const turn = scene.from(O.burst + 0.15, 0.35);
      beside(0.05, -2.75, 0);
      tove.root.rotation.y += 0.45 * turn;
      // Into the barrel, then over her shoulder.
      const down = 1 - scene.from(O.burst, 0.3);
      tove.body.rotation.x = 0.22 * down;
      tove.head.rotation.set(0.3 * down, 1.25 * turn, 0);
      tove.arms.forEach((a, i) => a.rotation.set(-0.75 * down, 0, (i ? 1 : -1) * 0.15));
    } else tove.body.rotation.x = 0;
    this.cover(scene.t - O.sheet);
    this.pour(t - O.burst);
  }

  /** The dust sheet, `t` seconds after she pulls it. */
  private cover(t: number) {
    const { flat, sheet } = this;
    const at = sheet.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [flat[i * 3], flat[i * 3 + 2]];
      const k = clamp((t - (x + 1.15) * 0.14) / 0.42);
      const ease = k * k * (3 - 2 * k);
      const over = Math.max(0.6 + Math.sin(z * 5) * 0.05, 1.86 - z * 0.24 - 1.5 * Math.pow(Math.abs(x), 1.7) - (Math.abs(z) > 1.2 ? 0.5 : 0));
      at.setXYZ(i, x * (1 - 0.1 * Math.abs(x)) * (1 - 0.6 * ease) - 1.95 * ease, over * (1 - ease) + (0.12 + 0.1 * Math.abs(Math.sin(x * 6 + z * 4))) * ease + Math.sin(k * Math.PI) * 0.5, -0.85 + z * (1 - 0.35 * ease));
    }
    at.needsUpdate = true;
    sheet.geometry.computeVertexNormals();
  }

  /** Everything that was behind the shed door, `t` seconds after it gives up. */
  private pour(t: number) {
    const m = new Matrix4();
    const top = new Matrix4();
    const turn = new Quaternion();
    this.spread.forEach(({ from, to, turn: yaw, size, at }, i) => {
      const k = clamp((t - at) / 1.15);
      const out = 1 - (1 - k) ** 2.4;
      const place = from.clone().lerp(to, out);
      const low = clamp(k * 2.6);
      place.y = from.y + (to.y - from.y) * low * low + Math.abs(Math.sin(k * 9)) * 0.16 * (1 - k) * (k > 0 ? 1 : 0);
      turn.setFromAxisAngle(UP, yaw * out);
      m.compose(place, turn, v(0.62 * size, 0.4, 0.5 * size));
      this.pile[0].setMatrixAt(i, m);
      this.pile[1].setMatrixAt(i, m.multiply(top.makeScale(0.5, 0.03, 0.42).setPosition(0.08, 0.505, 0.04)));
    });
    for (const p of this.pile) p.instanceMatrix.needsUpdate = true;
  }

  aim(camera: PerspectiveCamera) {
    const { scene, sledge } = this;
    this.root.updateMatrixWorld(true);
    const at = (x: number, y: number, z: number) => v(x, y, z + PLACE);
    const on = (x: number, y: number, z: number) => sledge.localToWorld(v(x, y, z));
    switch (scene.shot) {
      case 'sign':
        return take(camera, look(at(0, 3.4, 18.5), at(-1, 2.7, 0)), look(at(3.5, 2.45, 10.4), at(3.35, 2.15, 6)), scene.glide(1.9));
      case 'door':
        return take(camera, look(at(-4.4, 2.5, 5.6), at(-0.5, 1.9, 0.7)), look(at(-3.7, 2.4, 5), at(-0.4, 1.95, 0.7)), scene.glide(3.5));
      case 'shed':
        return take(camera, look(at(-3.4, 2.7, 8.6), at(-7.9, 1.7, 1)), look(at(-4, 2.4, 7.6), at(-7.9, 1.5, 1)), scene.glide(3));
      case 'kick':
        return take(camera, look(at(-10.7, 1.6, 6.1), at(-7.3, 1.5, 2.2)));
      case 'dark':
        return take(camera, look(at(0.4, 3.2, 16.5), at(-0.6, 2.3, 0)), look(at(0.4, 3, 14.6), at(0, 2.3, 0)), scene.glide(3.5));
      case 'radio':
        return take(camera, look(on(1.9, 1.9, 3.4), on(0.3, 1.3, 0)), look(on(3.3, 2.7, 1.7), on(-0.5, 1.35, -0.6)), scene.glide(2.6));
      case 'load':
        return take(camera, look(on(3, 2.9, 1.9), on(0, 1.5, -2.4)), look(on(3.1, 3.2, 2), on(0, 1.35, -3)), scene.glide(3.4));
      default: {
        // The game has already put the view in her seat; it only has to get there.
        const seat = { position: camera.position.clone(), turn: camera.quaternion.clone() };
        const { x, z, yaw } = this.start;
        const high = v(x + Math.sin(yaw) * 9, 6.4, z + Math.cos(yaw) * 9);
        return take(camera, look(high, v(x - Math.sin(yaw) * 6, 1, z - Math.cos(yaw) * 6)), seat, scene.glide(3.7));
      }
    }
  }

  dispose() {
    this.slip.dispose();
    this.label.dispose();
    this.sheet.geometry.dispose();
    for (const p of this.pile) p.dispose();
  }
}
