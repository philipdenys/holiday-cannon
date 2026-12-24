import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG } from '../src/game/config';
import { ElfBrain, type ElfState } from '../src/game/ElfBrain';
import { ROUTES, type Stop } from '../src/game/route';
import { SnowLoad } from '../src/game/SnowLoad';
import { StreetLight } from '../src/game/StreetLight';
import { resolveShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const route = ROUTES[1];
const geometry = createTreeGeometry();
const trees = route.stops.flatMap((s) => s.trees).map((c) => {
  const m = new Mesh(geometry);
  m.position.set(c.x, 0, c.z);
  m.updateMatrixWorld();
  return m;
});
const lights = route.stops.flatMap((s, i) => route.region.lanterns[i].map(([r, f]) => new StreetLight(s, r, f)));
const aim = (s: Stop, x: number, y: number, z: number) => {
  const eye = new Vector3(s.x, CONFIG.eyeHeight, s.z);
  return new Ray(eye, new Vector3(x, y, z).sub(eye).normalize());
};
const wick = (seed: number, stop = route.stops[seed % 3]) => new ElfBrain(seeded(seed * 331), stop, { kind: 'wick' });
const until = (e: ElfBrain, state: ElfState) => {
  for (let i = 0; i < 9000 && e.state !== state; i++) {
    e.ringLeft = 3;
    e.update(1 / 60);
  }
  expect(e.state).toBe(state);
};

describe('Wick', () => {
  it('hides longer and moves slower than a Pincher', () => {
    const [w, p] = [wick(1), new ElfBrain(seeded(1), route.stops[0])];
    expect(w.tuning.hidden[0]).toBeGreaterThan(p.tuning.hidden[1]);
    expect(w.tuning.dashSpeed).toBeLessThan(p.tuning.dashSpeed * 0.7);
  });

  it('glows behind his tree, and flares up in good time before he looks out', () => {
    for (let seed = 1; seed < 20; seed++) {
      const e = wick(seed);
      until(e, 'exposed');
      until(e, 'hidden');
      let [flared, last] = [0, 0];
      while (e.state === 'hidden') {
        expect(e.glow).toBeGreaterThan(0.3);
        expect(e.glow).toBeGreaterThanOrEqual(last);
        last = e.glow;
        if (e.flaring) flared += 1 / 60;
        e.update(1 / 60);
      }
      expect(last).toBeGreaterThan(0.95);
      expect(flared).toBeGreaterThan(0.9);
    }
    expect(new ElfBrain(seeded(1), route.stops[0]).glow).toBe(0);
  });

  it('can be hit as soon as he stands in the open', () => {
    for (let seed = 1; seed < 20; seed++) {
      const e = wick(seed);
      until(e, 'exposed');
      expect(resolveShot(aim(e.stop, e.x, 1.2, e.z), trees, [e]).elf).toBe(e);
    }
  });
});

describe('street lanterns', () => {
  it('can all be shot from their stop, past any snowy branch', () => {
    const loads = route.stops.flatMap((s) => s.frames.flatMap((_, i) => [new SnowLoad(s, i, 1), new SnowLoad(s, i, -1)]));
    for (const light of lights) {
      const { x, y, z } = light.lamp;
      expect(resolveShot(aim(light.stop, x, y, z), trees, [], [], loads, lights).light).toBe(light);
    }
  });

  it('stand beside one or two trees, and never cover an elf in the open', () => {
    for (const light of lights) {
      expect(light.beside.length).toBeGreaterThan(0);
      for (const { cover, side } of light.beside) {
        const f = light.stop.frames[cover];
        expect(Math.sign((light.lamp.x - f.ax) * f.rx + (light.lamp.z - f.az) * f.rz)).toBe(side);
        const e = new ElfBrain(seeded(3), light.stop, { avoid: [0, 1, 2].filter((i) => i !== cover) });
        expect(e.dazzle(side)).toBe(true);
        for (let i = 0; i < 30; i++) e.update(1 / 60);
        expect(resolveShot(aim(e.stop, e.x, 1.3, e.z), trees, [e], [], [], lights).elf).toBe(e);
      }
    }
  });

  it('drive an elf out to stand blinking, with his ring on hold', () => {
    const e = wick(4);
    const { ringLeft } = e;
    expect(e.dazzle(1)).toBe(true);
    expect(e.dazzle(1)).toBe(false);
    for (let i = 0; i < CONFIG.streetLight.dazzle * 60 - 3; i++) e.update(1 / 60);
    expect([e.state, e.hittable, e.ringLeft]).toEqual(['dazzled', true, ringLeft]);
    until(e, 'hidden');
  });

  it('swing once, then have to come to rest', () => {
    const light = new StreetLight(route.stops[0], 3.9, 22.5);
    const target = { x: 0, z: 0 };
    expect([light.reach, light.hit(target), light.hit(target)]).toEqual([0, true, false]);
    light.update(0.4);
    expect(light.reach).toBe(1);
    light.update(CONFIG.streetLight.rest);
    expect([light.reach, light.ready]).toEqual([0, true]);
  });
});
