import { Color, Group, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion, Euler, Scene, Vector3, DoubleSide, IcosahedronGeometry } from 'three';
import { CONFIG } from '../game/config';
import { COLORS } from '../scene/palette';
import { createParcel } from './Cannon';

type Bit = { p: Vector3; v: Vector3; r: Euler; spin: Vector3; life: number; max: number; size: number; drag: number; fall: number };
type Flight = { group: Group; from: Vector3; to: Vector3; t: number; time: number; arc: number; land: () => void; drift: boolean; /** Its size at the start; it is full size a quarter of the way on. */ size: number; full: number };

/** A fixed-size pool of small tumbling pieces. */
class Pool {
  readonly mesh: InstancedMesh;
  private bits: Bit[] = [];
  private next = 0;
  private m = new Matrix4();
  private q = new Quaternion();
  private s = new Vector3();

  constructor(geometry: PlaneGeometry | IcosahedronGeometry, private size: number, glow = '#000000') {
    this.mesh = new InstancedMesh(geometry, new MeshLambertMaterial({ side: DoubleSide, flatShading: true, emissive: glow }), size);
    this.mesh.frustumCulled = false;
    const zero = new Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < size; i++) {
      this.mesh.setMatrixAt(i, zero);
      this.mesh.setColorAt(i, new Color('white'));
      this.bits.push({ p: new Vector3(), v: new Vector3(), r: new Euler(), spin: new Vector3(), life: 0, max: 1, size: 0, drag: 0, fall: 0 });
    }
  }

  emit(at: Vector3, speed: number, up: number, color: string, size: number, life: number, drag: number, fall: number) {
    const i = this.next;
    this.next = (i + 1) % this.size;
    const b = this.bits[i];
    b.p.copy(at);
    b.v.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
    b.v.y += up;
    b.r.set(Math.random() * 6, Math.random() * 6, 0);
    b.spin.set(Math.random() * 10 - 5, Math.random() * 10 - 5, 0);
    Object.assign(b, { life, max: life, size, drag, fall });
    this.mesh.setColorAt(i, new Color(color));
    this.mesh.instanceColor!.needsUpdate = true;
  }

  update(dt: number, wind: number) {
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      b.life -= dt;
      b.v.multiplyScalar(Math.exp(-b.drag * dt));
      b.v.y -= b.fall * dt;
      b.p.addScaledVector(b.v, dt);
      b.p.x += wind * dt;
      if (b.p.y < 0.03) {
        b.p.y = 0.03;
        b.v.set(0, 0, 0);
      }
      b.r.x += b.spin.x * dt;
      b.r.y += b.spin.y * dt;
      const s = b.size * Math.min(1, Math.max(0, b.life / b.max) * 3);
      this.mesh.setMatrixAt(i, this.m.compose(b.p, this.q.setFromEuler(b.r), this.s.setScalar(s)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const CONFETTI = [COLORS.yellow, COLORS.teal, COLORS.magenta, COLORS.blue, COLORS.cream];

export class Effects {
  private paper = new Pool(new PlaneGeometry(0.16, 0.1), 260);
  /** Labels shaken out of a tree. Larger, so a shower of them hides whoever runs through it. */
  private leaves = new Pool(new PlaneGeometry(0.34, 0.46), 260, '#6B6A60');
  private puffs = new Pool(new IcosahedronGeometry(1, 0), 120);
  private flights: Flight[] = [];
  private spare: Group[] = [];
  /** Units per second at which the scenery goes by, when the road moves and the sledge does not. */
  wind = 0;

  constructor(private scene: Scene) {
    scene.add(this.paper.mesh, this.leaves.mesh, this.puffs.mesh);
  }

  /** Sends a parcel through the air. `land` runs when it arrives, never before. With `drift` it is aimed at passing scenery. */
  /** `size` is that of the cannon it comes out of. */
  launch(from: Vector3, to: Vector3, size: number, land: () => void, drift = false, special?: Group) {
    const group = special ?? this.spare.pop() ?? createParcel(1.7);
    this.fly(group, from, to, from.distanceTo(to) / CONFIG.cannon.parcelSpeed, 0.35, () => {
      if (!special) this.spare.push(group);
      land();
    }, drift, size);
    for (let i = 0; i < 6; i++) this.puffs.emit(from, 1.4, 0.4, COLORS.snow, 0.05, 0.5, 4, -0.5);
  }

  fly(group: Group, from: Vector3, to: Vector3, time: number, arc: number, land: () => void, drift = false, size = 1) {
    this.scene.add(group);
    this.flights.push({ group, from: from.clone(), to: to.clone(), t: 0, time, arc, land, drift, size, full: group.userData.full ??= group.scale.x });
  }

  confetti(at: Vector3) {
    for (let i = 0; i < 46; i++) this.paper.emit(at, 5, 3.2, CONFETTI[i % CONFETTI.length], 1 + Math.random() * 0.7, 2.2, 2.4, 5);
  }

  wrapping(at: Vector3) {
    for (let i = 0; i < 16; i++) this.paper.emit(at, 2.6, 2.4, i % 4 ? COLORS.parcel : COLORS.label, 1.5 + Math.random(), 2.6, 2, 5);
  }

  /** Blank labels pour out of the boss's pockets. */
  labels(at: Vector3) {
    for (let i = 0; i < 70; i++) this.paper.emit(at, 4.2, 2.6, i % 5 ? COLORS.label : COLORS.cream, 1.6 + Math.random() * 0.8, 4.5, 2, 5);
  }

  /** One more label comes down, somewhere within `width` to either side of a tree. */
  shed(at: Vector3, right: { x: number; z: number }, width: number) {
    const aside = (Math.random() * 2 - 1) * width;
    // Low branches reach out furthest.
    const y = 4.4 - 1.5 * Math.abs(aside / width) + Math.random() * 1.2;
    this.leaves.emit(new Vector3(at.x + right.x * aside, y, at.z + right.z * aside), 1.6, -1.5, Math.random() < 0.8 ? COLORS.label : COLORS.cream, 1, 2.1, 2.2, 6.5);
  }

  snow(at: Vector3, amount = 12, color = COLORS.snow) {
    for (let i = 0; i < amount; i++) this.puffs.emit(at, 2.2, 1.2, color, 0.08 + Math.random() * 0.12, 0.9, 1.5, 7);
  }

  /** A little snow trickling down from the branches. */
  sprinkle(at: Vector3) {
    const p = at.clone().add(new Vector3((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 0.6));
    this.puffs.emit(p, 0.3, 0, COLORS.snow, 0.06 + Math.random() * 0.08, 1.1, 0.6, 6);
  }

  /** A parcel is still on its way. */
  get busy() {
    return this.flights.length > 0;
  }

  clear() {
    for (const f of this.flights) this.scene.remove(f.group);
    this.flights = [];
  }

  update(dt: number) {
    const landed: Flight[] = [];
    this.flights = this.flights.filter((f) => {
      f.t += dt;
      if (f.drift) f.to.x += this.wind * dt;
      const k = Math.min(1, f.t / f.time);
      f.group.position.lerpVectors(f.from, f.to, k);
      f.group.position.y += Math.sin(k * Math.PI) * f.arc;
      if (f.size < 1) f.group.scale.setScalar(f.full * (f.size + (1 - f.size) * Math.min(1, k * 4)));
      f.group.rotation.set(k * 7, k * 4, 0);
      if (k < 1) return true;
      landed.push(f);
      return false;
    });
    for (const f of landed) {
      this.scene.remove(f.group);
      f.land();
    }
    this.paper.update(dt, this.wind);
    this.leaves.update(dt, this.wind);
    this.puffs.update(dt, this.wind);
  }
}
