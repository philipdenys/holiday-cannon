const RAD = Math.PI / 180;
type Reach = { x: number; y: number; smoothing: number };

/** Where the top edge of the phone points, in degrees: right and up are positive. */
export function pointing(alpha: number, beta: number) {
  // Going through a direction keeps this right when the angles flip over, and leaves rolling the phone out of it.
  const [a, b] = [alpha * RAD, beta * RAD];
  return {
    yaw: Math.atan2(-Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b)) / RAD,
    pitch: Math.asin(Math.max(-1, Math.min(1, Math.sin(b)))) / RAD,
  };
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** Turns the angles of the phone into a place on the screen. */
export class PhoneAim {
  readonly aim = { x: 0, y: 0 };
  private last: { yaw: number; pitch: number } | null = null;
  private middle: { yaw: number; pitch: number } | null = null;

  /** `reach` holds the degrees from the middle to the edge, and the smoothing in seconds. */
  constructor(private reach: Reach) {}

  /** Wherever the phone points now becomes the middle. False while there is no reading yet. */
  centre() {
    this.middle = this.last;
    this.aim.x = this.aim.y = 0;
    return !!this.middle;
  }

  update(alpha: number, beta: number, dt: number) {
    this.last = pointing(alpha, beta);
    if (!this.middle) return;
    const turn = ((this.last.yaw - this.middle.yaw + 540) % 360) - 180;
    const part = 1 - Math.exp(-dt / this.reach.smoothing);
    this.aim.x += (clamp(turn / this.reach.x) - this.aim.x) * part;
    this.aim.y += (clamp((this.last.pitch - this.middle.pitch) / this.reach.y) - this.aim.y) * part;
  }
}
