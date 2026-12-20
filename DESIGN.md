# Caltech Simulator: design system

How the game looks, sounds and reads, and where each choice lives in the code. An unofficial, walkable Caltech.
When this file and the code disagree, the code is right and this file needs fixing.

## Principles

- **A place, not a diagram.** Streets, footprints and terrain are real. Everything on top is simplified until it
  reads at a glance from 20 to 60 metres.
- **Painted by hand.** Nothing looks machine made: outlines are cut unevenly, cloth bunches, leaves are tufts.
- **One sun, one palette.** Every material reads the same light and the same colours, so time of day and weather
  change the whole picture together.
- **The interface stays out of the way.** White pills with a black edge, bold text, one accent colour.

## The world

### Light and finish (`src/look.js`, `src/sky.js`, `src/post.js`, `src/shadow.js`)

- One designed sun on Pasadena's real path, cool sky fill, warm bounce from the ground, distance haze.
- The picture is finished in this order: rough outlines, sun shafts and a soft glow, a film curve, a warm grade,
  a light vignette, fine grain.
- **Outlines** are cut in small uneven steps, as if with scissors; everything between them stays smooth. The step
  is about 0.16% of the picture's height, so it looks the same at any size. Lettering on buildings is kept crisp.
- Two sun shadow maps: a sharp one that follows the player and a wide one behind it.
- After dark: windows and lamps glow warm (`window` `#ffc27a`), lamps pool light on the ground, stars come out,
  fireflies replace the dust motes.

### World palette (`palette` in `src/look.js`)

| Use | Hex | Use | Hex |
|---|---|---|---|
| Stucco, old campus | `#e6d3ae` | Lawn | `#70885a` |
| Cast stone trim | `#f0e4ca` | Park | `#6b8556` |
| Base course | `#c9b48e` | Open ground | `#86896a` |
| Clay tile | `#a9674b` | Walks | `#c3baa9` |
| White concrete (Beckman, 1960s) | `#f1ece0` | Paving | `#a19c98` |
| Modern panel | `#cfc6b6` | Steps | `#c2b8a5` |
| Flat roof | `#dcd6ca` | Asphalt | `#6d7078` |
| Glass | `#3d4a52` | Curb | `#b9b2a4` |
| Brick | `#a3553b` | Soil | `#8a6a4a` |
| Wood | `#7a5236` | Water | `#4f7f7c` |
| Metal / dark metal | `#8d9296` / `#4a4b4d` | Tree trunk | `#645b50` |

Leaves: broadleaf `#8a9f5c`, oak `#758d52`, olive `#9aa582`, palm `#84955c`, conifer `#5f7d5a`,
jacaranda `#a796cf`.

Real Caltech materials, pushed a little warmer and more saturated than photos. Shade keeps its hue. A landmark
takes its colours from this palette or stays close to it; it adds no textures and no materials of its own.

### Sky, time and weather (`src/sky.js`)

- The game opens at a random time of day. A full day passes in 24 minutes.
- The sky is keyed by hour: deep navy night, a peach and violet dawn (about 6:20), clear blue midday, a golden
  late afternoon (about 5:10 pm), an orange sunset (about 6:20 pm), a pink afterglow (about 7:10 pm).
- Brushed streaks of cloud high up, heaped clouds along the skyline, the San Gabriel Mountains to the north.
- Six kinds of weather, all real Pasadena weather, each moving on to a likely next one:

| Kind | Shown as | What it does |
|---|---|---|
| `clear` | Clear | Little cloud, full sun |
| `clouds` | Scattered clouds | Half cover, sun nearly full |
| `marine` | Marine layer | Overcast, heavy haze, weak sun |
| `rain` | Rain | Rain streaks, wet ground, dim |
| `storm` | Thunderstorm | Heavy rain, strong wind, thunder and flashes |
| `santaana` | Santa Ana wind | Cloudless, very windy, warm haze |

### Plants (`src/trees.js`, `src/shrubs.js`)

- A tree crown is a handful of round clumps; each clump is a shell of leaf cards that face the camera, every card
  its own green. Never loose triangles.
