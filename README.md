# Holiday Cannon

A first-person target shooter in Three.js. Story and style live in the [story bible](<docs/Holiday Cannon Return to Sender – story bible.md>), scope in the [game plan](docs/holiday-cannon-game-plan.md).

## Run it

```sh
npm install
npm run dev
```

Open the address it prints. `npm test` runs the rule tests, `npm run build` type-checks and builds.

**Controls:** mouse to aim, click to fire, `R` reload, `P` or `Esc` pause, `M` mute. In a conversation, click for the next line, aim and click to pick a reply (or press `1` or `2`), and press `P`, `Esc` or **Skip** to end it.

### Settings

**Settings** is on the start page and the pause page. The browser remembers what you choose, also on a visit with `?wave=` or `?talk=`.

| Setting | What it does |
|---|---|
| Difficulty | Gentle: rings close 1.5 times slower, parcels reach further, five escapes instead of three, and 35% more time for a boss. Tough: rings close faster, aim must be better, and bosses get 15% less time. Stars ask the same at every level. Counts from the next wave you start |
| Game speed | 100%, 85% or 70% while you play |
| Hold to fire | Keep the mouse button, or your finger on the phone, down for a parcel every half second |
| Less motion | No swaying camera, and scenes cut instead of gliding. Follows the computer's own setting unless you switch it on |
| Text size | Normal or large |
| Outlines | Thicker lines around elves, so they stand out without relying on colour |
| Sound captions | Giggles, gasps and footsteps in words, on the side they come from. They also work with the sound off |
| Volume | Off, half or full. `M` switches between off and the last one |

The choices are in `src/game/Settings.ts`, the numbers behind them in `difficulty`, `speed` and `volume` in `src/game/config.ts`.

### Aim with an iPhone

```sh
npm run dev:phone
```

1. Put the iPhone on the same Wi-Fi as the computer and open the `localhost` address.
2. Click **Use your iPhone** and scan the code. Safari warns that the connection is not private, because the computer made its own certificate: choose Show Details, then visit this website.
3. Press Start, allow motion, point the top of the phone at the middle of the screen and tap.

Tap to fire, or keep your finger down wherever holding the button works. Reload, Centre and Pause are at the bottom; Centre puts the aim back in the middle when it has drifted. In a conversation, tap for the next line or the reply you aim at; Pause skips the rest. On a page such as the results, tapping presses the highlighted button. The mouse keeps working. How far you have to turn is set by `phone` in `src/game/config.ts`.

While this runs, other devices on your Wi-Fi can load the game's files from port 5174. Plain `npm run dev` opens nothing to the network.

## Where things are

- `src/game/config.ts`: every tuning value (timings, speeds, tree positions, waves)
- `src/game/`: rules, without any rendering in `Round.ts`, `ElfBrain.ts`, `BossBrain.ts`, `FrankerBrain.ts`, `RunBrain.ts`, `CritterBrain.ts`, `OwlBrain.ts`, `Laugh.ts`, `SnowLoad.ts`, `StreetLight.ts`, `GoldenPlan.ts`, `Radio.ts`, `Conversation.ts`, `Twist.ts`, `Ending.ts`, `Settings.ts`, `Skins.ts`, `HatTurns.ts` and `route.ts`
- `src/game/conversations.ts`: every conversation, as data. The script is [docs/conversations.md](docs/conversations.md), and a test checks that every line in the game is in it
- `src/ui/`: score labels, pages, sound captions, postmark ring, the conversation box and its portraits
- `src/assets/portraits/`: the portraits, cut from the drawn sheets in `images/` by `tools/cut-portraits.sh` (macOS only). The prompts behind the sheets are in [docs/portrait-prompts.md](docs/portrait-prompts.md)
- `src/entities/`: elves, boss, animals, Button, cannon, trees, lanterns and effects
- `src/scene/`: palette, lighting, forest and the elf outline
- `src/systems/`: input, shooting and sound
- `src/phone/`, `phone.html` and `vite/phoneRelay.ts`: the phone controller and its connection to the game

## Status

Region 1 has its three waves: 1.1 One Pincher, 1.2 Two at once and 1.3 Faster dashes. Each is 60 seconds with three stops, two glides and a last dash. Finishing a wave opens the next, and the browser remembers your best stars and score. A raccoon and a hare cross the stops as distractions; from wave 1.2 an owl and a badger join them. If you lose, an elf comes to laugh at you before the results; a press sends you on.

The three stops of the Clearing differ in height and cover: an open field with pines, a hill where you look down on a pile of firewood, with the lights of Lantern Row far away, and a lane between two snowbanks. See [clearing-angles.md](docs/clearing-angles.md).

