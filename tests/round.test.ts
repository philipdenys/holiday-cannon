import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { Round } from '../src/game/Round';

const playing = () => {
  const r = new Round();
  r.start();
  return r;
};
const fireOnce = (r: Round) => {
  const ok = r.fire();
  r.update(CONFIG.cannon.cooldown);
  return ok;
};

describe('Round', () => {
  it('fires five parcels, then reloads by itself', () => {
    const r = playing();
    for (let i = 0; i < 5; i++) expect(fireOnce(r)).toBe(true);
    expect(r.ammo).toBe(0);
    expect(fireOnce(r)).toBe(false);
    r.update(CONFIG.cannon.reload);
    expect(r.ammo).toBe(5);
    expect(r.fire()).toBe(true);
  });

  it('reloads by hand only when a parcel is missing, and blocks firing meanwhile', () => {
    const r = playing();
    expect(r.reload()).toBe(false);
    fireOnce(r);
    expect(r.reload()).toBe(true);
    expect(r.fire()).toBe(false);
  });

  it('tells an early click apart from an empty cannon', () => {
    const r = playing();
    r.fire();
    expect(r.coolingDown).toBe(true);
    r.reload();
    expect(r.coolingDown).toBe(false);
  });

  it('multiplies a streak and resets it on a miss', () => {
    const r = playing();
    expect([r.hit(), r.hit(), r.hit()]).toEqual([100, 200, 300]);
    r.miss();
    expect(r.hit()).toBe(100);
    expect(r.bestStreak).toBe(3);
  });

  it('ends at the third escape', () => {
    const r = playing();
    r.escape();
    r.escape();
    expect(r.state).toBe('playing');
    r.escape();
    expect([r.state, r.failed, r.stars]).toEqual(['over', true, 0]);
  });

  it('pays a flat bonus for recovered mail and keeps the streak', () => {
    const r = playing();
    r.hit();
    expect(r.recover()).toBe(CONFIG.round.recoveryBonus);
    expect(r.hit()).toBe(200);
  });

  it('gives one star for finishing and more for deliveries', () => {
    const r = playing();
    const [two, three] = CONFIG.waves[0].stars;
    expect(r.stars).toBe(1);
    const deliver = (n: number) => {
      while (r.hits < n) {
        fireOnce(r);
        r.reloadLeft = 0;
        r.ammo = 5;
        r.hit();
      }
    };
    deliver(two);
    expect(r.stars).toBe(2);
    deliver(three);
    expect(r.stars).toBe(3);
  });

  it('ends on time, ignores input afterwards and restarts clean', () => {
    const r = playing();
    fireOnce(r);
    r.hit();
    r.update(CONFIG.round.duration);
    expect(r.state).toBe('over');
    expect(r.fire()).toBe(false);
    r.start();
    expect([r.state, r.score, r.shots, r.ammo, r.timeLeft]).toEqual(['playing', 0, 0, 5, CONFIG.round.duration]);
  });
});
