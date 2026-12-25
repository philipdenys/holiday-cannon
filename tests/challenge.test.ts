import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG, WAVES } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { HatTurns } from '../src/game/HatTurns';
import { Progress } from '../src/game/Progress';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { resolveShot } from '../src/systems/shooting';

const [rack, fuse, , rush] = CONFIG.challenges;
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const begin = (wave = rack) => {
  const round = new Round();
  round.start(wave);
  return round;
};
const shoot = (round: Round) => {
  round.update(CONFIG.cannon.cooldown);
  return round.fire();
};

describe('challenges', () => {
  it('has one per region, with a short line and three goals', () => {
    expect(CONFIG.challenges.map((w) => w.region)).toEqual([0, 1, 2, 3]);
    for (const w of CONFIG.challenges) {
      expect(w.challenge!.line.split(' ').length).toBeLessThanOrEqual(8);
      expect(w.stars).toHaveLength(3);
      expect([...w.stars].sort((a, b) => a - b)).toEqual(w.stars);
    }
    // The twist comes after the second.
    for (const w of [rack, fuse]) expect(`${w.challenge!.line} ${w.note} ${w.lost}`).not.toMatch(/theirs|elf mail|their mail/i);
  });

  it('gives stars for deliveries, and nobody counts escapes', () => {
    for (const wave of CONFIG.challenges) {
      const round = begin(wave);
      for (let i = 0; i < 9; i++) round.escape();
      expect(round.state).toBe('playing');
      const seen: number[] = [];
      for (let i = 1; i <= wave.stars[2]; i++) {
        round.hit();
        seen.push(round.stars);
      }
      wave.stars.forEach((n, i) => expect([seen[n - 2], seen[n - 1]]).toEqual([i, i + 1]));
    }
    const lost = begin();
    lost.finish();
    expect([lost.failed, lost.stars]).toEqual([true, 0]);
  });

  it('Last rack: twenty parcels and not one more', () => {
    const round = begin();
    let shots = 0;
    while (shoot(round)) shots++;
    expect([shots, round.ammo, round.reloadLeft, round.reload()]).toEqual([20, 0, 0, false]);
    round.update(5);
    expect(round.ammo).toBe(0);
    // The next wave has a cannon as usual.
    round.start(CONFIG.waves[0]);
    expect(round.ammo).toBe(CONFIG.cannon.magazine);
  });

  it('Christmas rush: never empty, but no faster than the cannon can', () => {
    const round = begin(rush);
    for (let i = 0; i < 50; i++) expect(shoot(round)).toBe(true);
    expect([round.ammo, round.reloadLeft, round.fire()]).toEqual([CONFIG.cannon.magazine, 0, false]);
  });
});

describe('progress of challenges', () => {
  const store = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), kept };
  };
  const first = CONFIG.waves.length;

  it('opens one when the boss of its region is beaten', () => {
    CONFIG.challenges.forEach((c, i) => {
      const p = new Progress(store());
      const boss = CONFIG.waves.findIndex((w) => w.boss && w.region === c.region);
      for (let w = 0; w < boss; w++) p.record(w, 3, 100);
      expect(p.isOpen(first + i)).toBe(false);
      p.record(boss, 1, 100);
      expect(p.isOpen(first + i)).toBe(true);
    });
  });

  it('keeps them apart from the story, which stays as it was saved', () => {
    const s = store();
    const old = JSON.stringify(CONFIG.waves.map((_, i) => ({ stars: i % 4, score: i * 100 })));
    s.kept.set('holiday-cannon-progress', old);
    new Progress(s).record(first + 1, 2, 700);
    expect(s.kept.get('holiday-cannon-progress')).toBe(old);
    const again = new Progress(s);
    expect(again.best[first + 1]).toEqual({ stars: 2, score: 700 });
    expect(again.best[first]).toEqual({ stars: 0, score: 0 });
    expect(again.best).toHaveLength(WAVES.length);
  });

  it('does not open a story wave', () => {
    const p = new Progress(store());
    p.record(first, 3, 100);
    expect(p.isOpen(1)).toBe(false);
  });
});

