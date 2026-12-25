import { Group, Object3D, PerspectiveCamera, Scene, Vector2, Vector3, Raycaster, WebGLRenderer } from 'three';
import { Cannon, createKeepsake } from '../entities/Cannon';
import { Seat } from '../entities/Seat';
import { Effects } from '../entities/Effects';
import { Button } from '../entities/Button';
import { BossView } from '../entities/BossView';
import { RunView } from '../entities/RunView';
import { createHat, ThimbleView } from '../entities/ThimbleView';
import { TwistView } from '../entities/TwistView';
import { MapView, MittensView, MorningView, TitleView, type EndingView } from '../entities/EndingViews';
import { OpeningView } from '../entities/OpeningView';
import { FrankView } from '../entities/FrankView';
import { FrankerView } from '../entities/FrankerView';
import { CritterView } from '../entities/CritterView';
import { OwlView } from '../entities/OwlView';
import { createDecoy, createGoldenParcel, createStolenParcel, ElfView } from '../entities/ElfView';
import { scatterOpenedMail } from '../entities/OpenedMail';
import { createLump, SnowLoadView } from '../entities/SnowLoadView';
import { Barn } from '../scene/Barn';
import { Environment } from '../scene/Environment';
import { Road } from '../scene/Road';
import { COLORS } from '../scene/palette';
import { addOutline, setOutlineResolution, setOutlineStrength } from '../scene/outline';
import type { AimInput } from '../systems/InputController';
import { inSight, resolveBossShot, resolveFrankerShot, resolveRunShot, resolveShot, resolveThimbleShot } from '../systems/shooting';
import type { Sound } from '../systems/Sound';
import { Captions } from '../ui/Captions';
import { DialogueBox } from '../ui/DialogueBox';
import { HUD, Sheet } from '../ui/HUD';
import { PostmarkRing } from '../ui/PostmarkRing';
import { BarnRide } from './BarnRide';
import { BossBrain, type BossState } from './BossBrain';
import { CONFIG, WAVES, type ElfKind, type Level, type Wave } from './config';
import { Conversation, HeardTalks } from './Conversation';
import { TALKS, type Talk } from './conversations';
import { Progress } from './Progress';
import { Settings } from './Settings';
import { prize, Skins, type SkinId } from './Skins';
import { CritterBrain, type CritterKind } from './CritterBrain';
import { OwlBrain } from './OwlBrain';
import { Laugh, laughsAt } from './Laugh';
import { RunBrain, type RunState, type Weak } from './RunBrain';
import { SnowLoad } from './SnowLoad';
import type { StreetLight } from './StreetLight';
import { ThimbleBrain, type Hat, type ThimbleState } from './ThimbleBrain';
import { Radio, readingTime, speaker, type Cue } from './Radio';
import { ElfBrain, type ElfState } from './ElfBrain';
import { GoldenPlan } from './GoldenPlan';
import { HatTurns, type FalseHat } from './HatTurns';
import { FrankBrain, type FrankState } from './FrankBrain';
import { FrankerBrain, type FrankerState } from './FrankerBrain';
import { Scene as EndingScene, SCRIPTS, type SceneId } from './Ending';
import { Twist } from './Twist';
import { Round } from './Round';
import { ROUTES, type Pose, type Run, type Stop } from './route';

type Elf = { brain: ElfBrain; view: ElfView; kind: number; last: ElfState; warned?: boolean };
const ASPECT = 16 / 9;
const FOV = 46;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** A lantern, a hat on a stick or a tower of parcels keeps both hands busy. */
const handsFree = (kind: ElfKind) => kind === 'pincher' || kind === 'skitter';

/** Connects the rules to the picture, the sound and the player. */
export class Game {
  readonly round = new Round();
  readonly settings = new Settings();
  private captions = new Captions();
  readonly elves: Elf[] = [];
  /** The animal crossing right now, if any. */
  critter: { brain: CritterBrain; view: CritterView | OwlView } | null = null;
  /** The turns in Hats off, and the hats on sticks that show them. */
  hats: HatTurns | null = null;
  private sticks = Array.from({ length: CONFIG.hatTurns.hats }, () => {
    const root = createDecoy();
    root.scale.setScalar(CONFIG.elf.scale);
    // The same line as around the elf, or it would give him away.
    addOutline(root)(true);
    return { root, hat: null as FalseHat | null };
  });
  /** Hobb's stamping machines, from wave 4.2. */
  franks: { brain: FrankBrain; view: FrankView; last: FrankState; steps: number }[] = [];
  boss: { brain: BossBrain; view: BossView; last: BossState } | null = null;
  /** The Label Run, fought on a moving road. */
  chase: { brain: RunBrain; view: RunView; last: RunState } | null = null;
  thimble: { brain: ThimbleBrain; view: ThimbleView; last: ThimbleState } | null = null;
  /** Hobb in his machine. `fetched`: seconds until Button has the last parcel back, after a miss. */
  franker: { brain: FrankerBrain; view: FrankerView; last: FrankerState; fetched: number | null; loaded: boolean } | null = null;
  /** The scene after Thimble's last hit. It stays once it is over, so she keeps standing there. */
  twist: { scene: Twist; view: TwistView } | null = null;
  /** The opening, or the scene of the ending on now. The one with the mittens stays once it is over, behind the ledger. */
  ending: { scene: EndingScene; view: EndingView } | null = null;
  /** Branches with snow that a parcel can bring down. */
  loads: { load: SnowLoad; view: SnowLoadView }[] = [];
  /** Opened gifts in the snow, the story clue of some waves. */
  private openedMail: Group | null = null;
  readonly camera = new PerspectiveCamera(FOV, ASPECT, 0.1, 90);
  private scene = new Scene();
  private environments = ROUTES.map((route, i) => new Environment(this.scene, route, i));
  private road = new Road(this.scene);
  private barn = new Barn(this.scene);
  /** The drive through the barn, while it lasts. */
  ride: BarnRide | null = null;
  private environment: Environment | Road = this.environments[0];
  private route = ROUTES[0];
  private button = new Button();
  private effects = new Effects(this.scene);
  private cannon = new Cannon();
  private seat = new Seat();
  private hud = new HUD();
  private sheet = new Sheet();
  /** `?wave=2.1`, `?challenge=1`, `?boss`, `?boss=2`, `?boss=3` or `?boss=4` in the address picks that wave and opens everything for the visit, without saving. */
  private jump = new URLSearchParams(location.search).get('wave') ?? CONFIG.challenges[Number(new URLSearchParams(location.search).get('challenge')) - 1]?.name ?? (new URLSearchParams(location.search).has('barn') ? 'Barn' : null) ?? (new URLSearchParams(location.search).has('golden') ? '1.2' : null) ?? ({ '2': 'Boss 2', '3': 'Boss 3', '4': 'Boss 4' }[new URLSearchParams(location.search).get('boss') ?? ''] ?? (new URLSearchParams(location.search).has('boss') ? 'Boss' : null));
  /** `?talk=spotter` opens that conversation at the start of its wave. */
  private jumpTalk = TALKS.find((t) => t.id === new URLSearchParams(location.search).get('talk'));
  /** `?talk=twist` skips the fight. */
  private jumpTwist = new URLSearchParams(location.search).get('talk') === Twist.id;
  /** `?talk=opening`, `?talk=mittens`, `?talk=morning` or `?talk=map` starts there. */
  private jumpEnding = Object.values(SCRIPTS).find((s) => s.id === new URLSearchParams(location.search).get('talk'))?.id;
  private preview = this.jump !== null || !!this.jumpTalk || this.jumpTwist || !!this.jumpEnding;
  private progress = new Progress(undefined, this.preview);
  readonly skins = new Skins(this.progress, undefined, this.preview);
  private radio = this.preview ? new Radio(null) : new Radio();
  private heard = this.preview ? new HeardTalks(null) : new HeardTalks();
  /** The conversation going on now, and the one that starts as soon as the last parcel has landed. */
  private talk: Conversation | null = null;
  private nextTalk: Talk | null = null;
  private box = new DialogueBox();
  /** Shots into a tree since the last hit, and magazines emptied without using R. */
  private blocked = 0;
  private emptied = 0;
  /** Tove comments on her first delivery as soon as nobody else is talking. */
  private toveDue = false;
  /** Tove has asked about the stamp. */
  private asked = false;
  /** An elf has called out that he lives here. */
  private called = false;
  private waveIndex = 0;
  private lastDashDone = false;
  /** Someone behind a hat on a stick has spoken up. */
  private hatHeard = false;
  private ring = new PostmarkRing();
  private pose: Pose = ROUTES[0].poseAt(0);
  private caster = new Raycaster();
  private aimPoint = new Vector3();
  private respawn = 0;
  private spawned = 0;
  private lastLevel: Level = 'ground';
  private hatMourned = false;
  private golden = new GoldenPlan(Math.random, CONFIG.waves[0]);
  private critterIn = 0;
  private frankIn = 0;
  /** The animals still to come before one comes round again. */
  private animals: CritterKind[] = [];
  private time = 0;
  /** A click that came just too early; it fires as soon as the cannon can. */
  private queued = false;
  /** Seconds until the next parcel while the button stays down. Null when it did not go down for a shot. */
  private holding: number | null = null;

  constructor(private renderer: WebGLRenderer, private input: AimInput, private sound: Sound) {
    this.seat.root.add(this.cannon.root, this.button.root);
    this.camera.add(this.seat.root);
    this.scene.add(this.camera);
    // On an open page a phone presses the main button; the mouse never gets here then.
    input.onFire = () => this.sheet.press() || this.pressTalk() || this.skipTwist() || this.skipEnding() || this.skipLaugh() || this.shoot();
    input.onReload = () => {
      if (!this.round.reload()) return;
      this.sound.reload(this.settings.speed);
      this.radio.learned('reloadKey');
    };
    input.onPause = () => (this.talk ? this.talk.skip() : this.skipTwist() || this.skipEnding() || this.togglePause());
    input.onChoose = (reply) => this.talk?.press(reply);
    input.onMute = () => this.settings.toggleMute();
    sound.onCue = (cue, pan) => this.captions.hear(cue, pan);
    this.settings.onChange = () => this.applySettings();
    this.applySettings();
    input.onLost = () => this.round.state === 'playing' && this.togglePause();
    window.addEventListener('blur', () => input.onLost());
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.warmUp();
    this.menu();
  }

  private get calm() {
    return this.settings.values.motion === 'less' || reduced.matches;
  }

  private applySettings() {
    const { values, volume } = this.settings;
    this.sound.volume = volume;
    setOutlineStrength(values.outlines === 'strong');
    document.documentElement.classList.toggle('large', values.text === 'large');
    document.documentElement.classList.toggle('calm', values.motion === 'less');
    this.captions.on = values.captions === 'on';
    if (!this.captions.on) this.captions.clear();
  }

