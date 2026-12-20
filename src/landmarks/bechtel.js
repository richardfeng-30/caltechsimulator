// Bechtel Residence (ZGF, 2018): board-formed concrete in a ring round a garden, with tall bronze window strips, glass where
// the wings meet, solar panels on every roof, and a low dark dining pavilion with a wooden soffit opening to the brick mall.
// Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CONC = "#8f877a",
  CONC2 = "#978f81",
  DARK = "#36322e",
  GLASS = "#4b5c64",
  BRONZE = "#2b2826",
  WOOD = "#a9713f",
  SLAT = "#8f4f33",
  CAP = "#aba395",
  BRICK = "#7c463d",
  ROOF = "#d6d3cb";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 81),
    H = shell(ctx, K),
    { box, frame, slab, quad, wall, lathe, night, rnd } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const b = rec.base,
    T3 = b + 11.2,
    T2 = b + 7.9,
    tall = [
      [-10, -323.6],
      [47.5, -323.5],
      [47.3, -329.5],
      [88, -329.3],
      [88.8, -265.9],
      [72.5, -265.9],
      [72.5, -312.8],
      [44.2, -312.7],
      [44.2, -307.8],
      [-10, -307.7],
    ],
    low = [
      [-9.8, -307.7],
      [6.4, -307.7],
      [7.1, -276.1],
      [30.4, -276.3],
      [30.4, -266.1],
      [-8.4, -266.5],
    ];
  rec.plan = rec.rings;
  rec.rings = [tall];
  rec.top = T3 - 0.7;
  H.solid(low, b - 2, T2 - 0.7);

  // ---- the concrete wings. Each bronze strip holds a window and a bank of louvres per floor; links are sheets of glass.
  const LINK = [
      [13, "S"],
      [42, "N"],
      [44.2, "W"],
      [80, "N", 1],
    ],
    strips = [];
  function wing(ring, top, floors) {
    const es = H.walls([ring], {
      self: rec,
      top,
      col: (e) => (e.i % 2 ? CONC : CONC2),
      at: (e) => {
        const out = [];
        for (const [x, s] of LINK) {
          const u =
            Math.abs(e.f.d[0]) > 0.5 ? (x - e.f.at(0, 0)[0]) / e.f.d[0] : -1;
          if (floors === 3 && e.side === s && u > 3 && u < e.L - 3)
            out.push({
              u,
              y: b + 0.1,
              w: 4.2,
              h: top - b - 0.9,
              d: 0.5,
              mx: 2,
              my: 8,
              pane: "#6b828a",
              bar: "#8e959a",
              g: 0.3,
              link: 1,
            });
        }
        if (floors === 3 && e.side === "S" && e.x > 73) {
          const big = {
            u: e.L * 0.42,
            y: b + 4.2,
            w: 5.6,
            h: top - b - 5.1,
            d: 0.5,
            pane: DARK,
            big: 1,
          };
          strips.push([e.f, big]);
          return [
            big,
            {
              u: e.L * 0.82,
              y: b + 0.1,
              w: 1.8,
              h: 2.7,
              d: 0.2,
              pane: "#5f5a52",
            },
          ];
        }
        out.push(
          ...H.row(e, {
            step: 5.3,
            m: 1.6,
            y: b + 0.75,
            w: 2.3,
            h: top - b - 1.45,
            d: 0.36,
            pane: DARK,
            skip: (u) => {
              const p = e.f.at(u, 0, 1);
              return (
                ctx.inside([tall, low], p[0], p[2]) ||
                out.some((o) => Math.abs(o.u - u) < 4)
              );
            },
          }),
        );
        for (const o of out) if (!o.link) strips.push([e.f, o]);
        return out;
      },
    });
    for (const e of es)
      if (e.L > 2) {
        for (let k = 1; k < floors; k++)
          for (const [u0, u1] of gaps(e, strips))
            slab(
              e.f,
              u0,
              u1,
              b + 3.6 * k + 0.02,
              b + 3.6 * k + 0.1,
              -0.02,
              0.012,
              "#837b6e",
              { open: "stb" },
            );
      }
    H.flat([ring], top - 0.7, top, { col: ROOF, trim: CAP, t: 0.4 });
    return es;
  }
  const gaps = (e, l) => {
    const o = l
        .filter((s) => s[0] === e.f)
        .map((s) => [s[1].u - s[1].w / 2, s[1].u + s[1].w / 2])
        .sort((a, c) => a[0] - c[0]),
      r = [];
    let u = 0;
    for (const [a, c] of o) {
      if (a > u + 0.1) r.push([u, a]);
      u = c;
    }
    if (e.L > u + 0.1) r.push([u, e.L]);
    return r;
  };
  wing(tall, T3, 3);
  wing(low, T2, 2);
  for (const [f, o] of strips) {
    if (o.big) {
      for (const [a, c] of [
        [b + 4.5, b + 6.7],
        [b + 7.5, b + 9.9],
      ]) {
        quad(
          f.at(o.u - 2.6, a, -0.44),
          f.at(o.u + 2.6, a, -0.44),
          f.at(o.u + 2.6, c, -0.44),
          f.at(o.u - 2.6, c, -0.44),
          GLASS,
          f.n,
          1,
          0.5,
        );
        for (let h = a + 0.12; h < c; h += 0.27)
          slab(f, o.u - 2.75, o.u + 2.75, h, h + 0.07, -0.36, -0.04, SLAT, {
            open: "s",
          });
        for (const d of [-1.4, 0, 1.4])
          slab(f, o.u + d - 0.05, o.u + d + 0.05, a, c, -0.44, -0.1, BRONZE, {
            open: "tb",
          });
      }
      continue;
    }
    if (o.y < b + 0.5) continue;
    for (let h = b + 0.95; h < o.y + o.h - 1.6; h += 3.6) {
      const w = 1.02,
        t = Math.min(h + 1.75, o.y + o.h - 0.9);
      quad(
        f.at(o.u - w, h, -0.33),
        f.at(o.u + w, h, -0.33),
        f.at(o.u + w, t, -0.33),
        f.at(o.u - w, t, -0.33),
        GLASS,
        f.n,
        1,
        night(),
      );
      slab(f, o.u - 0.04, o.u + 0.04, h, t, -0.33, -0.26, BRONZE, {
        open: "tb",
      });
      slab(f, o.u - w, o.u + w, h + 0.55, h + 0.61, -0.33, -0.26, BRONZE, {
        open: "s",
      });
      for (let i = 0; i < 4; i++)
        slab(
          f,
          o.u - 1.12,
          o.u + 1.12,
          t + 0.12 + i * 0.2,
          t + 0.18 + i * 0.2,
          -0.34,
          -0.06,
          "#4a433c",
          { open: "s" },
        );
    }
  }
  const R3 = T3 - 0.7,
    R2 = T2 - 0.7;
  for (const [a, z, c, d, h, n] of [
    [-7, -320.5, 11, -316, R3, 2],
    [17, -320.5, 39, -311, R3, 4],
    [50, -326.5, 70, -316, R3, 4],
    [74.5, -307, 81, -289, R3, 7],
    [74.5, -273, 86, -268.6, R3, 2],
    [-7.4, -304, 4, -285, R2, 8],
  ])
    H.panels(a, z, c, d, h, n);
  H.plant(72, -327, 86, -314, R3, 5);
  H.plant(-7, -281, 5, -270, R2, 4);
  H.plant(74, -287, 86, -275, R3, 3);

  // ---- the dining pavilion: glass under a dark standing-seam roof that reaches out over the terrace
  const g = Math.max(y(34, -267), y(66, -267), y(40, -284)) + 0.1,
    hall = [
      [30.6, -270.6],
      [30.6, -276.3],
      [32.1, -288],
      [67, -282.4],
      [67, -270.6],
    ],
    roofR = [
      [30.5, -265.4],
      [30.5, -276.4],
      [31.9, -289],
      [67.8, -283.2],
      [67.8, -265.4],
    ],
    S0 = g + 3.5,
    S1 = g + 4.75;
  for (const e of H.edges([hall], rec)) {
    if (e.side === "W") continue;
    const n = Math.max(2, Math.round(e.L / 2.1));
    slab(e.f, 0, e.L, g - 1.2, g + 0.08, -0.1, 0.02, CAP, { open: "b" });
    for (let i = 0; i < n; i++) {
      const a = (e.L * i) / n,
        c = (e.L * (i + 1)) / n;
      quad(
        e.f.at(a, g, 0),
        e.f.at(c, g, 0),
        e.f.at(c, S0, 0),
        e.f.at(a, S0, 0),
        i % 5 === 3 ? "#6a4a33" : "#5c5549",
        e.f.n,
        1,
        0.42,
      );
      slab(e.f, a - 0.04, a + 0.04, g, S0, 0, 0.12, BRONZE, { open: "tb" });
    }
    slab(e.f, 0, e.L, g + 2.45, g + 2.52, 0, 0.09, BRONZE, { open: "s" });
  }
  H.cap([roofR], S0, WOOD, -1, 0.95);
  for (const e of H.edges([roofR], rec)) {
    slab(e.f, 0, e.L, S0 - 0.02, S1, -0.2, 0, DARK, { open: "s" });
    for (let u = 0.45; u < e.L; u += 0.9)
      slab(e.f, u, u + 0.04, S0, S1 - 0.05, 0, 0.045, "#46413c", {
        open: "tb",
      });
  }
  H.cap([roofR], S1 - 0.05, "#a9a69d");
  H.solid(roofR, S0, S1 - 0.05);
  H.solid(hall, g - 2, S0);
  H.panels(36, -280.4, 62, -268.4, S1 - 0.05, 6);
  for (let x = 32.2; x < 67; x += 0.9)
    quad(
      [x, S0 - 0.012, -270.5],
      [x + 0.03, S0 - 0.012, -270.5],
      [x + 0.03, S0 - 0.012, -265.5],
      [x, S0 - 0.012, -265.5],
      "#7c4f2b",
      [0, -1, 0],
    );
  for (const x of [32, 40.6, 49.2, 57.8, 66.4]) {
    box(x - 0.11, g - 1, -266.2, x + 0.11, S0, -265.98, BRONZE, { skip: "tb" });
    H.solid(rect(x - 0.15, -266.25, x + 0.15, -265.9), g - 1, S0);
    lathe(
      [x + 4, S0 - 0.12, -268.4],
      [x + 4, S0, -268.4],
      [
        [0.14, 0],
        [0.14, 0.12],
      ],
      8,
      "#ffe2b0",
      { g: 1 },
    );
    lamps.push({ x: x + 2, y: S0 - 0.4, z: -267.6 });
  }
  box(30.6, g - 1.4, -270.6, 68.4, g, -262.2, "#c3b9a8", { skip: "b" });
  H.solid(rect(30.6, -270.6, 68.4, -262.2), g - 2, g);
  for (let i = 1; i < 3; i++) {
    box(
      44,
      g - 1.4,
      -262.2 + (i - 1) * 0.4,
      56,
      g - 0.15 * i,
      -262.2 + i * 0.4,
      "#b5ab9a",
      { skip: "b" },
    );
    H.solid(rect(44, -262.2, 56, -262.2 + i * 0.4), g - 2, g - 0.15 * i);
  }
  const yy = y(50, -264);
  for (const [x, u] of [
    [34.6, 1],
    [40.4, 1],
    [60.4, 1],
    [65.4, 1],
  ])
    table(x, -264.2, u);
  function table(x, z, u) {
    K.lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.05, 0],
        [0.05, 0.7],
        [0.6, 0.7],
        [0.6, 0.75],
      ],
      9,
      "#4a4641",
      { cap: true },
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5,
        p = x + Math.cos(a) * 0.98,
        q = z + Math.sin(a) * 0.98;
      box(p - 0.2, g, q - 0.2, p + 0.2, g + 0.44, q + 0.2, WOOD);
      box(
        p + Math.cos(a) * 0.18 - 0.17,
        g + 0.44,
        q + Math.sin(a) * 0.18 - 0.17,
        p + Math.cos(a) * 0.18 + 0.17,
        g + 0.86,
        q + Math.sin(a) * 0.18 + 0.17,
        WOOD,
      );
    }
    if (u) {
      K.tube([x, g + 0.7, z], [x, g + 2.5, z], 0.03, 0.03, 5, "#8a8378");
      lathe(
        [x, g, z],
        [x, g + 1, z],
        [
          [1.45, 2.15],
          [0.05, 2.7],
        ],
        8,
        "#efe6d2",
      );
    }
    H.solid(rect(x - 0.6, z - 0.6, x + 0.6, z + 0.6), g - 0.5, g + 0.75);
  }

  // ---- the garden inside, and the brick mall outside
  const PATH = "#c5bcab";
  for (const r of [
    [
      [67.8, -262],
      [72.5, -262],
      [72.5, -300],
      [70, -306.5],
      [67.8, -300],
    ],
    [
      [69, -298],
      [70, -302],
      [12, -304.5],
      [12, -301.4],
    ],
    [
      [8.6, -304],
      [11, -304],
      [11, -278],
      [8.6, -278],
    ],
    [
      [31, -290.6],
      [69, -284.4],
      [69, -286.8],
      [31, -293],
    ],
    [
      [28, -279],
      [31, -290],
      [36, -302],
      [33, -302],
      [25, -279],
    ],
  ])
    flat(r, PATH);
  for (const r of [rect(7.2, -300, 8.6, -280), rect(44, -311.6, 70, -307.4)]) {
    flat(r, "#8d7a5c", "#00f");
    K.bush(
      r[0][0] + 0.2,
      r[0][1] + 0.3,
      r[2][0] - 0.2,
      r[2][1] - 0.3,
      y(r[0][0], r[0][1]) - 0.2,
      y(r[0][0], r[0][1]) + 0.6,
      { cell: 1.5, j: 0.2, leaves: 2, tone: ["#6b8455", "#7d9467", "#5f7a4e"] },
    );
  }
  flat(rect(-16, -259.4, 95, -251.2), BRICK, "#0ff");
  for (let x = -12; x < 92; x += 9)
    flat(rect(x, -258.2, x + 5.4, -252.4), "#a06e60");
  for (const [a, c] of [
    [-7, 4],
    [8, 29],
    [74, 87],
  ]) {
    flat(rect(a, -265.6, c, -260.4), "#9a8a6c", "#00f");
    K.bush(a + 0.6, -264.6, c - 0.6, -263, y(a, -264) - 0.2, y(a, -264) + 0.5, {
      cell: 1.6,
      j: 0.2,
      leaves: 2,
      tone: ["#6b8455", "#7d9467", "#8aa07a"],
    });
    for (let x = a + 2.6; x < c; x += 7.4)
      trees.push({ x, z: -261.6, kind: "broad", s: 0.5 + rnd() * 0.14 });
  }
  for (const [x, z, k, s] of [
    [18, -296, "broad", 0.85],
    [15.4, -284, "olive", 0.8],
    [25.6, -299, "jacaranda", 0.7],
    [44, -298, "broad", 0.7],
    [52, -296.6, "broad", 0.62],
    [60, -295, "broad", 0.68],
    [40, -305.6, "olive", 0.9],
    [56, -303.6, "jacaranda", 0.75],
    [63.6, -291, "olive", 0.7],
  ])
    trees.push({ x, z, kind: k, s });
  for (const x of [-12, 12, 36, 60, 84]) {
    const z = -250.6,
      h = y(x, z);
    lathe(
      [x, h, z],
      [x, h + 1, z],
      [
        [0.12, -0.2],
        [0.07, 0.3],
        [0.055, 3.7],
      ],
      7,
      BRONZE,
    );
    lathe(
      [x, h, z],
      [x, h + 1, z],
      [
        [0.1, 3.7],
        [0.42, 3.95],
        [0.42, 4.02],
        [0.06, 4.06],
      ],
      10,
      BRONZE,
    );
    lathe(
      [x, h, z],
      [x, h + 1, z],
      [
        [0.36, 3.9],
        [0.1, 3.72],
      ],
      10,
      "#ffe6bb",
      { g: 1 },
    );
    lamps.push({ x, y: h + 3.6, z });
    H.solid(rect(x - 0.1, z - 0.1, x + 0.1, z + 0.1), h - 1, h + 4);
  }

  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-11, -266, 90, -251), rect(6.5, -308, 72.4, -266)],
    solids: H.solids,
    spots: { bechtel: { x: 54, y: y(54, -250.4), z: -250.4, yaw: -0.35 } },
  };
  return m;
}
