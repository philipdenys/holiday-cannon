import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, Vector3,
} from 'three';
import { createTreeGeometry } from '../entities/tree';
import { CONFIG } from '../game/config';
import { ahead, type Pose, type Route } from '../game/route';
import { StreetLight } from '../game/StreetLight';
import { Lantern, Signpost } from '../entities/Street';
import { flat } from './materials';
import { LOOKS } from './palette';

const FLAKES = 380;
const LIGHT = new Vector3(-9, 13, 8);

/** Elves who once lived along Lantern Row. */
const NAMES = [['Bramble', 'Tansy', 'Pip'], ['Nutmeg', 'Clove', 'Fern'], ['Sorrel', 'Figgy', 'Juniper']];

type Glimpse = { x: number; z: number; rx: number; rz: number };

/** Camera and runner positions during the glides, used to keep the view between them clear. */
function glimpses(route: Route): Glimpse[] {
  return route.stops.flatMap((_, stop) => {
    const start = route.region.stops.slice(0, stop + 1).reduce((sum, s) => sum + s.time, 0) + stop * CONFIG.glide.time;
    return Array.from({ length: 13 }, (_, i) => {
      const k = i / 12;
      const p = route.poseAt(start + k * CONFIG.glide.time * 0.999);
      if (p.leaving) {
        const c = ahead(p, 0, 9);
        return { x: p.x, z: p.z, rx: c.x, rz: c.z };
      }
      const run = route.runnerPath(stop + 1);
      return { x: p.x, z: p.z, rx: run.from.x + (run.to.x - run.from.x) * k, rz: run.from.z + (run.to.z - run.from.z) * k };
    });
  });
}

function distanceToLine(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * k, z - az - dz * k);
}

/** One region: snow, cover pines, a backdrop forest, street furniture and snowfall. */
export class Environment {
  readonly trees: Mesh[] = [];
  private flakes: Points;
  private root = new Group();
  private covers: { x: number; z: number }[];
  private glimpses: Glimpse[];
  readonly lights: StreetLight[] = [];
  private lanterns: Lantern[] = [];
  private signs: Signpost[] = [];
  private shake: number[];
  private moon: DirectionalLight;
  readonly look;

