/** Who can appear in a conversation. */
export type Who = 'Tove' | 'Button' | 'Odile' | 'Hobb' | 'Thimble' | 'Brindle' | 'Inspector';
export type Mood = 'neutral' | 'happy' | 'puzzled';
export type Line = { who: Who; text: string; mood?: Mood };
/** What Tove can answer, and what is said because of it. */
export type Reply = { text: string; then: Line[] };
export type Talk = {
  id: string;
  /** The wave it interrupts, and the stop where the sledge arrives; stop 0 is before the wave begins. */
  wave: string;
  stop: number;
  left: Who;
  right: Who;
  /** Replies follow the line they belong to. */
  lines: (Line & { replies?: [Reply, Reply] })[];
};

/** Every conversation that interrupts the shooting. No line is longer than fourteen words. */
export const TALKS: Talk[] = [
  {
    id: 'spotter',
    wave: '2.1',
    stop: 1,
    left: 'Button',
    right: 'Tove',
    lines: [
      {
        who: 'Button',
        text: 'I’m your spotter now. I brought a scarf.',
        mood: 'happy',
        replies: [
          { text: 'I work alone.', then: [{ who: 'Button', text: 'Me too. We can do it together.', mood: 'happy' }] },
          { text: 'Can you spot?', then: [{ who: 'Button', text: 'I spotted you, didn’t I?', mood: 'happy' }] },
        ],
      },
      { who: 'Button', text: 'This label’s blank, by the way. I checked twice.', mood: 'puzzled' },
      { who: 'Tove', text: 'Hold on to something.' },
    ],
  },
];
