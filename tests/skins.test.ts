import { describe, expect, it } from 'vitest';
import { CONFIG, WAVES } from '../src/game/config';
import { Progress } from '../src/game/Progress';
import { prize, SKINS, Skins } from '../src/game/Skins';

const memory = () => {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), kept };
};
const first = CONFIG.waves.length;

describe('skins', () => {
  it('gives one for each challenge, with a short line', () => {
    CONFIG.challenges.forEach((c, i) => expect(prize(c.name)).toBe(SKINS[i + 1]));
    for (const w of CONFIG.waves) expect(prize(w.name)).toBeUndefined();
    for (const s of SKINS) if ('line' in s) expect(s.line.split(' ').length).toBeLessThanOrEqual(8);
  });

  it('opens each with one star in its own challenge, and nothing else', () => {
    CONFIG.challenges.forEach((_, i) => {
      const progress = new Progress(memory());
      const skins = new Skins(progress, memory());
      for (let w = 0; w < WAVES.length; w++) if (w !== first + i) progress.record(w, 3, 100);
      expect(skins.isOpen(SKINS[i + 1])).toBe(false);
      skins.wear(SKINS[i + 1].id);
      expect(skins.worn).toBe('plain');
      progress.record(first + i, 1, 100);
      expect(skins.isOpen(SKINS[i + 1])).toBe(true);
    });
  });

  it('remembers what she wears', () => {
    const [store, progress] = [memory(), new Progress(memory())];
    progress.record(first + 1, 1, 100);
    new Skins(progress, store).wear('night');
    expect(new Skins(progress, store).worn).toBe('night');
    // Without the challenge she has nothing to wear.
    expect(new Skins(new Progress(memory()), store).worn).toBe('plain');
  });

  it('survives damaged and blocked storage', () => {
    const progress = new Progress(memory());
    const store = memory();
    store.kept.set('holiday-cannon-skin', '{gold');
    expect(new Skins(progress, store).worn).toBe('plain');
    progress.record(first, 1, 100);
    const blocked = new Skins(progress, { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } });
    blocked.wear('sunday');
    expect(blocked.worn).toBe('sunday');
  });

  it('lets a preview try everything and saves nothing', () => {
    const store = memory();
    const skins = new Skins(new Progress(memory(), true), store, true);
    for (const s of SKINS) {
      skins.wear(s.id);
      expect(skins.worn).toBe(s.id);
    }
    expect(store.kept.size).toBe(0);
  });
});
