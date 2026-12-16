# Landmark contract

One file per landmark, `src/landmarks/<name>.js`, already registered in `index.js`:

```js
export default function build(ctx) { ...; return object3D; }   // world metres: +x east, +z south (north is -z), y up
```

`ctx`: `THREE, data, records, byId (Map id -> record), building (the record it replaces), heightAt(x, z), palette,
paint, mergeGeometries, area, inside(rings, x, z), closest, material, water, casts`.
A record is `{ id, name, rings: [[[x, z], ...], ...holes], base (pad height), top, h, box: [x0, z0, x1, z1], cx, cz }`.

- Colour every part with `paint(geometry, '#hex', { glow })` and merge them all into ONE geometry drawn with
  `material`. `paint` also makes the geometry non-indexed and drops uv, so anything painted merges with anything else.
  `glow: 0..1` makes a part shine warm at night: use it for window panes and lamps. Call `computeVertexNormals()`
  only if you changed vertices; BoxGeometry etc. already have good normals.
- Water surfaces: a separate flat mesh with `water` as its material (set a y a few cm above what is under it).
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
  - `spots: { name: { x, y, z, yaw } }` named points the game uses.
- Coplanar faces z-fight: keep trims, signs and panes 3 to 5 cm proud. The ground is a 6 m lattice and slopes gently
  south: start walls about 1 m below `base`.

See it: `http://127.0.0.1:5390/labs/landmark.html?only=<name>` then, in the page,
`toolkit.view([x, y, z], [tx, ty, tz], hour)` and `await toolkit.snap('<name>-1')`, which writes `.snaps/<name>-1.png`.
`toolkit.info()` reports failures, triangles and draw calls; `?only=` omitted builds every landmark.
