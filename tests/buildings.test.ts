import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG, type ElfKind, type Level } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { ROUTES, type Route, type Stop } from '../src/game/route';
import { inSight, resolveShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const eyeOf = (s: Stop) => new Vector3(s.x, CONFIG.eyeHeight + s.up, s.z);
const aim = (s: Stop, x: number, y: number, z: number) => new Ray(eyeOf(s), new Vector3(x, y, z).sub(eyeOf(s)).normalize());
const step = (e: ElfBrain) => {
  e.ringLeft = 3;
  e.update(1 / 60);
};

/** Every place at every stop, for both sizes of elf. */
const everywhere = (route: Route, check: (e: ElfBrain, at: string) => void) => {
  const seen = new Set<string>();
  for (const kind of ['pincher', 'skitter'] as ElfKind[]) {
    for (const level of ['crates', 'tree'] as Level[]) {
      for (let seed = 1; seed < 400; seed++) {
        const stop = route.stops[seed % 3];
        const e = new ElfBrain(seeded(seed * 7919), stop, { kind, level, levels: [level] });
        const at = `${kind} ${seed % 3}.${e.cover} ${e.perchAt?.name}`;
        if (seen.has(at)) continue;
        seen.add(at);
        check(e, at);
      }
    }
  }
  // Every place was used, by both kinds of elf.
  expect(seen.size).toBe(2 * route.stops.flatMap((s) => s.perches!.flat()).length);
};

describe.each([['Lantern Row', ROUTES[1]], ['the Sorting Pines', ROUTES[2]], ['Dead Letters', ROUTES[3]]] as const)('cover in %s', (_, route) => {
  const blocks = coversOf(route);

  it('hide an elf completely, warn, and then show him clearly', () => {
    everywhere(route, (e, at) => {
      const s = e.tuning.scale;
      let warned = 0;
      for (let i = 0; i < 9000 && e.state === 'hidden'; i++) {
        // What is below the snow needs no wall to hide it.
        for (const y of [0.42, 1.05].map((h) => e.y + h * s).filter((h) => h > 0)) expect([at, resolveShot(aim(e.stop, e.x, y, e.z), blocks, []).surface]).toEqual([at, expect.stringMatching(/tree|crates/)]);
        if (e.lurking) {
          warned += 1 / 60;
          expect(e.stirring).toBe(e.perchAt);
        }
        step(e);
      }
      expect(warned).toBeGreaterThan(0.45);
      for (let i = 0; i < 600 && e.state !== 'exposed'; i++) step(e);
      expect(e.state).toBe('exposed');
      expect([at, resolveShot(aim(e.stop, e.x, e.y + 0.95 * s, e.z), blocks, [e]).elf]).toEqual([at, e]);
      expect(inSight(eyeOf(e.stop), blocks, e)).toBe(true);
    });
  });

  it('let him drop into the snow in plain sight after a hit', () => {
    everywhere(route, (e, at) => {
      for (let i = 0; i < 9000 && e.state !== 'exposed'; i++) step(e);
      e.startle();
      e.deliver();
      for (let i = 0; i < 90; i++) e.update(1 / 60);
      expect([at, e.state, +e.y.toFixed(2)]).toEqual([at, 'delivered', 0]);
      // Nothing stands between him and the sledge.
      const { point } = resolveShot(aim(e.stop, e.x, 0.6, e.z), blocks, []);
      expect([at, point.distanceTo(eyeOf(e.stop)) > Math.hypot(e.x - e.stop.x, e.z - e.stop.z)]).toEqual([at, true]);
    });
  });

  it('keep every elf in the picture, high ones included', () => {
    for (const stop of route.stops) {
      for (const p of stop.perches!.flat()) {
        const away = Math.hypot(p.show.x - stop.x, p.show.z - stop.z);
        const top = (p.edge ?? p.show.y) + 1.6 * CONFIG.elf.scale;
        expect((top - CONFIG.eyeHeight) / away).toBeLessThan(0.45);
      }
    }
  });

  it('never send anyone to a place that is not there, for a whole wave', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = new ElfBrain(seeded(seed * 331), route.stops[seed % 3], { levels: ['ground', 'crates', 'tree'], level: (['ground', 'crates', 'tree'] as Level[])[seed % 3] });
      for (let i = 0; i < 60 * 40; i++) {
        step(e);
        if (e.level === 'ground') expect(e.y).toBeLessThan(1);
        else expect(e.stop.perches![e.cover]).toContain(e.perchAt);
        expect(Number.isFinite(e.x + e.y + e.z)).toBe(true);
      }
    }
  });
});
