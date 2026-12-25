import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { ahead, ROUTES } from '../src/game/route';

const STOPS = ROUTES[0].stops;

const spots = STOPS.flatMap((stop, i) => CONFIG.openedMail.spots[i].map(([right, forward]) => ({ stop, right, forward, ...ahead(stop, right, forward) })));

describe('opened mail', () => {
  it('lies at every stop, clear of the sledge and the trees', () => {
    expect(new Set(spots.map((s) => s.stop)).size).toBe(STOPS.length);
    for (const s of spots) {
      for (let t = 0; t < 60; t += 0.1) {
        const p = ROUTES[0].poseAt(t);
        expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(2.5);
      }
      for (const tree of STOPS.flatMap((o) => o.trees)) expect(Math.hypot(tree.x - s.x, tree.z - s.z)).toBeGreaterThan(3);
    }
  });

  it('is too low to hide an elf', () => {
    for (const s of spots) {
      for (const f of s.stop.frames) {
        const near = Math.hypot(s.x - s.stop.x, s.z - s.stop.z);
        const far = Math.hypot(f.ax - s.stop.x, f.az - s.stop.z);
        // Height at the elf's distance that lines up with the top of the gift.
        const eye = CONFIG.eyeHeight + s.stop.up;
        const reach = eye - ((eye - CONFIG.openedMail.height) * far) / near;
        // From the low lane it may cover his boots, no more.
        expect(reach).toBeLessThan(s.stop.up < 0 ? 0.4 : 0.1);
      }
    }
  });

  it('tells the story in order: toys left behind, then labels gone', () => {
    expect(CONFIG.waves.filter((w) => w.region === 0).map((w) => w.openedMail)).toEqual([undefined, 'intact', 'labels gone', undefined]);
  });
});
