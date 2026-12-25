# Conversations

The talks that interrupt the shooting. The game says exactly these lines: they live in `src/game/conversations.ts`, and a test compares the two. Change a line in both places.

**Limits:** three to six lines per talk, fourteen words per line. The word in brackets is the expression: *neutral*, *happy* or *puzzled*. What each expression looks like differs per character: Odile's *puzzled* is guilty, Thimble's *happy* is a taunt.

**Status:** all twelve are in the game. Add `?talk=<name>` to the address to open one: `one-night`, `thieves`, `duck`, `inspector`, `spotter`, `whose-road`, `old-ink`, `ship`, `labels`, `mailboxes`, `real-way`, `whole-entry`. Number thirteen, the twist, is a draft and is not in the game yet.

## 1. One night, one route

Before wave 1.1 · intro story · *Tove takes the job, the mail is stolen, the cannon needs loading.*

- **Hobb** (neutral): One night. One route. Ignore the shed.
- **Tove** (neutral): What’s in the shed?
- **Hobb** (puzzled): Nothing with an address.

*The lights go out. Giggling, doors, silence. Odile takes Hobb's place on screen.*

- **Odile** (neutral): That giggling was tonight’s mail, leaving. Take the cannon.
- **Tove** (puzzled): And fire what?
- **Odile** (happy): Whatever’s in the shed. She holds five. Be polite to her.

## 2. The worst thieves

Wave 1.2, stop 2 · *Clue: the parcels are opened, but nothing is taken.*

- **Tove** (puzzled): Opened parcels. The toys are still inside.
- **Odile** (neutral): Who steals a present and leaves the present?
- **Tove** (neutral): Someone in a hurry.
- **Odile** (happy): Then they’re the worst thieves I ever met. Eyes up, Stamps.

## 3. The duck

Wave 1.3, stop 2 · *Clue: only the labels are missing.*

- **Tove** (neutral): More opened mail. Every label’s been torn off.
- **Odile** (neutral): Only the labels? Not the toys?
- **Tove** (puzzled): Toys are fine. There’s a rubber duck here.
- **Odile** (happy): Leave the duck, Stamps.
- **Tove** (neutral): It’s looking at me.

## 4. This snow is closed

Before Boss 1, the Tall Order · **reply choice** · *A joke: a very bad bluff.*

- **Inspector** (neutral): Halt! Inspector of Snow. This snow is closed.
  - Tove: **Your coat is blinking.** → **Inspector** (puzzled): That is a very modern button.
  - Tove: **Show me your papers.** → **Inspector** (puzzled): Papers! We have those. I. I have those.
- **Inspector** (happy): So, all in order. Kindly go home.
- **Tove** (neutral): I have a route to finish.

## 5. The spotter

Wave 2.1, stop 2 · **reply choice** · *Button joins.*

- **Button** (happy): I’m your spotter now. I brought a scarf.
  - Tove: **I work alone.** → **Button** (happy): Me too. We can do it together.
  - Tove: **Can you spot?** → **Button** (happy): I spotted you, didn’t I?
- **Button** (puzzled): This label’s blank, by the way. I checked twice.
- **Tove** (neutral): Hold on to something.

## 6. Whose road

Wave 2.2, stop 2 · *First meeting with Thimble, calling from the dark. Clue: the signposts.*

- **Thimble** (neutral): So you’re the courier who fires parcels at people.
- **Tove** (neutral): They seem to like it.
- **Thimble** (happy): Nice sledge. Did they tell you whose road this was?
- **Tove** (neutral): The depot’s.
- **Thimble** (neutral): Then read the signposts, courier. Slowly.

## 7. Old ink

Wave 2.3, stop 2 · *Clue: Odile knows something about the stamp.*

- **Tove** (puzzled): Odile. Every blank parcel has the same red stamp.
- **Odile** (puzzled): Does it.
- **Tove** (neutral): Too faded to read. You’d know it.
- **Odile** (puzzled): Old ink. Watch the road.
- **Tove** (neutral): That’s not an answer.
- **Odile** (neutral): No. It’s a road. Watch it.

## 8. It is a ship

Before Boss 2, the Label Run · **reply choice** · *Naval pomp, with a small hint about the cargo.*

- **Brindle** (neutral): Courier to starboard! State your business!
  - Tove: **Stopping you.** → **Brindle** (happy): Honest! I like that. Full speed ahead!
  - Tove: **Nice sledge.** → **Brindle** (puzzled): Sledge? It is a ship. It simply hasn’t met water.
- **Tove** (puzzled): What are you carrying?
- **Brindle** (neutral): Nothing your depot would ever miss.

## 9. Forty-one labels

Wave 3.1, stop 2 · *Clue: no label here carries the name of an elf.*

- **Button** (puzzled): I’ve read forty-one labels. None of them says Button.
- **Tove** (neutral): Any elves at all?
- **Button** (neutral): No. Thimble says you have to check every single one.
- **Tove** (puzzled): And if there isn’t one?
- **Button** (happy): Then you haven’t checked them all.

## 10. Eleven mailboxes

Wave 3.2, stop 3 · *Clue: nobody writes to the elves. The quietest talk, and the last one before the mood turns.*

- **Tove** (neutral): Eleven mailboxes back there. All empty.
- **Button** (neutral): We put up a new one every year.
- **Tove** (puzzled): Why a new one?
- **Button** (happy): In case the old ones were broken.
- **Tove** (neutral): Were they?
- **Button** (puzzled): No. They open fine.

## 11. The real way

