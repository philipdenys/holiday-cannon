# More angles in the Clearing

**Status:** built. Places and heights are in the first of the `regions`, shapes in `buildings` (`logs` and `bank`), both in `src/game/config.ts`.

## What was wrong

The sledge stops three times in a wave, and all three views were built the same way: a pine on the left, one in the middle and one on the right, all 11 to 17 steps away and seen from the same height. The sledge turned between stops, but the picture hardly changed.

The later regions use nearly the same layout. They look different because cottages, hollow pines and machines take the place of the pines. The Clearing had nothing like that, and it is the first thing a player sees.

## The idea

Give each stop its own height and its own hiding places. The story bible already listed a snowbank and a woodpile for the Clearing; they had never been made.

### Stop 1: the open field (unchanged)

![Three pines side by side, seen from the sledge](../images/angles/stop-1-open-field.jpg)

This is where the player learns to shoot, and where the opening and the Tall Order take place. It stays as it was, and is now the one stop with three pines in a row.

### Stop 2: the hill

![Looking down from a hill on a woodpile with an elf on top, and small lit houses far away](../images/angles/stop-2-hill.jpg)

- **View:** the sledge stops on a rise, about twice as high as elsewhere, and Tove looks down.
- **Hiding places:** a woodpile close by, one pine further off on the left and one far away on the right.
- **Elves:** they climb over the logs, and dash across open snow where you see them coming.
- **Far away:** the lights of Lantern Row, the next region.

### Stop 3: the sunken lane

![Two large snowbanks with a pine between them, and an elf looking over the left one](../images/angles/stop-3-sunken-lane.jpg)

- **View:** the road runs low between two snowbanks, about a step lower than elsewhere.
- **Hiding places:** a long snowbank on each side and one pine in the gap.
- **Elves:** they pop up over the top of the snow, dark sky behind them. The last dash crosses the gap.

## What it changes in play

| | Before | Now |
|---|---|---|
| **Stop 1** | Look left, middle, right | The same |
| **Stop 2** | The same again | Near and far: elves differ in size, and you aim down |
| **Stop 3** | The same again | Low and wide: elves come up along an edge |

Rings, speed, number of elves and escapes stay the same. In wave 1.1 elves only lean out beside things, as before. From 1.2 they also climb over the logs and the snow.

Odile has two new hints, each once per wave: “Someone’s behind that firewood.” and “Watch the top of the snow, Stamps.”

## How it is built

- Each stop gets a height for the view. The sledge climbs or descends while it glides, and the snow under it follows.
- The woodpile and the snowbank become hiding places like the cottages in Lantern Row, with their own spots for elves to appear. That system exists.
- The crates move to places where they still hide an elf completely. From the hill you would look straight over them, so stop 2 has none.
- The owl and the snowy branches need a pine. Each stop keeps at least one, so they stay. The other animals also use the logs and the snow.
- A snowbank runs on past the edge of the view, so elves lean out on one side of it only. One who sits there with his present moves up, to leave room for the next.
- The challenge Last rack uses the same three stops, so it gets the new views too.

## What was checked

- **Hidden means hidden.** Tests check every place on the logs and the snow, from the height of each stop.
- **How hard it is.** Simulated players, 20 to 25 runs each. The goals for stars have not changed.

| Deliveries, average player | Before | Now | Goal for three stars |
|---|---|---|---|
| 1.1 | 16.5 | 16.9 | 13 |
| 1.2 | 20.6 | 20.4 | 17 |
| 1.3 | 21.0 | 19.6 | 20 |
| Last rack | 14.1 | 14.1 | 16 |

- **Motion.** The height changes slowly over the whole glide, for everybody. There is no separate version for reduced motion.
- **Upright windows.** Both stops fit.

## Left out

- **Other regions.** If this works, the same can be done there, one region at a time.
- **A camera that turns freely.** The view stays on rails.
- **New kinds of elves, weather or music.**

## Decided

1. The hill and the sunken lane.
2. The lights of Lantern Row are visible from the hill.
3. Wave 1.1 has the new stops too.
