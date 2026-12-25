import { CanvasTexture, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { MOVES, type Scene } from '../game/Ending';
import { COLORS } from '../scene/palette';
import { drawStamp } from './TwistLabel';

/** Paper with something written on it. Lies flat, its top edge away from the reader. */
export function createPaper(width: number, [w, h]: [number, number], glow = '#6d6d66') {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(width, (width * h) / w).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map, emissiveMap: map, emissive: glow }));
  const g = canvas.getContext('2d')!;
  const draw = (paint: (g: CanvasRenderingContext2D) => void) => {
    g.save();
    paint(g);
    g.restore();
    map.needsUpdate = true;
  };
  return { mesh, draw, dispose: () => (map.dispose(), mesh.geometry.dispose()) };
}

const hand = (px: number) => `${px}px 'Patrick Hand', cursive`;

/** The label of the last two parcels: Hobb's, under his own stamp, and Tove's, under eleven old addresses. */
export class EndingLabel {
  private paper = createPaper(0.56, [1024, 700]);
  readonly mesh = this.paper.mesh;
  private drawn = -1;

  constructor(private kind: 'hobb' | 'tove') {}

  update(scene: Scene) {
    const { letters } = scene;
    if (letters === this.drawn) return;
    this.drawn = letters;
    this.paper.draw((g) => {
      g.fillStyle = COLORS.label;
      g.fillRect(0, 0, 1024, 700);
      g.strokeStyle = COLORS.parcel;
      g.lineWidth = 8;
      g.strokeRect(26, 26, 972, 648);
      if (this.kind === 'tove') this.moves(g);
      let left = letters;
      const [x, ys, sizes] = this.kind === 'hobb' ? [84, [230, 380], [126, 104]] : [84, [545, 635], [98, 74]];
      g.fillStyle = COLORS.navy;
      scene.script.ink!.lines.forEach((line, i) => {
        g.font = hand(sizes[i]);
        g.fillText(line.slice(0, Math.max(0, left)), x, ys[i]);
        left -= line.length;
      });
      if (this.kind === 'hobb') drawStamp(g, 1, [740, 510]);
    });
  }

  /** Everyone who forwarded it wrote in a hand of their own. */
  private moves(g: CanvasRenderingContext2D) {
    const inks = ['#4B5570', '#6B5140', '#3F6B62', '#5A5F69'];
    MOVES.forEach((move, i) => {
      const [x, y] = [84 + (i % 2) * 450 + ((i * 37) % 23), 96 + Math.floor(i / 2) * 68];
      g.save();
      g.translate(x, y);
      g.rotate((((i * 7) % 5) - 2) * 0.012);
      g.fillStyle = g.strokeStyle = inks[i % 4];
      g.font = `${i % 3 === 1 ? 'italic ' : i % 3 === 2 ? '700 ' : ''}${44 + ((i * 5) % 4) * 3}px ${i % 4 === 3 ? 'Inter, sans-serif' : "'Patrick Hand', cursive"}`;
      g.fillText(move, 0, 0, 390);
      const width = Math.min(390, g.measureText(move).width);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-10, -12);
      g.lineTo(width + 12, -20 + ((i * 3) % 4) * 4);
      g.stroke();
      g.restore();
    });
  }

  dispose() {
    this.paper.dispose();
  }
}
