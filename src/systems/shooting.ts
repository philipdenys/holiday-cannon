import { Box3, Raycaster, Sphere, Vector3, type Mesh, type Ray } from 'three';
import { CONFIG } from '../game/config';
import type { CritterBrain, CritterKind } from '../game/CritterBrain';
import type { BossBrain } from '../game/BossBrain';
import type { FalseHat } from '../game/HatTurns';
import type { FrankBrain } from '../game/FrankBrain';
import type { FrankerBrain } from '../game/FrankerBrain';
import type { ElfBrain } from '../game/ElfBrain';
import type { RunBrain, Weak } from '../game/RunBrain';
import type { StreetLight } from '../game/StreetLight';
import type { SnowLoad } from '../game/SnowLoad';
import type { Hat, ThimbleBrain } from '../game/ThimbleBrain';

export type Shot = { point: Vector3; elf: ElfBrain | null; critter?: CritterBrain; load?: SnowLoad; light?: StreetLight; frank?: FrankBrain; sailor?: Weak['who']; hat?: Hat; falseHat?: FalseHat; surface: 'elf' | 'decoy' | 'critter' | 'stolen' | 'boss' | 'coat' | 'hull' | 'brass' | 'helper' | 'dodged' | 'branch' | 'lantern' | 'tree' | 'crates' | 'snow' | 'sky' };

const FAR = 60;
const caster = new Raycaster();
const sphere = new Sphere();
const bounds = new Box3();
const tmp = new Vector3();

/** Body and head-plus-hat, as [height, radius] before scaling. */
const VOLUMES = [
  [0.42, 0.42],
  [1.05, 0.5],
];

/** Animals get no extra reach: a near miss should never count against the player. */
const CRITTERS: Record<CritterKind, [height: number, radius: number]> = { raccoon: [0.55, 0.5], hare: [0.5, 0.38], badger: [0.42, 0.5], owl: [0.42, 0.42] };

