/** Every tuning value lives here. Distances are in world units, times in seconds. */
export const CONFIG = {
  round: { duration: 60, pointsPerHit: 100, maxMultiplier: 5 },
  cannon: { magazine: 5, reload: 1.3, cooldown: 0.3, parcelSpeed: 52 },
  elf: {
    scale: 1.25,
    /** Extra reach around the elf that still counts as a hit. */
    forgiveness: 0.12,
    hidden: [0.6, 1.3],
    peek: 0.4,
    exposed: [1.0, 1.8],
    retreat: 0.28,
    dashSpeed: 6,
    dashChance: 0.45,
    /** How far he leans out from the middle of the tree. */
    peekReach: 2.3,
    /** Where he sits after a hit, clear of the tree. */
    seatReach: 2.9,
    delightTime: 5.5,
    respawnDelay: 1.1,
  },
  eye: { x: 0, y: 2.5, z: 6 },
  /** Distance behind the tree at which an elf hides. */
  hideDepth: 2.5,
  covers: [
    { x: -6.6, z: -9 },
    { x: -0.4, z: -11 },
    { x: 6.2, z: -8.5 },
  ],
};

export type Cover = { x: number; z: number };
export type Random = () => number;
