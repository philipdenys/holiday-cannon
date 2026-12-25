import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { FrankerBrain, type FrankerState } from '../src/game/FrankerBrain';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { resolveFrankerShot } from '../src/systems/shooting';

const F = CONFIG.franker;
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stop = ROUTES[3].stops[0];
const eye = new Vector3(stop.x, CONFIG.eyeHeight + stop.up, stop.z);
const shootAt = (b: FrankerBrain, spot: { x: number; y: number }, out = 0) => {
  const { x, y, z } = b.at(spot, out);
  return resolveFrankerShot(new Ray(eye, new Vector3(x, y, z).sub(eye).normalize()), [], b);
};
const until = (b: FrankerBrain, ...states: FrankerState[]) => {
  for (let i = 0; i < 9000 && !states.includes(b.state); i++) b.update(1 / 60);
  expect(states).toContain(b.state);
};
const jam = (b: FrankerBrain) => {
  until(b, 'open');
  b.startle();
  return b.hit();
};
const inPhase = (phase: number, seed = 1) => {
  const b = new FrankerBrain(seeded(seed * 331), stop);
  while (b.phase < phase) jam(b);
  return b;
};
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];

describe('The Great Franker', () => {
  it('is all brass until a hatch opens, and then only that hatch counts', () => {
    const b = new FrankerBrain(seeded(3), stop);
    for (const h of F.hatches) expect(shootAt(b, h).surface).toBe('brass');
    until(b, 'open');
    F.hatches.forEach((h, i) => expect(shootAt(b, h).surface).toBe(i === b.next ? 'boss' : 'brass'));
  });

  it('opens a hatch only once the arms have fallen past it', () => {
    for (const seed of seeds) {
      const b = new FrankerBrain(seeded(seed * 77), stop);
      for (let n = 0; n < 6; n++) {
        until(b, 'raising');
        until(b, 'open');
        F.arms.forEach((x, i) => {
          if (b.direction * x < b.direction * F.hatches[b.next].x) expect(b.arm(i)).toBeLessThan(F.rest);
        });
      }
    }
  });

  it('never opens a jammed hatch again', () => {
    for (const seed of seeds) {
      const b = inPhase(2, seed);
      expect(new Set(b.jammed).size).toBe(F.phases[0].hits + F.phases[1].hits);
    }
  });

  it('lets an elf point out the hatch that opens, while others only rattle', () => {
    const b = inPhase(1);
    for (let n = 0; n < 3; n++) {
      until(b, 'raising');
      const { caller } = b;
      expect(caller).not.toBeNull();
      expect(b.rattling.length).toBeGreaterThan(1);
      until(b, 'open');
      expect(b.next).toBe(caller);
      until(b, 'idle');
    }
  });

  it('has Franks in the queue who stop a parcel for the lowest hatches, and none for the others', () => {
    const b = inPhase(1);
    let blocked = 0;
    let frames = 0;
    for (; frames < 60 * 30; frames++) {
      b.update(1 / 60);
      const front = shootAt(b, F.hatches[2]);
      if (front.point.z > b.at(F.hatches[2]).z + 2) blocked++;
      const high = shootAt(b, F.hatches[7]);
      expect(high.point.z).toBeLessThan(b.at(F.hatches[7]).z + 2);
    }
    expect(blocked).toBeGreaterThan(0);
    // There is always a gap to shoot through.
    expect(blocked).toBeLessThan(frames * 0.45);
  });

  it('ends at Hobb’s window, which opens slowly and never closes again', () => {
    const b = inPhase(2);
    until(b, 'opening');
    expect(shootAt(b, F.window).surface).toBe('brass');
    until(b, 'waiting');
    for (let i = 0; i < 60 * 60; i++) b.update(1 / 60);
    expect(shootAt(b, F.window).surface).toBe('boss');
    b.startle();
    expect(b.hit()).toBe('defeated');
    expect(b.hitsLeft).toBe(0);
    b.update(F.farewell);
    expect(b.lit).toBe(0);
  });
});

describe('The last parcel', () => {
  it('is the only one, however often it is fired or reloaded', () => {
    const r = new Round();
    r.start(CONFIG.waves.find((w) => w.franker));
    r.fire();
    r.reload();
    r.runDry();
    r.update(10);
    expect(r.fire()).toBe(false);
    expect(r.reload()).toBe(false);
    for (let i = 0; i < 3; i++) {
      r.give();
      expect(r.fire()).toBe(true);
      expect(r.ammo).toBe(0);
      r.update(5);
      expect(r.ammo).toBe(0);
    }
  });
});
