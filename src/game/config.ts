/** Every tuning value lives here. Distances are in world units, times in seconds. */
export const CONFIG = {
  round: { duration: 60, pointsPerHit: 100, recoveryBonus: 150, maxMultiplier: 5, maxEscapes: 3 },
  cannon: { magazine: 5, reload: 1.3, cooldown: 0.3, parcelSpeed: 52 },
  elf: {
    scale: 1.25,
    /** Extra reach around the elf that still counts as a hit. */
    forgiveness: 0.12,
    hidden: [0.6, 1.3],
    peek: 0.35,
    exposed: [0.7, 1.2],
    retreat: 0.28,
    dashSpeed: 7,
    dashChance: 0.55,
    /** How far he leans out from the middle of the tree. */
    peekReach: 2.3,
    /** Where he sits after a hit, clear of the tree. */
    seatReach: 2.9,
    delightTime: 5.5,
    respawnDelay: 1.1,
    /** Seconds an elf can be in view before his postmark ring stamps shut. Pauses while he hides. */
    ringTime: 3.6,
    escapeSpeed: 9,
    /** No new elf appears this close to the end of a stop. */
    lastCall: 2.6,
  },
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
    fleeSpeed: 6.5,
    /** How long a raccoon stays behind a tree, ready to chase out an elf. */
    lurk: 2.5,
    /** Seconds the elf's ring loses when a raccoon gets a parcel. */
    ringPenalty: 1,
    /** The penalty alone never closes the ring: it leaves at least this much. */
    ringFloor: 0.4,
  },
  eyeHeight: 2.5,
  /** Distance behind the tree at which an elf hides. */
  hideDepth: 2.5,
  /** The sledge waits at each stop for `time`, then glides on. Trees are [right, ahead] of the sledge. */
  stops: [
    { x: 0, z: 6, yaw: 0, time: 16, trees: [[-6.6, 15], [-0.4, 17], [6.2, 14.5]] },
    { x: 15, z: 1, yaw: -1.15, time: 16, trees: [[-5.4, 11.5], [0.7, 16], [5.8, 11]] },
    { x: 25.7, z: 12.65, yaw: -2.3, time: 16, trees: [[-6.4, 14], [0, 15.5], [6.2, 14]] },
  ],
  glide: { time: 4 },
  /** The sledge pulls away at the end of a wave. */
  exit: { time: 4, right: 2.6, forward: 7, turn: -0.12 },
  /** One elf sprints across the last stop just before the sledge leaves. */
  lastDash: 2.6,
  /** Each wave adds one new thing. Lists hold one value per stop.
   *  `pace` speeds up peeks, openings and rings: 1.1 means 10% quicker. `dash` does the same for running.
   *  `crew` is how many elves are about at once. `stars` are the deliveries needed for two and three stars. */
  waves: [
    { name: '1.1', title: 'One Pincher', pace: [0.8, 0.85, 0.9], dash: 0.9, crew: [1, 1, 1], stolen: 0.3, stars: [9, 13] },
    { name: '1.2', title: 'Two at once', pace: [0.85, 0.9, 0.95], dash: 1, crew: [1, 2, 2], stolen: 0.4, stars: [12, 17] },
    { name: '1.3', title: 'Faster dashes', pace: [0.85, 0.85, 0.9], dash: 1.3, crew: [1, 2, 2], stolen: 0.5, stars: [14, 20] },
  ],
};

export type Wave = (typeof CONFIG.waves)[number];
export type Random = () => number;
