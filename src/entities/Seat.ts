import { Group } from 'three';

/** The lowest part of the sledge, its furthest edge, and how far below the view the snow is. */
const FLOOR = 1.4;
const EDGE = 3.8;
const SNOW = 1.95;

/** For a view `half` high where a wide window has `base`: how much lower everything goes for each metre it is away,
 *  and how much smaller and nearer it gets. */
export function seatFor(half: number, base: number) {
  const slant = half - base;
  return { slant, size: Math.min(1, SNOW / (FLOOR + slant * EDGE)) };
}

/** Holds the cannon and Button in front of the camera, at the bottom edge of every window. */
export class Seat {
  readonly root = new Group();
  private fitted = { slant: 0, size: 1 };
  private flat = false;

  constructor() {
    this.root.matrixAutoUpdate = false;
  }

  /** The slant moves the picture down as it is, however near its parts are. In a tall window that edge is under the snow;
   *  smaller and nearer by the same amount looks the same, and stays above it. */
  fit(half: number, base: number) {
    this.fitted = seatFor(half, base);
    this.place();
  }

  /** As in a wide window while the view is elsewhere, whatever the window. */
  set level(on: boolean) {
    this.flat = on;
    this.place();
  }

  get size() {
    return this.flat ? 1 : this.fitted.size;
  }

  private place() {
    const { size: s } = this;
    const slant = this.flat ? 0 : this.fitted.slant;
    this.root.matrix.set(s, 0, 0, 0, 0, s, s * slant, 0, 0, 0, s, 0, 0, 0, 0, 1);
    this.root.matrixWorldNeedsUpdate = true;
  }
}
