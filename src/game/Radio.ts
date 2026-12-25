import { CONFIG } from './config';
import { browserStore } from './Progress';

type Entry = {
  /** Said in turn, one per cue. */
  lines: string[];
  /** Odile, unless it says otherwise. */
  who?: 'Button';
  /** Explains something: said once per round, and not again once the player knows it. */
  tip?: boolean;
  /** Worth interrupting someone for. */
  urgent?: boolean;
  /** Seconds before the same cue may speak again. Without it: once per round. */
  every?: number;
  /** Seconds of silence afterwards, when longer than usual. */
  silence?: number;
};

/** Everything said on the way by Odile, and by Button once he rides along. No line is longer than eight words. */
export const LINES = {
  'wave 1.1': { lines: ['She holds five. Be polite to her.'], tip: true },
  'wave 1.2': { lines: ['Two of them now. One at a time.'], tip: true },
  'wave 1.3': { lines: ['They’ve found their running legs.'], tip: true },
  crates: { lines: ['Someone’s behind those crates.'], tip: true },
  windows: { lines: ['Watch the doors and windows, Stamps.'], tip: true },
  hatches: { lines: ['Those trees have hatches, Stamps.'], tip: true },
  treetop: { lines: ['Snow falling? Look up, Stamps.'], tip: true },
  'wave 2.1': { lines: ['Small ones. Shoot when they stop to breathe.'], tip: true },
  'wave 2.2': { lines: ['Wicks. Watch where it starts to glow.'], tip: true },
  lantern: { lines: ['Shoot that lantern. See who’s hiding.'], tip: true },
  'old names': { lines: ['Those signs are older than the depot.'], tip: true },
  'wave 2.3': { lines: ['Long runs now. They stop halfway.'], tip: true },
  /** Tove has just asked about the stamp. She changes the subject, then says nothing for a good while. */
  stamp: { lines: ['Old ink. Watch the road.'], urgent: true, silence: 20 },
  crew: { lines: ['Watch the order they pop up.'], tip: true },
  captain: { lines: ['Catch her between the trees.'], tip: true },
  'one foot': { lines: ['Stamps, that drift is one foot deep.'], urgent: true },
  'wave 3.1': { lines: ['Two hats, one elf. One never blinks.'], tip: true },
  'wave 3.2': { lines: ['Stackers. Any hit brings the lot down.'], tip: true },
  /** Tove has just counted them out loud. */
  mailboxes: { lines: ['One for every year. Maybe this one.'], who: 'Button', urgent: true, silence: 8 },
  'no name': { lines: ['None of these says Button. I checked.'], who: 'Button' },
  joins: { lines: ['I’m your spotter now. I brought a scarf.'], who: 'Button' },
  'blank label': { lines: ['This one’s blank too. I checked twice.'], who: 'Button' },
  five: { lines: ['Five! That’s all my fingers!'], who: 'Button', urgent: true },
  pines: { lines: ['Nothing gets delivered through a pine, Stamps.'], tip: true },
  reloadKey: { lines: ['Press R while they’re hiding, Stamps.'], tip: true },
  stolen: { lines: ['That’s our mail! Shoot the gift he’s holding.'], tip: true },
  branch: { lines: ['That branch above him looks heavy.'], tip: true },
  race: { lines: ['Hold on. One of them’s racing us.'], tip: true },
  coat: { lines: ['Never mind the coat. Aim for the face.'], tip: true },
  empty: { lines: ['Let her breathe.', 'Five gone. Give her a moment.', 'She’s sulking. Nearly there.'], every: 16 },
  escape: { lines: ['One got away. Watch the ring.'] },
  lastChance: { lines: ['Lose one more and we’re done, Stamps.'], urgent: true },
  hare: { lines: ['The hare didn’t order anything.'] },
  raccoon: { lines: ['Raccoons don’t sign for parcels, Stamps.'] },
  hurry: { lines: ['Fifteen seconds, Stamps. Make them count.'], urgent: true },
  'toys left': { lines: ['Opened, toys still inside. What a waste.'], tip: true },
  'labels gone': { lines: ['Every label’s torn off. Odd, that.'], tip: true },
  labels: { lines: ['So that’s where the labels went.'], urgent: true },
} satisfies Record<string, Entry>;
export type Cue = keyof typeof LINES;

export const speaker = (id: Cue) => (LINES[id] as Entry).who ?? 'Odile';

const KEY = 'holiday-cannon-radio';

/** Seconds a line stays up: long enough to read while aiming. */
export const readingTime = (line: string) => 1.5 + 0.22 * line.split(' ').length;

/** Decides when Odile speaks. Knows nothing about rendering or sound. */
export class Radio {
  private clock = 0;
  /** Someone is speaking until then. */
  private busyUntil = 0;
  private quietUntil = 0;
  private last = new Map<Cue, number>();
  private turn = new Map<Cue, number>();
  /** Rounds in which each tip was said, remembered between visits. */
  private heard: Partial<Record<string, number>> = {};

  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore()) {
    try {
      const saved: unknown = JSON.parse(store?.getItem(KEY) ?? '{}');
      if (saved && typeof saved === 'object') this.heard = saved;
    } catch {
      // Unreadable: she explains everything again.
    }
  }

  startRound() {
    this.clock = this.busyUntil = this.quietUntil = 0;
    this.last.clear();
    this.turn.clear();
  }

  update(dt: number) {
    this.clock += dt;
  }

  get busy() {
    return this.clock < this.busyUntil;
  }

  /** Somebody else has the floor. */
  hold(seconds: number) {
    this.busyUntil = this.clock + seconds;
    this.quietUntil = Math.max(this.quietUntil, this.busyUntil + 0.4);
  }

  /** Returns the line to say, or null when she had better keep quiet. Asking again later is fine. */
  cue(id: Cue): string | null {
    const entry: Entry = LINES[id];
    if (this.clock < (entry.urgent ? 0 : this.quietUntil)) return null;
    const last = this.last.get(id);
    if (last !== undefined && this.clock - last < (entry.every ?? Infinity)) return null;
    if (entry.tip) {
      const times = Number(this.heard[id]) || 0;
      if (times >= CONFIG.radio.repeatTip) return null;
      this.remember(id, times + 1);
    }
    const turn = this.turn.get(id) ?? 0;
    this.turn.set(id, turn + 1);
    this.last.set(id, this.clock);
    const line = entry.lines[turn % entry.lines.length];
    this.hold(readingTime(line));
    this.quietUntil = this.busyUntil + (entry.silence ?? CONFIG.radio.gap);
    return line;
  }

  /** The player did it without being told, so she never needs to say it. */
  learned(id: Cue) {
    if ((Number(this.heard[id]) || 0) < CONFIG.radio.repeatTip) this.remember(id, CONFIG.radio.repeatTip);
  }

  private remember(id: Cue, times: number) {
    this.heard[id] = times;
    try {
      this.store?.setItem(KEY, JSON.stringify(this.heard));
    } catch {
      // Storage may be full or blocked; she just repeats herself next time.
    }
  }
}
