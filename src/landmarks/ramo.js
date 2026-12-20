// Ramo Auditorium, in Baxter Hall (Robert Alexander, 1971): a long pale concrete box under a deep floating roof slab, its
// sides folded into curved bays between pairs of tall piers, with a raised lily pond at the south door. Plan from OSM.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CONC = "#d9cdb5",
  PIER = "#cdbfa5",
  SLAB = "#e9e1d0",
  SOFF = "#b5a88f",
  DARK = "#3a352f",
  GLASS = "#4a555a",
  BRONZE = "#5d7a70";

export default function build(ctx) {
  const { THREE, building: rec, data, heightAt: y, material } = ctx,
    K = kit(ctx, 111),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, night, rnd } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const X0 = -30.8,
    X1 = -1,
    Z0 = -114.4,
    Z1 = -24.5,
    b = rec.base,
    foot = b - 2.2,
    S0 = b + 10.2,
    S1 = b + 11.9,
    O = 3;
  rec.top = S1 - 0.35;

  // ---- the long sides: fifteen bays, each a pair of piers with a dark slot between them and a hollow curved wall
  const n = 15,
    B = (Z1 - Z0) / n;
  for (const f of [frame(X0, Z0, "W"), frame(X1, Z1, "E")])
    for (let i = 0; i < n; i++) {
      const u = B * i,
        g = (() => {
          const p = f.at(u + B / 2, 0, 1);
          return y(p[0], p[2]);
        })(),
        k = 8,
        w0 = 1.95,
        w1 = B;
      for (const p of [0.12, 1.45])
        slab(f, u + p, u + p + 0.48, foot, S0, -0.55, 0.55, PIER, {
          open: "tb",
        });
      quad(
        f.at(u + 0.6, foot, -0.45),
        f.at(u + 1.45, foot, -0.45),
        f.at(u + 1.45, S0, -0.45),
        f.at(u + 0.6, S0, -0.45),
        GLASS,
        f.n,
        1,
        night(),
      );
      for (let h = g + 3.1; h < S0; h += 3.3)
        slab(f, u + 0.6, u + 1.45, h, h + 0.5, -0.45, -0.3, "#6a5f50", {
          open: "s",
        });
      const q = (j) => {
        const t = j / k,
          a = Math.PI * t;
        return [u + w0 + (w1 + 0.12 - w0) * t, -0.62 * Math.sin(a)];
      };
      for (let j = 0; j < k; j++) {
        const [a, c] = q(j),
          [d, e] = q(j + 1),
          m = (j + 0.5) / k - 0.5;
        quad(
          f.at(a, foot, c),
          f.at(d, foot, e),
          f.at(d, S0, e),
          f.at(a, S0, c),
          CONC,
          [f.n[0] - f.d[0] * m * 1.5, 0, f.n[2] - f.d[2] * m * 1.5],
          0.97 + (j % 2) * 0.02,
        );
      }
    }

  // ---- the ends; the south one has the doors, the name and the bronze
  for (const [f, s] of [
    [frame(X1, Z0, "N"), 0],
    [frame(X0, Z1, "S"), 1],
  ]) {
    const L = X1 - X0,
      g = y(-16, s ? Z1 + 1 : Z0 - 1),
      o = s
        ? [
            {
              u: 9.2,
              y: g + 0.1,
              w: 8.4,
              h: 3.3,
              d: 0.5,
              mx: 5,
              my: 1,
              pane: GLASS,
              bar: "#2e2a26",
              g: 0.7,
            },
            {
              u: 9.2,
              y: g + 4.6,
              w: 8.4,
              h: 4.6,
              d: 0.5,
              mx: 5,
              my: 1,
              pane: GLASS,
              bar: "#2e2a26",
              g: 0.35,
            },
            {
              u: 17.2,
              y: g + 0.1,
              w: 1.1,
              h: 9.2,
              d: 0.5,
              mx: 0,
              my: 3,
              pane: GLASS,
              bar: "#2e2a26",
              g: 0.3,
            },
          ]
        : [8, 21.8].map((u) => ({
            u,
            y: g + 0.1,
            w: 1.6,
            h: 9,
            d: 0.5,
            my: 3,
            pane: GLASS,
            bar: "#2e2a26",
            g: night(),
          }));
    K.wall(f, L, foot, S0, o, CONC);
    for (const u of s
      ? [0.1, 3.6, 14.2, 16, 18.2, 29.2]
      : [0.1, 6.6, 8.9, 20.4, 22.7, 29.2])
      slab(f, u, u + 0.5, foot, S0, 0, 0.5, PIER, { open: "tb" });
    if (s) {
      H.text(f, "RAMO AUDITORIUM &", 24.4, g + 2.35, 0.36, "#4d4438", {
        w: 0.06,
        t: 0.15,
      });
      H.text(f, "BAXTER LECTURE HALL", 24.4, g + 1.75, 0.36, "#4d4438", {
        w: 0.06,
        t: 0.15,
      });
      slab(f, 4.6, 13.8, g + 3.5, g + 3.8, 0, 2.4, SLAB);
      slab(f, 4, 14.4, g - 0.6, g + 0.1, 0, 2.8, "#cfc6b4", { open: "b" });
      H.solid(rect(X0 + 4, Z1, X0 + 14.4, Z1 + 2.8), g - 1, g + 0.1);
      H.solid(rect(X0 + 4.6, Z1, X0 + 13.8, Z1 + 2.4), g + 3.5, g + 3.8);
      lamps.push(
        { x: X0 + 9.2, y: g + 3.2, z: Z1 + 1.8 },
        { x: X0 + 23.7, y: g + 3.4, z: Z1 + 1.6 },
      );
      const x = X0 + 19.6,
        z = Z1 + 2.3,
        F = frame(x - 0.75, z + 0.28, "S");
      box(x - 0.5, g - 0.4, z - 0.24, x + 0.5, g + 0.75, z + 0.24, "#4d6a61", {
        skip: "b",
      });
      box(x - 0.75, g + 0.75, z - 0.28, x + 0.75, g + 2.25, z + 0.28, BRONZE);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832,
          c = ((i + 1) / 16) * 6.2832,
          p = (t, r, w) =>
            F.at(0.75 + Math.cos(t) * r, g + 1.5 + Math.sin(t) * r, w);
        quad(
          p(a, 0.56, 0.012),
          p(c, 0.56, 0.012),
          p(c, 0.5, 0.012),
          p(a, 0.5, 0.012),
          "#33473f",
          F.n,
        );
        tri(
          F.at(0.75, g + 1.5, 0.05),
          p(a, 0.5, 0.014),
          p(c, 0.5, 0.014),
          i % 2 ? "#48625a" : "#7a978b",
          F.n,
        );
      }
      slab(F, 0.72, 0.78, g + 0.75, g + 2.25, 0.02, 0.03, "#2d3f38", {
        open: "stb",
      });
      H.solid(rect(x - 0.75, z - 0.28, x + 0.75, z + 0.28), g - 1, g + 2.25);
    }
  }

  // ---- the roof slab: ribs under it, a stepped edge over it
  const R = [rect(X0 - O, Z0 - O, X1 + O, Z1 + O)],
    es = H.edges(R, rec);
  H.cap(R, S0, SOFF, -1, 0.92);
  for (const e of es) {
    slab(e.f, 0, e.L, S0 - 0.02, S1, -0.2, 0, SLAB, { open: "s" });
    slab(e.f, 0, e.L, S0 + 0.5, S0 + 0.56, 0, 0.02, "#b9ad97", { open: "s" });
    for (let u = B; u < e.L - 1; u += B)
      slab(e.f, u - 0.02, u + 0.02, S0, S1, 0, 0.015, "#b9ad97", {
        open: "tb",
      });
  }
  for (let i = 0; i <= n; i++)
    for (const [a, c] of [
      [X0 - O + 0.2, X0],
      [X1, X1 + O - 0.2],
    ])
      box(
        a,
        S0 - 0.5,
        Z0 + B * i - 0.2 + 0.6,
        c,
        S0,
        Z0 + B * i + 0.2 + 0.6,
        PIER,
        { skip: "t" },
      );
  H.flat(R, S1 - 0.35, S1, { col: "#d5d0c5", trim: SLAB });
  H.solid(R[0], S0, S1 - 0.35);
  for (let i = 0; i < n; i++)
    if (i !== 2 && i !== 5)
      H.panels(
        X0 + 1,
        Z0 + B * i + 1.2,
        X1 - 5,
        Z0 + B * i + 3.4,
        S1 - 0.35,
        1,
      );
  lathe(
    [-15.6, S1 - 0.35, -100.6],
    [-15.6, S1 + 1, -100.6],
    [
      [3.4, 0],
      [3.4, 1.5],
      [2.5, 2.1],
      [1.4, 2.1],
    ],
    8,
    "#d8cfbd",
    { turn: Math.PI / 8 },
  );
  lathe(
    [-15.6, S1 - 0.35, -100.6],
    [-15.6, S1 + 1, -100.6],
    [
      [1.4, 2.1],
      [0, 2.7],
    ],
    8,
    "#b4643f",
    { g: 0.5, turn: Math.PI / 8 },
  );
  box(-20, S1 - 0.35, -85, -13, S1 + 1.6, -80, "#c5bdad");

  // ---- lily pads on the pond south of the doors
  const pond = data.areas.find(
    (a) =>
      a.k === "water" &&
      !a.name &&
      a.rings[0].length === 8 &&
      a.rings[0][0] > -35 &&
      a.rings[0][0] < 5 &&
      a.rings[0][1] > -20 &&
      a.rings[0][1] < -10,
  );
  if (pond) {
    const r = pond.rings[0],
      X = [r[0], r[2], r[4], r[6]],
      Z = [r[1], r[3], r[5], r[7]],
      h = Math.max(...X.map((x, i) => y(x, Z[i]))) + 0.06,
      a = Math.min(...X) + 0.5,
      c = Math.max(...X) - 0.5,
      d = Math.min(...Z) + 0.5,
      e = Math.max(...Z) - 0.5;
    for (let i = 0; i < 190; i++) {
      const x = a + rnd() * (c - a),
        z = d + Math.pow(rnd(), 0.9) * (e - d),
        s = 0.24 + rnd() * 0.3,
        t = rnd() * 6.28,
        col = ["#5f8a45", "#4f7a3c", "#6f9850", "#587f46"][(rnd() * 4) | 0],
        hh = h + rnd() * 0.05;
      if (Math.sin(x * 0.7) + Math.sin(z * 1.1 + x * 0.2) < -0.7) continue;
      for (let k = 0; k < 6; k++)
        tri(
          [x, hh, z],
          [
            x + Math.cos(t + k * 0.97) * s,
            hh + 0.015,
            z + Math.sin(t + k * 0.97) * s,
          ],
          [
            x + Math.cos(t + k * 0.97 + 0.97) * s,
            hh + 0.015,
            z + Math.sin(t + k * 0.97 + 0.97) * s,
          ],
          col,
          [0, 1, 0],
        );
      if (i % 14 === 0)
        for (const [q, l, v] of [
          [7, 0.16, "#e78fae"],
          [5, 0.09, "#f6d3dd"],
        ])
          for (let k = 0; k < q; k++) {
            const w = (k / q) * 6.283;
            tri(
              [
                x + Math.cos(w - 0.4) * 0.05,
                hh + 0.03,
                z + Math.sin(w - 0.4) * 0.05,
              ],
              [
                x + Math.cos(w + 0.4) * 0.05,
                hh + 0.03,
                z + Math.sin(w + 0.4) * 0.05,
              ],
              [x + Math.cos(w) * l, hh + 0.17, z + Math.sin(w) * l],
              v,
              [0, 1, 0],
            );
          }
    }
  }
  flat(rect(X0 + 1, Z1, X1 - 1, -18.5), "#cbbfaa");
  const g0 = y(-33, -33);
  box(-34.4, g0 - 0.8, -31.5, -31.3, g0 + 0.85, -25.2, "#c3baa9", {
    skip: "b",
  });
  K.bush(-34.1, -31.2, -31.6, -25.5, g0 + 0.8, g0 + 1.35, {
    cell: 1.1,
    j: 0.18,
    leaves: 3,
  });
  H.solid(rect(-34.4, -31.5, -31.3, -25.2), g0 - 1, g0 + 0.85);
  for (const z of [-104, -88, -70, -52, -36])
    trees.push({ x: 3.4, z, kind: z % 3 ? "broad" : "olive", s: 0.85 });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-36, -24.6, 4, -10)],
    solids: H.solids,
    spots: { ramo: { x: -9.4, y: y(-9.4, -8.6), z: -8.6, yaw: 0.2 } },
  };
  return m;
}
