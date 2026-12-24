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
    /** Share of elves who carry stolen mail. */
    stolenChance: 0.5,
    /** No new elf appears this close to the end of a stop. */
    lastCall: 3,
  },
  eyeHeight: 2.5,
  /** Distance behind the tree at which an elf hides. */
  hideDepth: 2.5,
  /** The sledge waits at each stop for `time`, then glides to the next. Trees are [right, ahead] of the sledge.
   *  `pace` speeds up the elves there: 1.25 means 25% quicker peeks, dashes, openings and rings. */
  stops: [
    { x: 0, z: 6, yaw: 0, time: 28, pace: 1, trees: [[-6.6, 15], [-0.4, 17], [6.2, 14.5]] },
    { x: 15, z: 1, yaw: -1.15, time: 28, pace: 1.25, trees: [[-5.4, 11.5], [0.7, 16], [5.8, 11]] },
  ],
  glide: { time: 4, /** Bend in the track between the stops. */ via: { x: 4, z: 1 } },
};

export type Random = () => number;
