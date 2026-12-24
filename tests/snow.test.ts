import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { BossBrain } from '../src/game/BossBrain';
import { CONFIG } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { SnowLoad } from '../src/game/SnowLoad';
import { resolveShot } from '../src/systems/shooting';

const STOPS = ROUTES[0].stops;

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const geometry = createTreeGeometry();
const trees = STOPS.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const every = STOPS.flatMap((s) => s.frames.flatMap((_, i) => [new SnowLoad(s, i, 1), new SnowLoad(s, i, -1)]));
const run = (thing: { update(dt: number): void }, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) thing.update(1 / 60);
};
const shoot = (load: SnowLoad, at: { x: number; y: number; z: number }, elves: ElfBrain[] = []) => {
  const eye = new Vector3(load.stop.x, CONFIG.eyeHeight, load.stop.z);
  return resolveShot(new Ray(eye, new Vector3(at.x, at.y, at.z).sub(eye).normalize()), trees, elves, [], every);
};
/** An elf leaning out below the given branch. */
const below = (load: SnowLoad) => {
  const elf = new ElfBrain(seeded(9), load.stop, { avoid: load.stop.frames.map((_, i) => i).filter((i) => i !== load.cover) });
  expect(elf.lookOut(load.side)).toBe(true);
  while (elf.state !== 'exposed') elf.update(1 / 60);
  return elf;
};

describe('SnowLoad', () => {
  it('can be shot on every tree and both sides, and never covers the elf below', () => {
    for (const load of every) {
      expect(shoot(load, load.position).load).toBe(load);
      const elf = below(load);
      expect(load.covers(elf)).toBe(true);
      for (const y of [0.42, 1.05]) expect(shoot(load, { x: elf.x, y: y * CONFIG.elf.scale, z: elf.z }, [elf]).surface).toBe('elf');
    }
  });

  it('leaves the head of the tall boss free', () => {
    const boss = new BossBrain(seeded(5), STOPS[0]);
    for (const load of every.filter((l) => l.stop === STOPS[0])) {
      boss.snow(load.cover, load.side);
      run(boss, 0.3);
      expect(shoot(load, boss.weakPoint!).surface).not.toBe('branch');
    }
  });

  it('falls once, then needs time to fill up', () => {
    const load = every[0];
    expect([load.drop(), load.drop()]).toEqual([true, false]);
    expect(shoot(load, load.position).load).toBeUndefined();
    run(load, CONFIG.snowLoad.refill + 0.1);
    expect(load.drop()).toBe(true);
    load.size = 1;
  });

  it('puts one loaded branch on every cover tree', () => {
    const loads = SnowLoad.scatter(STOPS, seeded(3));
    expect(new Set(loads.map((l) => `${STOPS.indexOf(l.stop)}${l.cover}`)).size).toBe(9);
    expect(new Set(loads.map((l) => l.side)).size).toBe(2);
  });
});

describe('getting snowed in', () => {
  it('holds an elf still, stops his ring and lets go again', () => {
    const load = every[2];
    const elf = below(load);
    elf.startle();
    elf.snow(load.cover, load.side);
    const ring = elf.ringLeft;
    run(elf, CONFIG.snowLoad.stuck - 0.1);
    expect([elf.state, elf.hittable, elf.ringLeft]).toEqual(['snowed', true, ring]);
    run(elf, 0.2);
    expect(elf.state).toBe('retreating');
  });

  it('only brings out an elf who is hiding', () => {
    const elf = below(every[0]);
    expect(elf.lookOut(1)).toBe(false);
  });

  it('holds the boss with his weak spot in view, in every phase', () => {
    for (const phase of [0, 1, 2]) {
      const boss = new BossBrain(seeded(7), STOPS[0]);
      while (boss.state !== 'hidden') boss.update(1 / 60);
      boss.phase = phase;
      expect(boss.lookOut(1)).toBe(true);
      boss.snow(1, 1);
      run(boss, 1);
      expect(boss.weakPoint).not.toBeNull();
      run(boss, 1.1);
      expect(boss.state).toBe('retreating');
    }
  });

  it('pays a small bonus, keeps the streak and counts as a good shot', () => {
    const r = new Round();
    r.start();
    r.fire();
    r.hit();
    expect(r.trick(CONFIG.snowLoad.bonus)).toBe(CONFIG.snowLoad.bonus);
    r.shots = 2;
    expect(r.accuracy).toBe(1);
    expect(r.hit()).toBe(200);
  });
});
