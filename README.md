# Emberfall Isle — a tiny survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/harryypotterzz/makefun-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/harryypotterzz/makefun-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Make.fun competition `best-survival-game-20261130-2200` — $100 prize pool.
Deadline: 2 December 2026, 05:00 WIB.
Bounty page: https://make.fun/bounty/best-survival-game-20261130-2200

A complete, original survival game that plays offline in a desktop browser
from its own files. You are Rin, a castaway on a small island. Gather wood,
stone and berries by day, build a campfire and a shelter, eat to stay alive,
and keep the wolves back with your torch until dawn. Survive 3 nights to win.

## Play it

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server 8123 --directory game
# open http://localhost:8123/
```

No network requests, no build step, no assets: all art is drawn on canvas
and all sounds are synthesized with WebAudio. The island is grown from a
fixed seed (`20261130`), so every run plays the same island.

## Controls

| Key | Action |
| --- | ------ |
| WASD / Arrows | Move (Shift to sprint) |
| E | Gather / chop / mine / pick — or rest in your shelter at night |
| Q | Eat a berry (+30 food, +4 health) |
| 1 | Build a campfire (3 wood + 2 stone) — light keeps wolves back |
| 2 | Build a shelter (5 wood + 2 stone) — rest until dawn |
| Space | Swing your torch at wolves |
| P | Pause |
| R | Play again after winning or losing |

## Rules of the island

- **Day / night:** a full cycle lasts 100 seconds; the first 60% is daylight.
- **Health & hunger:** hunger drains steadily; at zero hunger your health
  drains. Berries restore food. Standing by a lit campfire slowly heals you.
- **Gathering:** trees give wood, rocks give stone, bushes give berries.
  Each node holds 3 charges and regrows at dawn.
- **Wolves:** they come out at night and hunt you. A lit campfire keeps
  them circling outside its light; two torch hits scare one off.
- **Winning:** reach the dawn of day 4. **Losing:** your health hits zero.

## Screenshots

`?shot=1` day gathering, `?shot=2` night by the campfire, `?shot=3` a built
camp at dusk, `?shot=4` wolves closing in — each sets a fixed scene for the
screenshots in `screenshots/`.

## Files

- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/*.js` — the whole game, plain static files.
- `screenshots/` — 4 real renders of the game's own code.

## License

MIT — see `LICENSE`.
