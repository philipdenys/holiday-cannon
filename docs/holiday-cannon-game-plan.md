# Holiday Cannon — Game Plan

**Status:** V1, V2 and V3 finished: the story is playable from start to finish, with challenges and cannon skins  
**Engine:** Three.js  
**Initial input:** Mouse + keyboard  
**Future input:** Phone as a motion/aiming controller  
**Visual direction:** Low-poly, flat-shaded winter world, playful arcade action; drawn portraits in conversations only  
**Working genre:** First-person on-rails target shooter  
**Story and style:** [story bible](<Holiday Cannon Return to Sender – story bible.md>). Where the two documents disagree, the bible wins.

---

## 1. High concept

You ride a mail sledge through a snowy forest, manning a ridiculous **parcel cannon**. Mischievous targets dart between snow-covered pine trees, decorations and festive props.

They are protected while hiding behind cover. When they peek out or sprint between trees, you have a short window to aim and fire. Your cannon launches plain brown parcels with blank labels. When one lands, it bursts into ribbons and confetti, and the elf sits down to enjoy what is inside.

The experience combines the instant readability of *Duck Hunt* with the depth, camera presentation and arcade pacing of a 3D on-rails shooter such as *Virtua Cop*.

**Core fantasy:** Spot the target, lead your shot, land a satisfying parcel hit, and keep the combo alive.

**Important:** Use those games as broad genre references only. Create original characters, environments, interface and effects.

---

## 2. Choose the targets

The target character is a major part of the game's identity. The selected V1 target is **mischievous elves**. The other concepts remain possible future variants:

| Option | Target | Personality and visual hook | Gameplay potential |
|---|---|---|---|
| A | **Mischievous elves** | Cheeky little gift thieves with oversized hats and expressive faces | Peek, taunt, steal presents and dash between trees |
| B | **Gingerbread bandits** | Living gingerbread cookies with icing masks and candy accessories | Crack, crumble and scatter candy when hit |
| C | **Runaway toy robots** | Wind-up toys, tin soldiers and clumsy toy machines | Different movement patterns, armour and weak points |
| D | **Reindeer troublemakers** | Small chaotic reindeer with scarves, bells and mischievous expressions | Fast dashes, sudden direction changes and playful feints |
| E | **Living gift boxes** | Animated presents with tiny legs, eyes and ribbon tails | Mimicry, hopping, splitting into decoys and surprise reveals |

<badge>V1 decision locked</badge>

**Selected target: A — mischievous elves.** Their silhouette is instantly recognisable, their expressions can carry the humour, and their behaviour naturally supports the tree-to-tree cover mechanic.

**Elf behaviour for the prototype:**
- Peek around the left or right edge of a snow-covered pine.
- Pause briefly to look at or taunt the player.
- Dash between two tree positions when the opening appears.
- Become fully protected while behind the tree canopy.
- When hit by a parcel, sit down in the snow, open it and be delighted. One hit takes an elf out of the wave.

Keep the target type configurable so the choice can be changed without redesigning the game systems.

---

## 3. Core gameplay loop

1. **Scan:** Watch the snowy clearing and identify movement.
2. **Track:** Follow a target as it moves between trees.
3. **Wait for the opening:** The target is safe while fully behind a tree.
4. **Aim:** Move the mouse to place the crosshair over the exposed target.
5. **Fire:** Launch a brown parcel.
6. **Impact:** When the parcel lands, trigger a readable hit reaction, confetti burst, score and sound.
7. **Chain:** Hit consecutive targets to build a combo multiplier.
8. **Progress:** Finish the wave with fewer than three escapes, earn a rating and unlock a harder encounter.

The loop should be understandable within five seconds and satisfying within the first shot.

---

## 4. Shooting and movement

### Player perspective
- First-person camera, positioned just behind the cannon.
- Cannon visible in the lower part of the screen, ideally biased slightly to the right or left to preserve target visibility.
- The player remains on a guided route: the sledge drives the camera between staged stops joined by short glides. The player only aims, fires and reloads.
- Mouse movement controls aim. The camera should not feel like a free-roaming FPS.

