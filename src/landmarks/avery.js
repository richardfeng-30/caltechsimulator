// Avery House (Moore Ruble Yudell, 1996): tiled wings round two linked courts, a small lookout tower, and along Moore Walk a
// long white arcade that starts at the block lettered AVERY HOUSE. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CREAM = "#e6d9bd",
  TRIM = "#efe4cc",
  TERRA = "#b06a50",
  IRON = "#33302c",
  WOOD = "#6a4630";

export default function build(ctx) {
  const { THREE, building: rec, inside, heightAt: y, material } = ctx,
    K = kit(ctx, 51),
    H = shell(ctx, K),
    { box, frame, slab, quad, wall, slope, lantern, night, rnd } = K,
    trees = [],
    lamps = [],
    paint = [],
    keep = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  // the mapped outline without the arcade's east end, which is open
  const ring = rec.rings[0].filter(([x, z]) => !(z > -267 && x > 168)),
    k = ring.findIndex(([x, z]) => x > 172 && z > -301 && z < -299);
  ring.splice(k + 1, 0, [173.4, -264.7]);
  rec.plan = rec.rings;
  rec.rings = [ring];
  const top = rec.top;
  const Z0 = -264.7,
    Z1 = -260.1,
    XA = 107.4,
    XB = 175.8,
    L = XB - XA,
    n = 16,
    B = L / n,
    g = Math.max(y(XA, Z1), y(XB, Z1)) + 0.12,
    SP = g + 2.35,
    R = 1.5,
    CE = SP + R + 0.35,
    AT = CE + 0.75;
  const S = frame(XA, Z1, "S"),
    arch = (u, w = R * 2) => ({
      u,
      y: SP,
      w,
      h: w / 2,
      arch: 1,
      door: 1,
      thru: 1,
    });

  // ---- the rooms: two storeys of steel windows under deep eaves
  H.walls([ring], {
    self: rec,
    top,
    col: CREAM,
    at: (e) => {
      const out = [];
      if (e.side === "S" && Math.abs(e.z - Z0) < 1.2)
        for (let i = 0; i < n; i++) {
          const x = XA + B * (i + 0.5),
            u = x - e.f.at(0, 0)[0];
          if (u > 1.2 && u < e.L - 1.2)
            out.push(
              i % 4 === 2
                ? {
                    u,
                    y: g,
                    w: 1.6,
                    h: 2.4,
                    d: 0.3,
                    mx: 1,
                    my: 1,
                    pane: "#4c3527",
                    bar: "#2d211a",
                  }
                : {
                    u,
                    y: g + 0.9,
                    w: 1.5,
                    h: 1.6,
                    d: 0.25,
                    mx: 1,
                    my: 1,
                    g: night(),
                  },
            );
        }
      if (e.side === "S" && e.x < 112)
        out.push({
          u: 1.7,
          y: g,
          w: 1.3,
          h: 2.3,
          d: 0.3,
          pane: "#5a3a28",
          mx: 0,
          bar: "#2d211a",
        });
      const low = out.length;
      for (let j = 0; j < 2; j++) {
        if (j && low) break;
        const b = top - 2.55 - 3.35 * j;
        out.push(
          ...H.row(e, {
            step: 3.9,
            m: 1.1,
            y: b,
            w: 1.45,
            h: 1.65,
            d: 0.2,
            mx: 1,
            my: 2,
            bar: "#49463e",
            pane: "#36434a",
            skip: (u) => {
              const p = e.f.at(u, 0, 1);
              return b < y(p[0], p[2]) + 0.6;
            },
          }),
        );
      }
      return out;
    },
  });
  const tops = [
    [104.2, -329.6, 137.1, -313.8],
    [131, -322, 173.6, -306.4],
    [104.2, -318, 115.4, -265.5],
    [113.5, -299.2, 132.3, -287.3, { lo: 0 }],
    [161.1, -315, 173.4, -264.7],
    [143.4, -277.8, 164, -264.7, { hi: 0 }],
    [143.4, -287, 152.4, -272, { hi: 0, axis: "z" }],
  ].map(([a, b, c, d, o]) =>
    K.roof(a, b, c, d, top, { o: 0.85, p: 0.34, step: 0.8, seg: 2, ...o }),
  );
  H.cap([ring], top - 0.02, "#c9c2b4");
  rec.roofAt = (x, z) => Math.max(top, ...tops.map((f) => f(x, z)));
  {
    const x0 = 118.6,
      x1 = 122.2,
      z0 = -295.2,
      z1 = -291.6,
      b = top - 0.5,
      t = top + 5.6;
    for (const [x, z, s] of [
      [x0, z1, "S"],
      [x1, z0, "N"],
      [x0, z0, "W"],
      [x1, z1, "E"],
    ])
      wall(
        frame(x, z, s),
        3.6,
        b,
        t,
        [{ u: 1.8, y: t - 2.3, w: 2.2, h: 1.7, thru: 1 }],
        TRIM,
        { back: 0.3 },
      );
    H.cap([rect(x0, z0, x1, z1)], t - 2.5, "#b9ab90");
    K.roof(x0, z0, x1, z1, t, { o: 0.6, p: 0.4, step: 0.9, seg: 1 });
    lantern(120.4, t - 1.2, -293.4, 0.9);
    H.solid(rect(x0, z0, x1, z1), b, t + 0.4);
  }
  for (const [x, z] of [
    [111, -322],
    [148, -314.5],
    [167.5, -290],
    [125.5, -293.4],
    [109.8, -276],
  ])
    K.chimney(x, z, rec.roofAt(x, z) - 0.5, rec.roofAt(x, z) + 1.2, 0.9, TRIM);

  // ---- the arcade: arches to the walk all along, and arches behind where it crosses the court
  wall(
    S,
    L,
    SP,
    AT,
    Array.from({ length: n }, (_, i) => arch(B * (i + 0.5))),
    CREAM,
    { back: 0.55, inner: "#e0cfae" },
  );
  const CX0 = 115.4,
    CX1 = 143.4,
    m = 6,
    b2 = (CX1 - CX0) / m,
    N = frame(CX1, Z0, "N");
  wall(
    N,
    CX1 - CX0,
    SP,
    AT,
    Array.from({ length: m }, (_, i) => arch(b2 * (i + 0.5))),
    CREAM,
    { back: 0.55, inner: "#e0cfae" },
  );
  const pier = (f, u, w, last) => {
    slab(f, u - w, u + w, g - 1.2, SP, -0.55, 0, CREAM, { open: "tb" });
    quad(
      f.at(u - w, g - 1.2, -0.55),
      f.at(u + w, g - 1.2, -0.55),
      f.at(u + w, SP, -0.55),
      f.at(u - w, SP, -0.55),
      "#e0cfae",
      [-f.n[0], 0, -f.n[2]],
      0.92,
    );
    slab(f, u - w - 0.07, u + w + 0.07, SP - 0.2, SP, -0.62, 0.07, TRIM);
    slab(
      f,
      u - w - 0.05,
      u + w + 0.05,
      g - 1.2,
      g + 0.4,
      -0.6,
      0.05,
      "#d9caa9",
    );
    const a = f.at(u - w, 0, -0.55),
      c = f.at(u + w, 0, 0);
    H.solid(
      rect(
        Math.min(a[0], c[0]),
        Math.min(a[2], c[2]),
        Math.max(a[0], c[0]),
        Math.max(a[2], c[2]),
      ),
      g - 2,
      AT,
    );
  };
  for (let i = 0; i <= n; i++)
    pier(S, i === 0 ? 0.3 : i === n ? L - 0.3 : B * i, i % n ? B / 2 - R : 0.3);
  for (let i = 1; i < m; i++) pier(N, b2 * i, b2 / 2 - R);
  for (const u of [0.4, CX1 - CX0 - 0.4]) pier(N, u, 0.4);
  quad(
    [XA, CE, Z0],
    [XB, CE, Z0],
    [XB, CE, Z1],
    [XA, CE, Z1],
    "#e6d8ba",
    [0, -1, 0],
    0.9,
  );
  for (let i = 0; i <= n; i++)
    box(
      XA + B * i - 0.14,
      CE - 0.3,
      Z0,
      XA + B * i + 0.14,
      CE,
      Z1 - 0.5,
      "#dccba6",
      { skip: "t" },
    );
  H.flat([rect(XA, Z0, XB, Z1)], AT - 0.3, AT + 0.06, {
    col: "#ddd5c4",
    trim: TRIM,
  });
  {
    const E = frame(XB, Z1, "E");
    wall(E, Z1 - Z0, SP, AT, [arch((Z1 - Z0) / 2)], CREAM, { back: 0.5 });
  }
  for (const [x0, x1] of [
    [XB - 2.4, XB],
    [CX0, CX1],
  ])
    quad(
      [x0, AT, Z0],
      [x1, AT, Z0],
      [x1, SP + 1, Z0],
      [x0, SP + 1, Z0],
      CREAM,
      [0, 0, -1],
    );
  H.solid(rect(XA, Z0, XB, Z1), CE, AT - 0.3);
  box(XA, g - 1.5, -265.6, XB, g, Z1, TERRA, { skip: "b" });
  H.solid(rect(XA, -265.6, XB, Z1), g - 2, g);
  flat(rect(100.6, -266, XB, Z1), TERRA);
  for (let x = XA + 0.6; x < XB; x += 0.62)
    quad(
      [x, g + 0.012, Z0],
      [x + 0.035, g + 0.012, Z0],
      [x + 0.035, g + 0.012, Z1],
      [x, g + 0.012, Z1],
      "#8d5140",
      [0, 1, 0],
    );
  for (const z of [-261.6, -262.6, -263.6])
    quad(
      [XA, g + 0.013, z],
      [XB, g + 0.013, z],
      [XB, g + 0.013, z + 0.035],
      [XA, g + 0.013, z + 0.035],
      "#8d5140",
      [0, 1, 0],
    );
  for (let i = 1; i < n; i += 3) {
    const p = S.at(B * i, SP - 0.9, -0.62);
    lantern(p[0], p[1], p[2] - 0.12, 0.8);
    lamps.push({ x: p[0], y: SP, z: p[2] - 1.4 });
  }
  for (const i of [5, 8, 11]) {
    const x = XA + B * (i + 0.5),
      z = Z1 - 1.5;
    H.table(x, z, 0, "#3c3a37");
  }

  // ---- the entrance block with the name over its porch
  {
    const x0 = 100.8,
      x1 = XA,
      z0 = -265.6,
      z1 = -257.9,
      t = g + 5.5,
      f = frame(x0, z1, "S"),
      w = x1 - x0,
      o = { u: w / 2 + 0.5, y: g, w: 4.3, h: 3.35, door: 1, thru: 1 };
    wall(f, w, g - 1.4, t, [{ ...o, y: g - 1.4, h: 4.75 }], CREAM, {
      back: 0.6,
      inner: "#e0cfae",
    });
    wall(frame(x0, z0, "W"), z1 - z0, g - 1.4, t, [], CREAM);
    wall(frame(x1, z1, "E"), z1 - Z1, g - 1.4, t, [], CREAM);
    wall(frame(x1, Z1, "E"), Z1 - z0, AT - 0.4, t, [], CREAM);
    wall(frame(104.2, z0, "N"), 104.2 - x0, g - 1.4, t, [], CREAM);
    wall(
      frame(x0, z0, "S"),
      3.4,
      g,
      t,
      [{ u: 1.8, y: g + 0.8, w: 1.7, h: 1.7, d: 0.15, mx: 2, my: 1, g: 0.6 }],
      "#e0cfae",
    );
    wall(frame(x0 + 0.04, z1, "E"), z1 - z0, g, t, [], "#e0cfae");
    H.flat([rect(x0, z0, x1, z1)], t - 0.35, t, { trim: TRIM });
    quad(
      [x0, g + 3.7, z0],
      [x1, g + 3.7, z0],
      [x1, g + 3.7, z1],
      [x0, g + 3.7, z1],
      "#e6d8ba",
      [0, -1, 0],
      0.9,
    );
    box(x0, g - 1.5, z0, x1, g, z1 + 0.5, TERRA, { skip: "b" });
    H.solid(rect(x0, z0, x1, z1 + 0.5), g - 2, g);
    const a = w / 2 + 0.5 - 2.15,
      c = a + 4.3;
    H.solid(rect(x0, z1 - 0.6, x0 + a, z1), g - 2, t);
    H.solid(rect(x0 + c, z1 - 0.6, x1, z1), g - 2, t);
    H.solid(rect(x0, z0, x0 + 0.3, z1), g - 2, t);
    H.solid(rect(x0, z0 - 0.2, 104.2, z0 + 0.1), g - 2, t);
    H.solid(rect(x0, z0, x1, z1), g + 3.6, t - 0.35);
    slab(f, a, c, g + 2.85, g + 3.35, -0.45, -0.3, "#4b3a2e");
    H.text(f, "AVERY HOUSE", (a + c) / 2, g + 3.5, 0.42, "#4a3c30", {
      w: 0.05,
    });
    lantern(x0 + 3.6, g + 2.6, z0 + 3, 0.9);
    lamps.push({ x: x0 + 3.6, y: g + 2.6, z: z0 + 4 });
  }

  // ---- the courts: a tiled porch on paired posts round the dining terrace, planting and orange umbrellas
  function porch(x, z, dir, L, dp = 2.6) {
    const F = frame(x, z, dir),
      p0 = F.at(L / 2, 0, dp),
      gy = y(p0[0], p0[2]) + 0.1,
      e = gy + 2.75,
      o = F.at(0, 0, dp + 0.45);
    slope(o[0], o[2], dir, L, dp + 0.45, e, 0.3, { seg: 1, step: 0.7 });
    quad(
      F.at(0, e - 0.06, dp + 0.45),
      F.at(L, e - 0.06, dp + 0.45),
      F.at(L, e - 0.06 + (dp + 0.45) * 0.3, 0),
      F.at(0, e - 0.06 + (dp + 0.45) * 0.3, 0),
      WOOD,
      [0, -1, 0],
      0.9,
    );
    slab(F, 0, L, e - 0.24, e + 0.04, dp - 0.12, dp + 0.12, WOOD, {
      open: "s",
    });
    const k = Math.max(2, Math.round(L / 3.6));
    for (let i = 0; i <= k; i++) {
      const u = Math.min(L - 0.5, Math.max(0.5, (L * i) / k));
      for (const d of [-0.26, 0.26]) {
        const p = F.at(u + d, 0, dp);
        box(
          p[0] - 0.13,
          gy - 0.6,
          p[2] - 0.13,
          p[0] + 0.13,
          e - 0.24,
          p[2] + 0.13,
          "#d9caa9",
          { skip: "tb" },
        );
      }
      const p = F.at(u, 0, dp);
      H.solid(rect(p[0] - 0.4, p[2] - 0.4, p[0] + 0.4, p[2] + 0.4), gy - 1, e);
    }
    const a = F.at(0, 0, 0),
      b = F.at(L, 0, dp + 0.5);
    H.solid(
      rect(
        Math.min(a[0], b[0]),
        Math.min(a[2], b[2]),
        Math.max(a[0], b[0]),
        Math.max(a[2], b[2]),
      ),
      e - 0.3,
      e,
      {
        roofAt: (X, Z) =>
          e + (dp + 0.45 - ((X - x) * F.n[0] + (Z - z) * F.n[2])) * 0.3,
      },
    );
    lamps.push({ x: F.at(L / 2, 0, 1.2)[0], y: e, z: F.at(L / 2, 0, 1.2)[2] });
  }
  porch(115.5, -265.8, "E", 15.8);
  porch(121.6, -287.2, "S", 10.6);
  porch(139.4, -306.5, "S", 21.6);
  porch(118.5, -313.8, "S", 15);
  flat(
    [
      [115.5, -281.9],
      [118.8, -281.9],
      [121.5, -284.5],
      [121.5, -287.2],
      [143.3, -287.2],
      [143.3, -264.7],
      [115.5, -264.7],
    ],
    "#cbbd9f",
  );
  flat(rect(133, -300, 139.6, -285), "#cbbd9f");
  flat(rect(139.6, -304, 161, -302.4), "#cbbd9f");
  flat(rect(98.8, -257.6, 109.6, -252), TERRA);
  keep.push(
    rect(115.5, -287, 143.3, -264.7),
    rect(96, -260, 112, -249),
    rect(XA, Z1, XB, -258.6),
  );
  for (const [x, z] of [
    [122.6, -270.6],
    [127.8, -276],
    [122.4, -279.6],
    [134.4, -270.2],
    [139, -277.4],
    [132.6, -282.2],
  ])
    H.table(x, z, "#ee8a2c", "#7a4a30");
  for (const [x, z, kd, s] of [
    [129, -270.2, "broad", 0.8],
    [138.6, -271.4, "olive", 0.9],
    [134.6, -292.4, "broad", 0.95],
    [126, -306, "broad", 1.1],
    [144, -297, "olive", 1],
    [153, -294, "jacaranda", 0.9],
    [156.4, -284, "olive", 0.85],
    [94, -262, "oak", 1.1],
    [119, -254.6, "olive", 0.95],
    [150, -254.4, "olive", 1],
    [168, -254.8, "olive", 0.9],
    [134, -254.6, "olive", 0.9],
  ])
    trees.push({ x, z, kind: kd, s });
  for (const [u, s] of [
    [B, 1],
    [B * 3, 0.9],
  ])
    H.bloom(
      S,
      [
        [u, g + 0.2],
        [u, g + 2.3],
      ],
      150 * s,
      0.55,
      ["#b3263a", "#c43349", "#9d2033", "#5c7040"],
      0.5,
    );
  K.bush(112, -259.9, 130, -259.1, y(120, -259) - 0.2, y(120, -259) + 0.7, {
    cell: 1.1,
    j: 0.16,
    leaves: 2,
  });
  K.bush(146, -259.9, 172, -259.1, y(160, -259) - 0.2, y(160, -259) + 0.7, {
    cell: 1.1,
    j: 0.16,
    leaves: 2,
  });

  const mesh = new THREE.Mesh(K.geometry(), material);
  mesh.userData = {
    trees,
    lamps,
    paint,
    keep,
    solids: H.solids,
    spots: { avery: { x: 104.6, y: y(104.6, -248.4), z: -248.4, yaw: 0 } },
  };
  return mesh;
}
