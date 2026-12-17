# Caltech Simulator: design

An unofficial, walkable Caltech.

## Your answers (verbatim)
1. **Campus:** Caltech
2. **Landmarks:** Caltech Hall, Turtle Pond, Beckman Auditorium, Beckman Mall, The Athenaeum, Olive Walk, Red Door Cafe, Annenberg Center, Sherman Fairchild Library
3. **Look and feel:** "cinematic lighting and cozy, nostalgic open-world aesthetics. stylized realism, cartoon character with a big head and small body. use rubik for the font. dynamic weather."
4. **What the player does:** "the player can walk (shift to run), skip, bike, scooter, and fly (with rocket boosters on the back). jumping off a building and pressing space also causes the player to fly."
5. **Only at Caltech:** "turtles at the turtle pond, throwing frozen pumpkins off of caltech hall, murder alley (the route through industrial zone between annenberg and red door), squirrels, fleming cannon firing."
6. **Phones:** yes
7. **Host:** "i will figure it out later"

## Reading of the look
- **Light:** low warm sun, long soft shadows, cool sky fill, haze, gentle bloom and sun shafts. The game opens at
  a random time of day. A full day passes in 24 minutes.
- **Colour:** real Caltech materials pushed a little warmer and more saturated than photos. Shade keeps its hue.
- **Nostalgia:** film-like curve with lifted warm blacks, light vignette, fine grain, soft generative piano.
- **Foliage:** smooth rounded clumps in two or three flat tones with leafy edges, never loose triangles. Hedges, bushes
  and wall vines are made of the same puffs.
- **Sky:** brushed streaks high up, heaped clouds along the skyline.
- **People:** head about 38% of their height. Two small flat oval eyes set low and wide, a blush, a small smile; no
  eyebrows, nose or eye highlights. Puffy college jacket with a plain "C" (not the official seal), straight trousers,
  round dark shoes. Arms and legs are one skin over a skeleton, so they bend and never look jointed.
- **Weather:** clear, scattered cloud, marine layer, rain, thunderstorm, Santa Ana wind. All are real Pasadena weather.

## Palette
| Use | Hex |
|---|---|
| Stucco, old campus | `#e6d3ae` |
| Cast stone trim | `#f0e4ca` |
| Clay tile | `#b5603c` |
| White concrete (Beckman, 1960s) | `#f1ece0` |
| Modern panel | `#cfc6b6` |
| Glass | `#3d4a52` |
| Lawn | `#70885a` |
| Walks | `#c3baa9` |
| Asphalt | `#6d7078` |
| Olive leaf | `#9aa582` |
| Oak leaf | `#758d52` |
| Caltech orange (accent) | `#ff6c0c` |
| UI ink / paper | `#3a2a1e` / `#fff6e6` |

## Place
- Origin 34.1378 N, 118.1250 W. +x east, +z south, metres, y = 0 at the origin's ground.
- Bounds: 34.1313 to 34.1443 N, 118.1328 to 118.1172 W (1.44 km square): Del Mar to past California Blvd, Lake side to Hill Ave.
- Red Door is in the Hameetman Center; Murder Alley runs from Annenberg (107, -218) south past Steele, Jorgensen and
  the Facilities shops to Red Door (99, 50).

## Budgets
Frame ~10 ms at spawn on a laptop at dpr 2. One landmark: 20k triangles, 3 draw calls. Phones: half-size textures, one shadow map.
