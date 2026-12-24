import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createTreeGeometry } from '../src/entities/tree';
import { CONFIG } from '../src/game/config';
import { RunBrain, type RunState } from '../src/game/RunBrain';
import { resolveRunShot } from '../src/systems/shooting';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const geometry = createTreeGeometry();
const treesOf = (b: RunBrain) =>
  b.trees.map((c) => {
    const m = new Mesh(geometry);
    m.position.set(c.x, 0, c.z);
    m.updateMatrixWorld();
    return m;
  });
const aim = (x: number, y: number, z: number) => {
  const eye = new Vector3(0, CONFIG.eyeHeight, 0);
  return new Ray(eye, new Vector3(x, y, z).sub(eye).normalize());
};
const DT = 1 / 60;
const until = (b: RunBrain, state: RunState, seconds = 30) => {
  for (let i = 0; i < seconds * 60 && b.state !== state; i++) b.update(DT);
  expect(b.state).toBe(state);
};
const start = (seed = 7) => new RunBrain(seeded(seed));
/** Hits whoever shows until the fight reaches this phase. */
const fight = (b: RunBrain, phase: number) => {
  for (let i = 0; i < 9000 && b.phase < phase; i++) {
    b.update(DT);
    const w = b.weakPoints[0];
    if (w) {
      b.startle(w.who);
      b.hit(w.who);
    }
  }
  expect(b.phase).toBe(phase);
};
/** Order in which the crew comes up during one salvo. */
const salvo = (b: RunBrain) => {
  until(b, 'bracing');
  until(b, 'salvo');
  const seen: number[] = [];
  while (b.state === 'salvo') {
    const before = b.crew.map((s) => s.state);
    b.update(DT);
    b.crew.forEach((s, i) => s.state === 'up' && before[i] !== 'up' && seen.push(i));
  }
  return seen;
};

describe('the Label Run', () => {
  it('cannot be hit while the captain catches up and talks', () => {
    const b = start();
    while (b.state === 'entering' || b.state === 'hailing') {
      expect(b.weakPoints).toEqual([]);
      b.update(DT);
    }
    expect(b.state).toBe('bracing');
    expect(Math.abs(b.x)).toBeLessThan(2);
  });

  it('sends two up in the same order every time at first', () => {
    const b = start();
    expect(salvo(b)).toEqual([0, 3, 0, 3]);
    expect(salvo(b)).toEqual([0, 3, 0, 3]);
  });

  it('then sends all four, in a changing order', () => {
    const b = start();
    fight(b, 1);
    const orders = Array.from({ length: 6 }, () => salvo(b));
    for (const o of orders) expect([...o].sort()).toEqual([0, 1, 2, 3]);
    expect(new Set(orders.map(String)).size).toBeGreaterThan(2);
  });

  it('lets everybody duck behind the cargo between salvos', () => {
    const b = start();
    until(b, 'salvo');
    until(b, 'bracing');
    expect(b.crew.map((s) => s.rise)).toEqual([0, 0, 0, 0]);
    expect(b.weakPoints).toEqual([]);
  });

  it('has a captain who ducks until her turn comes', () => {
    const b = start();
    until(b, 'salvo');
    for (let i = 0; i < 30; i++) b.update(DT);
    const { x, y, z } = b.dodger!;
    expect(resolveRunShot(aim(x, y, z), [], b).surface).toBe('dodged');
    b.duck();
    for (let i = 0; i < 20; i++) b.update(DT);
    expect(b.dodger).toBeNull();
    fight(b, 2);
    expect(b.dodger).toBeNull();
  });

  it('loses a crew member overboard with every hit in phase two', () => {
    const b = start();
    fight(b, 1);
    for (let gone = 1; gone <= 4; gone++) {
      while (!b.weakPoints.length) b.update(DT);
      const { who } = b.weakPoints[0];
      b.startle(who);
      expect(b.hit(who)).toBe('overboard');
      expect(b.crew.filter((s) => s.state === 'gone').length).toBe(gone);
    }
    expect(b.phase).toBe(2);
  });

  it('counts the hits down to nothing', () => {
    const b = start();
    expect(b.hitsLeft).toBe(11);
    fight(b, 2);
    expect(b.hitsLeft).toBe(3);
    const results: string[] = [];
    for (let i = 0; i < 6000 && !b.beaten; i++) {
      b.update(DT);
      if (b.weakPoints.length) {
        b.startle('captain');
        expect(b.weakPoints).toEqual([]);
        results.push(b.hit('captain'));
      }
    }
    expect(results).toEqual(['hit', 'hit', 'beaten']);
    expect(b.hitsLeft).toBe(0);
  });

  it('shows the captain only between rows of trees', () => {
    const b = start();
    fight(b, 2);
    until(b, 'steering');
    for (let i = 0; i < 300; i++) b.update(DT);
    let [open, windows, was] = [0, 0, false];
    const seconds = 25;
    for (let i = 0; i < seconds * 60; i++) {
      b.update(DT);
      const w = b.weakPoints[0];
      const clear = resolveRunShot(aim(w.x, w.y, w.z), treesOf(b), b).surface === 'boss';
      if (clear) open++;
      if (clear && !was) windows++;
      was = clear;
    }
    // Often enough to be fair, hidden long enough to matter.
    expect(open / (seconds * 60)).toBeGreaterThan(0.25);
    expect(open / (seconds * 60)).toBeLessThan(0.75);
    expect(open / 60 / windows).toBeGreaterThan(0.7);
  });

  it('keeps ducked crew out of reach behind the cargo, and heads clear of it', () => {
    const b = start();
    until(b, 'salvo');
    let shot = 0;
    for (let i = 0; i < 1200; i++) {
      b.update(DT);
      for (const w of b.weakPoints) {
        const { surface } = resolveRunShot(aim(w.x, w.y, w.z), [], b);
        expect(surface).toBe('boss');
        shot++;
      }
      expect(resolveRunShot(aim(b.x, 0.9, CONFIG.run.z), [], b).surface).toBe('hull');
    }
    expect(shot).toBeGreaterThan(100);
  });

  it('never runs out of trees, and has none in the way when she goes down', () => {
    for (let seed = 1; seed < 12; seed++) {
      const b = start(seed * 91);
      for (const phase of [1, 2]) {
        fight(b, phase);
        for (let i = 0; i < 600; i++) b.update(DT);
        expect(b.trees.at(-1)!.x).toBeGreaterThan(14);
      }
      while (!b.beaten) {
        b.update(DT);
        if (b.weakPoints.length) b.hit('captain');
      }
      until(b, 'sinking', 6);
      while (!b.over) b.update(DT);
      expect(b.speed).toBe(0);
      expect(b.runway).toBeLessThan(0.1);
      for (const t of b.trees) expect(t.x).toBeLessThan(-9);
    }
  });
});
