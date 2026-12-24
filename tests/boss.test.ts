import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { BossBrain, type BossState } from '../src/game/BossBrain';
import { CONFIG } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { Progress } from '../src/game/Progress';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { resolveBossShot } from '../src/systems/shooting';

const STOPS = ROUTES[0].stops;

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stop = STOPS[0];
const geometry = createTreeGeometry();
const trees = STOPS.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const shootAt = (boss: BossBrain, { x, y, z }: { x: number; y: number; z: number }) => {
  const eye = new Vector3(stop.x, CONFIG.eyeHeight, stop.z);
  return resolveBossShot(new Ray(eye, new Vector3(x, y, z).sub(eye).normalize()), trees, boss).surface;
};
const until = (boss: BossBrain, state: BossState) => {
  for (let i = 0; i < 9000 && boss.state !== state; i++) boss.update(1 / 60);
  expect(boss.state).toBe(state);
};
/** A boss in the given phase, back behind a tree. */
const inPhase = (phase: number, seed = 1) => {
  const boss = new BossBrain(seeded(seed * 331), stop);
  until(boss, 'hidden');
  for (let i = 0; i < phase * CONFIG.boss.hits; i++) {
    until(boss, 'exposed');
    boss.startle();
    boss.hit();
    until(boss, 'hidden');
  }
  expect(boss.phase).toBe(phase);
  return boss;
};
const wave = CONFIG.waves.find((w) => w.boss)!;

describe('BossBrain', () => {
  it('cannot be hit during his entrance', () => {
    const boss = new BossBrain(seeded(3), stop);
    while (boss.state !== 'hidden') {
      expect(boss.weakPoint).toBeNull();
      boss.update(1 / 60);
    }
    expect(boss.cover).toBe(1);
  });

  it.each([0, 1, 2])('phase %i: a tree covers him fully while he hides', (phase) => {
    for (let seed = 1; seed < 9; seed++) {
      const boss = inPhase(phase, seed);
      for (const part of [boss.head, ...boss.coat]) expect(shootAt(boss, part)).toBe('tree');
    }
  });

  it.each([0, 1, 2])('phase %i: what sticks out can be hit, the coat cannot', (phase) => {
    for (let seed = 1; seed < 9; seed++) {
      const boss = inPhase(phase, seed);
      until(boss, 'exposed');
      for (let i = 0; i < 15; i++) boss.update(1 / 60);
      expect(shootAt(boss, boss.weakPoint!)).toBe('boss');
      // The face covers the middle of the shorter coat, so aim above it there.
      expect(shootAt(boss, phase === 1 ? { ...boss.coat[0], y: 1.75 } : boss.coat[0])).toBe('coat');
    }
  });

  it('shows his face at the buttonhole or falls over halfway across a gap', () => {
    for (const phase of [1, 2]) {
      const boss = inPhase(phase, 4);
      until(boss, 'pausing');
      for (let i = 0; i < 30; i++) boss.update(1 / 60);
      expect(shootAt(boss, boss.weakPoint!)).toBe('boss');
      if (phase === 2) expect(boss.head.y).toBeLessThan(0.6);
    }
  });

  it('takes three hits per elf, and none in a row without hiding first', () => {
    const boss = inPhase(0);
    const results: string[] = [];
    for (let i = 0; i < 9; i++) {
      until(boss, 'exposed');
      for (let k = 0; k < 15; k++) boss.update(1 / 60);
      expect(boss.weakPoint).not.toBeNull();
      expect(boss.hitsLeft).toBe(9 - i);
      boss.startle();
      results.push(boss.hit());
      while (results.length < 9 && (boss.state as BossState) !== 'hidden') {
        expect(boss.weakPoint).toBeNull();
        boss.update(1 / 60);
      }
    }
    expect(results).toEqual(['hit', 'hit', 'split', 'hit', 'hit', 'split', 'hit', 'hit', 'defeated']);
    expect(boss.hitsLeft).toBe(0);
  });

  it('drops an elf who lands in view and opens his parcel', () => {
    const elf = new ElfBrain(seeded(5), stop);
    const f = stop.frames[1];
    elf.tumble(f.ax + f.rx * 2.8, f.az + f.rz * 2.8, 2);
    expect(elf.y).toBeCloseTo(2, 1);
    for (let i = 0; i < 60; i++) elf.update(1 / 60);
    expect([elf.y, elf.state]).toEqual([0, 'delivered']);
    // In front of the tree, clear of its branches.
    expect(Math.hypot(elf.x - stop.trees[1].x, elf.z - stop.trees[1].z)).toBeGreaterThan(2.6);
    expect(Math.hypot(elf.x - stop.x, elf.z - stop.z)).toBeLessThan(Math.hypot(stop.trees[1].x - stop.x, stop.trees[1].z - stop.z));
  });
});

describe('a boss round', () => {
  const playing = () => {
    const r = new Round();
    r.start(wave);
    return r;
  };

  it('is lost when the clock runs out', () => {
    const r = playing();
    expect(r.timeLeft).toBe(90);
    r.update(89);
    expect(r.failed).toBe(false);
    r.update(2);
    expect([r.state, r.failed, r.stars]).toEqual(['over', true, 0]);
  });

  it('pays for time left, with more stars for a quicker win', () => {
    const at = (left: number) => {
      const r = playing();
      r.update(90 - left);
      r.win();
      return [r.state, r.failed, r.stars, r.score];
    };
    const [two, three] = wave.stars;
    expect(at(5)).toEqual(['over', false, 1, 5 * CONFIG.boss.timeBonus]);
    expect(at(two)[2]).toBe(2);
    expect(at(three)[2]).toBe(3);
  });

  it('still counts when the last parcel lands just after time', () => {
    const r = playing();
    r.update(91);
    r.win();
    expect([r.failed, r.stars]).toEqual([false, 1]);
  });

  it('can be tried early without touching saved progress', () => {
    let saved: string | null = null;
    const p = new Progress({ getItem: () => saved, setItem: (_, v) => void (saved = v) }, true);
    expect(p.isOpen(CONFIG.waves.indexOf(wave))).toBe(true);
    p.record(3, 3, 900);
    expect(saved).toBeNull();
  });
});