- Hedges, bushes, beds and wall vines are made of the same leafy puffs, so all greenery reads as one hand.
- Six kinds of tree: broadleaf, oak, olive, palm, conifer, jacaranda.

### Water and fire (`src/water.js`, `src/flame.js`, `src/fx.js`)

- Every pond, stream and fountain shares one water material: shallows near the bank, a white foam edge, rings
  round each splash. Fountain jets and drops fly on real arcs.
- The rocket flame is solid shapes in painted steps: white, yellow, orange, red at the edges. No smoke puffs.
- One particle system for sparks, leaves, splashes and vapour; rain is streaks that travel with the camera.

### People (`src/character.js`)

- A big head on a small body. Two small flat oval eyes set low and wide, a blush, a small smile; no eyebrows, no
  nose, no eye highlights.
- Arms and legs are one skin over a skeleton, so elbows and knees bend and never look jointed.
- Puffy college jacket with a plain "C" (not the official seal), straight trousers, round dark shoes. Cloth
  bunches above the hem and creases at the shoulders.
- Choices (`LOOKS`): 6 skin tones, 8 hair colours, 15 hairstyles, 8 jacket colours, 5 trouser colours. The default
  jacket is orange. Add new hairstyles at the end of the list, because a saved look stores the style's position.
- The rocket pack shows only while flying. Switching it off in mid-air opens a parachute.

### Getting around (`MODES` in `src/player.js`)

| Mode | Speed (m/s) | Fast (m/s) | Notes |
|---|---|---|---|
| Walk | 3.1 | 7.2 | Shift runs |
| Skip | 4.6 | 6.8 | |
| Bike | 8.5 | 14 | Rings a bell on mounting; keeps rolling without input |
| Scooter | 7.0 | 11 | Keeps rolling without input |
| Fly | 13 | 34 | Rocket boosters; Space climbs, C sinks |

### Sound (`src/audio.js`)

Every sound is synthesised; there are no audio files. Music is a quiet generative piano (slow seventh chords under
a wandering pentatonic line) and is off until the player turns it up.

## The interface (`src/style.css`, `src/ui.js`, `index.html`)

### The one pattern

Every bar, chip, panel, notice, prompt and speech bubble is the same object:

```css
background: #fff; color: #111;
border: 2px solid #000; border-bottom-width: 4px;   /* thicker at the bottom */
border-radius: 99px;                                /* pills; panels use 16 to 24px */
```

- **No shadows and no blur.** A panel never dims or blurs the game, except the centred sheets, which lay a faint
  brown wash (`rgb(58 30 14 / .3)`) behind them.
- **Selected** is orange with an inner black ring: `background: var(--orange); box-shadow: inset 0 0 0 2px #000`.
- **Hover** is `#eee` (or `#e2e2e2` on a grey `#f0f0f0` button).
- **Focus** is a 3px orange outline, 3px away from the control.
- Round buttons are 34px across, 40 to 42px on touch screens.

### Colours

| Token | Hex | Used for |
|---|---|---|
| `--orange` | `#ff6c0c` | The one accent: selected items, focus rings, the player's arrow, main landmarks on the map |
| white / black | `#fff` / `#000` | Every bar and panel, and its edge |
| text | `#111` | Text on white |
| `--ink` | `#3a2a1e` | The loading card's text and edges, names on the map |
| `--paper` | `#fff6e6` | The loading card, touch controls, the halo round map names, the place banner |
| divider | `#e6e6e6` | Lines between rows in a panel |

### Type

One family, **Inter**, loaded from Google Fonts as a variable font (weights 100 to 900). Letters on buildings are
modelled, not type.

| Where | Weight and size |
|---|---|
| Body | 400, 15px, line height 1.45 |
| Labels in bars, prompts, notices | 800, 13.5 to 14.5px |
| Clock | 900; weather beside it 700 at 0.87em |
| Panel title | 800, 16px |
| Loading title | 800, 25px, letter spacing -0.02em |
| Place banner | 300, 28 to 54px, uppercase, letter spacing 0.24em, cream, no shadow |
| Key caps | 600, 12.5px |
| Credit line | 11px, white at 72% |

### Parts

