# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Kamprett92/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Kamprett92/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — The Great Turkey Escape.** A turkey is about to become Thanksgiving dinner, so it runs: 800 metres of farmyard, a farmer pounding along behind it, a glowing oven to jump, carving knives falling from the sky and screaming across the field, corn to grab, and one feather shield that blocks a hit. Reach the forest gate and you are free; let the farmer catch you and you are dinner.

A complete HTML5 Canvas 2D game, hand-drawn in code with zero network requests and no libraries: title screen, a run in play with a HUD (score, distance, hearts, shield), pause, and end screens for both outcomes — CAUGHT! and ESCAPED! — each with a restart. Three lanes, jump and double-flap, ducking behind the hay bales, difficulty that ramps with distance, synthesized WebAudio bleeps, and deterministic `?shot=` modes for screenshots.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Or just open `game/index.html` — the game loads only its own files.

Controls: **↑ ↓ / W S** switch lane · **SPACE** jump / double-flap · **SHIFT / X** duck behind the hay · **P** pause · click the field to hop · **R** restart after an ending.

---

<sub>Entered on [make.fun](https://make.fun/?ref=t1yg6scf&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
