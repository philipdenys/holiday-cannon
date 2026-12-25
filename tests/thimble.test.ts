import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { ThimbleBrain, type ThimbleState } from '../src/game/ThimbleBrain';
import { resolveThimbleShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stop = ROUTES[2].stops[0];
const covers = coversOf(ROUTES[2]);
const T = CONFIG.thimble;
const eye = new Vector3(stop.x, CONFIG.eyeHeight + stop.up, stop.z);
const shootAt = (b: ThimbleBrain, { x, y, z }: { x: number; y: number; z: number }) => resolveThimbleShot(new Ray(eye, new Vector3(x, y, z).sub(eye).normalize()), covers, b);
const until = (b: ThimbleBrain, ...states: ThimbleState[]) => {
  for (let i = 0; i < 9000 && !states.includes(b.state); i++) b.update(1 / 60);
  expect(states).toContain(b.state);
};
const land = (b: ThimbleBrain) => {
  b.startle();
  return b.hit();
};
/** Thimble in the given phase; in the first two she has just hidden. */
const inPhase = (phase: number, seed = 1) => {
  const b = new ThimbleBrain(seeded(seed * 331), stop);
  until(b, 'hidden');
  for (let i = 0; i < phase * T.phases[0].hits; i++) {
    until(b, 'exposed');
    land(b);
    until(b, 'hidden', 'waiting');
  }
  expect(b.phase).toBe(phase);
  return b;
};
const seeds = [1, 2, 3, 4, 5, 6, 7, 8];

describe('Thimble', () => {
  it('cannot be hit while she looks the courier up', () => {
    const b = new ThimbleBrain(seeded(3), stop);
    while (b.state !== 'hidden') {
      expect(b.weakPoint).toBeNull();
      b.update(1 / 60);
    }
  });

  it.each([0, 1])('phase %i: a pine covers all of her while she hides', (phase) => {
    for (const seed of seeds) {
      const b = inPhase(phase, seed);
      for (const part of b.body) expect(shootAt(b, part).surface).toBe('tree');
    }
  });

  it.each([0, 1])('phase %i: can be hit in the head and the chest when she leans out', (phase) => {
    for (const seed of seeds) {
      const b = inPhase(phase, seed);
      until(b, 'exposed');
      for (const part of b.body.slice(0, 2)) expect(shootAt(b, part).surface, `${seed} ${b.cover} ${b.side}`).toBe('boss');
    }
  });

  it('opens with her signature move, and labels still fall as she leaves', () => {
    for (const seed of seeds) {
      const b = new ThimbleBrain(seeded(seed * 77), stop);
      until(b, 'shaking');
      expect([b.cover, b.showerAt]).toEqual([1, 1]);
      until(b, 'dashing', 'peeking', 'exposed');
      expect(b.state).toBe('dashing');
      expect(b.shower).toBeGreaterThan(0.3);
    }
  });

  it('leaves to either side', () => {
    const sides = new Set(seeds.map((seed) => {
      const b = new ThimbleBrain(seeded(seed * 7919), stop);
      until(b, 'dashing');
      return b.side;
    }));
    expect(sides.size).toBe(2);
  });

  it('needs four, four and one, and hides in between', () => {
    const b = inPhase(0);
    const results: string[] = [];
    for (let i = 0; i < 9; i++) {
      until(b, i < 8 ? 'exposed' : 'waiting');
      expect(b.hitsLeft).toBe(9 - i);
      results.push(land(b));
      expect(b.weakPoint).toBeNull();
    }
    expect(results).toEqual(['hit', 'hit', 'hit', 'phase', 'hit', 'hit', 'hit', 'phase', 'defeated']);
    expect(b.hitsLeft).toBe(0);
  });
});

describe('The hats of her village', () => {
  it('only go up in the second phase', () => {
    const b = inPhase(0, 2);
    for (let i = 0; i < 1800; i++) {
      b.update(1 / 60);
      expect(b.hats).toHaveLength(0);
    }
  });

  it('go up just before she comes out, away from her and in plain view', () => {
    for (const seed of seeds) {
      const b = inPhase(1, seed);
      until(b, 'peeking', 'dashing');
      expect(b.hats.length).toBe(T.phases[1].count);
      if (b.state === 'peeking') until(b, 'exposed');
      for (const h of b.hats) {
        if (b.state === 'exposed') expect(Math.hypot(h.x - b.x, h.z - b.z)).toBeGreaterThan(1.8);
        expect(shootAt(b, { ...h, y: T.hat.height }).surface).toMatch(/decoy|boss/);
      }
    }
  });

  it('go up again every time she comes out', () => {
    for (const seed of seeds) {
      const b = inPhase(1, seed);
      for (let i = 0; i < 20; i++) {
        until(b, 'peeking', 'dashing');
        expect(b.hats).toHaveLength(T.phases[1].count);
        until(b, 'hidden');
      }
    }
  });

  it('cost a parcel but never hurt her, and one hat drops once', () => {
    const b = inPhase(1, 3);
    until(b, 'exposed');
    const hat = b.hats[0];
    const left = b.hitsLeft;
    expect(b.dropHat(hat)).toBe(true);
    expect(b.dropHat(hat)).toBe(false);
    expect(b.hitsLeft).toBe(left);
  });
});

describe('Her last stand', () => {
  it('is in the open, at the dead mailbox, and only a parcel ends it', () => {
    for (const seed of seeds) {
      const b = inPhase(2, seed);
      expect(b.state).toBe('waiting');
      expect(Math.hypot(b.x - b.mailbox.x, b.z - b.mailbox.z)).toBeLessThan(2);
      for (const part of b.body) expect(shootAt(b, part).surface).toBe('boss');
      const { x, z } = b;
      for (let i = 0; i < 60 * 300; i++) b.update(1 / 60);
      expect([b.state, b.x, b.z, b.hats.length]).toEqual(['waiting', x, z, 0]);
      expect(land(b)).toBe('defeated');
    }
  });

  it('does not take her through a tree', () => {
    for (const seed of seeds) {
      const b = inPhase(1, seed);
      for (let i = 0; i < T.phases[1].hits; i++) {
        until(b, 'exposed');
        land(b);
      }
      until(b, 'stepping');
      while (b.state === 'stepping') {
        for (const t of stop.trees) expect(Math.hypot(b.x - t.x, b.z - t.z)).toBeGreaterThan(1.9);
        b.update(1 / 60);
      }
    }
  });

  it('stops the clock, but not the reload', () => {
    const r = new Round();
    r.start(CONFIG.waves.find((w) => w.thimble)!);
    r.update(50);
    r.fire();
    r.reload();
    r.held = true;
    for (let i = 0; i < 600; i++) r.update(0.1);
    expect([r.state, r.timeLeft, r.reloadLeft, r.ammo]).toEqual(['playing', 40, 0, 5]);
    r.win();
    expect([r.failed, r.stars]).toEqual([false, 3]);
    r.start();
    expect(r.held).toBe(false);
  });
});
