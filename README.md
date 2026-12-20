# Caltech Simulator

A walkable, 1:1 stylised Caltech in your browser. Wander around Turtle Pond, swing by Red Door, fly over Caltech Hall.

Not affiliated with Caltech.

## Run it

```bash
python3 tools/serve.py 5390
```

Then open http://localhost:5390. There is no build step and nothing to install. It needs a browser with WebGL 2.

## Controls

| Keys           | Action                                                                                                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W A S D, mouse | Move, look (scroll to zoom)                                                                                                                                                 |
| Shift          | Run, or go faster on anything                                                                                                                                               |
| Space          | Jump. Press again in the air, or after stepping off a roof, to fly                                                                                                          |
| 1 2 3 4        | Walk, skip, bike, scooter                                                                                                                                                   |
| F              | Rocket boosters on or off. Space climbs, C sinks. Switched off in mid-air, a parachute opens and lets you down slowly: steer with W A S D, or press Space or F to fly again |
| E              | Do the thing on screen                                                                                                                                                      |
| Q, R           | Wave, ring the bell                                                                                                                                                         |
| S              | Brake                                                                                                                                                                       |
| J, M, Esc      | Journal, map (zoom and drag, search for a place, or click anywhere to go there), menu                                                                                       |

On a phone: left thumb moves, right thumb looks, buttons do the rest.

The main controls also show along the bottom for ten seconds at the start, or until you do something. Music is off until you
turn it up in Settings.

The first visit starts on Beckman Mall. After that the game opens where you left off.

## Things to do

- **Turtle Pond:** feed the turtles.
- **Caltech Hall:** take the lift up, take a frozen pumpkin from the crate, aim for the target. Try it after dark.
- **Murder Alley:** a timed run from Annenberg to Red Door. Also worth trying after dark.
- **Fleming Cannon:** light the fuse.
- **Everywhere:** squirrels. Walk up slowly.

## Publish it

```bash
python3 tools/build.py
```

This fills `dist/` with a plain static site (about 3 MB). Any free static host works: GitHub Pages, Cloudflare Pages,
Netlify or itch.io. Keep the OpenStreetMap credit visible.

## How it is put together

- `src/main.js` loads the data, builds the world and runs the loop. `src/ui.js` is every menu and the HUD. `src/map.js` draws the map (zoom, drag, names); the main landmarks are listed in `src/places.js`.
- `src/loading.js` is the loading screen: the list is in `index.html`, the 3D model of campus behind it is built in
  `src/model.js` and drawn by `src/model-view.js` in a worker, so it keeps moving while the page is busy.
- `src/look.js` holds the palette and the shared lighting. `src/sky.js` holds time of day and weather.
- `src/water.js` draws every pond and fountain. `src/flame.js` draws the rocket exhaust.
- `src/trees.js` draws trees and bushes; `src/shrubs.js` turns hedges, beds and vines into leafy puffs for it.
- `src/character.js` is everyone on campus: face, hairstyles (add new ones at the end of `LOOKS.style`), clothes, poses. The parachute's canopy and harness are here too; `src/player.js` opens it, strings its lines and sets how fast it sinks (`SINK`).
- `src/landmarks/` has one file per landmark, or per group of houses that share a style. Its README explains how to add
  another.
- `labs/landmark.html` shows landmarks with a free camera (`?only=turtle-pond`).
- `tools/bake_caltech.py` rebuilds `data/caltech.json` from OpenStreetMap and USGS. `tools/bake_roofs.py` (needs
  `shapely`) rebuilds the hip roofs.
- `DESIGN.md` is the design system: the look, the palettes, the interface and the budgets.

## Working with a coding agent

`AGENTS.md` tells a coding agent how to run, check and change the project (Claude Code reads it through `CLAUDE.md`).
To add or fix a building, `src/landmarks/README.md` has the rules and a step-by-step way of working.

Before opening a pull request, run the check (it needs Python 3 and Node 20 or newer, and installs nothing):

```bash
python3 tools/check.py
```

The code is formatted with Prettier on its default settings. Format what you changed with:

```bash
npx prettier@3.7.4 --write .
```

GitHub runs both on every pull request.

## Accuracy

Streets, paths, footprints and terrain come from real data. The landmarks listed in `src/landmarks/` were modelled
by hand from photographs; backs and courtyards that no photo shows are guesses. Other buildings have generic facades.
They are kept to four floors at most, lower than some really are, so that the landmarks stand out (`heightOf` in
`src/geom.js`). Many trees are scattered by rule, and the clutter in Murder Alley (pipes, tanks,
dumpsters) is invented along the real service road.

## Licence

- **Code:** MIT, see `LICENSE`. That covers the game's own code and the campus toolkit it started from.
- **Map data:** `data/caltech.json` and `data/roofs.json` are derived from OpenStreetMap and are made available
  under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), not MIT. If you publish
  a changed copy of them, it must stay under the ODbL and keep the credit.
- **Names:** "Caltech" and the names of its buildings belong to their owners. The licence does not cover them, and
  this project is not affiliated with or endorsed by Caltech.

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the ODbL.
- Terrain: USGS 3D Elevation Program (public domain).
- [three.js](https://threejs.org) r170, MIT (`vendor/three/LICENSE`).
- [Inter](https://fonts.google.com/specimen/Inter), loaded from Google Fonts, SIL Open Font License.
- Started from the campus toolkit, MIT (`LICENSE`).
