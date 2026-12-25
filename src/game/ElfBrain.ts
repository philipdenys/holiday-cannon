import { CONFIG, type ElfKind, type ElfTuning, type Level, type Random } from './config';
import type { Perch, Run, Stop } from './route';
import type { Difficulty } from './Settings';

export type ElfState =
  | 'hidden'
  | 'peeking'
  | 'exposed'
  | 'retreating'
  | 'dashing'
  | 'resting' // standing still halfway across a gap
  | 'snowed' // up to his neck in snow from a branch
  | 'dazzled' // blinking in the light of a swinging lantern
  | 'cornered' // a Frank has found him and is about to stamp
  | 'startled' // a parcel is on its way to him
  | 'delivered'
  | 'leaving'
  | 'escaping'
  | 'laughing' // at a lost wave; the game decides where
  | 'gone';

const smooth = (t: number) => t * t * (3 - 2 * t);
const HITTABLE: ElfState[] = ['peeking', 'exposed', 'retreating', 'dashing', 'resting', 'snowed', 'dazzled', 'cornered'];
/** Somebody else decides how long this lasts, so his ring waits. */
const STUCK: ElfState[] = ['snowed', 'dazzled', 'cornered'];

type Spot = Perch['show'];
/** A hiding place of its own, away from any tree. He shows himself once. */
export type Nook = Pick<Perch, 'hide' | 'show' | 'land'> & { wait: number; up: number };

export type ElfOptions = {
  kind?: ElfKind;
  /** Says whether another elf is still at a spot. */
  occupied?: (x: number, z: number, self: ElfBrain) => boolean;
  /** Trees that already have someone behind them. */
  avoid?: number[];
  carrying?: boolean;
  /** What he carries is the golden parcel. */
  golden?: boolean;
  pace?: number;
  dashPace?: number;
  /** Runs the whole row and stops halfway across a gap. */
  crossings?: boolean;
  level?: Level;
  /** Levels he may climb to. */
  levels?: Level[];
  nook?: Nook;
  /** Hides in earnest: longer, and at once when a parcel lands close by. */
  afraid?: boolean;
  /** Wants to be hit: longer in view, and he gives up when his ring closes. */
  willing?: boolean;
  difficulty?: Difficulty;
  /** Seconds he stays with his present. */
  delight?: number;
  /** Comes up once, here, for `up` seconds at most. */
  turn?: { cover: number; side: 1 | -1; up: number };
};

/** Decides where one elf is and what he is doing. Knows nothing about rendering. */
export class ElfBrain {
  state: ElfState = 'hidden';
  /** Seconds spent in the current state. */
  t = 0;
  duration = 0.5;
  x: number;
  z: number;
  side: 1 | -1 = 1;
  cover: number;
  /** Seconds in view he has left before the ring stamps shut. */
  ringLeft: number;
  ringTotal: number;
  /** True once his ring has stamped shut. */
  gotAway = false;
  /** A Frank got to him first and stamped his name. */
  voided = false;
  /** A Frank is close by: he stays out of sight. */
  wary = false;
  /** His ring stands still, during the golden seconds. */
  patient = false;
  carrying: boolean;
  readonly golden: boolean;
  readonly kind: ElfKind;
  readonly tuning: ElfTuning;
  readonly afraid: boolean;
  readonly willing: boolean;
  private pace: number;
  private dashPace: number;
  private occupied: (x: number, z: number, self: ElfBrain) => boolean;
  private crossings: boolean;
  /** Set when he fell out of the boss's coat. */
  private drop = 0;
  /** Points still to pass on this run, before the tree he is making for. */
  private legs: { x: number; z: number; rest: boolean }[] = [];
  private restNext = false;
  /** Side where the hat on a stick goes, and how far it is out, 0 to 1. */
  private decoySide: 1 | -1 = 1;
  private decoyOut = 0;
  private decoyLost = false;
  private settle = 0.25;
  level: Level;
  private levels: Level[];
  /** In the barn he shows himself once and is gone. */
  private once = false;
  /** Where he is, when that is a building. */
  perchAt: Perch | undefined;
  /** Height above the snow; below zero while he crouches behind crates. */
  private high = 0;
  private fromHigh = 0;
  private toHigh = 0;
  /** On top of the crates rather than behind them. */
  private standing = false;
  /** Cover a belt has just carried him to. */
  /** He plays along in Hats off. */
  readonly turn: boolean = false;
  private arrival: number | null = null;
  private dashTo: number | null = null;
  private from = { x: 0, z: 0 };
  private to = { x: 0, z: 0 };