Elves show themselves at three heights. In 1.1 they stay on the ground. From 1.2 they also pop up over crates, firewood and snowbanks, or jump on top, and in 1.3 they burst out of the branches as well, a moment after snow sprinkles down. The next elf usually picks a different height from the last. One who is hit up in a tree slides down and opens his parcel in the snow.

From 1.2 to 3.3, one elf per wave carries a golden parcel, at the second or third stop. Shoot the parcel, not the elf, and for six seconds nothing has to be loaded: hold the button to keep firing. One more elf comes out meanwhile, the postmark rings stand still, and misses do not count for the accuracy. Add `?golden` to the address to see it at once in 1.2, without saving. See [golden-parcel.md](docs/golden-parcel.md).

Every cover tree has one branch heavy with snow. Shoot it and the snow buries whoever leans out below for two seconds, with his ring paused; an elf hiding behind that tree comes to look.

Odile, the depot mechanic, talks to you over the radio. She explains something the first two times it matters, then leaves it, and calls out when the cannon is empty. Her lines are in `src/game/Radio.ts`.

Before the first wave 1.1 comes a 29-second opening scene: how Tove got the job, and why the cannon fires parcels. Any press skips it. After that, “Opening” on the start page shows it again, and `?talk=opening` always does.

Conversations break up the shooting. Every wave and boss after 1.1 has one: before the bosses it comes first, in the other waves it starts when the sledge reaches a stop. The clock, combo and parcels wait, and the view and the cannon stand still. Two drawn portraits face each other, and in six talks you choose Tove's reply, which changes the next line but not the story. The browser remembers which talks you have heard, so replaying a wave skips them. Add `?talk=` and a name to the address to open one, for example `?talk=spotter`; the names are in the script, and nothing is saved. The last hit on Thimble leads into a 30-second scene without portraits; it plays after the first win, any press skips it, and `?talk=twist` opens it without the fight.

The scenery tells the story too: opened gifts lie along the route in 1.2 with the toys still inside, in 1.3 their labels are torn off, and the boss's pockets turn out to be full of them.

After 1.3 comes the first boss, the Tall Order: three elves in one coat, 90 seconds on the clock and no escape limit. Hit whichever elf sticks out; three parcels shake one loose. To go straight to it, add `?boss` to the address. That opens every wave for the visit and saves nothing.

The road from the Clearing to Lantern Row runs through the old sorting barn: a 13-second ride in which elves pop up over bales of hay, out of a stall and from the hayloft, each announced by a giggle. Nothing can be lost in there. Points and combo carry over into 2.1, which starts the moment the sledge rolls out of the far doors. The barn stands behind the first stop of Lantern Row, so nothing is loaded or cut in between. Add `?barn` to the address to go straight there.

Region 2, Lantern Row, has three waves and a boss. Beating the boss opens 2.1 Skitters: small elves in blue bobble hats who dash twice in a row, and are easiest to hit when they stop between dashes to breathe. Button now rides along as spotter and points to the side where an elf is about to appear. Add `?wave=2.1` to the address to go straight there; like `?boss`, it saves nothing.

In Lantern Row elves hide in and behind empty cottages, closed market stalls and an old mail cart instead of pines. They look out of windows and doors, over the counter or the side of the cart, and climb onto awnings, mail sacks and chimneys. Doors and shutters swing open half a second before someone appears, and snow trickles down before one shows up high. Every building blocks parcels, as trees do. Shapes and sizes are in `buildings` in `src/game/config.ts`.

Wave 2.2 brings Wicks: slow elves in wide lilac hats who hide for a long time, but whose lantern glows behind their hiding place and flares up before they look out. The street lanterns can be shot too. One that is hit swings its light behind the buildings beside it, and an elf hiding there stumbles out and stands blinking. The old signposts can be read here for the first time.

In wave 2.3 elves run the whole row of buildings and stop halfway across one of the gaps, in either one. In its conversation Tove asks about the red stamp on the blank parcels; Odile changes the subject and then says little for a while.

After 2.3 comes the second boss, the Label Run: Captain Brindle's long sledge races yours downhill while rows of trees rush by in between. Two of her crew pop up in a fixed order, then all four in a changing one, and at the end she steers alone and can only be caught between the trees. Add `?boss=2` to the address to go straight there.

