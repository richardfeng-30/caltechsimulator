// buildings.js: every ordinary building, extruded from its OSM footprint, batched into 250 m chunks that share one
// facade shader. STYLES describes the real ones; unnamed ones get an archetype by size and place.
import * as THREE from "three";
import { U, CHUNKS, palette as C, casts } from "./look.js";
import { toPts, hash, area, inside, closest, heightOf, Grid } from "./geom.js";

const CHUNK = 250;
// win: 0 punched, 1 arched ground floor, 2 ribbon, 3 curtain wall, 4 vertical fins, 5 blank
const ARCH = {
  mission: {
    wall: C.stucco,
    trim: C.trim,
    roof: C.roof,
    tile: C.tile,
    win: 1,
    ww: 1.25,
    gap: 1.75,
    wh: 0.56,
  },
  mid: {
    wall: "#e9e0cd",
    trim: "#f4eedf",
    roof: C.roof,
    win: 4,
    ww: 1.1,
    gap: 0.7,
    wh: 0.7,
  },
  modern: {
    wall: C.panel,
    trim: "#e2dacb",
    roof: C.roof,
    win: 2,
    ww: 2.2,
    gap: 0.25,
    wh: 0.5,
  },
  glass: {
    wall: "#b9b4a8",
    trim: "#ddd8cc",
    roof: "#cbc7bd",
    win: 3,
    ww: 1.5,
    gap: 0.12,
    wh: 0.86,
  },
  dorm: {
    wall: "#dfc9a2",
    trim: C.trim,
    roof: C.roof,
    tile: C.tile,
    win: 0,
    ww: 1.2,
    gap: 1.6,
    wh: 0.5,
  },
  parking: {
    wall: "#cdc5b6",
    trim: "#ddd6c8",
    roof: "#c4beb3",
    win: 2,
    ww: 5,
    gap: 0.4,
    wh: 0.42,
  },
  shop: {
    wall: "#bfb5a3",
    trim: "#a49a88",
    roof: "#9f988b",
    win: 0,
    ww: 1.8,
    gap: 3.4,
    wh: 0.3,
  },
  house: {
    wall: "#e6dcc6",
    trim: "#f6f0e2",
    roof: "#8f8577",
    win: 0,
    ww: 1.1,
    gap: 1.9,
    wh: 0.46,
  },
};
const ID = {
  // id -> [archetype, overrides]; name renames it in the game, tiled keeps the tiled roof over a landmark's own walls
  w30086690: ["modern", { name: "Broad Center for the Biological Sciences" }],
  w30086723: ["mid", { win: 2 }],
  w30086726: [
    "mid",
    { name: "The Mabel and Arnold Beckman Laboratories of Behavioral Biology" },
  ],
  w30086730: ["mid", { name: "Ramo Auditorium" }],
  w30086749: ["modern", { wall: "#d8c4a4" }],
  w30086758: ["mid", {}],
  w30086767: ["mid", { wall: "#d9d0be" }],
  w30086769: ["mid", {}],
  w30086775: ["glass", { wall: "#c9c1b0" }],
  w44634949: ["mid", { win: 5 }],
  w44634950: ["modern", {}],
  w44634965: ["mid", {}],
  w44634969: ["mid", { win: 2 }],
  w44634973: [
    "modern",
    { name: "Cahill Center for Astronomy and Astrophysics" },
  ],
  w44634983: ["shop", {}],
  w44634987: ["shop", { wall: "#b3a78f" }],
  w44634991: ["mission", {}],
  w44635008: ["modern", { wall: "#dccfb6" }],
  w160068426: ["mission", { h: 3.4 }],
  w45094662: ["mission", { name: "Browne Dining Hall" }],
  w44635027: ["mission", { name: "Parsons-Gates Hall of Administration" }],
  w44635060: ["mission", { name: "Dabney Hall" }],
  w44635057: [
    "mission",
    { name: "Ronald and Maxine Linde Hall of Mathematics and Physics" },
  ],
  ...Object.fromEntries(
    ["w123323785", "w123323786", "w123323788"].map((id) => [
      id,
      ["mission", { name: "Norman Bridge Laboratory of Physics" }],
    ]),
  ),
  w44635054: ["shop", { wall: "#d8ccb4", win: 4, ww: 2.4, gap: 2.4 }],
  w44635056: ["mid", { win: 4 }],
  w44635062: ["mid", {}],
  w44635071: ["mission", { win: 0 }],
  w44635077: ["mission", { win: 0 }],
  w44635063: ["mid", { win: 2 }],
  w44635065: ["mid", { win: 2 }],
  w44635196: ["parking", {}],
  w30794560: ["parking", {}],
  w30794564: ["parking", {}],
  w45095035: ["mission", {}],
  w1047787606: [
    "glass",
    { name: "Chen Neuroscience Building", wall: "#c9b79a" },
  ],
  w1058026917: ["glass", { wall: "#d2c6b0" }],
  w1478497309: [
    "glass",
    {
      name: "Resnick Sustainability Institute",
      wall: "#a98a62",
      trim: "#c7a77b",
    },
  ],
  r10138079: ["modern", { wall: "#e0d3ba", win: 3, gap: 0.5 }],
  r10129302: ["mission", { name: "Fleming Hovse", tiled: 1 }],
  r10130305: ["mission", { name: "Ricketts Hovse", h: 10, tiled: 1 }],
  w32735459: ["mission", { name: "Dabney Hovse", h: 10, tiled: 1 }],
  w32735471: ["mission", { name: "Blacker Hovse", h: 9.8, tiled: 1 }], // the four south houses spell it with a v
  w32735362: ["dorm", { h: 7.4 }],
  w32735342: ["dorm", { h: 7.4 }],
  w32735305: ["dorm", { h: 7.4 }],
  r9162392: ["dorm", { win: 0 }],
  r333928: ["mission", {}],
  r364262: ["dorm", { h: 7.6 }],
  w45095034: ["shop", {}],
  w30794553: ["parking", {}],
};
const OLD = (x, z) => x > -262 && x < 262 && z > -5 && z < 205; // the 1920s-30s campus
const HOUSE_WALLS = [
    "#e9dcc0",
    "#d9c7a3",
    "#cfd2c0",
    "#e7cfae",
    "#d5dadb",
    "#c9a67e",
    "#f0e8d8",
    "#b9c0ab",
  ],
  HOUSE_ROOFS = [
    "#8d8273",
    "#77706a",
    "#a3654a",
    "#9a7a5e",
    "#b5603c",
    "#6e6a66",
  ];

