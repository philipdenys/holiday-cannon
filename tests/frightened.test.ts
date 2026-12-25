import { describe, expect, it } from 'vitest';
import { CONFIG, type ElfKind } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { Radio, speaker } from '../src/game/Radio';
import { ROUTES } from '../src/game/route';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { stops } = ROUTES[2];
const elf = (seed: number, kind: ElfKind = 'pincher', afraid = true) => new ElfBrain(seeded(seed * 7654321), stops[seed % 3], { kind, afraid });
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) {
    e.ringLeft = 5;
    e.update(1 / 60);
  }
  expect(e.state).toBe(state);
};
const wave = CONFIG.waves.find((w) => w.name === '3.3')!;

describe('Wave 3.3', () => {
  it('mixes all five kinds, with Pinchers left over', () => {
    const { skitters = 0, wicks = 0, hatstands = 0, stackers = 0 } = wave;
    for (const share of [skitters, wicks, hatstands, stackers]) expect(share).toBeGreaterThan(0);
    expect(skitters + wicks + hatstands + stackers).toBeLessThan(1);
  });

  it('is the only one with frightened elves', () => {
    expect(CONFIG.waves.filter((w) => w.frightened).map((w) => w.name)).toEqual(['3.3']);
  });

  it('has Thimble call out once', () => {
    const radio = new Radio(null);
    expect(speaker('enough')).toBe('Thimble');
    expect(radio.cue('enough')).toMatch(/taken enough/);
    expect(radio.cue('enough')).toBeNull();
  });
});

describe('A frightened elf', () => {
  it('ducks when a parcel lands close by, and looks out again later', () => {
    for (const kind of ['pincher', 'skitter', 'wick', 'hatstand'] as const) {
      for (let seed = 1; seed < 15; seed++) {
        const e = elf(seed, kind);
        until(e, 'exposed');
        expect(e.flinch({ x: e.x + 1, z: e.z })).toBe(true);
        expect(e.state).toBe('retreating');
        until(e, 'hidden');
        until(e, 'exposed');
      }
    }
  });

  it('ignores a parcel that lands far away, or while he is already hiding', () => {
    const e = elf(3);
    expect(e.flinch(e)).toBe(false);
    until(e, 'exposed');
    expect(e.flinch({ x: e.x + CONFIG.fear.flinch + 0.1, z: e.z })).toBe(false);
    expect(e.state).toBe('exposed');
  });

  it('cannot duck under a tower of parcels', () => {
    const e = elf(4, 'stacker');
    until(e, 'exposed');
    expect(e.flinch(e)).toBe(false);
  });

  it('is unlike the others, who never duck for a miss', () => {
    const e = elf(3, 'pincher', false);
    until(e, 'exposed');
    expect(e.flinch(e)).toBe(false);
  });

  it('hides longer, without changing it for anyone else', () => {
    const before = [...CONFIG.elf.hidden];
    expect(elf(1).tuning.hidden[0]).toBeCloseTo(before[0] * CONFIG.fear.hidden);
    expect(elf(1, 'pincher', false).tuning.hidden).toEqual(before);
    expect(CONFIG.elf.hidden).toEqual(before);
  });

  it('is as delighted as ever with his parcel', () => {
    const e = elf(2);
    until(e, 'exposed');
    e.startle();
    e.deliver();
    expect([e.state, e.duration]).toEqual(['delivered', CONFIG.elf.delightTime]);
  });
});