### Cannon
- Low-poly, oversized cannon made from wood and brass, with one band of gift paper and a red bow at the muzzle.
- Fires plain brown paper parcels with blank white labels. No ribbon, no pattern.
- A low rack beside the cannon shows the five parcels and never covers a target.
- Brief recoil, muzzle puff, ribbon trail and satisfying impact feedback.
- **Reload mechanic selected for V1.**
- Start with a small magazine (5 parcels), then trigger a short, clearly signalled reload.
- The player can reload manually at any time; automatically begin reloading when the magazine is empty.
- During reload, show a simple cannon animation and a clear HUD indicator.
- Tune reload duration during playtesting; begin around 1.2–1.5 seconds.
- Do not add complex ammunition types or inventory management in the prototype.

### Aiming
- Clear, responsive crosshair.
- Mouse sensitivity setting.
- Optional aim smoothing, kept subtle.
- A hit should be determined by the projectile/aim ray and target hit area, not by visual overlap alone.
- Support a forgiving hit radius early on; precision can increase in later difficulty levels.

### Cover rules
- Each target has a clear exposed state and hidden state.
- A tree blocks shots when the target is behind it.
- Targets should visibly move to cover rather than simply disappear.
- A target becomes shootable when it peeks around the tree or crosses an open gap.
- Give players a readable anticipation cue before a target emerges: the hat always leaves cover first, after a giggle.
- While a target can be hit, it has a double rim outline, navy inside and cream outside.

### Postmark ring and escapes
- The exposed target closest to escaping is surrounded by a postmark ring: a thick cream circle with navy edges and tick marks. Only one ring shows at a time.
- Ticks vanish clockwise while the ring shrinks. At zero it stamps shut and the target gets away.
- Three escapes end the wave. This is a starting value to tune in playtests.

### Stolen-parcel shot
- Some elves carry stolen mail in bright teal or magenta gift wrap.
- Hitting that parcel instead of the elf recovers the mail for a bonus. The elf ducks back and can still be hit.

---

## 5. Environment and art direction

### First environment: The Snowy Clearing
- Wide snowy field with layered depth.
- Rows and clusters of low-poly pine trees, with snow-covered foliage reaching the ground so no trunks are visible.
- Gentle hills and distant tree silhouettes.
- Props used sparingly: opened parcels in the snow, wooden signs and snow-covered fences. No red props, because red is reserved for Pincher hats, stamps and the cannon's bow.
- Soft snowfall and a blue dusk sky.
- Strong contrast between targets and the environment.

### Visual priorities
1. Targets must remain readable against the background.
2. Trees must clearly communicate cover.
3. Foreground cannon must not obscure the action.
4. Background decoration must add depth without competing for attention.
5. Use simple geometry and materials first; add detail only after gameplay works.

### Low-poly production approach
- Use a low-poly, flat-shaded visual style as the locked V1 direction.
- Start with primitive shapes and flat-shaded meshes.
- Use the region palette and fixed colours in the bible's Art direction section.
- Prefer readable silhouettes over detail.
- Reuse modular trees, props and target parts.
- Keep models lightweight and performant.

---

## 6. Make it addictive (without making it complicated)

The game should reward skill, rhythm and improvement. Avoid adding too many systems before the core shooting feels good.

### Essential V1 feedback
- Score popup at the impact point.
- Distinct hit and miss feedback.
- Combo counter for consecutive hits.
- Multiplier that grows with a successful streak.
- Clear wave progress.
- Short, punchy sound effects and responsive animation.
- A satisfying end-of-wave score summary.

### Potential scoring
- Hit: base points.
- Quick reaction: small speed bonus.
- Difficult/long-distance hit: distance bonus.
- Consecutive hits: combo multiplier.
- Hitting a target just before it reaches cover: clutch bonus.
- Hitting a special target: bonus points.

### Difficulty progression
Increase one variable at a time:
- Targets move faster.
- Exposure windows become shorter.
- More targets appear.
- Targets use more varied routes.
- Decoys or special behaviours are introduced.

Do not make targets unfairly unpredictable. The player should feel that a miss was their mistake, not random chance.

### Replay hooks
- Three-star wave rating.
- Personal best and accuracy statistics.
- Short waves that are easy to replay.
- Optional challenge objectives, such as “land 5 consecutive hits”.
- New target behaviours and environment variations.

