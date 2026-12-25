import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { ElfBrain, type ElfOptions, type ElfState } from '../src/game/ElfBrain';
import { ROUTES, type Stop } from '../src/game/route';
import { resolveShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const STOPS = ROUTES[0].stops;

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const trees = coversOf(ROUTES[0]);
const aim = (s: Stop, x: number, y: number, z: number) => {
  const eye = new Vector3(s.x, CONFIG.eyeHeight + s.up, s.z);
  return new Ray(eye, new Vector3(x, y, z).sub(eye).normalize());
};
const make = (seed: number, options?: ElfOptions, stop = STOPS[seed % STOPS.length]) => new ElfBrain(seeded(seed * 331), stop, options);
const S = CONFIG.elf.scale;

function runUntil(elf: ElfBrain, state: ElfState) {
  for (let i = 0; i < 6000 && elf.state !== state; i++) {
    elf.ringLeft = CONFIG.elf.ringTime; // the ring has its own tests
    elf.update(1 / 60);
  }
  expect(elf.state).toBe(state);
}

describe('ElfBrain', () => {
  it('peeks, retreats and dashes over time', () => {
    const elf = make(7);
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 60; i++) {
      elf.ringLeft = 5; // keep him in play
      elf.update(1 / 60);
      seen.add(elf.state);
    }
    expect([...seen].sort()).toEqual(['dashing', 'exposed', 'hidden', 'peeking', 'retreating']);
  });

  it('two elves never lean out at the same spot', () => {
    const elves: ElfBrain[] = [];
    const occupied = (x: number, z: number) =>
      elves.some((e) => ['peeking', 'exposed'].includes(e.state) && Math.hypot(e.spot.x - x, e.spot.z - z) < 1.8);
    elves.push(make(2, { occupied }, STOPS[2]), make(5, { occupied }, STOPS[2]), make(8, { occupied }, STOPS[2]));
    for (let i = 0; i < 60 * 120; i++) {
      for (const e of elves) {
        e.ringLeft = 5;
        e.update(1 / 60);
      }
      const out = elves.filter((e) => e.state === 'exposed');
      for (const a of out) for (const b of out) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.5);
    }
  });

  it('stays hidden when both sides of the tree are occupied', () => {
    const elf = make(3, { occupied: () => true });
    for (let i = 0; i < 600; i++) elf.update(1 / 60);
    expect(elf.state).toBe('hidden');
  });

  it('sits down after a delivery, then leaves', () => {
    const elf = make(5);
    runUntil(elf, 'exposed');
    elf.startle();
    expect(elf.hittable).toBe(false);
    elf.deliver();
    runUntil(elf, 'leaving');
    runUntil(elf, 'gone');
  });
});

describe('cover and shots', () => {
  it('a tree completely covers a hidden elf', () => {
    for (let seed = 1; seed < 12; seed++) {
      const elf = make(seed, { carrying: true });
      for (const y of [0.1, 0.5, 0.9, 1.3, 1.6]) {
        for (const dx of [-0.42, 0, 0.42]) {
          const wide = y > 1.2 ? dx * 0.4 : dx;
          const { rx, rz } = elf.stop.frames[elf.cover];
          expect(resolveShot(aim(elf.stop, elf.x + rx * wide * S, y * S, elf.z + rz * wide * S), trees, []).surface).toMatch(/tree|crates/);
        }
      }
      const p = elf.parcelPosition;
      expect(resolveShot(aim(elf.stop, p.x, p.y, p.z), trees, []).surface).toMatch(/tree|crates/);
    }
  });

  it('an exposed elf can be hit on the head, and a tree still blocks', () => {
    for (let seed = 1; seed < 12; seed++) {
      const elf = make(seed);
      runUntil(elf, 'exposed');
      expect(resolveShot(aim(elf.stop, elf.x, 0.95 * S, elf.z), trees, [elf]).elf).toBe(elf);
      const c = elf.stop.trees[elf.cover];
      expect(resolveShot(aim(elf.stop, c.x, 1, c.z), trees, [elf]).surface).toMatch(/tree|crates/);
    }
  });

  it('a delivered elf sits in full view', () => {
    for (let seed = 1; seed < 30; seed++) {
      const elf = make(seed);
      runUntil(elf, seed % 2 ? 'exposed' : 'dashing');
      for (let i = 0; i < seed; i++) elf.update(1 / 60);
      elf.startle();
      elf.deliver();
      for (let i = 0; i < 30; i++) elf.update(1 / 60);
      // Nothing in front of him; what stands behind him does no harm.
      const ray = aim(elf.stop, elf.x, 0.5 * S, elf.z);
      expect([seed, resolveShot(ray, trees, []).point.distanceTo(ray.origin) > new Vector3(elf.x, 0.5 * S, elf.z).distanceTo(ray.origin) - 0.3]).toEqual([seed, true]);
    }
  });

  it('the stolen parcel is its own target, and the head still counts as the elf', () => {
    for (let seed = 1; seed < 12; seed++) {
      const elf = make(seed, { carrying: true });
      runUntil(elf, 'exposed');
      const p = elf.parcelPosition;
      expect(resolveShot(aim(elf.stop, p.x, p.y, p.z), trees, [elf]).surface).toBe('stolen');
      expect(resolveShot(aim(elf.stop, elf.x, 0.95 * S, elf.z), trees, [elf]).surface).toBe('elf');
      elf.loseParcel();
      expect(elf.state).toBe('retreating');
      runUntil(elf, 'hidden');
      runUntil(elf, 'exposed');
      expect(resolveShot(aim(elf.stop, p.x, p.y, p.z), trees, [elf]).surface).not.toBe('stolen');
    }
  });
});

describe('postmark ring', () => {
  it('runs only while he is in view, then he gets away', () => {
    const elf = make(4, { pace: 1.25 }, STOPS[1]);
    let inView = 0;
    while (!elf.gotAway && inView < 20) {
      const before = elf.ringLeft;
      const visible = elf.hittable;
      elf.update(1 / 60);
      if (elf.gotAway) break;
      // He may step out during this very update; the ring starts on the next one.
      if (visible) inView += 1 / 60;
      else expect(elf.ringLeft).toBe(before);
    }
    expect(inView).toBeCloseTo(CONFIG.elf.ringTime / 1.25, 1);
    expect(elf.hittable).toBe(false);
    runUntil(elf, 'gone');
  });

  it('stops once a parcel is on its way', () => {
    const elf = make(9);
    runUntil(elf, 'exposed');
    elf.ringLeft = 0.01;
    elf.startle();
    elf.update(0.5);
    expect(elf.gotAway).toBe(false);
  });
});
