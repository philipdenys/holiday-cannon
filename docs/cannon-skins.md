# Cannon skins: proposal

**Status:** waiting for approval. Nothing is built yet.

Four new outfits for Auntie, the cannon. Each one is the reward for winning a challenge, whatever the number of stars. They change how she looks and nothing else: aim, speed, parcels and sounds stay the same.

## The four

Together with her normal look, the player can choose from five.

| Skin | Won with | What you see | Who made it |
|---|---|---|---|
| **Sunday best** | Last rack | Barrel painted postal navy, polished brass bands and a cream number 9 | Odile, from the depot’s paint cupboard |
| **Night shift** | Blown fuse | Dark iron barrel, with a small lantern that swings at every shot | Odile, after the fuse blew |
| **Knitted cosy** | Hats off | Knitted stripes in orange, blue, lilac and yellow, and a bobble cap on the knob at the back | Thimble’s village |
| **Thank-you notes** | Christmas rush | Her own wood again, covered in cream labels with the elves’ names, tied on with string | Everybody |

The order tells a small story: first the depot dresses her up, and then the elves do.

When a skin is won, Odile says one line on the results page:

| Skin | Odile |
|---|---|
| Sunday best | Found her good paint. Hold still, Auntie. |
| Night shift | Hung a light on her. Just in case. |
| Knitted cosy | They knitted her a cosy. She likes it. |
| Thank-you notes | Everyone wrote to her. She’s gone quiet. |

## Choosing one

- **On the results page:** the first time you win a challenge, it shows the new skin’s name and a button, **Put it on**. Nothing changes until you press it.
- **In the workshop:** a **Workshop** button on the start page, beside Settings. The page is narrow and stands on the left, so you see the real cannon next to it change as you choose.
- **Locked skins** show how to get them: “Win Last rack”.
- **Remembered:** the browser keeps your choice. A challenge you have already won counts at once.
- **Preview:** `?challenge=` opens all four in the workshop for that visit and saves nothing.

## Rules

- **The red bow stays on every skin.** It is how you recognise her, and red is kept for hats, stamps and that bow.
- **No teal or magenta** beyond the faded band she has now. Those colours mean stolen mail.
- **Same shape and size** where it matters: the muzzle, the handles and the parcels in the rack. Nothing sticks out into the view of the elves.
- **The lantern of Night shift gives no real light**, so it is no advantage in Blown fuse.
- **Story scenes** show her normal look, since the opening and the ending were staged with it.
- **Parcels stay plain brown.** A skin for them would work against the story, where the point is that they are blank.

## How it will be built

- The barrel becomes a part that can be swapped. The mittens, the rack and the way she moves stay as they are.
- All five are made once while the start page loads, so changing never makes the game stutter.
- Tests check that a skin opens with the right challenge, that the choice is remembered, and that damaged storage gives the normal look.
- In the browser I check every skin in all four regions and in the dark, with large text and in a small window.

## Left out

- **Skins for three stars:** you decided that one star is enough.
- **Outfits for Tove or Button:** Button is always in view, so this could be a nice extra later.
- **Different sounds per skin:** the hiccup and the breath tell you how full she is, so they stay the same.

## To decide

1. **These four looks and Odile’s four lines?** Each can change without touching the rest.
2. **Is the workshop right as a page of its own?** My advice: yes. It could also be a row on the Settings page, which is less work, but then the page covers the cannon while you choose.
