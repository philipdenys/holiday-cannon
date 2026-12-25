import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG, type ElfKind, type Level } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { FrankBrain, type FrankState } from '../src/game/FrankBrain';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { inSight, resolveShot } from '../src/systems/shooting';
import { coversOf } from './covers';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[3];
const { stops } = route;
const STEP = 1 / 60;
const wave = CONFIG.waves.find((w) => w.franks)!;

/** A Frank and some elves, kept from giving up by themselves. */
function yard(seed = 1, { crew = 1, stop = seed % 3, kind = 'pincher' as ElfKind, level = 'ground' as Level } = {}) {
  const elves = Array.from({ length: crew }, (_, i) => new ElfBrain(seeded(seed * 7654321 + i * 999), stops[stop], { kind, level, levels: [level], willing: true, avoid: i ? [0] : [] }));
  const frank = new FrankBrain(seeded(seed * 1234567), stops[stop], () => elves);
  const step = () => {
    for (const e of elves) {
      if (!e.voided) e.ringLeft = 5;
      e.wary = frank.scares(e);
      e.update(STEP);
    }
    frank.update(STEP);
  };
  const until = (state: FrankState, seconds = 25) => {
    for (let i = 0; i < seconds * 60 && frank.state !== state; i++) step();
    expect(frank.state, `seed ${seed}`).toBe(state);
  };
  return { elves, frank, step, until };
}

describe('Wave 4.2', () => {
  it('lets the Franks in only after Hobb has spoken, at the second stop', () => {
    expect([wave.name, wave.franks]).toEqual(['4.2', [0, 1, 1]]);
    expect(wave.willing).toBe(true);
  });
});

