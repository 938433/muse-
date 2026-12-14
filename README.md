[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/938433/muse-/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/938433/muse-/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)# Reel Legends 🎣

A tiny, polished browser fishing game: three minutes to sunset, three fishing
spots, twelve species to discover, a catch log that tracks the day's earnings,
and a gear shop that turns those earnings into a better cast. Somewhere in the
Deep Trench, a legend is circling.

**Play it:** open `game/index.html` in any modern browser, or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no dependencies, no assets, no network requests. Every pixel is
drawn on `<canvas>` and every sound is synthesized live with WebAudio.

## How to play

1. **Spot & cast** — pick Sunny Shallows, Reed Bay or Deep Trench (keys `1`–`3`):
   each spot changes which species can bite and how fast. Hold `Space` (or press
   & hold mouse / touch) to charge the cast, release to throw — farther reaches
   deeper, rarer water.
2. **Read the bite** — nibbles are teases that dip the bobber. When it plunges
   and the **“!”** pops, tap fast to set the hook.
3. **Reel** — hold to reel, release to ease off. Keep the line-tension needle
   inside the green zone while the fish surges and thrashes at the surface:
   pinned at maximum, the line frays and snaps; slack for too long, and the
   fish takes its line back.
4. **Log & upgrade** — every catch is counted in the catch log with its weight
   and earnings. Spend them in the gear shop (keys `Q` / `W` / `E`): a carbon
   rod casts into deeper water, glow bait hurries the bite, braided line widens
   the safe tension zone.

## Features

- **12 species** from Sunny Perch to the Legendary Starwhale, each with its own
  hand-drawn look, weight range, fight strength and score value
- **Depth-based ecology** — spot + cast power decide what can bite
- **Tension mini-game** with surging fish, stamina, line-fray danger, combo
  multipliers for clean streaks, and a fish that thrashes on the line
- **Living sunset** — sky, sun, water, reeds, rocks, birds, clouds, a dock
  lantern and fading-in stars shift across the 3-minute run
- **Synthesized audio** — casts, splashes, bites, shop chimes and catch jingles
- **Keyboard, mouse and touch**, pause (`P`), mute, personal-best tracking,
  end-of-run collection summary

## Structure

```
game/index.html        page + HUD (score, spots, catch log, gear shop)
game/css/style.css     layout, panels, overlays
game/js/fish-data.js   species catalogue, fishing spots, gear, bite odds
game/js/audio.js       WebAudio sound engine + effects
game/js/fish-art.js    hand-drawn fish & bobber
game/js/scene.js       sunset scene: sky, water, dock, angler, line
game/js/game.js        rules & state machine: cast → bite → reel → log
main.ts                hands game/ + screenshots/ in, writes dossier.json
vendor/makefun-game.ts make.fun dossier library, copied from the kit unchanged
screenshots/           real gameplay captures (first by name is the cover)
```

## License

MIT — see `LICENSE`.
