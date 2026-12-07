# LINEBREAKER

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yuumu2/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yuumu2/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

[View the competition on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Floodlight Cup** is a 6v6 soccer tournament for desktop browsers. Take Northlight FC through three 90-second-per-half matches against Harbor Dockers, Redline Athletic and Velvet Albion.

From this directory, run `node serve.ts` and open `http://localhost:8080`. Press Space or click Kick Off.

| Control | Action |
| --- | --- |
| WASD or arrows / Shift | Run / sprint |
| Left mouse with the ball | Tap for a ground pass, hold for a lofted pass |
| Left mouse without the ball | Tap to select near the cursor, hold to press |
| Right mouse | Charge and release a shot, or hold to call a second presser |
| Q / E | Push Up / Drop Shape |
| 1 / 2 at full Tempo | Overdrive Wave / Second Wind |
| 1 / 2 / 3 and A / D at half-time | Formation and Team Talk |
| Space, P or Esc, M | Advance, pause, mute |

Thread completed passes between defenders to build a Move Chain. Double up on the carrier or pin them against the touchline to drain Composure. At full Tempo, spend it on a burst of power or recover tired legs.

Run `node serve.ts --capture` to refresh the 768×480 PNGs and their captions in `shots.json`. The command opens the four `?stage=1` through `?stage=4` scenes in a local Chromium-family browser. Set `MAKEFUN_CHROME` to specify its path.