describe('A Frank', () => {
  it('finds an elf on the ground, corners him and stands clear of him in the gap', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { frank, elves, until } = yard(seed);
      until('aiming');
      const e = elves[0];
      expect(e.state).toBe('cornered');
      for (let i = 0; i < 30; i++) e.update(STEP);
      const apart = Math.hypot(e.x - frank.x, e.z - frank.z);
      expect(apart).toBeGreaterThan(1.2);
      expect(apart).toBeLessThan(2.6);
    }
  });

  it('can be seen and hit in his slot from the sledge, wherever he stands', () => {
    const covers = coversOf(route);
    for (let seed = 1; seed < 40; seed++) {
      const { frank, until } = yard(seed);
      until('aiming');
      const { x, z } = stops[seed % 3];
      const eye = new Vector3(x, CONFIG.eyeHeight, z);
      const slot = new Vector3(frank.slot.x, frank.slot.y, frank.slot.z);
      const aim = new Ray(eye, slot.clone().sub(eye).normalize());
      expect(resolveShot(aim, covers, [], [], [], [], [frank]).frank, `seed ${seed}`).toBe(frank);
    }
  });

  it('comes from out of sight, behind one of the covers', () => {
    const covers = coversOf(route);
    for (let seed = 1; seed < 20; seed++) {
      const { frank } = yard(seed);
      const { x, z } = stops[seed % 3];
      const body = { x: frank.x, y: 0, z: frank.z, tuning: { scale: CONFIG.frank.scale } } as ElfBrain;
      expect(inSight(new Vector3(x, CONFIG.eyeHeight, z), covers, body)).toBe(false);
    }
  });

  it('voids the mail when nobody stops him, which counts as an escape', () => {
    const { frank, elves, until } = yard(4);
    until('aiming');
    until('resting');
    expect(frank.jams).toBe(false);
    expect([elves[0].voided, elves[0].gotAway, elves[0].state]).toEqual([true, true, 'escaping']);
  });

  it('is jammed by a parcel in the slot, and the elf is free to be hit', () => {
    const { frank, elves, until, step } = yard(5);
    until('aiming');
    frank.startle();
    for (let i = 0; i < 300; i++) step();
    // Nothing happens while the parcel is in the air.
    expect(elves[0].voided).toBe(false);
    frank.jam();
    expect([frank.state, elves[0].state, elves[0].hittable]).toEqual(['jammed', 'exposed', true]);
    until('gone');
    expect(elves[0].voided).toBe(false);
  });

  it('gives up on an elf who gets his parcel first', () => {
    const { frank, elves, until, step } = yard(6);
    until('aiming');
    elves[0].startle();
    for (let i = 0; i < 300; i++) step();
    expect(frank.state).toBe('aiming');
    elves[0].deliver();
    step();
    expect(frank.state).toBe('resting');
    expect(elves[0].voided).toBe(false);
  });

  it('works with a second one: from both ends, never after the same elf or in the same gap, and each can be hit', () => {
    const covers = coversOf(route);
    let both = 0;
    for (let seed = 1; seed < 60; seed++) {
      const stop = stops[seed % 3];
      const elves = [0, 1, 2].map((i) => new ElfBrain(seeded(seed * 7654321 + i * 999), stop, { willing: true, levels: ['ground'] }));
      const franks: FrankBrain[] = [];
      for (let i = 0; i < 2; i++) franks.push(new FrankBrain(seeded(seed * 1234567 + i), stop, () => elves, 1, () => franks));
      const [a, b] = franks;
      expect(a.heading).toBe(-b.heading);
      const eye = new Vector3(stop.x, CONFIG.eyeHeight + stop.up, stop.z);
      const known = new Set<FrankBrain>();
      for (let i = 0; i < 60 * 25; i++) {
        for (const e of elves) {
          if (!e.voided) e.ringLeft = 5;
          e.wary = franks.some((f) => f.scares(e));
          e.update(STEP);
        }
        for (const f of franks) f.update(STEP);
        if (a.target) expect(a.target, `seed ${seed}`).not.toBe(b.target);
        if (a.threatens && b.threatens) {
          both++;
          expect(Math.hypot(a.x - b.x, a.z - b.z), `seed ${seed}`).toBeGreaterThan(1.6);
        }
        for (const f of franks) {
          if (!f.open || known.has(f)) continue;
          known.add(f);
          const aim = new Ray(eye, new Vector3(f.slot.x, f.slot.y, f.slot.z).sub(eye).normalize());
          expect(resolveShot(aim, covers, [], [], [], [], franks).frank, `seed ${seed}`).toBe(f);
        }
      }
    }
    expect(both).toBeGreaterThan(0);
  });

  it('keeps parcels that hit the brass while his arm is down', () => {
    const { frank } = yard(1);
    const eye = new Vector3(frank.x, 1.2, frank.z + 10);
    const shot = resolveShot(new Ray(eye, new Vector3(0, 0, -1)), [], [], [], [], [], [frank]);
    expect([shot.surface, shot.frank]).toEqual(['brass', undefined]);
  });

  it('leaves elves up high alone, and walks off when there is nobody', () => {
    const { frank, elves, until } = yard(7, { level: 'tree' });
    until('gone');
    expect(elves[0].voided).toBe(false);
    expect(frank.steps).toBeGreaterThan(5);
  });

  it('never gets stuck, whatever the elves do', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { frank, step } = yard(seed, { crew: 3, kind: (['pincher', 'skitter', 'wick'] as const)[seed % 3] });
      let same = 0;
      let last = '';
      for (let i = 0; i < 60 * 40 && frank.state !== 'gone'; i++) {
        step();
        const now = `${frank.state} ${frank.x.toFixed(2)}`;
        same = now === last ? same + 1 : 0;
        last = now;
        expect(same * STEP, `seed ${seed} ${now}`).toBeLessThan(4);
      }
    }
  });
});

describe('Elves near a Frank', () => {
  it('duck and stay hidden until he has passed', () => {
    const { elves } = yard(2);
    const e = elves[0];
    while (e.state !== 'exposed') e.update(STEP);
    e.wary = true;
    e.update(STEP);
    expect(e.state).toBe('retreating');
    for (let i = 0; i < 600; i++) e.update(STEP);
    expect(e.state).toBe('hidden');
    e.wary = false;
    for (let i = 0; i < 600 && e.state !== 'exposed'; i++) e.update(STEP);
    expect(e.state).toBe('exposed');
  });
});

describe('Jamming a Frank', () => {
  it('earns points and accuracy, not a delivery', () => {
    const r = new Round(wave);
    r.start();
    r.fire();
    expect(r.jam()).toBe(CONFIG.frank.bonus);
    expect([r.score, r.jams, r.hits, r.accuracy]).toEqual([CONFIG.frank.bonus, 1, 0, 1]);
  });
});
