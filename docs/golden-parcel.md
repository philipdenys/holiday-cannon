# The golden parcel

**Status:** proposal. Nothing is built yet.

## The idea

Once in a wave, an elf comes out with a golden parcel. Shoot the parcel, not the elf, and for six seconds the cannon fires without reloading.

This is "nonstop shooting" from the backlog, as a reward for good aim. It builds on two things the game already has: the teal and magenta stolen parcels you can shoot out of an elf's arms, and the endless rack of the Christmas rush.

## How it plays

1. **He appears.** An elf leans out with a golden parcel. A small bell rings, and Odile calls it on the radio.
2. **You choose.** The parcel is a smaller target than the elf. Hit the parcel for the reward, or hit the elf for a normal delivery. After a delivery the golden parcel is gone.
3. **You hit it.** It sails back to the sledge, as stolen parcels do now, for the same 150 points. The rack is full at once, even in the middle of a reload.
4. **Six seconds.** Hold the button down, or keep pressing. The parcel counter shows ∞ with a golden bar that runs out.
5. **It ends.** The bell rings again, and you carry on with a full rack of five.

At best, the cannon now fires about 12 to 15 parcels in six seconds, because it has to reload. With the golden parcel that is about 19, without a pause.

## How you recognise it

Colour alone is not enough: not everyone sees gold and teal apart, and at night everything looks warmer. So it has four signs:

| Sign | Stolen parcel now | Golden parcel |
|---|---|---|
| Colour | Teal or magenta, cream ribbon | Gold, deep red ribbon |
| Shape | Flat ribbon | A large bow that sticks out on top |
| Movement | None | A glint that passes over it every second |
| Sound | None | A small bell, with a caption if captions are on |

With reduced motion the glint stays still.

## The story

The golden parcels are the depot's **Express** mail. Express goes before everything else, so Odile lets the cannon run on. Her lines stay within the eight words for radio messages:

- When he appears: "That's Express! Shoot the gold one."
- When you hit it: "Express goes first. Don't stop to load."

Like her other tips, she says the first one twice and then leaves it. Nothing here hints at the twist.

## Where it appears

| Where | Golden parcel | Why |
|---|---|---|
| 1.1 | No | You are still learning to shoot and reload |
| 1.2 to 3.3 | Once per wave | Eight waves in which elves still steal |
| 4.1 to 4.3 | No | After the twist nobody steals any more |
| Bosses | No | The fights are timed around reloading |
| Challenges | No | Last rack is about counting parcels, and the Christmas rush never reloads anyway |

It comes at the second or third stop, with at least eight seconds left there, so the reward is never lost to a glide. Only Pinchers and Skitters can carry it, because the other elves have their hands full. If he gets away with it, there is no second one in that wave, and it counts as one escape like any other.

## Rules

- **Clock:** the six seconds stand still during a talk, a pause and a glide.
- **Combo:** a miss still ends it. Spraying costs you the multiplier; aiming keeps it.
- **Accuracy:** three stars need 60% of your parcels to hit. In the six seconds, a miss does not count towards that. Otherwise the reward could cost you the third star.
- **Settings:** holding the mouse button works during the six seconds for everyone, even with that setting off, as in the Christmas rush.
- **Phone:** the phone now only sends single taps, so holding does nothing there. I would make it report when your finger lifts too, so that holding works in the six seconds. The Christmas rush on the phone gains from this as well.

## Performance

The backlog asks that nonstop shooting does not slow the game down. The cannon keeps the pace of the Christmas rush: one parcel every 0.32 seconds while you hold, and never faster than one every 0.3 seconds, however fast you press. That wave does this for its full length with four elves in view; here it is six seconds with one or two. I will still measure it in the browser.

## How it is built

- **`config.ts`:** one `golden` block with the duration, the pace and the time that must be left at the stop, plus a `golden` switch per wave.
- **`Round.ts`:** the seconds left, no parcel spent while they run, and misses kept out of the accuracy.
- **`Game.ts`:** picks the elf, starts the reward and lets the button be held. The endless rack of the Christmas rush uses the same path.
- **`ElfView.ts`:** the golden parcel, next to the stolen one.
- **`phone/main.ts`, `PhoneInput.ts`:** holding the button on the phone.
- **`HUD.ts`, `Sound.ts`, `Radio.ts`:** the bar, the bell and Odile's two lines.
- **Tests:** one per wave at most, never in the waves without it, the clock standing still, a full rack afterwards, and the accuracy rule.
- **`?golden`:** an address to see it straight away in wave 1.2, which saves nothing.

## Risks

- **Three stars may become too easy.** More parcels means more deliveries. I cannot say how many: with one or two elves in view, the elves are the limit more than the cannon. I will play the eight waves with the simulated players, with and without the reward, and show you the numbers before changing a star goal.
- **It may feel small for the same reason.** If six seconds pass with nobody to shoot at, the reward is wasted. If the check shows this, the next elves come out faster while it runs.
- **The parcel may be too hard to hit on the phone.** Its target can be made a little larger than that of a stolen parcel. Only a test on a real phone will tell.

## Left out

- Bombs, the other power-up in the backlog. A parcel that bursts into many can use the same golden-parcel moment later.
- Saving the reward for later. It would need an extra button, also on the phone.
- More than one reward per wave.

## To decide

| Question | My advice |
|---|---|
| How long does it last? | Six seconds. Long enough for two or three elves, short enough to stay special |
| Always once per wave, or by chance? | Always once. Then every try at three stars has the same chance |
| Do misses count for accuracy? | No, but they do end the combo |
| Make holding work on the phone? | Yes. Without it, phone players have to tap about nineteen times in six seconds |
| Also in region 4? | No. It keeps the story right, and the Christmas rush already covers it |