  constructor(private random: Random, readonly stop: Stop, options: ElfOptions = {}) {
    this.kind = options.kind ?? 'pincher';
    this.tuning = { ...CONFIG.elf, ...CONFIG.kinds[this.kind] };
    if (options.difficulty) {
      this.tuning.ringTime *= options.difficulty.ring;
      this.tuning.forgiveness += options.difficulty.reach;
    }
    this.tuning.delightTime = options.delight ?? this.tuning.delightTime;
    if (options.turn) {
      this.turn = this.once = true;
      this.tuning.decoy = this.tuning.dashChance = 0;
      this.tuning.ringTime = options.turn.up * (options.difficulty?.ring ?? 1);
      this.tuning.exposed = [Infinity, Infinity];
    }
    if (stop.reach) {
      const more = Math.max(0, stop.reach - this.tuning.peekReach);
      this.tuning.peekReach += more;
      this.tuning.seatReach += more;
    }
    this.afraid = options.afraid ?? false;
    if (this.afraid) this.tuning.hidden = this.tuning.hidden.map((t) => t * CONFIG.fear.hidden);
    this.willing = options.willing ?? false;
    if (this.willing) {
      this.tuning.exposed = this.tuning.exposed.map((t) => t * CONFIG.willing.exposed);
      this.tuning.dashChance *= CONFIG.willing.dash;
    }
    this.crossings = options.crossings || this.kind === 'stacker';
    if (this.crossings) {
      const { pause, chance, ring } = CONFIG.crossing;
      this.tuning.breather ||= pause;
      this.tuning.dashChance = Math.max(this.tuning.dashChance, chance);
      this.tuning.ringTime *= ring;
    }
    this.occupied = options.occupied ?? (() => false);
    this.golden = options.golden ?? false;
    this.carrying = this.golden || (options.carrying ?? false);
    this.pace = options.pace ?? 1;
    this.dashPace = options.dashPace ?? 1;
    this.ringTotal = this.ringLeft = this.tuning.ringTime / this.pace;
    // His glow needs time to be noticed.
    if (this.tuning.flare) this.duration = this.tuning.flare + 0.7;
    if (this.tuning.decoy) this.duration = this.tuning.decoy + 0.5;
    if (this.tuning.decoy) this.decoySide = random() < 0.5 ? 1 : -1;
    const all = stop.frames.map((_, i) => i);
    const free = all.filter((i) => !options.avoid?.includes(i));
    const choices = free.length ? free : all;
    this.cover = choices[Math.floor(random() * choices.length)];
    if (options.turn) {
      ({ cover: this.cover, side: this.side } = options.turn);
      this.duration = 0;
    }
    this.x = this.stop.frames[this.cover].ax;
    this.z = this.stop.frames[this.cover].az;
    this.levels = options.levels ?? [];
    this.level = options.level ?? 'ground';
    if (this.aloft && (stop.perches || this.level === 'crates')) {
      const stacks = all.filter((i) => this.offers(i, this.level));
      const open = stacks.filter((i) => free.includes(i));
      // A ride is worth seeing, so covers with a belt go first.
      const belts = open.filter((i) => stop.perches?.[i].some((p) => p.ride && p.level === this.level));
      const from = belts.length && random() < CONFIG.belt.chance ? belts : open;
      if (open.length) this.cover = from[Math.floor(random() * from.length)];
      else this.level = 'ground';
    }
    const { nook } = options;
    if (nook) {
      this.level = 'crates';
      this.once = true;
      this.perchAt = { ...nook, name: 'nook', level: 'crates' };
      this.tuning.exposed = [nook.up, nook.up];
      this.ringLeft = this.ringTotal = Infinity;
      this.duration = nook.wait;
    }
    if (this.level !== 'ground') this.crouch();
  }

  get aloft() {
    return this.level !== 'ground';
  }

  /** Whether there is anywhere on this level to go at one of the trees or buildings. */
  private offers(cover: number, level: Level) {
    if (this.stop.perches && this.stop.buildings?.[cover]) return this.stop.perches[cover].some((p) => p.level === level);
    return level === 'tree' || !!this.stop.crates?.[cover];
  }

