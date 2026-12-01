# EMBERFALL: 7 nights at Gullcry Lighthouse — 6 builds, 6 recipes, 6 neighbours, 20 feats before the Last Storm

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Siksuk72/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Siksuk72/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete top-down survival game for the make.fun bounty
`best-survival-game-20261130-2200` (program/v1, Node 22, static files, no network).

You are Wren, the lighthouse keeper's apprentice. The lamp of Gullcry Lighthouse is
dark and the Last Storm is seven nights away. Gather pine and shale, raise a
campfire, cook what you catch, and when the ash-wolves come at night, do not be
cold, hungry, or far from flame. Survive all seven nights and relight the lamp.

## What is in the game

- **Day + night**: a 75 s day / 45 s night cycle; wolves only hunt at night, warmth
  only drains at night, nodes regrow and snares pay at dawn.
- **Health, hunger, warmth**: three vitals with real trade-offs — eat now or save
  food for the night, stand by the fire or keep gathering.
- **Inventory**: wood, stone, cloudberries, fish, embers, woundwort, roast fish,
  bandages, torches.
- **Gather**: pines, shale, cloudberry bushes, woundwort, fishing in the shallows.
- **Build (B)**: campfire, palisade wall, tide snare, workbench, ember post,
  lean-to shelter — all real structures with real effects.
- **Craft (C)**: roast fish, berry stew, bandages, pine torches, banked embers, the
  stone axe (gather twice as fast, hit twice as hard).
- **Threat**: ash-wolves spawn in growing packs each night, fear lit fire, chew
  through palisades, and drop banked embers when driven off.
- **Six neighbours** (J): Old Maren, Bram, Tilda, Fen, Ivo and Sable — each with a
  story and a survival tip.
- **20 feats**, a day clock, toasts, a journal, pause, win and game-over screens,
  procedural WebAudio sound, and a seeded island (same `?seed=` → same island).

## Controls

WASD / arrows move · E gather · SPACE / click swing the axe · B build · C craft ·
J neighbours · 1 eat berry · 2 eat roast fish · 3 use bandage · P / ESC pause.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## Screenshots

Rendered from the game's own code with Playwright Chromium
(`shots.json` lists the `?shot=` scenes; `node shots.js (in the work dir)` re-renders them):

1. `1-cover.jpg` — late afternoon: fire built, wall raised, bag stocked, a wolf in the dusk.
2. `2-night.jpg` — full night, the pack circling the fire, torch in hand.
3. `3-build.jpg` — the build menu open over a stocked bag, campfire ghost at the ready.
4. `4-danger.jpg` — away from the fire in the dark, a wolf mid-lunge, the axe mid-swing.

## Layout

```
game/
  index.html            page + canvas
  styles.css            page chrome only
  src/
    config.js           tuning, palette, builds, recipes, neighbours, feats
    random.js           seeded RNG
    world.js            island generation, collision, dawn regrowth
    daynight.js         the day/night clock
    player.js           movement, warmth, swings, hurt
    hunger.js           hunger drain, eating, cooking near fire
    inventory.js        the nine-slot bag
    gather.js           gathering nodes
    craft.js            building + crafting
    threat.js           ash-wolf AI
    step.js             one fixed step of the living world (loop + staging share it)
    feats.js            feat unlocks
    render.js           canvas world + night lighting
    hud.js              vitals, bag, menus, journal, screens
    audio.js            procedural WebAudio effects
    input.js            keyboard + pointer
    shots.js            deterministic screenshot staging (plays the real rules)
    main.js             boot, screens, loop
main.ts                 hand-in program: copies game/ + screenshots/ to /output, writes dossier.json
vendor/makefun-game.ts  vendored make.fun library (unchanged, from the kit)
```

## Licence

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
