import { CONFIG, type Wave } from './config';

export type RoundState = 'ready' | 'playing' | 'paused' | 'over';

/** Score, ammunition and clock. Knows nothing about rendering. */
export class Round {
  constructor(public wave: Wave = CONFIG.waves[0]) {}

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
  /** Stolen parcels shot out of an elf's arms. */
  recovered = 0;
  escapes = 0;

  start(wave: Wave = this.wave) {
    Object.assign(this, new Round(wave));
    this.state = 'playing';
  }

  get multiplier() {
    return Math.min(Math.max(this.streak, 1), CONFIG.round.maxMultiplier);
  }

  get accuracy() {
    return this.shots ? (this.hits + this.recovered) / this.shots : 0;
  }

  get elapsed() {
    return CONFIG.round.duration - this.timeLeft;
  }

  get failed() {
    return this.escapes >= CONFIG.round.maxEscapes;
  }

  /** One star for finishing the wave, more for deliveries. */
  get stars() {
    if (this.failed) return 0;
    const [two, three] = this.wave.stars;
    if (this.hits >= three && this.accuracy >= 0.6) return 3;
    return this.hits >= two ? 2 : 1;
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

  /** A stolen parcel is recovered: a flat bonus that leaves the streak alone. */
  recover(): number {
    this.recovered++;
    this.score += CONFIG.round.recoveryBonus;
    return CONFIG.round.recoveryBonus;
  }

  /** An elf got away. The third one ends the round. */
  escape() {
    if (this.state !== 'playing') return;
    this.escapes++;
    if (this.failed) this.state = 'over';
  }

  miss() {
    this.streak = 0;
  }
}