  /** Where he hides up here, or where he shows himself. */
  private perch(out: boolean): Spot {
    if (this.perchAt) {
      const { hide, show, edge } = this.perchAt;
      if (!out) return hide;
      return edge === undefined ? show : { ...show, y: edge - 0.4 * this.tuning.scale };
    }
    const { ax, az, rx, rz } = this.stop.frames[this.cover];
    const near = (d: number, aside = 0) => ({ x: ax - rz * (CONFIG.hideDepth + d) + rx * aside, z: az + rx * (CONFIG.hideDepth + d) + rz * aside });
    if (this.level === 'tree') {
      const { height, aside, out: reach } = CONFIG.treetop;
      return out ? { ...near(reach, aside * this.side), y: height } : { ...near(0.1), y: height - 1 };
    }
    const { front, behind, height, crouch } = CONFIG.crates;
    if (!out) return { ...near(front - behind), y: crouch };
    if (this.standing) return { ...near(front), y: height + 0.05 };
    return { ...near(front - behind), y: height - 0.4 * this.tuning.scale };
  }

  /** Puts him in his hiding place on this level. */
  private crouch() {
    if (this.stop.perches && !this.once) {
      const here = this.stop.perches[this.cover].filter((p) => p.level === this.level);
      const belt = here.find((p) => p.ride);
      this.perchAt = belt && this.random() < CONFIG.belt.chance ? belt : here[Math.floor(this.random() * here.length)];
    }
    this.standing = !this.perchAt && (this.carrying || this.random() < CONFIG.crates.stand);
    const { x, z, y } = this.perch(false);
    [this.x, this.z, this.high] = [x, z, y];
    // The snow has to sprinkle first.
    if (this.perchAt || this.level === 'tree') this.duration = Math.max(this.duration, CONFIG.treetop.warning + 0.1);
  }

  /** Between hiding and showing himself: up first, then forward. */
  private rise(k: number) {
    const a = this.perch(false);
    const b = this.perch(true);
    const climbs = this.perchAt?.over || (this.standing && this.level === 'crates');
    const up = smooth(Math.min(1, k * (climbs ? 1.7 : 1)));
    const on = climbs ? smooth(Math.max(0, (k - 0.45) / 0.55)) : smooth(k);
    this.x = a.x + (b.x - a.x) * on;
    this.z = a.z + (b.z - a.z) * on;
    this.high = a.y + (b.y - a.y) * up;
  }

  /** Still out of sight, but giggling: he is about to come out of a building. */
  get lurking() {
    return !!this.perchAt && this.state === 'hidden' && this.duration - this.t <= CONFIG.buildings.warning;
  }

  /** The door or window he is using stands open. */
  get stirring() {
    return this.perchAt && (this.lurking || (this.aloft && ['peeking', 'exposed', 'retreating', 'startled', 'escaping'].includes(this.state))) ? this.perchAt : undefined;
  }

  /** Where snow trickles down before he shows himself up high. */
  get above() {
    const { x, y, z } = this.perch(true);
    return { x, y: y - (this.perchAt ? -0.5 : 0.4), z };
  }

  /** Snow sprinkles from the branches: he is about to burst out. */
  get sprinkling() {
    return this.level === 'tree' && this.state === 'hidden' && this.duration - this.t <= CONFIG.treetop.warning;
  }

  get hittable() {
    return HITTABLE.includes(this.state);
  }

  /** Progress through the current state, 0 to 1. */
  get progress() {
    return this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
  }

  /** -1 when running to the player's left, 1 to the right, 0 when not running. */
  get heading() {
    if (this.aloft) return 0;
    if (this.state !== 'dashing' && this.state !== 'leaving' && this.state !== 'escaping') return 0;
    const { rx, rz } = this.stop.frames[this.cover];
    return Math.sign((this.to.x - this.from.x) * rx + (this.to.z - this.from.z) * rz);
  }

  /** Where he is, or where he will be once he has leaned out. Nobody else may use that spot. */
  get spot() {
    if (this.state !== 'peeking') return { x: this.x, z: this.z };
    if (this.aloft) return this.perch(true);
    const f = this.stop.frames[this.cover];
    const reach = this.tuning.peekReach * this.side;
    return { x: f.ax + f.rx * reach, z: f.az + f.rz * reach };
  }

  /** Middle of the stolen parcel. It stays behind him until he has leaned out, so the hat shows first. */
  get parcelPosition() {
    const { rx, rz } = this.stop.frames[this.cover];
    const out = this.state === 'peeking' ? this.progress : this.state === 'exposed' || ['dashing', 'resting', 'snowed', 'dazzled'].includes(this.state) ? 1 : 0;
    const reach = (this.heading || this.side) * (0.1 + 0.42 * out) * this.tuning.scale;
    // (-rz, rx) points back towards the player.
    const near = 0.2 * this.tuning.scale;
    return { x: this.x + rx * reach - rz * near, y: 0.42 * this.tuning.scale + this.high, z: this.z + rz * reach + rx * near };
  }

