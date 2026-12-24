import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { ROUTES } from '../src/game/route';

const STOPS = ROUTES[0].stops;

describe('sledge route', () => {
  it('fills the round exactly', () => {
    const stops = CONFIG.regions[0].stops.reduce((sum, s) => sum + s.time, 0);
    expect(stops + CONFIG.glide.time * (CONFIG.regions[0].stops.length - 1) + CONFIG.exit.time).toBe(CONFIG.round.duration);
  });

  it('visits three stops and pulls away, without jumps', () => {
    expect(ROUTES[0].poseAt(10)).toMatchObject({ stop: 0, gliding: false, x: STOPS[0].x });
    expect(ROUTES[0].poseAt(18)).toMatchObject({ stop: 1, gliding: true, leaving: false });
    expect(ROUTES[0].poseAt(30)).toMatchObject({ stop: 1, gliding: false, x: STOPS[1].x });
    expect(ROUTES[0].poseAt(50)).toMatchObject({ stop: 2, gliding: false, x: STOPS[2].x });
    expect(ROUTES[0].poseAt(58)).toMatchObject({ stop: 2, gliding: true, leaving: true });
    for (let t = 0; t < 60; t += 1 / 60) {
      const a = ROUTES[0].poseAt(t);
      const b = ROUTES[0].poseAt(t + 1 / 60);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.25);
      expect(Math.abs(a.yaw - b.yaw)).toBeLessThan(0.02);
    }
  });

  it('sends the runner to a hiding spot at the next stop', () => {
    const r = ROUTES[0].runnerPath(1);
    expect(r.to).toEqual({ x: STOPS[1].frames[0].ax, z: STOPS[1].frames[0].az });
    expect(r.time).toBeLessThan(CONFIG.glide.time);
  });
});
