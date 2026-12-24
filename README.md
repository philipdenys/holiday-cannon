# Holiday Cannon

A first-person target shooter in Three.js. Story and style live in the [story bible](<Holiday Cannon Return to Sender – story bible.md>), scope in the [game plan](holiday-cannon-game-plan.md).

## Run it

```sh
npm install
npm run dev
```

Open the address it prints. `npm test` runs the rule tests, `npm run build` type-checks and builds.

**Controls:** mouse to aim, click to fire, `R` reload, `P` or `Esc` pause, `M` mute.

## Where things are

- `src/game/config.ts`: every tuning value (timings, speeds, tree positions)
- `src/game/`: rules, without any rendering in `Round.ts` and `ElfBrain.ts`
- `src/entities/`: elf, cannon, tree and effects
- `src/scene/`: palette, lighting, forest and the elf outline
- `src/systems/`: input, shooting and placeholder sounds

## Status

One stop with one Pincher at a time. Still to come for V1: postmark ring, escape limit, stolen parcels, second stop and glide.