  /** How badly his tower of parcels sways, 0 to 1. It is worst just before he moves. Null when he carries none. */
  get tower() {
    if (this.kind !== 'stacker' || ['delivered', 'leaving', 'gone'].includes(this.state)) return null;
    if (this.state === 'startled') return 1;
    return this.state === 'exposed' || this.state === 'resting' ? 0.15 + 0.85 * this.progress ** 2 : 0.25;
  }

  /** The hat on a stick, while it shows. It stands where an elf would lean out. */
  get decoy() {
    if (!this.decoyOut) return null;
    const f = this.stop.frames[this.cover];
    const reach = this.tuning.peekReach * this.decoySide * smooth(this.decoyOut);
    return { x: f.ax + f.rx * reach, z: f.az + f.rz * reach, side: this.decoySide };
  }

  /** The decoy has just come out and he is about to follow on the other side. */
  get baiting() {
    return this.tuning.decoy > 0 && !this.decoyLost && this.state === 'hidden' && this.duration - this.t <= this.tuning.decoy;
  }

  /** A parcel takes the hat. He looks out all the same, but without it. */
  loseDecoy() {
    this.decoyLost = true;
    this.decoyOut = 0;
  }

  /** His lantern has flared up: he is about to look out. */
  get flaring() {
    return this.tuning.flare > 0 && this.state === 'hidden' && this.duration - this.t <= this.tuning.flare;
  }

  /** Light of the lantern he carries, 0 to 1. It shows behind his tree and brightens before he comes out. */
  get glow() {
    const { flare } = this.tuning;
    if (!flare) return 0;
    return this.state === 'hidden' ? 0.35 + 0.65 * Math.min(1, Math.max(0, 1 - (this.duration - this.t) / flare)) : 1;
  }

  update(dt: number) {
    this.t += dt;
    if (this.tuning.decoy) {
      const out = this.baiting || (!this.decoyLost && this.side !== this.decoySide && (this.state === 'peeking' || this.state === 'exposed'));
      this.decoyOut = Math.min(1, Math.max(0, this.decoyOut + (out ? dt : -dt) / 0.22));
    }
    if (this.wary && !this.aloft) {
      if (this.state === 'hidden') this.t -= dt;
      if (this.state === 'peeking' || this.state === 'exposed') {
        this.dashTo = null;
        this.duck();
      }
    }
    if (this.hittable && !this.patient && !STUCK.includes(this.state)) {
      this.ringLeft = Math.max(0, this.ringLeft - dt);
      if (this.ringLeft === 0) {
        this.gotAway = true;
        this.flee();
      }
    }
    const f = this.stop.frames[this.cover];
    const done = this.t >= this.duration;
    switch (this.state) {
      case 'hidden':
        if (done) this.beginPeek();
        break;
      case 'peeking':
        if (this.aloft) this.rise(this.progress);
        else this.placeBeside(f, this.tuning.peekReach * smooth(this.progress));
        if (done) this.enter('exposed', (this.perchAt?.ride?.time ?? this.range(this.tuning.exposed)) / this.pace);
        break;
      case 'exposed':
        if (this.perchAt?.ride) this.roll(this.perchAt, this.progress);
        if (done) {
          if (this.dashTo === null) this.duck();
          else this.beginDash(this.dashTo);
        }
        break;
      case 'retreating':
        this.slide(smooth(this.progress));
        if (done) this.hide();
        break;
      case 'dashing':
        this.slide(this.progress);
        if (!done) break;
        if (this.restNext) {
          this.restNext = false;
          this.enter('resting', this.tuning.breather / this.pace);
        } else if (this.legs.length) this.nextLeg();
        else if (this.arrived()) this.hide();
        else this.runTo(this.cover, 'dashing', this.tuning.dashSpeed * this.dashPace);
        break;
      case 'resting':
        if (!done) break;
        if (this.legs.length) this.nextLeg();
        else this.runTo(this.cover, 'dashing', this.tuning.dashSpeed * this.dashPace);
        break;
      case 'snowed':
        this.slide(smooth(Math.min(1, this.t / 0.15)));
        if (done) this.duck();
        break;
      case 'cornered':
        this.slide(smooth(Math.min(1, this.t / 0.3)));
        break;
      case 'dazzled':
        this.slide(smooth(Math.min(1, this.t / 0.3)));
        if (done) this.duck();
        break;
      case 'delivered':
        this.slide(smooth(Math.min(1, this.t / this.settle)));
        if (done) this.beginLeaving();
        break;
      case 'leaving':
      case 'escaping':
        this.slide(this.progress);
        if (done) this.enter('gone', 0);
        break;
    }
  }

