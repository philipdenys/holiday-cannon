import { Group, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Cannon } from '../src/entities/Cannon';
import { Seat, seatFor } from '../src/entities/Seat';
import { CONFIG } from '../src/game/config';

// The skins draw letters on a canvas, which only a browser has.
vi.mock('../src/entities/CannonSkins', () => ({ createDress: () => ({ root: new Group() }) }));

const base = Math.tan((46 * Math.PI) / 360);
const half = (aspect: number) => base * Math.max(1, 16 / 9 / aspect);
const seat = (aspect: number) => {
  const s = new Seat();
  s.fit(half(aspect), base);
  s.root.updateMatrixWorld(true);
  return s;
};

describe('the seat of the cannon', () => {
  it('changes nothing in a wide window', () => {
    for (const aspect of [16 / 9, 21 / 9]) expect(seatFor(half(aspect), base)).toEqual({ slant: 0, size: 1 });
  });

  it('keeps every part as far from the bottom edge as in a wide window, and above the snow', () => {
    for (let aspect = 0.4; aspect < 1.8; aspect += 0.05) {
      const { root } = seat(aspect);
      for (const part of [new Vector3(0.4, -1.4, -3.8), new Vector3(-1.2, -1.17, -2.35), new Vector3(0.4, -0.8, -2)]) {
        const p = part.clone().applyMatrix4(root.matrixWorld);
        expect(p.y / -p.z + half(aspect)).toBeCloseTo(part.y / -part.z + base);
        expect(p.x / -p.z).toBeCloseTo(part.x / -part.z);
        // The view leans down a little, so the snow is nearer further away.
        expect(-p.y).toBeLessThan(CONFIG.eyeHeight + p.z * 0.1);
      }
    }
  });

  it('still aims the cannon at the target', () => {
    for (const aspect of [0.46, 1, 16 / 9]) {
      const { root } = seat(aspect);
      const cannon = new Cannon();
      root.add(cannon.root);
      const target = new Vector3(3, 1, -15);
      cannon.update(0, target, 5, 0);
      root.updateMatrixWorld(true);
      const muzzle = cannon.muzzlePosition();
      const back = cannon.root.localToWorld(new Vector3(0.42, -0.86, -2.35));
      expect(muzzle.clone().sub(back).angleTo(target.clone().sub(back))).toBeLessThan(0.001);
    }
  });
});