  constructor(private world: Scene, private route: Route, region: number) {
    const look = (this.look = LOOKS[region]);
    const scene = this.root;
    this.covers = route.stops.flatMap((s) => s.trees);
    this.shake = this.covers.map(() => 0);
    this.glimpses = glimpses(route);
    this.moon = new DirectionalLight(look.moon, look.moonlight);
    world.add(this.root);

    scene.add(new HemisphereLight(look.above, look.below, look.ambient));
    const { moon } = this;
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.03;
    Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45 });
    scene.add(moon, moon.target);

    // Flat near the action, gently rolling behind it.
    const ground = new PlaneGeometry(200, 175, 67, 58).rotateX(-Math.PI / 2).translate(20 * route.region.bend, 0, 8);
    const pos = ground.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, this.height(pos.getX(i), pos.getZ(i)));
    }
    ground.computeVertexNormals();
    const snow = new Mesh(ground, flat(look.snow));
    snow.receiveShadow = true;
    scene.add(snow);

    const geometry = createTreeGeometry(10, look);
    const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.covers.forEach((c, i) => {
      const tree = new Mesh(geometry, material);
      tree.position.set(c.x, 0, c.z);
      tree.rotation.y = i * 1.3;
      tree.castShadow = tree.receiveShadow = true;
      tree.updateMatrixWorld();
      this.trees.push(tree);
      scene.add(tree);
    });

    // Backdrop pines, placed by a fixed sequence so the view never changes.
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots: Matrix4[] = [];
    const add = (x: number, z: number, s: number) =>
      !this.inPlay(x, z) &&
      spots.push(new Matrix4().compose(new Vector3(x, this.height(x, z) - 0.25, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd() * 6), new Vector3(s, s, s)));
    for (const stop of route.stops) {
      for (let i = 0; i < 80; i++) {
        const forward = 27 + rnd() * 28;
        const { x, z } = ahead(stop, (rnd() - 0.5) * (30 + forward * 1.2), forward);
        add(x, z, 0.75 + rnd() * 0.6);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const forward = 9 + i * 3.4;
          const { x, z } = ahead(stop, side * (6.5 + forward * 0.68 + rnd() * 3), forward);
          add(x, z, 1 + rnd() * 0.3);
        }
      }
    }
    const forest = new InstancedMesh(geometry, material, spots.length);
    spots.forEach((m, i) => forest.setMatrixAt(i, m));
    scene.add(forest);

    const mounds = new Group();
    // The two tracks mirror each other, so the same snow drifts fit both.
    for (const [x, z, s] of [[-4.5, -1.5, 1.1], [4.2, -3.2, 0.8], [-9, -4, 1.3], [2.4, -14.5, 0.9], [9.5, -4.5, 1], [24.5, 3.8, 1], [21, -4.6, 0.8], [30.5, 22.5, 0.9], [36.5, 14.5, 1.1]]) {
      const m = new Mesh(new IcosahedronGeometry(s, 1), flat(look.snow));
      m.position.set(x * route.region.bend, -0.12 * s, z);
      m.scale.set(1.7, 0.34, 1);
      m.receiveShadow = true;
      mounds.add(m);
    }
    scene.add(mounds);

    route.stops.forEach((stop, i) => {
      for (const [right, forward] of route.region.lanterns[i]) {
        const light = new StreetLight(stop, right, forward);
        const lantern = new Lantern(light);
        this.lights.push(light);
        this.lanterns.push(lantern);
        scene.add(lantern.root);
      }
      for (const [right, forward] of route.region.signs[i]) {
        const { x, z } = ahead(stop, right, forward);
        const sign = new Signpost(stop.yaw - right * 0.08, NAMES[i % NAMES.length]);
        sign.root.position.set(x, 0, z);
        this.signs.push(sign);
        scene.add(sign.root);
      }
    });

    const flakes = new Float32Array(FLAKES * 3);
    for (let i = 0; i < FLAKES; i++) flakes.set([(rnd() - 0.5) * 34, rnd() * 13, -3 - rnd() * 26], i * 3);
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(flakes, 3));
    this.flakes = new Points(g, new PointsMaterial({ color: look.snow, size: 0.07 }));
    this.flakes.frustumCulled = false;
    scene.add(this.flakes);
  }

  /** Whether the names on the signposts can still be read. */
  set oldNames(on: boolean) {
    for (const s of this.signs) s.readable = on;
  }

  /** Shows this region and hides the others, which stay ready. */
  show(others: Environment[]) {
    for (const o of others) o.root.visible = o === this;
    this.world.background = new Color(this.look.sky);
    this.world.fog = new Fog(this.look.sky, ...this.look.fog);
  }

  /** True where a backdrop tree would get in the way of play. */
  private inPlay(x: number, z: number) {
    const atStop = this.route.stops.some((s) => {
      const dx = x - s.x;
      const dz = z - s.z;
      const right = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
      const forward = -dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw);
      return forward > -5 && forward < 25 && Math.abs(right) < 4.5 + Math.max(0, forward) * 0.6;
    });
    return atStop || this.glimpses.some((g) => distanceToLine(x, z, g.x, g.z, g.rx, g.rz) < 3.2);
  }

  /** Flat wherever the sledge and elves go, gently rolling beyond. */
  private height(x: number, z: number) {
    let gap = Infinity;
    for (const s of this.route.stops) {
      const c = ahead(s, 0, 10);
      gap = Math.min(gap, Math.hypot(x - c.x, z - c.z) - 15);
    }
    for (const g of this.glimpses) gap = Math.min(gap, distanceToLine(x, z, g.x, g.z, g.rx, g.rz) - 4);
    return Math.min(1, Math.max(0, gap / 10)) * (0.9 + Math.sin(x * 0.35) * 0.6 + Math.cos(z * 0.4 + x * 0.1) * 0.6);
  }

  /** Rocks the tree a parcel landed on. */
  hitTree(at: Vector3) {
    let best = 0;
    this.covers.forEach((c, i) => {
      const b = this.covers[best];
      if (Math.hypot(c.x - at.x, c.z - at.z) < Math.hypot(b.x - at.x, b.z - at.z)) best = i;
    });
    this.shake[best] = 1;
  }

  update(dt: number, time: number, pose: Pose) {
    // Moonlight and snowfall travel with the sledge.
    const c = ahead(pose, 0, 15);
    this.moon.target.position.set(c.x, 0, c.z);
    this.moon.position.set(c.x, 0, c.z).add(LIGHT);
    this.flakes.position.set(pose.x, 0, pose.z);
    this.flakes.rotation.y = pose.yaw;
    const p = this.flakes.geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - dt * (0.7 + (i % 5) * 0.13);
      p.setY(i, y < 0 ? 13 : y);
      p.setX(i, p.getX(i) + Math.sin(time * 0.8 + i) * dt * 0.25);
    }
    p.needsUpdate = true;
    for (const l of this.lanterns) l.update(time);
    this.trees.forEach((t, i) => {
      this.shake[i] = Math.max(0, this.shake[i] - dt * 2.5);
      // Too small to uncover anyone hiding behind it.
      t.rotation.z = Math.sin(time * 38) * 0.018 * this.shake[i];
    });
  }
}
