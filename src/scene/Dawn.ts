import { BackSide, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';

const RADIUS = 76;
/** Degrees above the horizon where each band ends. The red stays high, behind no target. */
const EDGES = [4, 8, 13, 19, 26, 36, 91];

/** A sky in flat bands, from the colour of the horizon up. */
export class Dawn {
  readonly root: Mesh;
  private bands: number[] = [];
  private shown = 0;

  constructor(private colors: string[], private gold = colors) {
    const g = new SphereGeometry(RADIUS, 36, 60, 0, Math.PI * 2, 0, Math.PI / 2 + 0.2).toNonIndexed();
    const pos = g.attributes.position;
    const paint: number[] = [];
    for (let i = 0; i < pos.count; i += 3) {
      // Both halves of a facet share its highest and lowest corner, so the bands have straight edges.
      const ys = [0, 1, 2].map((k) => pos.getY(i + k));
      const y = (Math.max(...ys) + Math.min(...ys)) / 2;
      const up = (Math.asin(Math.min(1, y / RADIUS)) * 180) / Math.PI;
      const band = EDGES.findIndex((e) => up < e);
      this.bands.push(band);
      const { r, g: green, b } = new Color(colors[band]);
      for (let k = 0; k < 3; k++) paint.push(r, green, b);
    }
    g.setAttribute('color', new Float32BufferAttribute(paint, 3));
    this.root = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }));
    this.root.renderOrder = -3;
    this.root.frustumCulled = false;
  }

  /** 0: the red of the night's end. 1: gold. */
  warm(k: number) {
    if (k === this.shown) return;
    this.shown = k;
    const mixed = this.colors.map((c, i) => new Color(c).lerp(new Color(this.gold[i]), k));
    const paint = this.root.geometry.attributes.color;
    this.bands.forEach((band, i) => {
      const { r, g, b } = mixed[band];
      for (let n = 0; n < 3; n++) paint.setXYZ(i * 3 + n, r, g, b);
    });
    paint.needsUpdate = true;
  }

  update({ x, z }: { x: number; z: number }) {
    this.root.position.set(x, 0, z);
  }
}
