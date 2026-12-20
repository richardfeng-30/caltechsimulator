// Cahill Center for Astronomy and Astrophysics (Thom Mayne / Morphosis, 2009): two floors of terracotta cement panels, cracked
// into leaning facets with slits of light between them, over a recessed glass ground floor. Windows run in broken bands
// under folded visors. Plan and section from the architects' drawings and OSM, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CLAY = ["#b87255", "#b06b50", "#c07c5b", "#aa644b", "#bb7659", "#c48463"],
  FOLD = "#a05f48",
  DARK = "#33241f",
  GLASS = ["#39444a", "#445158", "#2f383d"],
  STEEL = "#8f9496",
  WHITE = "#e6e3da",
  SOFF = "#8d8780",
  CONC = "#c9c1b2";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 167),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, tube, lathe, night, rnd, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const ring = rec.rings[0],
    G = Math.max(...ring.map((p) => y(...p))) + 0.12,
    Y0 = G + 4.3,
    Y1 = G + 13.3,
    foot = H.inset(ring, 2.5);
  rec.plan = rec.rings;
  rec.rings = [foot];
  rec.base = G;
  rec.top = Y1 - 0.7;
  rec.pitch = 0;
  rec.roofAt = () => rec.top;
  H.solid(ring, Y0 - 0.2, Y1 - 0.7);

  // ---- the cladding. Each wall breaks into facets that lean by different amounts; only the corners stay put.
  const ROW = [0, 0.8, 1.6, 2.5, 3.4, 4.2, 5, 5.8, 6.7, 7.6, 8.3, 9],
    BAND = { 2: 0, 3: 0, 7: 1, 8: 1 }; // rows that belong to the lower and upper window bands
  for (const e of H.edges([ring], rec)) {
    const f = e.f,
      L = e.L,
      m = Math.max(1, Math.round(L / 11)),
      cuts = [0];
    for (let i = 1; i < m; i++) cuts.push((L * i) / m + (rnd() - 0.5) * 3);
    cuts.push(L);
    quad(
      f.at(0, Y0, -0.3),
      f.at(L, Y0, -0.3),
      f.at(L, Y1, -0.3),
      f.at(0, Y1, -0.3),
      DARK,
      f.n,
    );
    const lean = Array.from({ length: m + 1 }, (_, i) =>
      i && i < m
        ? [
            [0.15 + rnd() * 0.75, rnd() * 0.55],
            [rnd() * 0.35, 0.2 + rnd() * 0.8],
          ]
        : [
            [0, 0],
            [0, 0],
          ],
    ); // [offset at the foot, at the top] on either side of each cut
    for (let k = 0; k < m; k++) {
      const a = cuts[k] + (k ? 0.24 : 0),
        c = cuts[k + 1] - (k < m - 1 ? 0.24 : 0),
        W = c - a,
        [l0, l1] = lean[k][1],
        [r0, r1] = lean[k + 1][0],
        out = (u, h) => {
          const s = (u - a) / W,
            t = (h - Y0) / (Y1 - Y0);
          return (l0 + (l1 - l0) * t) * (1 - s) + (r0 + (r1 - r0) * t) * s;
        },
        P = (u, h, d = 0) => f.at(u, h, out(u, h) + d);
      const runs = [0, 1].map(() => {
        const r = [],
          x0 = a + 0.6 + rnd() * 1.4,
          x1 = c - 0.6 - rnd() * 1.4;
        if (x1 - x0 < 2) return r;
        if (x1 - x0 > 6.5 && rnd() < 0.6) {
          const q = x0 + (x1 - x0) * (0.3 + rnd() * 0.4);
          r.push([x0, q - 0.5], [q + 0.5, x1]);
        } else r.push([x0, x1]);
        return r;
      });
      for (let j = 0; j + 1 < ROW.length; j++) {
        const h0 = Y0 + ROW[j],
          h1 = Y0 + ROW[j + 1],
          win = j in BAND ? runs[BAND[j]] : [],
          solid = [];
        let p = a;
        for (const [s, t] of win) {
          solid.push([p, s]);
          p = t;
        }
        solid.push([p, c]);
        for (const [s, t] of solid) {
          let u = s;
          while (u < t - 0.02) {
            let v = u + 1.7 + rnd() * 1.9;
            if (t - v < 0.9) v = t;
            quad(
              P(u + 0.02, h0 + 0.02),
              P(v - 0.02, h0 + 0.02),
              P(v - 0.02, h1 - 0.02),
              P(u + 0.02, h1 - 0.02),
              CLAY[(rnd() * 6) | 0],
              f.n,
              0.95 + rnd() * 0.1,
            );
            u = v;
          }
        }
        if (j === 2 || j === 7)
          for (const [s, t] of win) {
            const top = Y0 + ROW[j + 2],
              n = Math.max(1, Math.round((t - s) / 1.5));
            for (let i = 0; i < n; i++) {
              const u = s + ((t - s) * i) / n,
                v = s + ((t - s) * (i + 1)) / n;
              quad(
                P(u, h0, -0.26),
                P(v, h0, -0.26),
                P(v, top, -0.26),
                P(u, top, -0.26),
                GLASS[(rnd() * 3) | 0],
                f.n,
                1,
                night(),
              );
              quad(
                P(u, h0, -0.23),
                P(u + 0.06, h0, -0.23),
                P(u + 0.06, top, -0.23),
                P(u, top, -0.23),
                DARK,
                f.n,
              );
            }
            quad(
              P(s, h0, 0),
              P(t, h0, 0),
              P(t, h0, -0.26),
              P(s, h0, -0.26),
              FOLD,
              [0, 1, 0],
            );
            quad(
              P(s, top, 0),
              P(t, top, 0),
              P(t, top, -0.26),
              P(s, top, -0.26),
              FOLD,
              [0, -1, 0],
              0.8,
            );
            for (const u of [s, t])
              quad(
                P(u, h0, 0),
                P(u, top, 0),
                P(u, top, -0.26),
                P(u, h0, -0.26),
                FOLD,
                u === s ? f.d : K.neg(f.d),
                0.9,
              );
            const visor = (u0, u1, hb, ht, ho, d) => {
              quad(
                P(u0, hb, 0.02),
                P(u1, hb, 0.02),
                P(u1, ho, d),
                P(u0, ho, d),
                FOLD,
                [0, -1, 0],
                0.85,
              );
              const g = 2;
              for (let i = 0; i < g; i++) {
                const x = u0 + ((u1 - u0) * i) / g,
                  z = u0 + ((u1 - u0) * (i + 1)) / g;
                quad(
                  P(x + 0.015, ho, d),
                  P(z - 0.015, ho, d),
                  P(z - 0.015, ht, 0.02),
                  P(x + 0.015, ht, 0.02),
                  CLAY[(rnd() * 6) | 0],
                  [f.n[0], 0.5, f.n[2]],
                  1.04,
                );
              }
              for (const u of [u0, u1])
                tri(
                  P(u, hb, 0.02),
                  P(u, ho, d),
                  P(u, ht, 0.02),
                  FOLD,
                  u === u0 ? K.neg(f.d) : f.d,
                );
            };
            if (rnd() < 0.72)
              visor(
                s - 0.4 * rnd(),
                t + 0.5 * rnd(),
                top - 0.02,
                top + 0.75,
                top - 0.12,
                0.5 + rnd() * 0.45,
              );
            if (rnd() < 0.4)
              visor(
                s,
                s + (t - s) * (0.5 + rnd() * 0.4),
                h0 - 0.75,
                h0 + 0.02,
                h0 - 0.05,
                0.35 + rnd() * 0.3,
              );
          }
      }
      for (const h of [Y1, Y0])
        quad(
          P(a, h),
          P(c, h),
          f.at(c, h, -0.34),
          f.at(a, h, -0.34),
          h === Y1 ? FOLD : SOFF,
          [0, h === Y1 ? 1 : -1, 0],
        );
      for (const u of [a, c])
        quad(
          P(u, Y0),
          P(u, Y1),
          f.at(u, Y1, -0.3),
          f.at(u, Y0, -0.3),
          STEEL,
          u === a ? K.neg(f.d) : f.d,
          0.85,
        );
      if (k) {
        const u = cuts[k],
          lit = rnd() < 0.62;
        quad(
          f.at(u - 0.22, Y0 + 0.1, -0.27),
          f.at(u + 0.22, Y0 + 0.1, -0.27),
          f.at(u + 0.22, Y1 - 0.1, -0.27),
          f.at(u - 0.22, Y1 - 0.1, -0.27),
          lit ? "#cfdde0" : "#26343a",
          f.n,
          1,
          lit ? 0.75 : 0.1,
        );
        for (let h = Y0 + 1.5; h < Y1; h += 1.5)
          slab(f, u - 0.22, u + 0.22, h, h + 0.05, -0.27, -0.2, STEEL, {
            open: "s",
          });
      }
    }
  }
  H.cap([ring], Y0, SOFF, -1, 0.95);
  H.flat([ring], Y1 - 0.7, Y1, { col: "#e3e0d8", trim: FOLD });

  // ---- the ground floor, set back behind round columns: glass to the street, white panels elsewhere, lights in the ceiling
  const es = H.walls([foot], {
    self: rec,
    foot: G - 1.4,
    top: Y0,
    col: WHITE,
    at: (e) =>
      e.side === "N" || e.side === "E"
        ? H.row(e, {
            step: 3.1,
            m: 0.5,
            y: G + 0.02,
            w: 2.86,
            h: 3.9,
            d: 0.14,
            mx: 1,
            my: 1,
            pane: "#4f6067",
            bar: "#b9bdbb",
            each: () => ({ g: 0.35 + rnd() * 0.45 }),
            skip: (u, i, n) => (e.side === "N" ? i % 8 === 5 : i > n - 4),
          })
        : H.row(e, {
            step: 4.4,
            m: 1,
            y: G + 1.1,
            w: 2.6,
            h: 1.7,
            d: 0.2,
            mx: 2,
            pane: "#46545b",
            bar: "#b9bdbb",
          }),
  });
  for (const e of es)
    for (let u = 2.2; u < e.L; u += 2.2)
      slab(e.f, u - 0.012, u + 0.012, G, Y0, 0.004, 0.01, "#bdb9ae", {
        open: "stb",
      });
  const mid = H.inset(ring, 1.05),
    low = H.inset(ring, 1.5);
  for (const e of H.edges([mid], rec))
    if (e.L > 18) {
      const n = Math.round(e.L / 8.5);
      for (let i = 0; i <= n; i++) {
        const p = e.f.at(0.6 + ((e.L - 1.2) * i) / n, 0);
        lathe(
          [p[0], G - 1, p[2]],
          [p[0], G, p[2]],
          [
            [0.27, 0],
            [0.27, Y0 - G + 1],
          ],
          10,
          WHITE,
        );
        H.solid(
          rect(p[0] - 0.25, p[2] - 0.25, p[0] + 0.25, p[2] + 0.25),
          G - 1,
          Y0,
        );
      }
    }
  for (const e of H.edges([low], rec)) {
    const n = Math.round(e.L / 4.2);
    for (let i = 0; i < n; i++) {
      const p = e.f.at((e.L * (i + 0.5)) / n, 0);
      quad(
        [p[0] - 0.14, Y0 - 0.012, p[2] - 0.14],
        [p[0] + 0.14, Y0 - 0.012, p[2] - 0.14],
        [p[0] + 0.14, Y0 - 0.012, p[2] + 0.14],
        [p[0] - 0.14, Y0 - 0.012, p[2] + 0.14],
        "#fff0d2",
        [0, -1, 0],
        1,
        1,
      );
      if (i % 2) lamps.push({ x: p[0], y: Y0 - 0.7, z: p[2] });
    }
  }
  H.cap([H.inset(ring, 0.5)], G + 0.01, "#c5beb1");

  // ---- the way in at the north-east: a lobby box that pushes forward, the name, bicycles, and the long concrete wall
  {
    const f = frame(-95, 230.9, "N"),
      L = 9,
      h = 3.5;
    slab(f, 0, L, G - 0.6, G + 0.03, -2.2, 1, "#c9c2b4", { open: "b" });
    for (let i = 0; i < 6; i++) {
      const a = (L * i) / 6,
        c = (L * (i + 1)) / 6;
      quad(
        f.at(a, G, 0),
        f.at(c, G, 0),
        f.at(c, G + h, 0),
        f.at(a, G + h, 0),
        "#5b6d74",
        f.n,
        1,
        0.75,
      );
      slab(f, a - 0.035, a + 0.035, G, G + h, -0.02, 0.06, "#c3c7c5", {
        open: "tb",
      });
      if (i === 2 || i === 3)
        slab(
          f,
          (a + c) / 2 + (i === 2 ? 0.5 : -0.56),
          (a + c) / 2 + (i === 2 ? 0.56 : -0.5),
          G + 0.8,
          G + 1.6,
          0.03,
          0.09,
          "#e2e4e2",
        );
    }
    slab(f, 0, L, G + 2.35, G + 2.42, -0.02, 0.06, "#c3c7c5", { open: "s" });
    slab(f, -0.1, L + 0.1, G + h, G + h + 0.42, -2.4, 0.25, FOLD, { open: "" });
    for (const u of [0, L])
      quad(
        f.at(u, G, 0),
        f.at(u, G, -2.3),
        f.at(u, G + h, -2.3),
        f.at(u, G + h, 0),
        "#5b6d74",
        u ? f.d : K.neg(f.d),
        1,
        0.6,
      );
    H.solid(H.plot(f, 0, L, -2.4, 0), G - 1, Y0);
    const E = frame(-112.6, 227.3, "N"),
      g = y(-120, 226.6),
      C0 = 0,
      C1 = 37,
      t = g + 1.05;
    slab(E, C0, C1, g - 1, t, -0.4, 0, CONC);
    slab(E, C0, C1, g - 1, t, -0.41, -0.4, CONC, { open: "stb" });
    H.solid(H.plot(E, C0, C1, -0.4, 0), g - 1, t);
    H.text(
      E,
      "CAHILL CENTER FOR ASTRONOMY & ASTROPHYSICS",
      7.4,
      g + 0.48,
      0.27,
      "#4a3a30",
      { w: 0.02, t: 0.15, gap: 0.3 },
    );
    for (let u = 3; u < C1; u += 3)
      slab(E, u, u + 0.03, g, t, 0.004, 0.01, "#a69e8f", { open: "stb" });
  }
  for (let i = 0; i < 11; i++) {
    const z = 236 + i * 1.5,
      x = -84.6,
      g = G;
    for (const s of [-0.35, 0.35])
      tube([x + s, g - 0.1, z], [x + s, g + 0.82, z], 0.028, 0.028, 5, STEEL);
    tube(
      [x - 0.35, g + 0.82, z],
      [x + 0.35, g + 0.82, z],
      0.028,
      0.028,
      5,
      STEEL,
    );
  }
  for (let x = -149; x < -113; x += 4.2)
    bush(x, 227.9, x + 3.7, 229, y(x, 228) - 0.3, y(x, 228) + 0.75, {
      cell: 1,
      j: 0.2,
      leaves: 4,
      tone: ["#7d8c5a", "#6d7d4c", "#8e9a68"],
    });
  for (const x of [-147, -134, -108])
    trees.push({ x, z: 222.2, kind: x % 2 ? "olive" : "broad", s: 0.8 });

  // ---- on the roof: the louvred plant yard, skylights, and the tilted crown of the stair they call a telescope
  {
    const r = rect(-139, 238, -92, 256.5),
      t = Y1 + 2.1,
      d = Y1 - 0.7;
    for (const e of H.edges([r], rec)) {
      slab(e.f, 0, e.L, d, t, -0.15, 0, "#a9aaa6", { open: "s" });
      for (let h = d + 0.3; h < t; h += 0.34)
        slab(e.f, 0, e.L, h, h + 0.07, 0, 0.05, "#7f827f", { open: "s" });
      for (let u = 0; u <= e.L; u += 3.9)
        slab(e.f, u - 0.05, u + 0.05, d, t + 0.1, 0, 0.09, "#6d706e");
    }
    H.plant(-137, 240, -111, 254, d, 12);
    H.solid(r, d - 0.5, t);
    H.cap([r], t - 0.6, "#b7b4ab");
    H.panels(-150, 258.4, -86, 261.6, d, 1);
    const B = [
        [-107.5, 239.5],
        [-99.5, 240.6],
        [-98.6, 249.6],
        [-106, 251.5],
      ],
      C = [
        [-110.4, 240.4],
        [-102.5, 239.6],
        [-100.6, 247.4],
        [-107.6, 250.6],
      ],
      c = (i) => [B[i % 4][0], t - 0.7, B[i % 4][1]],
      q = (i) => [C[i % 4][0], Y1 + [4.4, 3.5, 4.1, 5][i % 4], C[i % 4][1]];
    for (let i = 0; i < 4; i++) {
      const a = c(i),
        n = [a[0] + c(i + 1)[0] + 206, 0.4, a[2] + c(i + 1)[2] - 490.4];
      quad(a, c(i + 1), q(i + 1), q(i), i % 2 ? "#dcdad3" : WHITE, n);
    }
    quad(q(0), q(1), q(2), q(3), "#a9c1c8", [0, 1, 0], 1, 0.9);
  }
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-155, 219, -78, 268), rect(-82, 210, -71, 222)],
    solids: H.solids,
    spots: {
      cahill: { x: -80.8, y: y(-80.8, 218.8), z: 218.8, yaw: 2.25, pitch: 0.1 },
    },
  };
  return m;
}
