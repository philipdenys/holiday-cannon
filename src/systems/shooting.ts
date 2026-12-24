import { Raycaster, Sphere, Vector3, type Mesh, type Ray } from 'three';
import { CONFIG } from '../game/config';
import type { ElfBrain } from '../game/ElfBrain';

export type Shot = { point: Vector3; elf: ElfBrain | null; surface: 'elf' | 'tree' | 'snow' | 'sky' };

const FAR = 60;
const caster = new Raycaster();
const sphere = new Sphere();
const tmp = new Vector3();

/** Body and head-plus-hat, as [height, radius] before scaling. */
const VOLUMES = [
  [0.42, 0.42],
  [1.05, 0.5],
];

/** What the shot meets first. A tree in front of the elf always wins. */
export function resolveShot(ray: Ray, trees: Mesh[], elves: ElfBrain[]): Shot {
  caster.set(ray.origin, ray.direction);
  caster.far = FAR;
  const tree = caster.intersectObjects(trees, false)[0];
  let distance = tree ? tree.distance : FAR;
  let shot: Shot = tree
    ? { point: tree.point.clone(), elf: null, surface: 'tree' }
    : { point: ray.at(FAR, new Vector3()), elf: null, surface: 'sky' };

  if (ray.direction.y < 0) {
    const d = -ray.origin.y / ray.direction.y;
    if (d < distance) {
      distance = d;
      shot = { point: ray.at(d, new Vector3()), elf: null, surface: 'snow' };
    }
  }

  const { scale, forgiveness } = CONFIG.elf;
  for (const elf of elves) {
    if (!elf.hittable) continue;
    for (const [height, radius] of VOLUMES) {
      sphere.center.set(elf.x, height * scale, elf.z);
      sphere.radius = radius * scale + forgiveness;
      if (!ray.intersectSphere(sphere, tmp)) continue;
      const d = tmp.distanceTo(ray.origin);
      // The snow behind his boots must not steal a low shot.
      if (d < distance || (shot.surface === 'snow' && d < distance + 1)) {
        distance = d;
        shot = { point: new Vector3(elf.x, 0.6 * scale, elf.z), elf, surface: 'elf' };
      }
    }
  }
  return shot;
}
