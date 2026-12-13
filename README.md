# Saltbanner Company

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AgentQ-bot/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AgentQ-bot/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

An original turn-based tactics game for the make.fun
best-turn-based-tactics-game bounty. No libraries, no network
requests, no build step, no external assets — static files under
`game/`, drawn on canvas with synthesised WebAudio sound.

Lead five specialists — **Mira** the lancer, **Tobin** the archer,
**Sef** the pyre mage, **Anka** the medic and **Bram** the warden —
through a four-battle campaign across the salt flats: rout the
road-bandits, seize the river shrine across a defended bridge, hold
that shrine against the counter-attack, and break Captain Vex in
his fort.

## How it plays

- **Grid tactics, priced before you commit.** Click a unit: blue
  tiles are its terrain-costed move range (Dijkstra over forests,
  crags and rivers), red tiles are enemies it can strike this turn,
  green tiles are allies the medic can mend. Hovering a target shows
  the full **combat forecast** — damage, hit %, crit %, the counter,
  speed follow-ups, and *why* (pinewood cover, high ground, bulwark).
- **Terrain is armour.** Pinewood +20 avoid, crags +15 hit and +1
  archer range, forts heal 3 HP a turn, rivers and ruined walls
  block movement, bridges funnel armies into crossbow fire.
- **Abilities combine.** The lancer charges (+3 after moving 3+),
  the mage's ember splashes and tests resistance, the warden's
  bulwark shields adjacent allies, the medic mends 12 HP, and
  speed +4 over a foe strikes twice.
- **An enemy that thinks in forecasts.** Each enemy scores every
  reachable tile against every target with the same numbers the
  player reads — kills, wounded prey and your medic first, counters
  feared, cover valued — then advances on the shrine or the nearest
  banner when no shot is worth taking.
- **Campaign structure.** Four maps with escalating verbs (rout /
  seize / defend / boss), reinforcements, par turns, a 1–3 star
  rating, and unlocks + stars persisted in `localStorage`.
- **Feel.** Animated marches along the previewed path, projectiles,
  crits, damage floaters, a battle log that explains every miss,
  turn banners, a turn-order strip, undo-move, pause and mute.

## Controls

Open `game/index.html` in a desktop browser (or serve `game/`
statically). Mouse: click unit → blue tile moves, red tile attacks,
green tile heals; click an enemy to inspect its threat zone.
Keyboard: **Tab** next unit, **arrows/WASD + Enter** cursor orders,
**E** end turn, **U** undo move, **P** pause, **M** mute.

## Layout

- `game/index.html` — page, sidebar (turn order, unit card, forecast,
  orders, battle log) and overlays
- `game/src/board.js` — terrain rules and the battle grid
- `game/src/units.js` — class rosters, weapons, abilities
- `game/src/pathfinding.js` — move ranges, paths, threat zones
- `game/src/combat.js` — forecast, resolution, splash, expected value
- `game/src/campaign.js` — the four maps and win/lose rules
- `game/src/enemy-ai.js` — forecast-scored enemy activations
- `game/src/render.js` — canvas terrain, silhouettes, overlays
- `game/src/audio.js` — synthesised WebAudio cues and music
- `game/src/main.js` — flow, input, phases, `?shot=1..4` poses
- `screenshots/` — four real 1280×800 renders of the game running
- `main.ts` — the hand-in program (Node 22 stdlib only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
