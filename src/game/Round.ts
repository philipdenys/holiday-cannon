import { CONFIG } from './config';

export type RoundState = 'ready' | 'playing' | 'paused' | 'over';

/** Score, ammunition and clock. Knows nothing about rendering. */
export class Round {
  state: RoundState = 'ready';
  timeLeft = CONFIG.round.duration;
  ammo = CONFIG.cannon.magazine;
  /** Seconds of reload left; 0 when the cannon is loaded. */
  reloadLeft = 0;
  private cooldown = 0;
  score = 0;
  streak = 0;
  bestStreak = 0;
  shots = 0;
  hits = 0;

  start() {
    Object.assign(this, new Round());
    this.state = 'playing';
  }

  get multiplier() {
    return Math.min(Math.max(this.streak, 1), CONFIG.round.maxMultiplier);
  }

  get accuracy() {
    return this.shots ? this.hits / this.shots : 0;
  }

  get stars() {
    if (this.hits >= 14 && this.accuracy >= 0.7) return 3;
    if (this.hits >= 8) return 2;
    return this.hits >= 3 ? 1 : 0;
  }

  update(dt: number) {
    if (this.state !== 'playing') return;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.reloadLeft > 0) {
      this.reloadLeft = Math.max(0, this.reloadLeft - dt);
      if (this.reloadLeft === 0) this.ammo = CONFIG.cannon.magazine;
    }
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.state = 'over';
  }

  /** True when a shot fails only because the last one was a moment ago. */
  get coolingDown() {
    return this.state === 'playing' && this.reloadLeft === 0 && this.cooldown > 0;
  }

  /** Spends a parcel. Returns false when the cannon cannot fire. */
  fire(): boolean {
    if (this.state !== 'playing' || this.reloadLeft > 0 || this.cooldown > 0 || this.ammo === 0) return false;
    this.ammo--;
    this.shots++;
    this.cooldown = CONFIG.cannon.cooldown;
    if (this.ammo === 0) this.reload();
    return true;
  }

  reload(): boolean {
    if (this.state !== 'playing' || this.reloadLeft > 0 || this.ammo === CONFIG.cannon.magazine) return false;
    this.reloadLeft = CONFIG.cannon.reload;
    return true;
  }

  /** Returns the points awarded. */
  hit(): number {
    this.hits++;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const points = CONFIG.round.pointsPerHit * this.multiplier;
    this.score += points;
    return points;
  }

  miss() {
    this.streak = 0;
  }
}
