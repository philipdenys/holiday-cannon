# Conversations

The talks that interrupt the shooting. The game says exactly these lines: they live in `src/game/conversations.ts`, and a test compares the two. Change a line in both places.

**Limits:** three to six lines per talk, fourteen words per line. The word in brackets is the expression: *neutral*, *happy* or *puzzled*. What each expression looks like differs per character: Odile's *puzzled* is guilty, Thimble's *happy* is a taunt.

**Status:** the first twenty are in the game; number twenty-one, the staged opening, is a draft. Add `?talk=<name>` to the address to open one: `one-night`, `thieves`, `duck`, `inspector`, `spotter`, `whose-road`, `old-ink`, `ship`, `labels`, `mailboxes`, `real-way`, `one-night-only`, `eleven-years`, `before-dawn`, `double-bow`, `which-window`. Number thirteen, the twist, is a scene: `twist`. So are the three of the ending: `mittens`, `morning` and `map`.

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

## 12. One night only

Before Boss 3, Thimble · **reply choice** · *She protects her home from someone who will be gone tomorrow. Not a joke: two stubborn people who both mean it.*

- **Thimble** (neutral): Night courier. One night, and you go home. We live here.
  - Tove: **I’m just doing my job.** → **Thimble** (neutral): So were we, once.
  - Tove: **Your crews stole the mail.** → **Thimble** (happy): Only the labels. Count the toys.
- **Thimble** (neutral): The village is behind me. Turn the sledge around.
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

## 13. That’s my name

After the last hit on Thimble · **a scene, not a talk**: no portraits, no text box, no replies · *The twist. Every parcel in the shed belonged to the elves.*

30 seconds. She sits in the snow and turns the parcel over. Nobody explains anything. The label does it. What happens when is in `src/game/Twist.ts` and `CONFIG.twist`.

| Seconds | We see | We hear |
|---|---|---|
| 0–4 | Thimble sits down beside the dead mailbox and turns the parcel over, looking for a label that says something. Score and clock are gone. | Wind, and paper moving in the trees |
| 4–6 | The view glides in until her mittens and the label fill the screen. The label is blank. | The wind drops |
| 6–12 | Ink rises out of the paper, one letter at a time: *Thimble* / *Third Pine* / *Sorting Pines*. | One soft pen scratch per letter |
| 12–13.8 | The faded red stamp beside it sharpens, until it can be read for the first time: **NO SUCH ADDRESS**. | One dull thud, like a stamp |
| 13.8–20 | Her face. She does not smile. | **Thimble:** That’s my name. |
| | She tilts the label to the light. | **Thimble:** Posted eleven years ago. |
| 20–23.7 | Button, on the sledge. He looks at the parcels behind him, then down at his own scarf, and holds the end of it. | **Button:** Is there one for... |
| 23.7–26 | What he saw: the rack, full of brown parcels with blank labels. One of Tove’s mittens comes to rest on the top one. | Nothing |
| 26–30 | Back to the clearing. Thimble stands up, the parcel under her arm, still closed. Behind her, faces appear under the hats at the pines. | **Tove:** Get in. We’re behind schedule. |

Then the ledger opens. Its note: **“They were theirs. Every single one.”**

**Rules**

- A click, tap, `Esc` or the **Skip** button goes straight to the ledger. Presses in the first second do nothing, so the last shot never skips it.
- It plays after the first win. After that she only sits down with the parcel, and the ledger opens. `?talk=twist` always plays it.
- With reduced motion the view cuts instead of gliding, and the whole address appears at once.
- Odile says nothing. She has known what the stamp says since wave 2.3, and she owes Tove an answer. That belongs at the start of wave 4.1.

**Compared with the story bible:** its three spoken lines are unchanged. New are Thimble’s second line, because nobody can tell the age of a postmark from a picture, and the stamp that becomes readable, which answers the question Tove asked in 2.3. It takes 30 seconds instead of 20.

## 14. Eleven years

Before wave 4.1 · **reply choice** · *Odile answers the question she dodged in 2.3. The shooting gets a new reason: from here on, Tove is delivering.*

