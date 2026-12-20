// Ronald and Maxine Linde Hall of Mathematics and Physics (Bertram Goodhue, 1923, as the High Voltage Laboratory; Sloan
// Laboratory from 1960, rebuilt by HOK in 2018): three floors of steel windows between tall pilasters with shell capitals, a
// stone porch with hanging lanterns, and the rose garden it shares with East Bridge. Plan from OSM, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const WALL = "#e2d4b8",
  PANEL = "#dccdaf",
  STONE = "#bdb3a0",
  DEEP = "#9d937f",
  TRIM = "#c8ba9c",
  PANE = "#39444a",
  BAR = "#dcd9cd";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 151),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, tube, night, rnd, lantern, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const X0 = -45.1,
    X1 = -24.6,
    Z0 = 138.1,
    Z1 = 176.7,
    b = 0.45,
    T = b + 13.5,
    R = rect(X0, Z0, X1, Z1),
    ROWS = [
      [1.5, 2.2],
      [5.4, 2],
      [9.2, 1.9],
    ];
  rec.plan = rec.rings;
  rec.rings = [R];
  rec.base = b;
  rec.top = T - 0.7;
  rec.pitch = 0;
  rec.roofAt = () => rec.top;
  const L = Z1 - Z0,
    n = 7,
    B = (L - 1.2) / n,
    mid = (i) => 0.6 + B * (i + 0.5),
    win = (u, w) =>
      ROWS.map(([h, t]) => ({
        u,
        y: b + h,
        w,
        h: t,
        d: 0.4,
        mx: w > 1.4 ? 2 : 1,
        my: 1,
        pane: PANE,
        bar: BAR,
        bw: 0.07,
        g: night(),
      }));

  // ---- walls: wide and narrow windows by turns on the west front, five plain columns on the south
  const es = H.walls([R], {
    self: rec,
    foot: b - 3.4,
    top: T,
    col: WALL,
    at: (e) =>
      e.side === "W"
        ? Array.from({ length: n }, (_, i) => win(mid(i), i % 2 ? 1.25 : 1.9))
            .flat()
            .filter((o) => Math.abs(o.u - mid(3)) > 1 || o.y > b + 5)
        : e.side === "S"
          ? [4.1, 7.2, 10.25, 13.3, 16.4].flatMap((u) => win(u, 1.15))
          : H.row(e, { step: 3.5, m: 2.2, y: 0, w: 1, h: 1 }).flatMap((o) =>
              win(o.u, 1.2),
            ),
  });
  H.band(es, b - 3.4, b + 0.75, 0.1, TRIM, { open: "sb" });
  H.band(es, T - 1.75, T - 1.55, 0.12, TRIM);
  H.band(es, T - 1.55, T - 1.38, 0.26, TRIM);
  H.band(es, T - 0.1, T, 0.06, TRIM);
  H.flat([R], T - 0.7, T, { trim: TRIM });
  const cap = (f, u, w) => {
    H.fan(f, u, T - 1.5, w * 0.62, 7, ["#d5c8ab", DEEP, TRIM], { w: 0.34 });
    for (let i = 0; i < 4; i++)
      for (const s of i < 2 ? [-1, 1] : [0]) {
        const p = f.at(u + s * w * 0.3, T - 1.95 - i * 0.42, 0.28);
        lathe(
          p,
          [p[0] + f.n[0], p[1], p[2] + f.n[2]],
          [
            [0.17 - i * 0.015, 0],
            [0.12, 0.09],
            [0, 0.13],
          ],
          6,
          i % 2 ? "#d5c8ab" : DEEP,
        );
      }
  };
  const W = frame(X0, Z0, "W"),
    S = frame(X0, Z1, "S"),
    E = frame(X1, Z1, "E");
  for (let i = 0; i <= n; i++) {
    const u = 0.6 + B * i;
    slab(W, u - 0.52, u + 0.52, b - 3.4, T - 1.4, 0, 0.3, WALL, { open: "b" });
    slab(W, u - 0.6, u + 0.6, T - 1.75, T - 0.85, 0, 0.38, TRIM);
    cap(W, u, 1.15);
    if (i < n)
      for (const h of [4.5])
        slab(W, u + 0.9, u + B - 0.9, b + h, b + h + 0.14, 0, 0.07, TRIM);
  }
  for (const u of [0.85, 19.65]) {
    slab(S, u - 0.85, u + 0.85, b - 3.4, T - 1.4, 0, 0.26, WALL, { open: "b" });
    slab(S, u - 0.9, u + 0.9, T - 1.75, T - 0.85, 0, 0.36, TRIM);
    cap(S, u, 1.4);
  }
  slab(S, 2.6, 17.9, b + 4.5, b + 4.64, 0, 0.07, TRIM);
  for (let u = 0.6; u < 22; u += 5.3)
    slab(E, u - 0.4, u + 0.4, b - 3.4, T - 1.75, 0, 0.22, WALL, { open: "b" });

  // ---- the porch: ashlar, a glazed door, the name above it and a lantern hanging from a bracket on each side
  {
    const c = mid(3),
      P = 2.3,
      w = 2.75,
      F = b + 0.72,
      top = b + 6.7,
      f = { n: W.n, d: W.d, at: (u, h, q = 0) => W.at(u, h, q + P) },
      g = y(X0 - 4, Z0 + c);
    const o = { n: f.n, d: f.d, at: (u, h, q = 0) => f.at(c - w + u, h, q) };
    K.wall(
      o,
      2 * w,
      b - 2,
      top,
      [
        {
          u: w,
          y: F,
          w: 1.9,
          h: 3.7,
          d: 0.5,
          mx: 1,
          my: 3,
          pane: "#48555b",
          bar: BAR,
          bw: 0.1,
          g: 0.7,
          sur: 0.16,
          flat: 1,
          sc: TRIM,
          sill: 0,
        },
      ],
      STONE,
    );
    for (const s of [0, 1]) {
      const u = c + (s ? w : -w);
      quad(
        W.at(u, b - 2, 0),
        W.at(u, b - 2, P),
        W.at(u, top, P),
        W.at(u, top, 0),
        STONE,
        s ? W.d : K.neg(W.d),
      );
      slab(
        W,
        s ? u - 0.7 : u - 0.06,
        s ? u + 0.06 : u + 0.7,
        b - 2,
        top - 0.9,
        P,
        P + 0.16,
        STONE,
        { open: "b" },
      );
    }
    slab(
      W,
      c - w - 0.14,
      c + w + 0.14,
      top - 0.95,
      top - 0.72,
      0,
      P + 0.28,
      TRIM,
      { open: "b" },
    );
    slab(
      W,
      c - w - 0.04,
      c + w + 0.04,
      top - 0.1,
      top + 0.05,
      0,
      P + 0.08,
      TRIM,
    );
    H.cap([H.plot(W, c - w, c + w, 0, P)], top, "#cfc6b4");
    for (let h = b + 0.9; h < top - 1; h += 0.72) {
      const k = h < F + 3.9 ? 1.13 : h > b + 4.6 && h < b + 5.8 ? 2.3 : 0;
      for (const [a, d] of k
        ? [
            [c - w, c - k],
            [c + k, c + w],
          ]
        : [[c - w, c + w]])
        slab(W, a, d, h, h + 0.035, P, P + 0.012, DEEP, { open: "stb" });
    }
    H.text(o, "LINDE HALL OF", w, b + 5.42, 0.24, "#4f4838", {
      w: 0.05,
      t: 0.15,
    });
    H.text(o, "MATHEMATICS AND", w, b + 5.06, 0.2, "#4f4838", {
      w: 0.05,
      t: 0.15,
    });
    H.text(o, "PHYSICS", w, b + 4.74, 0.2, "#4f4838", { w: 0.05, t: 0.15 });
    for (const s of [-1, 1]) {
      const u = c + s * 2.02;
      slab(W, u - 0.17, u + 0.17, b + 5.3, b + 5.75, P, P + 0.62, TRIM);
      tube(
        W.at(u, b + 5.3, P + 0.5),
        W.at(u, b + 4.15, P + 0.5),
        0.018,
        0.018,
        4,
        "#262524",
      );
      const l = W.at(u, b + 3.5, P + 0.5);
      lantern(...l, 0.95);
    }
    lamps.push({ x: X0 - 3.6, y: b + 3.4, z: Z0 + c });
    H.solid(H.plot(W, c - w, c + w, 0, P), b - 4, top);
    slab(W, c - 2.3, c + 2.3, g - 0.8, F, P, P + 1.5, "#b9ae98", { open: "b" });
    H.solid(H.plot(W, c - 2.3, c + 2.3, P, P + 1.5), g - 1, F);
    H.steps(W, c - 2.3, c + 2.3, g, F - 0.17, P + 1.5, 2.1, 6, "#b9ae98");
    for (const s of [-1, 1]) {
      const a = W.at(c + s * 2.2, 0, P + 1.5),
        d = W.at(c + s * 2.2, 0, P + 3.5);
      tube(
        [a[0], F + 0.9, a[2]],
        [d[0], g + 0.95, d[2]],
        0.025,
        0.025,
        4,
        "#2b2b29",
      );
      for (const [p, h] of [
        [a, F],
        [d, g],
      ])
        tube(
          [p[0], h - 0.1, p[2]],
          [p[0], h + 0.92, p[2]],
          0.025,
          0.025,
          4,
          "#2b2b29",
        );
    }
  }
  H.panels(-43, 141, -33, 153, T - 0.7, 7);
  H.plant(-43, 155, -27, 174, T - 0.7, 9);
  box(-32, T - 0.7, 142, -27, T + 1.5, 149, "#d3c6ab");

  // ---- the south corner: a gated wall with an urn on its pier, mirrored at East Bridge
  {
    const z = 181,
      g = y(-44, z);
    box(-44.4, g - 1, z, -22, g + 2.1, z + 0.4, WALL, { skip: "b" });
    box(-44.5, g + 2.1, z - 0.08, -21.9, g + 2.25, z + 0.48, STONE, {
      skip: "",
    });
    box(-45.5, g - 1, z - 0.35, -44.4, g + 2.9, z + 0.75, STONE, { skip: "b" });
    box(-45.7, g + 2.9, z - 0.55, -44.2, g + 3.1, z + 0.95, TRIM, { skip: "" });
    H.urn(-44.95, g + 3.1, z + 0.2, 1.05, STONE);
    H.solid(rect(-45.5, z - 0.1, -22, z + 0.5), g - 2, g + 2.2);
  }

  // ---- the rose garden between the two buildings: lawn, clipped hedges with roses behind, planters by the path
  const ROSE = [
      ["#d24a4f", "#e2767a", "#c23b48"],
      ["#f0a8a0", "#f3c6bd", "#e58f8c"],
      ["#f2d9a0", "#f5e6c4", "#e8c06f"],
      ["#f4efe6", "#f7dfe2", "#eac2c8"],
    ],
    rose = (x, z, r) => {
      const g = y(x, z),
        c = ROSE[(rnd() * 4) | 0];
      lathe(
        [x, g - 0.1, z],
        [x, g + 1, z],
        [
          [r * 0.5, 0],
          [r, 0.35],
          [r * 0.85, 0.75],
          [0, 1],
        ],
        7,
        ["#56703c", "#4c6535", "#627c46"][(rnd() * 3) | 0],
        { turn: rnd() * 3 },
      );
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.283,
          h = 0.4 + rnd() * 0.5,
          q = r * Math.sqrt(1.05 - h * h * 0.8),
          p = [x + Math.cos(a) * q, g + h, z + Math.sin(a) * q],
          s = 0.065 + rnd() * 0.04;
        lathe(
          p,
          [p[0] + Math.cos(a), p[1] + 0.7, p[2] + Math.sin(a)],
          [
            [s * 0.5, -0.04],
            [s, 0.02],
            [s * 0.7, 0.06],
            [0, 0.05],
          ],
          5,
          c[(rnd() * 3) | 0],
        );
      }
    };
  flat(rect(-69.6, 141, -51.2, 173.6), "#86a058", "#f00");
  flat(rect(-69.6, 180.5, -51.2, 195), "#86a058", "#f00");
  flat(rect(-69.6, 171.8, -51.2, 177), "#7a6a4a", "#00f");
  for (let x = -68.4; x < -52; x += 1.45) {
    rose(x, 172.9 + rnd() * 0.5, 0.5 + rnd() * 0.16);
    if (rnd() < 0.7) rose(x + 0.6, 174.4 + rnd() * 0.4, 0.46 + rnd() * 0.14);
  }
  for (const z of [175.6, 179.9])
    for (let x = -69.4; x < -52; x += 4.55) {
      const g = Math.min(y(x, z), y(x + 4.4, z));
      bush(x, z, x + 4.4, z + 0.95, g - 0.5, g + 0.62, {
        cell: 0.8,
        j: 0.07,
        leaves: 7,
        size: 0.13,
        tone: ["#6f8a4a", "#7a9552", "#668043"],
      });
      H.solid(rect(x, z, x + 4.4, z + 0.95), g - 1, g + 0.6);
    }
  for (const [x, z] of [
    [-74.6, 189],
    [-46.4, 189],
    [-74.6, 194.5],
    [-46.4, 194.5],
  ]) {
    const g = y(x, z);
    lathe(
      [x, g - 0.2, z],
      [x, g + 1, z],
      [
        [0.72, 0],
        [0.86, 0.75],
        [0.9, 0.95],
        [0.78, 0.95],
      ],
      14,
      "#cfc3ac",
    );
    lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.78, 0.7],
        [0, 0.74],
      ],
      14,
      "#6b5a43",
    );
    lathe(
      [x, g + 0.7, z],
      [x, g + 1.7, z],
      [
        [0.3, 0],
        [0.75, 0.5],
        [0.5, 1],
        [0, 1.2],
      ],
      7,
      "#6f8a4f",
    );
    for (let i = 0; i < 14; i++) {
      const a = rnd() * 6.283,
        h = 1 + rnd() * 0.75,
        q = 0.66;
      tri(
        [x + Math.cos(a) * q, g + h, z + Math.sin(a) * q],
        [x + Math.cos(a + 0.18) * q, g + h, z + Math.sin(a + 0.18) * q],
        [x + Math.cos(a + 0.09) * q, g + h + 0.17, z + Math.sin(a + 0.09) * q],
        "#d24a4f",
        [Math.cos(a), 0.4, Math.sin(a)],
      );
    }
    H.solid(rect(x - 0.75, z - 0.75, x + 0.75, z + 0.75), g - 1, g + 0.95);
  }
  for (const [a, c, d, e] of [
    [-46.4, 140, -45.6, 151],
    [-46.4, 163.5, -45.6, 176],
  ])
    bush(a, c, d, e, y(a, (c + e) / 2) - 0.6, y(a, (c + e) / 2) + 0.95, {
      cell: 1.2,
      j: 0.16,
      leaves: 2,
    });
  for (const [x, z, k, s] of [
    [-50.6, 147.5, "olive", 1.1],
    [-51.6, 153.5, "broad", 1.15],
    [-60, 145.5, "olive", 1],
    [-65.5, 168, "olive", 0.8],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-74, 139.5, -44.5, 197)],
    solids: H.solids,
    spots: {
      linde: { x: -62.5, y: y(-62.5, 188), z: 188, yaw: -0.66, pitch: 0.07 },
    },
  };
  return m;
}