  /** Draws one of everything while the start page loads, so the first elf causes no stutter. */
  private warmUp() {
    const { stops } = ROUTES[0];
    const elf = new ElfBrain(Math.random, stops[0], { carrying: true });
    const skitter = new ElfBrain(Math.random, stops[0], { kind: 'skitter', golden: true });
    const wick = new ElfBrain(Math.random, stops[0], { kind: 'wick' });
    const hatstand = new ElfBrain(Math.random, stops[0], { kind: 'hatstand' });
    const stacker = new ElfBrain(Math.random, stops[0], { kind: 'stacker' });
    elf.state = skitter.state = wick.state = hatstand.state = stacker.state = 'exposed';
    const views: { root: Object3D; update(dt: number, eye: { x: number; z: number }): void }[] = [
      new ElfView(elf, 0),
      new ElfView(skitter, 1),
      new ElfView(wick, 2),
      new ElfView(hatstand, 0),
      new ElfView(stacker, 1),
      ...(['raccoon', 'hare', 'badger'] as const).map((kind) => new CritterView(new CritterBrain(kind, stops[0], 0, 1))),
      new OwlView(new OwlBrain(stops[0], new SnowLoad(stops[0], 0, 1))),
      new FrankView(new FrankBrain(Math.random, stops[0], () => [])),
      new BossView(new BossBrain(Math.random, stops[0])),
      new ThimbleView(new ThimbleBrain(Math.random, stops[0])),
      new FrankerView(new FrankerBrain(Math.random, stops[0])),
    ];
    for (const view of views) {
      view.update(0, this.pose);
      this.scene.add(view.root);
    }
    this.cannon.wear('all');
    for (const region of ROUTES.keys()) {
      this.enter(region);
      this.aim();
      this.renderer.render(this.scene, this.camera);
    }
    // The barn, seen from inside with every elf's colours in view.
    this.enter(CONFIG.barn.wave.region);
    const ride = new BarnRide(Math.random);
    this.barn.root.visible = true;
    for (const t of [0, 5]) {
      ride.t = t;
      this.barn.update(ride);
      this.pose = ride.pose;
      this.aim();
      this.renderer.render(this.scene, this.camera);
    }
    this.barn.root.visible = false;
    for (const view of views) this.scene.remove(view.root);
    this.addChase();
    this.updateChase(0);
    this.environment.update(0, 0, this.pose);
    this.aim();
    this.renderer.render(this.scene, this.camera);
    this.clearField();
  }

  /** Moves the game to a region. */
  private enter(region: number, chase = false) {
    this.route = ROUTES[region];
    this.environment = chase ? this.road : this.environments[region];
    this.environment.show([...this.environments, this.road]);
    this.button.root.visible = region > 0;
    this.pose = this.route.poseAt(0);
    this.environment.update(0, this.time, this.pose);
  }

  private menu() {
    this.round.state = 'ready';
    this.enter(0);
    this.clearField();
    this.startPage();
  }

  private startPage() {
    this.sheet.start(this.progress, (wave) => this.start(wave), this.jump ?? this.jumpTalk?.wave ?? (this.jumpTwist ? 'Boss 3' : this.jumpEnding === 'opening' ? '1.1' : this.jumpEnding ? 'Boss 4' : null), () => this.startBarn(), () => this.sheet.settings(this.settings, () => this.startPage()), () => this.workshop(), this.settings.difficulty.escapes, this.heard.has(SCRIPTS.opening) ? () => this.start(0, false, true) : undefined);
  }

  private workshop() {
    const wear = ({ id }: { id: SkinId }) => {
      this.skins.wear(id);
      this.cannon.wear(this.skins.worn);
      this.cannon.fire();
    };
    this.sheet.workshop(this.skins, wear, () => this.startPage());
  }

  /** Everything that stops a parcel. */
  private get blocks() {
    const { blocks } = this.environment;
    return this.ride ? [...this.barn.blocks, ...blocks] : blocks;
  }

  private clearField(keepBranches = false) {
    this.ride = null;
    this.talk = this.nextTalk = null;
    this.box.close();
    this.barn.root.visible = false;
    if (this.environment instanceof Environment) this.environment.snowing = true;
    for (const e of this.elves) this.scene.remove(e.view.root);
    this.elves.length = 0;
    for (const f of this.franks) this.scene.remove(f.view.root);
    this.franks.length = 0;
    if (this.boss) this.scene.remove(this.boss.view.root);
    this.boss = null;
    this.leaveTwist();
    this.leaveEnding();
    this.cannon.wear(this.skins.worn);
    if (this.thimble) this.scene.remove(this.thimble.view.root);
    this.thimble?.view.dispose();
    this.thimble = null;
    if (this.franker) this.scene.remove(this.franker.view.root, this.franker.view.yard);
    this.franker = null;
    this.cannon.single = false;
    if (this.chase) this.scene.remove(this.chase.view.root);
    this.chase = this.road.run = null;
    this.effects.wind = 0;
    this.removeCritter();
    this.endLaugh();
    this.effects.clear();
    if (!keepBranches) this.loadBranches();
    for (const l of this.environment.lights) l.reset();
    this.hud.hush();
    this.captions.clear();
    this.hats = null;
    for (const s of this.sticks) this.scene.remove(s.root);
    this.ring.hide();
    this.queued = false;
    this.holding = null;
  }

  /** Off through the barn. Its far doors open onto the next wave. */
  private startBarn() {
    this.sound.unlock();
    const { wave } = CONFIG.barn;
    this.enter(wave.region);
    this.clearField();
    this.round.start(wave, this.settings.difficulty);
    this.finished = false;
    this.endDelay = 0;
    this.layClues();
    this.ride = new BarnRide(Math.random, this.round.difficulty);
    this.barn.root.visible = true;
    this.button.root.visible = false;
    this.sheet.hide();
    this.radio.startRound();
    this.toveDue = false;
    this.updateRide(0);
    this.sound.bells(3);
  }

  private updateRide(dt: number) {
    const ride = this.ride!;
    const before = { ...ride.doors, t: ride.t };
    const { elves, raccoon } = ride.update(dt);
    this.pose = ride.pose;
    this.barn.update(ride);
    if (this.environment instanceof Environment) this.environment.snowing = !ride.inside;
    if ((ride.doors.front > 0 && !before.front) || (ride.doors.back > 0 && !before.back)) this.sound.doors(0);
    for (const brain of elves) {
      this.addElf(brain);
      this.sound.giggle(this.panOf(brain.spot));
    }
    if (raccoon) {
      this.critter = { brain: raccoon, view: new CritterView(raccoon) };
      this.scene.add(this.critter.view.root);
      this.sound.chitter(this.panOf(raccoon));
    }
    // Something is in there already.
    if (before.t < 0.9 && ride.t >= 0.9) this.sound.giggle(0);
    if (before.t < 3.2 && ride.t >= 3.2) this.say('Who needs this many pigeonholes?', 'Tove');
  }

  /** The sledge has arrived: the next wave begins right here, with the points and the combo so far. */
  private leaveBarn() {
    // The last parcel lands first.
    if (this.effects.busy) return;
    const { score, streak } = this.round;
    this.start(CONFIG.waves.findIndex((w) => w.name === CONFIG.barn.before), true);
    this.round.score = score;
    this.round.streak = this.round.bestStreak = streak;
    this.button.boarding = 0.7;
  }

  /** `wave` counts through `WAVES`. `arriving` from the barn, the view stays exactly as it is. */
  start(wave = this.waveIndex, arriving = false, opening = wave === 0 && !this.jumpTalk && !this.heard.has(SCRIPTS.opening)) {
    this.sound.unlock();
    this.enter(WAVES[wave].region, WAVES[wave].chase);
    this.clearField(arriving);
    this.waveIndex = wave;
    this.round.start(WAVES[wave], this.settings.difficulty);
    this.layClues();
    this.lastDashDone = false;
    this.finished = false;
    this.endDelay = 0;
    this.respawn = 0.4;
    this.spawned = 0;
    this.hatMourned = this.hatHeard = false;
    this.golden = new GoldenPlan(Math.random, WAVES[wave], new URLSearchParams(location.search).has('golden'));
    this.critterIn = CONFIG.critter.first;
    this.animals = [];
    this.frankIn = CONFIG.frank.first;
    this.sheet.hide();
    this.blocked = this.emptied = 0;
    this.toveDue = false;
    this.asked = this.called = false;
    this.button.reset();
    this.button.keepsake = !!this.round.wave.keepsake;
    this.radio.startRound();
    // The lights on the machine have to be read.
    const { challenge } = this.round.wave;
    if (challenge) this.openChallenge(challenge);
    else if (!this.round.wave.franker && !opening) this.say(this.round.wave.title);
    if (this.round.wave.chase) this.addChase();
    else if (this.round.wave.thimble) this.addThimble();
    else if (this.round.wave.franker) this.addFranker();
    else if (this.round.wave.boss) this.addBoss();
    this.nextTalk = this.jumpTalk?.wave === this.round.wave.name ? this.jumpTalk : this.talkAt(0);
    if (this.jumpTwist && this.thimble) {
      this.nextTalk = null;
      this.thimble.brain.giveUp();
      this.hitThimble(new Vector3(this.thimble.brain.x, 1.2, this.thimble.brain.z));
    }
    if (this.jumpEnding && this.franker) {
      this.nextTalk = null;
      this.franker.brain.spend();
      this.round.win();
      // Only the first of them is followed by the ledger.
      this.finished = this.jumpEnding !== 'mittens';
      this.startEnding(this.jumpEnding);
    }
    if (opening) {
      // The clock waits for it.
      this.round.state = 'ready';
      this.startEnding('opening');
    }
  }

  /** One line, and off we go. Nobody says anything else on the way. */
  private openChallenge({ line, who, hats }: NonNullable<Wave['challenge']>) {
    this.say(line, who);
    const words = line.split(' ').length;
    if (who === 'Odile') this.sound.radio(words);
    else this.sound.chatter(words, who);
    this.called = this.hatMourned = true;
    if (hats) this.hats = new HatTurns(Math.random);
  }

  update(dt: number) {
    // Only the playing itself: scenes and conversations wait for the player as it is.
    if (this.round.state === 'playing') dt *= this.settings.speed;
    this.time += dt;
    if (this.nextTalk) this.openTalk();
    if (this.talk) this.updateTalk(dt);
    else if (this.round.state !== 'paused') {
      const golden = this.round.golden > 0;
      this.round.update(dt);
      if (golden && this.round.golden === 0) this.sound.express(0);
      if (this.ride) this.updateRide(this.round.state === 'playing' ? dt : 0);
      else if (!this.round.wave.boss) this.travel();
      if (this.queued && !this.round.coolingDown) this.fire();
      this.keepFiring(dt);
      if (this.twist) this.updateTwist(dt);
      if (this.ending) this.updateEnding(dt);
      if (this.boss) this.updateBoss(dt);
      else if (this.thimble) this.updateThimble(dt);
      else if (this.franker) this.updateFranker(dt);
      else if (this.chase) this.updateChase(dt);
      else {
        if (this.hats) this.updateHats(this.hats, dt);
        else if (this.round.state === 'playing' && !this.ride && !this.nextTalk) this.updateSpawning(dt);
        this.updateCritter(dt);
        this.updateFranks(dt);
      }
      this.updateElves(dt);
      for (const { load, view } of this.loads) {
        load.update(dt);
        view.update(dt);
      }
      for (const l of this.environment.lights) l.update(dt);
      if (this.laugh) this.updateLaugh(dt);
      this.effects.update(dt);
      this.updateRadio(dt);
      this.button.update(dt);
      this.cannon.update(dt, this.aimPoint, this.twist || this.ending ? this.ending?.view.ammo ?? CONFIG.cannon.magazine : this.round.ammo, this.round.reloadLeft);
      // Without a reload it is over once the last one has landed.
      if (this.round.state === 'playing' && this.round.wave.challenge?.parcels && this.round.ammo === 0 && !this.effects.busy) this.round.finish();
      // The last parcel may still be in the air when the clock runs out.
      if (this.round.state === 'over' && this.ride) this.leaveBarn();
      else if (this.round.state === 'over' && !this.finished) this.finish(dt);
    }
    this.environment.update(dt, this.time, this.pose);
    this.easing = Math.max(0, this.easing - dt / 0.4);
    this.aim();
    this.twist?.view.aim(this.camera);
    this.ending?.view.aim(this.camera);
    this.updateRing();
    if (this.round.state !== 'paused') this.captions.update(dt);
    this.hud.update(dt, this.round, this.input.aim, this.bossHits());
    this.renderer.render(this.scene, this.camera);
  }

  /** What is still to be said on arriving at a stop of this wave. */
  private talkAt(stop: number) {
    // Opened directly, it has been heard at the start already.
    if (this.jumpTalk) return null;
    return TALKS.find((t) => t.wave === this.round.wave.name && t.stop === stop && !this.heard.has(t)) ?? null;
  }

