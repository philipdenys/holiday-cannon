import { CanvasTexture, DoubleSide, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { COLORS } from '../scene/palette';
import { TIERS } from './tree';

/** Hangs from its top edge. */
const paper = new PlaneGeometry(0.24, 0.34).translate(0, -0.17, 0);
const UP = new Vector3(0, 1, 0);
const SIDEWAYS = new Vector3(1, 0, 0);

type Hung = { at: Vector3; turn: number; phase: number };

let ink: MeshLambertMaterial | null = null;
/** A stolen label: a postmark, a name and an address, all too small to read from the sledge. */
function material() {
  if (ink) return ink;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [48, 68];
  const g = canvas.getContext('2d')!;
  g.fillStyle = COLORS.label;
  g.fillRect(0, 0, 48, 68);
  g.fillStyle = COLORS.navy;
  for (const [y, w] of [[28, 32], [40, 26], [51, 30]]) g.fillRect(8, y, w, 5);
  g.strokeStyle = COLORS.red;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(35, 14, 7, 0, Math.PI * 2);
  g.stroke();
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return (ink = new MeshLambertMaterial({ map, side: DoubleSide }));
}

/** Points all over a pine where a label can hang. */
export function hang(random: () => number, density: number, free: (at: Vector3) => boolean = () => true): Hung[] {
  return TIERS.flatMap(([y, h, r], tier) =>
    // Along the rim of each tier, and halfway up its slope.
    [0.02, 0.36].flatMap((k) => {
      if (tier === 0 && k < 0.1) return [];
      const around = r * (1 - k) * (k < 0.1 ? 1 : 1.13);
      const count = Math.round(around * density);
      return Array.from({ length: count }, (_, i) => {
        const a = ((i + random() * 0.7) / count) * Math.PI * 2;
        return { at: new Vector3(Math.sin(a) * around, y + h * k + (random() - 0.5) * 0.25, Math.cos(a) * around), turn: a + (random() - 0.5) * 0.5, phase: random() * 6 };
      });
    }),
  ).filter(({ at }) => free(at));
}

/** Many labels in one go. `lift` is how far the wind blows each one out. */
export class Labels {
  readonly mesh: InstancedMesh;
  private m = new Matrix4();
  private q = new Quaternion();
  private tilt = new Quaternion();
  private one = new Vector3(1, 1, 1);

  constructor(private hung: Hung[]) {
    this.mesh = new InstancedMesh(paper, material(), hung.length);
    this.mesh.frustumCulled = false;
    this.flutter(0, 0);
  }

  flutter(time: number, gust: number) {
    this.hung.forEach(({ at, turn, phase }, i) => {
      this.q.setFromAxisAngle(UP, turn);
      this.tilt.setFromAxisAngle(SIDEWAYS, -0.22 - Math.sin(time * 2.1 + phase) * 0.13 - gust * (0.5 + Math.sin(time * 23 + phase) * 0.5));
      this.mesh.setMatrixAt(i, this.m.compose(at, this.q.multiply(this.tilt), this.one));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** The same labels on many trees far away, which hang still. */
  static onForest(trees: Matrix4[], random: () => number, density: number) {
    const all: Matrix4[] = [];
    for (const tree of trees) {
      for (const { at, turn } of hang(random, density)) {
        all.push(new Matrix4().multiplyMatrices(tree, new Matrix4().compose(at, new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1.25, 1.25, 1.25))));
      }
    }
    const mesh = new InstancedMesh(paper, material(), all.length);
    mesh.frustumCulled = false;
    all.forEach((m, i) => mesh.setMatrixAt(i, m));
    return mesh;
  }
}