  /** Starts him off running from a point towards one of the trees. */
  runIn({ from, cover, time }: Run) {
    this.x = from.x;
    this.z = from.z;
    this.cover = cover;
    this.runTo(cover, 'dashing', 1);
    this.duration = time;
    // The run itself must not use up his time at the next stop.
    this.ringTotal = this.ringLeft += time;
  }

  /** His stolen parcel is gone: he dives for cover but stays in play. */
  loseParcel() {
    this.carrying = false;
    if (!this.hittable) return;
    if (!this.aloft) this.cover = this.nearestCover();
    this.duck();
  }

  /** A raccoon turns up behind his tree: he bolts for another one. Returns false if he is not hiding. */
  flush() {
    if (this.state !== 'hidden' || this.aloft) return false;
    const others = this.nextCovers();
    const next = others[Math.floor(this.random() * others.length)];
    this.side = next > this.cover ? 1 : -1;
    this.beginDash(next);
    return true;
  }

  /** Snow lands on him beside a tree: he is stuck there for a while. */
  snow(cover: number, side: 1 | -1) {
    this.cover = cover;
    this.side = side;
    const f = this.stop.frames[cover];
    const reach = this.tuning.peekReach * side;
    this.from = { x: this.x, z: this.z };
    this.to = { x: f.ax + f.rx * reach, z: f.az + f.rz * reach };
    this.enter('snowed', CONFIG.snowLoad.stuck);
  }

  /** Snow thumps down beside his hiding place: he looks out at once. Returns false if he cannot. */
  lookOut(side: 1 | -1) {
    if (this.aloft || this.state !== 'hidden' || this.sideTaken(side)) return false;
    this.dashTo = null;
    this.side = side;
    this.enter('peeking', this.tuning.peek / this.pace);
    return true;
  }

  /** Light swings into his hiding place: he stumbles out and stands there blinking. Returns false if he is not hiding. */
  dazzle(side: 1 | -1) {
    if (this.aloft || this.state !== 'hidden' || this.sideTaken(side)) return false;
    this.snow(this.cover, side);
    this.enter('dazzled', CONFIG.streetLight.dazzle);
    return true;
  }

  /** A Frank finds him: out he comes, with nowhere to go. Returns false if he is not hiding. */
  corner(side: 1 | -1) {
    if (this.aloft || this.state !== 'hidden' || this.sideTaken(side)) return false;
    this.snow(this.cover, side);
    this.enter('cornered', Infinity);
    return true;
  }

  /** The Frank is jammed. He stays where he is, waving harder than ever. */
  release() {
    if (this.state !== 'cornered') return;
    this.dashTo = null;
    this.ringLeft = Math.max(this.ringLeft, CONFIG.frank.relief);
    this.enter('exposed', CONFIG.frank.relief);
  }

  /** The stamp comes down on his name. */
  void() {
    this.voided = this.gotAway = true;
    this.flee();
  }

  /** The turn is over: back he goes, unless a parcel is on its way to him. */
  withdraw() {
    if (this.state === 'peeking' || this.state === 'exposed') this.duck();
  }

  /** Takes time off his ring, but never closes it. Returns false when he is out of play. */
  loseTime(seconds: number) {
    if (!this.hittable && this.state !== 'hidden') return false;
    this.ringLeft = Math.min(this.ringLeft, Math.max(CONFIG.critter.ringFloor, this.ringLeft - seconds));
    return true;
  }

  /** Runs for the nearest tree and does not come back. */
  flee() {
    if (this.state === 'hidden') return this.enter('gone', 0);
    if (this.aloft) return this.dive('escaping', 0.32);
    this.cover = this.nearestCover();
    this.runTo(this.cover, 'escaping', this.voided ? CONFIG.frank.trudge : this.willing ? CONFIG.willing.leave : CONFIG.elf.escapeSpeed);
  }