  /** The clock stands still from here on; score, combo, parcels and reload keep as they are. */
  private openTalk() {
    if (this.round.state !== 'playing' || this.effects.busy || !this.nextTalk) return;
    this.talk = new Conversation(this.nextTalk, this.calm);
    this.nextTalk = null;
    this.round.state = 'talking';
    this.queued = false;
    this.hud.hush();
    // He cannot sit on the sledge and stand in the picture.
    this.button.root.visible = false;
    this.box.open(this.talk);
  }

  private updateTalk(dt: number) {
    const talk = this.talk!;
    const { words, line } = talk;
    talk.update(dt);
    if (talk.words > words) this.sound.syllable(line.who);
    this.box.update(talk, this.input.aim);
    // Confetti still settles. The cannon waits where it was, see `aim`.
    this.effects.update(dt);
    this.cannon.update(dt, this.aimPoint, this.round.ammo, this.round.reloadLeft);
    if (!talk.done) return;
    this.heard.add(talk.talk);
    this.talk = null;
    this.easing = 1;
    this.box.close();
    this.button.root.visible = this.round.wave.region > 0;
    this.round.state = 'playing';
    this.respawn = CONFIG.elf.respawnDelay;
    if (talk.talk.speakers) this.sound.squeal();
    // What he just talked about.
    if (this.round.wave.keepsake && !this.round.wave.boss && talk.talk.wave === this.round.wave.name) this.button.showBow();
    this.sound.bells(1);
    if (this.round.elapsed === 0 && !this.round.wave.franker) this.say(this.round.wave.title);
  }

  /** False when nobody is talking, so the press is a shot. */
  private pressTalk() {
    if (!this.talk) return false;
    const at = this.box.at(this.input.aim);
    if (at === 'skip') this.talk.skip();
    else this.talk.press(at);
    return true;
  }

  /** Somebody is laughing at a lost wave. */
  private laugh: { state: Laugh; brain: ElfBrain; view: ElfView } | null = null;

  private startLaugh() {
    // The last one about, if he has his hands free.
    const last = this.elves.at(-1)?.brain;
    const brain = new ElfBrain(Math.random, last?.stop ?? this.route.stops[0], { kind: last?.kind === 'skitter' ? 'skitter' : 'pincher' });
    const { x, z, yaw, up = 0 } = this.pose;
    const [right, near] = CONFIG.laugh.at;
    // From a hill he would be below the picture.
    const ahead = near + Math.max(0, up);
    brain.x = x + Math.cos(yaw) * right - Math.sin(yaw) * ahead;
    brain.z = z - Math.sin(yaw) * right - Math.cos(yaw) * ahead;
    brain.state = 'laughing';
    const view = new ElfView(brain, 0);
    view.root.visible = false;
    this.laugh = { state: new Laugh(), brain, view };
    this.scene.add(view.root);
  }

  private updateLaugh(dt: number) {
    const { state, brain, view } = this.laugh!;
    const before = state.up;
    if (state.update(dt)) this.sound.laugh(this.panOf(brain));
    view.update(dt, this.pose);
    view.root.visible = state.up > 0;
    view.root.position.y -= (1 - state.up) * 2.3;
    if (before === 0 && state.up > 0) {
      const at = new Vector3(brain.x, 0.2, brain.z);
      this.effects.snow(at, 26);
      this.sound.flump(this.panOf(brain));
    }
  }

  private endLaugh() {
    if (this.laugh) this.scene.remove(this.laugh.view.root);
    this.laugh = null;
  }

  /** False when nobody is laughing, or he is there already. */
  private skipLaugh() {
    return !!this.laugh && !this.finished && this.laugh.state.skip();
  }

  /** Where the view looks, where it was during a conversation, and how much of that is left: 1 to 0. */
  private looking = { x: 0, y: 0 };
  private held = { x: 0, y: 0 };
  private easing = 0;
  private endDelay = 0;
  private finished = false;
  private finish(dt: number) {
    this.endDelay += dt;
    if ((this.twist && !this.twist.scene.done) || (this.ending && !this.ending.scene.done)) return;
    if (this.round.won && this.chase ? !this.chase.brain.over : this.endDelay < (this.twist || this.ending ? 0 : this.round.won ? (this.franker ? CONFIG.franker : CONFIG.boss).farewell : 0.7)) return;
    if (this.round.failed && laughsAt(this.round.wave)) {
      if (!this.laugh) this.startLaugh();
      if (!this.laugh!.state.done) return;
    }
    this.finished = true;
    this.hud.hush();
    const { round, waveIndex: wave } = this;
    this.sound.finish(round.stars);
    const won = round.stars > 0 && !this.progress.best[wave].stars ? prize(round.wave.name) : undefined;
    const newBest = this.progress.record(wave, round.stars, round.score);
    const next = CONFIG.waves[wave + 1];
    const barn = next?.name === CONFIG.barn.before;
    this.sheet.results(round, newBest, barn ? CONFIG.barn.wave : next, {
      next: () => (barn ? this.startBarn() : this.start(wave + 1)),
      again: () => this.start(wave),
      menu: () => this.menu(),
      morning: this.franker && round.won ? () => this.startEnding('morning') : undefined,
      prize: won && {
        ...won,
        wear: () => {
          this.skins.wear(won.id);
          this.cannon.wear(this.skins.worn);
        },
      },
    });
  }

  private say(text: string, who?: string) {
    const seconds = readingTime(text);
    this.radio.hold(seconds);
    this.hud.say(text, seconds, who);
  }

  /** Someone on Tove's side speaks, if this is a good moment. */
  private radioCue(cue: Cue) {
    if (this.round.wave.challenge) return;
    // Odile stays off the air in the barn.
    if (this.ride) return;
    // Whatever happens, the wave's introduction goes first.
    if (!this.round.wave.boss && this.round.elapsed < CONFIG.radio.intro[0]) return;
    const line = this.radio.cue(cue);
    if (!line) return;
    const words = line.split(' ').length;
    const who = speaker(cue);
    this.hud.say(line, readingTime(line), who);
    if (who === 'Hobb') this.sound.announce(words);
    else if (who !== 'Odile') this.sound.chatter(words, who);
    else this.sound.radio(words);
  }

  private updateRadio(dt: number) {
    this.radio.update(dt);
    const { round, boss } = this;
    if (this.ride) return;
    if (boss?.brain.state === 'defeated' && boss.brain.t > 2.9) this.radioCue('labels');
    if (round.state !== 'playing') return;
    if (this.chase?.brain.state === 'salvo') this.radioCue('crew');
    if (this.chase?.brain.state === 'steering') this.radioCue('captain');
    if (round.wave.boss) {
      if (this.thimble) this.thimbleRadio(this.thimble.brain);
      if (this.franker) this.frankerRadio(this.franker.brain);
      if (round.timeLeft < CONFIG.radio.hurry && !round.held) this.radioCue('hurry');
      return;
    }
    if (this.toveDue && !this.radio.busy) {
      this.toveDue = false;
      this.say(round.wave.willing ? 'Delivered. Definitely.' : 'Delivered. I think.', 'Tove');
    }
    if (round.elapsed < CONFIG.radio.intro[1]) this.radioCue(`wave ${round.wave.name}` as Cue);
    if (round.wave.mailboxes && this.pose.stop === 1 && !this.pose.gliding) this.radioCue('mailboxes');
    if (round.wave.stampTalk && !this.asked && this.pose.stop > 0 && !this.pose.gliding) {
      this.asked = true;
      this.button.showStamp();
      this.radio.sulk(20);
    }
    if (round.wave.oldNames && !round.wave.stampTalk && this.pose.stop > 0 && !this.pose.gliding) this.radioCue('old names');
    if (round.wave.frightened && this.pose.stop === 2 && !this.pose.gliding) this.radioCue('enough');
    if (round.wave.hobb && this.pose.stop === 2 && !this.pose.gliding && this.pose.progress > (round.wave.hobb === 'myself' ? 0.62 : 0.25)) this.radioCue(round.wave.hobb);
    if (this.emptied >= 3) this.radioCue('reloadKey');
    for (const { brain } of this.elves) {
      if (round.wave.wicks && brain.state === 'hidden' && this.environment.lights.some((l) => l.ready && l.stop === brain.stop && l.beside.some((b) => b.cover === brain.cover))) this.radioCue('lantern');
      if (brain.state !== 'exposed') continue;
      if (brain.carrying) this.radioCue(brain.golden ? 'golden' : 'stolen');
      if (brain.willing && !this.called && !this.radio.busy && round.elapsed > CONFIG.radio.intro[1]) {
        this.called = true;
        this.say('Over here! I live here!', 'Elf');
      }
      if (this.waveIndex > 0 && this.loads.some(({ load }) => load.ready && load.stop === brain.stop && load.covers(brain))) this.radioCue('branch');
    }
  }

  /** Moves the sledge along the route and handles leaving and arriving. */
  private travel() {
    const before = this.pose;
    this.pose = this.route.poseAt(this.round.elapsed);
    const { stops } = this.route;
    const { gliding, leaving, stop, left } = this.pose;
    this.round.gliding = gliding;
    if (gliding && !before.gliding) {
      // Whoever is still about slips off, without counting as an escape.
      for (const e of this.elves) if (e.brain.hittable || e.brain.state === 'hidden') e.brain.flee();
      this.critter?.brain.flee();
      for (const f of this.franks) f.brain.leave();
      // Before a conversation nobody races along, so the snow is empty when it starts.
      if (!leaving && !this.talkAt(stop) && !this.hats) {
        this.addRunner(this.route.runnerPath(stop), stop);
        this.radioCue('race');
      }
      this.sound.bells(CONFIG.glide.time);
    } else if (!gliding && before.gliding) {
      for (const e of this.elves) if (e.brain.stop !== stops[stop]) e.brain.state = 'gone';
      this.removeCritter();
      for (const f of this.franks) f.brain.state = 'gone';
      this.frankIn = CONFIG.frank.first;
      this.respawn = CONFIG.elf.respawnDelay;
      this.nextTalk = this.talkAt(stop);
    } else if (stop === stops.length - 1 && !gliding && left < CONFIG.lastDash && !this.lastDashDone && !this.hats) {
      this.lastDashDone = true;
      this.addRunner(this.route.lastDashPath(), stop);
    }
  }

  private addRunner(run: Run, stop: number) {
    const brain = this.createBrain(stop, true, true);
    brain.runIn(run);
    this.addElf(brain);
  }

  /** Whoever is new in a wave comes out first. A Wick is too slow to race the sledge. */
  private pickKind(running: boolean): ElfKind {
    if (this.round.wave.willing && this.spawned === 0) return 'pincher';
    if (!this.round.wave.frightened) return this.rollKind(running);
    // The first is the one everybody knows, so his fear stands out. After that a crew of different types.
    if (this.spawned === 0) return 'pincher';
    const about = (kind: ElfKind) => this.elves.some((e) => e.brain.kind === kind && (e.brain.hittable || e.brain.state === 'hidden'));
    let kind = this.rollKind(running);
    for (let i = 0; i < 4 && about(kind); i++) kind = this.rollKind(running);
    return kind;
  }

  private rollKind(running: boolean): ElfKind {
    const { skitters = 0, wicks = 0, hatstands = 0, stackers = 0, crossings } = this.round.wave;
    if (this.spawned === 0 && crossings) return 'pincher';
    if (this.spawned === 0 && stackers) return 'stacker';
    if (this.spawned === 0 && hatstands) return 'hatstand';
    if (this.spawned === 0 && (wicks || skitters)) return wicks ? 'wick' : 'skitter';
    const roll = Math.random();
    if (roll < wicks) return running ? 'pincher' : 'wick';
    if (roll < wicks + skitters) return 'skitter';
    if (roll < wicks + skitters + hatstands) return running ? 'pincher' : 'hatstand';
    // Two towers in one gap would hide each other.
    const towering = this.elves.some((e) => e.brain.tower !== null);
    return roll < wicks + skitters + hatstands + stackers && !running && !towering ? 'stacker' : 'pincher';
  }