describe('Hats off', () => {
  const T = CONFIG.hatTurns;
  const { stops } = ROUTES[2];
  const free = () => false;
  const next = (turns: HatTurns, stop = stops[0]) => {
    for (let t = 0; t < 6; t += 0.05) {
      const place = turns.update(0.05, stop, false, 1, free);
      if (place) return place;
    }
    throw new Error('no turn');
  };
  const at = (stop: (typeof stops)[0], { cover, side }: { cover: number; side: number }) => {
    const { ax, az, rx, rz } = stop.frames[cover];
    return { x: ax + rx * side * stop.reach!, z: az + rz * side * stop.reach! };
  };

  it('shows three hats at every turn, apart from each other, with the elf anywhere', () => {
    const random = seeded(4711);
    for (const stop of stops) {
      const seen = new Set<string>();
      for (let n = 0; n < 80; n++) {
        const turns = new HatTurns(random);
        const elf = next(turns, stop);
        seen.add(`${elf.cover}${elf.side}`);
        for (let i = 0; i < 20; i++) turns.update(0.05, stop, true, 1, free);
        const all = [at(stop, elf), ...turns.hats.map((h) => ({ x: h.x, z: h.z }))];
        expect(all).toHaveLength(3);
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(T.apart - 0.01)));
      }
      expect(seen.size).toBe(6);
    }
  });

  it('ends a turn with the elf, and starts the next after a pause', () => {
    const turns = new HatTurns(seeded(5));
    next(turns);
    for (let i = 0; i < 40; i++) turns.update(0.05, stops[0], true, 1, free);
    expect(turns.hats).toHaveLength(2);
    let t = 0;
    while (!turns.update(0.05, stops[0], false, 1, free)) t += 0.05;
    expect(t).toBeGreaterThanOrEqual(T.pause - 0.06);
    expect(t).toBeLessThan(T.pause + 0.5);
  });

  it('takes three seconds for a wrong hat, once', () => {
    const turns = new HatTurns(seeded(5));
    next(turns);
    const [wrong, other] = turns.hats;
    expect(turns.fooled(wrong)).toBe(true);
    expect([turns.fooled(wrong), turns.fooled(other)]).toEqual([false, false]);
    let t = 0;
    while (!turns.update(0.05, stops[0], false, 1, free)) t += 0.05;
    expect(t).toBeGreaterThan(T.laugh - 0.1);
    expect(t).toBeLessThan(T.laugh + 0.2);
  });

  it('waits when too many places are taken, and clears up between stops', () => {
    const turns = new HatTurns(seeded(5));
    for (let i = 0; i < 60; i++) expect(turns.update(0.05, stops[0], false, 1, () => true)).toBeNull();
    next(turns);
    for (let i = 0; i < 20; i++) turns.update(0.05, null, false, 1, free);
    expect(turns.hats).toHaveLength(0);
  });

  it('has an elf who comes up on time where he should, can be hit, and leaves for good', () => {
    const turn = { cover: 1, side: -1 as const, up: T.up };
    const elf = () => new ElfBrain(seeded(3), stops[0], { kind: 'hatstand', turn });
    const slow = elf();
    let shown = 0;
    let t = 0;
    for (; slow.state !== 'gone' && t < 10; t += 0.02) {
      slow.update(0.02);
      expect(slow.decoy).toBeNull();
      if (slow.state === 'exposed') {
        shown += 0.02;
        expect(slow.x).toBeCloseTo(at(stops[0], turn).x);
      }
    }
    expect(slow.gotAway).toBe(true);
    expect(shown).toBeCloseTo(T.up - CONFIG.elf.peek, 1);

    const fooled = elf();
    for (let i = 0; i < 40; i++) fooled.update(0.02);
    fooled.withdraw();
    for (let i = 0; i < 40; i++) fooled.update(0.02);
    expect([fooled.state, fooled.gotAway]).toEqual(['gone', false]);
  });

  it('tells a hat from the elf when a parcel arrives', () => {
    const turns = new HatTurns(seeded(8));
    const place = next(turns);
    const elf = new ElfBrain(seeded(3), stops[0], { kind: 'hatstand', turn: { ...place, up: T.up } });
    for (let i = 0; i < 12; i++) {
      turns.update(0.05, stops[0], true, 1, free);
      elf.update(0.05);
    }
    const eye = new Vector3(stops[0].x, CONFIG.eyeHeight, stops[0].z);
    const aim = (x: number, z: number) => resolveShot(new Ray(eye, new Vector3(x, 1.3, z).sub(eye).normalize()), [], [elf], [], [], [], [], turns.hats);
    expect(aim(elf.x, elf.z).elf).toBe(elf);
    for (const h of turns.hats) expect(aim(h.x, h.z).falseHat).toBe(h);
  });
});
