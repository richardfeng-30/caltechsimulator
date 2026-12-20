// Browne Dining Hall (Charles Luckman, 1960, as Chandler Dining Hall): low tan stucco blocks, a glass front under a long tiled
// lean-to, and a tall doorway at the corner. Plan and roofs from OSM and aerial views, the front from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const TAN = "#c7ad86",
  TAN2 = "#bfa47d",
  TRIM = "#b3986f",
  GLASS = "#39423f",
  BRONZE = "#2f2c28",
  PIPE = "#4b463e",
  PAVE = "#b9b2a4";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 163),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, tube, night, rnd, lantern, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const g = Math.max(y(136, 3), y(150, 1), y(162, 1)) + 0.08,
    LOW = g + 4.9;
  rec.plan = rec.rings;
  rec.base = g;
  rec.top = LOW - 0.5;
  rec.pitch = 0;
  rec.roofAt = () => LOW - 0.5;
  const pane = { d: 0.22, pane: GLASS, bar: BRONZE, bw: 0.07 },
    joint = (f, L, top, o) => {
      for (const h of [g + 2.35, g + 4.6])
        if (h < top - 0.5) {
          let p = 0;
          for (const v of [
            ...o
              .filter((v) => v.y < h + 0.04 && v.y + v.h > h)
              .sort((a, c) => a.u - c.u),
            { u: L, w: 0 },
          ]) {
            slab(f, p, v.u - v.w / 2, h, h + 0.035, 0.004, 0.012, TRIM, {
              open: "stb",
            });
            p = v.u + v.w / 2;
          }
        }
    };
  // a flat-roofed block; at(side) lists its openings, u from the left as seen from outside
  const block = (r, top, col, at = {}) => {
    const es = H.walls([r], {
      self: rec,
      foot: g - 1.6,
      top,
      col,
      at: (e) => at[e.side] || [],
    });
    for (const e of es) {
      joint(e.f, e.L, top, at[e.side] || []);
      slab(e.f, -0.05, e.L + 0.05, top - 0.08, top + 0.04, -0.2, 0.06, TRIM);
    }
    H.flat([r], top - 0.5, top, { trim: TRIM, col: "#b5b0a5" });
  };

  // ---- kitchens and stores at the back, the dining room, and the low west wing with its doors to the patio
  const ring = rec.rings[0],
    back = ring.slice(ring.findIndex((q) => q[0] > 167) + 1);
  block([[129.7, 11], [167.2, 11], ...back], LOW, TAN2, {
    W: [3, 7.5, 12, 16.5, 21].map((u) => ({
      u,
      y: g + 0.1,
      w: 3.6,
      h: 3.1,
      mx: 2,
      my: 1,
      g: 0.5,
      ...pane,
    })),
    E: [
      { u: 6, y: g + 0.1, w: 3, h: 3, mx: 0, my: 4, ...pane, pane: "#8f8a80" },
    ],
    S: [],
  });
  {
    const r = rect(137.9, 11.5, 159.4, 29),
      top = g + 7;
    H.walls([r], {
      self: rec,
      foot: LOW - 0.8,
      top,
      col: TAN,
      at: (e) =>
        e.side === "W" || e.side === "E"
          ? H.row(e, {
              step: 3.4,
              m: 1,
              y: LOW + 0.55,
              w: 2.6,
              h: 0.85,
              mx: 2,
              g: 0.4,
              ...pane,
            })
          : [],
    });
    H.flat([r], top - 0.4, top, { trim: TRIM, col: "#9b9588" });
    H.solid(r, LOW - 1, top - 0.4);
  }

  // ---- the front: the tall doorway block, the glass front under its tiles, and the plain block at the far end
  const N0 = 5.9,
    N1 = 2.9,
    TX = [138.7, 158],
    TT = g + 7.6;
  {
    const r = rect(133, N0, TX[0], 11.4);
    block(r, TT, TAN, {
      N: [
        {
          u: 2.85,
          y: g,
          w: 3.5,
          h: 4.7,
          mx: 1,
          my: 0,
          ...pane,
          d: 1.1,
          rev: BRONZE,
          g: 0.55,
        },
      ],
      W: [
        { u: 2.8, y: g + 0.9, w: 1.5, h: 3.8, mx: 0, my: 2, g: 0.4, ...pane },
      ],
    });
    H.solid(r, g - 1, TT - 0.5);
    const f = frame(TX[0], N0, "N");
    slab(f, 1.1, 4.6, g + 3.5, g + 3.62, -1.05, 0.03, BRONZE);
    quad(
      f.at(1.15, g + 3.62, -0.5),
      f.at(4.55, g + 3.62, -0.5),
      f.at(4.55, g + 4.65, -0.5),
      f.at(1.15, g + 4.65, -0.5),
      "#8fa6ad",
      f.n,
      1,
      0.35,
    );
    for (const u of [0.55, 5.15]) {
      const l = f.at(u, g + 2.5, 0.3);
      lantern(...l, 0.95, [0, 0, -0.28]);
      lamps.push({ x: l[0], y: g + 2.7, z: l[2] - 0.5 });
    }
  }
  {
    const r = rect(TX[1], 2.8, 167.2, 12.8);
    block(r, g + 6.1, TAN, { N: [] });
    H.solid(r, g - 1, g + 5.6);
    H.text(
      frame(167.2, 2.8, "N"),
      "BROWNE DINING HALL",
      4.6,
      g + 3.1,
      0.22,
      "#3f372c",
      { w: 0.03, t: 0.15 },
    );
  }
  {
    const f = frame(TX[1], N1, "N"),
      L = TX[1] - TX[0],
      eave = g + 3.75,
      p = 0.27,
      D = 8.6; // u runs west, from the far block to the door
    const o = [
      { u: 1.5, w: 1.9 },
      { u: 4.4, w: 1.9 },
      { u: 10.4, w: 8.6 },
    ].map((v) => ({ ...v, y: g, h: 3.1, door: 1, thru: 1 }));
    K.wall(f, L, g, eave - 0.1, o, TAN, { back: 0.45 });
    slab(f, 0, L, g - 1.6, g, -2.2, 0, PAVE, { open: "sb" });
    const F = { n: f.n, d: f.d, at: (u, h, w = 0) => f.at(u, h, w - 1.9) },
      n = 12;
    for (let i = 0; i < n; i++) {
      const a = (14.9 * i) / n,
        c = (14.9 * (i + 1)) / n,
        door = i === 5 || i === 6;
      quad(
        F.at(a, g, 0),
        F.at(c, g, 0),
        F.at(c, g + 3.6, 0),
        F.at(a, g + 3.6, 0),
        GLASS,
        f.n,
        1,
        0.35 + rnd() * 0.4,
      );
      slab(F, a - 0.04, a + 0.04, g, g + 3.6, 0, 0.08, BRONZE, { open: "tb" });
      slab(F, a, c, g + 2.3, g + 2.37, 0, 0.07, BRONZE, { open: "s" });
      if (door)
        slab(F, a + 0.08, a + 0.12, g + 0.95, g + 1.25, 0.05, 0.12, "#c9c4b8");
    }
    slab(F, 0, 14.9, g, g + 0.12, 0, 0.08, BRONZE, { open: "s" });
    K.wall(frame(TX[0] + 4.4, N1 + 1.9, "E"), 1.9, g, g + 3.6, [], TAN2);
    quad(
      f.at(0, eave - 0.3, -0.4),
      f.at(L, eave - 0.3, -0.4),
      f.at(L, eave - 0.3, -1.9),
      f.at(0, eave - 0.3, -1.9),
      "#8c7a5f",
      [0, -1, 0],
      0.9,
    );
    K.slope(TX[1] + 0.02, N1 - 0.55, "N", L + 0.04, D + 0.55, eave - 0.15, p, {
      step: 0.62,
      seg: 4,
      rib: 0.13,
    });
    K.eave(f, L, eave - 0.15, 0.55, { wood: 1.4 });
    for (const u of [0.12, 14.95])
      tube(f.at(u, g, 0.07), f.at(u, eave - 0.25, 0.07), 0.05, 0.05, 6, PIPE);
    for (let i = 0; i < 2; i++) {
      const l = f.at(8 + i * 5, g + 2.95, -1.2);
      lamps.push({ x: l[0], y: l[1], z: l[2] });
    }
    H.solid(rect(TX[0], N1, TX[0] + 4.3, 11.5), g - 1, eave - 0.2);
    H.solid(rect(TX[0], N1 + 1.9, TX[1], 11.5), g - 1, eave - 0.2);
    for (const [a, c] of [
      [0, 0.55],
      [2.45, 3.45],
      [5.35, 6.1],
    ])
      H.solid(H.plot(f, a, c, -0.45, 0), g - 1, eave - 0.2);
    H.solid(rect(TX[0], N1 - 0.5, TX[1], 11.5), eave - 0.3, eave, {
      roofAt: (x, z) => eave - 0.1 + (z - N1) * p,
    });
    H.solid(rect(TX[0], N1, TX[1], N1 + 2.2), g - 2, g);
    rec.rings = [
      [
        [129.7, 11],
        [133, 11.1],
        [133, N0],
        [TX[0], N0],
        [TX[0], N1 + 1.9],
        [TX[1], N1 + 1.9],
        [TX[1], 2.8],
        [167.2, 2.8],
        ...back,
      ],
    ];
  }
  H.plant(169, 15, 198, 30, LOW - 0.5, 16);
  H.plant(160.5, 14, 166, 28, LOW - 0.5, 3);
  H.plant(140, 14, 157, 27, g + 6.6, 3);
  box(171, LOW - 0.5, 22, 178, LOW + 1.9, 28, "#aaa598");

  // ---- the forecourt: banded paving, a jacaranda in a bed of green, bougainvillea by the door
  flat(
    [
      [124, -7.5],
      [160, -7.5],
      [160, -2.4],
      [141, -2.4],
      [139.5, 5.9],
      [133, 5.9],
      [131, 11],
      [126, 11],
    ],
    PAVE,
  );
  for (let i = 0; i < 9; i++)
    flat(rect(125 + i * 1.65, -7.5, 125.12 + i * 1.65, 5.6), "#8f897c");
  const bed = [
    [141.2, -1.6],
    [165.8, -1.6],
    [166, 2.6],
    [158, 2.6],
    [158, 2.7],
    [140.4, 2.7],
  ];
  flat(bed, "#6b5a3d", "#00f");
  for (let i = 0; i < 17; i++) {
    const x = 141.6 + i * 1.46,
      t = ["#5d7a40", "#6e8c4a", "#87a05c"][i % 3],
      h = 0.45 + rnd() * 0.55;
    if (x > 148.4 && x < 151.4) continue;
    bush(
      x,
      -1 + rnd() * 0.5,
      x + 1.25,
      0.2 + rnd(),
      y(x, 0) - 0.2,
      y(x, 0) + h,
      { cell: 0.7, j: 0.16, leaves: 6, tone: [t, "#567239"] },
    );
  }
  flat(rect(148.7, -3, 151.2, 2.9), PAVE);
  H.solid(rect(141.6, -1, 148.4, 1), g - 1, g + 0.55);
  H.solid(rect(151.4, -1, 166, 1), g - 1, g + 0.55);
  {
    const x = 138.9,
      z = 0.6,
      h = y(x, z);
    bush(x - 1.2, z - 1, x + 1.2, z + 1, h - 0.2, h + 1, {
      cell: 0.7,
      j: 0.2,
      leaves: 10,
      size: 0.24,
      tone: ["#8c2a5c", "#a5336d", "#6f2249", "#5d7a40"],
    });
    H.solid(rect(x - 1.1, z - 0.9, x + 1.1, z + 0.9), h - 1, h + 0.9);
  }
  for (const [x, z, k, s] of [
    [145, 0.4, "jacaranda", 0.8],
    [168.9, 1.6, "broad", 0.75],
    [129.4, 4.2, "broad", 1],
    [170.6, 8.2, "broad", 0.85],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(123, -8, 168, 12)],
    solids: H.solids,
    spots: {
      browne: { x: 133.6, y: y(133.6, -6.4), z: -6.4, yaw: -2.6, pitch: 0.02 },
    },
  };
  return m;
}
