# Landmark contract

One file per landmark, `src/landmarks/<name>.js`, registered in `index.js` with the map ids it replaces (one file may
replace several, like `south-houses.js`):

```js
export default function build(ctx) { ...; return object3D; }   // world metres: +x east, +z south (north is -z), y up
```

`ctx`: `THREE, data, records, byId (Map id -> record), building (the record it replaces), heightAt(x, z), palette,
paint, mergeGeometries, area, inside(rings, x, z), closest, material, water, body, spray, landing, tiles, casts, leafy`.
`leafy` plants greenery in the same painted style as the trees: `puff(x, y, z, r, h, c)` for a bush,
`row(a, b, w, y0, y1, c)` for a hedge between two points, `box(x0, z0, x1, z1, y0, y1, c)` for a clipped bed.
A record is `{ id, name, rings: [[[x, z], ...], ...holes], base (pad height), top, h, box: [x0, z0, x1, z1], cx, cz }`.

- Colour every part with `paint(geometry, '#hex', { glow })` and merge them all into ONE geometry drawn with
  `material`. `paint` also makes the geometry non-indexed and drops uv, so anything painted merges with anything else.
  `glow: 0..1` makes a part shine warm at night: use it for window panes and lamps. Lettering gets `glow: -1`
  (or `-1 - glow` if it is lit), which keeps it crisp: every other outline is cut unevenly on purpose (src/post.js). Call `computeVertexNormals()`
  only if you changed vertices; BoxGeometry etc. already have good normals.
- Water surfaces: a separate flat mesh with `water` as its material (set a y a few cm above what is under it). Its geometry must come
  from `body({ shapes, holes, rocks, drops, kind, foam })(geometry)`, which measures the distance to every bank and rock, so the shader
  can draw shallows, foam and the rings round each splash. `src/water.js` explains the options.
- Fountains: `spray([{ p, v, y, w, n, splash, mist }])` draws jets and drops on real arcs, all on the GPU. Give `body` the same landing
  points as `drops`. This counts as 2 draw calls.
- Budget: 20k triangles and 3 draw calls per landmark. No textures, no new materials, no lights. Shadows are automatic.
- Return value may carry `obj.userData`:
  - `trees: [{ x, z, kind, s }]`, kind one of broad, oak, olive, palm, conifer, jacaranda; s = scale (1 = olive 6 m,
    broad/oak 9 m, palm 16 m, conifer 12 m). The engine draws them. Do not model trees yourself.
  - `keep: [ring, ...]` (a ring, or a list of rings with holes) areas where the engine must not scatter its own trees.
  - `paint: [{ rings, color, under, mask }]` flat ground colour (plazas, beds, lawns). `under: true` paints beneath the
    mapped paths. `mask`: '#0ff' paving (default), '#f00' lawn (grass grows), '#00f' bare.
  - `solids: [{ rings, base, top }]` extra things you cannot walk through and can stand on (walls, plinths, rock rims,
    benches). The replaced building's footprint already collides up to `building.top`: change `building.top`,
    `building.base` or `building.rings`, or set `building.roofAt = (x, z) => y`, if your model differs (an arcade the player should
    be able to walk into must not be inside `rings`).
  - `lamps: [{ x, y, z }]` positions that get a pool of light at night.
  - `spots: { name: { x, y, z, yaw, pitch } }` named points the game uses. `main.js` lists which spot each place on the map
    sends you to; without one you arrive on the nearest path.
- If you change `building.rings`, set `building.plan = building.rings` first: the map draws `plan`.
- `shell.js` is a kit for ordinary buildings: walls with rows of windows along a footprint, arcades, walk-through
  passages (`tunnel`, before `walls`), outdoor steps, balustrades, lettering, roof plant, solar panels, tables. Most of the newer landmarks use it.
- Shared facts go in `ID` in `src/buildings.js`, because landmarks are built in parallel: height `h`, a better `name`, and
  `tiled: 1` to keep the generated clay-tile roof over your own walls.
- Coplanar faces z-fight: keep trims, signs and panes 3 to 5 cm proud. The ground is a 6 m lattice and slopes gently
  south: start walls about 1 m below `base`.

See it: `http://127.0.0.1:5390/labs/landmark.html?only=<name>` then, in the page,
`toolkit.view([x, y, z], [tx, ty, tz], hour)` and `await toolkit.snap('<name>-1')`, which writes `.snaps/<name>-1.png`.
`toolkit.info()` reports failures, triangles and draw calls; `?only=` omitted builds every landmark.