  /** A parcel lands close by. Someone who is afraid drops out of sight; a tower does not allow that. Returns true if he ducks. */
  flinch(at: { x: number; z: number }) {
    if (!this.afraid || this.kind === 'stacker' || this.state !== 'exposed') return false;
    if (Math.hypot(at.x - this.x, at.z - this.z) > CONFIG.fear.flinch) return false;
    this.dashTo = null;
    this.duck();
    return true;
  }

  /** A parcel is certain to reach him: he freezes until it lands. */
  startle() {
    this.enter('startled', 1);
  }

  /** Drops out of the boss's coat and rolls to the front of the nearest tree, where he blocks no gap. */
  tumble(x: number, z: number, height: number) {
    this.x = x;
    this.z = z;
    this.deliver();
    const f = this.stop.frames[this.cover];
    const side = Math.sign((x - f.ax) * f.rx + (z - f.az) * f.rz) || 1;
    // (-rz, rx) points towards the player.
    const near = CONFIG.hideDepth + 2.9;
    this.to = { x: f.ax + f.rx * side * 0.6 - f.rz * near, z: f.az + f.rz * side * 0.6 + f.rx * near };
    this.drop = height;
    this.settle = 0.7;
  }

  /** Off a moving sledge: he stays behind while the road goes by. */
  drift(dx: number) {
    this.x += dx;
    this.from.x += dx;
    this.to.x += dx;
  }

  /** Height above the snow. */
  get y() {
    if (this.state !== 'delivered') return this.high;
    // Off the crates he hops over the edge first.
    const hop = this.level === 'crates' && this.drop < 2 ? (this.perchAt?.name === 'door' ? 0.4 : 1.6) : 0.5;
    return this.rolling ? this.drop * (1 - this.rolling ** 2) + Math.sin(this.rolling * Math.PI) * (this.sliding ? (this.perchAt ? 0.9 : 0) : hop) : 0;
  }

  /** Progress of the tumble, 0 when he is not in one. */
  get rolling() {
    return this.drop && this.state === 'delivered' && this.t < this.settle ? Math.max(0.001, this.t / this.settle) : 0;
  }

  /** On his way down the branches on the seat of his trousers. */
  get sliding() {
    return this.level === 'tree' && this.rolling > 0;
  }

  /** The parcel lands. He settles where the player can see him. */
  deliver() {
    if (this.aloft) return this.comeDown();
    this.cover = this.nearestCover();
    const f = this.stop.frames[this.cover];
    const lateral = (this.x - f.ax) * f.rx + (this.z - f.az) * f.rz;
    this.from = { x: this.x, z: this.z };
    this.to = { ...this.from };
    // Beside a snowbank he moves up, or nobody else could look out there.
    const seat = this.stop.closed?.[this.cover] ? CONFIG.buildings.bank.seat : this.tuning.seatReach;
    if (Math.abs(lateral) < seat) {
      const s = (Math.sign(lateral) || this.side) * seat;
      this.to = { x: f.ax + f.rx * s, z: f.az + f.rz * s };
    }
    if (this.stop.up > 0) this.to = this.besideCover(this.to);
    this.enter('delivered', this.tuning.delightTime);
  }

  /** From a hill he can be hit over the top of something, but once he sits down it would hide him. */
  private besideCover(at: { x: number; z: number }) {
    const { x, z, trees, frames } = this.stop;
    for (const [i, { rx, rz }] of frames.entries()) {
      const away = Math.hypot(trees[i].x - x, trees[i].z - z);
      // (rz, -rx) points away from the player.
      const far = (at.x - x) * rz - (at.z - z) * rx;
      const aside = (at.x - x) * rx + (at.z - z) * rz;
      const clear = (1.2 * far) / away;
      if (far <= away || Math.abs(aside) >= clear) continue;
      const move = (Math.sign(aside) || 1) * clear - aside;
      return { x: at.x + rx * move, z: at.z + rz * move };
    }
    return at;
  }

