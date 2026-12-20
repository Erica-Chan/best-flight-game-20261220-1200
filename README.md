# best-flight-game-20261220-1200

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Erica-Chan/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Erica-Chan/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Emberline Rescue — Water Bomber.** Fires are creeping through the pine
valley toward Emberline Town, and you fly the valley's yellow water bomber.
Take off from Pinefield Strip, skim Mirror Lake low and slow to scoop a full
tank, line up on a smoke column and drop the curtain — leading the fire,
because the water lands ahead of you and the wind pushes it sideways — then
bring her home and land once every fire is out. Three sorties (Calm Valley,
Crosswind Ridge, Ember Storm) with rising wind, fuel and town-threat pressure;
a real flight model with throttle discipline, stall, crosswind drift, hull
damage and graded landings; huge ALT/SPD/HDG instruments, compass strip,
water/fuel/threat gauges, valley minimap and procedural engine, wind and drop
sound. Bright midday chase view over a projected alpine valley with a lake,
pine forest, town and snow-capped ridges. Keyboard and mouse, no network, no
libraries — plain canvas and ES modules under `game/`.

Controls: `W`/`S` throttle · `↑`/`↓` pitch · `←`/`→` or `A`/`D` bank · mouse
steers · `Space`/`F` drop water · `Shift` brake · `P` pause · `R` restart ·
`M` mission board · `1`–`3` pick mission. Rotate at 38 m/s, scoop below 18 m
between 34–78 m/s, mind the stall below 30 m/s, and grease the landing under
64 m/s for the best grade.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Hand-in (what the grader runs): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

Source layout: `game/src/config.js` missions and valley layout, `sim.js` the
flight, scoop, drop and fire model, `world.js` valley dressing and the
chase-camera projection, `render.js` the scene and the bomber, `hud.js`
instruments and screens, `input.js` keyboard and mouse, `audio.js` procedural
sound, `main.js` the loop and screenshot poses.

---

<sub>Entered on [make.fun](https://make.fun/?ref=96p1ekwa&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
