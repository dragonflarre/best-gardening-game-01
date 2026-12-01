# Verdant Seasons — a four-season gardening game

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dragonflarre/best-gardening-game-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dragonflarre/best-gardening-game-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An entry for the [make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## The game

**Verdant Seasons** is an original gardening game with one hook: the garden lives
through four real seasons in 28 days, and every crop has a season it loves and
a season that kills it. Plant, water, harvest and sell — but plant the wrong
crop in the wrong season and it withers.

- **24 plots in 6 beds** — lettuce, turnip, carrot, tomato, chili, sunflower,
  pumpkin and frostberry, each with its own growth time, yield and season
  affinity (2× growth in season, 0 in a hated season)
- **Water & soil that carry between days** — moisture dries daily, rain waters
  for free, storms can smash a ripe crop
- **Pests & weeds** — aphids eat growth (click to squash), weeds block empty
  plots (clear with the shovel)
- **A living market** — harvest sells for +50% in season; seed prices and
  affinities shift with the calendar
- **Win or lose** — reach 300 coins by the end of Day 28 to win the Harvest
  Festival; fall short and the year ends

**Controls:** mouse + keyboard. `1` watering can · `2` seeds · `3` harvest ·
`4` shovel · `Tab` cycle seed · `Space` end day · `S` sell all · `H` help ·
`M` mute · `R` restart after the year ends. Synthesized WebAudio effects, no
audio files, no network requests — the whole game is static files under `game/`.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
