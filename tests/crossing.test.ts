import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG, type ElfKind } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { Radio } from '../src/game/Radio';
import { ROUTES } from '../src/game/route';
import { resolveShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { stops } = ROUTES[1];
const geometry = createTreeGeometry();
const trees = stops.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const step = (e: ElfBrain) => {
  e.ringLeft = 3;
  e.update(1 / 60);
};
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) step(e);
  expect(e.state).toBe(state);
};
/** A run from the first tree, as [states in order, tree he ends at]. */
const run = (e: ElfBrain) => {
  const seen: string[] = [];
  let farthest = 0;
  while (e.state !== 'hidden') {
    const [x, z] = [e.x, e.z];
    step(e);
    farthest = Math.max(farthest, Math.hypot(e.x - x, e.z - z));
    if (seen.at(-1) !== e.state) seen.push(e.state);
  }
  // He runs; he never jumps.
  expect(farthest).toBeLessThan(0.2);
  return seen;
};
const start = (seed: number, kind: ElfKind, cover: number) =>
  new ElfBrain(seeded(seed * 331), stops[seed % 3], { kind, crossings: true, avoid: [0, 1, 2].filter((i) => i !== cover) });

describe('the long way round', () => {
  it.each(['pincher', 'wick'] as const)('takes a %s along the whole row, with one stop in plain sight', (kind) => {
    const stoppedAt = new Set<boolean>();
    for (let seed = 1; seed < 30; seed++) {
      const e = start(seed, kind, 0);
      e.flush();
      expect(e.state).toBe('dashing');
      until(e, 'resting');
      const { frames } = e.stop;
      const s = [0.42, 1.05].map((y) => {
        const eye = new Vector3(e.stop.x, CONFIG.eyeHeight, e.stop.z);
        return resolveShot(new Ray(eye, new Vector3(e.x, y * e.tuning.scale, e.z).sub(eye).normalize()), trees, [e]).surface;
      });
      expect(s).toEqual(['elf', 'elf']);
      const near = (i: number) => Math.hypot(e.x - frames[i].ax, e.z - frames[i].az);
      stoppedAt.add(near(0) < near(2));
      expect(run(e)).toEqual(['resting', 'dashing', 'hidden']);
      expect(e.cover).toBe(2);
      expect(near(2)).toBeLessThan(0.01);
    }
    // Either gap, so nobody can wait at the same one every time.
    expect(stoppedAt.size).toBe(2);
  });

  it('lets a Skitter catch his breath in both gaps', () => {
    const e = start(3, 'skitter', 2);
    e.flush();
    expect(run(e)).toEqual(['dashing', 'resting', 'dashing', 'resting', 'dashing', 'hidden']);
    expect(e.cover).toBe(0);
  });

  it('gives him one gap from the middle tree', () => {
    const e = start(2, 'pincher', 1);
    e.flush();
    expect(run(e)).toEqual(['dashing', 'resting', 'dashing', 'hidden']);
    expect(e.cover).not.toBe(1);
  });

  it('avoids stopping on top of someone who sits in a gap', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { frames } = stops[0];
      const taken = { x: (frames[0].ax + frames[1].ax) / 2, z: (frames[0].az + frames[1].az) / 2 };
      const e = new ElfBrain(seeded(seed * 97), stops[0], { crossings: true, avoid: [1, 2], occupied: (x, z) => Math.hypot(x - taken.x, z - taken.z) < 1 });
      e.flush();
      until(e, 'resting');
      expect(Math.hypot(e.x - taken.x, e.z - taken.z)).toBeGreaterThan(3);
    }
  });

  it('leaves enough time on his ring to finish a run', () => {
    let away = 0;
    for (let seed = 1; seed < 40; seed++) {
      const e = start(seed, 'pincher', 0);
      e.flush();
      while (e.state !== 'hidden' && e.state !== 'escaping') e.update(1 / 60);
      if (e.gotAway) away++;
    }
    expect(away).toBe(0);
  });

  it('can be snowed in halfway and forgets the rest of the run', () => {
    const e = start(5, 'pincher', 0);
    e.flush();
    until(e, 'resting');
    e.snow(1, -1);
    until(e, 'hidden');
    expect(e.cover).toBe(1);
  });
});

describe('Odile and the stamp', () => {
  it('changes the subject and then keeps quiet', () => {
    const radio = new Radio(null);
    radio.update(20);
    expect(radio.cue('stamp')).toBe('Old ink. Watch the road.');
    radio.update(15);
    expect(radio.cue('stolen')).toBeNull();
    radio.update(12);
    expect(radio.cue('stolen')).not.toBeNull();
  });
});
