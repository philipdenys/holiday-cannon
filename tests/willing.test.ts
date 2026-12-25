import { describe, expect, it } from 'vitest';
import { CONFIG, type ElfKind, type Level } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { ROUTES } from '../src/game/route';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { stops } = ROUTES[3];
const elf = (seed: number, kind: ElfKind = 'pincher', level: Level = 'ground', willing = true) => new ElfBrain(seeded(seed * 7654321), stops[seed % 3], { kind, level, levels: [level], willing });
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) {
    e.ringLeft = 5;
    e.update(1 / 60);
  }
  expect(e.state).toBe(state);
};
/** One who comes out on a conveyor belt. */
const rider = () => {
  for (let seed = 1; ; seed++) {
    const e = elf(seed, 'pincher', 'tree');
    if (e.perchAt?.ride) return e;
  }
};
const wave = CONFIG.waves.find((w) => w.name === '4.1')!;

describe('Wave 4.1', () => {
  it('follows Thimble, and nobody steals or hides from you any more', () => {
    expect(CONFIG.waves[CONFIG.waves.indexOf(wave) - 1].thimble).toBe(true);
    expect([wave.willing, wave.stolen, wave.frightened, wave.hatstands, wave.stackers]).toEqual([true, 0, undefined, undefined, undefined]);
    expect(CONFIG.waves.filter((w) => w.willing && w.region < 3)).toEqual([]);
  });
});

describe('An elf who wants his mail', () => {
  it('stays in view longer, without changing it for anyone else', () => {
    const before = [...CONFIG.elf.exposed];
    expect(elf(1).tuning.exposed[0]).toBeCloseTo(before[0] * CONFIG.willing.exposed);
    expect(elf(1, 'pincher', 'ground', false).tuning.exposed).toEqual(before);
    expect(CONFIG.elf.exposed).toEqual(before);
  });

  it('gives up when his ring closes, and walks off slowly enough to be seen', () => {
    const e = elf(2);
    until(e, 'exposed');
    e.ringLeft = 0.001;
    e.update(1 / 60);
    expect([e.state, e.gotAway]).toEqual(['escaping', true]);
    expect(e.duration).toBeGreaterThan(0.7);
  });
});

describe('A conveyor belt', () => {
  it('carries an elf across the gap at a steady speed, into the next cover', () => {
    const e = rider();
    const { cover } = e;
    const { ride, show } = e.perchAt!;
    until(e, 'exposed');
    expect(Math.hypot(e.x - show.x, e.z - show.z)).toBeLessThan(0.1);
    const speeds: number[] = [];
    while (e.state === 'exposed') {
      const { x, z } = e;
      e.ringLeft = 5;
      e.update(1 / 60);
      if (e.state === 'exposed') speeds.push(Math.hypot(e.x - x, e.z - z) * 60);
      expect(e.y).toBeCloseTo(CONFIG.belt.height);
    }
    for (const s of speeds) expect(s).toBeCloseTo(CONFIG.belt.speed, 1);
    until(e, 'hidden');
    expect([ride!.cover, cover]).toEqual([e.cover, cover]);
    expect(e.cover).not.toBe(cover);
    expect(e.stop.perches![e.cover]).toContain(e.perchAt);
  });

  it('is used often enough to be seen, by at least a third of those up high', () => {
    const riders = Array.from({ length: 600 }, (_, i) => elf(i + 1, 'pincher', 'tree')).filter((e) => e.perchAt?.ride);
    expect(riders.length / 600).toBeGreaterThan(1 / 3);
  });

  it('drops him in the snow right where he was hit', () => {
    const e = rider();
    until(e, 'exposed');
    while (e.progress < 0.8) e.update(1 / 60);
    const { x, z } = e;
    e.startle();
    e.deliver();
    for (let i = 0; i < 90; i++) e.update(1 / 60);
    expect(e.y).toBe(0);
    expect(Math.hypot(e.x - x, e.z - z)).toBeCloseTo(1.6);
  });
});
