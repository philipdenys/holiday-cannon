import { CONFIG, type Wave } from './config';

/** Whether an elf comes to laugh at a lost wave. To them it is a game until Thimble is beaten, but not to the frightened ones. */
export const laughsAt = (wave: Wave) => !wave.frightened && !wave.ride && (wave.region < 2 || (wave.region === 2 && !wave.boss));

/** An elf jumps out of the snow in front of the sledge and laughs. Knows nothing about rendering. */
export class Laugh {
  t = 0;
  private skipped = false;

  update(dt: number) {
    const { t } = this;
    this.t += dt;
    /** True at the moment he starts, and once more. */
    return CONFIG.laugh.sounds.some((at) => t < at && this.t >= at);
  }

  /** A last shot that comes too late must not end it. */
  skip() {
    if (this.t < CONFIG.laugh.guard) return false;
    this.skipped = true;
    return true;
  }

  /** The results may be shown. He goes on laughing behind them. */
  get done() {
    return this.skipped || this.t >= CONFIG.laugh.time;
  }

  /** How far he is out of the snow: 0 to 1, and a little over on the way. */
  get up() {
    const k = Math.min(1, Math.max(0, this.t - CONFIG.laugh.wait) / 0.35);
    return k === 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  }
}