  /** The newest level comes first, and the next elf usually shows up on a different one from the last. */
  private pickLevel(kind: ElfKind, running: boolean): Level {
    const levels = this.round.wave.levels ?? ['ground'];
    // A lantern, a hat on a stick or a tower of parcels needs the side of a tree.
    if (running || !handsFree(kind)) return 'ground';
    // Where a new type is introduced, the ground shows best what he does.
    const { skitters, wicks, crossings, frightened, willing } = this.round.wave;
    if (this.spawned === 0) return skitters || wicks || crossings || frightened || willing ? 'ground' : levels.at(-1)!;
    const others = levels.filter((l) => l !== this.lastLevel);
    const choices = others.length && Math.random() < CONFIG.levels.change ? others : levels;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  private createBrain(stop: number, carrying: boolean, running = false, golden = false) {
    const { pace, dash, crossings, frightened, willing } = this.round.wave;
    const picked = this.pickKind(running);
    const kind = golden && !handsFree(picked) ? 'pincher' : picked;
    const brain = new ElfBrain(Math.random, this.route.stops[stop], {
      kind,
      occupied: this.occupied,
      avoid: this.elves.filter((e) => e.brain.stop === this.route.stops[stop]).map((e) => e.brain.cover),
      // Nobody steals any more.
      carrying: carrying && !willing && handsFree(kind),
      golden,
      pace: pace[stop],
      dashPace: dash,
      crossings,
      level: this.pickLevel(kind, running),
      levels: this.round.wave.levels,
      afraid: frightened,
      willing,
      delight: this.round.wave.delight,
      difficulty: this.round.difficulty,
    });
    this.lastLevel = brain.level;
    return brain;
  }

  /** The ring marks whoever is about to get away, but never points at an elf the player cannot see. */
  private updateRing() {
    const target =
      this.round.state === 'playing' && !this.ride &&
      this.elves
        .filter((e) => e.brain.hittable && e.brain.state !== 'cornered' && (!e.brain.turn || e.brain.ringLeft < e.brain.ringTotal * CONFIG.hatTurns.ring) && inSight(this.camera.position, this.blocks, e.brain))
        .sort((a, b) => a.brain.ringLeft - b.brain.ringLeft)[0];
    // A raised stamp is as urgent as a closing ring, and counts down in seconds of its own.
    const frank = this.round.state === 'playing' && this.franks.map((f) => f.brain).filter((f) => f.threatens).sort((a, b) => a.left - b.left)[0];
    if (frank && (!target || frank.left * frank.duration < target.brain.ringLeft)) {
      const { x, y, z } = frank.slot;
      const at = this.onScreen(new Vector3(x, y, z));
      const top = this.onScreen(new Vector3(x, y + 1.3, z));
      return this.ring.show(at.x, at.y, ((top.y - at.y) / 2) * innerHeight, frank.left);
    }
    if (!target) return this.ring.hide();
    const { x, y, z, ringLeft, ringTotal, tuning } = target.brain;
    // Wide enough for a tower of parcels.
    const [middle, height] = target.brain.tower === null ? [0.85, 1.85] : [1.35, 2.95];
    const at = this.onScreen(new Vector3(x, y + middle * tuning.scale, z));
    const top = this.onScreen(new Vector3(x, y + height * tuning.scale, z));
    this.ring.show(at.x, at.y, ((top.y - at.y) / 2) * innerHeight, ringLeft / ringTotal);
  }

  private onScreen(at: Vector3) {
    return at.project(this.camera);
  }

  private aim() {
    // Nothing moves behind a conversation. Afterwards the view catches up with the crosshair.
    if (!this.talk) {
      if (this.easing === 0) Object.assign(this.looking, this.input.aim);
      else for (const axis of ['x', 'y'] as const) this.looking[axis] = this.input.aim[axis] + (this.held[axis] - this.input.aim[axis]) * this.easing ** 2 * (3 - 2 * this.easing);
    } else Object.assign(this.held, this.looking);
    const { x, y } = this.looking;
    // The view follows the aim a little; it never turns freely.
    const { pose } = this;
    const bump = this.calm ? 0 : pose.gliding ? Math.sin(pose.progress * Math.PI) : this.chase ? (0.5 * this.chase.brain.speed) / CONFIG.run.speed : 0;
    this.camera.position.set(pose.x, CONFIG.eyeHeight + (pose.up ?? 0) + Math.sin(this.time * 17) * 0.02 * bump, pose.z);
    this.camera.rotation.set(-0.075 + (pose.tilt ?? 0) + y * 0.012, pose.yaw - x * 0.02, -0.05 * bump, 'YXZ');
    this.camera.updateMatrixWorld();
    this.caster.setFromCamera(new Vector2(x, y), this.camera);
    this.caster.ray.at(16, this.aimPoint);
  }

  /** The player pressed the button. */
  private shoot() {
    this.holding = this.holdTime;
    this.fire();
  }

  private get holdTime() {
    return this.round.nonstop ? CONFIG.cannon.rush : CONFIG.cannon.hold;
  }

  /** More parcels for as long as the button stays down, if the player wants that. */
  private keepFiring(dt: number) {
    if (this.holding === null) return;
    const wanted = this.settings.values.hold === 'on' || this.round.nonstop;
    if (!this.input.held || !wanted || this.round.state !== 'playing' || this.round.single) {
      this.holding = null;
      return;
    }
    this.holding -= dt;
    // An empty cannon stays quiet; she goes on when she is loaded.
    if (this.holding > 0 || this.round.reloadLeft > 0 || this.nextTalk) return;
    this.holding = this.holdTime;
    this.fire();
  }

  private fire() {
    // Someone is about to speak, and waits only for the parcel in the air.
    if (this.nextTalk) return;
    if (this.round.coolingDown) {
      this.queued = true;
      return;
    }
    this.queued = false;
    // A shot goes where the crosshair is.
    this.easing = 0;
    if (!this.round.fire()) {
      if (this.round.state === 'playing') this.sound.dry();
      return;
    }
    this.aim();
    const trees = this.blocks;
    const loads = this.loads.map((l) => l.load);
    const help = this.round.difficulty.reach;
    const shot = this.chase
      ? resolveRunShot(this.caster.ray, trees, this.chase.brain, help)
      : this.boss
      ? resolveBossShot(this.caster.ray, trees, this.boss.brain, loads, help)
      : this.thimble
      ? resolveThimbleShot(this.caster.ray, trees, this.thimble.brain, loads, help)
      : this.franker
      ? resolveFrankerShot(this.caster.ray, trees, this.franker.brain, help)
      : resolveShot(this.caster.ray, trees, this.elves.map((e) => e.brain), this.critter ? [this.critter.brain] : [], loads, this.environment.lights, this.franks.map((f) => f.brain), this.hats?.hats);
    this.cannon.fire();
    this.sound.fire(Math.min(CONFIG.cannon.magazine, this.round.ammo));
    if (this.round.reloadLeft > 0) {
      this.sound.reload(this.settings.speed);
      this.emptied++;
      this.radioCue('empty');
    }
    if (shot.surface === 'elf') shot.elf!.startle();
    if (shot.surface === 'dodged') this.chase!.brain.duck();
    if (shot.sailor !== undefined) this.chase!.brain.startle(shot.sailor);
    else if (shot.surface === 'boss') (this.franker?.brain ?? this.foe!).startle();
    shot.critter?.startle();
    shot.frank?.startle();
    const { single } = this.round;
    const golden = this.round.golden > 0;
    const land = () => {
      // Whatever it hits, Button gets the last one back.
      if (single && this.franker && shot.surface !== 'boss') this.franker.fetched = CONFIG.franker.fetch;
      const at = this.onScreen(shot.point.clone());
      if (shot.surface === 'stolen') return this.recoverParcel(shot.elf!, shot.point);
      if (shot.load) return this.hitBranch(shot.load, shot.point, false, golden);
      if (shot.light) return this.hitLantern(shot.light, shot.point);
      if (shot.sailor !== undefined) return this.hitSailor(shot.sailor, shot.point);
      if (shot.surface === 'dodged') {
        this.round.miss();
        this.sound.miss();
        this.hud.popup('Ducked', at.x, at.y + 0.08, 'miss');
        return;
      }
      if (shot.frank) return this.jamFrank(shot.frank, shot.point);
      if (shot.surface === 'helper') {
        this.round.miss();
        this.sound.miss();
        this.hud.popup('He’s helping!', at.x, at.y + 0.08, 'miss');
        return;
      }
      if (shot.surface === 'brass') {
        this.round.miss();
        this.franker?.view.bump(0.6);
        this.sound.clang(at.x);
        this.hud.popup('Clang', at.x, at.y + 0.08, 'miss');
        return;
      }
      if (shot.surface === 'hull') return this.hitHull(shot.point);
      if (shot.surface === 'boss') return this.franker ? this.hitFranker(shot.point) : this.thimble ? this.hitThimble(shot.point) : this.hitBoss(shot.point);
      if (shot.surface === 'coat') return this.hitCoat(shot.point);
      if (shot.critter) return this.hitCritter(shot.critter, shot.point);
      if (shot.hat) return this.hitHat(shot.hat, shot.point);
      if (shot.falseHat) return this.hitFalseHat(shot.falseHat, shot.point);
      if (shot.surface === 'decoy') return this.hitDecoy(shot.elf!, shot.point);
      if (shot.elf) {
        this.blocked = 0;
        const first = this.round.hits === 0;
        shot.elf.deliver();
        this.effects.confetti(shot.point);
        this.sound.hit(this.round.streak + 1);
        this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.12);
        if (shot.elf.kind === 'stacker') this.topple(shot.elf, at);
        if (first && !this.ride && !this.round.wave.challenge) this.toveDue = true;
        if (this.button.root.visible && this.round.streak === 5) {
          // Not while his friends are afraid.
          if (!this.round.wave.frightened) {
            this.button.cheer();
            this.radioCue('five');
          }
        }
        return;
      }
      this.round.miss();
      if (this.thimble?.brain.state === 'waiting') this.radioCue('properly');
      this.sound.miss(shot.surface === 'tree' || shot.surface === 'crates');
      const ducked = this.elves.filter((e) => e.brain.flinch(shot.point));
      for (const e of ducked) this.sound.gasp(this.panOf(e.brain));
      if (ducked.length) this.radioCue('flinch');
      if (shot.surface === 'sky') return;
      const indoors = this.ride?.inside && shot.surface !== 'tree';
      this.effects.snow(shot.point, shot.surface === 'tree' ? 20 : 12, indoors ? COLORS.hay : undefined);
      if (indoors) this.sound.hay(at.x);
      if (shot.surface === 'tree') {
        this.environment.hitTree(shot.point);
        if (this.route.region.labels) this.sound.rustle(at.x);
        if (++this.blocked >= 2) this.radioCue('pines');
      }
      this.hud.popup(shot.surface === 'tree' || shot.surface === 'crates' ? 'Blocked' : 'Missed', at.x, at.y + 0.05, 'miss');
    };
    this.effects.launch(this.cannon.muzzlePosition(), shot.point, this.seat.size, () => {
      const { scored } = this.round;
      land();
      // A branch tells for itself, once the snow is down.
      if (golden && !shot.load && this.round.scored === scored) this.round.forgive();
    }, shot.surface === 'tree' || shot.surface === 'snow', single ? this.lastParcel() : undefined);
  }

