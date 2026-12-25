import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG, WAVES } from '../src/game/config';
import { ElfBrain } from '../src/game/ElfBrain';
import { GoldenPlan } from '../src/game/GoldenPlan';
import { Round } from '../src/game/Round';
import { ROUTES } from '../src/game/route';
import { PhoneInput } from '../src/systems/PhoneInput';

const wave = (name: string) => WAVES.find((w) => w.name === name)!;
const playing = (name = '1.2') => {
  const r = new Round();
  r.start(wave(name));
  return r;
};
const fire = (r: Round) => {
  const ok = r.fire();
  r.update(CONFIG.cannon.cooldown);
  return ok;
};

describe('who brings the golden parcel', () => {
  it('is somebody in 1.2 to 3.3, where elves still steal', () => {
    expect(WAVES.filter((w) => w.golden).map((w) => w.name)).toEqual(['1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3']);
    expect(WAVES.filter((w) => w.golden).every((w) => w.stolen > 0 && !w.boss && !w.challenge && !w.willing)).toBe(true);
  });

  it('is one elf per wave, at the second or third stop, with time left', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const plan = new GoldenPlan(Math.random, wave('1.2'));
      const taken: number[] = [];
      // Somebody new every two seconds of the sixteen at each stop.
      for (const stop of [0, 1, 2])
        for (let t = 0; t < 16; t += 2)
          if (plan.take(stop, t, 16 - t)) {
            taken.push(stop);
            expect(16 - t).toBeGreaterThanOrEqual(CONFIG.golden.left);
          }
      expect(taken).toHaveLength(1);
      seen.add(taken[0]);
    }
    expect([...seen].sort()).toEqual([1, 2]);
  });

  it('comes at the last stop when there was no room before', () => {
    const plan = new GoldenPlan(() => 0, wave('1.2'));
    expect(plan.take(1, 9, 7)).toBe(false);
    expect(plan.take(2, 0, 16)).toBe(true);
  });

  it('is nobody in the other waves', () => {
    for (const w of WAVES.filter((w) => !w.golden)) expect(new GoldenPlan(() => 0, w, true).take(2, 0, 16), w.name).toBe(false);
  });

  it('really carries it', () => {
    const elf = new ElfBrain(Math.random, ROUTES[0].stops[1], { golden: true });
    expect([elf.golden, elf.carrying]).toEqual([true, true]);
    elf.loseParcel();
    expect(elf.carrying).toBe(false);
  });

  it('leaves every ring standing still for as long as the reward lasts', () => {
    const elf = new ElfBrain(() => 0.5, ROUTES[0].stops[0]);
    elf.patient = true;
    for (let i = 0; i < 60 * 20; i++) elf.update(1 / 60);
    expect([elf.ringLeft, elf.gotAway]).toEqual([elf.ringTotal, false]);
    elf.patient = false;
    for (let i = 0; i < 60 * 20; i++) elf.update(1 / 60);
    expect(elf.gotAway).toBe(true);
  });
});

describe('the golden seconds', () => {
  it('fill the rack at once and keep it full, also in the middle of a reload', () => {
    const r = playing();
    for (let i = 0; i < 5; i++) fire(r);
    expect(r.fire()).toBe(false);
    r.express();
    for (let i = 0; i < 15; i++) expect(fire(r)).toBe(true);
    expect([r.ammo, r.reloadLeft]).toEqual([CONFIG.cannon.magazine, 0]);
    expect(r.reload()).toBe(false);
    r.update(CONFIG.golden.time);
    expect([r.nonstop, r.ammo]).toEqual([false, CONFIG.cannon.magazine]);
    fire(r);
    expect(r.ammo).toBe(CONFIG.cannon.magazine - 1);
  });

  it('stand still during a glide, a talk and a pause', () => {
    const r = playing();
    r.express();
    r.gliding = true;
    r.update(4);
    r.gliding = false;
    for (const state of ['talking', 'paused'] as const) {
      r.state = state;
      r.update(4);
    }
    expect(r.golden).toBe(CONFIG.golden.time);
    r.state = 'playing';
    r.update(1);
    expect(r.golden).toBe(CONFIG.golden.time - 1);
  });

  it('do not count a miss for the accuracy, but it ends the combo', () => {
    const r = playing();
    fire(r);
    r.hit();
    r.express();
    fire(r);
    r.hit();
    fire(r);
    r.miss();
    r.forgive();
    expect([r.accuracy, r.multiplier]).toEqual([1, 1]);
    r.update(CONFIG.golden.time);
    fire(r);
    r.miss();
    expect(r.accuracy).toBeCloseTo(2 / 3);
  });

  it('are over when the next wave starts', () => {
    const r = playing();
    r.express();
    r.start(wave('1.3'));
    expect(r.nonstop).toBe(false);
  });
});

describe('a finger on the phone', () => {
  afterEach(() => vi.unstubAllGlobals());
  const connect = () => {
    let socket!: { onmessage(e: { data: string }): void; onclose(): void };
    vi.stubGlobal('location', { host: 'localhost' });
    vi.stubGlobal('WebSocket', class { constructor() { socket = this as never; } });
    const none = () => {};
    const input = { aim: { x: 0, y: 0 }, held: false, onFire: vi.fn(), onReload: none, onPause: none, onMute: none, onChoose: none, onLost: vi.fn() };
    new PhoneInput(input);
    return { input, socket, send: (m: object) => socket.onmessage({ data: JSON.stringify(m) }) };
  };

  it('fires once and holds until it lifts', () => {
    const { input, send } = connect();
    send({ t: 'fire', x: 0.5, y: 0 });
    send({ t: 'aim', x: 0.6, y: 0 });
    expect([input.held, input.onFire.mock.calls.length, input.aim.x]).toEqual([true, 1, 0.6]);
    send({ t: 'release' });
    expect(input.held).toBe(false);
  });

  it('lets go when the phone drops out', () => {
    const { input, send } = connect();
    send({ t: 'phone', on: true });
    send({ t: 'fire', x: 0, y: 0 });
    send({ t: 'phone', on: false });
    expect(input.held).toBe(false);
    expect(input.onLost).toHaveBeenCalled();
  });
});
