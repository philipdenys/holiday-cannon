/** `pace`, `crew` and the rest are explained at `waves` below. */
export type Wave = {
  name: string;
  title: string;
  /** Index in `regions`. */
  region: number;
  pace: number[];
  dash: number;
  crew: number[];
  stolen: number;
  /** One elf in this wave carries a golden parcel. */
  golden?: boolean;
  /** Share of the elves who are Skitters. */
  skitters?: number;
  /** Share of the elves who are Wicks. */
  wicks?: number;
  /** Share of the elves who are Hatstands. */
  hatstands?: number;
  /** Share of the elves who are Stackers. */
  stackers?: number;
  /** Eleven empty mailboxes stand in a row, one for every year without mail. */
  mailboxes?: boolean;
  /** Heights at which elves show themselves, the newest last. Without it they stay on the ground. */
  levels?: Level[];
  stars: number[];
  /** A boss is beaten against the clock: no escapes, no travel. `stars` are then the seconds left on the clock. */
  boss?: boolean;
  /** This boss is fought on the move. */
  chase?: boolean;
  /** This boss is Thimble. */
  thimble?: boolean;
  /** This boss is Hobb, in the Great Franker. */
  franker?: boolean;
  /** Title of the ledger page when it is lost. */
  lost?: string;
  duration?: number;
  /** A ride for bonus points: no clock, no escapes, no results page. */
  ride?: boolean;
  /** Opened stolen gifts lie along the route. From 1.3 it shows that their labels are gone. */
  openedMail?: 'intact' | 'labels gone';
  /** Elves run past two trees at once and stop halfway across a gap. */
  crossings?: boolean;
  /** Tove asks Odile about the stamp on the blank parcels; Button holds one up, and Odile keeps quiet for a while. */
  stampTalk?: boolean;
  /** The old signposts here can still be read. */
  oldNames?: boolean;
  /** Every crew at once, and all of them afraid: no taunts, no giggles, and a near miss makes them duck. */
  frightened?: boolean;
  /** After the twist: they want their mail. They wave and hold up their names, and one whose ring closes has given up. */
  willing?: boolean;
  /** Most Franks about at once, per stop. */
  franks?: number[];
  /** What Hobb announces at the last stop. */
  hobb?: 'recording' | 'myself';
  /** Button keeps the oldest parcel beside him on the sledge. The one with the double bow. */
  keepsake?: boolean;
  /** An optional wave with a rule of its own. Nobody counts escapes, and `stars` are the deliveries for one, two and three stars. */
  challenge?: {
    /** Said as it starts. */
    line: string;
    who: 'Odile' | 'Button';
    /** All there is: no reload brings more. */
    parcels?: number;
    /** The cannon never needs loading. */
    endless?: boolean;
    /** No lights but those the elves carry, and a street lantern that swings. */
    dark?: boolean;
    /** Three hats at a time, one elf. */
    hats?: boolean;
  };
  /** Seconds before someone new turns up, when it is not `respawnDelay`. */
  respawn?: number;
  /** Seconds they stay with their present, when it is not `delightTime`. */
  delight?: number;
  /** No animals at all. */
  noAnimals?: boolean;
  /** Tove's remark in the ledger after finishing it. */
  note?: string;
};

/** How high an elf shows himself: beside a tree, over a stack of crates, or up in the branches. */
export type Level = 'ground' | 'crates' | 'tree';

type Spot = [right: number, ahead: number];
export type Region = {
  name: string;
  bend: 1 | -1;
  /** `up`: how much higher the sledge stands than the snow around it. `tilt`: how far the view looks up, in radians. */
  stops: { x: number; z: number; yaw: number; time: number; trees: Spot[]; up?: number; tilt?: number }[];
  /** Street lanterns and signposts, per stop. */
  lanterns: Spot[][];
  signs: Spot[][];
  /** Trees with a stack of crates in front, per stop. Only there in waves that use them. */
  crates?: number[][];
  /** What stands on the spots of the trees, per stop. A pine where it says null, and everywhere at a stop without a list. */
  buildings?: (('cottage' | 'stall' | 'cart' | 'hollow' | 'post' | 'wall' | 'machine' | 'logs' | 'leftBank' | 'rightBank')[] | ('logs' | 'leftBank' | 'rightBank' | null)[] | null)[];
  /** Lights of the next region, far beyond one of the stops. */
  village?: { stop: number; at: Spot };
  /** Rope bridges per stop, each as [tree an elf comes from, tree it leads to]. */
  bridges?: number[][][];
  /** Conveyor belts per stop, each as [cover an elf rides from, cover it carries him to]. */
  belts?: number[][][];
  /** Heaps of stamped parcels and depot halls in the background, between fewer pines. */
  yard?: boolean;
  /** How far elves lean out beside them: a wall hides more than a pine. */
  reach?: number;
  /** Stolen labels hang on every tree. */
  labels?: boolean;
};

/** The Pincher, and the starting point for every other elf. */
const ELF = {
  scale: 1.25,
  /** Extra reach around the elf that still counts as a hit. */
  forgiveness: 0.12,
  hidden: [0.6, 1.3],
  peek: 0.35,
  exposed: [0.7, 1.2],
  retreat: 0.28,
  dashSpeed: 7,
  dashChance: 0.55,
  /** Seconds he stops halfway across a gap. */
  breather: 0,
  /** How far he leans out from the middle of the tree. */
  peekReach: 2.3,
  /** Where he sits after a hit, clear of the tree. */
  seatReach: 2.9,
  delightTime: 5.5,
  respawnDelay: 1.1,
  /** Seconds an elf can be in view before his postmark ring stamps shut. Pauses while he hides. */
  ringTime: 3.6,
  escapeSpeed: 9,
  /** Seconds before he looks out that his lantern flares up. Only Wicks carry one. */
  flare: 0,
  /** Seconds before he looks out that a decoy hat appears on the other side. Only Hatstands have one. */
  decoy: 0,
  /** No new elf appears this close to the end of a stop. */
  lastCall: 2.6,
};
export type ElfTuning = typeof ELF;

