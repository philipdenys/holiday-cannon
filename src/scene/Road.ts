import { Color, Fog, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, Quaternion, Scene, Vector3 } from 'three';
import { Lantern } from '../entities/Street';
import { createTreeGeometry } from '../entities/tree';
import { CONFIG } from '../game/config';
import type { Pose } from '../game/route';
import type { RunBrain } from '../game/RunBrain';
import { StreetLight } from '../game/StreetLight';
import { flat } from './materials';
import { LOOKS } from './palette';
import { Weather } from './Weather';

/** The scenery repeats after this many units. */
const LOOP = 110;
const MOST_TREES = 24;
const wrap = (x: number) => ((((x + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2;

/** The downhill road of the Label Run. Nothing here travels: the road itself goes by. */
export class Road {
  readonly root = new Group();
  readonly look = LOOKS[1];
  /** Only the trees between the two sledges, for aiming. */
  readonly trees: Mesh[] = [];
  /** The lanterns here are out of play. */
  readonly lights: StreetLight[] = [];
  run: RunBrain | null = null;
  private pool: Mesh[] = [];
  private forest: Group[] = [];
  private passing: { object: { position: Vector3 }; x: number }[] = [];
  private lanterns: Lantern[] = [];
  private weather: Weather;
  private shaken: Mesh | null = null;
  private shake = 0;

  constructor(private world: Scene) {
    const { root, look } = this;
    world.add(root);
    let seed = 23;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.weather = new Weather(look, rnd);
    const ground = new Mesh(new PlaneGeometry(200, 120).rotateX(-Math.PI / 2).translate(0, 0, -45), flat(look.snow));
    ground.receiveShadow = true;
    root.add(this.weather.root, ground);

    const geometry = createTreeGeometry(10, look);
    const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    for (let i = 0; i < MOST_TREES; i++) {
      const tree = new Mesh(geometry, material);
      tree.rotation.y = i * 1.3;
      tree.castShadow = tree.receiveShadow = true;
      this.pool.push(tree);
      root.add(tree);
    }

    // One stretch of forest, shown three times in a row.
    const spots: Matrix4[] = [];
    for (let i = 0; i < 90; i++) {
      const s = 0.8 + rnd() * 0.6;
      spots.push(new Matrix4().compose(new Vector3((i / 90 - 0.5) * LOOP + rnd() * 2, -0.2, -25 - rnd() * 26), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd() * 6), new Vector3(s, s, s)));
    }
    for (const copy of [-1, 0, 1]) {
      const forest = new InstancedMesh(geometry, material, spots.length);
      spots.forEach((m, i) => forest.setMatrixAt(i, m));
      forest.frustumCulled = false;
      const strip = new Group();
      strip.userData.copy = copy;
      strip.add(forest);
      this.forest.push(strip);
      root.add(strip);
    }

    // Drifts close by show how fast it goes.
    for (let i = 0; i < 26; i++) {
      const s = 0.5 + rnd() * 0.7;
      const m = new Mesh(new IcosahedronGeometry(s, 1), flat(look.snow));
      m.scale.set(1.9, 0.34, 1);
      m.position.set(0, -0.1 * s, i % 3 ? -6 - rnd() * 3 : -18.5 - rnd() * 3);
      m.castShadow = m.receiveShadow = true;
      this.passing.push({ object: m, x: (i / 26) * LOOP + rnd() * 3 });
      root.add(m);
    }
    for (let i = 0; i < 5; i++) {
      const lantern = new Lantern(new StreetLight({ x: 0, z: 0, yaw: 0, up: 0, tilt: 0, trees: [], frames: [] }, -1, 20.5));
      this.lanterns.push(lantern);
      this.passing.push({ object: lantern.root, x: (i * LOOP) / 5 });
      root.add(lantern.root);
    }
  }

  get blocks() {
    return this.trees;
  }

  show(others: { root: Group }[]) {
    for (const o of others) o.root.visible = o === this;
    this.world.background = new Color(this.look.sky);
    this.world.fog = new Fog(this.look.sky, ...this.look.fog);
  }

  hitTree(at: Vector3) {
    this.shaken = [...this.trees].sort((a, b) => Math.abs(a.position.x - at.x) - Math.abs(b.position.x - at.x))[0] ?? null;
    this.shake = 1;
  }

  update(dt: number, time: number, pose: Pose) {
    const { run } = this;
    const gone = run?.distance ?? 0;
    this.trees.length = 0;
    this.pool.forEach((mesh, i) => {
      const at = run?.trees[i];
      mesh.visible = !!at;
      if (!at) return;
      mesh.position.set(at.x, 0, at.z);
      mesh.rotation.z = mesh === this.shaken ? Math.sin(time * 38) * 0.018 * this.shake : 0;
      mesh.updateMatrixWorld();
      this.trees.push(mesh);
    });
    this.shake = Math.max(0, this.shake - dt * 2.5);
    for (const strip of this.forest) strip.position.x = -(gone % LOOP) + (strip.userData.copy + 0.5) * LOOP;
    for (const { object, x } of this.passing) object.position.x = wrap(x - gone);
    for (const l of this.lanterns) l.update(time);
    this.weather.update(dt, time, pose, { x: 0, z: CONFIG.run.z + 1 }, -(run?.speed ?? 0) * 0.8);
  }
}
