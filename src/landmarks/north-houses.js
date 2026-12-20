// The North Houses (Smith, Powell & Morgridge, 1960): Page, Lloyd and Venerable. Two storeys of yellow-tan stucco under wide
// tiled eaves, sliding windows in flat grey frames with an air conditioner in every other one, and a low glass-walled
// lounge with a pebbled fascia on each. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const WALL = "#dcc592",
  FRAME = "#8e8b82",
  BROWN = "#5a4030",
  PEB = ["#b3a68d", "#ac9f86", "#b9ad95", "#a89b84"],
  BRONZE = "#3a322c",
  CONC = "#cfc7b6";
const PLAN = {
  page: {
    id: "w32735362",
    body: [
      [129.8, 47.3],
      [146, 47.3],
      [146, 54.2],
      [168.5, 54.2],
      [168.5, 94.7],
      [152.7, 94.7],
      [152.7, 69.5],
      [129.8, 69.5],
    ],
    lounge: rect(152.7, 30.5, 168.5, 54.2),
    glass: "EW",
    roofs: [
      [152.7, 54.2, 168.5, 94.7],
      [129.8, 54.2, 160.6, 69.5, { hi: 0 }],
      [129.8, 47.3, 146, 61, { hi: 0, axis: "z" }],
    ],
    doors: [
      [152.7, 79, "W"],
      [168.5, 70, "E"],
    ],
  },
  lloyd: {
    id: "w32735342",
    body: [
      [187.2, 54.5],
      [203.3, 54.5],
      [203.3, 79.1],
      [225.8, 79.1],
      [225.8, 95.3],
      [187.2, 95.3],
    ],
    lounge: [
      [181.9, 35.3],
      [198, 35.3],
      [198, 54.5],
      [187.2, 54.5],
      [187.2, 59.2],
      [181.9, 59.2],
    ],
    glass: "EW",
    roofs: [
      [187.2, 54.5, 203.3, 95.3],
      [195.2, 79.1, 225.8, 95.3, { lo: 0 }],
    ],
    doors: [
      [203.3, 70, "E"],
      [214, 79.1, "N"],
    ],
  },
  venerable: {
    id: "w32735305",
    body: [
      [212.3, 20.8],
      [228.3, 20.8],
      [228.3, 41.9],
      [247.4, 41.9],
      [247.4, 72.9],
      [231.8, 72.9],
      [231.8, 57.4],
      [212.3, 57.4],
    ],
    lounge: rect(198, 20.7, 212.3, 37.7),
    glass: "W",
    roofs: [
      [212.3, 20.8, 228.3, 57.4],
      [220.3, 41.9, 247.4, 57.4, { lo: 0 }],
      [231.8, 49.6, 247.4, 72.9, { lo: 0 }],
    ],
    doors: [
      [222, 57.4, "S"],
      [247.4, 60, "E"],
    ],
  },
};