- **Tove** (neutral): The stamp says NO SUCH ADDRESS, Odile. You knew.
- **Odile** (puzzled): Eleven years. Hobb had too many parcels, so he stamped out a village.
  - Tove: **People live there.** → **Odile** (puzzled): I know. I used to wave at them.
  - Tove: **You said nothing.** → **Odile** (puzzled): I fix what’s broken. That, I walked past.
- **Odile** (neutral): The shed’s still full. Every parcel in it is theirs.
- **Tove** (neutral): Then load the cannon.
- **Odile** (happy): Already did. Go and be polite to them, Stamps.

**Why it goes like this**

- Who did it, and why, comes before the choice, so every player hears it. The reply only decides how Tove takes it.
- Odile makes no excuse, and Tove does not forgive her out loud. She gives her work to do instead.
- The last line answers talk 1, where Odile said of the cannon: “Be polite to her.”
- Hobb’s own side is saved for after Boss 4: “There were too many. I only meant one year.” Odile does not say that he only meant to do it once. The Franks stay unmentioned until they appear in 4.2.

## 15. Before dawn

Wave 4.2, stop 2 · **reply choice** · *Hobb speaks up for the first time since talk 1, over the loudspeakers in the yard. He sends out the Franks. Clue: he is ashamed.*

- **Hobb** (neutral): This is Postmaster Hobb. Those parcels do not exist.
- **Tove** (neutral): Then what am I firing?
- **Hobb** (neutral): Clerical errors. My Franks will void every one of them before dawn.
  - Tove: **What are Franks?** → **Hobb** (happy): Stamping machines. They never ask why.
  - Tove: **And the elves?** → **Hobb** (puzzled): The register has no elves. I should know.
- **Tove** (neutral): They’re waving, Hobb. Have you looked?
- **Hobb** (puzzled): I keep the blinds down. This announcement is over.

*The speaker squeals and cuts out. Then, from behind the walls: clunk-clunk. The first Frank walks in.*

Short lines during the wave:

| When | Who | Line |
|---|---|---|
| Stop 1, before the Franks | Odile | Same yard. Something’s clanking in the depot. |
| The first Frank appears | Odile | Wait for the arm, then jam the slot. |
| First Frank jammed | Odile | Gift-wrapped. He’s never looked better. |
| A Frank reaches an elf first | Odile | Voided. Get there before the Frank, Stamps. |
| Stop 3 | Hobb | This is a recorded message. Stop waving. Please. |

Note in the ledger: **“Hobb’s voice cracked. He blamed the speaker.”**

**Why it goes like this**

- The Franks appear only after the talk, so the first stop plays like 4.1 and the player sees who sent them.
- What the Franks do is said before the choice, so every player knows the threat. How to stop one is left to Odile, at the moment it matters.
- Nobody says “ashamed”. He cannot look out of the window, and later he claims to be a recording while answering what he sees.
- Hobb gives no reason yet. “I only meant one year” stays for after Boss 4, and the parcel that keeps being moved aside stays for 4.3.

## 16. The double bow

Wave 4.3, stop 2 · *Clue: one parcel is not for the elves. They sent it themselves. A quiet talk, the last one before Hobb.*

- **Tove** (neutral): Button, you keep moving that parcel to the back.
- **Button** (puzzled): It’s the oldest one. And it isn’t for us.
- **Tove** (puzzled): The label’s blank. How can you tell?
- **Button** (neutral): That’s an elf knot. We tied it. We sent this one.
- **Tove** (neutral): Who to?
- **Button** (happy): Somebody we liked. Look, it’s a double bow.

*He puts it back behind him on the sledge, where it stays until the end of the last boss.*

Short lines during the wave:

| When | Who | Line |
|---|---|---|
| The wave begins | Odile | Two Franks now. Watch both ends, Stamps. |
| Both Franks jammed at once | Button | Both stuck! Quick, everybody wave! |
| Near the end of stop 3 | Hobb | Very well. I shall do it myself. |

Note in the ledger: **“Button won’t let me fire the oldest one.”**

**Why it goes like this**

