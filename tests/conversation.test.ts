import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { Conversation, HeardTalks } from '../src/game/Conversation';
import { TALKS, type Line, type Talk } from '../src/game/conversations';
import { Round } from '../src/game/Round';

const every = (t: Talk): Line[] => t.lines.flatMap((l) => [l, ...(l.replies ?? []).flatMap((r) => [{ who: 'Tove' as const, text: r.text }, ...r.then])]);
const spotter = TALKS.find((t) => t.id === 'spotter')!;
/** Reads the line to its end and waits until a press counts. */
const read = (c: Conversation) => {
  c.update(10);
  c.update(CONFIG.talk.guard);
};

describe('Talks', () => {
  it('keeps lines short and conversations brief', () => {
    for (const t of TALKS) {
      for (const l of every(t)) expect(l.text.split(' ').length, l.text).toBeLessThanOrEqual(14);
      const longest = t.lines.length + Math.max(0, ...t.lines.flatMap((l) => (l.replies ?? []).map((r) => r.then.length)));
      expect(longest, t.id).toBeGreaterThanOrEqual(3);
      expect(longest, t.id).toBeLessThanOrEqual(6);
    }
  });

  it('happen in waves that exist, once per stop, and never during 1.1', () => {
    const places = TALKS.map((t) => `${t.wave} ${t.stop}`);
    expect(new Set(places).size).toBe(places.length);
    expect(new Set(TALKS.map((t) => t.id)).size).toBe(TALKS.length);
    for (const t of TALKS) {
      expect(CONFIG.waves.map((w) => w.name)).toContain(t.wave);
      if (t.wave === '1.1') expect(t.stop).toBe(0);
      // Tove always has someone to talk to.
      expect(new Set(t.lines.map((l) => l.who === 'Tove')).size).toBe(2);
    }
  });

  it('have a drawn portrait for every face they ask for', () => {
    const files = Object.keys(import.meta.glob('../src/assets/portraits/*.webp'));
    for (const t of TALKS) for (const l of every(t)) expect(files).toContain(`../src/assets/portraits/${l.who.toLowerCase()}-${l.mood ?? 'neutral'}.webp`);
  });

  it('never give away whose parcels they are before the label does', () => {
    const twist = CONFIG.waves.findIndex((w) => w.thimble);
    for (const t of TALKS.filter((t) => CONFIG.waves.findIndex((w) => w.name === t.wave) <= twist)) for (const l of every(t)) expect(l.text).not.toMatch(/(your|their|our|elves’|elf’s) (own )?(parcel|mail|name)|theirs|yours|belongs? to/i);
  });
});

describe('Conversation', () => {
  it('spells out a line; a press completes it, the next one moves on', () => {
    const c = new Conversation({ ...spotter, lines: [{ who: 'Tove', text: 'Hold on to something.' }, { who: 'Button', text: 'Yes.' }] });
    c.update(CONFIG.talk.guard);
    expect(c.text.length).toBeGreaterThan(0);
    expect(c.complete).toBe(false);
    c.press();
    expect(c.text).toBe('Hold on to something.');
    c.press();
    expect(c.line.text).toBe('Yes.');
    expect(c.text).toBe('');
    read(c);
    c.press();
    expect(c.done).toBe(true);
  });

  it('ignores the last shot of a player who was still firing', () => {
    const c = new Conversation(spotter);
    c.update(0.1);
    c.press();
    expect(c.complete).toBe(false);
  });

  it('waits for an answer, and each one leads to its own line and then the same ending', () => {
    for (const choice of [0, 1]) {
      const c = new Conversation(spotter);
      read(c);
      const { then } = c.replies![choice];
      c.press();
      c.press(7);
      expect(c.line).toBe(spotter.lines[0]);
      c.press(choice);
      expect(c.line).toBe(then[0]);
      expect(c.replies).toBeNull();
      for (let i = 0; i < 10 && !c.done; i++) {
        read(c);
        c.press();
      }
      expect(c.done).toBe(true);
      expect(c.line).toBe(spotter.lines.at(-1));
    }
  });

  it('does not take the press that completes a line for an answer', () => {
    const c = new Conversation(spotter);
    c.update(CONFIG.talk.guard);
    c.press(0);
    expect(c.replies).toHaveLength(2);
    c.press(0);
    expect(c.replies).toHaveLength(2);
  });

  it('goes dark first when the lights go out, and a press brings them back', () => {
    const lines = TALKS.find((t) => t.id === 'one-night')!.lines.filter((l) => l.lightsOut);
    expect(lines).toHaveLength(1);
    const c = new Conversation({ ...spotter, lines });
    c.update(1);
    expect(c.dark).toBeGreaterThan(0);
    expect(c.text).toBe('');
    c.press();
    expect(c.dark).toBe(0);
    c.update(0.5);
    expect(c.text).not.toBe('');
  });

  it('can be skipped at any moment, and shows whole lines at once without motion', () => {
    const c = new Conversation(spotter, true);
    c.update(0.01);
    expect(c.complete).toBe(true);
    c.skip();
    expect(c.done).toBe(true);
  });

  it('leaves clock, parcels, reload, combo and score exactly as they were', () => {
    const r = new Round();
    r.start();
    r.update(5);
    for (let i = 0; i < 5; i++) {
      r.fire();
      r.hit();
      r.update(CONFIG.cannon.cooldown);
    }
    expect(r.reloadLeft).toBeGreaterThan(0);
    const before = JSON.stringify(r);
    r.state = 'talking';
    for (let i = 0; i < 100; i++) r.update(0.1);
    expect(r.fire()).toBe(false);
    expect(r.reload()).toBe(false);
    r.escape();
    r.state = 'playing';
    expect(JSON.stringify(r)).toBe(before);
  });
});

describe('The script', () => {
  it('is what is said in the game, word for word', () => {
    const [script] = Object.values(import.meta.glob<string>('../docs/conversations.md', { query: '?raw', import: 'default', eager: true }));
    for (const t of TALKS) for (const l of every(t)) expect(script).toContain(l.text);
  });
});

describe('HeardTalks', () => {
  const store = (value: string | null = null) => ({ getItem: () => value, setItem: (_: string, v: string) => void (value = v) });

  it('remembers what was heard between visits', () => {
    const s = store();
    expect(new HeardTalks(s).has(spotter)).toBe(false);
    new HeardTalks(s).add(spotter);
    expect(new HeardTalks(s).has(spotter)).toBe(true);
  });

  it('forgets everything in a preview, and survives damaged storage', () => {
    const none = new HeardTalks(null);
    none.add(spotter);
    expect(none.has(spotter)).toBe(false);
    for (const bad of ['{oops', 'null', '3', '{"a":1}']) expect(new HeardTalks(store(bad)).has(spotter)).toBe(false);
  });
});
