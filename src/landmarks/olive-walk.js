// Olive Walk: the brick walk from the middle of campus to the Athenaeum, under two rows of old olives in raised
// planters. On its south side, the fronts of the 1931 South Houses: the Fleming and Ricketts portals, the tiled porticos
// beside them and the two-storey arcade that joins the houses (missing from OSM). And the Fleming Cannon, a separate
// object called 'cannon'. Tree places, planters and the line of the walk are read off aerial views; the rest is from photos.
import { hash } from "../geom.js";
import { kit } from "./athenaeum.js";

const rect = (x0, z0, x1, z1) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

export default function build(ctx) {
  const { THREE, byId, data, heightAt, material } = ctx,
    K = kit(ctx, 5),
    {
      box,
      frame,
      slab,
      wall,
      slope,
      roof,
      column,
      lathe,
      tube,
      quad,
      tri,
      lantern,
      night,
      rnd,
    } = K;
  const CREAM = "#e4d5b6",
    TRIM = "#dccdb0",
    STONE = "#cdbb9b",
    IN = "#dfcda8",
    IRON = "#2a2928",
    solids = [],
    trees = [],
    lamps = [],
    paint = [],
    y = heightAt;
  const tree = (x, z, kind, s) => trees.push({ x, z, kind, s }),
    solid = (r, base, top, more) =>
      solids.push({ rings: [r], base, top, ...more });

  // ---- the walk: brick, with pale concrete bands, following the mapped line
  const line = data.named.find((n) => n.name === "Olive Walk").p,
    cz = (x) => {
      for (let i = 0; i + 3 < line.length; i += 2) {
        const [a, b, c, d] = line.slice(i, i + 4);
        if (x <= a && x >= c) return b + ((d - b) * (a - x)) / (a - c);
      }
      return line[1];
    };
  const BRICK = "#9a6a59",
    BAND = "#c9b79f",
    HW = 1.9,
    X0 = 100,
    X1 = 268,
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  flat(
    [
      [X0, cz(X0) - HW],
      [149, cz(149) - HW],
      [X1, cz(X1) - HW],
      [X1, cz(X1) + HW],
      [149, cz(149) + HW],
      [X0, cz(X0) + HW],
    ],
    BRICK,
  );
  for (const s of [-1, 1])
    flat(
      [
        [X0, cz(X0) + s * HW],
        [149, cz(149) + s * HW],
        [X1, cz(X1) + s * HW],
        [X1, cz(X1) + s * (HW - 0.2)],
        [149, cz(149) + s * (HW - 0.2)],
        [X0, cz(X0) + s * (HW - 0.2)],
      ],
      "#b58874",
    );
  for (let x = X0 + 6; x < X1; x += 8.6)
    flat(rect(x, cz(x) - HW, x + 0.2, cz(x) + HW), BAND);
  const spur = (x0, x1, z0, z1, f = 1.8) => {
    const s = z1 > z0 ? 1 : -1;
    flat(
      [
        [x0 - f, z0],
        [x0, z0 + s * f],
        [x0, z1],
        [x1, z1],
        [x1, z0 + s * f],
        [x1 + f, z0],
      ],
      BRICK,
    );
    for (const x of [x0, x1 - 0.2])
      flat(rect(x, z0 + s * f, x + 0.2, z1), BAND);
  };
  const zs = cz(170) + HW - 0.1;
  spur(204, 206.9, zs, 113.8);
  spur(238.7, 241.4, zs + 0.5, 117);
  spur(147.2, 149.8, cz(149) - HW + 0.1, 94.8);
  spur(125.2, 128.2, zs, 112);
  flat(rect(163.4, zs - 0.1, 174, 113.9), BRICK);
  for (const x of [163.4, 173.8]) flat(rect(x, zs, x + 0.2, 113.9), BAND);
  flat(rect(168.5, 90.3, 187.1, cz(178) - HW + 0.1), "#cfc3ae");
  for (let x = 171.5; x < 187; x += 3.1)
    flat(rect(x, 95, x + 0.12, cz(178) - HW), "#b9ac97");

  // ---- olives, each in its own planter: cream stucco boxes on the south side, low brick ones on the north
  const south = [
      [112.1, 1.5],
      [130.4, 1.4],
      [143.1, 1.6],
      [160.6, 1.7],
      [177.6, 1.65],
      [195.4, 1.7],
      [213.6, 0.8],
      [228.8, 1.6],
      [246, 1.45],
    ],
    north = [
      [107.5, 1.45],
      [121.9, 1.5],
      [135, 1.5],
      [154.8, 1.5],
      [165.8, 1.5],
      [186.8, 1.35],
      [207.2, 1.45],
      [224, 1.6],
      [243.6, 1.5],
    ];
  function planter(x, z, w, d, h, stuccoed) {
    const g = Math.min(y(x - w, z + d), y(x + w, z + d), y(x, z - d)),
      t = y(x, z) + h,
      e = 0.3,
      c = stuccoed ? CREAM : "#9c6753",
      cap = stuccoed ? "#ece0c8" : "#c4a78b";
    for (const [a, b, p, q] of [
      [-w, -d, w, e - d],
      [-w, d - e, w, d],
      [-w, e - d, e - w, d - e],
      [w - e, e - d, w, d - e],
    ]) {
      box(x + a, g - 0.4, z + b, x + p, t - 0.08, z + q, c, { skip: "bt" });
      box(
        x + a - 0.03,
        t - 0.08,
        z + b - 0.03,
        x + p + 0.03,
        t,
        z + q + 0.03,
        cap,
        { skip: "b" },
      );
    }
    if (stuccoed)
      quad(
        [x - w, t - 0.12, z - d],
        [x + w, t - 0.12, z - d],
        [x + w, t - 0.12, z + d],
        [x - w, t - 0.12, z + d],
        "#574536",
        [0, 1, 0],
      );
    else
      K.bush(
        x - w + 0.25,
        z - d + 0.25,
        x + w - 0.25,
        z + d - 0.25,
        t - 0.2,
        t + 0.2,
        { cell: 1.1, j: 0.12 },
      );
    solid(rect(x - w, z - d, x + w, z + d), g - 1, t);
  }
  for (const [x, s] of south) {
    const z = 108.3;
    planter(x, z, x === 130.4 ? 2 : 2.55, 1.9, 0.55, true);
    tree(x + (rnd() - 0.5) * 0.6, z - 0.5, "olive", s);
  }
  for (const [x, s] of north) {
    const z = 98;
    planter(x, z, x === 165.8 ? 2 : 2.2, 1.6, 0.42, false);
    tree(x + (rnd() - 0.5) * 0.6, z + 0.2, "olive", s);
  }

  // black lamp posts with lantern heads, on the south edge of the walk; benches; a drinking fountain; seat walls
  function lamp(x, z) {
    const g = y(x, z);
    lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.3, -0.2],
        [0.3, 0.1],
      ],
      8,
      "#b9ab94",
      { cap: true },
    );
    lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.16, 0.1],
        [0.15, 0.5],
        [0.08, 0.75],
        [0.055, 3],
        [0.1, 3.06],
        [0.05, 3.16],
      ],
      7,
      IRON,
    );
    lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.12, 3.16],
        [0.19, 3.66],
      ],
      6,
      "#ffe2ab",
      { g: 1 },
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      tube(
        [x + Math.cos(a) * 0.13, g + 3.16, z + Math.sin(a) * 0.13],
        [x + Math.cos(a) * 0.2, g + 3.67, z + Math.sin(a) * 0.2],
        0.014,
        0.014,
        3,
        IRON,
      );
    }
    lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.25, 3.66],
        [0.1, 3.86],
        [0.06, 3.95],
        [0.01, 4.15],
      ],
      6,
      IRON,
    );
    lamps.push({ x, y: g + 3.4, z });
    solid(rect(x - 0.1, z - 0.1, x + 0.1, z + 0.1), g - 1, g + 3.9);
  }
  for (const x of [119.4, 137.4, 154, 173.2, 191.4, 210, 224.8, 237.6, 256])
    lamp(x, cz(x) + HW + 0.45);
  function bench(x, z, face) {
    const g = y(x, z) + (face.y || 0),
      f = frame(x - face.d[0] * 0.9, z - face.d[1] * 0.9, face.n),
      c = "#8a5a36";
    for (let i = 0; i < 4; i++)
      slab(
        f,
        0,
        1.8,
        g + 0.42,
        g + 0.46,
        -0.06 + i * 0.13,
        0.04 + i * 0.13,
        c,
        { open: "s" },
      );
    for (let i = 0; i < 3; i++)
      slab(
        f,
        0,
        1.8,
        g + 0.58 + i * 0.13,
        g + 0.67 + i * 0.13,
        -0.12,
        -0.08,
        c,
        { open: "s" },
      );
    for (const u of [0, 1.72]) {
      slab(f, u, u + 0.08, g, g + 0.95, -0.14, -0.07, c, { open: "b" });
      slab(f, u, u + 0.08, g, g + 0.62, 0.38, 0.45, c, { open: "b" });
      slab(f, u, u + 0.08, g + 0.6, g + 0.66, -0.1, 0.46, c);
    }
    const r = [
      f.at(0, 0, -0.15),
      f.at(1.8, 0, -0.15),
      f.at(1.8, 0, 0.47),
      f.at(0, 0, 0.47),
    ].map((p) => [p[0], p[2]]);
    solid(r, g - 0.5, g + 0.46);
  }
  const S = { n: "S", d: [1, 0] },
    N = { n: "N", d: [-1, 0] };
  for (const x of [117, 148.4 + 11.6, 201, 234]) bench(x, cz(x) - HW - 1, S);
  for (const x of [152, 186.4, 221.6]) bench(x, cz(x) + HW + 1, N);
  for (const x of [183.2, 192.6]) bench(x, 120.1, { ...N, y: 0.14 });
  for (const [a, b] of [
    [128.4, 131.6],
    [140.4, 145.2],
  ]) {
    const g = y(a, 95);
    box(a, g - 0.4, 95, b, g + 0.5, 95.45, CREAM);
    box(a - 0.04, g + 0.5, 94.96, b + 0.04, g + 0.58, 95.49, "#ece0c8", {
      skip: "b",
    });
    solid(rect(a, 95, b, 95.45), g - 1, g + 0.58);
  }

  // ---- the two-storey arcade between Fleming and Ricketts, with a groin-vaulted walk through it
  const A0 = 176.42,
    A1 = 202.16,
    Z0 = 115.2,
    Z1 = 120.8,
    g = y(189, 116),
    FL = g + 0.14,
    SP = g + 2.95,
    TOP = g + 7.55,
    bays = 8,
    B = (A1 - A0) / bays,
    up = (u, o) => ({
      u,
      y: g + 5.3,
      w: 1.1,
      h: 1.45,
      sur: 0.22,
      mx: 1,
      my: 2,
      g: night(),
      ...o,
    });
  box(A0, g - 1, Z0 - 0.25, A1, FL, Z1 + 0.25, "#b7ad9c", { skip: "b" });
  for (let i = 0; i < 21; i++)
    for (let j = 0; j < 4; j++) {
      const x = A0 + i * 1.226,
        z = Z0 - 0.1 + j * 1.45;
      quad(
        [x + 0.03, FL + 0.02, z + 0.03],
        [x + 1.2, FL + 0.02, z + 0.03],
        [x + 1.2, FL + 0.02, z + 1.42],
        [x + 0.03, FL + 0.02, z + 1.42],
        ["#a59c8d", "#aea493", "#9c9488", "#b3a997"][(rnd() * 4) | 0],
        [0, 1, 0],
      );
    }
  for (const [f, v] of [
    [frame(A0, Z0, "N"), 0],
    [frame(A0, Z1, "S"), 1],
  ]) {
    const F = v ? f : frame(A1, Z0, "N"),
      arcs = Array.from({ length: bays }, (_, i) => ({
        u: B * (i + 0.5),
        y: SP,
        w: 2.72,
        h: 1.36,
        arch: 1,
        door: 1,
        thru: 1,
        ring: 0.14,
        rc: "#d6c8aa",
      }));
    wall(F, A1 - A0, SP, g + 5, arcs, CREAM, { back: 0.85, inner: IN });
    wall(
      F,
      A1 - A0,
      g + 5,
      TOP,
      [2.1, 6.6, 11, 15.4, 19.8, 23.8].map((u) => up(u)),
      CREAM,
    );
    slab(F, 0, A1 - A0, g + 4.95, g + 5.15, 0, 0.13, TRIM, { open: "s" });
    for (let i = 0; i <= bays; i++) {
      const u = i === 0 ? 0.24 : i === bays ? A1 - A0 - 0.24 : B * i;
      for (const w of [-0.2, -0.65]) {
        const p = F.at(u, 0, w);
        column(p[0], p[2], FL, SP - 0.14, 0.19, STONE, { sides: 7 });
      }
      const p = F.at(u - 0.34, 0, 0.06),
        q = F.at(u + 0.34, 0, -0.91);
      box(
        Math.min(p[0], q[0]),
        SP - 0.14,
        Math.min(p[2], q[2]),
        Math.max(p[0], q[0]),
        SP + 0.02,
        Math.max(p[2], q[2]),
        TRIM,
        { skip: "t" },
      );
      if (i && i < bays)
        solid(
          rect(
            Math.min(p[0], q[0]) + 0.1,
            Math.min(p[2], q[2]),
            Math.max(p[0], q[0]) - 0.1,
            Math.max(p[2], q[2]),
          ),
          g - 1,
          SP + 1,
        );
    }
  }
  for (let i = 0; i < bays; i++) {
    K.vault(A0 + B * i, Z0 + 0.85, A0 + B * (i + 1), Z1 - 0.85, SP, 1.5, 4, IN);
    if (i % 2) {
      const x = A0 + B * (i + 0.5);
      lantern(x, SP + 0.25, 118, 0.95);
      tube([x, SP + 1, 118], [x, SP + 1.45, 118], 0.015, 0.015, 3, IRON);
    }
  }
  lamps.push({ x: 183, y: SP, z: 118 }, { x: 196, y: SP, z: 118 });
  const top = roof(A0, Z0, A1, Z1, TOP, { o: 0.75, lo: 0, hi: 0 });
  for (const [x, d] of [
    [A0 + 0.02, -1],
    [A1 - 0.02, 1],
  ]) {
    const e = TOP - 0.75 * 0.36;
    tri(
      [x, e, Z0 - 0.75],
      [x, e, Z1 + 0.75],
      [x, e + ((Z1 - Z0 + 1.5) / 2) * 0.36, (Z0 + Z1) / 2],
      CREAM,
      [d, 0, 0],
    );
  }
  solid(rect(A0, Z0 - 0.6, A1, Z1 + 0.6), SP + 1.2, TOP, { roofAt: top });
  K.chimney(188, 119, TOP, TOP + 2, 0.95, CREAM);

  // ---- the entrance blocks either side of it: smooth cream fronts laid over the map's extruded walls, with their portals
  function block(id, x0, x1, z, px, crown, high) {
    const r = byId.get(id),
      f = frame(x1 + 0.05, z - 0.05, "N"),
      L = x1 - x0 + 0.1,
      gy = y(px, z - 1),
      t = Math.min(high ? gy + 8.3 : 1e9, r.top - 0.03),
      j = 0.97 + hash(id) * 0.06,
      q = (a, b, d) => {
        const e = frame(a, b, d),
          l = d === "N" ? L : 1.3;
        wall(
          e,
          l,
          gy - 1.2,
          t,
          d === "N"
            ? [
                {
                  u: x1 + 0.05 - px,
                  y: t - (high ? 2.1 : 1.75),
                  w: 1.05,
                  h: 0.8,
                  d: 0.03,
                  sur: 0.2,
                  mx: 2,
                  my: 1,
                  g: night(),
                },
              ]
            : [],
          CREAM,
          { k: j },
        );
        slab(e, 0, l, gy - 1, gy + 0.55, 0, 0.07, "#d3c19c", { open: "sb" });
        slab(e, 0, l, t - 0.62, t - 0.45, 0, 0.07, TRIM, { open: "s" });
        if (high)
          slab(e, -0.05, l + 0.05, t - 0.05, t + 0.22, -0.05, 0.16, TRIM);
      };
    q(x1 + 0.05, z - 0.05, "N");
    q(x0 - 0.05, z - 0.05, "W");
    q(x1 + 0.05, z + 1.25, "E");
    const p = {
        at: (u, v, w = 0) => f.at(x1 + 0.05 - px + u, gy + v, w),
        n: f.n,
        d: f.d,
      },
      s = (a, b, c, d, w0, w1, col = STONE, o) =>
        slab(p, a, b, c, d, w0, w1, col, o),
      W = 0.86,
      H = 3.15;
    s(-1.9, 1.9, -0.4, 0.1, 0, 0.9, "#d8ccb4", { open: "b" });
    quad(
      p.at(-W, 0.1, 0.04),
      p.at(W, 0.1, 0.04),
      p.at(W, H, 0.04),
      p.at(-W, H, 0.04),
      "#3b2e24",
      f.n,
      1,
      0.12,
    );
    quad(
      p.at(-W, 0.1, 0.045),
      p.at(-W + 0.3, 0.1, 0.045),
      p.at(-W + 0.3, H, 0.045),
      p.at(-W, H, 0.045),
      "#7d6a50",
      f.n,
    );
    quad(
      p.at(-W, H - 0.3, 0.05),
      p.at(W, H - 0.3, 0.05),
      p.at(W, H, 0.05),
      p.at(-W, H, 0.05),
      "#2a2019",
      f.n,
    );
    for (const e of [-1, 1]) {
      const a = e > 0 ? W : -W - 0.34,
        b = e > 0 ? W + 0.34 : -W - 0.72;
      s(a, a + 0.34, 0.1, H + 0.34, 0, 0.42);
      s(b, b + 0.38, 0.1, H + 0.34, 0, 0.28);
      s(b - 0.05, b + 0.43, 0.1, 0.55, 0, 0.34);
      for (const v of [1.2, 2.05, 2.75])
        s(a + 0.02, a + 0.32, v, v + 0.03, 0.42, 0.424, "#a8987c", {
          open: "stb",
        });
    }
    s(-W, W, H, H + 0.34, 0, 0.42);
    s(-1.62, 1.62, H + 0.34, H + 0.86, 0, 0.3);
    if (crown === "arc") {
      s(-1.82, 1.82, H + 0.86, H + 1.04, 0, 0.62);
      s(-1.76, -0.84, H + 1.04, H + 1.16, 0, 0.56);
      s(0.84, 1.76, H + 1.04, H + 1.16, 0, 0.56);
      s(-0.42, 0.42, H + 1.1, H + 2.25, 0, 0.42, "#d9cbb0");
      s(-0.48, 0.48, H + 2.25, H + 2.36, 0, 0.48);
      s(-1.4, 1.4, H + 1.04, H + 1.75, 0, 0.06, "#d3c3a4");
      for (const e of [-1, 1]) {
        const n = 7,
          pt = (i, r, w) => {
            const a = ((12 + (56 * i) / n) * Math.PI) / 180;
            return p.at(
              e * Math.cos(a) * r,
              H + 0.82 + Math.sin(a) * r * 0.92,
              w,
            );
          };
        for (let i = 0; i < n; i++) {
          quad(
            pt(i, 1.45, 0.6),
            pt(i + 1, 1.45, 0.6),
            pt(i + 1, 1.8, 0.6),
            pt(i, 1.8, 0.6),
            STONE,
            f.n,
          );
          quad(
            pt(i, 1.8, 0),
            pt(i + 1, 1.8, 0),
            pt(i + 1, 1.8, 0.6),
            pt(i, 1.8, 0.6),
            "#d9cbb0",
            [0, 1, 0],
          );
          quad(
            pt(i, 1.45, 0),
            pt(i + 1, 1.45, 0),
            pt(i + 1, 1.45, 0.6),
            pt(i, 1.45, 0.6),
            "#a8987c",
            [0, -1, 0],
          );
        }
        quad(
          pt(n, 1.45, 0),
          pt(n, 1.8, 0),
          pt(n, 1.8, 0.6),
          pt(n, 1.45, 0.6),
          "#b9a98a",
          [f.d[0] * -e, 0, 0],
        );
        const c = p.at(e * 0.62, H + 1.36, 0.2);
        lathe(
          c,
          [c[0], c[1], c[2] - 1],
          [
            [0.2, 0],
            [0.2, 0.1],
          ],
          8,
          STONE,
          { cap: true },
        );
      }
    } else {
      s(-1.5, 1.5, H + 0.42, H + 0.78, 0.3, 0.34, "#d9cbb0");
      for (let u = -1.56; u < 1.5; u += 0.2)
        s(u, u + 0.11, H + 0.86, H + 0.98, 0, 0.44, STONE, { open: "t" });
      s(-1.86, 1.86, H + 0.98, H + 1.2, 0, 0.66);
      for (const e of [-1.35, 1.35]) {
        const c = p.at(e, H + 1.2, 0.34);
        lathe(
          c,
          [c[0], c[1] + 1, c[2]],
          [
            [0.24, 0],
            [0.26, 0.2],
            [0.17, 0.28],
            [0.27, 0.75],
            [0.2, 1.05],
            [0, 1.16],
          ],
          8,
          STONE,
        );
      }
    }
    for (const e of [-2.5, 2.5]) {
      const c = p.at(e, 2.35, 0.42);
      lantern(c[0], c[1], c[2], 1.1, [0, 0, -0.38]);
    }
    lamps.push({ x: px, y: gy + 2.6, z: z - 1.2 });
    return gy;
  }
  block("r10129302", 166.4, 176.4, 114, 171.3, "arc");
  block("r10130305", 202.2, 212.6, 113.9, 205.9, "cornice", true);
  {
    const c = [167.9, y(167.9, 113.4), 113.5];
    lathe(
      c,
      [c[0], c[1] + 1, c[2]],
      [
        [0.13, 0],
        [0.13, 0.12],
        [0.09, 0.14],
        [0.09, 0.62],
        [0.15, 0.66],
        [0.15, 0.78],
        [0.05, 0.92],
      ],
      8,
      "#9a2c22",
      { cap: true },
    );
  } // the red standpipe by Fleming's door

  // ---- the tiled porticos on the far sides of those blocks: a lean-to on slim columns over a low wall
  for (const [x0, x1, zf, zw] of [
    [151.25, 166.3, 115.3, 118.2],
    [212.65, 227.85, 115.4, 118.45],
  ]) {
    const b = y((x0 + x1) / 2, zf),
      L = x1 - x0,
      ye = b + 2.95,
      p = 0.3,
      T = zw - zf + 0.6,
      f = frame(x1, zf, "N");
    box(x0, b - 0.8, zf, x1, b + 0.16, zw, "#b3a998", { skip: "b" });
    slab(f, 1.9, L, b + 0.1, b + 0.45, -0.32, 0.02, CREAM);
    slope(x1, zf - 0.6, "N", L, T, ye, p, { seg: 1 });
    quad(
      f.at(0, ye + 0.03, 0.6),
      f.at(L, ye + 0.03, 0.6),
      f.at(L, ye - 0.12, 0.6),
      f.at(0, ye - 0.12, 0.6),
      "#4a3226",
      f.n,
    );
    quad(
      f.at(0, ye - 0.1, 0.6),
      f.at(L, ye - 0.1, 0.6),
      f.at(L, ye - 0.1 + T * p, 0.6 - T),
      f.at(0, ye - 0.1 + T * p, 0.6 - T),
      "#5f4431",
      [0, -1, 0],
    );
    slab(f, 0, L, ye - 0.28, ye + 0.06, -0.34, -0.02, "#5b3d29", { open: "s" });
    for (let i = 0; i < 5; i++)
      column(
        x1 - 2 - ((L - 2.3) * i) / 4,
        zf + 0.16,
        b + 0.45,
        ye - 0.28,
        0.13,
        "#d8c9aa",
        { sides: 7, cap: 0.3 },
      );
    solid(rect(x0, zf, x1 - 1.9, zf + 0.32), b - 1, b + 0.46);
    solid(rect(x0, zf - 0.5, x1, zw), ye - 0.2, ye, {
      roofAt: (x, z) => ye + (z - zf + 0.6) * p,
    });
    K.bush(x0 + 0.4, zf - 1.15, x1 - 3.6, zf - 0.35, b - 0.1, b + 0.62, {
      cell: 0.9,
      j: 0.14,
    });
    lamps.push({ x: (x0 + x1) / 2, y: ye - 0.5, z: zf + 1.4 });
  }
  for (const [x0, x1] of [
    [174.2, 176],
    [207.9, 212],
  ])
    K.bush(x0, 112.9, x1, 113.75, y(x0, 113) - 0.1, y(x0, 113) + 0.75, {
      cell: 0.8,
      j: 0.14,
    });

  // ---- the flat concrete canopy between Page and Lloyd, with its clock
  {
    const x0 = 168.5,
      x1 = 187.1,
      z0 = 90.35,
      z1 = 95.1,
      b = y(178, 95),
      t = b + 3.05,
      c = "#d9d1c0";
    box(x0, t, z0, x1, t + 1.05, z1, c, { skip: "" });
    box(x0, b - 0.5, z0, x1, t, z0 + 0.25, "#e7dfcd");
    for (const x of [170.2, 173.4, 176.6, 179.8, 183, 186]) {
      tube([x, b - 0.3, z1 - 0.5], [x, t, z1 - 0.5], 0.17, 0.17, 9, "#efe9dc");
      solid(rect(x - 0.17, z1 - 0.67, x + 0.17, z1 - 0.33), b - 1, t);
    }
    for (const [a, d] of [
      [171, 175.4],
      [181, 185.4],
    ])
      box(a, b, z0 + 0.25, d, b + 2.1, z0 + 0.75, "#4a4640", { skip: "b" });
    for (const a of [176.4, 178.4])
      box(a, b + 0.9, z0 + 0.2, a + 1.3, b + 2.1, z0 + 0.3, "#4b5860", {
        g: 0.6,
        skip: "b",
      });
    lathe(
      [173.2, t + 0.52, z1],
      [173.2, t + 0.52, z1 + 1],
      [
        [0.42, 0],
        [0.42, 0.09],
      ],
      16,
      IRON,
      { cap: true },
    );
    lathe(
      [173.2, t + 0.52, z1 + 0.1],
      [173.2, t + 0.52, z1 + 1],
      [
        [0.36, 0],
        [0, 0.001],
      ],
      16,
      "#f3ecdc",
      { g: 0.35 },
    );
    const h = (a, l) =>
      quad(
        [173.2 - 0.02, t + 0.52, z1 + 0.12],
        [173.2 + 0.02, t + 0.52, z1 + 0.12],
        [173.22 + Math.sin(a) * l, t + 0.52 + Math.cos(a) * l, z1 + 0.12],
        [173.18 + Math.sin(a) * l, t + 0.52 + Math.cos(a) * l, z1 + 0.12],
        IRON,
        [0, 0, 1],
      );
    h(0.5, 0.2);
    h(-1.2, 0.29);
    solid(rect(x0, z0, x1, z1), t, t + 1.05);
    solid(rect(x0, z0, x1, z0 + 0.75), b - 1, t);
  }

  // ---- fan palms by the arcade, the lawn's big tree and its edges
  for (const [x, z, s] of [
    [178.4, 113.5, 0.3],
    [179.4, 112.9, 0.24],
    [177.7, 112.6, 0.2],
    [199.8, 113.6, 0.31],
    [200.8, 112.8, 0.25],
    [199, 112.7, 0.2],
    [211.4, 112.2, 0.24],
    [222.6, 112.6, 0.22],
  ])
    tree(x, z, "palm", s);
  for (const [x, z, k, s] of [
    [257.5, 133.5, "broad", 1.75],
    [243.5, 126.5, "oak", 0.85],
    [243, 139.5, "olive", 1.2],
    [251, 84, "oak", 1.15],
    [256.5, 90.5, "broad", 0.9],
    [263.5, 82, "broad", 1.1],
    [181, 133, "olive", 1.3],
    [183, 139.5, "olive", 1.1],
    [197, 125.5, "olive", 1.25],
    [196, 135.5, "olive", 1.35],
  ])
    tree(x, z, k, s);

  // ---- the Fleming Cannon. Local frame: axle over the origin, barrel along -z, muzzle up at 36 degrees.
  const G = kit(ctx, 9),
    RED = "#80231b",
    DARK = "#651a15",
    WHEEL = "#66747d",
    GUN = "#33312f",
    wr = 0.8;
  {
    const { lathe, tube, quad, tri, box } = G;
    for (const s of [-1, 1]) {
      const x = s * 0.86,
        e = 0.05,
        ring = (a, b, w, c) => {
          lathe(
            [x - w, wr, 0],
            [x, wr, 0],
            [
              [b, 0],
              [b, 2 * w],
            ],
            22,
            c,
          );
          lathe(
            [x - w, wr, 0],
            [x, wr, 0],
            [
              [a, 0],
              [a, 2 * w],
            ],
            22,
            "#4d5c67",
          );
          for (const d of [-1, 1])
            for (let i = 0; i < 22; i++) {
              const t = (i / 22) * 6.2832,
                u = ((i + 1) / 22) * 6.2832,
                p = (r, q) => [
                  x + d * w,
                  wr + Math.sin(q) * r,
                  Math.cos(q) * r,
                ];
              quad(p(a, t), p(a, u), p(b, u), p(b, t), c, [d, 0, 0]);
            }
        };
      ring(0.685, 0.785, e, WHEEL);
      lathe(
        [x - 0.045, wr, 0],
        [x, wr, 0],
        [
          [0.8, 0],
          [0.8, 0.09],
        ],
        22,
        "#4c4a48",
      );
      for (const d of [-1, 1])
        for (let i = 0; i < 22; i++) {
          const t = (i / 22) * 6.2832,
            u = ((i + 1) / 22) * 6.2832,
            p = (r, q) => [
              x + d * 0.045,
              wr + Math.sin(q) * r,
              Math.cos(q) * r,
            ];
          quad(p(0.78, t), p(0.78, u), p(0.8, u), p(0.8, t), "#4c4a48", [
            d,
            0,
            0,
          ]);
        }
      for (let i = 0; i < 14; i++) {
        const t = ((i + 0.5) / 14) * 6.2832,
          p = (r, o) => [x + o, wr + Math.sin(t) * r, Math.cos(t) * r];
        tube(p(0.1, s * 0.07), p(0.7, 0), 0.042, 0.032, 5, WHEEL);
      }
      lathe(
        [x - s * 0.16, wr, 0],
        [x, wr, 0],
        [
          [0.1, 0],
          [0.13, 0.06],
          [0.15, 0.1],
          [0.2, 0.12],
          [0.2, 0.2],
          [0.15, 0.22],
          [0.13, 0.32],
          [0.1, 0.34],
          [0.1, 0.42],
          [0.05, 0.44],
        ],
        12,
        "#2d2b2a",
        { cap: true },
      );
      lathe(
        [x + s * 0.05, wr, 0],
        [x + s, wr, 0],
        [
          [0.205, 0],
          [0.205, 0.02],
        ],
        12,
        WHEEL,
        { cap: true },
      );
    }
    tube([-0.8, wr, 0], [0.8, wr, 0], 0.075, 0.075, 8, GUN);
    box(-0.42, wr - 0.12, -0.13, 0.42, wr + 0.1, 0.13, DARK, { skip: "" });
    // two tall riveted cheeks, swept back into the box trail
    const side = [
        [-0.3, 0.62],
        [-0.26, 0.98],
        [-0.13, 1.72],
        [-0.02, 1.9],
        [0.2, 1.9],
        [0.3, 1.74],
        [0.5, 1.3],
        [0.86, 0.96],
        [1.5, 0.74],
        [2.35, 0.46],
        [2.86, 0.24],
        [2.96, 0.06],
        [2.72, 0],
        [1.7, 0.22],
        [0.7, 0.52],
        [0.15, 0.58],
      ],
      V = side.map((p) => new THREE.Vector2(...p)),
      fs = THREE.ShapeUtils.triangulateShape(V, []);
    for (const s of [-1, 1]) {
      const a = s * 0.29,
        b = s * 0.36;
      for (const t of fs) {
        tri(...t.map((i) => [b, side[i][1], side[i][0]]), RED, [s, 0, 0]);
        tri(...t.map((i) => [a, side[i][1], side[i][0]]), DARK, [-s, 0, 0]);
      }
      for (let i = 0; i < side.length; i++) {
        const p = side[i],
          q = side[(i + 1) % side.length],
          n = [0, -(q[0] - p[0]) * -1, (q[1] - p[1]) * -1],
          up = i < 11;
        quad(
          [a, p[1], p[0]],
          [b, p[1], p[0]],
          [b, q[1], q[0]],
          [a, q[1], q[0]],
          RED,
          up ? [0, Math.abs(n[1]) + 0.01, n[2] * -1] : [0, -1, 0],
        );
      }
      for (const [z, y] of [
        [-0.14, 0.95],
        [-0.06, 1.35],
        [0.05, 1.7],
        [0.3, 1.45],
        [0.42, 1.05],
        [0.9, 0.78],
        [1.5, 0.6],
        [2.1, 0.42],
        [2.6, 0.24],
      ])
        lathe(
          [b, y, z],
          [b + s, y, z],
          [
            [0.028, 0],
            [0.018, 0.02],
            [0, 0.028],
          ],
          6,
          "#a83a2e",
        );
      tube([s * 0.28, 1.8, 0.09], [s * 0.42, 1.8, 0.09], 0.13, 0.12, 12, GUN, {
        cap: true,
      });
    }
    const plate = (z0, y0, z1, y1, c, w = 0.29) =>
      quad(
        [-w, y0, z0],
        [w, y0, z0],
        [w, y1, z1],
        [-w, y1, z1],
        c,
        [0, 1, 0.3],
      );
    plate(0.86, 0.95, 1.5, 0.73, RED);
    plate(1.5, 0.73, 2.35, 0.45, RED);
    plate(2.35, 0.45, 2.9, 0.2, RED);
    quad(
      [-0.29, 0.62, -0.3],
      [0.29, 0.62, -0.3],
      [0.29, 1.15, -0.24],
      [-0.29, 1.15, -0.24],
      DARK,
      [0, 0, -1],
    );
    quad(
      [-0.29, 0.02, 2.75],
      [0.29, 0.02, 2.75],
      [0.29, 0.5, 0.7],
      [-0.29, 0.5, 0.7],
      DARK,
      [0, -1, 0],
    );
    box(-0.33, 0.62, 1.5, 0.33, 0.86, 1.92, RED);
    box(-0.36, 0.86, 1.47, 0.36, 0.9, 1.95, DARK, { skip: "" });
    box(-0.33, 0.5, 2.0, 0.33, 0.68, 2.36, RED);
    box(-0.36, 0.68, 1.97, 0.36, 0.72, 2.39, DARK, { skip: "" });
    lathe(
      [-0.42, 0.13, 2.82],
      [1, 0.13, 2.82],
      [
        [0.13, 0],
        [0.13, 0.84],
      ],
      10,
      RED,
      { cap: true },
    ); // seats, spade
    for (const s of [-1, 1]) {
      tube([s * 0.4, 0.5, 1.75], [s * 0.4, 0.42, 2.2], 0.022, 0.022, 5, IRON);
      tube([s * 0.33, 0.52, 1.75], [s * 0.4, 0.5, 1.75], 0.022, 0.022, 5, IRON);
      tube([s * 0.33, 0.42, 2.2], [s * 0.4, 0.42, 2.2], 0.022, 0.022, 5, IRON);
    }
    tube([0, 0.9, 0.62], [0, 1.4, 0.45], 0.05, 0.05, 7, "#6a6763");
    lathe(
      [0.36, 1.15, 0.42],
      [1, 1.15, 0.42],
      [
        [0.02, 0],
        [0.02, 0.12],
        [0.17, 0.12],
        [0.17, 0.15],
      ],
      10,
      GUN,
    );
    // the gun: a long slim chase stepping up to the jacket, closed at the breech
    const el = (36 * Math.PI) / 180,
      dir = [0, Math.sin(el), -Math.cos(el)],
      T = [0, 1.8, 0.09],
      at = (d) => [0, T[1] + dir[1] * d, T[2] + dir[2] * d];
    lathe(
      at(-1.1),
      at(0),
      [
        [0.05, -0.1],
        [0.1, -0.06],
        [0.165, 0],
        [0.19, 0.05],
        [0.19, 0.16],
        [0.178, 0.2],
        [0.182, 1.1],
        [0.17, 1.5],
        [0.158, 1.86],
      ],
      14,
      "#463d36",
      { cap: true },
    );
    lathe(
      at(-1.1),
      at(0),
      [
        [0.158, 1.86],
        [0.15, 1.88],
        [0.126, 1.9],
        [0.092, 3.6],
        [0.098, 3.63],
        [0.098, 3.7],
      ],
      14,
      GUN,
    );
    lathe(
      at(-1.1),
      at(0),
      [
        [0.098, 3.7],
        [0.052, 3.705],
      ],
      14,
      "#55504b",
    );
    lathe(
      at(-1.1),
      at(0),
      [
        [0.052, 3.705],
        [0.05, 3.45],
        [0, 3.45],
      ],
      12,
      "#0e0d0d",
    );
    G.muzzle = at(2.6);
    box(-0.03, 1.8 + 0.05, -0.02, 0.03, 1.8 + 0.26, 0.02, GUN, { skip: "b" });
    // chain from the hub along the ground
    const ch = [];
    for (let i = 0; i <= 5; i++)
      ch.push([0.98 + 0.02 * i, 0.72 - i * 0.138, 0.12 + 0.02 * i]);
    for (let i = 1; i <= 17; i++)
      ch.push([1.08 + Math.sin(i * 0.7) * 0.12, 0.03, 0.22 + i * 0.155]);
    for (let i = 0; i + 1 < ch.length; i++) {
      const a = ch[i],
        b = ch[i + 1],
        w = i % 2 ? 0.035 : 0.02;
      tube(a, b, w, w, 4, "#57534f");
    }
  }
  const cx = 167.6,
    cw = 110.9,
    yaw = -0.58,
    cy = y(cx, cw) + 0.03,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw),
    out = (lx, lz) => [cx + lx * cos + lz * sin, cw - lx * sin + lz * cos],
    cannon = new THREE.Object3D();
  cannon.name = "cannon";
  cannon.add(new THREE.Mesh(G.geometry(), material));
  cannon.position.set(cx, cy, cw);
  cannon.rotation.y = yaw;
  const mz = out(0, G.muzzle[2]);
  solid(
    [out(-0.95, -0.8), out(0.95, -0.8), out(0.95, 0.8), out(-0.95, 0.8)],
    cy - 1,
    cy + 1.5,
  );
  solid(
    [out(-0.4, 0.8), out(0.4, 0.8), out(0.4, 2.95), out(-0.4, 2.95)],
    cy - 1,
    cy + 0.8,
  );

  const group = new THREE.Group();
  group.add(new THREE.Mesh(K.geometry(), material), cannon);
  group.userData = {
    trees,
    solids,
    lamps,
    paint,
    keep: [
      rect(100, 90.5, 262, 114.6),
      rect(242, 78, 270, 132),
      rect(177, 121, 201.6, 144),
    ],
    cannonTris: G.tris,
    spots: {
      cannon: { x: cx, y: cy, z: cw, yaw },
      cannonMuzzle: { x: mz[0], y: cy + G.muzzle[1], z: mz[1] },
      oliveWest: { x: 126, y: y(126, cz(126)), z: cz(126), yaw: -Math.PI / 2 },
    },
  };
  return group;
}