Region 3, the Sorting Pines, has begun: the elves' forest, under a green aurora, with a stolen label on every branch. Wave 3.1 brings Hatstands in puffy orange caps. A Hatstand pushes a second hat out on a stick first, then looks out on the other side with a stifled snort. The hat on the stick has a snowball face, never blinks and gets no ring; shooting it wastes the parcel and your combo. Add `?wave=3.1` to the address to go straight there.

The Sorting Pines has cover of its own: giant hollow pines with a low and a high hatch that flap open just before someone appears, rows of empty mailboxes in front of some pines, and rope bridges that elves run out onto. Parcels fly between the ropes, but not through the planks. Hatstands stay on the ground, since they need both sides of a tree; almost everyone else goes up.

Wave 3.2 brings Stackers in flat yellow caps, each with a tower of stolen parcels on his head. A Stacker always crosses the whole row, slowly, and his tower sways and creaks before every move. Any hit, on him or the tower, brings it all down for a bonus. Eleven empty mailboxes stand at the second stop, one for every year without mail. Add `?wave=3.2` to the address to go straight there.

Wave 3.3 mixes all five crews, and none of them is playing any more. They gasp instead of giggling, tremble instead of pulling faces, and duck when a parcel lands close by. Near the end Thimble calls out from the dark. Add `?wave=3.3` to the address to go straight there.

After 3.3 comes the third boss, Thimble, who leads the raids. She peeks fast, never taunts, and shakes her tree so that falling labels hide which side she leaves from. Then her village holds up hats on sticks to draw your parcels: only the one with the patches and a face under it is hers. At the end she steps into the open, stands still, and the clock stops. The last parcel is up to you. Add `?boss=3` to the address to go straight there.

Region 4, Dead Letters, has begun: the depot yard under a red dawn. In wave 4.1 the elves want to be hit. They wave, hold up a sign with their name and call out, and wear the scarf, earmuffs or mittens you send them. There are up to three at once, so follow the ring: whoever waits too long walks off without his mail, and three of those end the wave. Add `?wave=4.1` to the address to go straight there.

The yard has walls of stamped parcels with a gap to look through, sorting machines with a shutter that rolls up, and conveyor belts between them. An elf on a belt stands still but keeps moving, so aim ahead of him. The belts are set per stop in `belts` in `src/game/config.ts`.

Wave 4.2 brings the Franks, Hobb's stamping machines. From the second stop on, one of them marches along behind the walls, clunk-clunk, and elves nearby duck out of sight. He corners one, raises his arm and stamps when the ring runs out, which counts as an elf who went without. Hit the elf before the Frank gets there, or wait for the arm and shoot a parcel into the open slot. His rules are in `src/game/FrankBrain.ts`, his numbers in `frank` in `src/game/config.ts`. Add `?wave=4.2` to the address to go straight there.

Wave 4.3 has two Franks at work from the start, one from each end. Button keeps the oldest parcel beside him on the sledge, the one with the double bow. Add `?wave=4.3` to the address to go straight there.

After 4.3 comes the last boss, the Great Franker: Hobb has locked himself in a sorting machine three storeys high. When its stamp arms have fallen, a hatch opens behind them; jam all eight. Halfway, Franks queue up in front, several hatches rattle, and an elf points out the real one. For the last shot there is one parcel, and Button fetches it back if you miss. Add `?boss=4` to the address to go straight there.

The last hit leads into the ending. A 26-second scene in Hobb's window plays after the first win. Then the results page offers “Morning”: dawn at the depot, the title card and a look at a map. “Morning” is there after every win. A press ends each scene and moves on to the next. `?talk=mittens`, `?talk=morning` and `?talk=map` open them without the fight.

Each region has one optional challenge, open once its boss is beaten: Last rack (twenty parcels, no reload), Blown fuse (the lights are out), Hats off (three hats, one elf) and Christmas rush (no reload needed, and holding the button keeps firing). They have their own stars, saved apart from the story. Nobody counts escapes. Add `?challenge=1` to `?challenge=4` to the address to go straight to one; that saves nothing. The design is in [docs/challenge-waves.md](docs/challenge-waves.md).

Winning a challenge, with any number of stars, gives the cannon a new skin: Sunday best, Night shift, Knitted cosy or Thank-you notes. Put it on from the results page, or choose later with **Workshop** on the start page. Skins change only how the cannon looks, and the opening and the ending show it without one. With `?challenge=1` in the address you can try all four, without saving. The design is in [docs/cannon-skins.md](docs/cannon-skins.md).

Left out of V2 for now: carol singers and snowmen, since the raccoon and hare already play their part. Every sound is made in the browser by `src/systems/Sound.ts`; run the dev server and open `/sounds.html` to hear them one by one.
