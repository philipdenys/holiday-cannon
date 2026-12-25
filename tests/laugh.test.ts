import { describe, expect, it } from 'vitest';
import { CONFIG, WAVES } from '../src/game/config';
import { Laugh, laughsAt } from '../src/game/Laugh';

describe('the laughing elf', () => {
  it('comes only while it is a game to them', () => {
    const names = WAVES.filter(laughsAt).map((w) => w.name);
    expect(names).toEqual(['1.1', '1.2', '1.3', 'Boss', '2.1', '2.2', '2.3', 'Boss 2', '3.1', '3.2', 'Challenge 1', 'Challenge 2', 'Challenge 3']);
    expect(laughsAt(CONFIG.barn.wave)).toBe(false);
  });

  it('jumps up, is heard twice and makes way for the results', () => {
    const laugh = new Laugh();
    expect(laugh.up).toBe(0);
    let heard = 0;
    while (!laugh.done) if (laugh.update(1 / 60)) heard++;
    expect(heard).toBe(2);
    expect(laugh.t).toBeCloseTo(CONFIG.laugh.time, 1);
    expect(laugh.up).toBe(1);
  });

  it('can be cut short, but not by the last shot', () => {
    const laugh = new Laugh();
    laugh.update(0.2);
    expect([laugh.skip(), laugh.done]).toEqual([false, false]);
    laugh.update(1);
    expect([laugh.skip(), laugh.done]).toEqual([true, true]);
  });
});
