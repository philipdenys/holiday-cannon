import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createCratesGeometry } from '../src/entities/Crates';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG, type ElfKind, type Level } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { ROUTES, type Stop } from '../src/game/route';
import { SnowLoad } from '../src/game/SnowLoad';
import { inSight, resolveShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[0];
const place = (geometry: Mesh['geometry'], c: { x: number; z: number }, turn = 0) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.rotation.y = turn;
  m.updateMatrixWorld();
  return m;
};
const pine = createTreeGeometry();
const stack = createCratesGeometry();
const stacks = route.stops.flatMap((s) => s.crates!.flatMap((c) => (c ? [{ s, c }] : [])));
const blocks = [
  ...route.stops.flatMap((s) => s.trees).map((c) => place(pine, c)),
  ...stacks.map(({ s, c }) => Object.assign(place(stack, c, Math.atan2(s.x - c.x, s.z - c.z)), { userData: { crates: true } })),
];
const eye = (s: Stop) => new Vector3(s.x, CONFIG.eyeHeight, s.z);
const aim = (s: Stop, x: number, y: number, z: number) => new Ray(eye(s), new Vector3(x, y, z).sub(eye(s)).normalize());
const all: Level[] = ['ground', 'crates', 'tree'];
const elf = (seed: number, level: Level, kind: ElfKind = 'pincher', levels: Level[] = [level], carrying = false) => new ElfBrain(seeded(seed * 7654321), route.stops[seed % 3], { kind, level, levels, carrying });
const step = (e: ElfBrain) => {
  e.ringLeft = 3;
  e.update(1 / 60);
};
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) step(e);
  expect(e.state).toBe(state);
};
const face = (e: ElfBrain) => aim(e.stop, e.x, e.y + 1.05 * e.tuning.scale, e.z);

describe('Three levels', () => {
  it('lets ground elves show themselves past the crates', () => {
    for (const kind of ['pincher', 'skitter'] as const) {
      for (let seed = 1; seed < 40; seed++) {
        const e = elf(seed, 'ground', kind);
        until(e, 'exposed');
        expect(resolveShot(face(e), blocks, [e]).surface).toBe('elf');
      }
    }
  });

  it('shows elves up high clearly, in front of the branches or above the crates', () => {
    for (const level of ['crates', 'tree'] as const) {
      for (const kind of ['pincher', 'skitter'] as const) {
        for (let seed = 1; seed < 40; seed++) {
          const e = elf(seed, level, kind);
          if (level === 'crates') expect(inSight(eye(e.stop), blocks, e)).toBe(false);
          until(e, 'exposed');
          expect(e.y).toBeGreaterThan(level === 'tree' ? 3 : 1);
          expect(resolveShot(face(e), blocks, [e]).surface).toBe('elf');
        }
      }
    }
  });

  it('stops parcels with crates', () => {
    for (const { s, c } of stacks) expect(resolveShot(aim(s, c.x, 0.8, c.z), blocks, []).surface).toBe('crates');
  });

  it('keeps crates off the track', () => {
    for (const { c } of stacks) for (let t = 0; t < 60; t += 0.1) {
      const p = route.poseAt(t);
      expect(Math.hypot(c.x - p.x, c.z - p.z)).toBeGreaterThan(3.5);
    }
  });

  it('sprinkles snow well before an elf bursts out of a tree, and only then', () => {
    for (let seed = 1; seed < 30; seed++) {
      const e = elf(seed, 'tree');
      let lead = 0;
      while (e.state === 'hidden') {
        if (e.sprinkling) lead += 1 / 60;
        step(e);
      }
      expect(lead).toBeGreaterThan(0.7);
      expect(elf(seed, 'crates').sprinkling || elf(seed, 'ground').sprinkling).toBe(false);
    }
  });

  it('brings a hit elf down to the snow, in front of the tree and the crates', () => {
    for (const level of ['crates', 'tree'] as const) {
      for (let seed = 1; seed < 30; seed++) {
        const e = elf(seed, level, 'pincher', all);
        until(e, 'exposed');
        e.startle();
        const height = e.y;
        e.update(1 / 60);
        expect(e.y).toBe(height);
        e.deliver();
        for (let i = 0; i < 70; i++) e.update(1 / 60);
        expect(e.state).toBe('delivered');
        expect(e.y).toBe(0);
        expect(inSight(eye(e.stop), blocks, e)).toBe(true);
        const c = e.stop.crates![e.cover];
        if (c) expect(Math.hypot(c.x - e.x, c.z - e.z)).toBeGreaterThan(1.4);
        until(e, 'gone');
      }
    }
  });

  it('lets an elf climb between crates and the tree above, but never otherwise change tree', () => {
    let climbed = 0;
    for (let seed = 1; seed < 20; seed++) {
      const e = elf(seed, 'crates', 'pincher', all);
      const { cover } = e;
      const seen = new Set<Level>();
      for (let i = 0; i < 1800; i++) {
        step(e);
        seen.add(e.level);
        expect(e.cover).toBe(cover);
      }
      expect(seen.has('ground')).toBe(false);
      if (seen.size === 2) climbed++;
    }
    expect(climbed).toBeGreaterThan(10);
  });

  it('gets away upwards: back into hiding and out of the game', () => {
    for (const level of ['crates', 'tree'] as const) {
      const e = elf(3, level);
      until(e, 'exposed');
      e.ringLeft = 0.01;
      e.update(1 / 60);
      e.update(1 / 60);
      expect(e.gotAway).toBe(true);
      for (let i = 0; i < 60; i++) e.update(1 / 60);
      expect(e.state).toBe('gone');
    }
  });

  it('keeps raccoons, branches and light to the ground', () => {
    for (const level of ['crates', 'tree'] as const) {
      const e = elf(5, level);
      expect(e.flush() || e.lookOut(1) || e.dazzle(1)).toBe(false);
      until(e, 'exposed');
      for (const side of [-1, 1] as const) expect(new SnowLoad(e.stop, e.cover, side).covers(e)).toBe(false);
    }
  });

  it('loses a stolen parcel up there and stays in play', () => {
    for (const level of ['crates', 'tree'] as const) {
      for (let seed = 1; seed < 20; seed++) {
        const e = elf(seed, level, 'pincher', [level], true);
        until(e, 'exposed');
        const p = e.parcelPosition;
        expect(resolveShot(aim(e.stop, p.x, p.y, p.z), blocks, [e]).surface).toBe('stolen');
        e.loseParcel();
        until(e, 'hidden');
        expect(e.level).toBe(level);
      }
    }
  });

  it('starts after wave 1.1 and adds one level per wave', () => {
    expect(CONFIG.waves.slice(0, 3).map((w) => w.levels)).toEqual([undefined, ['ground', 'crates'], all]);
  });
});