export default function build(ctx) {
  const { THREE, byId, inside, heightAt: y, material } = ctx,
    K = kit(ctx, 41),
    H = shell(ctx, K),
    { box, frame, slab, quad, tube, lathe, night, rnd } = K,
    trees = [],
    lamps = [],
    paint = [],
    keep = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const along = (f, p) =>
      (p[0] - f.at(0, 0)[0]) * f.d[0] + (p[1] - f.at(0, 0)[2]) * f.d[2],
    off = (f, p) =>
      (p[0] - f.at(0, 0)[0]) * f.n[0] + (p[1] - f.at(0, 0)[2]) * f.n[2];

  for (const h of Object.values(PLAN)) {
    const rec = byId.get(h.id),
      top = rec.top,
      gl = y(
        (h.lounge[0][0] + h.lounge[2][0]) / 2,
        (h.lounge[0][1] + h.lounge[2][1]) / 2,
      ),
      FT = gl + 4.1;
    // ---- two storeys of rooms
    const es = H.walls([h.body], {
      self: rec,
      top,
      col: WALL,
      k: 0.97 + rnd() * 0.05,
      at: (e) => {
        const out = [];
        for (const [x, z, s] of h.doors)
          if (e.side === s && Math.abs(off(e.f, [x, z])) < 0.3) {
            const u = along(e.f, [x, z]);
            if (u > 1 && u < e.L - 1)
              out.push({
                u,
                y: y(x, z) + 0.12,
                w: 1.9,
                h: 2.35,
                d: 0.3,
                mx: 1,
                sur: 0.16,
                flat: 1,
                sill: 0,
                sc: BROWN,
                pane: "#4a3226",
                bar: "#2d211a",
                door_: 1,
                g: 0.25,
              });
          }
        for (let k = 0; k < 2; k++) {
          const b = top - 2.3 - 3.1 * k;
          out.push(
            ...H.row(e, {
              step: 3.7,
              m: 0.9,
              y: b,
              w: 2,
              h: 1.35,
              d: 0.16,
              mx: 1,
              sur: 0.2,
              flat: 1,
              sc: FRAME,
              pane: "#3a474d",
              bar: "#c9c6bd",
              skip: (u) => {
                const p = e.f.at(u, 0, 1);
                return (
                  b < y(p[0], p[2]) + 0.5 ||
                  (b < FT + 0.3 && inside([h.lounge], p[0], p[2])) ||
                  out.some((o) => o.door_ && Math.abs(o.u - u) < 2.3 && k)
                );
              },
            }),
          );
        }
        return out;
      },
    });
    for (const e of es) {
      if (e.L < 2) continue;
      const n = Math.max(1, Math.round(e.L / 15)),
        bays = Math.max(1, Math.round((e.L - 1.8) / 3.7));
      for (let i = 0; i < n; i++) {
        const u = i
          ? 0.9 + ((e.L - 1.8) / bays) * Math.round((bays * i) / n)
          : 0.35;
        slab(e.f, u - 0.05, u + 0.05, e.ground, top - 0.1, 0.02, 0.13, BROWN, {
          open: "tb",
        });
      }
      const step = (e.L - 1.8) / Math.max(1, Math.round((e.L - 1.8) / 3.7));
      for (let u = 0.9 + step / 2; u < e.L - 0.9; u += step)
        for (let k = 0; k < 2; k++) {
          const b = top - 2.3 - 3.1 * k,
            p = e.f.at(u, 0, 1);
          if (
            rnd() < 0.5 ||
            !e.open(u) ||
            b < y(p[0], p[2]) + 0.5 ||
            inside([h.lounge], p[0], p[2]) ||
            h.doors.some(
              (d) =>
                Math.abs(off(e.f, d)) < 0.3 &&
                Math.abs(along(e.f, d) - u) < 2.5,
            )
          )
            continue;
          slab(
            e.f,
            u + 0.16,
            u + 0.84,
            b + 0.02,
            b + 0.46,
            -0.1,
            0.3,
            "#d9d6cc",
          );
          slab(
            e.f,
            u + 0.22,
            u + 0.78,
            b + 0.08,
            b + 0.4,
            0.3,
            0.305,
            "#8f8d86",
            { open: "stb" },
          );
        }
    }
    for (const [x, z, s] of h.doors) {
      const f = frame(x, z, s),
        g = y(x, z),
        p =
          s === "E"
            ? [x, z + 1.6]
            : s === "W"
              ? [x, z - 1.6]
              : s === "N"
                ? [x + 1.6, z]
                : [x - 1.6, z],
        F = frame(...p, s);
      slab(F, 0, 3.2, g + 2.75, g + 2.95, 0, 1.7, CONC);
      slab(F, 0.3, 2.9, g - 0.3, g + 0.1, 0, 1.4, CONC);
      const l = f.at(0, 0, 0.9);
      lathe(
        [l[0], g + 2.6, l[2]],
        [l[0], g + 3, l[2]],
        [
          [0.16, 0],
          [0.16, 0.15],
        ],
        8,
        "#ffe6b8",
        { g: 1, cap: true },
      );
      lamps.push({ x: l[0], y: g + 2.6, z: l[2] });
    }
    const tops = h.roofs.map(([a, b, c, d, o]) =>
        K.roof(a, b, c, d, top, { o: 1.05, p: 0.34, step: 0.8, seg: 2, ...o }),
      ),
      roofAt = (x, z) => Math.max(top, ...tops.map((f) => f(x, z)));
    for (const [a, b, c, d] of h.roofs)
      for (let i = 0, n = Math.round(Math.max(c - a, d - b) / 11); i < n; i++) {
        const t = (i + 0.5) / n,
          w = c - a > d - b,
          x = w ? a + (c - a) * t : (a + c) / 2 + (i % 2 ? 4 : -4),
          z = w ? (b + d) / 2 + (i % 2 ? 4 : -4) : b + (d - b) * t,
          r = roofAt(x, z);
        box(x - 0.8, r - 0.5, z - 0.7, x + 0.8, r + 0.55, z + 0.7, "#5d4a42");
        box(
          x - 0.95,
          r + 0.55,
          z - 0.85,
          x + 0.95,
          r + 0.66,
          z + 0.85,
          "#8b7a6c",
        );
      }
    // ---- the lounge: glass from floor to roof behind a pebbled fascia
    const G = H.edges([h.lounge], rec);
    for (const e of G) {
      const m = e.f.at(e.L / 2, 0, 0.5);
      if (inside([h.body], m[0], m[2])) continue;
      const open = e.open(e.L / 2),
        g0 = e.ground - 0.8,
        gs = gl + 0.1;
      if (open && e.L > 4 && h.glass.includes(e.side)) {
        const n = Math.round(e.L / 1.75);
        slab(e.f, 0, e.L, g0, gs, -0.1, 0, CONC, { open: "sb" });
        for (let i = 0; i < n; i++) {
          const u0 = (e.L * i) / n,
            u1 = (e.L * (i + 1)) / n,
            gx = rnd() < 0.75 ? 0.5 + rnd() * 0.4 : 0;
          quad(
            e.f.at(u0, gs, -0.06),
            e.f.at(u1, gs, -0.06),
            e.f.at(u1, FT - 1.1, -0.06),
            e.f.at(u0, FT - 1.1, -0.06),
            rnd() < 0.3 ? "#8d8574" : "#4a5353",
            e.f.n,
            1,
            gx,
          );
          slab(e.f, u0 - 0.05, u0 + 0.05, gs, FT - 1.1, -0.06, 0.07, BRONZE, {
            open: "tb",
          });
        }
        slab(e.f, 0, e.L, gs + 2.15, gs + 2.23, -0.06, 0.05, BRONZE, {
          open: "s",
        });
      } else K.wall(e.f, e.L, g0, FT - 1.05, [], WALL, {});
      const n = Math.max(1, Math.round(e.L / 2.4)),
        w = open ? 0.8 : 0.05;
      for (let i = 0; i < n; i++)
        slab(
          e.f,
          (i ? (e.L * i) / n : -w) + 0.02,
          (i < n - 1 ? (e.L * (i + 1)) / n : e.L + w) - 0.02,
          FT - 1.1,
          FT,
          0,
          w,
          PEB[(rnd() * 4) | 0],
          { open: i && i < n - 1 ? "s" : "" },
        );
      slab(e.f, -w, e.L + w, FT, FT + 0.07, -0.4, w + 0.05, "#8a8478");
    }
    H.cap([h.lounge], FT - 0.02, "#c9c5ba");
    const B = h.lounge.reduce(
      (a, p) => [
        Math.min(a[0], p[0]),
        Math.min(a[1], p[1]),
        Math.max(a[2], p[0]),
        Math.max(a[3], p[1]),
      ],
      [1e9, 1e9, -1e9, -1e9],
    );
    H.plant(B[0] + 2, B[1] + 2, B[2] - 2, Math.min(B[3], 53) - 2, FT - 0.02, 4);
    H.solid(h.lounge, gl - 3, FT + 0.05);
    rec.plan = rec.rings;
    rec.rings = [h.body];
    rec.roofAt = roofAt;
  }

  // ---- the paved courts: Lloyd's checkerboard and its mural, concrete bands behind Page
  {
    const x0 = 199,
      z0 = 39,
      s = 1.45;
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 10; j++) {
        const x = x0 + i * s,
          z = z0 + j * s,
          p = (a, b) => [x + a * s, y(x + a * s, z + b * s) + 0.05, z + b * s];
        quad(
          p(0, 0),
          p(1, 0),
          p(1, 1),
          p(0, 1),
          (i + j) % 2 ? "#8d8b86" : "#c4c0b6",
          [0, 1, 0],
          0.95 + rnd() * 0.08,
        );
      }
    flat(rect(198, 37.7, 212.3, 54.5), "#b7b0a2");
    keep.push(rect(198, 37.7, 212.3, 57));
    const f = frame(199.6, 37.76, "S"),
      g = y(205, 38),
      m = (a, b, c, d, col, w) =>
        quad(
          f.at(a, g + b, w),
          f.at(c, g + b, w),
          f.at(c, g + d, w),
          f.at(a, g + d, w),
          col,
          f.n,
        );
    m(0, 0.55, 10.6, 2.75, "#8ec3d8", 0.04);
    m(0, 0.55, 10.6, 1.35, "#4f9bb5", 0.05);
    lathe(
      f.at(5.2, g + 1.35, 0.045),
      f.at(5.2, g + 1.35, 1),
      [
        [0.62, 0],
        [0.62, 0.012],
      ],
      18,
      "#f3d46a",
      { cap: true },
    );
    m(4.4, 0.95, 6, 1.35, "#4f9bb5", 0.065);
    for (const [a, b, h] of [
      [6.6, 2.2, 1.1],
      [7.9, 2.7, 1.45],
      [0, 1.6, 0.5],
    ])
      K.tri(
        f.at(a, g + 0.55, 0.075),
        f.at(Math.min(10.6, a + b), g + 0.55, 0.075),
        f.at(a + b * 0.6, g + 0.55 + h, 0.075),
        "#5f8f4c",
        f.n,
      );
    slab(f, -0.5, 11.1, g - 0.4, g + 0.42, 0, 0.55, "#7a5a42");
    H.solid(rect(199.1, 37.7, 210.7, 38.3), g - 1, g + 0.42);
    flat(rect(168.5, 31, 181.9, 58), "#a9a293");
    for (const z of [34, 41, 48])
      flat(rect(169.2, z, 181.2, z + 4.6), "#c9c2b3");
    keep.push(rect(168.5, 31, 181.9, 60));
    const gn = y(175, 44);
    for (const x of [170.2, 180.2]) {
      tube([x, gn - 0.3, 45.4], [x, gn + 2.4, 45.4], 0.05, 0.05, 6, "#6a6a66");
      H.solid(rect(x - 0.08, 45.3, x + 0.08, 45.5), gn - 1, gn + 2.4);
    }
    for (let i = 0; i < 4; i++)
      slab(
        frame(170.2, 45.4, "S"),
        0,
        10,
        gn + 1.55 + i * 0.26,
        gn + 1.58 + i * 0.26,
        0,
        0.02,
        "#e9e4d8",
        { open: "s" },
      );
  }
  for (const [a, b, c, d] of [
    [204.6, 80.5, 0, 0],
    [153.6, 95.2, 8, 1],
    [190, 95.9, 6, 1],
    [214, 95.9, 9, 1],
    [233, 73.5, 12, 1],
    [213.6, 57.9, 5, 1],
  ])
    if (c)
      K.bush(a, b, a + c, b + d, y(a, b) - 0.2, y(a, b) + 0.85, {
        cell: 1.1,
        j: 0.16,
        leaves: 2,
      });
  for (const [x, z, k, s] of [
    [144.5, 78, "broad", 1.05],
    [137.5, 75, "jacaranda", 0.9],
    [175, 66, "jacaranda", 1.15],
    [178, 76, "broad", 0.8],
    [212, 67, "oak", 0.85],
    [222, 70, "olive", 0.9],
    [237.5, 34, "broad", 1],
    [252.6, 47, "oak", 1],
    [238, 62.5 + 16, "olive", 0.9],
    [136, 39, "broad", 0.8],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material),
    at = (x, z, yaw) => ({ x, y: y(x, z), z, yaw });
  m.userData = {
    trees,
    lamps,
    paint,
    keep,
    solids: H.solids,
    spots: {
      page: at(143.5, 87.5, -0.95),
      lloyd: at(215.6, 101.6, 0),
      venerable: at(242.5, 83, 0.2),
    },
  };
  return m;
}