class Batch {
  constructor() {
    this.P = [];
    this.N = [];
    this.C = [];
    this.F = [];
    this.S = [];
    this.W = [];
  }
  v(p, n, c, f, s, w) {
    this.P.push(p[0], p[1], p[2]);
    this.N.push(n[0], n[1], n[2]);
    this.C.push(c[0], c[1], c[2]);
    this.F.push(...f);
    this.S.push(...s);
    this.W.push(...w);
  }
  quad(p, uv, n, c, top, kind, s = NS, w = NW) {
    for (const i of [0, 1, 2, 0, 2, 3])
      this.v(
        p[i],
        n,
        c,
        [uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, top, kind],
        s,
        w,
      );
  }
  mesh(material) {
    const g = new THREE.BufferGeometry(),
      f = (n, a, k) =>
        g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f("position", this.P, 3);
    f("normal", this.N, 3);
    f("color", this.C, 3);
    f("aFac", this.F, 4);
    f("aStyle", this.S, 4);
    f("aWin", this.W, 4);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
const NS = [3.6, 0, 1, 0],
  NW = [5, 0.5, 0, 0];
const lin = (hex, k = 1) => {
  const c = new THREE.Color(hex);
  return [c.r * k, c.g * k, c.b * k];
};
const outward = (a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz) || 1;
  return [dz / L, 0, -dx / L];
};
export function inset(r, d) {
  return r.map((p, i) => {
    const n1 = outward(r[(i - 1 + r.length) % r.length], p),
      n2 = outward(p, r[(i + 1) % r.length]);
    let mx = n1[0] + n2[0],
      mz = n1[2] + n2[2];
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const k = d / Math.max(0.5, mx * n1[0] + mz * n1[2]);
    return [p[0] - mx * k, p[1] - mz * k];
  });
}
function walls(B, r, y0, y1, base, col, kind, s, w) {
  const top = y1 - base,
    bay = s[2];
  for (let i = 0; i < r.length; i++) {
    const a = r[i],
      b = r[(i + 1) % r.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.05) continue;
    const n = Math.max(0, Math.floor((L - 1) / bay)),
      o = (L - n * bay) / 2,
      v0 = y0 - base;
    B.quad(
      [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      [
        [-o, v0],
        [L - o, v0],
        [L - o, top],
        [-o, top],
      ],
      outward(a, b),
      col,
      top,
      kind,
      [s[0], s[1], bay, n * bay],
      w,
    );
  }
}
function cap(B, rings, y, col, up = 1) {
  const V = THREE.Vector2,
    ct = rings[0].map((p) => new V(p[0], p[1])),
    hs = rings.slice(1).map((r) => r.map((p) => new V(p[0], p[1]))),
    all = [ct, ...hs].flat();
  for (const f of THREE.ShapeUtils.triangulateShape(ct, hs))
    for (const i of f)
      B.v([all[i].x, y, all[i].y], [0, up, 0], col, [0, 0, 0, 0], NS, NW);
}

export function buildBuildings(data, roofs, heightAt, skip) {
  const chunks = new Map(),
    grid = new Grid(16),
    records = [];
  for (const b of data.buildings) {
    const rings = b.rings.map(toPts),
      outer = rings[0],
      A = area(outer),
      g = [];
    outer.forEach((p, i) => {
      const q = outer[(i + 1) % outer.length],
        n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4));
      for (let k = 0; k < n; k++)
        g.push(
          heightAt(
            p[0] + ((q[0] - p[0]) * k) / n,
            p[1] + ((q[1] - p[1]) * k) / n,
          ),
        );
    });
    g.sort((x, y) => x - y);
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (const [x, z] of outer) {
      x0 = Math.min(x0, x);
      z0 = Math.min(z0, z);
      x1 = Math.max(x1, x);
      z1 = Math.max(z1, z);
    }
    const j = hash(b.id),
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      house = A < 420 && !b.name,
      shed = house && A < 60,
      old = OLD(cx, cz);
    const [an, ov] = ID[b.id] || [
      house || (/House/.test(b.name || "") && A < 420)
        ? "house"
        : old
          ? "mission"
          : b.kind === "apartments" || b.kind === "dormitory"
            ? "dorm"
            : A > 900
              ? "modern"
              : "shop",
      {},
    ];
    const st = { ...ARCH[an], ...ov };
    if (an === "house") {
      st.wall = HOUSE_WALLS[Math.floor(j * 8)];
      st.roof = HOUSE_ROOFS[Math.floor(hash(b.id + "r") * 6)];
    }
    const roof = roofs[b.id],
      low = heightOf(b, A),
      h = skip.has(b.id) ? st.h || b.h : st.h || low.h; // a landmark's own file works from the mapped height
    const base = g[g.length >> 1],
      foot = g[0] - 0.8,
      top = base + h,
      pitch = an === "house" ? 0.45 : 0.4;
    const rec = {
      id: b.id,
      name: st.name || b.name,
      rings,
      base,
      top,
      h,
      pitch: roof ? pitch : 0,
      rise: roof ? roof.m * pitch : 0,
      box: [x0, z0, x1, z1],
      cx,
      cz,
      area: A,
    };
    records.push(rec);
    grid.add(rec, x0, z0, x1, z1);
    const own = skip.has(b.id);
    if (own && !(st.tiled && roof)) continue;
    const key = `${Math.floor(cx / CHUNK)},${Math.floor(cz / CHUNK)}`;
    if (!chunks.has(key)) chunks.set(key, new Batch());
    const B = chunks.get(key),
      wall = lin(st.wall, 0.95 + j * 0.1),
      trim = lin(st.trim);
    const fh = house ? 3 : h / (low.floors || 1),
      bay = st.ww + st.gap * (house ? 0.9 + j * 0.5 : 1);
    const s = [fh, st.ww, bay, 0],
      w = [shed ? 5 : st.win, st.wh, j * 91.7, an === "house" ? 0 : 1];
    if (roof) {
      if (!own)
        for (const r of rings) walls(B, r, foot, top, base, wall, 1, s, w);
      const t = roof.t,
        rc = lin(an === "house" ? st.roof : st.tile || C.tile, 0.93 + j * 0.14),
        y0 = top - 0.6 * pitch,
        e1 = new THREE.Vector3(),
        e2 = new THREE.Vector3();
      for (let i = 0; i < t.length; i += 9) {
        const p = [0, 3, 6].map((k) => [
          t[i + k] / 10,
          y0 + (t[i + k + 2] / 10) * pitch,
          t[i + k + 1] / 10,
        ]);
        e1.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
        e2.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
        const n = e1.cross(e2).normalize();
        if (n.y < 0) n.negate();
        const na = n.toArray();
        for (const q of p) B.v(q, na, rc, [0, 0, 0, 3], NS, NW);
      }
      if (an !== "house") {
        const o = inset(outer, -0.6),
          f = lin(C.wood, 0.9);
        for (let i = 0; i < outer.length; i++) {
          const k = (i + 1) % outer.length;
          B.quad(
            [
              [outer[i][0], top - 0.02, outer[i][1]],
              [outer[k][0], top - 0.02, outer[k][1]],
              [o[k][0], y0 - 0.02, o[k][1]],
              [o[i][0], y0 - 0.02, o[i][1]],
            ],
            null,
            [0, -1, 0],
            f,
            0,
            0,
          );
        }
      }
    } else {
      const par = top + (A > 80 ? 0.9 : 0.2),
        ins = rings.map((r) => inset(r, 0.35));
      for (const r of rings) walls(B, r, foot, par, base, wall, 1, s, w);
      for (const r of ins)
        walls(B, [...r].reverse(), top, par, base, trim, 2, NS, NW);
      rings.forEach((r, k) => {
        const q = ins[k];
        for (let i = 0; i < r.length; i++) {
          const n = (i + 1) % r.length;
          B.quad(
            [
              [r[i][0], par, r[i][1]],
              [r[n][0], par, r[n][1]],
              [q[n][0], par, q[n][1]],
              [q[i][0], par, q[i][1]],
            ],
            null,
            [0, 1, 0],
            trim,
            0,
            0,
          );
        }
      });
      cap(B, ins, top, lin(st.roof, 0.94 + j * 0.12));
      if (A > 380) {
        // plant on the roof: boxes that break the skyline
        let seed = j;
        const rnd = () => (seed = (seed * 9301 + 0.49297) % 1);
        for (let i = 0, n = Math.min(7, (2 + A / 500) | 0); i < n; i++) {
          const x = x0 + (x1 - x0) * (0.15 + 0.7 * rnd()),
            z = z0 + (z1 - z0) * (0.15 + 0.7 * rnd()),
            a = 1.2 + rnd() * 2.6,
            d = 1.2 + rnd() * 2.2,
            hh = 1 + rnd() * 1.7;
          if (
            ![
              [-a, -d],
              [a, -d],
              [a, d],
              [-a, d],
            ].every(([u, v]) => inside(rings, x + u, z + v))
          )
            continue;
          const r = [
              [x - a, z - d],
              [x + a, z - d],
              [x + a, z + d],
              [x - a, z + d],
            ],
            col = lin(i % 2 ? "#aaa69c" : "#c3bcae");
          walls(B, r, top, top + hh, base, col, 2, NS, NW);
          cap(B, [r], top + hh, col);
        }
      }
    }
  }
  const material = facade(),
    group = new THREE.Group();
  let triangles = 0;
  for (const B of chunks.values()) {
    const m = casts(B.mesh(material));
    triangles += B.P.length / 9;
    group.add(m);
  }
  return {
    group,
    grid,
    records,
    byId: new Map(records.map((r) => [r.id, r])),
    stats: { buildings: records.length, chunks: chunks.size, triangles },
  };
}