- It asks the question and leaves it open. The player learns who sent the parcel, not who it is for. That is the last shot of Boss 4: *Postmaster Hobb*, a pair of mittens.
- “Somebody we liked” is all Button knows. After the boss it hurts: they sent it in the first year, before they knew what Hobb had done.
- The parcel was stamped like the rest, because Hobb voided all elf mail, also what they sent. Nobody says so here; it can be worked out later.
- No reply choice. The last two talks had one, and nothing Tove could answer should sound like a guess.
- Hobb’s last line brings the boss: from here on he works the machine himself.

**On the sledge:** this parcel has string and a double bow, unlike the plain ones, so it can be recognised beside Button and again in the last shot. After the talk he holds it up for a moment. The string is cream; red stays reserved.

## 17. Which window

Before Boss 4, Hobb and the Great Franker · **reply choice** · *Hobb has locked himself in his biggest machine. He is not after Tove or the elves: he is terrified of being seen.*

- **Hobb** (neutral): The depot is closed. I have locked myself in the Great Franker.
- **Tove** (puzzled): You’re hiding in a stamping machine?
- **Hobb** (neutral): It voids the whole depot at once. By dawn, nothing was ever sent.
  - Tove: **The elves are watching.** → **Hobb** (puzzled): Watching? Through which window?
  - Tove: **They still live here.** → **Hobb** (puzzled): Not on paper. I made sure of that.
- **Tove** (neutral): Come out, Hobb. It’s only mail.
- **Hobb** (puzzled): It is eleven years of mail, courier. Kindly stand back.

*The yard goes dark. Then the lights come on one by one, until they spell NO SUCH ADDRESS across the front of the machine.*

Short lines during the fight:

| When | Who | Line |
|---|---|---|
| The lights spell it out | Odile | He put it in lights. Of course. |
| The stamp arms fall for the first time | Odile | Arms fall, hatch opens. Jam it, Stamps. |
| First hatch jammed | Hobb | That hatch was serviced on Tuesday! |
| Phase 2 begins | Hobb | Franks! Form an orderly queue! |
| The elves point out a hatch | An elf | That one next! Up there! |
| First hatch jammed with their help | Button | They’re helping! Everybody’s helping! |
| Phase 3 begins, nothing left to load | Odile | Rack’s empty, Stamps. That was the last. |
| Button holds up the double bow | Button | Not the last. I kept this one. |
| Hobb’s window starts to open | Hobb | Don’t look at me. Please. |
| You wait 7 seconds | Button | Go on. It’s waited long enough. |
| You miss him there | Button | Got it back! Mind the bow. |
| The last hit | *nobody* | *silence* |

Note in the ledger: **“The oldest one was for him.”**

**Why it goes like this**

- The first line says where he is and what the machine is called, so the talk makes sense without the waves before it.
- What the machine does comes before the choice, so every player knows what is at stake. The reply only shows which fear is bigger: being watched, or being found out.
- “Through which window?” is a joke here. In phase 3 it is the window you aim at.
- “It’s only mail” is Tove being kind in her own way. It is the one thing he cannot believe.
- He gives no excuse yet. “There were too many. I only meant one year” stays for the scene after the last hit.
- Nobody says who the oldest parcel is for. Button gives it up without knowing. The label tells it, as it did with Thimble.
- Odile says the rack is empty, not the shed: one more parcel is still in there, and it belongs to the ending.

**Not in this script:** what happens after the last hit (his name on the label, the mittens, the lever) and the ending at dawn. Those are scenes, like number 13, and get a script of their own.

## 18. For the cold mornings

After the last hit on Hobb · **a scene, not a talk**: no portraits, no text box, no replies · *The label says who the oldest parcel was for.*

26 seconds, built like number 13.

