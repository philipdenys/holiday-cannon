import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { Radio } from '../src/game/Radio';
import { Round } from '../src/game/Round';
import { mailboxSpots, ROUTES, type Stop } from '../src/game/route';
import { inSight, resolveShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[2];
const blocks = coversOf(route);
const eye = (s: Stop) => new Vector3(s.x, CONFIG.eyeHeight, s.z);
const aim = (s: Stop, x: number, y: number, z: number) => new Ray(eye(s), new Vector3(x, y, z).sub(eye(s)).normalize());
const stacker = (seed: number) => new ElfBrain(seeded(seed * 7654321), route.stops[seed % 3], { kind: 'stacker' });
const step = (e: ElfBrain) => {
  e.ringLeft = 5;
  e.update(1 / 60);
};
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) step(e);
  expect(e.state).toBe(state);
};
const top = CONFIG.tower.base + CONFIG.tower.parcels.reduce((a, b) => a + b, 0);
const scale = CONFIG.elf.scale;

describe('Stacker', () => {
  it('carries a tower taller than he is', () => {
    expect(top - CONFIG.tower.base).toBeGreaterThan(CONFIG.tower.base);
  });

  it('hides, tower and all', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = stacker(seed);
      expect(inSight(eye(e.stop), blocks, e)).toBe(false);
      for (const y of [1.4, 2, top]) expect(resolveShot(aim(e.stop, e.x, y * scale, e.z), blocks, []).surface).toMatch(/tree|crates/);
    }
  });

  it('counts as hit wherever the parcel lands, tower included', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = stacker(seed);
      until(e, 'exposed');
      for (const y of [0.5, 1, 1.4, 1.9, 2.5]) expect([y, resolveShot(aim(e.stop, e.x, y * scale, e.z), blocks, [e]).elf]).toEqual([y, e]);
    }
  });

  it('sways worst just before he moves', () => {
    const e = stacker(3);
    until(e, 'exposed');
    const before = e.tower!;
    let last = before;
    while (e.state === 'exposed') {
      last = e.tower!;
      step(e);
    }
    expect(last).toBeGreaterThan(0.9);
    expect(before).toBeLessThan(0.3);
    expect(e.state).toBe('dashing');
  });

  it('crosses slowly, with one stop in the open', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = stacker(seed);
      until(e, 'dashing');
      const seen: string[] = [];
      let speed = 0;
      while (e.state !== 'hidden') {
        const [x, z] = [e.x, e.z];
        step(e);
        speed = Math.max(speed, Math.hypot(e.x - x, e.z - z) * 60);
        if (seen.at(-1) !== e.state) seen.push(e.state);
      }
      expect(seen).toEqual(['dashing', 'resting', 'dashing', 'hidden']);
      expect(speed).toBeLessThan(CONFIG.elf.dashSpeed * 0.7);
    }
  });

  it('has no tower left once it has come down, and it pays a bonus', () => {
    const e = stacker(2);
    until(e, 'exposed');
    e.startle();
    expect(e.tower).toBe(1);
    e.deliver();
    expect(e.tower).toBeNull();
    const round = new Round();
    round.start();
    round.hit();
    expect([round.topple(), round.score, round.streak]).toEqual([CONFIG.tower.bonus, 100 + CONFIG.tower.bonus, 1]);
  });

  it('is the only one with a tower', () => {
    for (const kind of ['pincher', 'skitter', 'wick', 'hatstand'] as const) expect(new ElfBrain(seeded(9), route.stops[0], { kind }).tower).toBeNull();
  });
});

describe('the eleven mailboxes', () => {
  const spots = mailboxSpots(route.stops[1]);

  it('are eleven, off the track', () => {
    expect(spots).toHaveLength(11);
    for (const p of spots) {
      for (let t = 0; t < 60; t += 0.1) {
        const { x, z } = route.poseAt(t);
        expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(1.8);
      }
    }
  });

  it('hide nobody at the trees, and no others stand near them', () => {
    // Highest point of a mailbox, seen from the sledge, against the ground at the nearest hiding place.
    const s = route.stops[1];
    const nearest = Math.min(...s.frames.map((f) => Math.hypot(f.ax - s.x, f.az - s.z)));
    expect((CONFIG.eyeHeight - 0.98) / CONFIG.mailboxRow.radius).toBeGreaterThan((CONFIG.eyeHeight - 0.42 * 0.7) / nearest);
    expect(s.buildings).not.toContain('post');
  });

  it('are counted by Tove, and Button answers', () => {
    const radio = new Radio(null);
    radio.startRound();
    expect(radio.cue('mailboxes')).toMatch(/every year/);
    expect(radio.cue('mailboxes')).toBeNull();
  });
});
