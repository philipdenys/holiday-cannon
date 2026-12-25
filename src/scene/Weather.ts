import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, HemisphereLight, Points, PointsMaterial, Vector3 } from 'three';
import type { RegionLook } from './palette';

const FLAKES = 380;
const LIGHT = new Vector3(-9, 13, 8);

/** Moonlight and snowfall. Both stay around the point the player looks at. */
export class Weather {
  readonly root = new Group();
  private moon: DirectionalLight;
  private flakes: Points<BufferGeometry, PointsMaterial>;
  private air: HemisphereLight;

  constructor(private look: RegionLook, random: () => number) {
    this.moon = new DirectionalLight(look.moon, look.moonlight);
    const { moon } = this;
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.03;
    Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 45 });
    const flakes = new Float32Array(FLAKES * 3);
    for (let i = 0; i < FLAKES; i++) flakes.set([(random() - 0.5) * 34, random() * 13, -3 - random() * 26], i * 3);
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(flakes, 3));
    this.flakes = new Points(g, new PointsMaterial({ color: look.snow, size: 0.07 }));
    this.flakes.frustumCulled = false;
    this.air = new HemisphereLight(look.above, look.below, look.ambient);
    this.root.add(this.air, moon, moon.target, this.flakes);
  }

  /** Moonlight turns into morning. */
  warm(k: number) {
    this.moon.color.set(this.look.moon).lerp(new Color('#FFDDA0'), k);
    this.moon.intensity = this.look.moonlight + 0.7 * k;
  }

  /** 1 is a normal night, 0 is pitch dark. */
  set brightness(k: number) {
    this.moon.intensity = this.look.moonlight * k;
    this.air.intensity = this.look.ambient * k;
    this.flakes.material.color.set(this.look.snow).multiplyScalar(k);
  }

  set snowing(on: boolean) {
    this.flakes.visible = on;
  }

  /** `wind` blows the flakes sideways, in units per second. */
  update(dt: number, time: number, eye: { x: number; z: number; yaw: number }, centre: { x: number; z: number }, wind = 0) {
    this.moon.target.position.set(centre.x, 0, centre.z);
    this.moon.position.set(centre.x, 0, centre.z).add(LIGHT);
    this.flakes.position.set(eye.x, 0, eye.z);
    this.flakes.rotation.y = eye.yaw;
    const p = this.flakes.geometry.attributes.position as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - dt * (0.7 + (i % 5) * 0.13);
      p.setY(i, y < 0 ? 13 : y);
      const x = p.getX(i) + Math.sin(time * 0.8 + i) * dt * 0.25 + wind * dt;
      p.setX(i, x < -17 ? x + 34 : x);
    }
    p.needsUpdate = true;
  }
}