| Seconds | We see | We hear |
|---|---|---|
| 0–3 | Hobb’s window, from the sledge. The parcel lies on the sill. He looks at it and does not dare touch it. | Wind, and the machine humming |
| 3–6 | The view glides in until the label fills the screen. The label is blank, with his own red stamp across it: NO SUCH ADDRESS. | The hum drops |
| 6–9.5 | Ink rises under the stamp, one letter at a time: *Postmaster Hobb* / *Depot 9*. | One soft pen scratch per letter |
| 9.5–14 | His ink-stained fingers pull the string. The double bow comes undone. A pair of knitted mittens, one a little bigger than the other, and a card: *For the cold mornings.* | Paper, unfolded carefully |
| 14–19.5 | His face. He takes off his spectacles. | **Hobb:** There were too many. |
| | He looks out of the window, for the first time. The elves look back. | **Hobb:** I only meant one year. |
| 19.5–22 | He puts on one mitten and pulls the lever down with it. | One heavy clunk, and the hum dies away |
| 22–26 | From the sledge again. NO SUCH goes out first. ADDRESS stays lit a moment longer, and then goes out too. Behind the depot the sky turns gold. | **Tove:** Delivered. |

Then the ledger opens, with the note it already has: **“The oldest one was for him.”** Its first button reads **“Morning”** and leads to number 19.

## 19. The sledge

After the ledger of Boss 4 · **a scene** · *The register is put right, and the last parcel finds its owner.*

30 seconds. Gold dawn over the depot yard, with the machine dark and quiet behind it.

| Seconds | We see | We hear |
|---|---|---|
| 0–3 | Hobb sits behind a crate with the register open, one mitten on, writing. A queue of elves winds past the jammed hatches. Button is first. | A pen, and a sleigh bell far away |
| 3–9 | Button leans over the crate to see it being written. | **Button:** Button. Two Ts. |
| | Hobb dips his pen. | **Hobb:** Address? |
| | Button looks round at Tove, then points. | **Button:** The sledge. |
| 9–12 | Hobb writes it down. Along the queue: three elves who no longer share a coat, Captain Brindle saluting, a Frank with a ribbon around him carrying parcels. | The pen again |
| 12–16 | Thimble sits at the reins of the sledge. She holds out one last parcel. | **Thimble:** This one’s been looking for you. |
| 16–22 | The label fills the screen: eleven addresses in eleven different hands, each one crossed out. In the space below them, ink rises: *Tove Brandt* / *The sledge, Depot 9*. Nobody crosses it out. | One soft pen scratch per letter |
| 22–27 | Tove, in full, for the first time since she took the job. She sits down in the snow with the parcel in her lap, exactly as the first elf did in wave 1.1. Button sits down beside her. | **Odile:** Well, Stamps? Open it. |
| 27–30 | She pulls the string. Cut, before we see what is inside. | Paper tears. Then silence |

**Title card:** *Holiday Cannon*, and under it: *Everyone gets one.* On the start page that line ends with “Eventually.” Here it no longer does.

## 20. The map

After the title card · **a scene** · *The door to a sequel, and a last joke.*

8 seconds.

| Seconds | We see | We hear |
|---|---|---|
| 0–4 | Odile’s workshop. She pulls a dust sheet off a wall map: dozens of depots, each with a small shed drawn behind it. | Cloth, and dust |
| 4–8 | Her finger stops at the nearest pin. It stands in a desert. | **Odile:** Stamps? Pack something light. |

Then the start page.

**Rules for all three**

- A click, tap, `Esc` or the **Skip** button ends the scene. Presses in the first second do nothing, so the last shot never skips it.
- They play after the first win. After that, Hobb only looks at the parcel, as he does now, and the ledger opens. “Morning” stays there, so the ending can always be seen again. `?talk=mittens`, `?talk=morning` and `?talk=map` always play them.
- With reduced motion the view cuts instead of gliding, and all the ink appears at once.

**Why it goes like this**

- Hobb’s name rises under his own stamp. In the first year he voided all elf mail, and so his own present as well. Nobody has to say it.
- He gives his reason in two short lines and does not ask to be forgiven. What he does next is his answer: he turns it off himself, and writes the names back by hand.
- NO SUCH goes out before ADDRESS. For one moment the sign says the opposite of what he meant.
- “Two Ts” answers talk 9, where Button had read forty-one labels and none of them said Button. Now one page does.
- Tove moved house eleven times, and her mail always arrived after she had left. This time it finds her, because Button has just had the sledge written down as an address.
- Nobody says who sent her parcel, or what is in it.

