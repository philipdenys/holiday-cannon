import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG } from '../src/game/config';
import { CritterBrain, type CritterKind, type CritterState } from '../src/game/CritterBrain';
import { ElfBrain } from '../src/game/ElfBrain';
import { ROUTES } from '../src/game/route';
import { resolveShot } from '../src/systems/shooting';

const STOPS = ROUTES[0].stops;

const geometry = createTreeGeometry();
const trees = STOPS.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const KINDS: CritterKind[] = ['raccoon', 'hare'];
const PATHS = STOPS.flatMap((stop) => [[0, 1], [1, 0], [1, 2], [2, 1]].map(([from, to]) => ({ stop, from, to })));

function runUntil(c: CritterBrain, state: CritterState) {
  for (let i = 0; i < 1200 && c.state !== state; i++) c.update(1 / 60);
  expect(c.state).toBe(state);
}
const shoot = (c: CritterBrain, elves: ElfBrain[] = []) => {
  const eye = new Vector3(c.stop.x, CONFIG.eyeHeight, c.stop.z);
  return resolveShot(new Ray(eye, new Vector3(c.x, c.y + 0.5, c.z).sub(eye).normalize()), trees, elves, [c]);
};

describe('CritterBrain', () => {
  it('starts and ends out of sight, and shows himself in between', () => {
    for (const kind of KINDS) {
      for (const { stop, from, to } of PATHS) {
        const c = new CritterBrain(kind, stop, from, to);
        expect(shoot(c).surface).toBe('tree');
        let seen = 0;
        while (c.state !== 'gone') {
          c.update(1 / 60);
          if (shoot(c).critter) seen += 1 / 60;
        }
        expect(shoot(c).surface).toBe('tree');
        expect(seen).toBeGreaterThan(0.6);
      }
    }
  });

  it('a raccoon heads for the elf, and nobody starts behind the elf’s tree', () => {
    for (const stop of STOPS) {
      for (const elf of [0, 1, 2]) {
        for (const roll of [0, 0.3, 0.6, 0.99]) {
          for (const kind of KINDS) {
            const c = CritterBrain.enter(kind, stop, () => roll, elf);
            expect(Math.hypot(c.x - stop.frames[elf].ax, c.z - stop.frames[elf].az)).toBeGreaterThan(1);
            if (kind === 'raccoon') expect(c.cover).toBe(elf);
          }
        }
      }
    }
  });

  it('only the raccoon keeps the parcel, and both run off', () => {
    for (const kind of KINDS) {
      const c = new CritterBrain(kind, STOPS[0], 0, 1);
      runUntil(c, 'crossing');
      c.startle();
      expect(c.hittable).toBe(false);
      c.hit();
      expect(c.holding).toBe(kind === 'raccoon');
      runUntil(c, 'fleeing');
      runUntil(c, 'gone');
    }
  });
});

describe('animals and elves', () => {
  it('an animal in front of an elf takes the shot, even one at his stolen parcel', () => {
    const elf = new ElfBrain(() => 0.7, STOPS[0], { carrying: true });
    while (elf.state !== 'exposed') elf.update(1 / 60);
    const c = new CritterBrain('raccoon', STOPS[0], 0, 1);
    runUntil(c, 'crossing');
    const p = elf.parcelPosition;
    c.x = p.x + (STOPS[0].x - p.x) * 0.1;
    c.z = p.z + (STOPS[0].z - p.z) * 0.1;
    expect(shoot(c, [elf]).surface).toBe('critter');
  });

  it('a raccoon chases out a hiding elf only', () => {
    const elf = new ElfBrain(Math.random, STOPS[0]);
    const before = elf.cover;
    expect(elf.flush()).toBe(true);
    expect([elf.state, elf.cover === before]).toEqual(['dashing', false]);
    expect(elf.flush()).toBe(false);
  });

  it('the penalty takes a second off the ring but never closes it', () => {
    const elf = new ElfBrain(Math.random, STOPS[0]);
    expect(elf.loseTime(1)).toBe(true);
    expect(elf.ringLeft).toBe(CONFIG.elf.ringTime - 1);
    elf.ringLeft = 0.9;
    elf.loseTime(1);
    expect(elf.ringLeft).toBe(CONFIG.critter.ringFloor);
    elf.ringLeft = 0.1;
    elf.loseTime(1);
    expect(elf.ringLeft).toBe(0.1);
    elf.startle();
    expect(elf.loseTime(1)).toBe(false);
  });
});