  /** Hit up high: down he comes, to open his parcel in the snow in front of the tree. */
  private comeDown() {
    const { rx, rz } = this.stop.frames[this.cover];
    this.from = { x: this.x, z: this.z };
    const { front } = CONFIG.crates;
    // Clear of the lowest branches, and of the crates if there are any.
    const near = CONFIG.hideDepth + (this.level === 'crates' || (this.levels.includes('crates') && this.stop.crates?.[this.cover]) ? front + 1.5 : 2.9);
    const { ax, az } = this.stop.frames[this.cover];
    this.to = { x: ax + rx * this.side * 0.6 - rz * near, z: az + rz * this.side * 0.6 + rx * near };
    if (this.perchAt) this.to = { ...this.perchAt.land };
    // The belt has carried him on.
    if (this.perchAt?.ride) this.to = { x: this.x + this.perchAt.land.x - this.perchAt.show.x, z: this.z + this.perchAt.land.z - this.perchAt.show.z };
    this.drop = Math.max(0.3, this.high);
    this.high = 0;
    this.settle = this.level === 'tree' ? CONFIG.treetop.slide : 0.6;
    this.enter('delivered', this.tuning.delightTime);
  }

  /** The belt moves him along, standing still. */
  private roll({ show, ride }: Perch, k: number) {
    this.x = show.x + (ride!.out.x - show.x) * k;
    this.z = show.z + (ride!.out.z - show.z) * k;
  }

  /** Back into his hiding place up here, or into the cover a belt has carried him to. */
  private dive(state: ElfState, time: number) {
    const ride = this.state === 'exposed' && this.progress > 0.5 ? this.perchAt?.ride : undefined;
    this.arrival = ride?.cover ?? null;
    const { x, z, y } = ride?.hide ?? this.perch(false);
    this.from = { x: this.x, z: this.z };
    this.to = { x, z };
    this.fromHigh = this.high;
    this.toHigh = y;
    this.enter(state, time);
  }

  /** Out of sight he may climb to the other place at this tree. */
  private climb() {
    const other: Level = this.level === 'crates' ? 'tree' : 'crates';
    if (!this.levels.includes(other) || !this.offers(this.cover, other) || !this.offers(this.cover, 'crates') || this.random() >= CONFIG.levels.climb) return;
    this.level = other;
    this.duration += 0.5;
  }

  private enter(state: ElfState, duration: number) {
    this.state = state;
    this.t = 0;
    this.duration = duration;
  }

  private range([min, max]: number[]) {
    return min + (max - min) * this.random();
  }

  private hide() {
    if (this.once) return this.enter('gone', 0);
    this.decoyLost = false;
    this.decoyOut = 0;
    // He needs the other side for himself.
    if (this.tuning.decoy) {
      this.decoySide = this.random() < 0.5 ? 1 : -1;
      if (this.sideTaken(-this.decoySide)) this.decoySide = -this.decoySide as 1 | -1;
    }
    this.enter('hidden', this.range(this.tuning.hidden));
    if (!this.aloft) return;
    this.cover = this.arrival ?? this.cover;
    this.arrival = null;
    this.climb();
    this.crouch();
  }

  private beginPeek() {
    this.dashTo = null;
    if (this.turn) return this.enter('peeking', this.tuning.peek / this.pace);
    if (this.aloft) {
      this.side = this.random() < 0.5 ? 1 : -1;
      return this.enter('peeking', this.tuning.peek / this.pace);
    }
    if (this.tuning.decoy) {
      this.side = -this.decoySide as 1 | -1;
      if (this.sideTaken(this.side)) return this.hide();
      const onwards = this.nextCovers().filter((i) => Math.sign(i - this.cover) === this.side);
      if (onwards.length && this.random() < this.tuning.dashChance) this.dashTo = onwards[Math.floor(this.random() * onwards.length)];
      return this.enter('peeking', this.tuning.peek / this.pace);
    }
    this.side = this.random() < 0.5 ? 1 : -1;
    if (this.random() < this.tuning.dashChance) {
      const others = this.nextCovers();
      this.dashTo = others[Math.floor(this.random() * others.length)];
      this.side = this.dashTo > this.cover ? 1 : -1;
      // A feint: he shows on one side, then shoots out on the other.
      if (this.kind === 'skitter' && this.stop.closed?.[this.cover] !== -this.side) this.side = -this.side as 1 | -1;
    }
    if (this.sideTaken(this.side)) {
      if (this.sideTaken(-this.side)) {
        // At a snowbank there is only one side, but there is also the top.
        if (this.stop.closed?.[this.cover] && this.levels.includes('crates')) this.level = 'crates';
        return this.hide();
      }
      this.side = -this.side as 1 | -1;
      this.dashTo = null;
    }
    this.enter('peeking', this.tuning.peek / this.pace);
  }

  private sideTaken(side: number) {
    if (this.stop.closed?.[this.cover] === side) return true;
    const f = this.stop.frames[this.cover];
    const s = side * this.tuning.peekReach;
    return this.occupied(f.ax + f.rx * s, f.az + f.rz * s, this);
  }

