import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { resolveShot } from '../src/systems/shooting';

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const geometry = createTreeGeometry();
const trees = CONFIG.covers.map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const eye = new Vector3(CONFIG.eye.x, CONFIG.eye.y, CONFIG.eye.z);
const aim = (x: number, y: number, z: number) => new Ray(eye.clone(), new Vector3(x, y, z).sub(eye).normalize());
const S = CONFIG.elf.scale;

function runUntil(elf: ElfBrain, state: ElfState) {
  for (let i = 0; i < 6000 && elf.state !== state; i++) elf.update(1 / 60);
  expect(elf.state).toBe(state);
}

describe('ElfBrain', () => {
  it('peeks, retreats and dashes over time', () => {
    const elf = new ElfBrain(seeded(7));
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 60; i++) {
      elf.update(1 / 60);
      seen.add(elf.state);
    }
    expect([...seen].sort()).toEqual(['dashing', 'exposed', 'hidden', 'peeking', 'retreating']);
  });

  it('stays hidden when both sides of the tree are occupied', () => {
    const elf = new ElfBrain(seeded(3), () => true);
    for (let i = 0; i < 600; i++) elf.update(1 / 60);
    expect(elf.state).toBe('hidden');
  });

  it('sits down after a delivery, then leaves', () => {
    const elf = new ElfBrain(seeded(5));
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
      const elf = new ElfBrain(seeded(seed * 991));
      for (const y of [0.1, 0.5, 0.9, 1.3, 1.6]) {
        for (const dx of [-0.42, 0, 0.42]) {
          const wide = y > 1.2 ? dx * 0.4 : dx;
          expect(resolveShot(aim(elf.x + wide * S, y * S, elf.z), trees, []).surface).toBe('tree');
        }
      }
    }
  });

  it('an exposed elf can be hit on the head, and a tree still blocks', () => {
    for (let seed = 1; seed < 12; seed++) {
      const elf = new ElfBrain(seeded(seed * 577));
      runUntil(elf, 'exposed');
      expect(resolveShot(aim(elf.x, 0.95 * S, elf.z), trees, [elf]).elf).toBe(elf);
      const c = CONFIG.covers[elf.cover];
      expect(resolveShot(aim(c.x, 1, c.z), trees, [elf]).surface).toBe('tree');
    }
  });

  it('a delivered elf sits in full view', () => {
    for (let seed = 1; seed < 30; seed++) {
      const elf = new ElfBrain(seeded(seed * 313));
      runUntil(elf, seed % 2 ? 'exposed' : 'dashing');
      for (let i = 0; i < seed; i++) elf.update(1 / 60);
      elf.startle();
      elf.deliver();
      for (let i = 0; i < 30; i++) elf.update(1 / 60);
      expect(resolveShot(aim(elf.x, 0.5 * S, elf.z), trees, []).surface).not.toBe('tree');
    }
  });
});
