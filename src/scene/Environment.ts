import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, Vector3,
} from 'three';
import { createTreeGeometry } from '../entities/tree';
import { CONFIG } from '../game/config';
import { flat } from './materials';
import { COLORS } from './palette';

const FLAKES = 380;

/** The Clearing: snow, three cover pines, a backdrop forest and snowfall. */
export class Environment {
  readonly trees: Mesh[] = [];
  private flakes: Points;
  private shake = CONFIG.covers.map(() => 0);

  constructor(scene: Scene) {
    scene.background = new Color(COLORS.sky);
    scene.fog = new Fog(COLORS.sky, 18, 62);

    scene.add(new HemisphereLight('#C9D8F5', '#8E9CC0', 1.9));
    const moon = new DirectionalLight('#FFF1DC', 2.1);
    moon.position.set(-9, 13, 8);
    moon.target.position.set(0, 0, -9);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.03;
    Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45 });
    scene.add(moon, moon.target);

    // Flat near the action, gently rolling behind it.
    const ground = new PlaneGeometry(130, 90, 44, 30).rotateX(-Math.PI / 2).translate(0, 0, -30);
    const pos = ground.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const far = Math.min(1, Math.max(0, Math.max((-z - 17) / 10, (Math.abs(x) - 13) / 8)));
      pos.setY(i, far * (0.9 + Math.sin(x * 0.35) * 0.6 + Math.cos(z * 0.4 + x * 0.1) * 0.6));
    }
    ground.computeVertexNormals();
    const snow = new Mesh(ground, flat(COLORS.snow));
    snow.receiveShadow = true;
    scene.add(snow);

    const geometry = createTreeGeometry();
    const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    CONFIG.covers.forEach((c, i) => {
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
      spots.push(new Matrix4().compose(new Vector3(x, -0.1, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd() * 6), new Vector3(s, s, s)));
    for (let i = 0; i < 90; i++) {
      const z = -21 - rnd() * 30;
      add((rnd() - 0.5) * (46 - z * 1.1), z, 0.75 + rnd() * 0.6);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) add(s * (12.5 + rnd() * 5), -3 - i * 3.4, 1 + rnd() * 0.3);
    const forest = new InstancedMesh(geometry, material, spots.length);
    spots.forEach((m, i) => forest.setMatrixAt(i, m));
    scene.add(forest);

    const mounds = new Group();
    for (const [x, z, s] of [[-4.5, -1.5, 1.1], [4.2, -3.2, 0.8], [-9, -4, 1.3], [2.4, -14.5, 0.9], [9.5, -4.5, 1]]) {
      const m = new Mesh(new IcosahedronGeometry(s, 1), flat(COLORS.snow));
      m.position.set(x, -0.12 * s, z);
      m.scale.set(1.7, 0.34, 1);
      m.receiveShadow = true;
      mounds.add(m);
    }
    scene.add(mounds);

    const flakes = new Float32Array(FLAKES * 3);
    for (let i = 0; i < FLAKES; i++) flakes.set([(rnd() - 0.5) * 34, rnd() * 13, 3 - rnd() * 26], i * 3);
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(flakes, 3));
    this.flakes = new Points(g, new PointsMaterial({ color: COLORS.snow, size: 0.07 }));
    this.flakes.frustumCulled = false;
    scene.add(this.flakes);
  }

  /** Rocks the tree a parcel landed on. */
  hitTree(at: Vector3) {
    let best = 0;
    CONFIG.covers.forEach((c, i) => {
      const b = CONFIG.covers[best];
      if (Math.hypot(c.x - at.x, c.z - at.z) < Math.hypot(b.x - at.x, b.z - at.z)) best = i;
    });
    this.shake[best] = 1;
  }

  update(dt: number, time: number) {
    const p = this.flakes.geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - dt * (0.7 + (i % 5) * 0.13);
      p.setY(i, y < 0 ? 13 : y);
      p.setX(i, p.getX(i) + Math.sin(time * 0.8 + i) * dt * 0.25);
    }
    p.needsUpdate = true;
    this.trees.forEach((t, i) => {
      this.shake[i] = Math.max(0, this.shake[i] - dt * 2.5);
      // Too small to uncover anyone hiding behind it.
      t.rotation.z = Math.sin(time * 38) * 0.018 * this.shake[i];
    });
  }
}