---

## 7. Game structure

### V1 — Playable prototype
- One snowy clearing.
- Two stops joined by one glide.
- One target type: the Pincher elf.
- One low-poly cannon and one brown-parcel projectile.
- Five-shot magazine with manual and automatic reload.
- Mouse aiming.
- Targets move between a small number of tree-cover positions.
- Hit/miss detection.
- Postmark ring and the three-escape rule.
- Stolen-parcel shot.
- Sit-and-open hit reaction. Test it early: the whole story rests on it being charming.
- Score, timer and basic wave loop.
- Low-poly placeholder art.

**V1 success test:** A new player understands the goal immediately, can hit a target within their first few attempts, and wants to replay the wave.

### V2 — Arcade feel
- Better cannon recoil and projectile effects.
- Region 1 complete: three-stop waves, bystanders (raccoon and hare), reactive scenery, Odile's lines and the first boss, the Tall Order.
- Combo and multiplier system.
- Wave progression and end-of-wave results.
- Audio, UI polish and stronger hit reactions.

### V3 — Content and replayability
**Goal reached:** the story up to the twist. In this order:

1. [x] **Conversations** that interrupt the shooting, one for every wave and boss so far. Script in [conversations.md](conversations.md), rules in the bible.
2. [x] **Wave 3.3:** mixed crews and frightened elves, with its own talk.
3. [x] **Boss 3:** Thimble, with her own talk before the fight.
4. [x] **The twist:** her name appears on the label. Script: number 13 in [conversations.md](conversations.md).

**Now:** region 4, Dead Letters.

1. [x] **Wave 4.1:** the depot yard, elves who want their mail, and Odile's confession before it starts.
2. [x] **Wave 4.2:** the Franks, sent out by Hobb over the loudspeakers.
3. [x] **Wave 4.3:** two Franks at once, and one parcel that keeps being moved aside.
4. [x] **Boss 4:** Hobb and the Great Franker, with his own talk before the fight.
5. [x] **The opening:** a scene before wave 1.1 instead of the first conversation. Script: number 1 in [conversations.md](conversations.md).
6. [x] **The ending:** Hobb's mittens, dawn at the depot, the title card and the map. Script: numbers 18 to 20 in [conversations.md](conversations.md).

Everything in the list below is built. **Next:** V4, starting with a test on a real iPhone.

Full scope of V3:

- **Three levels (built).** Elves also pop up over stacks of crates and burst out of the upper branches of pines. Start with waves 1.2 and 1.3; wave 1.1 stays on the ground. See "Three levels" in the bible. Elf position, hit detection, the postmark ring and the fall after a hit all need a height.
- **The sorting barn (built)**, a 12-second drive-through between the Clearing and Lantern Row. Its hay bales and hayloft use the same levels.
- New cover per region, so play is no longer only pine trees. See "Cover by region" in the bible. All four regions now have theirs. The Clearing also got three different heights, see [clearing-angles.md](clearing-angles.md).
- Regions 2–4, the remaining elf crews, the Franks, bosses 2–4 and all story scenes.
- Challenge waves. **Built:** four, see [challenge-waves.md](challenge-waves.md).
- Nonstop shooting as a reward. **Built:** the golden parcel, see [golden-parcel.md](golden-parcel.md).
- Unlockable cannon skins. **Built:** four, and the workshop where you choose. See [cannon-skins.md](cannon-skins.md).
- Difficulty and accessibility settings. **Built:** eight settings, listed in the README.

### V4 — Phone peripheral
**Started early, on 24 December 2026.** Our own controller for iPhone Safari; see "Aim with an iPhone" in the README. Still to do: tune it on a real iPhone. MIRA (mirastation.com) was considered and dropped: its host runs on Windows and Batocera only, and its terms exclude commercial and public use.

- Phone acts as a companion aiming controller.
- Desktop remains the game renderer.
- Phone sends aim/orientation input to the game over a local connection.
- Keep mouse input as a fallback.
- Design the input abstraction in V1 so another controller can be added later.

---

## 8. Suggested technical architecture

Keep the first implementation small and modular.