  /** Down comes the tower, all around him. */
  private topple(elf: ElfBrain, at: Vector3) {
    this.sound.topple(at.x);
    this.hud.popup(`Toppled +${this.round.topple()}`, at.x, at.y + 0.3);
    const { scale } = elf.tuning;
    let y: number = CONFIG.tower.base;
    CONFIG.tower.parcels.forEach((h, i) => {
      const box = createStolenParcel(i + 1);
      box.scale.setScalar(scale * 1.15);
      const from = new Vector3(elf.x, elf.y + (y + h / 2) * scale, elf.z);
      y += h;
      // Two to either side, clear of the elf, and a little towards the sledge.
      const { rx, rz } = elf.stop.frames[elf.cover];
      const aside = (i % 2 ? 1 : -1) * (0.9 + i * 0.35);
      const to = new Vector3(elf.x + rx * aside - rz * 0.8, 0.2, elf.z + rz * aside + rx * 0.8);
      this.effects.fly(box, from, to, 0.45 + i * 0.1, 0.6, () => this.effects.snow(to, 8));
    });
  }

  /** The gift sails back to the sledge while the elf dives for cover. */
  private recoverParcel(elf: ElfBrain, from: Vector3) {
    const at = this.onScreen(from.clone());
    // An earlier shot may have taken it, or he ran off, while this parcel was in the air.
    if (!elf.carrying || elf.state === 'escaping' || elf.state === 'gone') {
      this.round.miss();
      this.sound.miss();
      this.hud.popup('Missed', at.x, at.y + 0.05, 'miss');
      return;
    }
    const kind = this.elves.find((e) => e.brain === elf)!.kind;
    elf.loseParcel();
    this.radio.learned(elf.golden ? 'golden' : 'stolen');
    this.effects.snow(from, 8);
    if (elf.golden) this.express();
    else this.sound.recover();
    this.hud.popup(`${elf.golden ? 'Express!' : 'Recovered'} +${this.round.recover()}`, at.x, at.y + 0.12);
    this.effects.fly(elf.golden ? createGoldenParcel() : createStolenParcel(kind), from, this.seat.root.localToWorld(new Vector3(1.1, -1.5, -2.6)), 0.7, 2.2, () => {});
  }

  /** Express goes first: for a few seconds nothing has to be loaded. */
  private express() {
    this.round.express();
    this.sound.express(0, 2);
    this.radioCue('express');
    // Whoever still has the button down goes straight on.
    if (this.input.held) this.holding ??= this.holdTime;
  }

  /** Keeps the turns going in Hats off, and the sticks where the hats are. */
  private updateHats(turns: HatTurns, dt: number) {
    const { stop, gliding, left } = this.pose;
    const here = this.round.state === 'playing' && !gliding && left > CONFIG.hatTurns.up ? this.route.stops[stop] : null;
    const playing = this.elves.filter((e) => e.brain.hittable || e.brain.state === 'hidden' || e.brain.state === 'startled' || e.brain.state === 'retreating');
    if (!here && !gliding && this.round.state === 'playing' && playing.length) {
      // Who is out already gets to finish.
      turns.update(dt, this.route.stops[stop], true, 1, () => true);
    } else {
      const pace = this.round.wave.pace[stop];
      const place = turns.update(dt, here, playing.length > 0, pace, (x, z) => this.occupied(x, z));
      if (place) {
        const { difficulty, wave } = this.round;
        this.addElf(new ElfBrain(Math.random, this.route.stops[stop], { kind: 'hatstand', pace, difficulty, delight: wave.delight, turn: { ...place, up: CONFIG.hatTurns.up } }));
      }
    }
    this.sticks.forEach((s, i) => {
      const hat = (s.hat = turns.hats[i] ?? null);
      if (!hat) return void this.scene.remove(s.root);
      if (!s.root.parent) this.scene.add(s.root);
      s.root.position.set(hat.x, Math.sin(this.time * 5 + i * 2) * 0.03, hat.z);
      s.root.rotation.set(0, Math.atan2(this.pose.x - hat.x, this.pose.z - hat.z), Math.sin(this.time * 3 + i) * 0.05);
    });
  }

  /** Nobody under it. Everybody has a good laugh, and the next turn has to wait. */
  private hitFalseHat(hat: FalseHat, point: Vector3) {
    const at = this.onScreen(point.clone());
    this.round.miss();
    this.sound.miss();
    if (!this.hats?.fooled(hat)) return this.hud.popup('Missed', at.x, at.y + 0.05, 'miss');
    for (const e of this.elves) e.brain.withdraw();
    const flying = createDecoy();
    flying.scale.setScalar(CONFIG.elf.scale);
    this.effects.fly(flying, point.clone().setY(0.2), point.clone().add(new Vector3(0, -1.5, 0)), 0.8, 2.4, () => {});
    this.effects.snow(point, 14);
    this.sound.giggle(at.x);
    this.hud.popup(`Just a hat! -${CONFIG.hatTurns.laugh} s`, at.x, at.y + 0.1, 'away');
  }

  /** It was the hat on the stick. The parcel is wasted, and he minds. */
  private hitDecoy(elf: ElfBrain, point: Vector3) {
    const at = this.onScreen(point.clone());
    this.round.miss();
    this.sound.miss();
    // He may have pulled it in, or lost it already, while the parcel was in the air.
    if (!elf.decoy) return this.hud.popup('Missed', at.x, at.y + 0.05, 'miss');
    elf.loseDecoy();
    const hat = createDecoy();
    hat.scale.setScalar(elf.tuning.scale);
    this.effects.fly(hat, point.clone().setY(0.2), point.clone().add(new Vector3(0, -1.5, 0)), 0.8, 2.4, () => {});
    this.effects.snow(point, 14);
    this.hud.popup('Just a hat', at.x, at.y + 0.1, 'miss');
    // Once a wave is funny; every time is not.
    if (this.hatMourned || this.radio.busy || elf.afraid) return;
    this.hatMourned = true;
    this.say('That was my good hat.', 'Hatstand');
  }

  /** The parcel is wasted and the combo gone. A raccoon also eats into the elf's ring. */
  private hitCritter(critter: CritterBrain, point: Vector3) {
    const at = this.onScreen(point.clone());
    critter.hit();
    this.radioCue(critter.kind);
    this.round.miss();
    this.effects.snow(point, 10);
    if (critter.kind === 'hare') {
      this.sound.miss();
      this.hud.popup('Just a hare', at.x, at.y + 0.08, 'miss');
      return;
    }
    if (critter.kind === 'owl') {
      this.sound.hoot(at.x);
      this.hud.popup('Just an owl', at.x, at.y + 0.08, 'miss');
      return;
    }
    if (critter.kind === 'badger') {
      this.sound.snuffle(at.x);
      this.hud.popup(critter.holding ? 'He sat on it' : 'Just a badger', at.x, at.y + 0.12, 'miss');
      return;
    }
    const { ringPenalty } = CONFIG.critter;
    // Only the elf closest to getting away pays, however many are about.
    const cost = !this.ride && [...this.elves].sort((a, b) => a.brain.ringLeft - b.brain.ringLeft).some((e) => e.brain.loseTime(ringPenalty));
    this.sound.snatch();
    this.hud.popup(cost ? `Raccoon! -${ringPenalty} s` : 'Raccoon!', at.x, at.y + 0.24, 'away');
  }

  private loadBranches() {
    for (const { view } of this.loads) this.scene.remove(view.root);
    if (this.environment === this.road) return void (this.loads = []);
    this.loads = SnowLoad.scatter(this.route.stops, Math.random).map((load) => ({ load, view: new SnowLoadView(load, this.environment.look) }));
    for (const { view } of this.loads) this.scene.add(view.root);
  }

  /** The snow slides off and lands beside the tree. Whoever stands there sees it coming, too late. An owl gets no points for it. */
  private hitBranch(load: SnowLoad, from: Vector3, owl = false, golden = false) {
    // An earlier parcel may have emptied it.
    if (!load.drop()) {
      if (golden) this.round.forgive();
      return void (owl || this.round.miss());
    }
    const { x, z } = load.landing;
    const ground = new Vector3(x, 0.4, z);
    const pan = this.panOf(ground);
    const caught = this.elves.filter((e) => e.brain.stop === load.stop && e.brain.hittable && load.covers(e.brain)).map((e) => e.brain);
    for (const elf of caught) elf.startle();
    const boss = this.foe;
    const bossCaught = !!boss?.weakPoint && load.covers(boss);
    if (bossCaught) boss.startle();
    this.sound.creak(pan);
    this.effects.snow(from, 8);
    this.effects.fly(createLump(this.environment.look.snow), from, ground, CONFIG.snowLoad.fall, 0, () => {
      for (const elf of caught) elf.snow(load.cover, load.side);
      if (bossCaught) boss.snow(load.cover, load.side);
      const critter = this.critter?.brain;
      const animal = !!critter?.hittable && critter.kind !== 'owl' && critter.stop === load.stop && load.covers(critter);
      if (animal) critter.flee();
      this.sound.flump(pan);
      this.effects.snow(ground, 26);
      const at = this.onScreen(ground.clone());
      if (owl) return void this.elves.some((e) => e.brain.stop === load.stop && e.brain.cover === load.cover && e.brain.lookOut(load.side));
      if (caught.length || bossCaught) this.radio.learned('branch');
      if (caught.length || bossCaught) return this.hud.popup(`Snowed in +${this.round.trick(CONFIG.snowLoad.bonus)}`, at.x, at.y + 0.3);
      if (golden) this.round.forgive();
      // Nobody there, but an elf hiding behind this tree comes to look.
      const curious = this.elves.some((e) => e.brain.stop === load.stop && e.brain.cover === load.cover && e.brain.lookOut(load.side));
      const bossCurious = boss?.cover === load.cover && boss.lookOut(load.side);
      if (!curious && !bossCurious && !animal) this.hud.popup('Nobody there', at.x, at.y + 0.2, 'miss');
    });
  }

  /** The lantern swings and its light finds whoever hides behind a tree beside it. */
  private hitLantern(light: StreetLight, from: Vector3) {
    const at = this.onScreen(from.clone());
    const near = this.elves.map((e) => e.brain).filter((e) => e.stop === light.stop && light.beside.some((b) => b.cover === e.cover));
    const sideOf = (cover: number) => light.beside.find((b) => b.cover === cover)!.side;
    const found = light.ready ? near.find((e) => e.dazzle(sideOf(e.cover))) : undefined;
    // The light falls where someone steps out from behind the tree.
    const cover = found?.cover ?? light.beside[0].cover;
    const { ax, az, rx, rz } = light.stop.frames[cover];
    const out = (light.stop.reach ?? CONFIG.elf.peekReach) * sideOf(cover);
    // An earlier parcel may have set it swinging already.
    if (!light.hit({ x: ax + rx * out, z: az + rz * out })) return this.round.miss();
    this.sound.clang(at.x);
    this.effects.snow(from, 8);
    if (!found) return near.some((e) => e.hittable) || this.hud.popup('Nobody there', at.x, at.y + 0.12, 'miss');
    this.radio.learned('lantern');
    this.hud.popup(`Lit up +${this.round.trick(CONFIG.streetLight.bonus)}`, at.x, at.y + 0.12);
  }

  private layClues() {
    if (this.environment instanceof Environment) this.environment.dark = !!this.round.wave.challenge?.dark;
    if (this.environment instanceof Environment) this.environment.cleared = !!this.round.wave.franker;
    if (this.environment instanceof Environment) this.environment.mailboxes = !!this.round.wave.mailboxes;
    if (this.environment instanceof Environment) this.environment.oldNames = !!this.round.wave.oldNames;
    if (this.environment instanceof Environment) this.environment.crates = !!this.round.wave.levels?.includes('crates');
    if (this.openedMail) this.scene.remove(this.openedMail);
    const { openedMail } = this.round.wave;
    this.openedMail = openedMail ? scatterOpenedMail(this.route.stops, openedMail === 'labels gone') : null;
    if (this.openedMail) this.scene.add(this.openedMail);
  }

  private addBoss() {
    const brain = new BossBrain(Math.random, this.route.stops[0]);
    const view = new BossView(brain);
    view.onSpill = (at) => {
      this.effects.labels(at);
      this.effects.snow(at, 14);
      this.sound.deflate();
    };
    view.update(0, this.pose);
    this.scene.add(view.root);
    this.boss = { brain, view, last: brain.state };
  }

