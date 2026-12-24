import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG, type ElfKind } from '../src/game/config';
import { CritterBrain } from '../src/game/CritterBrain';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { ahead, ROUTES, type Stop } from '../src/game/route';
import { SnowLoad } from '../src/game/SnowLoad';
import { inSight, resolveShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const geometry = createTreeGeometry();
const route = ROUTES[1];
const treesOf = (r = route) =>
  r.stops.flatMap((s) => s.trees).map((c) => {
    const m = new Mesh(geometry);
    m.position.set(c.x, 0, c.z);
    m.updateMatrixWorld();
    return m;
  });
const trees = treesOf();
const aim = (s: Stop, x: number, y: number, z: number) => {
  const eye = new Vector3(s.x, CONFIG.eyeHeight, s.z);
  return new Ray(eye, new Vector3(x, y, z).sub(eye).normalize());
};
const elf = (seed: number, kind: ElfKind, stop = route.stops[seed % 3]) => new ElfBrain(seeded(seed * 331), stop, { kind });
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) {
    e.ringLeft = 3;
    e.update(1 / 60);
  }
  expect(e.state).toBe(state);
};
const shots = (e: ElfBrain, where = trees) => [0.42, 1.05].map((y) => resolveShot(aim(e.stop, e.x, y * e.tuning.scale, e.z), where, [e]).surface);

describe('Lantern Row route', () => {
  it('runs for a full wave without jumps and turns the other way', () => {
    for (let t = 0; t < 60; t += 1 / 60) {
      const [a, b] = [route.poseAt(t), route.poseAt(t + 1 / 60)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.25);
    }
    expect(route.poseAt(30).yaw).toBeGreaterThan(0.5);
  });

  it('keeps trees, lanterns and signs off the track', () => {
    const props = route.stops.flatMap((s, i) => [...route.region.lanterns[i], ...route.region.signs[i]].map(([r, f]) => ahead(s, r, f)));
    for (const p of [...props, ...route.stops.flatMap((s) => s.trees)]) {
      for (let t = 0; t < 60; t += 0.1) {
        const { x, z } = route.poseAt(t);
        expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(2);
      }
    }
  });

  it('has no signpost in front of an elf in the open', () => {
    route.stops.forEach((s, i) => {
      const angle = (x: number, z: number) => Math.atan2((x - s.x) * Math.cos(s.yaw) - (z - s.z) * Math.sin(s.yaw), -(x - s.x) * Math.sin(s.yaw) - (z - s.z) * Math.cos(s.yaw));
      for (const [right, forward] of route.region.signs[i]) {
        for (const f of s.frames) {
          for (const side of [-1, 1]) {
            const [x, z] = [f.ax + f.rx * 2.3 * side, f.az + f.rz * 2.3 * side];
            const apart = Math.abs(angle(x, z) - Math.atan2(right, forward));
            // Half a signpost and half an elf, as seen from the sledge.
            expect(apart).toBeGreaterThan(0.72 / Math.hypot(right, forward) + 0.4 / Math.hypot(x - s.x, z - s.z));
          }
        }
      }
    });
  });

  it.each(['pincher', 'skitter'] as const)('hides a %s fully and shows him clearly', (kind) => {
    for (let seed = 1; seed < 40; seed++) {
      const e = elf(seed, kind);
      for (const y of [0.1, 0.42, 1.05, 1.6]) expect(resolveShot(aim(e.stop, e.x, y * e.tuning.scale, e.z), trees, []).surface).toBe('tree');
      until(e, 'exposed');
      expect(shots(e)).toEqual(['elf', 'elf']);
    }
  });

  it('keeps animals and snowy branches working here too', () => {
    for (const stop of route.stops) {
      const c = CritterBrain.enter('hare', stop, seeded(4));
      for (let i = 0; i < 600 && c.state !== 'gone'; i++) c.update(1 / 60);
      expect(c.state).toBe('gone');
    }
    for (const load of SnowLoad.scatter(route.stops, seeded(8))) {
      const { x, y, z } = load.position;
      expect(resolveShot(aim(load.stop, x, y, z), trees, [], [], [load]).load).toBe(load);
    }
  });
});

describe('Skitter', () => {
  it('is only marked by the ring while he can be seen', () => {
    for (let seed = 1; seed < 20; seed++) {
      const e = elf(seed, 'skitter');
      const eye = new Vector3(e.stop.x, CONFIG.eyeHeight, e.stop.z);
      expect(inSight(eye, trees, e)).toBe(false);
      until(e, 'exposed');
      expect(inSight(eye, trees, e)).toBe(true);
      until(e, 'resting');
      expect(inSight(eye, trees, e)).toBe(true);
    }
  });

  it('is about half as tall as a Pincher', () => {
    const half = elf(1, 'skitter').tuning.scale / elf(1, 'pincher').tuning.scale;
    expect(half).toBeGreaterThan(0.45);
    expect(half).toBeLessThan(0.6);
  });

  it('dashes twice in a row, with a breather in plain sight between', () => {
    for (const [r, where] of [[ROUTES[0], treesOf(ROUTES[0])], [route, trees]] as const) {
      for (let seed = 1; seed < 40; seed++) {
        const e = elf(seed, 'skitter', r.stops[seed % 3]);
        until(e, 'resting');
        expect([e.hittable, ...shots(e, where)]).toEqual([true, 'elf', 'elf']);
        const seen: string[] = [];
        while (e.state !== 'hidden') {
          e.ringLeft = 3;
          e.update(1 / 60);
          if (seen.at(-1) !== e.state) seen.push(e.state);
        }
        expect(seen).toEqual(['resting', 'dashing', 'hidden']);
      }
    }
  });

  it('can be snowed in, hit and shaken off while resting', () => {
    const load = new SnowLoad(route.stops[0], 1, 1);
    const e = elf(3, 'skitter', route.stops[0]);
    until(e, 'resting');
    e.snow(1, 1);
    for (let i = 0; i < 20; i++) e.update(1 / 60);
    expect(load.covers(e)).toBe(true);
    expect(shots(e)).toEqual(['elf', 'elf']);
    until(e, 'hidden');
    until(e, 'resting');
    e.startle();
    e.deliver();
    for (let i = 0; i < 60; i++) e.update(1 / 60);
    expect(e.state).toBe('delivered');
    expect(resolveShot(aim(e.stop, e.x, 0.5, e.z), trees, []).surface).not.toBe('tree');
  });

  it('never rests in the Pincher family', () => {
    const e = elf(5, 'pincher');
    for (let i = 0; i < 60 * 60; i++) {
      e.ringLeft = 3;
      e.update(1 / 60);
      expect(e.state).not.toBe('resting');
    }
  });
});