```text
src/
  main.ts
  game/
    Game.ts
    GameState.ts
    RoundManager.ts
    ScoreManager.ts
  scene/
    SceneSetup.ts
    Environment.ts
    CameraRig.ts
    SledgeRoute.ts
  entities/
    Cannon.ts
    ParcelProjectile.ts
    Target.ts
    TreeCover.ts
  systems/
    InputController.ts
    AimSystem.ts
    ShootingSystem.ts
    CollisionSystem.ts
    TargetSpawner.ts
  ui/
    HUD.ts
    PostmarkRing.ts
    StartScreen.ts
    ResultsScreen.ts
  assets/
    models/
    textures/
    audio/
```

### Technical principles
- Use TypeScript with Three.js.
- Separate game rules from rendering.
- Use a simple finite-state machine for game, round and target states.
- Use object pooling for projectiles and frequently reused effects if needed.
- Use raycasting for initial mouse aiming and hit detection; keep the design open to projectile simulation later.
- Use delta time for movement and animation.
- Keep target routes, sledge stops and glides data-driven.
- Avoid physics-engine complexity until the gameplay requires it.
- Build a desktop-first responsive canvas and make the HUD scale cleanly.

---

## 9. Wireframe and mockup scope

Before building detailed 3D assets, design these screens/states:

1. **Title / start screen** — game title, short premise, Play button, controls hint.
2. **Gameplay HUD** — first-person view, cannon, crosshair, score, combo, wave/time indicator, escape boxes, ammunition. Mockup: [gameplay-hud-mockup.jpeg](../images/gameplay-hud-mockup.jpeg), for the interface only.
3. **Target encounter** — target peeking from behind a tree, with a clear exposed/hiding state.
4. **Hit feedback** — parcel impact, ribbon/confetti burst, score popup and combo update.
5. **Pause screen** — resume, restart and settings.
6. **Results screen** — score, accuracy, best combo, rating and replay action.

The gameplay screen is the most important mockup. It must demonstrate the actual visual hierarchy and aiming space, not just a collection of HUD elements.

---

## 10. Wireframing and mockup prompt

**Superseded, kept for reference. Do not run this prompt.** It predates the choice of elves, brown parcels and the postal interface. Use the bible's Art direction and Interface sections instead.

> You are a senior game UI/UX designer and art director specialising in arcade light-gun games and Three.js experiences.
>
> Design a wireframe and high-fidelity visual mockup for **Holiday Cannon**, a playful first-person 3D on-rails target shooter set in a snowy Christmas landscape.
>
> ### Game concept
> The player sees the world from a first-person perspective and holds a festive gift-launching cannon. Targets move between snow-covered pine trees. They are protected while hidden behind a tree and vulnerable when peeking out or running through an open gap. The cannon fires wrapped presents.
>
> The visual direction combines the immediate readability of classic arcade target shooters with the layered 3D presentation and dramatic framing of 1990s arcade on-rails shooters. Do not copy any existing game's interface, characters, branding or assets.
>
> ### Target character
> Keep the target design modular. Use a neutral placeholder silhouette in the first mockup, with a clearly labelled variant area for the eventual choice:
> - Mischievous elves
> - Gingerbread bandits
> - Runaway toy robots
> - Reindeer troublemakers
> - Living gift boxes
>
> ### Art direction
> - Low-poly 3D environment.
> - Snowy open clearing with depth and atmospheric perspective.
> - Dense clusters of pine trees whose snow-covered foliage reaches the ground; no visible trunks.
> - A few festive props, placed with restraint.
> - Soft winter lighting, readable silhouettes and a playful holiday atmosphere.
> - Cannon visible in the foreground, designed as a chunky gift launcher.
> - Wrapped present projectile with a readable silhouette.
>
> ### Required screens
> Create a consistent design system and mockups for:
> 1. Title / start screen.
> 2. Main gameplay screen (highest priority).
> 3. Target exposed vs. hidden gameplay state.
> 4. Successful hit feedback state.
> 5. Pause/settings overlay.
> 6. End-of-wave results screen.
>
> ### Main gameplay layout
> Prioritise the 3D play area. HUD elements must stay close to the screen edges and leave the centre clear for aiming.
>
> Include:
> - Score.
> - Combo and multiplier.
> - Wave or round progress.
> - Optional remaining time.
> - Small, unobtrusive crosshair.
> - Cannon and hands in the lower foreground.
> - A subtle ammunition/reload indicator only if the chosen firing model needs one.
>
> Show one target partly emerging from behind a tree and another target route deeper in the scene if it helps communicate depth. Make it immediately obvious that a hidden target cannot be hit and an exposed target can.
>
> ### UX requirements
> - Mouse-first interaction.
> - Aiming should feel precise and responsive.
> - Important information should be readable at a glance.
> - Use colour, animation cues and shape—not colour alone—to distinguish hit, miss, hidden and exposed states.
> - Hit feedback should feel joyful and satisfying, not violent: ribbons, confetti, wrapping paper and a burst of festive particles.
> - Avoid clutter, excessive HUD panels, tiny text and unnecessary decorative UI.
> - The game should feel like an arcade cabinet experience, not a generic web dashboard.
>
> ### Deliverables
> - A gameplay-first wireframe.
> - High-fidelity mockups of all six screens/states.
> - A compact colour palette, typography direction and UI component set.
> - Notes describing hierarchy, spacing, target readability and interaction states.
> - A short list of UX risks and proposed improvements.
>
> Present the gameplay mockup at a 16:9 desktop aspect ratio. Keep the 3D environment as the dominant visual element. Make the UI practical to implement as HTML/CSS overlays on top of a Three.js canvas.
>
> Do not write game code yet. This task is strictly for wireframing, visual direction and mockups.

