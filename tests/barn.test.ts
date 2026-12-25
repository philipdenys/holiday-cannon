import { Box3, Ray, Scene, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { BarnRide, travelled } from '../src/game/BarnRide';
import { CONFIG } from '../src/game/config';
import type { CritterBrain } from '../src/game/CritterBrain';
import type { ElfBrain } from '../src/game/ElfBrain';
import { Progress } from '../src/game/Progress';
import { ROUTES } from '../src/game/route';
import { Barn } from '../src/scene/Barn';
import { inSight, resolveShot } from '../src/systems/shooting';

const { barn } = CONFIG;
const DT = 1 / 60;
const { duration } = barn.wave;

/** Rides through and looks around at every frame. */
function ride(look: (at: { ride: BarnRide; elves: ElfBrain[]; raccoon: CritterBrain | null; eye: Vector3; blocks: Mesh[] }) => void) {
  const scene = new Barn(new Scene());
  const r = new BarnRide(Math.random);
  const elves: ElfBrain[] = [];
  let raccoon: CritterBrain | null = null;
  while (r.t < duration!) {
    const next = r.update(DT);
    elves.push(...next.elves);
    raccoon = next.raccoon ?? raccoon;
    for (const e of elves) e.update(DT);
    raccoon?.update(DT);
    scene.update(r);
    look({ ride: r, elves, raccoon, eye: new Vector3(r.pose.x, CONFIG.eyeHeight, r.pose.z), blocks: scene.blocks });
  }
  return { elves, r };
}

describe('Sorting barn', () => {
  it('ends exactly at the first stop of Lantern Row, standing still', () => {
    expect(Math.abs(travelled(duration!) - barn.length)).toBeLessThan(0.05);
    const { r } = ride(() => {});
    const stop = ROUTES[1].stops[0];
    expect(Math.hypot(r.pose.x - stop.x, r.pose.z - stop.z)).toBeLessThan(0.05);
    expect(r.pose.yaw).toBe(stop.yaw);
  });

  it('opens each pair of doors before the sledge gets there', () => {
    ride(({ ride: r }) => {
      const d = travelled(r.t);
      if (d > barn.front - 2.2) expect(r.doors.front).toBe(1);
      if (d > barn.back - 2) expect(r.doors.back).toBe(1);
      if (d < barn.front) expect(r.doors.back).toBe(0);
    });
  });

  it('swings the doors away from the sledge', () => {
    ride(({ ride: r, blocks }) => {
      // The four leaves come last: two in front, two at the back.
      blocks.slice(-4).forEach((leaf, i) => {
        const plane = barn.end.z + barn.length - (i < 2 ? barn.front : barn.back);
        if (r.t > 1 && r.t < 12) expect(new Box3().setFromObject(leaf).max.z).toBeLessThan(plane + 0.5);
      });
    });
  });

  it('never shows more than two elves at a time, and nobody gets away', () => {
    let most = 0;
    const { elves } = ride(({ elves: all }) => (most = Math.max(most, all.filter((e) => e.hittable).length)));
    expect(most).toBe(2);
    expect(elves).toHaveLength(barn.elves.length);
    expect(elves.every((e) => e.state === 'gone' && !e.gotAway)).toBe(true);
  });

  it('hides each elf while he giggles, then shows him clearly for long enough', () => {
    const giggled = new Map<ElfBrain, number>();
    const clear = new Map<ElfBrain, number>();
    ride(({ elves, eye, blocks }) => {
      for (const e of elves) {
        if (e.state === 'hidden') giggled.set(e, (giggled.get(e) ?? 0) + DT);
        if (!e.hittable) continue;
        const to = new Vector3(e.x, e.y + 1.05 * e.tuning.scale, e.z);
        // Well inside the picture, which is 37 degrees to either side.
        if (Math.abs(e.x) / (eye.z - e.z) > Math.tan(0.6)) continue;
        if (inSight(eye, blocks, e) && resolveShot(new Ray(eye, to.sub(eye).normalize()), blocks, [e]).surface === 'elf') clear.set(e, (clear.get(e) ?? 0) + DT);
      }
    });
    expect(giggled.size).toBe(barn.elves.length);
    for (const t of giggled.values()) expect(t).toBeGreaterThan(0.5);
    for (const [e, t] of clear) expect(t, `elf at ${e.x}`).toBeGreaterThan(0.8);
    expect(clear.size).toBe(barn.elves.length);
  });

  it('stops parcels with hay, walls and shut doors', () => {
    const { blocks } = { blocks: [] as Mesh[] };
    let checked = false;
    ride(({ ride: r, eye, blocks: now }) => {
      if (checked || r.t < 0.5) return;
      checked = true;
      blocks.push(...now);
      expect(resolveShot(new Ray(eye, new Vector3(0.1, 0, -1).normalize()), blocks, []).surface).toBe('crates');
    });
    expect(checked).toBe(true);
  });

  it('brings a hit elf down beside the track, never on it', () => {
    ride(({ elves }) => {
      for (const e of elves) {
        if (e.state === 'exposed' && e.t > 0.5) e.deliver();
        if (e.state === 'delivered' && e.t > 0.8) {
          expect(e.y).toBe(0);
          expect(Math.abs(e.x)).toBeGreaterThan(1.9);
        }
      }
    });
  });

  it('lets the raccoon land and get out of the way in time', () => {
    let landed = false;
    ride(({ raccoon, eye }) => {
      if (!raccoon) return;
      if (raccoon.state === 'crossing') {
        landed = true;
        expect(raccoon.y).toBe(0);
      }
      if (raccoon.state !== 'gone' && Math.abs(raccoon.x) < 1.6) expect(eye.z - raccoon.z).toBeGreaterThan(2.2);
    });
    expect(landed).toBe(true);
  });

  it('is no wave of its own, so saved stars stay where they were', () => {
    expect(CONFIG.waves.some((w) => w.name === barn.wave.name)).toBe(false);
    const saved = CONFIG.waves.map((_, i) => ({ stars: 1 + (i % 3), score: i * 100 }));
    const progress = new Progress({ getItem: () => JSON.stringify(saved), setItem: () => {} });
    expect(progress.best.slice(0, saved.length)).toEqual(saved);
    expect(CONFIG.waves[4].name).toBe(barn.before);
  });
});