**Compared with the story bible:** Hobb’s two lines, the card and Thimble’s line are unchanged. New are Button’s name in the register, the twelfth address on Tove’s label, the order in which the lights go out, and the lines for Tove and Odile. Hobb’s scene takes 26 seconds instead of 20.

## 21. The opening (draft, not in the game)

Before wave 1.1, in place of number 1 · **a scene, not a talk**: no portraits, no text box · *Tove takes the job, the mail is stolen, the cannon needs loading.*

29 seconds, built like numbers 13 and 18. It says what number 1 says, so number 1 leaves the game.

| Seconds | We see | We hear |
|---|---|---|
| 0–3.5 | Night, and snow. Tove, in full, with her bag, in front of the depot. The sign says DEPOT 6. She looks at the slip of paper in her mitten: *Depot 9*. | Wind |
| 3.5–5.5 | She turns the 6 the right way up. It hangs from one nail, and swings back. | One small squeak |
| 5.5–9 | The door opens a crack. Hobb stays inside, and holds a ledger out to her at arm’s length. | **Hobb:** One night. One route. Ignore the shed. |
| 9–12 | Beside the depot, the shed. Its door bulges and creaks. One parcel drops into the snow. | **Tove:** What’s in the shed? |
| 12–14.5 | Hobb comes out just far enough to push the parcel back with his shoe. It has string and a double bow. Its label is blank, with a red smudge across it. | **Hobb:** Nothing with an address. |
| 14.5–18 | The windows go dark, one after the other. Small shapes run past, black against the snow, with their arms full. When the light comes back, every shelf behind the windows is empty and Hobb’s door is shut. | Giggling, doors, silence. Then a key, turning twice |
| 18–21.5 | The sledge, with something large on it under a dust sheet. A small red light comes on: the radio. | **Odile:** That giggling was tonight’s mail, leaving. |
| | Tove pulls off the sheet. The cannon, with the bow at her muzzle. | **Odile:** Take the cannon. |
| 21.5–25 | Tove looks into the barrel. It is empty. | **Tove:** And fire what? |
| | Behind her the shed door gives up. Blank parcels slide out, as far as her boots. | **Odile:** Whatever’s in the shed. |
| 25–29 | The view sinks into Tove’s seat, until it is the view of the game: two mittens on the handles, five parcels in the rack. The sledge glides in between the pines. | **Odile:** She holds five. Be polite to her. |

Then wave 1.1 begins, with its title and Odile’s first tip, as it does now.

**Rules**

- A click, tap, `Esc` or the **Skip** button ends the scene. Presses in the first second do nothing, so the click on the start page never skips it.
- It plays once, before the first wave 1.1. Whoever has already heard number 1 still gets to see it once. After that, a small button **“Opening”** on the start page shows it again, and `?talk=opening` always plays it.
- The clock of wave 1.1 starts after the scene.
- With reduced motion the view cuts instead of gliding, and the lights go out all at once.

**Why it goes like this**

- The first thing in the game is a wrong address on a sign, and Tove who tries to put it right. That is the whole story in five seconds, and it is also a joke.
- Hobb never comes further out than he has to. In the last fight he turns out to be afraid of being seen.
- His ledger is the results page after every wave.
- The parcel he pushes back has a double bow. Nobody mentions it. In wave 4.3 Button keeps moving that same parcel aside, and in number 18 Hobb opens it.
- The thieves are only shapes: no faces, no red hats. The first elf the player sees properly should be the one in wave 1.1.
- Tove pulls a dust sheet off the cannon. In number 20 Odile pulls one off the map.
- Tove is seen in full here and in number 19, and nowhere in between. From the last shot on, the player is her.

**Compared with number 1:** the same words. Only Odile’s two longer lines are cut into shorter ones, because a line in a scene has eight words at most.

**Compared with the story bible:** all five steps are there, in the same order. New are the slip of paper, the 9 that swings back, the parcel with the double bow, the shut door and the dust sheet. It takes 29 seconds instead of 25.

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
