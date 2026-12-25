# Challenge waves: proposal

**Status:** waiting for approval. Nothing is built yet.

Four optional waves of 60 seconds, one per region. Each changes one rule of the game and nothing else, so it plays differently from the story waves without anything new to learn first. They have their own stars, and the story never needs them.

## The four

| | 1. Last rack | 2. Blown fuse | 3. Hats off | 4. Christmas rush |
|---|---|---|---|---|
| **Region** | The Clearing | Lantern Row | The Sorting Pines | Dead Letters |
| **The one rule** | Twenty parcels, and no reload | The lights are out | Only one hat in three has an elf under it | No reload at all, and four elves at once |
| **What it asks** | Take your time over each shot | Look for light, listen for giggles | Look before you fire | Keep going |
| **Said at the start** | **Odile:** Twenty parcels, Stamps. Then the rack’s empty. | **Odile:** Fuse blew. Aim for whatever glows. | **Button:** It’s a game now. Find the real one. | **Odile:** Everyone’s awake. Don’t stop to load. |
| **Deliveries for 1, 2 and 3 stars** | 8, 12, 16 | 5, 9, 13 | 6, 10, 14 | 15, 25, 32 |

**1. Last rack.** A counter shows what is left of the twenty. A branch full of snow or a stolen parcel also costs one, so every trick shot is a choice. The wave ends early when the last parcel has landed.

**2. Blown fuse.** The village is dark blue on black. Wicks glow behind their hiding place, and everyone in view keeps the light outline. The street lanterns still work for a moment when you hit one: it swings and lights up the buildings beside it. This is the wave that looks least like the others.

**3. Hats off.** At every turn three hats come up in three places. Two are on sticks, with a snowball face that never blinks. A wrong one costs three seconds and your combo. Thimble’s village did this to protect her; now they do it for fun, because you have met them.

**4. Christmas rush.** Everyone waves and calls. Holding the mouse button keeps firing, for every player here. This is “nonstop shooting” from the backlog, in the one place where it fits the story: elves who all want their mail.

## Rules for all four

- **Opening one:** beat the boss of that region. The first two come before the twist, so nothing in them gives it away. The last two come after it, and the elves in them are playing along.
- **Losing:** nobody counts escapes. You win with one star or more, and otherwise you can try again at once.
- **Talks:** none. One spoken line at the start, and then you play.
- **Settings:** difficulty, speed, captions and the rest work as everywhere else.
- **Start page:** a row of four buttons under the regions, with stars, or “Locked”.
- **Preview:** `?challenge=1` to `?challenge=4` opens one directly and saves nothing.

## What they lead to

Each challenge won gives one cannon skin, whatever the number of stars. That gives the skins (the next item on the list) something to be a reward for. Two or three stars are for the player’s own pride. The skins get a proposal of their own.

## How it will be built

- The challenges get a list and a saved result of their own, apart from the story waves. Your stars and scores so far stay as they are.
- Most of it exists already: the sledge route, all elf types, the hats on sticks, the lanterns and the results page. New are the darkness in number 2 and the turns of three hats in number 3.
- **Order:** 1, 4, 3, 2. The simple ones first, the dark one last.
- **Performance:** number 4 is the busiest moment in the game. The pace of the cannon stays limited, and I measure it before it counts as finished.
- The star numbers are estimates. I check with a scripted player that three stars can be reached; you decide whether they feel right.

## Risks

- **Too dark.** Number 2 has to stay playable on a dim screen, and for someone who cannot see small differences in brightness. The outline stays, and I check it with outlines on Strong as well.
- **Unfair hats.** The real elf must be recognisable every time: he blinks, moves and gets the postmark ring.

## Left out

- **Eleven hits in a row:** the combo already rewards that.
- **Endless mode:** a good fit for later, but it needs waves that keep getting harder and a new kind of score.
- **Bombs:** they still need a form in which nobody gets hurt.

## To decide

1. **Are these the right four?** Each can be dropped or swapped without touching the others.
2. **One skin per challenge won?** My advice: yes. The other way is to ask for three stars, which puts the skins out of reach for many players.
