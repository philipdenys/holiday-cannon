import {
  BufferAttribute, Color, Fog, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, PointLight, Quaternion, Scene, Vector3,
} from 'three';
import { Belt, Building, clearOfHatches, createBridge, createHall, createHeapGeometry, createLoudspeakers, createMailboxRow, createVillage } from '../entities/Buildings';
import { hang, Labels } from '../entities/Labels';
import { createCrates } from '../entities/Crates';
import { CONFIG } from '../game/config';
import { createTreeGeometry } from '../entities/tree';
import { ahead, type Perch, type Pose, type Route } from '../game/route';
import { StreetLight } from '../game/StreetLight';
import { Lantern, NAMES, Signpost } from '../entities/Street';
import { flat } from './materials';
import { COLORS, LOOKS } from './palette';
import { Aurora } from './Aurora';
import { Dawn } from './Dawn';
import { Weather } from './Weather';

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
  readonly root = new Group();
  private row: Mesh | null = null;
  /** Planks of the rope bridges. */
  private bridges: Mesh[] = [];
  private belts: Belt[] = [];
  private dawn: Dawn | null = null;
  /** Cottages and hollow pines, where the Clearing has plain pines. */
  private buildings: { building: Building; perches: Perch[] }[] = [];
  /** Stacks of crates, out of the way in waves that do not use them. */
  private stacks: Mesh[] = [];
  private covers: { x: number; z: number }[];
  private glimpses: Glimpse[];
  readonly lights: StreetLight[] = [];
  private lanterns: Lantern[] = [];
  private signs: Signpost[] = [];
  /** What a swinging lantern lights up when the power is out. Always there, since adding a light later makes the game stutter. */
  private beam: PointLight | null = null;
  private shake: number[];
  private weather: Weather;
  private aurora: Aurora | null = null;
  /** Stolen labels, one bunch per cover tree. */
  private labels: Labels[] = [];
  readonly look;

  constructor(private world: Scene, private route: Route, private region: number) {
    const look = (this.look = LOOKS[region]);
    const scene = this.root;
    this.covers = route.stops.flatMap((s) => s.trees);
    this.shake = this.covers.map(() => 0);
    this.glimpses = glimpses(route);
    world.add(this.root);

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
    route.stops.forEach((stop, s) =>
      stop.trees.forEach((at, i) => {
        const kind = stop.buildings?.[i];
        if (!kind) {
          const tree = new Mesh(geometry, material);
          tree.position.set(at.x, 0, at.z);
          tree.rotation.y = this.trees.length * 1.3;
          tree.castShadow = tree.receiveShadow = true;
          tree.updateMatrixWorld();
          this.trees.push(tree);
          scene.add(tree);
          return;
        }
        const building = new Building(kind, look, NAMES[s][i]);
        building.mesh.position.set(at.x, 0, at.z);
        building.mesh.rotation.y = Math.atan2(stop.x - at.x, stop.z - at.z);
        building.mesh.updateMatrixWorld();
        this.buildings.push({ building, perches: stop.perches![i] });
        this.trees.push(building.mesh);
        scene.add(building.mesh);
      }),
    );

    for (const stop of route.stops) {
      stop.crates?.forEach((c) => {
        if (!c) return;
        const stack = createCrates(look.snow);
        stack.position.set(c.x, 0, c.z);
        stack.rotation.y = Math.atan2(stop.x - c.x, stop.z - c.z);
        stack.updateMatrixWorld();
        this.stacks.push(stack);
        scene.add(stack);
      });
    }
    for (const ends of route.stops.flatMap((s) => s.bridges ?? [])) {
      const { planks, ropes } = createBridge(ends);
      this.bridges.push(planks);
      scene.add(planks, ropes);
    }
    for (const ends of route.stops.flatMap((s) => s.belts ?? [])) {
      const belt = new Belt(ends);
      this.belts.push(belt);
      scene.add(belt.root);
    }
    this.crates = false;

    // Backdrop pines, placed by a fixed sequence so the view never changes.
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spots: Matrix4[] = [];
    const heaps: Matrix4[] = [];
    const add = (x: number, z: number, s: number, stop: { x: number; z: number }) => {
      if (this.inPlay(x, z) || this.beforeVillage(x, z)) return;
      // In the depot yard most of what stands about is mail, turned towards whoever passes.
      if (route.region.yard && rnd() < 0.55) {
        const turn = Math.atan2(stop.x - x, stop.z - z) + (rnd() - 0.5) * 0.5;
        const size = s * (0.9 + rnd() * 0.5);
        heaps.push(new Matrix4().compose(new Vector3(x, this.height(x, z) - 0.1, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn), new Vector3(size, size, size)));
        return;
      }
      spots.push(new Matrix4().compose(new Vector3(x, this.height(x, z) - 0.25, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd() * 6), new Vector3(s, s, s)));
    };
    for (const stop of route.stops) {
      for (let i = 0; i < 80; i++) {
        const forward = 27 + rnd() * 28;
        const { x, z } = ahead(stop, (rnd() - 0.5) * (30 + forward * 1.2), forward);
        add(x, z, 0.75 + rnd() * 0.6, stop);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const forward = 9 + i * 3.4;
          const { x, z } = ahead(stop, side * (6.5 + forward * 0.68 + rnd() * 3), forward);
          add(x, z, 1 + rnd() * 0.3, stop);
        }
      }
    }
    const forest = new InstancedMesh(geometry, material, spots.length);
    spots.forEach((m, i) => forest.setMatrixAt(i, m));
    scene.add(forest);
    if (route.region.yard) {
      const mail = new InstancedMesh(createHeapGeometry(look.snow), material, heaps.length);
      heaps.forEach((m, i) => mail.setMatrixAt(i, m));
      scene.add(mail);
      // The depot closes the yard in on every side.
      route.stops.forEach((stop, i) => {
        const at = ahead(stop, [9, -10, 7][i], 46);
        const hall = createHall(look.snow);
        hall.position.set(at.x, 0, at.z);
        hall.rotation.y = stop.yaw + [-0.2, 0.2, -0.15][i];
        scene.add(hall);
        // Hobb's loudspeakers, high above the walls.
        const post = ahead(stop, [3.2, -3.1, 3][i], 21);
        const speakers = createLoudspeakers(look.snow);
        speakers.position.set(post.x, 0, post.z);
        speakers.rotation.y = stop.yaw;
        this.speakers.push(speakers);
        scene.add(speakers);
      });
    }

    const mounds = new Group();
    // The two tracks mirror each other, so the same snow drifts fit both.
    for (const [x, z, s] of [[-4.5, -1.5, 1.1], [4.2, -3.2, 0.8], [-9, -4, 1.3], [2.4, -14.5, 0.9], [9.5, -4.5, 1], [24.5, 3.8, 1], [21, -4.6, 0.8], [30.5, 22.5, 0.9], [36.5, 14.5, 1.1]]) {
      const m = new Mesh(new IcosahedronGeometry(s, 1), flat(look.snow));
      m.position.set(x * route.region.bend, route.lift(x * route.region.bend, z) - 0.12 * s, z);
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
        const sign = new Signpost(stop.yaw - right * (forward > 12 ? 0.03 : 0.08), NAMES[i % NAMES.length]);
        // Further away it is made larger, to stay readable.
        sign.root.scale.setScalar(Math.max(1, forward / 11));
        sign.root.position.set(x, 0, z);
        this.signs.push(sign);
        scene.add(sign.root);
      }
    });

    if (this.village) {
      const homes = createVillage(look.snow);
      homes.position.set(this.village.x, this.height(this.village.x, this.village.z) - 0.2, this.village.z);
      homes.rotation.y = this.village.yaw;
      scene.add(homes);
    }

    if (this.lights.length) {
      this.beam = new PointLight(COLORS.lantern, 0, 16, 1);
      scene.add(this.beam);
    }
    this.weather = new Weather(look, rnd);
    scene.add(this.weather.root);
    if (look.aurora) {
      this.aurora = new Aurora(look.aurora);
      scene.add(this.aurora.root);
    }
    if (look.dawn) {
      this.dawn = new Dawn(look.dawn, look.gold);
      scene.add(this.dawn.root);
    }
    if (route.region.labels) {
      this.row = createMailboxRow(route.stops[1], look.snow);
      scene.add(this.row);
      const { wide, tall } = CONFIG.buildings.hollow;
      const kinds = route.stops.flatMap((s) => s.buildings ?? []);
      this.trees.forEach((tree, i) => {
        const labels = new Labels(hang(rnd, 13, clearOfHatches(kinds[i]!)));
        labels.mesh.scale.set(wide, tall, wide);
        this.labels.push(labels);
        tree.add(labels.mesh);
      });
      scene.add(Labels.onForest(spots, rnd, 1.5));
    }
  }

  set crates(on: boolean) {
    for (const s of this.stacks) s.visible = on;
  }

  /** Empties the first stop, to make room for something bigger. */
  private bare = false;
  private speakers: Mesh[] = [];
  set cleared(on: boolean) {
    this.bare = on;
    const { trees, belts } = this.route.stops[0];
    this.trees.forEach((t, i) => (t.visible = !on || i >= trees.length));
    if (this.speakers[0]) this.speakers[0].visible = !on;
    this.belts.forEach((b, i) => (b.root.visible = !on || i >= (belts?.length ?? 0)));
  }

  /** Everything that stops a parcel. */
  get blocks() {
    const { trees, belts } = this.route.stops[0];
    return [...this.trees.slice(this.bare ? trees.length : 0), ...this.bridges, ...this.belts.slice(this.bare ? belts?.length : 0).map((b) => b.deck), ...(this.stacks[0]?.visible ? this.stacks : [])];
  }

  /** Eleven empty mailboxes at the second stop. */
  set mailboxes(on: boolean) {
    if (this.row) this.row.visible = on;
  }

  /** The sun comes up, from 0 to 1. Only over the depot. */
  set sunrise(k: number) {
    if (!this.dawn || !this.look.gold) return;
    this.dawn.warm(k);
    this.weather.warm(k);
    const horizon = new Color(this.look.sky).lerp(new Color(this.look.gold[0]), k);
    (this.world.background as Color).copy(horizon);
    this.world.fog!.color.copy(horizon);
  }

  /** The power is out. */
  set dark(on: boolean) {
    const { sky, brightness, glow } = CONFIG.dark;
    this.weather.brightness = on ? brightness : 1;
    for (const l of this.lanterns) l.dark = on;
    this.strength = on ? glow : 0;
    if (!on) return;
    (this.world.background as Color).set(sky);
    this.world.fog!.color.set(sky);
  }
  private strength = 0;

  private swing() {
    if (!this.beam) return;
    const light = this.lights.find((l) => l.reach > 0 && l.target);
    this.beam.intensity = light ? light.reach * this.strength : 0;
    if (!light) return;
    // Between the hiding place and the sledge, so it falls on the front of whatever stands there.
    const { x, z } = light.target!;
    this.beam.position.set(x + (light.stop.x - x) * 0.22, 2.6, z + (light.stop.z - z) * 0.22);
  }

  set snowing(on: boolean) {
    this.weather.snowing = on;
  }

  /** Whether the names on the signposts can still be read. */
  set oldNames(on: boolean) {
    for (const s of this.signs) s.readable = on;
    for (const { building } of this.buildings) building.readable = on;
  }

  /** Shows this region and hides the others, which stay ready. */
  show(others: { root: Group }[]) {
    for (const o of others) o.root.visible = o === this;
    this.world.background = new Color(this.look.sky);
    this.world.fog = new Fog(this.look.sky, ...this.look.fog);
    this.sunrise = 0;
  }

  /** Where the lights of the next region are. */
  private get village() {
    const { village } = this.route.region;
    if (!village) return null;
    const stop = this.route.stops[village.stop];
    return { ...ahead(stop, ...village.at), yaw: stop.yaw, stop };
  }

  /** True where a backdrop tree would hide those lights. */
  private beforeVillage(x: number, z: number) {
    const v = this.village;
    return !!v && distanceToLine(x, z, v.x, v.z, v.stop.x, v.stop.z) < 1 + 0.12 * Math.hypot(x - v.stop.x, z - v.stop.z);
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

  /** Flat wherever elves go and gently rolling beyond, with a rise or a dip under the sledge. */
  private height(x: number, z: number) {
    let gap = Infinity;
    for (const s of this.route.stops) {
      const c = ahead(s, 0, 10);
      gap = Math.min(gap, Math.hypot(x - c.x, z - c.z) - 15);
    }
    // The barn stands behind the first stop of Lantern Row.
    if (this.region === CONFIG.barn.wave.region) gap = Math.min(gap, distanceToLine(x, z, 0, 6, 0, 50) - 12);
    for (const g of this.glimpses) gap = Math.min(gap, distanceToLine(x, z, g.x, g.z, g.rx, g.rz) - 4);
    return this.route.lift(x, z) + Math.min(1, Math.max(0, gap / 10)) * (0.9 + Math.sin(x * 0.35) * 0.6 + Math.cos(z * 0.4 + x * 0.1) * 0.6);
  }

  /** Opens the doors and shutters someone is about to use, and closes the others. */
  open(dt: number, stirring: (Perch | undefined)[]) {
    for (const { building, perches } of this.buildings) building.update(dt, stirring, perches);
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
    this.weather.update(dt, time, pose, ahead(pose, 0, 15));
    for (const l of this.lanterns) l.update(time);
    this.swing();
    this.aurora?.update(time, pose);
    this.dawn?.update(pose);
    for (const b of this.belts) b.update(time);
    // Only the trees at this stop are close enough to see the paper move.
    this.labels.forEach((l, i) => {
      if (Math.floor(i / 3) === pose.stop) l.flutter(time, this.shake[i]);
    });
    this.trees.forEach((t, i) => {
      this.shake[i] = Math.max(0, this.shake[i] - dt * 2.5);
      // Too small to uncover anyone hiding behind it.
      t.rotation.z = Math.sin(time * 38) * 0.018 * this.shake[i];
    });
  }
}
