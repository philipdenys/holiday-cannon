import { CONFIG, type Wave } from './config';
import type { Difficulty } from './Settings';

export type RoundState = 'ready' | 'playing' | 'talking' | 'paused' | 'over';

/** Score, ammunition and clock. Knows nothing about rendering. */
export class Round {
  constructor(public wave: Wave = CONFIG.waves[0], public difficulty: Difficulty = CONFIG.difficulty.normal) {
    this.timeLeft = this.duration;
    this.ammo = wave.challenge?.parcels ?? this.ammo;
  }

  state: RoundState = 'ready';
  timeLeft: number;
  /** The boss of this wave is beaten. */
  won = false;
  ammo: number = CONFIG.cannon.magazine;
  /** Seconds of reload left; 0 when the cannon is loaded. */
  reloadLeft = 0;
  /** The clock stands still for as long as this is set. */
  held = false;
  /** Nothing left but one parcel, handed over by `give`. No reload brings another. */
  single = false;
  private cooldown = 0;
  /** Seconds left of firing without a reload, thanks to a golden parcel. */
  golden = 0;
  /** The sledge is on its way to the next stop. The golden seconds wait for it. */
  gliding = false;
  /** Golden parcels that hit nothing. They do not count for the accuracy. */
  private forgiven = 0;
  score = 0;
  streak = 0;
  bestStreak = 0;
  shots = 0;
  hits = 0;
  /** Stolen parcels shot out of an elf's arms. */
  recovered = 0;
  /** Snow brought down on someone's head, or light swung into his hiding place. */
  tricks = 0;
  escapes = 0;
  /** Franks with a parcel in the works. */
  jams = 0;

  start(wave: Wave = this.wave, difficulty = this.difficulty) {
    Object.assign(this, new Round(wave, difficulty));
    this.state = 'playing';
  }

  get multiplier() {
    return Math.min(Math.max(this.streak, 1), CONFIG.round.maxMultiplier);
  }

  get accuracy() {
    const counted = this.shots - this.forgiven;
    return counted > 0 ? this.scored / counted : 0;
  }

  /** Parcels that did some good. */
  get scored() {
    return this.hits + this.recovered + this.tricks;
  }

  get elapsed() {
    return this.duration - this.timeLeft;
  }

  get duration() {
    const normal = this.wave.duration ?? CONFIG.round.duration;
    return this.wave.boss ? Math.round(normal * this.difficulty.clock) : normal;
  }

  get failed() {
    // Nobody counts escapes here. It is lost without a single star.
    if (this.wave.challenge) return this.state === 'over' && this.hits < this.wave.stars[0];
    if (this.wave.boss) return this.state === 'over' && !this.won;
    return this.escapes >= this.difficulty.escapes;
  }

  /** One star for finishing the wave, more for deliveries, or for beating a boss sooner. */
  get stars() {
    if (this.failed) return 0;
    if (this.wave.challenge) return this.wave.stars.filter((n) => this.hits >= n).length;
    const [two, three] = this.wave.stars;
    // Stars go by how long the fight took, whatever is on the clock.
    const left = (this.wave.duration ?? 0) - this.elapsed;
    if (this.wave.boss) return left >= three ? 3 : left >= two ? 2 : 1;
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
    if (!this.gliding) this.golden = Math.max(0, this.golden - dt);
    if (this.held) return;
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
    if (!this.nonstop) this.ammo--;
    this.shots++;
    this.cooldown = CONFIG.cannon.cooldown;
    if (this.ammo === 0 && this.reloads) this.reload();
    return true;
  }

  /** Nothing has to be loaded, for now or for the whole wave. */
  get nonstop() {
    return this.golden > 0 || !!this.wave.challenge?.endless;
  }

  /** The golden parcel is back: a full rack at once, and it stays full for a while. */
  express() {
    this.golden = CONFIG.golden.time;
    this.ammo = CONFIG.cannon.magazine;
    this.reloadLeft = 0;
  }

  /** A parcel fired in the golden seconds came to nothing. */
  forgive() {
    this.forgiven++;
  }

  /** The rack is empty, and stays that way. */
  runDry() {
    this.single = true;
    this.ammo = this.reloadLeft = 0;
  }

  /** The one parcel that is left goes into the cannon, for the first time or after a miss. */
  give() {
    this.ammo = 1;
  }

  /** The last of the parcels has landed. */
  finish() {
    this.state = 'over';
  }

  /** False when what is in the cannon is all there is, or never runs out. */
  get reloads() {
    return !this.single && !this.wave.challenge?.parcels && !this.nonstop;
  }

  reload(): boolean {
    if (!this.reloads || this.state !== 'playing' || this.reloadLeft > 0 || this.ammo === CONFIG.cannon.magazine) return false;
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

  /** A Stacker's tower comes down with him. */
  topple(): number {
    this.score += CONFIG.tower.bonus;
    return CONFIG.tower.bonus;
  }

  /** Snow or light got someone: a small bonus that leaves the streak alone. */
  trick(bonus: number): number {
    this.tricks++;
    this.score += bonus;
    return bonus;
  }

  /** A Frank is out of order. */
  jam(): number {
    this.jams++;
    return this.trick(CONFIG.frank.bonus);
  }

  /** An elf got away. The last one allowed ends the round. */
  escape() {
    if (this.state !== 'playing') return;
    this.escapes++;
    if (this.failed) this.state = 'over';
  }

  /** The boss is beaten. Counts even when the last parcel lands just after time. */
  win() {
    this.won = true;
    this.state = 'over';
    this.score += Math.ceil(this.timeLeft) * CONFIG.boss.timeBonus;
  }

  miss() {
    this.streak = 0;
  }
}