/** What the shot meets first. A tree in front of the elf always wins. */
export function resolveShot(ray: Ray, trees: Mesh[], elves: ElfBrain[], critters: CritterBrain[] = [], loads: SnowLoad[] = [], lights: StreetLight[] = [], franks: FrankBrain[] = [], hats: FalseHat[] = []): Shot {
  caster.set(ray.origin, ray.direction);
  caster.far = FAR;
  const tree = caster.intersectObjects(trees, false)[0];
  let distance = tree ? tree.distance : FAR;
  let shot: Shot = tree
    ? { point: tree.point.clone(), elf: null, surface: tree.object.userData.crates ? 'crates' : 'tree' }
    : { point: ray.at(FAR, new Vector3()), elf: null, surface: 'sky' };

  if (ray.direction.y < 0) {
    const d = -ray.origin.y / ray.direction.y;
    if (d < distance) {
      distance = d;
      shot = { point: ray.at(d, new Vector3()), elf: null, surface: 'snow' };
    }
  }

  for (const load of loads) {
    if (!load.ready) continue;
    const { x, y, z } = load.position;
    sphere.center.set(x, y, z);
    sphere.radius = CONFIG.snowLoad.radius;
    if (!ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: sphere.center.clone(), elf: null, load, surface: 'branch' };
  }

  for (const light of lights) {
    const { x, y, z } = light.lamp;
    sphere.center.set(x, y, z);
    sphere.radius = CONFIG.streetLight.radius;
    if (!light.ready || !ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: sphere.center.clone(), elf: null, light, surface: 'lantern' };
  }

  // A Frank keeps every parcel, but only the open slot and the raised stamp count.
  for (const frank of franks) {
    if (frank.state === 'gone') continue;
    const { slot, hand, body } = CONFIG.frank;
    const { x, z } = frank;
    if (frank.open) {
      const front = frank.slot;
      const weak = [new Sphere(new Vector3(front.x, front.y, front.z), slot.radius), new Sphere(new Vector3(x, hand.height, z), hand.radius)];
      const d = Math.min(...weak.map((s) => (ray.intersectSphere(s, tmp) ? tmp.distanceTo(ray.origin) : Infinity)));
      if (d < distance) {
        distance = d;
        shot = { point: weak[0].center.clone(), elf: null, frank, surface: 'brass' };
        continue;
      }
    }
    bounds.min.set(x - body.half, 0, z - body.half);
    bounds.max.set(x + body.half, body.top, z + body.half);
    if (!ray.intersectBox(bounds, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: tmp.clone(), elf: null, surface: 'brass' };
  }

  for (const elf of elves) {
    if (!elf.hittable) continue;
    const { scale, forgiveness } = elf.tuning;
    for (const [height, radius] of VOLUMES) {
      sphere.center.set(elf.x, elf.y + height * scale, elf.z);
      sphere.radius = radius * scale + forgiveness;
      if (!ray.intersectSphere(sphere, tmp)) continue;
      const d = tmp.distanceTo(ray.origin);
      // The snow behind his boots must not steal a low shot.
      if (d < distance || (shot.surface === 'snow' && d < distance + 1)) {
        distance = d;
        shot = { point: new Vector3(elf.x, elf.y + 0.6 * scale, elf.z), elf, surface: 'elf' };
      }
    }
  }
  // A Stacker's tower counts as the Stacker.
  for (const elf of elves) {
    if (!elf.hittable || elf.tower === null) continue;
    const { scale, forgiveness } = elf.tuning;
    let height: number = CONFIG.tower.base;
    for (const h of CONFIG.tower.parcels) {
      sphere.center.set(elf.x, elf.y + (height + h / 2) * scale, elf.z);
      height += h;
      sphere.radius = 0.27 * scale + forgiveness;
      if (!ray.intersectSphere(sphere, tmp)) continue;
      const d = tmp.distanceTo(ray.origin);
      if (d >= distance) continue;
      distance = d;
      shot = { point: sphere.center.clone(), elf, surface: 'elf' };
    }
  }
  for (const elf of elves) {
    const hat = elf.decoy;
    if (!hat) continue;
    const { scale } = elf.tuning;
    sphere.center.set(hat.x, 1.1 * scale, hat.z);
    sphere.radius = 0.5 * scale;
    if (!ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: sphere.center.clone(), elf, surface: 'decoy' };
  }
  for (const hat of hats) {
    sphere.center.set(hat.x, 1.1 * CONFIG.elf.scale, hat.z);
    sphere.radius = 0.5 * CONFIG.elf.scale;
    if (!ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: sphere.center.clone(), elf: null, falseHat: hat, surface: 'decoy' };
  }
  for (const critter of critters) {
    if (!critter.hittable) continue;
    const [height, radius] = CRITTERS[critter.kind];
    sphere.center.set(critter.x, critter.y + height, critter.z);
    sphere.radius = radius;
    if (!ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    if (d >= distance) continue;
    distance = d;
    shot = { point: sphere.center.clone(), elf: null, critter, surface: 'critter' };
  }
  // The stolen parcel is a small target in front of him and wins over the elf himself.
  for (const elf of elves) {
    if (!elf.hittable || !elf.carrying || (shot.elf && shot.elf !== elf)) continue;
    const { scale } = elf.tuning;
    const { x, y, z } = elf.parcelPosition;
    sphere.center.set(x, y, z);
    sphere.radius = 0.3 * scale;
    if (!ray.intersectSphere(sphere, tmp)) continue;
    const d = tmp.distanceTo(ray.origin);
    const blocked = (tree && tree.distance < d) || (shot.critter && distance < d);
    if (!blocked) shot = { point: new Vector3(x, y, z), elf, surface: 'stolen' };
  }
  return shot;
}

/** Whether any of him, hat included, shows past the trees and crates. */
export function inSight(eye: Vector3, trees: Mesh[], { x, y, z, tuning }: ElfBrain) {
  return [0.42, 1.05, 1.6].some((height) => {
    // Crouching behind crates, he is partly below the snow.
    if (y + height * tuning.scale <= 0) return false;
    tmp.set(x, y + height * tuning.scale, z).sub(eye);
    caster.far = tmp.length();
    caster.set(eye, tmp.normalize());
    return !caster.intersectObjects(trees, false).length;
  });
}

/** `help` is the extra reach of the chosen difficulty, here and for the other bosses.
 *  The boss: a tree stops the parcel first, then his face counts, then the coat. */
export function resolveBossShot(ray: Ray, trees: Mesh[], boss: BossBrain, loads: SnowLoad[] = [], help = 0): Shot {
  const shot = resolveShot(ray, trees, [], [], loads);
  const reach = shot.surface === 'tree' ? shot.point.distanceTo(ray.origin) : FAR;
  const meets = ({ x, y, z, r }: BossBrain['head'], extra = 0) => {
    sphere.center.set(x, y, z);
    sphere.radius = r + extra;
    return ray.intersectSphere(sphere, tmp) !== null && tmp.distanceTo(ray.origin) < reach;
  };
  const weak = boss.weakPoint;
  if (weak && meets(weak, CONFIG.elf.forgiveness + help)) return { point: new Vector3(weak.x, weak.y, weak.z), elf: null, surface: 'boss' };
  // An empty coat lets parcels pass.
  if (boss.state !== 'defeated' && boss.coat.some((c) => meets(c))) return { point: tmp.clone(), elf: null, surface: 'coat' };
  return shot;
}

/** Thimble: a tree stops the parcel first, then all of her counts, then the hats held up to protect her. */
export function resolveThimbleShot(ray: Ray, trees: Mesh[], thimble: ThimbleBrain, loads: SnowLoad[] = [], help = 0): Shot {
  const shot = resolveShot(ray, trees, [], [], loads);
  const reach = shot.surface === 'tree' ? shot.point.distanceTo(ray.origin) : FAR;
  const meets = (x: number, y: number, z: number, r: number) => {
    sphere.center.set(x, y, z);
    sphere.radius = r;
    return ray.intersectSphere(sphere, tmp) !== null && tmp.distanceTo(ray.origin) < reach;
  };
  if (thimble.hittable && thimble.body.some(({ x, y, z, r }) => meets(x, y, z, r + CONFIG.elf.forgiveness + help))) {
    return { point: new Vector3(thimble.x, 1.2, thimble.z), elf: null, surface: 'boss' };
  }
  const { height, radius } = CONFIG.thimble.hat;
  const hat = thimble.hats.find((h) => meets(h.x, height, h.z, radius));
  if (hat) return { point: new Vector3(hat.x, height, hat.z), elf: null, hat, surface: 'decoy' };
  return shot;
}

/** The Great Franker: Franks in the queue stop the parcel first, then the open hatch or Hobb himself counts, then the elf who helps, and the rest is brass. */
export function resolveFrankerShot(ray: Ray, trees: Mesh[], franker: FrankerBrain, help = 0): Shot {
  const shot = resolveShot(ray, trees, []);
  let reach = shot.surface === 'tree' ? shot.point.distanceTo(ray.origin) : FAR;
  const { body } = CONFIG.frank;
  let brass: Vector3 | null = null;
  for (const { x, z } of franker.porters) {
    bounds.min.set(x - body.half, 0, z - body.half);
    bounds.max.set(x + body.half, body.top, z + body.half);
    if (!ray.intersectBox(bounds, tmp) || tmp.distanceTo(ray.origin) >= reach) continue;
    reach = tmp.distanceTo(ray.origin);
    brass = tmp.clone();
  }
  const meets = ({ x, y, z }: { x: number; y: number; z: number }, r: number) => {
    sphere.center.set(x, y, z);
    sphere.radius = r;
    return ray.intersectSphere(sphere, tmp) !== null && tmp.distanceTo(ray.origin) < reach;
  };
  const weak = franker.weakPoint;
  if (weak) {
    const at = franker.at(weak, 0.2);
    if (meets(at, weak.r + CONFIG.elf.forgiveness + help)) return { point: new Vector3(at.x, at.y, at.z), elf: null, surface: 'boss' };
  }
  const { hatches, caller, half, top } = CONFIG.franker;
  if (franker.caller !== null) {
    const { x, y } = hatches[franker.caller];
    if (meets(franker.at({ x: x + caller.x, y: y + caller.y }, caller.out), caller.radius)) return { point: tmp.clone(), elf: null, surface: 'helper' };
  }
  if (brass) return { point: brass, elf: null, surface: 'brass' };
  // Its front is flat, and square to the sledge.
  const left = franker.at({ x: -half, y: 0 });
  const right = franker.at({ x: half, y: 0 });
  const across = new Vector3(right.x - left.x, 0, right.z - left.z).normalize();
  const normal = new Vector3(-across.z, 0, across.x);
  const d = normal.dot(tmp.set(left.x, 0, left.z).sub(ray.origin)) / normal.dot(ray.direction);
  if (d > 0 && d < reach) {
    const at = ray.at(d, new Vector3());
    const along = across.dot(tmp.copy(at).sub(new Vector3(left.x, 0, left.z)));
    if (at.y > 0 && at.y < top && along > 0 && along < 2 * half) return { point: at, elf: null, surface: 'brass' };
  }
  return shot;
}

/** The Label Run: a tree between the sledges stops the parcel first, then heads count, then the hull and cargo. */
export function resolveRunShot(ray: Ray, trees: Mesh[], run: RunBrain, help = 0): Shot {
  const shot = resolveShot(ray, trees, []);
  const reach = shot.surface === 'tree' ? shot.point.distanceTo(ray.origin) : FAR;
  const meets = ({ x, y, z, r }: { x: number; y: number; z: number; r: number }, extra = 0) => {
    sphere.center.set(x, y, z);
    sphere.radius = r + extra;
    return ray.intersectSphere(sphere, tmp) !== null && tmp.distanceTo(ray.origin) < reach;
  };
  const weak = run.weakPoints.find((w) => meets(w, CONFIG.elf.forgiveness + help));
  if (weak) return { point: new Vector3(weak.x, weak.y, weak.z), elf: null, sailor: weak.who, surface: 'boss' };
  if (run.dodger && meets(run.dodger)) return { point: tmp.clone(), elf: null, surface: 'dodged' };
  if (run.hull.some((b) => meets(b))) return { point: tmp.clone(), elf: null, surface: 'hull' };
  return shot;
}