- **Top left: minimap.** A 168px circle with a 2px black edge (114px on phones). A small white "N" disc with a 3px
  black ring rides the rim and always points north. The place name sits centred beneath in white, weight 400.
- **Top centre: time and weather** in one pill. The clock shows every minute.
- **Top right: Menu** pill. It opens a small panel under itself (216px wide), not a centred dialog.
- **Bottom centre: travel bar.** Five round icon buttons (walk, skip, bike, scooter, fly) with the current mode's
  name in bold to the right. The selected one is an orange circle.
- **Controls bar.** Shows above the travel bar for the first ten seconds or until the player acts.
- **Key caps** (`kbd`): white, 26px high, 2px `#111` edge with a 3px bottom, 6px corners. Hidden on touch screens.
- **Prompt** ("E" plus what it does): a pill above the travel bar, key cap first.
- **Notices** slide in under the Menu button: a bold line and an optional quieter line.
- **Speech bubbles**: 16px corners, with a tail that carries the outline on.
- **Panels** (Controls, Character, Settings, Journal): a title and a round X. Rows are a bold label on the left and
  the control on the right. In Controls the description is on the left and the keys are flush right.
- **Place banner.** Only main landmarks, Bechtel and the undergraduate houses are named across the screen as the
  player arrives.
- **Loading screen.** A turning 3D model of the campus fills the page; a cream card at the bottom left lists what
  is loading. There is no title screen: the game starts as soon as it is ready.
- **Credit.** "Not affiliated with Caltech. © OpenStreetMap contributors" stays at the bottom right while playing.

### Phones

Left thumb moves (a stick appears where it lands), right thumb looks, round cream buttons do the rest. Layout
changes at 720px wide and at 480px high; safe-area insets are respected. Motion is cut for people who ask for
reduced motion.

## The map (`src/map.js`, `src/places.js`)

Drawn from the shapes, not from the 3D ground, so it stays sharp at any zoom.

| Use | Hex |
|---|---|
| Land | `#e6e3d1` |
| Green (lawns, parks, fields) | `#D3DCA8` |
| Paths | `#f8f2e3` |
| Path and road edges | `#cbc4ae` |
| Roads | `#b4b1a9` |
| Paving | `#d9d4c8` |
| Water | `#9cc3c4` |
| Named buildings / other buildings | `#ecd3a4` / `#e2d2b2` |

- **Main landmarks** (`MAIN` in `src/places.js`): bold name, orange dot. **Other places**: weight 400, smaller
  name, smaller brown dot (`#7a5236`). Every dot has a hairline of white round it; the name is centred just below.
- Names are dark brown with a cream halo. Streets are lettered along themselves.
- The big map zooms and drags; more places appear as you zoom in. A few landmarks (`LATER`) wait for the first
  zoom step. Its title, search box and X share one pill that floats over the map.
- The player is an orange arrow with a cream edge.

## Place

- Origin 34.1378 N, 118.1250 W. +x east, +z south, metres, y = 0 at the origin's ground.
- Bounds: 34.1313 to 34.1443 N, 118.1328 to 118.1172 W (1.44 km square): Del Mar to past California Blvd, Lake
  side to Hill Ave.
- Ordinary buildings are kept to four floors at most so the landmarks stand out.
- The first visit starts on Beckman Mall, across the lawn from Beckman Auditorium and facing it. After that the
  game opens where the player left off.

## Budgets

- Frame: about 10 ms at the start point on a laptop at pixel ratio 2.
- One landmark: at most 20k triangles and 3 draw calls, one merged geometry, the shared material. A fountain's
  spray counts as 2 of those draw calls.
- Quality (`Q` in `src/main.js`), chosen automatically and adjustable in Settings:

| Preset | Pixels | Pixel ratio | Effects | Anti-aliasing | Grass |
|---|---|---|---|---|---|
| Low | 0.9 million | 1 | off | none | off |
| Medium | 2.1 million | 1.6 | on | 2 samples | on |
| High | 4.2 million | 2 | on | 4 samples | on |

## Always

- Clearly unofficial: no Caltech seal or logos, and "Not affiliated with Caltech" stays visible.
- The OpenStreetMap credit stays visible in the game and the README.
- Photographs and other people's models are for looking at, never for importing.