  private updateBoss(dt: number) {
    const { boss } = this;
    if (!boss) return;
    boss.brain.update(dt);
    const { state } = boss.brain;
    if (state !== boss.last) {
      if (state === 'presenting') this.say('My papers!', 'Inspector');
      if (state === 'peeking') this.sound.giggle(this.panOf(boss.brain));
      if (state === 'pausing' && boss.brain.phase === 2) {
        this.sound.yelp(this.panOf(boss.brain));
        this.effects.snow(new Vector3(boss.brain.x, 0.2, boss.brain.z), 14);
      }
      boss.last = state;
    }
    boss.view.update(dt, this.pose);
  }

  /** Whichever boss hides behind trees right now. */
  private get foe(): BossBrain | ThimbleBrain | undefined {
    return this.boss?.brain ?? this.thimble?.brain;
  }

  private bossHits() {
    if (this.franker) return { left: this.franker.brain.hitsLeft, groups: CONFIG.franker.phases.map((p) => p.hits) };
    if (this.thimble) return { left: this.thimble.brain.hitsLeft, groups: CONFIG.thimble.phases.map((p) => p.hits) };
    if (this.boss) return { left: this.boss.brain.hitsLeft, groups: CONFIG.boss.phases.map(() => CONFIG.boss.hits) };
    if (this.chase) return { left: this.chase.brain.hitsLeft, groups: CONFIG.run.phases.map((p) => p.hits) };
    return undefined;
  }

  private addThimble() {
    const brain = new ThimbleBrain(Math.random, this.route.stops[0]);
    const view = new ThimbleView(brain);
    view.update(0, this.pose);
    this.scene.add(view.root);
    this.thimble = { brain, view, last: brain.state };
  }

  private updateThimble(dt: number) {
    const { brain, view, last } = this.thimble!;
    const hats = brain.hats.length;
    brain.update(dt);
    const { state } = brain;
    const pan = this.panOf(brain);
    if (state !== last) {
      if (state === 'reading') this.say('That’s far enough, courier.', 'Thimble');
      if (state === 'shaking') {
        this.sound.creak(pan);
        this.sound.rustle(pan);
      }
      // She does not giggle. Only the paper gives her away.
      if (state === 'peeking' || (state === 'dashing' && brain.shower === 0)) this.sound.rustle(pan);
      this.thimble!.last = state;
    }
    // Somebody behind one of them is terrified, and does it anyway.
    if (brain.hats.length > hats) this.sound.gasp(this.panOf(brain.hats.at(-1)!));
    const tree = brain.stop.trees[brain.showerAt];
    const f = brain.stop.frames[brain.showerAt];
    if (state === 'shaking') this.environment.hitTree(new Vector3(tree.x, 0, tree.z));
    if (brain.shower > 0 && this.round.state !== 'paused') {
      // Between her and the player, as wide as she can lean out.
      const at = new Vector3(tree.x - f.rz * 0.4, 0, tree.z + f.rx * 0.4);
      for (let n = dt * 150; Math.random() < n; n--) this.effects.shed(at, { x: f.rx, z: f.rz }, 3.7);
    }
    view.update(dt, this.pose);
  }

  private thimbleRadio(brain: ThimbleBrain) {
    if (brain.state === 'shaking') this.radioCue('labels fall');
    if (brain.phase === 1 && brain.hats.length) this.radioCue('friends’ hats');
    if (brain.state !== 'waiting') return;
    const [first, second] = CONFIG.thimble.patience;
    if (brain.t > 0.6) this.radioCue('your call');
    if (brain.t > first) this.radioCue('standing still');
    if (brain.t > second) this.radioCue('not running');
  }

