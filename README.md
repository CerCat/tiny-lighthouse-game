[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/CerCat/tiny-lighthouse-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/CerCat/tiny-lighthouse-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Clockwork Lighthouse — a point and click adventure

A complete point and click game for the [make.fun bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
"Make the best point and click game". You are Mara, the new keeper of
Greyhook Light. The great lamp is dark, a storm is coming, and a ship is
holding offshore waiting for your light.

- **Three painted scenes.** The rain-slicked shore, the keeper's room, the
  lamp room — every pixel drawn in code, no image files.
- **A real adventure chain.** Find the brass key, oil the lamp, crack the
  lens cabinet (the keeper's note knows the numbers: 4 gulls, 1 boat,
  3 stars), seat the prism, strike the match — before the ship turns back.
- **Classic verbs.** Left-click to walk and use, right-click to look,
  click an inventory object then a hotspot to use it on something. Tab
  cycles hotspots, Enter uses one, 1–6 picks inventory, H hints, M mutes,
  R restarts.
- **A living world.** Rain, drifting clouds, a flickering fireplace,
  a ship that waits on a ten-minute clock, and Mara herself walking the
  rooms with her lantern. Synthesized WebAudio sounds, no audio files.
- **A fair ending.** Light the lamp to win (stars for few clicks and no
  hints); let the ship turn back and you keep everything you found.

**Plays anywhere, offline.** Static files under `game/`, no build step, no
network request: serve the folder and open `index.html` in desktop Chrome.

## How the puzzle chain fits together

1. Shore: the rowboat hides a **brass key**; the crate holds an empty
   **oil can**. The key opens the lighthouse door.
2. Keeper's room: the desk drawer holds **matches** and the keeper's
   **note**; the oil drum fills the can. The fireplace lights with a match.
3. Lamp room: pour the oil into the great lamp, open the lens cabinet
   with the code from the note (**4-1-3**), seat the **prism** in the
   housing, strike a match — and the beam sweeps out to sea.

The hint button (or H) always points at the next step. The gull on the
shore knows the first number, if you ask it twice.

## Screenshots

Four real renders of the game's own code (`?shot=` stages the state; the
ship timer is paused for the shot): the title over the shore, the keeper's
room mid-game with two objects in the pack, the lens-cabinet dials, and
the lit lamp with the beam sweeping out to sea.

## Files

- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the
  output dir and writes `dossier.json` with the vendored make.fun library.
- `game/index.html`, `game/style.css`, `game/src/` — the game.
  `state.js` holds the pure puzzle logic (exercised headlessly by the
  project's `test-play.js`: 18 checks, full solution path plus dead ends);
  `scenes.js` holds the scenes and hotspot actions; `render.js` paints
  everything; `sound.js` synthesizes every sound; `main.js` wires input.
- `vendor/makefun-game.ts` — copied from the kit unchanged.