---

## 11. Decisions to lock before implementation

- [x] Select the target character: mischievous elves.
- [x] Select the visual style: low-poly, flat-shaded.
- [x] Select the shooting mechanic: limited magazine with reload.
- [x] Choose the first wave length: 60 seconds.
- [x] Select the ammunition: plain brown parcels with blank labels.
- [x] Select the V1 route: two stops joined by one glide.
- [x] Approve the gameplay HUD mockup (`images/gameplay-hud-mockup.jpeg`).
- [x] Choose how characters look in conversations: drawn portraits.
- [ ] Tune the escape limit (starting value: three per wave).
- [ ] Tune the star limits: a talk in the middle of a wave means one elf fewer to hit.
- [ ] Test the core loop with placeholder geometry before creating polished assets.

---

## 12. Next implementation step: playable greybox prototype

Do not start by modelling polished elves, trees or a detailed cannon. Build a small playable vertical slice using primitive geometry first.

### Prototype acceptance criteria
- A 16:9 desktop game view renders reliably.
- The player can aim with the mouse and fire with the left mouse button.
- A five-shot magazine is displayed.
- Reload can be triggered with `R` and automatically starts when the magazine is empty.
- Reloading takes approximately 1.2–1.5 seconds and temporarily prevents firing.
- The sledge carries the camera from stop 1 to stop 2 in one short glide, and the player can keep aiming and firing during it.
- One Pincher at a time moves between three tree-cover positions at each stop.
- The elf visibly peeks, hides and dashes between cover positions.
- The tree blocks shots while the elf is behind it.
- A successful hit awards points and produces a simple confetti effect when the parcel lands, not while it is in the air.
- The hit elf sits down and opens the parcel. The next Pincher then takes over.
- The postmark ring counts down on the exposed elf. When it closes, the elf escapes; three escapes end the round.
- Hitting a stolen parcel gives a bonus, and the elf ducks back without being taken out.
- Misses consume ammunition.
- Score, ammunition, reload state, escapes and a basic round timer are visible.
- Restarting the round resets all game state.

### Build order
1. **Scene and camera:** create the snowy clearing, camera framing and basic lighting.
2. **Input and aiming:** implement mouse aiming, crosshair movement and click-to-fire.
3. **Cannon and ammunition:** add the placeholder cannon, five-shot magazine and reload state.
4. **Cover and target movement:** implement tree positions and the elf's peek/hide/dash state machine.
5. **Hit detection:** ensure cover blocks shots, and that the elf and the stolen parcel register as separate targets.
6. **Hit reaction:** make the elf sit down and open the parcel. Check that it is charming before going further.
7. **Feedback and scoring:** add hit/miss feedback, score and simple impact particles.
8. **Ring and escapes:** add the postmark ring and the three-escape rule.
9. **Second stop:** add the glide and stop 2.
10. **Round loop:** add timer, round completion and restart.
11. **Playtest:** tune target exposure time, movement speed, escape limit, magazine size and reload duration.

