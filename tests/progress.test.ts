import { describe, expect, it } from 'vitest';
import { Progress } from '../src/game/Progress';

function store(initial: string | null = null) {
  let value = initial;
  return { getItem: () => value, setItem: (_: string, v: string) => void (value = v) };
}

describe('Progress', () => {
  it('opens the next wave after a finish, and remembers it', () => {
    const s = store();
    const p = new Progress(s);
    expect([p.isOpen(0), p.isOpen(1)]).toEqual([true, false]);
    p.record(0, 0, 900); // lost
    expect(p.isOpen(1)).toBe(false);
    expect(p.record(0, 2, 500)).toBe(true);
    expect(p.record(0, 1, 400)).toBe(false);
    const again = new Progress(s);
    expect([again.isOpen(1), again.isOpen(2), again.best[0]]).toEqual([true, false, { stars: 2, score: 500 }]);
  });

  it('survives damaged or missing storage', () => {
    expect(new Progress(store('{oops')).isOpen(1)).toBe(false);
    expect(new Progress(store('[null, 3]')).best[0].stars).toBe(0);
    expect(new Progress(null).record(0, 1, 100)).toBe(true);
  });
});
