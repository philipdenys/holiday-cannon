import { describe, expect, it } from 'vitest';
import { PhoneAim } from '../src/systems/phoneAim';

/** Aim after pointing from one direction to another and holding still. */
function aimAfter(from: [number, number], to: [number, number]) {
  const p = new PhoneAim({ x: 20, y: 12, smoothing: 0.03 });
  p.update(...from, 1);
  p.centre();
  p.update(...to, 1);
  return p.aim;
}

describe('PhoneAim', () => {
  it('starts in the middle, once there is a reading', () => {
    const p = new PhoneAim({ x: 20, y: 12, smoothing: 0.03 });
    expect(p.centre()).toBe(false);
    p.update(120, 30, 1);
    expect(p.aim).toEqual({ x: 0, y: 0 });
    expect(p.centre()).toBe(true);
    p.update(120, 30, 1);
    expect(p.aim.x).toBeCloseTo(0);
    expect(p.aim.y).toBeCloseTo(0);
  });

  it('follows the phone right and up', () => {
    // The compass angle grows anticlockwise, so turning right lowers it.
    expect(aimAfter([100, 10], [90, 10]).x).toBeCloseTo(0.5);
    expect(aimAfter([100, 10], [110, 10]).x).toBeCloseTo(-0.5);
    expect(aimAfter([100, 10], [100, 16]).y).toBeCloseTo(0.5);
    expect(aimAfter([100, 10], [100, 4]).y).toBeCloseTo(-0.5);
  });

  it('does not jump across north or south', () => {
    expect(aimAfter([5, 0], [355, 0]).x).toBeCloseTo(0.5);
    expect(aimAfter([355, 0], [5, 0]).x).toBeCloseTo(-0.5);
    expect(aimAfter([185, 0], [175, 0]).x).toBeCloseTo(0.5);
  });

  it('does not move when the phone rolls so far that the angles flip', () => {
    // The same direction, written the way a phone lying on its face reports it.
    const { x, y } = aimAfter([100, 20], [280, 160]);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });

  it('stops at the edges', () => {
    expect(aimAfter([100, 0], [40, 50])).toEqual({ x: expect.closeTo(1), y: expect.closeTo(1) });
  });

  it('smooths a sudden move', () => {
    const p = new PhoneAim({ x: 20, y: 12, smoothing: 0.03 });
    p.update(100, 0, 1);
    p.centre();
    p.update(90, 0, 1 / 60);
    expect(p.aim.x).toBeGreaterThan(0.1);
    expect(p.aim.x).toBeLessThan(0.4);
  });
});
