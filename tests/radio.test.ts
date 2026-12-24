import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/game/config';
import { LINES, Radio, readingTime, type Cue } from '../src/game/Radio';

function store(initial: string | null = null) {
  let value = initial;
  return { getItem: () => value, setItem: (_: string, v: string) => void (value = v) };
}
const cues = Object.keys(LINES) as Cue[];
const later = (r: Radio, seconds = 30) => r.update(seconds);

describe('Radio', () => {
  it('keeps every line to eight words', () => {
    for (const id of cues) for (const line of LINES[id].lines) expect(line.split(' ').length, line).toBeLessThanOrEqual(8);
  });

  it('has an introduction for every wave but the boss', () => {
    for (const w of CONFIG.waves) if (!w.boss) expect(cues).toContain(`wave ${w.name}`);
  });

  it('never talks over someone and leaves a pause afterwards', () => {
    const r = new Radio(null);
    r.hold(2);
    expect(r.busy).toBe(true);
    expect(r.cue('escape')).toBeNull();
    r.update(2.5);
    const line = r.cue('escape')!;
    r.update(readingTime(line) + CONFIG.radio.gap - 0.1);
    expect(r.cue('hare')).toBeNull();
    r.update(0.2);
    expect(r.cue('hare')).not.toBeNull();
  });

  it('interrupts only for something urgent', () => {
    const r = new Radio(null);
    r.hold(3);
    expect(r.cue('hare')).toBeNull();
    expect(r.cue('lastChance')).not.toBeNull();
  });

  it('starts with "Let her breathe." and varies it, with time in between', () => {
    const r = new Radio(null);
    expect(r.cue('empty')).toBe('Let her breathe.');
    r.update(10);
    expect(r.cue('empty')).toBeNull();
    later(r);
    expect(r.cue('empty')).not.toBe('Let her breathe.');
  });

  it('gives a tip once per round, in two rounds, and remembers that', () => {
    const s = store();
    let r = new Radio(s);
    expect(r.cue('pines')).not.toBeNull();
    later(r);
    expect(r.cue('pines')).toBeNull();
    r.startRound();
    expect(r.cue('pines')).not.toBeNull();
    r = new Radio(s);
    expect(r.cue('pines')).toBeNull();
    expect(r.cue('race')).not.toBeNull();
  });

  it('does not explain what the player already does', () => {
    const r = new Radio(null);
    r.learned('reloadKey');
    expect(r.cue('reloadKey')).toBeNull();
  });

  it('survives damaged storage', () => {
    for (const bad of ['{oops', 'null', '3', '{"pines":"x"}']) expect(new Radio(store(bad)).cue('pines')).not.toBeNull();
  });
});
