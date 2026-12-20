# Notes for coding agents

Caltech Simulator is a walkable, stylised Caltech in the browser. It is an unofficial fan project. Read `README.md`
for what the game does and `DESIGN.md` for the look, the palette and the budgets. This file is how to work in it.

## Run and look

```bash
python3 tools/serve.py 5390
```

Open http://localhost:5390. There is no build step, no bundler and nothing to install: plain ES modules, with
three.js r170 vendored in `vendor/` and wired up by the import map in `index.html`. Do not add npm packages or a
bundler. `python3 tools/build.py` only copies the site into `dist/` (git-ignored) for hosting.

You can see your own work. The server accepts snapshots from the page:

- The game page sets `window.toolkit`: `player, world, sky, env, game, ui, camera, renderer, places` and helpers
  `go(x, z, y)`, `look(yaw, pitch)`, `step(n, dt)`, `weather(kind)`, `info()`, `bench(n)` and
  `await toolkit.snap('name')`, which writes `.snaps/name.png` (git-ignored). Open the PNG and look at it.
- `labs/landmark.html?only=<name>` shows landmarks alone with a free camera:
  `toolkit.view([x, y, z], [tx, ty, tz], hour, weather)`, then `toolkit.snap(...)`. `toolkit.info()` reports build
  failures, triangles and draw calls.
- World metres: +x east, +z south (north is -z), y up. Weather kinds: `clear, clouds, marine, rain, storm, santaana`.
- `?q=low|medium|high` sets quality. The game saves state in `localStorage` under keys starting `td.`
  (`td.at` is the last position): clear them after a test, or the next load starts where your test ended.

Before you call a change done: run `python3 tools/check.py`, reload, read the browser console for errors, look at a
snapshot, and for anything in the HUD or menus check a phone-sized window (375 × 812) as well as desktop.

## Where things are

`README.md` ("How it is put together") lists every module. The short version: `src/main.js` builds the world and
runs the loop, `src/ui.js` and `src/style.css` are the HUD and menus, `src/player.js` and `src/character.js` are the
player and everyone else, `src/sky.js` is time and weather, `src/landmarks/` has one file per landmark.

## Code style

- All scripts and the stylesheet are formatted with Prettier 3.7.4 on its default settings (`.prettierrc.json`
  is empty on purpose; `.prettierignore` leaves out vendored code, data, Markdown and HTML). After editing, run
  `npx prettier@3.7.4 --write .` or let your editor's Prettier do it. GitHub fails a pull request that is not
  formatted. This is a tool you run, not a dependency: the game itself still installs nothing.
- Shader code lives in template strings, which Prettier leaves alone, so those lines are still long and dense.
  In them, **never add a `//` comment in the middle of a line**: it comments out the rest of the line.
- Make small, exact edits, and keep a change to what it is about.
- Run `python3 tools/check.py` before you call anything done. It parses every script, checks every import, the
  landmark registry, the map data and the pages, and catches a comment that swallows code. GitHub runs the same
  check on every pull request. It cannot see: there is no test suite beyond it, so you still have to look.
- HUD and menu styling follows one system (see `.paper`, `#tips`, `kbd` in `src/style.css`): white background,
  black 2px border with a thicker bottom edge, pill or rounded corners, bold Inter text, no shadows, orange
  (`--orange`) for the selected item.

## Landmarks

`src/landmarks/README.md` is the contract, and its last section ("How to build or fix one") is the way of working:
follow it for any "add this building" or "this building looks wrong" task. In short: one file per landmark,
registered in `src/landmarks/index.js`, one merged geometry, at most 20k triangles and 3 draw calls, no textures,
no new materials, no lights. Shared facts about a building go in `ID` in `src/buildings.js`. Because each landmark
is its own file, several agents can work on different landmarks at once without touching the same file.

Model from photographs you look at; never import a photo, a third-party model or map tiles into the repository.

## Map data

`data/caltech.json` and `data/roofs.json` are generated. Do not edit them by hand: change `tools/bake_caltech.py`
or `tools/bake_roofs.py` (needs `shapely`) and run it. `data/raw/` is a download cache and is git-ignored. The
baked files come from OpenStreetMap and are under the ODbL; the code is MIT.

## Rules that are not negotiable

- Keep "Not affiliated with Caltech" and the "© OpenStreetMap contributors" credit visible in the game and the README.
- No official Caltech seal or logos. The jacket carries a plain "C".
- Do not copy code, shaders, assets, data, names or UI from other campus simulators.
- Do not commit, push or rewrite history unless the person you are working for asks. Never put a real email
  address, name or key into a file.