/** Every tuning value lives here. Distances are in world units, times in seconds. */
export const CONFIG = {
  /** Phone as controller: degrees from the middle to the edge of the screen, and smoothing in seconds. */
  phone: { x: 20, y: 12, smoothing: 0.03 },
  round: { duration: 60, pointsPerHit: 100, recoveryBonus: 150, maxMultiplier: 5 },
  cannon: { magazine: 5, reload: 1.3, cooldown: 0.3, /** Seconds between parcels while the mouse button is held, if that is switched on. */ hold: 0.5, /** The same in the Christmas rush, where it is always on. */ rush: 0.32, parcelSpeed: 52 },
  /** The golden parcel. `time`: seconds of firing without a reload. It comes out at most `wait` after arriving at a stop, and only with `left` still to go there.
   *  Meanwhile there are `extra` more elves about, and the next one turns up after `respawn`. */
  golden: { time: 6, wait: 5, left: 10, respawn: 0.2, extra: 1 },
  elf: ELF,
  /** Chosen on the settings page. `ring` stretches the time before an elf gets away and `clock` that of a boss fight;
   *  `reach` is added to every elf's and boss's `forgiveness`; `escapes` end a wave. Normal is what everything here is tuned for. */
  difficulty: {
    gentle: { ring: 1.5, reach: 0.15, escapes: 5, clock: 1.35 },
    normal: { ring: 1, reach: 0, escapes: 3, clock: 1 },
    tough: { ring: 0.8, reach: -0.06, escapes: 3, clock: 0.85 },
  },
  /** How fast time passes while playing. */
  speed: { full: 1, slower: 0.85, slowest: 0.7 },
  volume: { off: 0, half: 0.4, full: 1 },
  /** What sets the other elf types apart from the Pincher above. */
  kinds: {
    pincher: {},
    /** Half as tall. Short peeks, then two quick dashes with a breather between them: the moment to shoot. */
    skitter: {
      ringTime: 4.4,
      scale: 0.7,
      forgiveness: 0.3,
      hidden: [0.5, 1],
      peek: 0.25,
      exposed: [0.35, 0.6],
      dashSpeed: 9.5,
      dashChance: 0.8,
      breather: 1.2,
      // Low to the ground, he has to come out further to be seen past the branches.
      peekReach: 2.8,
      seatReach: 3.2,
    },
    /** Slow and careful, and he hides for a long time. The light of his lantern shows behind which tree. */
    wick: {
      ringTime: 5,
      hidden: [2.2, 3.4],
      flare: 1.1,
      peek: 0.7,
      exposed: [1, 1.5],
      dashSpeed: 3.8,
      dashChance: 0.4,
    },
    /** Pushes a hat on a stick out on one side, then looks out on the other. */
    hatstand: {
      ringTime: 4.2,
      hidden: [1.5, 2.2],
      decoy: 0.8,
      exposed: [0.8, 1.2],
      dashChance: 0.35,
    },
    /** Carries a tower of parcels on his head. Slow, and always goes the long way round; it wobbles before he moves. */
    stacker: {
      ringTime: 7.2,
      hidden: [1, 1.6],
      peek: 0.6,
      exposed: [1, 1.4],
      dashSpeed: 4,
      dashChance: 1,
      breather: 1.1,
    },
  } as Record<ElfKind, Partial<ElfTuning>>,
  /** Frightened elves hide `hidden` times as long, and duck when a parcel misses them by less than `flinch`. */
  fear: { hidden: 1.25, flinch: 3 },
  /** Elves who want their mail stay in view `exposed` times as long and run about `dash` times as often. Who gives up walks off at speed `leave`. */
  willing: { exposed: 1.4, dash: 0.45, leave: 3 },
  /** What a Stacker drops: `parcels` heights from the bottom up, and the points for bringing them down. */
  tower: { base: 1.18, parcels: [0.42, 0.4, 0.36, 0.34], bonus: 150 },
  /** The long way round, from 2.3: `pause` is the stop halfway across one of the gaps, `chance` how often an elf runs at all.
   *  The run is long, so his ring gets `ring` times as much time. */
  crossing: { pause: 0.9, chance: 0.8, ring: 1.12 },
  /** Animals that cross the stops. Hitting one wastes the parcel and breaks the combo. */
  critter: {
    /** Seconds into the round before the first one. */
    first: 10,
    /** Seconds from one animal to the next. Only one is about at a time. */
    every: [8, 12],
    /** No animal sets off this close to the end of a stop. */
    lastCall: 4,
    /** Heard this long before he shows. */
    warning: 0.4,
    raccoonPeek: 1.1,
    peekReach: 2.5,
    raccoonSpeed: 2.6,
    hareSpeed: 3.6,
    badgerSpeed: 1.6,
    badgerFlee: 3.2,
    /** Seconds a badger sits on a parcel. */
    sit: 2.2,
    /** The owl: seconds to come down, on the branch, and to get away; and where it comes from, beside and above the branch. */
    owl: { land: 1.3, perch: 2.8, leave: 1.3, from: { out: 6, up: 6 } },
    fleeSpeed: 6.5,
    /** How long a raccoon stays behind a tree, ready to chase out an elf. */
    lurk: 2.5,
    /** Seconds the elf's ring loses when a raccoon gets a parcel. */
    ringPenalty: 1,
    /** The penalty alone never closes the ring: it leaves at least this much. */
    ringFloor: 0.4,
  },
  /** An elf who laughs at a lost wave: seconds until he jumps up, until the results, until a press ends it, and when he is heard. `at` is where: beside and ahead of the view. */
  laugh: { wait: 0.5, time: 3.1, guard: 0.9, sounds: [0.65, 1.95], at: [-0.95, 5.5] },
  /** The Tall Order. It takes `hits` parcels to shake an elf out of the coat, three times over. */
  boss: {
    hits: 3,
    enter: 2.2,
    /** How long he holds up his notice. */
    present: 2.8,
    hidden: [0.5, 1],
    peek: 0.4,
    peekReach: 2.4,
    retreatSpeed: 6,
    /** Chance that he crosses to the next tree instead of ducking back. */
    walkChance: 0.6,
    wobble: 0.6,
    split: 1.4,
    /** Where he stands after a hit, clear of the tree. */
    clear: 2.8,
    /** Seconds from the last hit to the results: the coat salutes and collapses. */
    farewell: 5.6,
    headRadius: 0.5,
    /** Height of the middle buttonhole, and how far the face sticks out of it. */
    buttonhole: 1,
    faceReach: 0.7,
    /** Points for every second left on the clock. */
    timeBonus: 20,
    /** `pause` is the stop halfway across a gap. */
    phases: [
      { height: 2.45, speed: 2.8, exposed: [0.9, 1.3], pause: 0 },
      { height: 1.8, speed: 3.8, exposed: [0.8, 1.1], pause: 1.1 },
      { height: 0.9, speed: 6.5, exposed: [0.6, 0.9], pause: 1 },
    ],
  },
  /** The Label Run. Both sledges race to the right; `x` runs along the road and `z` away from the player. */
  run: {
    speed: 7.5,
    /** Where the captain's sledge runs, and the trees in between. */
    z: -15.5,
    treeLine: -11.2,
    length: 9.4,
    /** Crew places along the cargo, and the captain's at the back. */
    slots: [-2.1, -0.4, 1.3, 3],
    stern: -3.95,
    headHeight: 2.35,
    headRadius: 0.52,
    /** How far a head sinks when its owner ducks. */
    crouch: 1.9,
    enterFrom: -24,
    enter: 3,
    hail: 3.1,
    brace: 1,
    breaking: 2,
    popTime: 0.24,
    /** A hit crew member shows off his parcel this long before he ducks. */
    delight: 0.9,
    /** Seconds the captain stays down after a hit. */
    guard: 2.2,
    stopTime: 1.6,
    farewell: 6.4,
    /** The two who come up in phase 1, always in this order. */
    firstOrder: [0, 3, 0, 3],
    /** Trees join and leave this far to the side; beyond `outOfSight` nobody sees them. */
    edge: 26,
    outOfSight: 11.5,
    spacing: 2.6,
    /** `up`: seconds in view. `every`: from one crew member to the next. `row`: trees in a row, `gap`: from one row to the next. */
    phases: [
      { hits: 4, up: 1.35, every: 1.3, row: 1, gap: 15 },
      { hits: 4, up: 1.15, every: 1, row: 2, gap: 14 },
      { hits: 3, up: 0, every: 0, row: 3, gap: 11 },
    ],
  },
  /** Thimble. She needs `hits` parcels per phase; the clock stops for good when she steps into the open. */
  thimble: {
    enter: 1.3,
    /** How long she looks the courier up in her register. */
    read: 2.6,
    hidden: [0.5, 0.9],
    peek: 0.28,
    retreatSpeed: 8,
    /** Seconds she shakes the tree, and how long the labels fall. The rest of the shower covers her exit. */
    shake: 0.8,
    shower: 1.35,
    reel: 0.9,
    regroup: 1.9,
    stepSpeed: 2.6,
    /** Seconds from the last hit to the results: she sits down and turns the parcel over. */
    farewell: 5,
    /** Head, chest and legs as [height, radius]. */
    body: [[1.83, 0.48], [1.2, 0.42], [0.6, 0.42]],
    /** The dead mailbox, and where she makes her stand, as [right, ahead] of the sledge. */
    mailbox: [-2.05, 12] as [number, number],
    stand: [-0.75, 11.2] as [number, number],
    /** Hats on sticks: seconds before she comes out, how long they stay up, how far out, and how far from her and from each other. */
    hat: { lead: 0.3, up: 1.7, reach: 2.7, apart: 2.2, height: 1.45, radius: 0.5 },
    /** Seconds of standing there before she speaks, and before Button does. */
    patience: [7, 15],
    /** `dash`: chance to change trees. `shake`: chance to shake the labels loose first. `count`: hats. */
    phases: [
      { hits: 4, speed: 7.4, exposed: [0.5, 0.75], dash: 0.5, shake: 0.4, count: 0 },
      { hits: 4, speed: 7.4, exposed: [0.6, 0.85], dash: 0.45, shake: 0.35, count: 2 },
      { hits: 1, speed: 0, exposed: [0, 0], dash: 0, shake: 0, count: 0 },
    ],
  },
  /** Hobb and the Great Franker. The machine stands `ahead` of the sledge; places on it are [right of its middle, up]. */
  franker: {
    ahead: 21,
    half: 7.4,
    deep: 2.4,
    top: 5.95,
    /** The lights that spell it out begin after `from` seconds and need `time`. */
    enter: 6.6,
    lights: { from: 0.7, time: 2.3 },
    /** Odile lets the sign be read first. */
    remark: 3.8,
    /** Every hatch in turn: three storeys, with Hobb's window where the top middle one would be. */
    hatches: [
      { x: -4.2, y: 1.2 }, { x: 0, y: 1.2 }, { x: 4.2, y: 1.2 },
      { x: -4.2, y: 3.05 }, { x: 0, y: 3.05 }, { x: 4.2, y: 3.05 },
      { x: -4.2, y: 4.9 }, { x: 4.2, y: 4.9 },
    ],
    hatch: { half: 0.78, tall: 0.62, radius: 0.78 },
    window: { x: 0, y: 4.9, radius: 0.85 },
    /** The first one opens here, in the middle of the picture. */
    first: 4,
    /** The stamp arms stand between the hatches. `rest`: how far up they hang between two rounds. */
    arms: [-5.75, -1.45, 2.75, 6.75],
    rest: 0.75,
    /** Seconds for the wave to cross the machine, and for one arm to come down. */
    sweep: 0.9,
    fall: 0.14,
    idle: [0.4, 0.8],
    jamming: 1.1,
    breaking: 2.6,
    /** From the empty rack to the parcel with the double bow in the cannon, `load` seconds in. */
    empty: 7.2,
    speaks: 3.3,
    load: 6.4,
    /** The blind goes up this slowly. From `seen` on there is enough of him to hit. */
    opening: 3.6,
    seen: 0.55,
    /** Seconds until Button has fetched the parcel after a miss. */
    fetch: 1.1,
    /** Seconds of waiting before Button speaks up. */
    patience: 7,
    /** After the last hit: the lights go out, and then the results. */
    dying: { from: 2.2, time: 1.6 },
    farewell: 5.4,
    /** Franks on their way past in phase 1, `ahead` of the sledge. They hide the lowest hatches. */
    queue: { ahead: 15.6, count: 4, apart: 6.4, edge: 13.5 },
    /** The elf beside a hatch who points it out. */
    caller: { x: 1.55, y: 0.35, out: 0.75, radius: 0.5 },
    /** `raise`: seconds with the arms up. `open`: how long a hatch stays open. `bluffs`: hatches that only rattle. */
    phases: [
      { hits: 3, raise: 0.8, open: 1.45, bluffs: 0 },
      { hits: 5, raise: 1.1, open: 1.1, bluffs: 2 },
      { hits: 1, raise: 0, open: 0, bluffs: 0 },
    ],
  },
  /** The ending: three scenes and a title card, in seconds from the start of each. */
  ending: {
    /** Presses are ignored this long. */
    guard: 1,
    mittens: {
      end: 26,
      shots: [
        { shot: 'window', from: 0 }, { shot: 'label', from: 3 }, { shot: 'present', from: 9.5 }, { shot: 'face', from: 14 },
        { shot: 'outside', from: 16.8 }, { shot: 'lever', from: 19.5 }, { shot: 'sign', from: 22 },
      ],
      ink: { from: 5.6, each: 0.12 },
      /** The bow comes undone, his spectacles come off, the mitten goes on, the lever goes down. */
      untie: 10.1, open: 11.2, spectacles: 15.4, mitten: 19.9, lever: 21,
      /** NO SUCH goes out, then ADDRESS, and the sky turns gold. */
      nosuch: 22.5, address: 23.9, gold: 23.2,
    },
    morning: {
      end: 30,
      shots: [
        { shot: 'desk', from: 0 }, { shot: 'register', from: 3 }, { shot: 'queue', from: 9 }, { shot: 'thimble', from: 12 },
        { shot: 'label', from: 16 }, { shot: 'snow', from: 22 },
      ],
      ink: { from: 17.7, each: 0.09 },
      /** Button points at the sledge; Thimble holds out the parcel; Tove sits down, Button too, and she pulls the string. */
      point: 7.2, offer: 12.5, sit: 22.7, join: 23.8, pull: 27.6, tear: 29.1,
    },
    title: { end: 4.5, shots: [{ shot: 'title', from: 0 }] },
    map: { end: 8, shots: [{ shot: 'sheet', from: 0 }, { shot: 'pin', from: 3.6 }], drop: 1.3 },
  },
  /** The opening, in seconds from its start. */
  opening: {
    end: 29,
    shots: [
      { shot: 'sign', from: 0 }, { shot: 'door', from: 5.5 }, { shot: 'shed', from: 9 }, { shot: 'kick', from: 12 },
      { shot: 'dark', from: 14.5 }, { shot: 'radio', from: 18 }, { shot: 'load', from: 21.5 }, { shot: 'seat', from: 25 },
    ],
    /** Tove turns the 9 the right way up, and it swings back. */
    turn: 3.6, back: 4.6,
    /** Hobb's door, the ledger, the parcel that drops out of the shed, and his shoe. */
    open: 5.7, take: 8, drop: 10.7, kick: 13.1,
    /** The first window goes dark, the thieves run, the light comes back, the key turns. */
    out: 14.8, run: 15.6, light: 17.3, key: 17.45,
    /** The radio comes on, the dust sheet comes off, the shed door gives up, five parcels go into the rack. */
    radio: 18.4, sheet: 20.1, burst: 22.8, load: 26.6,
  },
  /** The twist, in seconds after the last hit on Thimble. */
  twist: {
    end: 30,
    /** Presses are ignored this long. */
    guard: 1,
    /** Seconds for the view to reach the label, and her face. */
    glide: 1.7,
    shots: [
      { shot: 'sitting', from: 0 },
      { shot: 'label', from: 4 },
      { shot: 'face', from: 13.8 },
      { shot: 'button', from: 20 },
      { shot: 'rack', from: 23.7 },
      { shot: 'clearing', from: 26 },
    ] as const,
    ink: { from: 6.2, each: 0.19 },
    stamp: 12.3,
    /** Tove's mitten comes to rest on the top parcel. */
    mitten: 24.2,
    rise: 26.2,
    /** The elves behind the hats step out, one after the other. */
    faces: 26.6,
    villagers: [{ cover: 0, side: 1, kind: 'hatstand' }, { cover: 2, side: -1, kind: 'pincher' }, { cover: 1, side: 1, kind: 'skitter' }, { cover: 0, side: -1, kind: 'wick' }, { cover: 2, side: 1, kind: 'stacker' }] as { cover: number; side: 1 | -1; kind: ElfKind }[],
    /** Where the view stands and looks, measured from Tove's eyes: right, up and backwards. */
    views: { button: { from: [-0.92, -0.76, -1.45], at: [-1.12, -0.77, -2.35] }, rack: { from: [1.68, -0.5, -1.55], at: [1.34, -0.95, -2.5] } },
  },
  /** Snow on a branch that a parcel can bring down. */
  snowLoad: {
    /** Where it hangs: this far beside the trunk, this high. */
    reach: 1.95,
    height: 3.95,
    radius: 0.55,
    /** Seconds it takes to fall. */
    fall: 0.28,
    /** Whoever is this close to where it lands gets it on his head. */
    width: 1.4,
    /** How long an elf is stuck. His ring waits. */
    stuck: 2,
    bonus: 50,
    /** Seconds until the branch is full again. */
    refill: 14,
  },
  /** Street lanterns. A hit makes one swing and light up whoever hides beside it. */
  streetLight: {
    /** Where the lamp hangs: this far along the arm, this high. */
    arm: 0.66,
    height: 2.86,
    radius: 0.45,
    /** Seconds the light swings about, and until it hangs still enough to be hit again. */
    swing: 2.4,
    rest: 6,
    /** How long an elf stands blinking in the light. His ring waits. */
    dazzle: 1.8,
    bonus: 50,
  },
  /** Conversations: letters per second, and seconds in which a press is ignored, so a last shot skips nothing. */
  talk: { letters: 42, guard: 0.35 },
  /** Odile. `gap`: seconds of silence after she speaks. `repeatTip`: rounds in which she explains the same thing. */
  radio: { gap: 4, repeatTip: 2, intro: [2.6, 8], hurry: 15 },
  /** Where opened gifts lie, as [right, ahead] of each stop: in view, low, and off the sledge's track. */
  openedMail: {
    scale: 1.5,
    height: 0.8,
    spots: [
      [[-2.6, 8.4], [2.2, 10.2]],
      [[-5.6, 10.4], [2.8, 10.4]],
      [[-3.2, 8.6], [4.2, 9.6]],
    ],
  },
  /** Stacks of crates in front of a tree, where they hide nobody who leans out beside it. */
  crates: {
    height: 1.7,
    /** Distance in front of the trunk. */
    front: 3.7,
    /** How far behind the stack an elf crouches, and how low. */
    behind: 1.4,
    crouch: -1.2,
    /** Chance that he jumps on top instead of peering over. */
    stand: 0.5,
  },
  /** Up in the branches. `out` is how far in front of the trunk he bursts through, `aside` how far off the middle. */
  treetop: {
    height: 3.6,
    out: 1.25,
    aside: 0.4,
    /** Snow sprinkles down this long before he shows. */
    warning: 0.8,
    /** Seconds to slide down after a hit. */
    slide: 0.85,
  },
  /** Lantern Row. Sizes from the middle of each building; `edge` is what an elf looks over, `load` where loose snow lies. */
  buildings: {
    cottage: { half: 1.55, deep: 1, wall: 2.65, ridge: 4.15, door: { x: -0.72 }, window: { x: 0.75, edge: 1.3 }, chimney: { x: 0.72, z: -0.1, edge: 4.1 }, load: 3 },
    stall: { half: 1.6, deep: 0.85, counter: { edge: 1.2 }, roof: 3.25, load: 3.3 },
    /** Seconds between the giggle, when the shutters open, and the elf. */
    warning: 0.55,
    cart: { half: 1.6, deep: 0.85, side: { edge: 1.45 }, heap: { y: 2.55 }, load: 2.95 },
    /** Giant pines of the Sorting Pines: a pine this much wider and taller, with hatches `front` of its middle. */
    hollow: { wide: 1.08, tall: 1.4, half: 0.58, opening: 1.2, low: { edge: 0.95, front: 2 }, high: { edge: 3.2, front: 1.7 }, load: 5 },
    /** The same pine, with a row of mailboxes instead of the low hatch. */
    post: { front: 3.3, edge: 1.42, load: 5 },
    /** The depot yard. Both are `top` high and hide an elf on a belt. */
    wall: { half: 1.6, deep: 0.9, top: 3.9, gap: { x: 0.5, wide: 1.05, edge: 1.3, tall: 1.4 }, load: 4.15 },
    /** The Clearing. Logs are stacked `rows` high, turned a little, and hide an elf from above as well. */
    logs: { radius: 0.38, long: 2.2, rows: [4, 3, 2, 1], turn: 0.25, top: 2.76 },
    /** A snowbank: `wide`, `high` and `deep` from its middle, which lies `off` towards the edge of the view. Nobody can lean out on that side.
     *  Elves look over the top at `spots`, measured the same way. `seat` is how far from it one sits with his present. */
    bank: { wide: 5, high: 2.95, deep: 2.2, off: 3.2, spots: [0.1, 1.9], seat: 4.2 },
    machine: { half: 1.6, deep: 0.9, top: 3.9, shutter: { wide: 1.3, edge: 1.2, tall: 1.4 }, load: 4.15 },
  },
  /** The eleven of wave 3.2, in a curve `radius` from the second stop: how many, between which angles. Low enough to hide nobody.
   *  The cannon would cover the gap, and they have to be counted. */
  mailboxRow: { radius: 7.6, groups: [{ count: 6, from: -0.62, to: -0.03 }, { count: 5, from: 0.23, to: 0.63 }] },
  /** Rope bridges: height at the trees, how far they sag, and how far out an elf runs. */
  bridge: { height: 3.3, sag: 0.35, half: 0.42, out: 2.75 },
  /** Conveyor belts: height, speed, how far from the middle of each cover an elf comes into view, and how likely he is to choose a cover with one, and then to take it.
   *  It runs `back` behind the middle of the covers, or it would cut through their fronts. */
  belt: { height: 2.4, half: 0.45, out: 2.3, speed: 1.4, chance: 0.6, back: 0.55 },
  /** Hobb's stamping machines. They walk `lane` behind the elves' hiding places, a second one another `behind` further, and stand `post` from the middle of a cover to corner someone.
   *  `scare`: elves this close stay hidden. `window`: seconds with the arm up. `relief`: how long a saved elf stays in view.
   *  `patience`: how long he waits for someone he cannot get at. `first` and `every`: seconds until the next one turns up. `trudge`: how fast a voided elf walks home. */
  frank: {
    lane: 0.9, behind: 1.1, post: 4.2, scare: 3.6, speed: 2.1, beat: 0.6, window: 2.6, stamp: 0.16, rest: 0.9, jammed: 2.6, relief: 2.4, patience: 1.2, first: 0.4, every: 0.8, trudge: 1.7,
    /** None turns up in the last seconds of a stop. */
    lastCall: 5,
    /** Size of the model; the heights below are what comes of it. */
    scale: 1.22,
    slot: { height: 1.36, radius: 0.56 },
    /** The stamp at the end of the raised arm counts too. */
    hand: { height: 3.45, radius: 0.45 },
    /** Half his width, and his height without the arm. */
    body: { half: 0.68, top: 2.3 },
    bonus: 100,
  },
  levels: {
    /** Chance that the next elf picks a different level from the last one. */
    change: 0.85,
    /** Chance that an elf climbs from the crates into the tree above, or back. */
    climb: 0.4,
  },
  /** The old sorting barn, on the way from the Clearing to Lantern Row. Distances `d` run along the track from the start of the ride. */
  barn: {
    wave: { name: 'Barn', title: 'The sorting barn', region: 1, pace: [1], dash: 1, crew: [0], stolen: 0, stars: [0, 0], ride: true, duration: 13.1 } as Wave,
    /** The wave it opens onto. */
    before: '2.1',
    /** Where it ends: exactly at the first stop of Lantern Row. */
    end: { x: 0, z: 6 },
    length: 39.73,
    /** [seconds, units per second] */
    speed: [[0, 4], [2, 4], [3, 2.4], [9.6, 2.4], [10.6, 6], [10.93, 6], [13.1, 0]],
    front: 11,
    back: 36.5,
    frontDoors: 1.6,
    backDoors: 9.9,
    doorTime: 0.55,
    /** Pigeonholes line the walls between these. */
    holes: [12.2, 27],
    loftFrom: [28.5, 36.3],
    /** Height of the hayloft, and of an elf's feet when he looks over a bale or a stall. */
    loft: 3.4,
    floor: 0.75,
    /** A giggle sounds this long before each elf. */
    warning: 0.6,
    /** `at`: when he starts to show, `up`: how long he stays. Never more than two at a time. */
    elves: [
      { at: 3.4, up: 1.15, place: 'bale', x: -2.7, d: 21, kind: 'pincher' },
      { at: 4.8, up: 1.1, place: 'stall', x: 3.3, d: 24.2, kind: 'pincher' },
      { at: 6.1, up: 1.1, place: 'loft', x: -2.75, d: 32, kind: 'pincher' },
      { at: 7.75, up: 0.95, place: 'bale', x: 2.9, d: 31, kind: 'pincher' },
      { at: 8, up: 1, place: 'loft', x: 2.75, d: 34.4, kind: 'pincher' },
      { at: 9.35, up: 0.95, place: 'bale', x: -2.35, d: 35.4, kind: 'pincher' },
    ] as { at: number; up: number; place: 'bale' | 'stall' | 'loft'; x: number; d: number; kind: ElfKind }[],
    raccoon: { at: 6.9, from: 3, to: -3.7, d: 30.8, height: 4.5 },
  },
  eyeHeight: 2.5,
  /** Distance behind the tree at which an elf hides. */
  hideDepth: 2.5,
  /** The sledge waits at each stop for `time`, then glides on, bending right (1) or left (-1).
   *  Trees are [right, ahead] of the sledge and listed from left to right. */
  regions: [
    {
      name: 'The Clearing',
      bend: 1,
      stops: [
        { x: 0, z: 6, yaw: 0, time: 16, trees: [[-6.6, 15], [-0.4, 17], [6.2, 14.5]] },
        { x: 15, z: 1, yaw: -1.15, time: 16, trees: [[-7, 17.5], [-2.2, 12.5], [5.6, 20]], up: 3, tilt: -0.17 },
        { x: 25.7, z: 12.65, yaw: -2.3, time: 16, trees: [[-5.8, 13.5], [0, 18], [6, 14.5]], up: -1, tilt: 0.09 },
      ],
      lanterns: [[], [], []],
      signs: [[], [], []],
      crates: [[2], [], [1]],
      // An open field, a hill to look down from, and a lane between two snowbanks.
      buildings: [null, [null, 'logs', null], ['leftBank', null, 'rightBank']],
      village: { stop: 1, at: [0.8, 54] },
    },
    {
      // Bends the other way, with trees at more different distances than in the Clearing.
      name: 'Lantern Row',
      bend: -1,
      stops: [
        { x: 0, z: 6, yaw: 0, time: 16, trees: [[-5.9, 13.5], [0.2, 17.5], [6.4, 15.5]] },
        { x: -15, z: 1, yaw: 1.15, time: 16, trees: [[-5.6, 11.5], [-0.4, 16.5], [5.2, 12]] },
        { x: -25.7, z: 12.65, yaw: 2.3, time: 16, trees: [[-6.4, 16.5], [-0.2, 13.5], [6.2, 15.5]] },
      ],
      // Behind the gaps, so an elf in the open stands against the light.
      lanterns: [[[-3.4, 21.5], [3.9, 22.5], [-7.6, 9]], [[-4.6, 20], [3.6, 20.5], [7.8, 8.5]], [[-5, 21], [4.9, 21.5], [-7.4, 8.5]]],
      // At the edge of the picture, beside or behind the outermost elf, so they hide nobody.
      signs: [[[-11.2, 16.5]], [[10.2, 15]], [[-5.75, 8.3]]],
      buildings: [['cottage', 'stall', 'cottage'], ['cottage', 'cart', 'cottage'], ['stall', 'cottage', 'cart']],
      reach: 2.8,
    },
    {
      // The elves' home, deep in the forest. Quiet, green and full of paper.
      name: 'The Sorting Pines',
      bend: 1,
      stops: [
        { x: 0, z: 6, yaw: 0, time: 16, trees: [[-6.4, 15.5], [0.4, 16.5], [6.5, 16.5]] },
        { x: 15, z: 1, yaw: -1.15, time: 16, trees: [[-6, 13.5], [0.4, 17], [6.1, 13.2]] },
        { x: 25.7, z: 12.65, yaw: -2.3, time: 16, trees: [[-6.2, 14.5], [0.3, 17], [6.4, 14]] },
      ],
      lanterns: [[], [], []],
      signs: [[], [], []],
      // No mailboxes at the second stop: eleven others stand there in 3.2, and they have to be counted.
      buildings: [['hollow', 'post', 'hollow'], ['hollow', 'hollow', 'hollow'], ['post', 'hollow', 'post']],
      bridges: [[[0, 1]], [[2, 1]], [[0, 1], [2, 1]]],
      reach: 2.8,
      labels: true,
    },
    {
      // The yard behind the depot, where eleven years of mail is piled up.
      name: 'Dead Letters',
      bend: -1,
      stops: [
        { x: 0, z: 6, yaw: 0, time: 16, trees: [[-6.4, 14.8], [0.3, 16], [6.5, 14.5]] },
        { x: -15, z: 1, yaw: 1.15, time: 16, trees: [[-6.1, 13.8], [0, 15.4], [6.1, 14.2]] },
        { x: -25.7, z: 12.65, yaw: 2.3, time: 16, trees: [[-6.5, 15.4], [-0.2, 14.5], [6.4, 15.6]] },
      ],
      lanterns: [[], [], []],
      signs: [[], [], []],
      buildings: [['wall', 'machine', 'wall'], ['machine', 'wall', 'machine'], ['wall', 'machine', 'wall']],
      belts: [[[0, 1]], [[2, 1]], [[0, 1], [1, 2]]],
      reach: 2.8,
      yard: true,
    },
  ] as Region[],
  glide: { time: 4 },
  /** The sledge pulls away at the end of a wave. */
  exit: { time: 4, right: 2.6, forward: 7, turn: -0.12 },
  /** One elf sprints across the last stop just before the sledge leaves. */
  lastDash: 2.6,
  /** Each wave adds one new thing. Lists hold one value per stop.
   *  `pace` speeds up peeks, openings and rings: 1.1 means 10% quicker. `dash` does the same for running.
   *  `crew` is how many elves are about at once. `stars` are the deliveries needed for two and three stars. */
  waves: [
    { name: '1.1', title: 'One Pincher', region: 0, pace: [0.8, 0.85, 0.9], dash: 0.9, crew: [1, 1, 1], stolen: 0.3, stars: [9, 13] },
    { name: '1.2', title: 'Two at once', region: 0, pace: [0.85, 0.9, 0.95], dash: 1, crew: [1, 2, 2], stolen: 0.4, golden: true, levels: ['ground', 'crates'], stars: [12, 17], openedMail: 'intact', note: 'Opened mail on the route. Nothing taken out.' },
    { name: '1.3', title: 'Faster dashes', region: 0, pace: [0.85, 0.85, 0.9], dash: 1.3, crew: [1, 2, 2], stolen: 0.5, golden: true, levels: ['ground', 'crates', 'tree'], stars: [14, 20], openedMail: 'labels gone', note: 'More opened mail. Only the labels are missing.' },
    { name: 'Boss', title: 'The Tall Order', region: 0, pace: [1, 1, 1], dash: 1, crew: [0, 0, 0], stolen: 0, stars: [15, 35], boss: true, duration: 90, lost: 'The inspector sent you home', note: 'The road to Lantern Row is open.' },
    { name: '2.1', title: 'Skitters', region: 1, pace: [0.85, 0.9, 0.95], dash: 1, crew: [1, 1, 2], stolen: 0.35, golden: true, skitters: 0.6, levels: ['ground', 'crates', 'tree'], stars: [10, 15], note: 'Hired a spotter. He reads blank labels.' },
    { name: '2.2', title: 'Wicks', region: 1, pace: [1, 1.05, 1.1], dash: 1, crew: [1, 2, 2], stolen: 0.35, golden: true, skitters: 0.25, wicks: 0.5, levels: ['ground', 'crates', 'tree'], stars: [11, 14], oldNames: true, note: 'Names on the old signposts. Elf names.' },
    { name: '2.3', title: 'The long way round', region: 1, pace: [0.95, 1, 1.05], dash: 1.1, crew: [2, 2, 2], stolen: 0.4, golden: true, skitters: 0.25, wicks: 0.25, levels: ['ground', 'ground', 'crates', 'tree'], stars: [12, 17], crossings: true, oldNames: true, stampTalk: true, note: 'Asked about the stamp. Radio trouble, apparently.' },
    { name: 'Boss 2', title: 'The Label Run', region: 1, pace: [1, 1, 1], dash: 1, crew: [0, 0, 0], stolen: 0, stars: [15, 35], boss: true, chase: true, duration: 90, lost: 'The labels got away', note: 'No presents aboard. Labels, sorted by name.' },
    { name: '3.1', title: 'Hatstands', region: 2, pace: [0.95, 1, 1.05], dash: 1, crew: [1, 2, 2], stolen: 0.35, golden: true, skitters: 0.2, wicks: 0.05, hatstands: 0.35, levels: ['crates', 'tree', 'tree'], stars: [11, 16], note: 'Labels on every tree. Not one elf’s name.' },
    { name: '3.2', title: 'Stackers', region: 2, pace: [0.95, 1, 1.05], dash: 1, crew: [1, 2, 2], stolen: 0.35, golden: true, skitters: 0.15, hatstands: 0.15, stackers: 0.35, levels: ['crates', 'tree', 'tree'], stars: [11, 16], mailboxes: true, note: 'Eleven mailboxes, one per year. All empty.' },
    { name: '3.3', title: 'Mixed crews', region: 2, pace: [0.95, 1, 1.05], dash: 1, crew: [2, 2, 2], stolen: 0.2, golden: true, skitters: 0.2, wicks: 0.15, hatstands: 0.2, stackers: 0.2, levels: ['ground', 'crates', 'tree'], stars: [11, 16], frightened: true, note: 'They weren’t playing. They were hiding from me.' },
    { name: 'Boss 3', title: 'Thimble', region: 2, pace: [1, 1, 1], dash: 1, crew: [0, 0, 0], stolen: 0, stars: [20, 35], boss: true, thimble: true, duration: 90, lost: 'She led you in circles', note: 'They were theirs. Every single one.' },
    { name: '4.1', title: 'Special delivery', region: 3, pace: [0.95, 1.05, 1.1], dash: 1, crew: [2, 3, 3], stolen: 0, skitters: 0.3, wicks: 0.15, levels: ['ground', 'crates', 'tree', 'tree'], stars: [16, 23], willing: true, lost: 'Three went without', note: 'Same cannon. They wave now.' },
    { name: '4.2', title: 'The Franks', region: 3, pace: [0.95, 1, 1.05], dash: 1, crew: [2, 3, 3], stolen: 0, skitters: 0.25, wicks: 0.15, levels: ['ground', 'ground', 'crates', 'tree'], stars: [14, 20], willing: true, franks: [0, 1, 1], hobb: 'recording', lost: 'Three went without', note: 'Hobb’s voice cracked. He blamed the speaker.' },
    { name: '4.3', title: 'Double shift', region: 3, pace: [0.95, 1, 1.05], dash: 1, crew: [2, 3, 3], stolen: 0, skitters: 0.2, wicks: 0.15, levels: ['ground', 'ground', 'crates', 'tree'], stars: [13, 16], willing: true, franks: [2, 2, 2], hobb: 'myself', keepsake: true, lost: 'Three went without', note: 'Button won’t let me fire the oldest one.' },
    { name: 'Boss 4', title: 'The Great Franker', region: 3, pace: [1, 1, 1], dash: 1, crew: [0, 0, 0], stolen: 0, stars: [22, 33], boss: true, franker: true, keepsake: true, duration: 80, lost: 'He voided everything', note: 'The oldest one was for him.' },
  ] as Wave[],
  /** One per region, open once its boss is beaten. The story never needs them. */
  challenges: [
    { name: 'Challenge 1', title: 'Last rack', region: 0, pace: [0.9, 0.95, 1], dash: 1.1, crew: [2, 2, 2], stolen: 0.4, levels: ['ground', 'crates', 'tree'], stars: [8, 12, 16], lost: 'The rack is empty', note: 'Counted them all. Twice.',
      challenge: { parcels: 20, who: 'Odile', line: 'Twenty parcels, Stamps. Then the rack’s empty.' } },
    { name: 'Challenge 2', title: 'Blown fuse', region: 1, pace: [0.85, 0.9, 0.95], dash: 0.9, crew: [2, 2, 2], stolen: 0, wicks: 0.55, levels: ['ground', 'crates'], stars: [7, 11, 15], noAnimals: true, lost: 'Lost in the dark', note: 'Changed the fuse. Took my time.',
      challenge: { dark: true, who: 'Odile', line: 'Fuse blew. Aim for whatever glows.' } },
    { name: 'Challenge 3', title: 'Hats off', region: 2, pace: [0.9, 1, 1.1], dash: 1, crew: [1, 1, 1], stolen: 0, delight: 2.6, stars: [8, 13, 18], noAnimals: true, lost: 'Fooled by the hats', note: 'Button was fooled every time.',
      challenge: { hats: true, who: 'Button', line: 'It’s a game now. Find the real one.' } },
    { name: 'Challenge 4', title: 'Christmas rush', region: 3, pace: [1, 1.05, 1.1], dash: 1, crew: [4, 4, 4], stolen: 0, skitters: 0.3, wicks: 0.1, levels: ['ground', 'crates', 'tree', 'tree'], respawn: 0.3, delight: 3, stars: [18, 27, 35], willing: true, noAnimals: true, lost: 'The night ran out', note: 'Ran out of night before parcels.',
      challenge: { endless: true, who: 'Odile', line: 'Everyone’s awake. Don’t stop to load.' } },
  ] as Wave[],
  /** Blown fuse: the colour of the sky, how much of the normal light is left, and the strength of a swinging lantern. */
  dark: { sky: '#0C1126', brightness: 0.24, glow: 26 },
  /** Hats off. `hats` come up at once, `apart` from each other, and the elf stays `up` at most. `pause` comes between two turns; a wrong hat costs `laugh`.
   *  The ring only shows for the last `ring` of his time, or it would give him away. */
  hatTurns: { hats: 3, apart: 2.2, up: 2.4, pause: 0.55, laugh: 3, ring: 0.4 },
};

/** The story waves, and after them the challenges. */
export const WAVES = [...CONFIG.waves, ...CONFIG.challenges];

export type ElfKind = 'pincher' | 'skitter' | 'wick' | 'hatstand' | 'stacker';
export type Random = () => number;
