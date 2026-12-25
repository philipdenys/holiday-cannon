import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { HeardTalks } from '../src/game/Conversation';
import { ADDRESS, SPOKEN, Twist } from '../src/game/Twist';
import script from '../docs/conversations.md?raw';

const { twist } = CONFIG;
const all = ADDRESS.join('').length;
const at = (t: number, instant = false) => {
  const scene = new Twist(instant);
  scene.update(t);
  return scene;
};

describe('The twist', () => {
  it('lasts no more than thirty seconds and shows its views in order', () => {
    expect(twist.end).toBeLessThanOrEqual(30);
    const starts = twist.shots.map((s) => s.from);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    for (const s of twist.shots) expect(at(s.from).shot).toBe(s.shot);
    expect(at(twist.end - 0.1).done).toBe(false);
    expect(at(twist.end).done).toBe(true);
  });

  it('writes the address letter by letter, then sharpens the stamp, and all of it can be read before the view leaves', () => {
    const face = twist.shots.find((s) => s.shot === 'face')!.from;
    expect(at(twist.ink.from - 0.1).letters).toBe(0);
    expect(at(twist.ink.from).letters).toBe(1);
    expect(at(twist.stamp).letters).toBe(all);
    expect(at(twist.stamp).stamp).toBe(0);
    expect(at(face - 1).stamp).toBe(1);
  });

  it('shows everything at once for players who prefer less motion', () => {
    const scene = at(twist.ink.from, true);
    expect(scene.letters).toBe(all);
    expect(scene.glide).toBe(1);
  });

  it('ignores the last shot of someone still firing, and can be skipped after that', () => {
    const scene = at(twist.guard - 0.1);
    scene.skip();
    expect(scene.done).toBe(false);
    scene.update(0.2);
    scene.skip();
    expect(scene.done).toBe(true);
    // As it looks at the end, so nobody is left halfway.
    expect([scene.shot, scene.letters, scene.stamp, scene.risen]).toEqual(['clearing', all, 1, 1]);
  });

  it('says what the script says, one short line at a time', () => {
    const chapter = script.slice(script.indexOf('## 13.'));
    for (const l of SPOKEN) {
      expect(l.text.split(' ').length, l.text).toBeLessThanOrEqual(8);
      expect(chapter).toContain(`**${l.who}:** ${l.text}`);
      expect(at(l.at + 0.05).line?.text).toBe(l.text);
    }
    for (const line of ADDRESS) expect(chapter).toContain(`*${line}*`);
  });

  it('plays once, and always in a preview', () => {
    const saved = new Map<string, string>();
    const store = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v) };
    new HeardTalks(store).add(Twist);
    expect(new HeardTalks(store).has(Twist)).toBe(true);
    const preview = new HeardTalks(null);
    preview.add(Twist);
    expect(preview.has(Twist)).toBe(false);
  });
});