Wave 3.3, stop 2 · *The mood turns: the elves are afraid of Tove. No joke until the last line.*

- **Tove** (neutral): Nobody’s giggling.
- **Button** (puzzled): They’re hiding. The real way, not the fun way.
- **Tove** (neutral): From what?
- **Button** (neutral): You’re wearing the depot’s coat.
- **Tove** (puzzled): You’re not scared of me.
- **Button** (happy): I was first. You gave me a scarf.

Later in the wave, at stop 3, Thimble calls one short line from the dark: “Haven’t you people taken enough?”

## 12. The whole entry

Before Boss 3, Thimble · **reply choice** · *She has looked Tove up, and is not impressed. Not a joke: two stubborn people who both mean it.*

- **Thimble** (neutral): “Night Courier, Outer Route. Temporary.” That’s the whole entry.
  - Tove: **You looked me up?** → **Thimble** (neutral): I look everyone up. It’s what a register is for.
  - Tove: **Your crews are scared of me.** → **Thimble** (happy): They’re scared of the coat. I’m not.
- **Thimble** (neutral): There’s a village behind me. Turn the sledge around.
- **Tove** (neutral): I have a parcel to deliver.
- **Thimble** (puzzled): Then be sure of the address.

Short lines during the fight:

| When | Who | Line |
|---|---|---|
| She looks you up | Thimble | That’s far enough, courier. |
| First shower of labels | Odile | Paper everywhere. Watch both sides. |
| First hit | Thimble | I’m not opening that. |
| Phase 2 begins | Thimble | Stay inside, all of you! |
| The hats go up | Button | Those are my friends’ hats. |
| A hat is hit | Somebody | Worth it! |
| Phase 3 begins | Thimble | Enough. Hats down, everyone. |
| She stands still | Odile | Clock’s stopped, Stamps. Your call. |
| You wait 7 seconds | Thimble | Well? I’m standing still. |
| You wait 15 seconds | Button | She’s not running, Tove. |
| You miss her there | Thimble | Again. Properly, courier. |
| The last hit | *nobody* | *silence* |

## 13. That’s my name (draft, not in the game)

After the last hit on Thimble · **a scene, not a talk**: no portraits, no text box, no replies · *The twist. Every parcel in the shed belonged to the elves.*

About 28 seconds. It starts from the moment that is in the game now: she sits in the snow and turns the parcel over. Nobody explains anything. The label does it.

| Seconds | We see | We hear |
|---|---|---|
| 0–4 | Thimble sits down beside the dead mailbox and turns the parcel over, looking for a label that says something. Score and clock are gone. | Wind, and paper moving in the trees |
| 4–6 | The view glides in until her mittens and the label fill the screen. The label is blank. | The wind drops |
| 6–12 | Ink rises out of the paper, one letter at a time: *Thimble* / *Third Pine* / *Sorting Pines*. | One soft pen scratch per letter |
| 12–14 | The faded red stamp beside it sharpens, until it can be read for the first time: **NO SUCH ADDRESS**. | One dull thud, like a stamp |
| 14–18 | Her face. She does not smile. | **Thimble:** That’s my name. |
| | She tilts the label to the light. | **Thimble:** Posted eleven years ago. |
| 18–22 | Button, on the sledge. He looks at the parcels behind him, then down at his own scarf, and holds the end of it. | **Button:** Is there one for... |
| 22–25 | What he saw: the rack, full of brown parcels with blank labels. One of Tove’s mittens comes to rest on the top one. | Nothing |
| 25–28 | Back to the clearing. Thimble stands up, the parcel under her arm, still closed. Behind her, faces appear under the hats at the pines. | **Tove:** Get in. We’re behind schedule. |

Then the ledger opens. Its note changes from “She stopped running. I fired anyway.” to **“They were theirs. Every single one.”**

**Rules**

- A click, tap, `Esc` or the **Skip** button goes straight to the ledger. Presses in the first second do nothing, so the last shot never skips it.
- It plays after the first win. After that the short ending of today returns. `?talk=twist` always plays it.
- With reduced motion the view cuts instead of gliding, and the whole address appears at once.
- Odile says nothing. She has known what the stamp says since wave 2.3, and she owes Tove an answer. That belongs at the start of wave 4.1.

**Compared with the story bible:** its three spoken lines are unchanged. New are Thimble’s second line, because nobody can tell the age of a postmark from a picture, and the stamp that becomes readable, which answers the question Tove asked in 2.3. It takes 28 seconds instead of 20, still under the limit of 30.

## Short lines that change with them

These one-liners during play would otherwise say the same thing twice.

| Where | Was | Is |
|---|---|---|
| 1.1, Odile | She holds five. Be polite to her. | Wait until one leans out, Stamps. |
| 1.2, Odile | Opened, toys still inside. What a waste. | *removed* |
| 1.3, Odile | Every label’s torn off. Odd, that. | *removed* |
| 2.3, Tove and Odile | The exchange about the stamp | *removed; Button still holds up the stamp, and Odile goes quiet* |
| Boss 1, Inspector | Halt! Inspector of Snow. | My papers! |
| Boss 2, Brindle | Courier to starboard! Man the cargo! | Man the cargo! |
| 3.1, Button | None of these says Button. I checked. | *removed* |
| 3.2, stop 2, Tove and Button | Eleven mailboxes. All of them empty. / One for every year. Maybe this one. | **Button:** Count the mailboxes. I always do. |

When a wave is replayed its talk is skipped, and these short lines stay as in the last column.
