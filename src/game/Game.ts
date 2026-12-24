import { PerspectiveCamera, Scene, Vector2, Vector3, Raycaster, WebGLRenderer } from 'three';
import { Cannon } from '../entities/Cannon';
import { Effects } from '../entities/Effects';
import { ElfView } from '../entities/ElfView';
import { Environment } from '../scene/Environment';
import { setOutlineResolution } from '../scene/outline';
import type { AimInput } from '../systems/InputController';
import { resolveShot } from '../systems/shooting';
import type { Sound } from '../systems/Sound';
import { HUD, Sheet } from '../ui/HUD';
import { CONFIG } from './config';
import { ElfBrain, type ElfState } from './ElfBrain';
import { Round } from './Round';

type Elf = { brain: ElfBrain; view: ElfView; last: ElfState };
const ASPECT = 16 / 9;
const FOV = 46;

/** Connects the rules to the picture, the sound and the player. */
export class Game {
  readonly round = new Round();
  readonly elves: Elf[] = [];
  readonly camera = new PerspectiveCamera(FOV, ASPECT, 0.1, 90);
  private scene = new Scene();
  private environment = new Environment(this.scene);
  private effects = new Effects(this.scene);
  private cannon = new Cannon();
  private hud = new HUD();
  private sheet = new Sheet();
  private caster = new Raycaster();
  private aimPoint = new Vector3();
  private respawn = 0;
  private spawned = 0;
  private time = 0;
  /** A click that came just too early; it fires as soon as the cannon can. */
  private queued = false;

  constructor(private renderer: WebGLRenderer, private input: AimInput, private sound: Sound) {
    const { x, y, z } = CONFIG.eye;
    this.camera.position.set(x, y, z);
    this.camera.add(this.cannon.root);
    this.scene.add(this.camera);
    input.onFire = () => this.fire();
    input.onReload = () => this.round.reload() && this.sound.reload();
    input.onPause = () => this.togglePause();
    input.onMute = () => this.sound.toggleMute();
    window.addEventListener('blur', () => this.round.state === 'playing' && this.togglePause());
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.sheet.start(() => this.start());
  }

  start() {
    this.sound.unlock();
    for (const e of this.elves) this.scene.remove(e.view.root);
    this.elves.length = 0;
    this.effects.clear();
    this.round.start();
    this.queued = false;
    this.respawn = 0.4;
    this.spawned = 0;
    this.sheet.hide();
  }

  update(dt: number) {
    this.time += dt;
    this.environment.update(dt, this.time);
    this.aim();
    if (this.round.state !== 'paused') {
      this.round.update(dt);
      if (this.queued && !this.round.coolingDown) this.fire();
      if (this.round.state === 'playing') this.updateSpawning(dt);
      this.updateElves(dt);
      this.effects.update(dt);
      this.cannon.update(dt, this.aimPoint, this.round.ammo, this.round.reloadLeft);
      // The last parcel may still be in the air when the clock runs out.
      if (this.round.state === 'over' && !this.finished) this.finish(dt);
    }
    this.hud.update(dt, this.round, this.input.aim);
    this.renderer.render(this.scene, this.camera);
  }

  private endDelay = 0;
  private finished = false;
  private finish(dt: number) {
    this.endDelay += dt;
    if (this.endDelay < 0.7) return;
    this.finished = true;
    this.sheet.results(this.round, () => {
      this.finished = false;
      this.endDelay = 0;
      this.start();
    });
  }

  private aim() {
    const { x, y } = this.input.aim;
    // The view follows the aim a little; it never turns freely.
    this.camera.rotation.set(-0.075 + y * 0.012, -x * 0.02, 0, 'YXZ');
    this.camera.updateMatrixWorld();
    this.caster.setFromCamera(new Vector2(x, y), this.camera);
    this.caster.ray.at(16, this.aimPoint);
  }

  private fire() {
    if (this.round.coolingDown) {
      this.queued = true;
      return;
    }
    this.queued = false;
    if (!this.round.fire()) {
      if (this.round.state === 'playing') this.sound.dry();
      return;
    }
    this.aim();
    const shot = resolveShot(this.caster.ray, this.environment.trees, this.elves.map((e) => e.brain));
    this.cannon.fire();
    this.sound.fire();
    if (this.round.reloadLeft > 0) this.sound.reload();
    shot.elf?.startle();
    this.effects.launch(this.cannon.muzzlePosition(), shot.point, () => {
      const at = shot.point.clone().project(this.camera);
      if (shot.elf) {
        const first = this.round.hits === 0;
        shot.elf.deliver();
        this.effects.confetti(shot.point);
        this.sound.hit();
        this.hud.popup(`+${this.round.hit()}`, at.x, at.y + 0.12);
        if (first) this.hud.say('“Delivered. I think.”');
        return;
      }
      this.round.miss();
      this.sound.miss();
      if (shot.surface === 'sky') return;
      this.effects.snow(shot.point, shot.surface === 'tree' ? 20 : 12);
      if (shot.surface === 'tree') this.environment.hitTree(shot.point);
      this.hud.popup(shot.surface === 'tree' ? 'Blocked' : 'Missed', at.x, at.y + 0.05, true);
    });
  }

  /** One elf causes trouble at a time; the next follows once he is hit. */
  private updateSpawning(dt: number) {
    if (this.elves.some((e) => e.brain.hittable || e.brain.state === 'hidden' || e.brain.state === 'startled')) return;
    this.respawn -= dt;
    if (this.respawn > 0) return;
    this.respawn = CONFIG.elf.respawnDelay;
    const previous = this.elves.at(-1)?.brain.cover;
    const occupied = (x: number, z: number) =>
      this.elves.some((e) => (e.brain.state === 'delivered' || e.brain.state === 'leaving') && Math.hypot(e.brain.x - x, e.brain.z - z) < 1.8);
    const brain = new ElfBrain(Math.random, occupied, previous);
    const view = new ElfView(brain, this.spawned++ % 3);
    view.onTear = (at) => {
      this.effects.wrapping(at);
      this.sound.delight();
    };
    this.scene.add(view.root);
    this.elves.push({ brain, view, last: brain.state });
  }

  private updateElves(dt: number) {
    for (const e of this.elves) {
      e.brain.update(dt);
      if (e.brain.state === 'peeking' && e.last !== 'peeking') this.sound.giggle(e.brain.x / 9);
      e.last = e.brain.state;
      e.view.update(dt);
    }
    for (let i = this.elves.length - 1; i >= 0; i--) {
      if (this.elves[i].brain.state !== 'gone') continue;
      this.scene.remove(this.elves[i].view.root);
      this.elves.splice(i, 1);
    }
  }

  private togglePause() {
    if (this.round.state === 'playing') {
      this.round.state = 'paused';
      this.sheet.pause(() => this.togglePause());
    } else if (this.round.state === 'paused') {
      this.round.state = 'playing';
      this.sheet.hide();
    }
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
    this.cannon.fit(half, Math.tan((FOV * Math.PI) / 360));
    setOutlineResolution(w, h);
  }
}
