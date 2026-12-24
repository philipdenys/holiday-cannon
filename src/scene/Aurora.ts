import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';

const STEPS = 72;
const RADIUS = 78;

/** Curtains of light around the whole sky: flat bands in a few strengths, no gradient. */
export class Aurora {
  readonly root = new Group();
  private bands: { mesh: Mesh<BufferGeometry, MeshBasicMaterial>; low: number; high: number; phase: number }[] = [];

  constructor(colors: string[]) {
    const index: number[] = [];
    for (let i = 0; i < STEPS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    colors.forEach((color, c) => {
      // Each curtain is brightest near its lower edge.
      for (const [low, high, opacity] of [[0, 3, 0.42], [3, 8, 0.24], [8, 15, 0.11]]) {
        const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array((STEPS + 1) * 6), 3));
        g.setIndex(index);
        const mesh = new Mesh(g, new MeshBasicMaterial({ color, transparent: true, opacity, side: DoubleSide, depthWrite: false, fog: false }));
        mesh.frustumCulled = false;
        mesh.renderOrder = -2 + c * 0.1;
        this.bands.push({ mesh, low: 17 + c * 7 + low, high: 17 + c * 7 + high, phase: c * 2.3 });
        this.root.add(mesh);
      }
    });
    this.update(0, { x: 0, z: 0 });
  }

  update(time: number, eye: { x: number; z: number }) {
    this.root.position.set(eye.x, 0, eye.z);
    for (const { mesh, low, high, phase } of this.bands) {
      const p = mesh.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i <= STEPS; i++) {
        // Whole waves around the circle, so the ends meet.
        const a = (i / STEPS) * Math.PI * 2;
        const r = RADIUS + Math.sin(a * 9 + time * 0.12 + phase) * 5;
        const lift = Math.sin(a * 4 - time * 0.09 + phase) * 4 + Math.sin(a * 13 + time * 0.2 + phase) * 1.4;
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        p.setXYZ(i * 2, x, low + lift, z);
        p.setXYZ(i * 2 + 1, x, high + lift, z);
      }
      p.needsUpdate = true;
    }
  }
}
