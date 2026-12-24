import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG, type ElfKind } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { ROUTES, type Stop } from '../src/game/route';
import { inSight, resolveShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[2];
const geometry = createTreeGeometry();
const trees = route.stops.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const eye = (s: Stop) => new Vector3(s.x, CONFIG.eyeHeight, s.z);
const aim = (s: Stop, x: number, y: number, z: number) => new Ray(eye(s), new Vector3(x, y, z).sub(eye(s)).normalize());
const elf = (seed: number, kind: ElfKind) => new ElfBrain(seeded(seed * 7654321), route.stops[seed % 3], { kind });
const step = (e: ElfBrain) => {
  e.ringLeft = 3;
  e.update(1 / 60);
};
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) step(e);
  expect(e.state).toBe(state);
};

describe('Sorting Pines route', () => {
  it('hides every kind of elf fully and shows him clearly', () => {
    for (const kind of ['pincher', 'skitter', 'wick', 'hatstand'] as const) {
      for (let seed = 1; seed < 25; seed++) {
        const e = elf(seed, kind);
        expect(inSight(eye(e.stop), trees, e)).toBe(false);
        until(e, 'exposed');
        expect(resolveShot(aim(e.stop, e.x, 1.05 * e.tuning.scale, e.z), trees, [e]).surface).toBe('elf');
      }
    }
  });

  it('keeps its trees off the track', () => {
    for (const tree of route.stops.flatMap((s) => s.trees)) {
      for (let t = 0; t < 60; t += 0.1) {
        const p = route.poseAt(t);
        expect(Math.hypot(tree.x - p.x, tree.z - p.z)).toBeGreaterThan(3.5);
      }
    }
  });
});

describe('Hatstand', () => {
  it('shows a hat on one side first, then looks out on the other', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = elf(seed, 'hatstand');
      let lead = 0;
      while (e.state === 'hidden') {
        if (e.decoy) lead += 1 / 60;
        step(e);
      }
      expect(lead).toBeGreaterThan(0.5);
      expect(e.state).toBe('peeking');
      expect(e.decoy!.side).toBe(-e.side);
      until(e, 'exposed');
      const { x, z } = e.decoy!;
      expect(resolveShot(aim(e.stop, x, 1.1 * e.tuning.scale, z), trees, [e]).surface).toBe('decoy');
    }
  });

  it('uses both sides', () => {
    const sides = new Set(Array.from({ length: 20 }, (_, i) => {
      const e = elf(i + 1, 'hatstand');
      until(e, 'peeking');
      return e.side;
    }));
    expect(sides.size).toBe(2);
  });

  it('pulls the hat in with him, and comes out without it once it is shot', () => {
    const e = elf(4, 'hatstand');
    until(e, 'exposed');
    until(e, 'hidden');
    expect(e.decoy).toBeNull();
    while (!e.decoy) step(e);
    e.loseDecoy();
    expect(e.decoy).toBeNull();
    until(e, 'exposed');
    expect(e.decoy).toBeNull();
    until(e, 'hidden');
    until(e, 'peeking');
    expect(e.decoy).not.toBeNull();
  });

  it('is the only one with a decoy', () => {
    for (const kind of ['pincher', 'skitter', 'wick'] as const) {
      const e = elf(2, kind);
      for (let i = 0; i < 1500; i++) {
        step(e);
        expect(e.decoy).toBeNull();
      }
    }
  });
});
