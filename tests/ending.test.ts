import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { MOVES, Scene, SCRIPTS, type SceneId } from '../src/game/Ending';
import { FrankerBrain } from '../src/game/FrankerBrain';
import { ROUTES } from '../src/game/route';
import script from '../docs/conversations.md?raw';

const { mittens, morning } = CONFIG.ending;
const all = Object.values(SCRIPTS);
const at = (id: SceneId, t: number, instant = false) => {
  const scene = new Scene(SCRIPTS[id], instant);
  scene.update(t);
  return scene;
};
const chapter = (from: number, to: string) => script.slice(script.indexOf(`## ${from}.`), script.indexOf(to));
const text: Partial<Record<SceneId, string>> = {
  opening: chapter(1, '## 2.'),
  mittens: chapter(18, '## 19.'), morning: chapter(19, '## 20.'), map: chapter(20, '**Rules for all three**'),
};

describe('The opening and the ending', () => {
  it.each(all)('$id lasts no more than thirty seconds and shows its views in order', ({ id, end, shots }) => {
    expect(end).toBeLessThanOrEqual(30);
    const starts = shots.map((s) => s.from);
    expect(starts[0]).toBe(0);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    for (const s of shots) expect(at(id, s.from).shot).toBe(s.shot);
    expect(at(id, end - 0.1).done).toBe(false);
    expect(at(id, end).done).toBe(true);
  });

  it.each(['mittens', 'morning'] as const)('%s writes its name letter by letter, with time to read it before the view leaves', (id) => {
    const { shots, ink } = SCRIPTS[id];
    const letters = ink!.lines.join('').length;
    const i = shots.findIndex((s) => s.shot === 'label');
    expect(ink!.from).toBeGreaterThan(shots[i].from);
    expect(at(id, ink!.from - 0.01).letters).toBe(0);
    expect(at(id, ink!.from + 0.01).letters).toBe(1);
    expect(at(id, shots[i + 1].from - 1).letters).toBe(letters);
    // At once, without gliding, for players who prefer less motion.
    expect(at(id, ink!.from + 0.01, true).letters).toBe(letters);
    expect(at(id, 0.1, true).glide(3)).toBe(1);
    for (const line of ink!.lines) expect(text[id]).toContain(`*${line}*`);
  });

  it('says what the script says, one short line at a time', () => {
    for (const { id, spoken } of all) {
      if (text[id]) expect(text[id]!.match(/\*\*\w+:\*\*/g)).toHaveLength(spoken.length);
      for (const l of spoken) {
        expect(l.text.split(' ').length, l.text).toBeLessThanOrEqual(8);
        expect(text[id]).toContain(`**${l.who}:** ${l.text}`);
        expect(at(id, l.at + 0.05).line?.text).toBe(l.text);
      }
    }
  });

  it('has moved Tove eleven times, once for every mailbox', () => {
    expect(new Set(MOVES).size).toBe(11);
  });

  it('puts NO SUCH out before ADDRESS, after the lever', () => {
    expect(mittens.lever).toBeLessThan(mittens.nosuch);
    expect(mittens.nosuch).toBeLessThan(mittens.address);
    expect(morning.sit).toBeLessThan(morning.join);
    expect(morning.tear).toBeLessThan(morning.end);
  });

  it('opens with everything in the order of the script', () => {
    const { turn, back, open, take, drop, kick, out, run, light, key, radio, sheet, burst, load, end } = CONFIG.opening;
    const moments = [turn, back, open, take, drop, kick, out, run, light, key, radio, sheet, burst, load, end];
    expect(moments).toEqual([...moments].sort((a, b) => a - b));
    // The cannon is under its sheet until Odile says to take it.
    expect(at('opening', sheet).line?.text).not.toBe('Take the cannon.');
    // It never says whose parcels they are.
    for (const l of SCRIPTS.opening.spoken) expect(l.text).not.toMatch(/(your|their|our|elves’|elf’s) (parcel|mail|name)|elves|elf/i);
  });

  it('ignores the last shot of someone still firing, and can be skipped after that', () => {
    for (const { id, end } of all) {
      const scene = at(id, CONFIG.ending.guard - 0.1);
      scene.skip();
      expect(scene.done).toBe(false);
      scene.update(0.2);
      scene.skip();
      expect(scene.done).toBe(true);
      expect(scene.t).toBe(end);
    }
  });

  it('finds the machine dark, with every hatch jammed', () => {
    const brain = new FrankerBrain(Math.random, ROUTES[3].stops[0]);
    brain.spend();
    expect(brain.spent).toBe(true);
    expect(brain.jammed).toHaveLength(CONFIG.franker.hatches.length);
    expect([brain.lit, brain.hitsLeft, brain.hittable]).toEqual([0, 0, false]);
  });
});