### Suggested first prototype defaults

| Setting | Starting value |
|---|---:|
| Magazine capacity | 5 parcels |
| Reload duration | 1.3 seconds |
| Round duration | 60 seconds |
| Stop 1 / glide / stop 2 | 28 / 4 / 28 seconds |
| Escapes that end the round | 3 |
| Simultaneous targets | 1 |
| Cover positions per stop | 3 |
| Target exposure window | 0.7–1.2 seconds, 25% shorter at stop 2 |
| Postmark ring | 3.6 seconds in view, 2.9 at stop 2 |
| Initial target movement | Predictable, readable |
| Fire input | Left mouse button |
| Reload input | R |

These are tuning values, not final balance decisions. They describe the V1 prototype; since V2 each wave has three 16-second stops and its own pace, and the live values are in `src/game/config.ts`.

### Implementation-agent prompt

> You are a senior Three.js game developer. Build the first playable greybox prototype of **Holiday Cannon**, a desktop-first, first-person 3D arcade target shooter.
>
> **Locked design decisions**
> - Read the story bible first, especially On-rails staging and Art direction. It wins over this prompt on style.
> - Target: the Pincher, a mischievous elf.
> - Visual style: low-poly, flat-shaded.
> - Shooting: left-click to fire, five-shot magazine, reload with `R`, automatic reload when empty.
> - Environment: snowy clearing with dense snow-covered pine trees; foliage reaches the ground and tree trunks are not visible.
> - Perspective: first-person arcade camera with a wood-and-brass parcel cannon in the lower foreground, mounted on a mail sledge.
>
> **Prototype gameplay**
> The sledge stops twice, for about 28 seconds each, joined by a 4-second glide. At each stop an elf moves between three tree-cover positions. It peeks out, pauses, then dashes to another tree. It is invulnerable/untargetable while fully behind cover and vulnerable while exposed. The player aims with the mouse and fires plain brown parcels with blank labels. A hit elf sits down, opens the parcel and is delighted, then the next elf takes over. A shot blocked by a tree must not hit the elf. A miss still consumes one parcel.
>
> A postmark ring counts down around the exposed elf. If it closes, the elf escapes, and three escapes end the round. Some elves carry a stolen parcel in teal or magenta gift wrap: hitting it gives a bonus and makes the elf duck back without taking him out.
>
> **Required systems**
> - Scene setup and camera.
> - Mouse aiming and visible crosshair.
> - Sledge route with two stops and one glide.
> - Cannon placeholder and brown-parcel projectile.
> - Five-shot ammunition system.
> - Manual and automatic reload with a 1.3-second initial duration.
> - Target state machine: hidden, peeking, exposed, moving, delivered, escaped.
> - Tree-cover-aware hit detection, with the stolen parcel as a separate target.
> - Postmark ring and three-escape rule.
> - Score, ammunition, reload indicator and 60-second round timer.
> - Hit feedback that starts when the parcel lands, the sit-and-open reaction, and round restart.
>
> **Implementation constraints**
> - Use TypeScript and Three.js.
> - Keep gameplay logic separate from rendering and UI.
> - Use delta time for movement and timers.
> - Use simple primitive geometry and materials; no polished asset production yet.
> - Keep target routes and balance values configurable.
> - Avoid adding a physics engine unless genuinely necessary.
> - Make the project runnable with clear setup and launch instructions.
>
> **Working method**
> First inspect the existing repository and report its current structure and tooling. Then propose a short implementation plan that fits the existing project. Implement in small milestones, run the available checks after each milestone, and report what works, what remains and how to test it. Do not silently replace existing project configuration or add unnecessary dependencies.
>
> **Definition of done:** A player can complete and restart a round, aim at a moving elf, hit it only when exposed, see it sit down and open the parcel, lose the round after three escapes, ride from stop 1 to stop 2, spend ammunition on shots, and reload successfully. Prioritise a reliable, enjoyable core loop over visual polish.
>
> Do not add mobile/phone controller support yet. Keep input behind a small abstraction so it can be added later without rewriting gameplay.

