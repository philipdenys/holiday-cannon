import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { ROUTES } from '../src/game/route';
import { Round } from '../src/game/Round';
import { CHOICES, Settings } from '../src/game/Settings';
import { resolveShot } from '../src/systems/shooting';

const { gentle, normal, tough } = CONFIG.difficulty;
const boss = CONFIG.waves.find((w) => w.boss)!;

function store(first: string | null = null) {
  let kept = first;
  return { getItem: () => kept, setItem: (_: string, v: string) => void (kept = v), get kept() { return kept; } };
}

describe('settings', () => {
  it('starts with the game as it was made', () => {
    const s = new Settings(store());
    expect(s.difficulty).toEqual({ ring: 1, reach: 0, escapes: 3, clock: 1 });
    expect([s.speed, s.volume]).toEqual([1, 1]);
    expect(s.values).toMatchObject({ hold: 'off', text: 'normal', outlines: 'normal', motion: 'system', captions: 'off' });
  });

  it('remembers every choice', () => {
    const kept = store();
    const s = new Settings(kept);
    for (const [name, choices] of Object.entries(CHOICES)) {
      for (const value of choices) {
        s.set(name as 'text', value as 'large');
        expect(new Settings(kept).values).toMatchObject({ [name]: value });
      }
    }
  });

  it('survives damaged, unknown and blocked storage', () => {
    for (const bad of ['{', 'null', '7', '[]', '{"speed":"warp","difficulty":3}']) expect(new Settings(store(bad)).values).toEqual(new Settings(null).values);
    expect(new Settings(store('{"speed":"warp","text":"large"}')).values).toMatchObject({ speed: 'full', text: 'large' });
    const blocked = new Settings({ getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } });
    blocked.set('text', 'large');
    expect(blocked.values.text).toBe('large');
  });

  it('mutes, and goes back to how loud it was', () => {
    const s = new Settings(store());
    s.set('volume', 'half');
    s.toggleMute();
    expect(s.volume).toBe(0);
    s.toggleMute();
    expect(s.values.volume).toBe('half');
  });

  it('comes back from a visit that ended without sound', () => {
    const s = new Settings(store('{"volume":"off"}'));
    s.toggleMute();
    expect(s.values.volume).toBe('full');
  });
});

describe('difficulty', () => {
  it('allows more escapes on gentle', () => {
    for (const [level, allowed] of [[gentle, 5], [normal, 3], [tough, 3]] as const) {
      const round = new Round();
      round.start(CONFIG.waves[0], level);
      for (let i = 1; i < allowed; i++) round.escape();
      expect(round.state).toBe('playing');
      round.escape();
      expect(round.failed).toBe(true);
    }
  });

  it('changes the clock of a boss, never that of a wave', () => {
    expect(new Round(CONFIG.waves[0], gentle).timeLeft).toBe(60);
    expect(new Round(CONFIG.waves[0], tough).timeLeft).toBe(60);
    expect(new Round(boss, gentle).timeLeft).toBeGreaterThan(new Round(boss).timeLeft);
    expect(new Round(boss, tough).timeLeft).toBeLessThan(new Round(boss).timeLeft);
  });

  it('gives the same stars for the same fight', () => {
    for (const seconds of [30, 60, 74]) {
      const stars = [gentle, normal, tough].map((level) => {
        const round = new Round();
        round.start(boss, level);
        round.update(seconds);
        round.win();
        return round.stars;
      });
      expect(new Set(stars).size).toBe(1);
    }
  });

  it('gives an elf more time and a parcel more reach, or less', () => {
    const elf = (difficulty?: typeof normal | typeof gentle | typeof tough) => new ElfBrain(() => 0.5, ROUTES[0].stops[0], { difficulty });
    const plain = elf();
    expect(elf(normal).tuning).toEqual(plain.tuning);
    expect(elf(gentle).ringTotal).toBeCloseTo(plain.ringTotal * 1.5);
    expect(elf(tough).ringTotal).toBeCloseTo(plain.ringTotal * 0.8);

    // Just past his body.
    const hits = (e: ElfBrain, off: number) => {
      e.state = 'exposed';
      const { x, y, z } = e;
      const height = y + 0.42 * e.tuning.scale;
      return resolveShot(new Ray(new Vector3(x + 0.42 * e.tuning.scale + off, height, z + 5), new Vector3(0, 0, -1)), [], [e]).elf === e;
    };
    expect([elf(gentle), plain, elf(tough)].map((e) => hits(e, 0.2))).toEqual([true, false, false]);
    expect([elf(gentle), plain, elf(tough)].map((e) => hits(e, 0.09))).toEqual([true, true, false]);
  });
});
