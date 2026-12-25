import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG, type ElfKind } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { ROUTES, type Stop } from '../src/game/route';
import { inSight, resolveShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[0];
const blocks = coversOf(route);
const [field, hill, lane] = route.stops;
const eye = (s: Stop) => new Vector3(s.x, CONFIG.eyeHeight + s.up, s.z);
const aim = (s: Stop, x: number, y: number, z: number) => new Ray(eye(s), new Vector3(x, y, z).sub(eye(s)).normalize());
const step = (e: ElfBrain) => {
  e.ringLeft = 3;
  e.update(1 / 60);
};

/** Every place on the logs and the snowbanks, for both sizes of elf. */
const everywhere = (check: (e: ElfBrain, at: string) => void) => {
  const seen = new Set<string>();
  for (const kind of ['pincher', 'skitter'] as ElfKind[]) {
    for (let seed = 1; seed < 300; seed++) {
      const stop = seed % 2 ? hill : lane;
      const e = new ElfBrain(seeded(seed * 7919), stop, { kind, level: 'crates', levels: ['crates'] });
      const at = `${kind} ${seed % 2}.${e.cover} ${e.perchAt?.name}`;
      if (!e.perchAt || seen.has(at)) continue;
      seen.add(at);
      check(e, at);
    }
  }
  expect(seen.size).toBe(2 * [hill, lane].flatMap((s) => s.perches!.flat()).length);
};

describe('The Clearing', () => {
  it('is seen from three heights', () => {
    expect([field.up, hill.up > 2, lane.up < 0]).toEqual([0, true, true]);
    // The sledge ends the wave on level ground.
    expect(route.poseAt(59.99).up).toBeCloseTo(0, 1);
  });

  it('climbs and sinks without jolts, on snow that follows and is flat again where elves play', () => {
    for (let t = 0; t < 59.9; t += 1 / 60) {
      const [a, b] = [route.poseAt(t), route.poseAt(t + 1 / 60)];
      expect(Math.abs(a.up! - b.up!)).toBeLessThan(0.035);
      expect(Math.abs(a.tilt! - b.tilt!)).toBeLessThan(0.004);
      // Never through the bottom of the sledge.
      expect(route.lift(a.x, a.z)).toBeLessThan(a.up! + 0.8);
    }
    for (const s of route.stops) for (const f of [...s.trees, ...s.frames.map((f) => ({ x: f.ax, z: f.az }))]) expect(Math.abs(route.lift(f.x, f.z))).toBeLessThan(0.02);
  });

  it('hides an elf behind logs and snow completely, and then shows him clearly', () => {
    everywhere((e, at) => {
      const s = e.tuning.scale;
      for (let i = 0; i < 9000 && e.state === 'hidden'; i++) {
        expect([at, inSight(eye(e.stop), blocks, e)]).toEqual([at, false]);
        step(e);
      }
      for (let i = 0; i < 600 && e.state !== 'exposed'; i++) step(e);
      expect([at, resolveShot(aim(e.stop, e.x, e.y + 0.95 * s, e.z), blocks, [e]).elf]).toEqual([at, e]);
      e.startle();
      e.deliver();
      for (let i = 0; i < 90; i++) e.update(1 / 60);
      expect([at, e.state, e.y, inSight(eye(e.stop), blocks, e)]).toEqual([at, 'delivered', 0, true]);
    });
  });

  it('never lets anyone lean out into a snowbank', () => {
    for (const kind of ['pincher', 'skitter'] as ElfKind[]) {
      for (let seed = 1; seed < 40; seed++) {
        const e = new ElfBrain(seeded(seed * 331), lane, { kind });
        for (let i = 0; i < 60 * 30; i++) {
          step(e);
          if (e.state === 'exposed') expect([seed, inSight(eye(lane), blocks, e)]).toEqual([seed, true]);
        }
      }
    }
  });

  it('keeps every elf in the picture', () => {
    for (const s of [hill, lane]) {
      for (const p of s.perches!.flat()) {
        const [dx, dz] = [p.show.x - s.x, p.show.z - s.z];
        const right = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
        const forward = -dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw);
        expect(Math.abs(right / forward)).toBeLessThan(0.62);
      }
    }
  });
});
