/** Who can appear in a conversation. Tove stands on the right, and whoever talks to her on the left. */
export type Who = 'Tove' | 'Button' | 'Odile' | 'Hobb' | 'Thimble' | 'Brindle' | 'Inspector';
export type Mood = 'neutral' | 'happy' | 'puzzled';
export type Line = { who: Who; text: string; mood?: Mood; /** The lamps go out first, and something giggles. */ lightsOut?: boolean };
/** What Tove can answer, and what is said because of it. */
export type Reply = { text: string; then: Line[] };
export type Talk = {
  id: string;
  /** The wave it interrupts, and the stop where the sledge arrives; stop 0 is before the wave begins. */
  wave: string;
  stop: number;
  /** Replies follow the line they belong to. */
  lines: (Line & { replies?: [Reply, Reply] })[];
  /** It came over the loudspeakers, which squeal as they cut out. */
  speakers?: boolean;
};

/** Every conversation that interrupts the shooting. No line is longer than fourteen words. The script is in `docs/conversations.md`. */
export const TALKS: Talk[] = [
  {
    id: 'one-night',
    wave: '1.1',
    stop: 0,
    lines: [
      { who: 'Hobb', text: 'One night. One route. Ignore the shed.' },
      { who: 'Tove', text: 'What’s in the shed?' },
      { who: 'Hobb', text: 'Nothing with an address.', mood: 'puzzled' },
      { who: 'Odile', text: 'That giggling was tonight’s mail, leaving. Take the cannon.', lightsOut: true },
      { who: 'Tove', text: 'And fire what?', mood: 'puzzled' },
      { who: 'Odile', text: 'Whatever’s in the shed. She holds five. Be polite to her.', mood: 'happy' },
    ],
  },
  {
    id: 'thieves',
    wave: '1.2',
    stop: 1,
    lines: [
      { who: 'Tove', text: 'Opened parcels. The toys are still inside.', mood: 'puzzled' },
      { who: 'Odile', text: 'Who steals a present and leaves the present?' },
      { who: 'Tove', text: 'Someone in a hurry.' },
      { who: 'Odile', text: 'Then they’re the worst thieves I ever met. Eyes up, Stamps.', mood: 'happy' },
    ],
  },
  {
    id: 'duck',
    wave: '1.3',
    stop: 1,
    lines: [
      { who: 'Tove', text: 'More opened mail. Every label’s been torn off.' },
      { who: 'Odile', text: 'Only the labels? Not the toys?' },
      { who: 'Tove', text: 'Toys are fine. There’s a rubber duck here.', mood: 'puzzled' },
      { who: 'Odile', text: 'Leave the duck, Stamps.', mood: 'happy' },
      { who: 'Tove', text: 'It’s looking at me.' },
    ],
  },
  {
    id: 'inspector',
    wave: 'Boss',
    stop: 0,
    lines: [
      {
        who: 'Inspector', text: 'Halt! Inspector of Snow. This snow is closed.',
        replies: [
          { text: 'Your coat is blinking.', then: [{ who: 'Inspector', text: 'That is a very modern button.', mood: 'puzzled' }] },
          { text: 'Show me your papers.', then: [{ who: 'Inspector', text: 'Papers! We have those. I. I have those.', mood: 'puzzled' }] },
        ],
      },
      { who: 'Inspector', text: 'So, all in order. Kindly go home.', mood: 'happy' },
      { who: 'Tove', text: 'I have a route to finish.' },
    ],
  },
  {
    id: 'spotter',
    wave: '2.1',
    stop: 1,
    lines: [
      {
        who: 'Button', text: 'I’m your spotter now. I brought a scarf.', mood: 'happy',
        replies: [
          { text: 'I work alone.', then: [{ who: 'Button', text: 'Me too. We can do it together.', mood: 'happy' }] },
          { text: 'Can you spot?', then: [{ who: 'Button', text: 'I spotted you, didn’t I?', mood: 'happy' }] },
        ],
      },
      { who: 'Button', text: 'This label’s blank, by the way. I checked twice.', mood: 'puzzled' },
      { who: 'Tove', text: 'Hold on to something.' },
    ],
  },
  {
    id: 'whose-road',
    wave: '2.2',
    stop: 1,
    lines: [
      { who: 'Thimble', text: 'So you’re the courier who fires parcels at people.' },
      { who: 'Tove', text: 'They seem to like it.' },
      { who: 'Thimble', text: 'Nice sledge. Did they tell you whose road this was?', mood: 'happy' },
      { who: 'Tove', text: 'The depot’s.' },
      { who: 'Thimble', text: 'Then read the signposts, courier. Slowly.' },
    ],
  },
  {
    id: 'old-ink',
    wave: '2.3',
    stop: 1,
    lines: [
      { who: 'Tove', text: 'Odile. Every blank parcel has the same red stamp.', mood: 'puzzled' },
      { who: 'Odile', text: 'Does it.', mood: 'puzzled' },
      { who: 'Tove', text: 'Too faded to read. You’d know it.' },
      { who: 'Odile', text: 'Old ink. Watch the road.', mood: 'puzzled' },
      { who: 'Tove', text: 'That’s not an answer.' },
      { who: 'Odile', text: 'No. It’s a road. Watch it.' },
    ],
  },
  {
    id: 'ship',
    wave: 'Boss 2',
    stop: 0,
    lines: [
      {
        who: 'Brindle', text: 'Courier to starboard! State your business!',
        replies: [
          { text: 'Stopping you.', then: [{ who: 'Brindle', text: 'Honest! I like that. Full speed ahead!', mood: 'happy' }] },
          { text: 'Nice sledge.', then: [{ who: 'Brindle', text: 'Sledge? It is a ship. It simply hasn’t met water.', mood: 'puzzled' }] },
        ],
      },
      { who: 'Tove', text: 'What are you carrying?', mood: 'puzzled' },
      { who: 'Brindle', text: 'Nothing your depot would ever miss.' },
    ],
  },
  {
    id: 'labels',
    wave: '3.1',
    stop: 1,
    lines: [
      { who: 'Button', text: 'I’ve read forty-one labels. None of them says Button.', mood: 'puzzled' },
      { who: 'Tove', text: 'Any elves at all?' },
      { who: 'Button', text: 'No. Thimble says you have to check every single one.' },
      { who: 'Tove', text: 'And if there isn’t one?', mood: 'puzzled' },
      { who: 'Button', text: 'Then you haven’t checked them all.', mood: 'happy' },
    ],
  },
  {
    id: 'mailboxes',
    wave: '3.2',
    stop: 2,
    lines: [
      { who: 'Tove', text: 'Eleven mailboxes back there. All empty.' },
      { who: 'Button', text: 'We put up a new one every year.' },
      { who: 'Tove', text: 'Why a new one?', mood: 'puzzled' },
      { who: 'Button', text: 'In case the old ones were broken.', mood: 'happy' },
      { who: 'Tove', text: 'Were they?' },
      { who: 'Button', text: 'No. They open fine.', mood: 'puzzled' },
    ],
  },
  {
    id: 'real-way',
    wave: '3.3',
    stop: 1,
    lines: [
      { who: 'Tove', text: 'Nobody’s giggling.' },
      { who: 'Button', text: 'They’re hiding. The real way, not the fun way.', mood: 'puzzled' },
      { who: 'Tove', text: 'From what?' },
      { who: 'Button', text: 'You’re wearing the depot’s coat.' },
      { who: 'Tove', text: 'You’re not scared of me.', mood: 'puzzled' },
      { who: 'Button', text: 'I was first. You gave me a scarf.', mood: 'happy' },
    ],
  },
  {
    id: 'one-night-only',
    wave: 'Boss 3',
    stop: 0,
    lines: [
      {
        who: 'Thimble', text: 'Night courier. One night, and you go home. We live here.',
        replies: [
          { text: 'I’m just doing my job.', then: [{ who: 'Thimble', text: 'So were we, once.' }] },
          { text: 'Your crews stole the mail.', then: [{ who: 'Thimble', text: 'Only the labels. Count the toys.', mood: 'happy' }] },
        ],
      },
      { who: 'Thimble', text: 'The village is behind me. Turn the sledge around.' },
      { who: 'Tove', text: 'I have a parcel to deliver.' },
      { who: 'Thimble', text: 'Then be sure of the address.', mood: 'puzzled' },
    ],
  },
  {
    id: 'eleven-years',
    wave: '4.1',
    stop: 0,
    lines: [
      { who: 'Tove', text: 'The stamp says NO SUCH ADDRESS, Odile. You knew.' },
      {
        who: 'Odile', text: 'Eleven years. Hobb had too many parcels, so he stamped out a village.', mood: 'puzzled',
        replies: [
          { text: 'People live there.', then: [{ who: 'Odile', text: 'I know. I used to wave at them.', mood: 'puzzled' }] },
          { text: 'You said nothing.', then: [{ who: 'Odile', text: 'I fix what’s broken. That, I walked past.', mood: 'puzzled' }] },
        ],
      },
      { who: 'Odile', text: 'The shed’s still full. Every parcel in it is theirs.' },
      { who: 'Tove', text: 'Then load the cannon.' },
      { who: 'Odile', text: 'Already did. Go and be polite to them, Stamps.', mood: 'happy' },
    ],
  },
  {
    id: 'before-dawn',
    wave: '4.2',
    stop: 1,
    speakers: true,
    lines: [
      { who: 'Hobb', text: 'This is Postmaster Hobb. Those parcels do not exist.' },
      { who: 'Tove', text: 'Then what am I firing?' },
      {
        who: 'Hobb', text: 'Clerical errors. My Franks will void every one of them before dawn.',
        replies: [
          { text: 'What are Franks?', then: [{ who: 'Hobb', text: 'Stamping machines. They never ask why.', mood: 'happy' }] },
          { text: 'And the elves?', then: [{ who: 'Hobb', text: 'The register has no elves. I should know.', mood: 'puzzled' }] },
        ],
      },
      { who: 'Tove', text: 'They’re waving, Hobb. Have you looked?' },
      { who: 'Hobb', text: 'I keep the blinds down. This announcement is over.', mood: 'puzzled' },
    ],
  },
  {
    id: 'double-bow',
    wave: '4.3',
    stop: 1,
    lines: [
      { who: 'Tove', text: 'Button, you keep moving that parcel to the back.' },
      { who: 'Button', text: 'It’s the oldest one. And it isn’t for us.', mood: 'puzzled' },
      { who: 'Tove', text: 'The label’s blank. How can you tell?', mood: 'puzzled' },
      { who: 'Button', text: 'That’s an elf knot. We tied it. We sent this one.' },
      { who: 'Tove', text: 'Who to?' },
      { who: 'Button', text: 'Somebody we liked. Look, it’s a double bow.', mood: 'happy' },
    ],
  },
  {
    id: 'which-window',
    wave: 'Boss 4',
    stop: 0,
    lines: [
      { who: 'Hobb', text: 'The depot is closed. I have locked myself in the Great Franker.' },
      { who: 'Tove', text: 'You’re hiding in a stamping machine?', mood: 'puzzled' },
      {
        who: 'Hobb', text: 'It voids the whole depot at once. By dawn, nothing was ever sent.',
        replies: [
          { text: 'The elves are watching.', then: [{ who: 'Hobb', text: 'Watching? Through which window?', mood: 'puzzled' }] },
          { text: 'They still live here.', then: [{ who: 'Hobb', text: 'Not on paper. I made sure of that.', mood: 'puzzled' }] },
        ],
      },
      { who: 'Tove', text: 'Come out, Hobb. It’s only mail.' },
      { who: 'Hobb', text: 'It is eleven years of mail, courier. Kindly stand back.', mood: 'puzzled' },
    ],
  },
];