// Height of the walkable top of a building at (x, z): flat, or rising in from the eave.
export function roofAt(b, x, z) {
  if (b.roofAt) return b.roofAt(x, z);
  if (!b.pitch) return b.top;
  let d = 1e9;
  for (const r of b.rings)
    for (let i = 0; i < r.length; i++) {
      const c = closest(x, z, ...r[i], ...r[(i + 1) % r.length]);
      if (c[2] < d) d = c[2];
    }
  return b.top + Math.min(b.rise, Math.sqrt(d) * b.pitch);
}

function facade() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: {
      ...U,
      uTrim: { value: new THREE.Color(C.trim) },
      uGlass: { value: new THREE.Color(C.glass) },
    },
    vertexShader: /* glsl */ `attribute vec4 aFac, aStyle, aWin; varying vec3 vWorld, vN, vCol; varying vec4 vFac; flat varying vec4 vStyle, vWin;
      void main() { vWorld = position; vN = normal; vCol = color; vFac = aFac; vStyle = aStyle; vWin = aWin; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${CHUNKS}
      uniform vec3 uTrim, uGlass; varying vec3 vWorld, vN, vCol; varying vec4 vFac; flat varying vec4 vStyle, vWin;
      void main() {
        vec3 n = normalize(vN), col = vCol, view = normalize(cameraPosition - vWorld), glow = vec3(0.0); float u = vFac.x, v = vFac.y, top = vFac.z, kind = vFac.w, refl = 0.0, ao = 1.0;
        if (kind > 2.5) { // clay tile or shingle courses, following the slope
          vec2 dn = normalize(n.xz + 1e-5); float along = dot(vWorld.xz, vec2(-dn.y, dn.x)), down = dot(vWorld.xz, dn); float fw = max(fwidth(along), fwidth(down)) * 3.0;
          float det = 1.0 - smoothstep(0.1, 0.9, fw), rows = fract(down / 0.42), cols = abs(fract(along / 0.34) - 0.5) * 2.0;
          vec2 id = vec2(floor(along / 0.34), floor(down / 0.42));
          col *= 1.0 + det * ((noise(id * 5.0 + 0.5).r - 0.5) * 0.34 - 0.30 * smoothstep(0.72, 1.0, rows) - 0.22 * cols * cols); col *= 0.9 + 0.26 * fbm(vWorld.xz * 0.5);
        } else if (kind > 0.5) {
          vec2 sw = abs(n.x) > abs(n.z) ? vWorld.zy : vWorld.xy;
          float fw = max(fwidth(u), fwidth(v)) + 1e-4, detail = 1.0 - smoothstep(0.10, 0.42, fw); col = worn(col, sw, fw);
          { vec4 w = noise(sw * 1.3) - 0.5, e = noise(sw * 6.0 + 40.0) - 0.5; u += (w.r * 0.12 + e.r * 0.035) * detail; v += (w.g * 0.12 + e.g * 0.035) * detail; }   // nothing is quite level or plumb: sills, frames and cornices wander by a few centimetres
          ao = mix(0.72, 1.0, smoothstep(-0.2, 2.2, v));
          col = mix(col, col * vec3(0.82, 0.78, 0.72), 1.0 - smoothstep(0.6 - fw, 0.6 + fw, v));
          if (kind < 1.5) {
            float fh = vStyle.x, ww = vStyle.y, bay = vStyle.z, span = vStyle.w, type = vWin.x, fl = floor(v / fh), fy = v - fl * fh, inst = vWin.w;
            float cor = smoothstep(top - 0.62 - fw, top - 0.62 + fw, v); col = mix(col, uTrim, cor * inst); ao *= 1.0 - 0.28 * inst * smoothstep(top - 1.15, top - 0.62, v) * (1.0 - cor);
            col *= 1.0 - 0.13 * detail * inst * step(0.5, fl) * (1.0 - smoothstep(0.05, 0.05 + fw, abs(fy - 0.08)));
            if (type < 4.5) {
              float wh = fh * vWin.y, sill = fh * (type > 2.5 && type < 3.5 ? 0.06 : 0.27), cell = floor(u / bay), cx = (fract(u / bay) - 0.5) * bay;
              bool arch = type > 0.5 && type < 1.5 && fl < 0.5; if (arch) { sill = 0.15; wh = fh * 0.72; }
              vec2 c0 = vec2(cx, fy - sill - wh * 0.5), hs = vec2(ww, wh) * 0.5, q = abs(c0) - hs; float d = max(q.x, q.y);
              if (arch) { float ar = hs.x; float yy = c0.y - (hs.y - ar); d = yy > 0.0 ? length(vec2(c0.x, yy)) - ar : max(q.x, -c0.y - hs.y); }
              float on = step(0.0, u) * step(u, span) * step(0.1, v) * step(v, top - 0.95) * step((fl + 1.0) * fh - 0.2, top + fh * 0.2);
              float glass = (1.0 - smoothstep(-fw, fw, d)) * on, frame = (1.0 - smoothstep(-fw, fw, d - 0.13)) * on - glass;
              // the pane sits back in the wall: slide it against the view to fake the reveal
              vec3 t = normalize(cross(vec3(0, 1, 0), n)); vec2 par = vec2(dot(view, t), view.y) / max(dot(view, n), 0.25) * 0.2; vec2 q2 = abs(c0 + par * vec2(1.0, 1.0)) - hs; float rev = smoothstep(-0.05, 0.02, max(q2.x, q2.y)) * detail;
              float mull = (1.0 - smoothstep(0.02, 0.02 + fw, min(abs(c0.x), abs(c0.y - wh * 0.16)))) * detail;
              vec4 r = noise(vec2(cell, fl) * 7.0 + vWin.z + 0.5); float blind = step(0.62, r.g) * step(c0.y, hs.y) * smoothstep(-0.01, 0.01, c0.y - hs.y + wh * r.b * 0.8);
              vec3 pane = mix(uGlass * (0.55 + 0.5 * r.a), uTrim * 0.62, blind * 0.8); pane = mix(pane, uTrim * 0.55, mull * 0.8); pane = mix(pane, col * 0.5, rev * 0.85);
              vec3 near = mix(mix(col, uTrim * 0.96, frame * (0.35 + 0.65 * inst)), pane, glass), far = mix(col, uGlass * 0.8 + col * 0.12, on * min(1.0, ww * wh / (bay * fh)) * 0.75);
              col = mix(far, near, detail); refl = glass * (1.0 - blind * 0.6) * (1.0 - rev) * detail;
              float litUp = step(1.0 - 0.46 * uLamp, r.r) * uLamp; vec3 warm = mix(vec3(1.0, 0.60, 0.26), vec3(1.0, 0.82, 0.56), r.b);
              glow = warm * litUp * mix(on * ww * wh / (bay * fh) * 0.5, glass * (1.0 - rev) * (0.55 + 0.45 * smoothstep(-hs.y, hs.y, c0.y)) * (1.0 - mull * 0.6), detail) * 1.25;
            }
          }
        } else col *= 0.9 + 0.2 * fbm(vWorld.xz * 0.6);
        if (!gl_FrontFacing) n = -n;
        vec3 c = lit(col, n, vWorld) * ao;
        if (refl > 0.0) { vec3 r = reflect(-view, n); float fr = 0.16 + 0.84 * pow(1.0 - max(dot(view, n), 0.0), 3.0); vec3 sky = mix(horizonColor(r), uSkyMid, smoothstep(0.0, 0.4, r.y)) * smoothstep(-0.25, 0.1, r.y);
          c = mix(c, sky * 0.62, refl * fr * 0.5); c += uSunTint * pow(max(dot(r, uSunDir), 0.0), 350.0) * refl * 2.5; }
        gl_FragColor = vec4(fog(c, vWorld) + glow, rough(vWorld, 70.0));
      }`,
  });
}
