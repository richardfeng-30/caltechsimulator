// Norman Bridge Laboratory of Physics (Bertram Goodhue, 1922-25): East Bridge with its entrance tower and the diamond-patterned
// blind wall of the lecture hall, West Bridge to match, the Annex between them, and the long arcade that fronts them and
// Linde Hall. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const WALL = "#e6d9bd",
  BASE = "#c9bda2",
  STONE = "#c6b797",
  DEEP = "#a4957a",
  TRIM = "#b5a78a",
  PANE = "#3d474b",
  BAR = "#e4dcc8",
  ARC = "#dccba8",
  FLOOR = "#a8907a";

export default function build(ctx) {
  const { THREE, byId, heightAt: y, material } = ctx,
    K = kit(ctx, 149),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, night, rnd, lantern, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const east = byId.get("w123323785"),
    west = byId.get("w123323786"),
    annex = byId.get("w123323788"),
    b = 0.5,
    T = b + 13.5,
    TT = b + 17.6,
    TA = b + 10.9,
    E0 = rect(-93, 138, -75, 177.4),
    W0 = rect(-134.7, 138, -117.2, 176.8);
  for (const [r, ring, top] of [
    [east, E0, T],
    [west, W0, T],
    [annex, annex.rings[0], TA],
  ]) {
    r.plan = r.rings;
    r.rings = [ring];
    r.base = b;
    r.top = top - 0.7;
    r.pitch = 0;
    r.roofAt = () => top - 0.7;
  }
  const deep = { w: 1.05, d: 0.3, mx: 1, my: 3, pane: PANE, bar: BAR },
    trio = (u) =>
      [
        [1.7, 2.3],
        [6, 2],
        [9.2, 1.8],
      ].map(([h, t]) => ({ u, y: b + h, h: t, g: night(), ...deep })),
    hid = (e) => (u) => {
      const p = e.f.at(u, 0, 0.5);
      return (
        ctx.inside([E0], p[0], p[2]) ||
        ctx.inside([W0], p[0], p[2]) ||
        ctx.inside(annex.rings, p[0], p[2])
      );
    };
  // the mouldings every front shares, and the carved panel and pierced vents over a pair of windows
  const trim = (es, t) => {
    H.band(es, b - 3.2, b + 0.9, 0.1, BASE, { open: "sb" });
    H.band(es, b + 0.9, b + 1.08, 0.16, TRIM);
    H.band(es, b + 4.95, b + 5.2, 0.16, TRIM);
    H.band(es, t - 2.4, t - 2.25, 0.08, TRIM);
    H.band(es, t - 1.35, t - 1.12, 0.2, TRIM);
    H.band(es, t - 1.12, t - 0.92, 0.4, STONE);
    H.band(es, t - 0.1, t, 0.06, STONE);
    for (const e of es)
      for (let h = b - 2.6; h < b + 0.8; h += 0.62)
        slab(e.f, 0, e.L, h, h + 0.05, 0.1, 0.112, DEEP, { open: "stb" });
  };
  const carve = (f, u) => {
    slab(f, u - 1.42, u + 1.42, b + 8.14, b + 9.06, 0, 0.05, STONE);
    for (const s of [-1, 1]) {
      H.fan(f, u + s * 0.72, b + 8.28, 0.5, 5, ["#d6c9ab", DEEP, TRIM], {
        w: 0.04,
      });
      H.stroke(
        f,
        u + s * 1.3,
        b + 8.25,
        u + s * 1.3,
        b + 8.95,
        0.07,
        0.07,
        DEEP,
      );
    }
    for (const s of [-0.86, 0.86]) {
      slab(
        f,
        u + s - 0.5,
        u + s + 0.5,
        b + 11.36,
        b + 11.94,
        0.015,
        0.03,
        "#5a5244",
        { open: "stb" },
      );
      H.lattice(
        f,
        u + s - 0.5,
        u + s + 0.5,
        b + 11.36,
        b + 11.94,
        4,
        2,
        STONE,
        { w: 0.05, t: 0.07 },
      );
    }
  };
  const pair = (f, l) => {
    for (const u of l) carve(f, u);
    return l.flatMap((u) => [...trio(u - 0.86), ...trio(u + 0.86)]);
  };

  // ---- East Bridge: u runs north from the garden corner on the east front
  const VE = [4.1, 10.5];
  {
    const es = H.walls([E0], {
      self: east,
      foot: b - 3.2,
      top: T,
      col: WALL,
      at: (e) => {
        if (e.side === "E")
          return [
            ...pair(e.f, VE),
            ...trio(15.2),
            ...[27.6, 31.4, 35.2].map((u) => ({
              u,
              y: b + 1.7,
              h: 2.3,
              g: night(),
              ...deep,
              w: 1.2,
            })),
          ];
        if (e.side === "S") return [...pair(e.f, [3.9, 14.1]), ...trio(9)];
        return H.row(e, { step: 3.6, m: 1, y: 0, w: 1, h: 1, skip: hid(e) })
          .flatMap((o) => trio(o.u))
          .filter((o) => e.side !== "N" || o.y < b + 3 || o.y > b + 8);
      },
    });
    trim(es, T);
    H.flat([E0], T - 0.7, T, { trim: STONE });
  }
  {
    const f = frame(-75, 177.4, "E"),
      u0 = 25.5,
      u1 = 37.9;
    slab(f, u0 - 0.12, u1 + 0.12, b + 5.5, b + 10.9, 0, 0.04, "#d8cbae", {
      open: "b",
    });
    H.lattice(f, u0, u1, b + 5.55, b + 10.85, 10, 5, TRIM, {
      w: 0.045,
      t: 0.055,
      dot: "#85785f",
    });
    for (const u of [38.5])
      slab(f, u, u + 0.8, b + 5.2, T - 1.35, 0, 0.22, WALL);
  }
  {
    // the tower: a panelled door, a carved window over a swag, and another between pilasters under a shell crest
    const R = rect(-82, 152.7, -72.9, 160.4),
      f = frame(-72.9, 160.4, "E"),
      c = 3.85,
      es = H.walls([R], {
        self: east,
        foot: b - 3.2,
        top: TT,
        col: WALL,
        at: (e) =>
          e.side === "E"
            ? [
                {
                  u: c,
                  y: b - 0.55,
                  w: 1.75,
                  h: 3,
                  d: 0.6,
                  mx: 1,
                  my: 2,
                  pane: "#54382a",
                  bar: "#2f1f17",
                  g: 0.15,
                },
                {
                  u: c,
                  y: b + 6.1,
                  w: 1.05,
                  h: 2.3,
                  d: 0.35,
                  mx: 1,
                  my: 3,
                  pane: PANE,
                  bar: BAR,
                  g: 0.6,
                },
                {
                  u: c,
                  y: b + 13.15,
                  w: 1.1,
                  h: 2.1,
                  d: 0.35,
                  mx: 1,
                  my: 3,
                  pane: PANE,
                  bar: BAR,
                  g: 0.5,
                },
                {
                  u: c,
                  y: b + 3.2,
                  w: 1.1,
                  h: 1.4,
                  d: 0.3,
                  mx: 1,
                  my: 1,
                  pane: PANE,
                  bar: BAR,
                  g: 0.4,
                },
              ]
            : e.side === "S"
              ? [
                  {
                    u: 3,
                    y: T + 0.3,
                    w: 1.05,
                    h: 1.5,
                    d: 0.25,
                    mx: 1,
                    my: 1,
                    pane: PANE,
                    bar: BAR,
                  },
                ]
              : [],
      });
    for (const e of es) {
      slab(e.f, -0.1, e.L + 0.1, b - 3.2, b + 0.9, 0, 0.1, BASE, {
        open: "sb",
      });
      for (const [a, d, w, col] of [
        [b + 4.95, b + 5.2, 0.16, TRIM],
        [T - 1.35, T - 1.12, 0.2, TRIM],
        [T - 1.12, T - 0.92, 0.4, STONE],
        [TT - 1.5, TT - 1.3, 0.18, TRIM],
        [TT - 1.3, TT - 1.1, 0.38, STONE],
        [TT - 0.1, TT, 0.06, STONE],
      ])
        slab(e.f, -w, e.L + w, a, d, 0, w, col, { open: "s" });
    }
    H.flat([R], TT - 0.6, TT, { trim: STONE });
    for (const s of [-1, 1]) {
      const j = (a, d, y0, y1, w, col = STONE) =>
        slab(
          f,
          Math.min(c + s * a, c + s * d),
          Math.max(c + s * a, c + s * d),
          y0,
          y1,
          0,
          w,
          col,
          { open: "b" },
        );
      j(0.9, 1.4, b - 1.2, b + 2.95, 0.22);
      j(0.55, 0.85, b + 5.75, b + 8.7, 0.14);
      j(0.95, 1.2, b + 6.2, b + 11, 0.08);
      j(0.6, 0.95, b + 12.6, b + 15.35, 0.2);
      j(1, 1.2, b + 13, b + 15, 0.1);
      const q = f.at(c + s * 3.3, 0, -0.25);
      lathe(
        [q[0], T - 0.92, q[2]],
        [q[0], T, q[2]],
        [
          [0.5, 0],
          [0.5, 0.25],
          [0.36, 0.4],
          [0.36, 0.7],
          [0.24, 0.9],
          [0.1, 1.2],
        ],
        6,
        STONE,
      );
    }
    slab(f, c - 1.5, c + 1.5, b + 2.45, b + 2.9, 0, 0.3, STONE);
    slab(f, c - 1.1, c + 1.1, b + 8.5, b + 8.75, 0, 0.22, STONE);
    for (let i = 0; i < 9; i++) {
      const a = -1 + i * 0.25;
      lathe(
        f.at(c + a * 1.05, b + 5.6 - (1 - a * a) * 0.62, 0),
        f.at(c + a * 1.05, b + 5.6 - (1 - a * a) * 0.62, 1),
        [
          [0.26, 0],
          [0.2, 0.14],
          [0, 0.2],
        ],
        6,
        i % 2 ? STONE : DEEP,
      );
    }
    H.fan(f, c, b + 8.9, 0.62, 7, ["#d6c9ab", DEEP, STONE], { w: 0.1 });
    slab(f, c - 1.05, c + 1.05, b + 9.9, b + 10.9, 0, 0.06, STONE);
    H.lattice(f, c - 0.95, c + 0.95, b + 9.98, b + 10.82, 5, 2, DEEP, {
      w: 0.08,
      t: 0.06,
    });
    slab(f, c - 1.15, c + 1.15, b + 15.28, b + 15.5, 0, 0.26, STONE);
    H.fan(f, c, b + 15.5, 0.72, 9, ["#d6c9ab", DEEP, STONE], { w: 0.16 });
    for (const s of [-1, 1]) {
      const q = f.at(c + s * 0.95, b + 15.5, 0.16);
      H.urn(q[0], q[1], q[2], 0.5, STONE);
      const l = f.at(c + s * 1.75, b + 1.6, 0.42);
      lantern(...l, 0.8, [0.32, 0, 0]);
    }
    const g = y(-71, 156.5);
    slab(f, c - 1.5, c + 1.5, g - 0.8, b - 0.55, 0, 1.4, "#b7ab93", {
      open: "b",
    });
    H.solid(H.plot(f, c - 1.5, c + 1.5, 0, 1.4), g - 1, b - 0.55);
    if (b - 0.55 - g > 0.3)
      H.steps(f, c - 1.5, c + 1.5, g, b - 0.72, 1.4, 0.9, 3, "#b7ab93");
    lamps.push({ x: -71.4, y: b + 2.2, z: 156.5 });
    H.solid(R, b - 4, TT - 0.6);
  }

  // ---- West Bridge and the Annex
  {
    const es = H.walls([W0], {
      self: west,
      foot: b - 3.2,
      top: T,
      col: WALL,
      at: (e) =>
        e.side === "W"
          ? [
              ...pair(e.f, [4.4, 14.4, 24.4, 34.4]),
              ...[9.4, 19.4, 29.4].flatMap(trio),
            ]
          : e.side === "S"
            ? [...pair(e.f, [3.9, 13.6]), ...trio(8.75)]
            : H.row(e, { step: 3.8, m: 1, y: 0, w: 1, h: 1, skip: hid(e) })
                .flatMap((o) => trio(o.u))
                .filter((o) => e.side !== "N" || o.y < b + 3 || o.y > b + 8),
    });
    trim(es, T);
    H.flat([W0], T - 0.7, T, { trim: STONE });
  }
  {
    const r = annex.rings[0],
      es = H.walls([r], {
        self: annex,
        foot: b - 2.6,
        top: TA,
        col: WALL,
        only: (e) => !hid(e)(e.L / 2),
        at: (e) =>
          H.row(e, { step: 3.4, m: 0.8, y: 0, w: 1, h: 1 }).flatMap((o) =>
            [
              [1.7, 2.3],
              [e.side === "N" ? 7 : 6, 2],
            ].map(([h, t]) => ({
              u: o.u,
              y: b + h,
              h: t,
              g: night(),
              ...deep,
              w: 1.2,
            })),
          ),
      });
    H.band(es, b + 4.95, b + 5.2, 0.14, TRIM);
    H.band(es, TA - 1, TA - 0.8, 0.34, STONE);
    H.flat([r], TA - 0.7, TA, { trim: STONE });
  }
  H.panels(-91.5, 162.5, -79.5, 175, T - 0.7, 8);
  H.panels(-133, 141, -120, 156, T - 0.7, 8);
  H.panels(-133, 160, -120, 174.5, T - 0.7, 8);
  H.panels(-115, 140, -95.5, 151, TA - 0.7, 6);
  H.plant(-91, 140, -78, 151, T - 0.7, 6);
  H.plant(-132, 156.2, -121, 159.8, T - 0.7, 2);
  H.plant(-110, 154.6, -99, 162, TA - 0.7, 4);

  // ---- the arcade: one level roof from Arms Laboratory to the far corner of Linde Hall, open to the garden between the two
  {
    const g = 1.27,
      X = -24.6,
      n = 26,
      L = 107.45,
      B = L / n,
      f = frame(X, 134, "N"),
      back = (i) => {
        const x = X - (i + 0.5) * B;
        return x > -74 && x < -45;
      };
    H.arcade(f, L, n, 1.52, 3.95, {
      g,
      col: ARC,
      inner: "#d3c19c",
      trim: STONE,
      floor: FLOOR,
      joint: "#8d7764",
      back,
      ends: "lr",
      above: 1.2,
      spring: 2.3,
      roofCol: "#d8d0c0",
    });
    for (let i = 1; i < n; i += 3) {
      const p = f.at(B * i, g + 3, -2);
      lantern(...p, 0.85);
      lamps.push({ x: p[0], y: p[1], z: p[2] });
    }
    const W = frame(X, 137.9, "E");
    H.steps(W, 0.3, 3.5, y(X + 2, 136), g - 0.16, 0, 2.2, 6, "#b7ab93");
    for (const i of [4, 9, 15, 19, 23]) {
      const u = B * i;
      K.vine(f, u - 0.6, u + 0.7, g + 0.1, g + 4.2, { n: 90, taper: -0.6 });
      if (i % 2 === 0)
        H.bloom(
          f,
          [
            [u - 1.2, g + 4],
            [u + 1.4, g + 4.4],
          ],
          60,
          0.5,
          ["#a58ac8", "#b99bd6", "#8f74b5"],
        );
    }
  }

  // ---- the garden side: a wall with an urn pier at the south corner, hedges, jacarandas on the north lawn
  {
    const z = 181,
      g = y(-76, z);
    box(-92, g - 1, z, -74.6, g + 2.1, z + 0.4, WALL, { skip: "b" });
    box(-92.1, g + 2.1, z - 0.08, -74.5, g + 2.25, z + 0.48, STONE, {
      skip: "",
    });
    box(-74.6, g - 1, z - 0.35, -73.5, g + 2.9, z + 0.75, BASE, { skip: "b" });
    box(-74.8, g + 2.9, z - 0.55, -73.3, g + 3.1, z + 0.95, STONE, {
      skip: "",
    });
    H.urn(-74.05, g + 3.1, z + 0.2, 1.05, STONE);
    H.solid(rect(-92, z - 0.1, -73.5, z + 0.5), g - 2, g + 2.2);
  }
  for (const [a, c, d, e] of [
    [-74.8, 162.2, -73.9, 176.8],
    [-74.8, 139.6, -73.9, 151.6],
  ])
    bush(a, c, d, e, y(a, (c + e) / 2) - 0.6, y(a, (c + e) / 2) + 0.85, {
      cell: 1.2,
      j: 0.16,
      leaves: 2,
    });
  for (const [x, z, k, s] of [
    [-124, 126.4, "jacaranda", 1.1],
    [-98, 127, "jacaranda", 1.2],
    [-78, 127.4, "jacaranda", 1.1],
    [-56, 127.2, "jacaranda", 1.15],
    [-71.2, 148.6, "olive", 1.1],
    [-70.8, 153.2, "olive", 0.9],
    [-105, 169, "broad", 1.2],
    [-101, 175, "olive", 1],
    [-110, 173, "broad", 1.1],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-135.5, 132.5, -20, 139), rect(-76, 138, -72.4, 182)],
    solids: H.solids,
    spots: {
      bridge: { x: -57.5, y: y(-57.5, 189), z: 189, yaw: 0.5, pitch: 0.06 },
    },
  };
  return m;
}