  private hitThimble(point: Vector3) {
    const { brain } = this.thimble!;
    const at = this.onScreen(point.clone());
    const result = brain.hit();
    this.sound.hit(this.round.streak + 1);
    this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.16);
    if (result === 'defeated') {
      // No confetti and no last word. She sits down with it.
      this.effects.snow(new Vector3(brain.x, 0.3, brain.z), 14);
      this.hud.hush();
      this.round.win();
      if (this.jumpTwist || !this.heard.has(Twist)) this.startTwist();
      return;
    }
    this.effects.confetti(point);
    if (result === 'hit') return this.radioCue('unopened');
    if (brain.phase === 1) return this.say('Stay inside, all of you!', 'Thimble');
    this.round.held = true;
    this.say('Enough. Hats down, everyone.', 'Thimble');
  }

  private lastParcel() {
    const parcel = createKeepsake();
    parcel.scale.setScalar(1.7);
    return parcel;
  }

  private addFranker() {
    const brain = new FrankerBrain(Math.random, this.route.stops[0]);
    const view = new FrankerView(brain, this.environment.look.snow);
    view.update(0, this.pose);
    this.scene.add(view.root, view.yard);
    // Nothing hangs over the empty yard.
    for (const { view } of this.loads) this.scene.remove(view.root);
    this.loads = [];
    this.franker = { brain, view, last: brain.state, fetched: null, loaded: false };
    // The clock waits for the lights.
    this.round.held = true;
  }

  private updateFranker(dt: number) {
    const franker = this.franker!;
    const { brain, view, last } = franker;
    const F = CONFIG.franker;
    const { lit, sweep } = brain;
    const steps = brain.porters.map((p) => p.steps);
    const letters = (k: number) => Math.ceil(k * 15);
    brain.update(dt);
    const { state } = brain;
    if (letters(brain.lit) !== letters(lit)) this.sound.dry();
    if (state !== last) {
      if (last === 'entering') this.round.held = false;
      if (state === 'raising') {
        this.sound.creak(0);
        if (brain.caller !== null) {
          const { x, y } = F.hatches[brain.caller];
          const at = brain.at({ x: x + F.caller.x, y });
          this.sound.hail(this.panOf(at));
          this.button.point(this.panOf(at));
          if (!this.called && !this.radio.busy && y > 2) {
            this.called = true;
            this.say('That one next! Up there!', 'Elf');
          }
        }
      }
      if (state === 'open') this.sound.squeak(this.panOf(brain.at(F.hatches[brain.next])));
      if (state === 'opening') this.sound.creak(0);
      franker.last = state;
    }
    // Each arm that comes down is a thud of its own.
    F.arms.forEach((x, i) => {
      const from = (brain.direction * x + F.half) / (2 * F.half) * F.sweep + F.fall;
      if (brain.sweep === null || brain.sweep < from || (sweep ?? -1) >= from) return;
      const at = brain.at({ x: F.arms[i], y: 0.8 }, 2);
      this.sound.clunk(this.panOf(at));
      this.effects.snow(new Vector3(at.x, at.y, at.z), 5);
      view.bump(0.35);
    });
    if (brain.porters.some((p, i) => p.steps !== steps[i])) this.sound.clunk(0.1);

    if (state === 'empty' && !franker.loaded) {
      if (brain.t >= F.speaks && brain.t - dt < F.speaks) this.button.showBow();
      if (brain.t >= F.load) {
        franker.loaded = true;
        this.loadLast();
      }
    }
    if (franker.fetched !== null && this.round.state === 'playing') {
      franker.fetched -= dt;
      if (franker.fetched <= 0) {
        franker.fetched = null;
        this.loadLast();
        this.radioCue('got it back');
      }
    }
    view.update(dt, this.pose);
  }

  /** Button lets go of the oldest parcel, and there it is in the rack. */
  private loadLast() {
    this.button.keepsake = false;
    this.round.give();
    this.sound.reload();
  }

  private frankerRadio(brain: FrankerBrain) {
    const { state, t, phase } = brain;
    const F = CONFIG.franker;
    if (state === 'entering' && t > F.remark) this.radioCue('in lights');
    if (state === 'raising' && phase === 0) this.radioCue('arms fall');
    if (state === 'empty') this.radioCue('rack empty');
    if (state === 'empty' && t > F.speaks) this.radioCue('kept this one');
    if (phase === 2 && (state === 'opening' || state === 'waiting')) this.radioCue('don’t look');
    if (state === 'waiting' && t > F.patience) this.radioCue('long enough');
  }

  private hitFranker(point: Vector3) {
    const { brain, view } = this.franker!;
    const at = this.onScreen(point.clone());
    const helped = brain.phase === 1;
    const first = brain.jammed.length === 0;
    const result = brain.hit();
    this.sound.hit(this.round.streak + 1);
    this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.16);
    if (result === 'defeated') {
      // No confetti, and nobody says a thing. He looks at the label.
      this.hud.hush();
      this.round.win();
      if (!this.heard.has(SCRIPTS.mittens)) this.startEnding('mittens');
      return;
    }
    this.sound.jam(at.x);
    this.effects.confetti(point);
    view.bump();
    if (result === 'hit') {
      if (first) this.radioCue('serviced');
      if (helped) this.radioCue('helping');
      return;
    }
    if (brain.phase === 1) return this.radioCue('queue');
    // Only Hobb is left now, and one parcel nobody knows about.
    this.round.held = true;
    this.round.runDry();
    this.queued = false;
    this.cannon.single = true;
  }

  private startTwist() {
    const { brain, view: thimble } = this.thimble!;
    const scene = new Twist(this.calm);
    const view = new TwistView(scene, thimble, this.camera, brain.stop);
    thimble.play(scene);
    this.scene.add(view.root);
    // The view is about to leave the sledge, and they stay on it.
    view.sledge.add(this.seat.root);
    this.twist = { scene, view };
    this.hud.skippable = true;
  }

  private updateTwist(dt: number) {
    const { scene, view } = this.twist!;
    if (scene.done) return;
    const { shot, letters, stamp, line } = scene;
    scene.update(dt);
    const now = scene.line;
    if (now && now.text !== line?.text) this.hud.say(now.text, readingTime(now.text), now.who);
    if (now && (now.text !== line?.text || now.words > line.words)) this.sound.syllable(now.who);
    if (scene.letters > letters) this.sound.scratch();
    if (scene.stamp > 0 && stamp === 0) this.sound.stamp();
    if (scene.shot !== shot) {
      if (shot === 'sitting') this.sound.wind(0.1);
      if (scene.shot === 'clearing') this.sound.wind(1);
    }
    const { shots, mitten } = CONFIG.twist;
    this.button.wondering = scene.shot === 'button' ? scene.t - shots[3].from : null;
    this.cannon.rest(scene.shot === 'rack' ? Math.min(1, Math.max(0, (scene.t - mitten) / 0.6)) : 0);
    this.seat.level = scene.shot === 'button' || scene.shot === 'rack';
    view.update();
    if (scene.shot === 'clearing') this.boardAgain();
    if (!scene.done) return;
    this.heard.add(Twist);
    this.leaveScene();
  }

  /** False when there is nothing to skip, so the press is a shot. */
  private skipTwist() {
    if (!this.twist || this.twist.scene.done) return false;
    const { scene, view } = this.twist;
    scene.skip();
    if (!scene.done) return true;
    // Everything as it is at the end: she stands, the village looks on.
    view.update();
    this.heard.add(Twist);
    this.leaveScene();
    return true;
  }

  /** Cannon and Button belong to the view again. */
  private boardAgain() {
    if (this.seat.root.parent !== this.camera) this.camera.add(this.seat.root);
  }

  private leaveScene() {
    this.boardAgain();
    this.button.wondering = null;
    this.cannon.rest(0);
    this.seat.level = false;
    this.sound.wind(1);
    this.hud.skippable = false;
    this.hud.hush();
  }

  private leaveTwist() {
    if (!this.twist) return;
    this.leaveScene();
    this.scene.remove(this.twist.view.root);
    this.twist = null;
  }

  private startEnding(id: SceneId) {
    this.leaveEnding();
    // It was staged with her as she is.
    this.cannon.wear('plain');
    const scene = new EndingScene(SCRIPTS[id], this.calm);
    this.sheet.hide();
    this.hud.hush();
    this.aim();
    const view = this.stage(scene);
    if (this.environment instanceof Environment) {
      this.environment.sunrise = id === 'mittens' ? 0 : 1;
      this.environment.snowing = id !== 'map';
    }
    this.scene.add(view.root);
    this.ending = { scene, view };
    this.hud.skippable = true;
    this.hud.title = id === 'title' ? 'told' : 'off';
    this.sound.wind(id === 'mittens' ? 1 : id === 'morning' ? 0.3 : 0);
    if (id === 'morning') this.sound.bells(1);
    if (id === 'title') this.sound.title();
    this.updateEnding(0);
  }

  private stage(scene: EndingScene): EndingView {
    const { id } = scene.script;
    if (id === 'opening') return new OpeningView(scene, this.route.poseAt(0));
    if (id === 'title') return new TitleView();
    if (id === 'map') return new MapView(scene);
    const { brain, view } = this.franker!;
    if (id === 'mittens') return new MittensView(scene, view, brain, this.camera);
    if (!brain.spent) brain.spend();
    return new MorningView(scene, view, brain.stop);
  }

  private updateEnding(dt: number) {
    const { scene, view } = this.ending!;
    view.update(dt);
    if (view.pose && !scene.done) this.pose = { ...view.pose };
    if (scene.done) return;
    const { t, letters, line } = scene;
    scene.update(dt);
    const now = scene.line;
    if (now && now.text !== line?.text) this.hud.say(now.text, readingTime(now.text), now.who);
    if (now && (now.text !== line?.text || now.words > line.words)) this.sound.syllable(now.who);
    if (scene.letters > letters) this.sound.scratch();
    this.endingSounds(scene, (at) => t < at && scene.t >= at);
    this.cannon.root.visible = view.aboard;
    this.button.root.visible = view.aboard && this.route !== ROUTES[0];
    if (view.sunk !== undefined) this.cannon.sunk = view.sunk;
    if (scene.done) this.nextScene();
  }

  /** `passed` tells whether a moment has just gone by. */
  private endingSounds(scene: EndingScene, passed: (at: number) => boolean) {
    const { mittens, morning, map } = CONFIG.ending;
    const every = (from: number, to: number, gap: number) => {
      for (let at = from; at < to; at += gap) if (passed(at)) return true;
      return false;
    };
    if (scene.script.id === 'opening') {
      const { opening } = CONFIG;
      if (passed(opening.back)) this.sound.squeak(0.2);
      if (passed(opening.open)) this.sound.creak(0);
      if (passed(opening.shots[2].from + 0.2) || passed(opening.drop - 0.5)) this.sound.creak(-0.3);
      if (passed(opening.drop + 0.4)) this.sound.flump(-0.2);
      if (passed(opening.kick + 0.15)) this.sound.slide(-0.2);
      if (every(opening.out, opening.out + 0.9, 0.3)) this.sound.dry();
      if (passed(opening.run)) this.sound.giggle(-0.7);
      if (passed(opening.run + 0.5)) this.sound.giggle(0.6);
      if (passed(opening.run + 0.9)) this.sound.doors(0);
      if (passed(opening.key) || passed(opening.key + 0.28)) this.sound.clunk(0);
      if (passed(opening.radio - 0.1)) this.sound.squeal();
      if (passed(opening.sheet)) this.sound.rustle(-0.2);
      if (passed(opening.burst)) this.sound.topple(0.3);
      if (passed(opening.burst + 0.6)) this.sound.flump(0.2);
      if (passed(opening.load)) this.sound.reload();
      if (passed(opening.shots[7].from + 0.4)) this.sound.bells(3);
    }
    if (scene.script.id === 'mittens') {
      if (every(0.05, mittens.lever, 0.5)) this.sound.hum(1.6, scene.t < mittens.shots[1].from ? 1 : 0.5);
      if (passed(mittens.untie)) this.sound.rustle(0);
      if (passed(mittens.open)) this.sound.cardboard(0);
      if (passed(mittens.lever)) {
        this.sound.powerDown();
        this.franker!.view.bump(0.35);
      }
      if (passed(mittens.nosuch) || passed(mittens.address)) this.sound.dry();
      if (this.environment instanceof Environment) this.environment.sunrise = scene.from(mittens.gold, 2.4);
    }
    if (scene.script.id === 'morning') {
      if (every(0.4, 3, 0.45) || every(4.3, 5.4, 0.45) || every(8.8, 11.8, 0.45)) this.sound.scratch();
      if (passed(morning.offer)) this.sound.rustle(0);
      if (passed(morning.sit)) this.sound.flump(0);
      if (passed(morning.join)) this.sound.flump(0.3);
      if (passed(morning.pull)) this.sound.rustle(0);
      if (passed(morning.tear)) {
        // Cut, before anybody sees what is in it.
        this.sound.tear();
        this.sound.wind(0);
        this.hud.title = 'dark';
      }
    }
    if (scene.script.id === 'map' && passed(map.drop)) this.sound.flump(0);
  }

  /** The opening, then wave 1.1. Mittens, then the ledger; the sledge, the title and the map; then the start page. */
  private nextScene() {
    const { scene, view } = this.ending!;
    const { id } = scene.script;
    if (id === 'morning') return this.startEnding('title');
    if (id === 'title') return this.startEnding('map');
    if (id === 'map') return this.menu();
    if (id === 'opening') {
      this.heard.add(scene.script);
      this.leaveEnding();
      this.pose = this.route.poseAt(0);
      this.round.state = 'playing';
      this.say(this.round.wave.title);
      return;
    }
    // Everything as it is at the end: dark, with the sun coming up behind it.
    this.heard.add(scene.script);
    if (this.environment instanceof Environment) this.environment.sunrise = 1;
    view.update(0);
    this.stepBack();
  }

  /** False when there is nothing to skip, so the press is a shot. */
  private skipEnding() {
    if (!this.ending || this.ending.scene.done) return false;
    this.ending.scene.skip();
    if (this.ending.scene.done) this.nextScene();
    return true;
  }

  private stepBack() {
    this.cannon.wear(this.skins.worn);
    this.cannon.root.visible = true;
    this.cannon.sunk = 0;
    // The next wave may have been entered already.
    this.button.root.visible = this.route !== ROUTES[0];
    this.sound.wind(1);
    this.hud.skippable = false;
    this.hud.title = 'off';
    this.hud.hush();
  }

  private leaveEnding() {
    if (!this.ending) return;
    this.scene.remove(this.ending.view.root);
    this.ending.view.dispose();
    this.ending = null;
    this.stepBack();
  }

  /** Somebody held up a hat to draw the parcel, and it worked. */
  private hitHat(hat: Hat, point: Vector3) {
    const at = this.onScreen(point.clone());
    this.round.miss();
    this.sound.miss();
    if (!this.thimble?.brain.dropHat(hat)) return this.hud.popup('Missed', at.x, at.y + 0.05, 'miss');
    this.effects.fly(createHat(hat.kind), point.clone().setY(0.2), point.clone().add(new Vector3(0, -1.4, 0)), 0.8, 2.4, () => {});
    this.effects.snow(point, 10);
    this.hud.popup('Just a hat', at.x, at.y + 0.1, 'miss');
    if (this.hatHeard || this.radio.busy) return;
    this.hatHeard = true;
    this.say('Worth it!', 'Somebody');
  }

  private addChase() {
    this.enter(1, true);
    // Tove keeps pace: she stands still here, and the road goes by.
    this.pose = { ...this.pose, x: 0, z: 0, yaw: 0 };
    const brain = new RunBrain(Math.random);
    const view = new RunView(brain);
    view.onBurst = (at) => {
      this.effects.snow(at, 70);
      this.sound.flump(-0.4);
    };
    view.onSpray = (at) => this.effects.snow(at, 2);
    view.onSpill = (at) => {
      this.effects.labels(at);
      this.effects.labels(at);
      this.sound.deflate();
      this.radioCue('one foot');
    };
    this.scene.add(view.root);
    this.road.run = brain;
    this.chase = { brain, view, last: brain.state };
  }

  private updateChase(dt: number) {
    const { brain, view } = this.chase!;
    const before = brain.crew.map((s) => s.state);
    brain.update(dt);
    this.effects.wind = -brain.speed;
    // Whoever went overboard stays behind.
    for (const e of this.elves) {
      e.brain.drift(-brain.speed * dt);
      if (e.brain.x < -CONFIG.run.edge) e.brain.state = 'gone';
    }
    brain.crew.forEach((s, i) => {
      if (s.state !== 'up' || before[i] === 'up') return;
      const pan = this.panOf({ x: brain.x + s.x, z: CONFIG.run.z });
      this.sound.giggle(pan);
      this.button.point(pan);
    });
    const { state } = brain;
    if (state !== this.chase!.last) {
      if (state === 'hailing') this.say('Man the cargo!', 'Brindle');
      if (state === 'bracing') {
        this.sound.brace(this.panOf({ x: brain.x + CONFIG.run.stern, z: CONFIG.run.z }));
        if (!this.radio.busy) this.say('Brace!', 'Brindle');
      }
      if (state === 'breaking') this.say(brain.phase === 1 ? 'All hands! Mix it up!' : 'Fine. I’ll sail her myself.', 'Brindle');
      this.chase!.last = state;
    }
    view.update(dt);
  }

  private hitSailor(who: Weak['who'], point: Vector3) {
    const { brain } = this.chase!;
    const at = this.onScreen(point.clone());
    const result = brain.hit(who);
    this.effects.confetti(point);
    this.sound.hit(this.round.streak + 1);
    this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.12);
    if (result === 'overboard') {
      // He lands in the snow on this side of the sledge and is left behind with his parcel.
      const z = CONFIG.run.z;
      const beside: Stop = { x: 0, z: 0, yaw: 0, up: 0, tilt: 0, trees: [{ x: point.x, z }], frames: [{ ax: point.x, az: z - 3.2, rx: 1, rz: 0 }] };
      const elf = new ElfBrain(Math.random, beside, { kind: (['pincher', 'skitter', 'wick', 'pincher'] as const)[who as number] });
      elf.tumble(point.x, z, point.y - 1);
      this.addElf(elf);
      this.sound.yelp(at.x);
    }
    if (result !== 'beaten') return;
    this.round.win();
    this.say('I go down with my ship.', 'Brindle');
  }

  /** Cargo and planks keep the parcel. */
  private hitHull(point: Vector3) {
    const at = this.onScreen(point.clone());
    this.round.miss();
    this.chase?.view.bump();
    this.effects.snow(point, 6);
    this.sound.miss(true);
    this.hud.popup('Cargo', at.x, at.y + 0.08, 'miss');
  }

  private panOf({ x, z }: { x: number; z: number }) {
    return this.onScreen(new Vector3(x, 1, z)).x;
  }

  private hitBoss(point: Vector3) {
    const { brain } = this.boss!;
    const at = this.onScreen(point.clone());
    const pan = this.panOf(brain);
    const result = brain.hit();
    this.effects.confetti(point);
    this.sound.hit(this.round.streak + 1);
    this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.12);
    if (result === 'hit') return;
    // Whoever was hit falls out of the coat and gets his parcel.
    const elf = new ElfBrain(Math.random, brain.stop);
    elf.tumble(brain.x, brain.z, Math.max(0, point.y - 0.9));
    this.addElf(elf);
    this.sound.slide(pan);
    if (result === 'defeated') {
      this.round.win();
      this.say('Inspection… passed.', 'Inspector');
    } else this.say(brain.phase === 1 ? 'Nothing fell out.' : 'I am still very tall.', 'Inspector');
  }

  /** Only what sticks out of the coat counts; the inspector keeps the parcel. */
  private hitCoat(point: Vector3) {
    const at = this.onScreen(point.clone());
    this.round.miss();
    this.boss?.view.flinch();
    this.effects.snow(point, 6);
    this.sound.harrumph(at.x);
    this.hud.popup('Tut-tut', at.x, at.y + 0.08, 'miss');
    if (this.boss && !['entering', 'presenting'].includes(this.boss.brain.state)) this.radioCue('coat');
  }

  private jamFrank(frank: FrankBrain, point: Vector3) {
    const at = this.onScreen(point.clone());
    frank.jam();
    if (this.franks.length > 1 && this.franks.every((f) => f.brain.jams)) this.radioCue('both stuck');
    this.effects.confetti(point);
    this.sound.jam(at.x);
    this.hud.popup(`Jammed +${this.round.jam()}`, at.x, at.y + 0.3);
    this.radio.learned('frank');
    this.radioCue('jammed');
  }

  private updateFranks(dt: number) {
    const most = this.round.wave.franks?.[this.pose.stop] ?? 0;
    if (this.round.state === 'playing' && !this.nextTalk && !this.pose.gliding && this.pose.left > CONFIG.frank.lastCall && this.franks.length < most) {
      this.frankIn -= dt;
      if (this.frankIn <= 0) {
        this.frankIn = CONFIG.frank.every;
        const brain = new FrankBrain(Math.random, this.route.stops[this.pose.stop], () => this.elves.map((e) => e.brain), this.round.wave.pace[this.pose.stop], () => this.franks.map((f) => f.brain));
        const view = new FrankView(brain);
        this.scene.add(view.root);
        this.franks.push({ brain, view, last: brain.state, steps: 0 });
      }
    }
    for (const f of this.franks) {
      const { brain, view } = f;
      brain.update(dt);
      if (brain.steps !== f.steps && brain.state !== 'gone') this.sound.clunk(this.panOf(brain));
      f.steps = brain.steps;
      if (brain.state !== f.last && brain.state === 'aiming') {
        const pan = this.panOf(brain);
        this.sound.yelp(pan);
        this.button.point(pan);
      }
      f.last = brain.state;
      if (brain.steps > 1) this.radioCue('frank');
      view.update(dt, this.pose);
      if (brain.state === 'gone') this.scene.remove(view.root);
    }
    this.franks = this.franks.filter((f) => f.brain.state !== 'gone');
    for (const { brain } of this.elves) brain.wary = this.franks.some((f) => f.brain.scares(brain));
  }

  private removeCritter() {
    if (this.critter) this.scene.remove(this.critter.view.root);
    this.critter = null;
  }

  private updateCritter(dt: number) {
    if (this.round.state === 'playing') {
      this.critterIn -= dt;
      // An animal in front of a Frank's slot would be bad luck, not a challenge.
      const clear = !this.round.wave.franks?.[this.pose.stop];
      if (clear && !this.round.wave.noAnimals && !this.ride && !this.nextTalk && this.critterIn <= 0 && !this.critter && !this.pose.gliding && this.pose.left >= CONFIG.critter.lastCall) this.addCritter();
    }
    if (!this.critter) return;
    const { brain, view } = this.critter;
    brain.update(dt);
    view.update(dt, this.pose);
    if (brain instanceof OwlBrain && brain.state === 'perched' && !brain.shaken) {
      brain.shaken = true;
      const { x, y, z } = brain.load.position;
      this.hitBranch(brain.load, new Vector3(x, y, z), true);
    }
    if (brain.state === 'lurking' && !brain.flushed) {
      // The short wait lets an elf who just arrived vanish before he bolts.
      const elf = this.elves.find((e) => e.brain.stop === brain.stop && e.brain.cover === brain.cover && !e.brain.aloft && e.brain.state === 'hidden' && e.brain.t > 0.2);
      if (elf?.brain.flush()) {
        brain.flushed = true;
        this.sound.yelp(this.onScreen(new Vector3(elf.brain.x, 1, elf.brain.z)).x);
      }
    }
    if (brain.state === 'gone') this.removeCritter();
  }

  private addCritter() {
    const [min, max] = CONFIG.critter.every;
    this.critterIn = min + (max - min) * Math.random();
    // Each comes round once before the first is back. The first wave has only the two that explain themselves.
    if (!this.animals.length) this.animals = this.waveIndex === 0 ? ['raccoon', 'hare'] : ['raccoon', 'hare', 'owl', 'badger'];
    let [kind] = this.animals.splice(Math.floor(Math.random() * this.animals.length), 1);
    const elf = this.elves.find((e) => !e.brain.aloft && (e.brain.hittable || e.brain.state === 'hidden'));
    const stop = this.route.stops[this.pose.stop];
    const owl = kind === 'owl' ? OwlBrain.land(stop, this.loads.map((l) => l.load), Math.random) : null;
    if (kind === 'owl' && !owl) kind = 'hare';
    const brain = owl ?? CritterBrain.enter(kind, stop, Math.random, elf?.brain.cover);
    const view = owl ? new OwlView(owl) : new CritterView(brain);
    this.critter = { brain, view };
    this.scene.add(view.root);
    const pan = this.onScreen(new Vector3(brain.x, 1, brain.z)).x;
    this.sound[({ raccoon: 'chitter', hare: 'thump', owl: 'hoot', badger: 'snuffle' } as const)[kind]](pan);
  }

  /** Keeps as many elves about as the wave asks for at this stop. */
  private updateSpawning(dt: number) {
    if (this.pose.gliding || this.pose.left < CONFIG.elf.lastCall) return;
    const { crew, stolen } = this.round.wave;
    const about = this.elves.filter((e) => e.brain.hittable || e.brain.state === 'hidden' || e.brain.state === 'startled').length;
    const rush = this.round.golden > 0;
    if (about >= crew[this.pose.stop] + (rush ? CONFIG.golden.extra : 0)) return;
    // Plenty to shoot at while nothing has to be loaded.
    if (rush) this.respawn = Math.min(this.respawn, CONFIG.golden.respawn);
    this.respawn -= dt;
    if (this.respawn > 0) return;
    this.respawn = this.round.wave.respawn ?? CONFIG.elf.respawnDelay;
    // The first elf of a wave keeps it simple.
    const { stop, progress, left } = this.pose;
    const golden = this.golden.take(stop, progress * this.route.region.stops[stop].time, left);
    this.addElf(this.createBrain(stop, this.spawned > 0 && Math.random() < stolen, false, golden));
  }

  private occupied = (x: number, z: number, self?: ElfBrain) =>
    this.elves.some((e) => e.brain !== self && ['delivered', 'leaving', 'startled', 'snowed', 'peeking', 'exposed', 'resting', 'dazzled', 'cornered'].includes(e.brain.state) && Math.hypot(e.brain.spot.x - x, e.brain.spot.z - z) < 1.8);

  private addElf(brain: ElfBrain) {
    const kind = this.spawned++ % 3;
    const view = new ElfView(brain, kind);
    view.calm = this.calm;
    view.onTear = (at) => {
      this.effects.wrapping(at);
      this.sound.tear();
      this.sound.delight();
    };
    this.scene.add(view.root);
    this.elves.push({ brain, view, kind, last: brain.state });
  }

  private updateElves(dt: number) {
    for (const e of this.elves) {
      e.brain.patient = this.round.golden > 0;
      e.brain.update(dt);
      const { state } = e.brain;
      if (!e.brain.flaring && !e.brain.sprinkling && !e.brain.lurking && state !== 'peeking') e.warned = false;
      // Up in a tree he gives himself away with a giggle and a sprinkle of snow.
      if (e.brain.sprinkling) {
        const { x, y, z } = e.brain.above;
        const at = new Vector3(x, y, z).lerp(new Vector3(this.pose.x, y, this.pose.z), e.brain.perchAt ? 0.04 : 0.11);
        if (Math.random() < dt * 34) this.effects.sprinkle(at);
        this.radioCue('treetop');
      }
      if (e.brain.sprinkling || (e.brain.lurking && !this.ride)) {
        if (!e.warned) {
          e.warned = true;
          const pan = this.panOf(e.brain);
          if (e.brain.kind === 'skitter') this.sound.jingle(pan);
          else if (e.brain.afraid) this.sound.gasp(pan);
          else if (e.brain.willing) this.sound.hail(pan);
          else this.sound.giggle(pan);
          this.button.point(pan);
        }
      }
      if (state === 'hidden' && e.brain.level === 'crates' && !this.ride) this.radioCue(!e.brain.perchAt ? 'crates' : this.round.wave.region === 0 ? (e.brain.stop.buildings![e.brain.cover] === 'logs' ? 'logs' : 'bank') : (['windows', 'hatches', 'gaps'] as const)[this.round.wave.region - 1]);
      // His lantern squeaks as it flares up, well before he shows himself.
      if (e.brain.flaring && !e.warned) {
        e.warned = true;
        const pan = this.panOf(e.brain);
        this.sound.squeak(pan);
        this.button.point(pan);
      }
      if (state !== e.last && state === 'peeking' && e.brain.golden && e.brain.carrying) this.sound.express(this.panOf(e.brain.spot));
      if (state !== e.last && (state === 'peeking' || state === 'escaping')) {
        const at = this.onScreen(new Vector3(e.brain.x, e.brain.y + CONFIG.elf.scale, e.brain.z));
        if (state === 'peeking' && !e.warned && !this.ride) {
          if (e.brain.kind === 'wick') this.sound.squeak(at.x);
          else if (e.brain.kind === 'hatstand') this.sound[e.brain.afraid ? 'gasp' : 'snort'](this.panOf(e.brain.spot));
          else if (e.brain.kind === 'stacker') this.sound.cardboard(at.x);
          else if (e.brain.kind === 'skitter') this.sound.jingle(at.x);
          else if (e.brain.afraid) this.sound.gasp(at.x);
          else if (e.brain.willing) this.sound.hail(at.x);
          else this.sound.giggle(at.x);
          // Button falls for the hat every time.
          this.button.point(this.panOf(this.hats?.hats[0] ?? e.brain.decoy ?? e.brain.spot));
        }
        if (state === 'escaping' && e.brain.gotAway) {
          this.round.escape();
          if (this.round.state === 'playing') this.radioCue(this.round.escapes === this.round.difficulty.escapes - 1 ? 'lastChance' : e.brain.voided ? 'voided' : e.brain.willing ? 'gave up' : 'escape');
          this.ring.stampShut();
          this.sound.stamp();
          this.hud.popup(e.brain.voided ? 'Voided!' : e.brain.willing ? 'Too late!' : 'Got away!', at.x, at.y + 0.15, 'away');
        }
      }
      if (state !== e.last && state === 'resting' && e.brain.kind === 'stacker') this.sound.cardboard(this.panOf(e.brain));
      // Halfway across, a Pincher cannot resist a giggle.
      if (state !== e.last && state === 'resting' && e.brain.kind === 'pincher') this.sound.giggle(this.panOf(e.brain));
      e.last = e.brain.state;
      e.view.update(dt, this.pose);
    }
    if (this.environment instanceof Environment) this.environment.open(dt, this.elves.map((e) => e.brain.stirring));
    for (let i = this.elves.length - 1; i >= 0; i--) {
      if (this.elves[i].brain.state !== 'gone') continue;
      this.scene.remove(this.elves[i].view.root);
      this.elves.splice(i, 1);
    }
  }

  private togglePause() {
    if (this.round.state === 'playing') {
      this.round.state = 'paused';
      this.pausePage();
    } else if (this.round.state === 'paused') {
      this.round.state = 'playing';
      this.sheet.hide();
    }
  }

  private pausePage() {
    this.sheet.pause(
      () => this.togglePause(),
      () => this.sheet.settings(this.settings, () => this.pausePage()),
      () => this.menu(),
    );
  }

  private resize() {
    const { innerWidth: w, innerHeight: h } = window;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Narrow windows see more sky and snow, never fewer trees.
    const half = Math.tan((FOV * Math.PI) / 360) * Math.max(1, ASPECT / this.camera.aspect);
    this.camera.fov = (Math.atan(half) * 360) / Math.PI;
    this.camera.updateProjectionMatrix();
    this.seat.fit(half, Math.tan((FOV * Math.PI) / 360));
    setOutlineResolution(w, h);
  }
}
