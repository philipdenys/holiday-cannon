import { CanvasTexture, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { ADDRESS, type Twist } from '../game/Twist';
import { COLORS } from '../scene/palette';

const [W, H] = [1024, 700];

/** The label on Thimble's parcel: paper, a red smudge, and then a name. Lies flat, its top edge away from the reader. */
export class TwistLabel {
  readonly mesh: Mesh;
  private canvas = document.createElement('canvas');
  private map: CanvasTexture;
  private drawn = '';

  constructor() {
    [this.canvas.width, this.canvas.height] = [W, H];
    this.map = new CanvasTexture(this.canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.map.anisotropy = 8;
    // It carries some light of its own, so it can be read by the green of the night.
    const material = new MeshLambertMaterial({ map: this.map, emissiveMap: this.map, emissive: '#6d6d66' });
    this.mesh = new Mesh(new PlaneGeometry(0.38, (0.38 * H) / W).rotateX(-Math.PI / 2), material);
    this.draw(0, 0);
  }

  update({ letters, stamp }: Twist) {
    const now = `${letters}/${stamp.toFixed(2)}`;
    if (now === this.drawn) return;
    this.drawn = now;
    this.draw(letters, stamp);
  }

  dispose() {
    this.map.dispose();
  }

  private draw(letters: number, stamp: number) {
    const g = this.canvas.getContext('2d')!;
    g.fillStyle = COLORS.label;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = COLORS.parcel;
    g.lineWidth = 8;
    g.strokeRect(26, 26, W - 52, H - 52);
    this.stamp(g, stamp);
    let left = letters;
    g.fillStyle = COLORS.navy;
    g.textBaseline = 'alphabetic';
    ADDRESS.forEach((line, i) => {
      g.font = `${i ? 100 : 136}px 'Patrick Hand', cursive`;
      g.fillText(line.slice(0, Math.max(0, left)), 84, [190, 330, 460][i]);
      left -= line.length;
    });
    this.map.needsUpdate = true;
  }

  /** A round postmark with a bar across it: smudged at first, then sharp. */
  private stamp(g: CanvasRenderingContext2D, sharp: number) {
    g.save();
    g.translate(790, 505);
    g.rotate(-0.16);
    g.scale(0.86, 0.86);
    g.strokeStyle = g.fillStyle = COLORS.red;
    g.globalAlpha = 0.28 + 0.72 * sharp;
    g.lineWidth = 9;
    for (const r of [150, 126]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = COLORS.label;
    g.globalAlpha = 1;
    g.fillRect(-215, -48, 430, 96);
    g.fillStyle = COLORS.red;
    // What could be seen of it all night: a few faded bars.
    g.globalAlpha = 0.28 * (1 - sharp);
    for (const y of [-34, -8, 18]) g.fillRect(-190, y, 380, 15);
    g.globalAlpha = sharp;
    g.strokeRect(-215, -48, 430, 96);
    g.font = "700 43px Inter, sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('NO SUCH ADDRESS', 0, 3, 400);
    g.restore();
  }
}