  /** Trees he may run to: on the long way round as far as he can go, otherwise a neighbour if he stops for breath. */
  private nextCovers() {
    const last = this.stop.frames.length - 1;
    // From the middle tree both ends are one gap away.
    if (this.crossings && (this.cover === 0 || this.cover === last)) return [last - this.cover];
    const reach = this.tuning.breather ? 1 : Infinity;
    return this.stop.frames.map((_, i) => i).filter((i) => i !== this.cover && Math.abs(i - this.cover) <= reach);
  }

  private beginDash(cover: number) {
    if (this.tuning.breather) {
      this.legs = this.wayTo(cover);
      this.cover = cover;
      return this.nextLeg();
    }
    this.cover = cover;
    this.runTo(cover, 'dashing', this.tuning.dashSpeed * this.dashPace);
  }

  /** The middle of every gap on the way, and the back of every tree he passes. */
  private wayTo(cover: number) {
    const step = cover > this.cover ? 1 : -1;
    const gaps: number[] = [];
    for (let i = this.cover; i !== cover; i += step) gaps.push(i);
    const middle = (i: number) => {
      const [a, b] = [this.stop.frames[i], this.stop.frames[i + step]];
      return { x: (a.ax + b.ax) / 2, z: (a.az + b.az) / 2 };
    };
    // A Skitter is out of breath in every gap. Others stop in one, preferably where nobody is sitting.
    const free = gaps.filter((i) => !this.occupied(middle(i).x, middle(i).z, this));
    const choices = free.length ? free : gaps;
    const stopAt = choices[Math.floor(this.random() * choices.length)];
    return gaps.flatMap((i) => {
      const { ax, az } = this.stop.frames[i + step];
      const half = { ...middle(i), rest: this.kind === 'skitter' || i === stopAt };
      return i + step === cover ? [half] : [half, { x: ax, z: az, rest: false }];
    });
  }

  private nextLeg() {
    const { x, z, rest } = this.legs.shift()!;
    this.restNext = rest;
    this.from = { x: this.x, z: this.z };
    this.to = { x, z };
    this.enter('dashing', Math.hypot(x - this.x, z - this.z) / (this.tuning.dashSpeed * this.dashPace));
  }

  private arrived() {
    const f = this.stop.frames[this.cover];
    return Math.hypot(f.ax - this.x, f.az - this.z) < 0.01;
  }

  private duck() {
    if (this.aloft) return this.dive('retreating', this.tuning.retreat);
    this.runTo(this.cover, 'retreating', CONFIG.elf.escapeSpeed);
  }

  private beginLeaving() {
    if (this.drop) {
      // The tree is behind him, so he runs off past the nearest edge.
      const { x, z, frames } = this.stop;
      const { rx, rz } = frames[1];
      const side = Math.sign((this.x - x) * rx + (this.z - z) * rz) || 1;
      this.from = { x: this.x, z: this.z };
      this.to = { x: this.x + rx * side * 14, z: this.z + rz * side * 14 };
      return this.enter('leaving', 14 / this.tuning.dashSpeed);
    }
    this.runTo(this.nearestCover(), 'leaving', this.tuning.dashSpeed * 0.45);
  }

  private runTo(cover: number, state: ElfState, speed: number) {
    this.legs = [];
    this.restNext = false;
    this.from = { x: this.x, z: this.z };
    this.to = { x: this.stop.frames[cover].ax, z: this.stop.frames[cover].az };
    this.enter(state, Math.hypot(this.to.x - this.x, this.to.z - this.z) / speed);
  }

  private nearestCover() {
    let best = 0;
    this.stop.frames.forEach((f, i) => {
      const b = this.stop.frames[best];
      if (Math.hypot(f.ax - this.x, f.az - this.z) < Math.hypot(b.ax - this.x, b.az - this.z)) best = i;
    });
    return best;
  }

  private placeBeside(f: Stop['frames'][number], reach: number) {
    this.x = f.ax + f.rx * reach * this.side;
    this.z = f.az + f.rz * reach * this.side;
  }

  private slide(k: number) {
    this.x = this.from.x + (this.to.x - this.from.x) * k;
    this.z = this.from.z + (this.to.z - this.from.z) * k;
    if (this.aloft && this.state !== 'delivered' && this.state !== 'leaving') this.high = this.fromHigh + (this.toHigh - this.fromHigh) * k;
  }
}
