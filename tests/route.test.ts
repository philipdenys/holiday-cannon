import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { poseAt, runnerPath, STOPS } from '../src/game/route';

describe('sledge route', () => {
  it('fills the round exactly', () => {
    const stops = CONFIG.stops.reduce((sum, s) => sum + s.time, 0);
    expect(stops + CONFIG.glide.time * (CONFIG.stops.length - 1) + CONFIG.exit.time).toBe(CONFIG.round.duration);
  });

  it('visits three stops and pulls away, without jumps', () => {
    expect(poseAt(10)).toMatchObject({ stop: 0, gliding: false, x: STOPS[0].x });
    expect(poseAt(18)).toMatchObject({ stop: 1, gliding: true, leaving: false });
    expect(poseAt(30)).toMatchObject({ stop: 1, gliding: false, x: STOPS[1].x });
    expect(poseAt(50)).toMatchObject({ stop: 2, gliding: false, x: STOPS[2].x });
    expect(poseAt(58)).toMatchObject({ stop: 2, gliding: true, leaving: true });
    for (let t = 0; t < 60; t += 1 / 60) {
      const a = poseAt(t);
      const b = poseAt(t + 1 / 60);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.25);
      expect(Math.abs(a.yaw - b.yaw)).toBeLessThan(0.02);
    }
  });

  it('sends the runner to a hiding spot at the next stop', () => {
    const r = runnerPath(1);
    expect(r.to).toEqual({ x: STOPS[1].frames[0].ax, z: STOPS[1].frames[0].az });
    expect(r.time).toBeLessThan(CONFIG.glide.time);
  });
});
