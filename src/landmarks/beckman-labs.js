// The Mabel and Arnold Beckman Laboratories of Behavioral Biology (Robert Alexander, 1974): the twin of Baxter Hall across the
// mall. Scooped sand-coloured walls between pairs of piers with a tall dark window in each slot, under a wide concrete roof
// slab with a fluted panel over every bay. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const SAND = "#cdb084",
  PIER = "#aa9069",
  SLAB = "#ddd6c7",
  SOFF = "#a89f8e",
  RIB = "#c3bbaa",
  GROOVE = "#9f9788",
  GLASS = "#363e41",
  BRONZE = "#5b4a36",
  CONC = "#cbc4b5";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 157),
    H = shell(ctx, K),
    { box, frame, slab, quad, night } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const O = 2.5,
    X0 = -97.9 + O,
    X1 = -66.7 - O,
    Z0 = -114.5 + O,
    Z1 = -24 - O,
    b = rec.base,
    foot = b - 2.4,
    S0 = b + 10,
    S1 = b + 11.7;
  rec.plan = rec.rings;
  rec.rings = [rect(X0, Z0, X1, Z1)];
  rec.top = S1 - 0.4;
  rec.pitch = 0;
  rec.roofAt = () => rec.top;

  // ---- the long sides: fourteen bays of two piers, a window slot and a scooped wall
  const n = 14,
    B = (Z1 - Z0) / n,
    side = [frame(X0, Z0, "W"), frame(X1, Z1, "E")];
  for (const f of side)
    for (let i = 0; i < n; i++) {
      const u = B * i;
      for (const p of [0.1, 1.5])
        slab(f, u + p, u + p + 0.5, foot, S0, -0.6, 0.5, PIER, { open: "tb" });
      for (const [a, c, g] of [
        [foot, b + 4.5, night()],
        [b + 5.6, S0, night()],
      ])
        quad(
          f.at(u + 0.6, a, -0.5),
          f.at(u + 1.5, a, -0.5),
          f.at(u + 1.5, c, -0.5),
          f.at(u + 0.6, c, -0.5),
          GLASS,
          f.n,
          1,
          g,
        );
      slab(f, u + 0.6, u + 1.5, b + 4.5, b + 5.6, -0.5, -0.25, "#8d7756", {
        open: "s",
      });
      for (const h of [0.4, 1.5, 2.6, 3.6, 6.6, 7.6, 8.7])
        slab(f, u + 0.6, u + 1.5, b + h, b + h + 0.07, -0.5, -0.4, BRONZE, {
          open: "s",
        });
      slab(f, u + 1.02, u + 1.08, foot, S0, -0.5, -0.42, BRONZE, {
        open: "tb",
      });
      const k = 8,
        w0 = 2,
        w1 = B + 0.1,
        q = (j) => {
          const t = j / k;
          return [u + w0 + (w1 - w0) * t, -0.85 * Math.sin(Math.PI * t)];
        };
      for (let j = 0; j < k; j++) {
        const [a, c] = q(j),
          [d, e] = q(j + 1),
          m = (j + 0.5) / k - 0.5;
        for (const [h0, h1, s] of [
          [foot, b + 5.02, 1],
          [b + 5.02, b + 5.1, 0.78],
          [b + 5.1, S0, 1.02],
        ])
          quad(
            f.at(a, h0, c),
            f.at(d, h0, e),
            f.at(d, h1, e),
            f.at(a, h1, c),
            SAND,
            [f.n[0] - f.d[0] * m * 1.9, 0, f.n[2] - f.d[2] * m * 1.9],
            s,
          );
      }
    }

  // ---- the ends: glass doors under a canopy with the name on the south, plain piers on the north
  for (const [f, s] of [
    [frame(X1, Z0, "N"), 0],
    [frame(X0, Z1, "S"), 1],
  ]) {
    const L = X1 - X0,
      g = y((X0 + X1) / 2, s ? Z1 + 1 : Z0 - 1),
      m = L / 2;
    K.wall(
      f,
      L,
      foot,
      S0,
      s
        ? [
            {
              u: m,
              y: g + 0.12,
              w: 7.6,
              h: 3.2,
              d: 0.6,
              mx: 5,
              my: 1,
              pane: "#4b575c",
              bar: BRONZE,
              g: 0.7,
            },
            {
              u: m,
              y: g + 4.5,
              w: 7.6,
              h: 4.4,
              d: 0.6,
              mx: 5,
              my: 2,
              pane: "#4b575c",
              bar: BRONZE,
              g: 0.4,
            },
          ]
        : [5.2, m, L - 5.2].map((u) => ({
            u,
            y: g + 0.1,
            w: 1.6,
            h: 9,
            d: 0.6,
            mx: 0,
            my: 6,
            pane: GLASS,
            bar: BRONZE,
            g: night(),
          })),
      SAND,
    );
    for (const u of s
      ? [0, 4.2, m - 4.6, m + 4.1, L - 4.7, L - 0.5]
      : [0, 4, 6, m - 1.6, m + 1.1, L - 6.5, L - 4.5, L - 0.5])
      slab(f, u, u + 0.5, foot, S0, 0, 0.5, PIER, { open: "tb" });
    if (s) {
      slab(f, m - 5, m + 5, g + 3.6, g + 4, 0, 2.2, SLAB);
      slab(f, m - 5.4, m + 5.4, g - 0.8, g + 0.1, 0, 2.8, CONC, { open: "b" });
      H.solid(H.plot(f, m - 5.4, m + 5.4, 0, 2.8), g - 1, g + 0.1);
      H.solid(H.plot(f, m - 5, m + 5, 0, 2.2), g + 3.6, g + 4);
      H.text(f, "MABEL AND ARNOLD", L - 2.35, g + 2.75, 0.18, "#4b3d29", {
        w: 0.03,
        t: 0.15,
        gap: 0.2,
      });
      H.text(f, "BECKMAN LABORATORIES", L - 2.35, g + 2.42, 0.18, "#4b3d29", {
        w: 0.03,
        t: 0.15,
        gap: 0.2,
      });
      H.text(f, "OF BEHAVIORAL BIOLOGY", L - 2.35, g + 2.09, 0.18, "#4b3d29", {
        w: 0.03,
        t: 0.15,
        gap: 0.2,
      });
      lamps.push({ x: X0 + m, y: g + 3.2, z: Z1 + 1.7 });
    }
  }

  // ---- the roof slab, its fluted fascia and the plant behind it
  const R = [rect(X0 - O, Z0 - O, X1 + O, Z1 + O)],
    es = H.edges(R, rec);
  H.cap(R, S0, SOFF, -1, 0.94);
  for (const e of es) {
    slab(e.f, 0, e.L, S0 - 0.02, S1, -0.2, 0, SLAB, { open: "s" });
    const long = e.L > 50,
      m = long ? n : 5,
      w = long ? B : e.L / m;
    for (let i = 0; i < m; i++) {
      const a = (long ? O : 0) + w * i + w * 0.22,
        c = a + w * 0.56,
        r = 11;
      slab(e.f, a, c, S0 + 0.42, S1 - 0.32, 0.004, 0.012, GROOVE, {
        open: "stb",
      });
      for (let j = 0; j <= r; j++) {
        const u = a + ((c - a) * j) / r;
        slab(e.f, u - 0.075, u + 0.075, S0 + 0.42, S1 - 0.32, 0, 0.05, RIB, {
          open: "tb",
        });
      }
    }
  }
  for (let i = 0; i <= n; i++)
    for (const [a, c] of [
      [X0 - O + 0.25, X0],
      [X1, X1 + O - 0.25],
    ])
      box(
        a,
        S0 - 0.42,
        Z0 + B * i - 0.25 + (i < n ? 1.05 : 0),
        c,
        S0,
        Z0 + B * i + 0.25 + (i < n ? 1.05 : 0),
        SOFF,
        { skip: "t" },
      );
  H.flat(R, S1 - 0.4, S1, { col: "#cfcabf", trim: SLAB });
  H.solid(R[0], S0, S1 - 0.4);
  box(-91, S1 - 0.4, -109, -82, S1 + 1.7, -78, "#c2bbad");
  box(-82, S1 - 0.4, -97, -73, S1 + 1.1, -60, "#b9b2a5");
  box(-91, S1 - 0.4, -72, -84, S1 + 2.2, -62, "#c9c2b4");
  H.plant(-92, -58, -73, -30, S1 - 0.4, 12);
  H.solid(rect(-91, -109, -82, -78), S1 - 1, S1 + 1.7);

  // ---- the concrete planter at the corner of the mall, and the paving round the south door
  {
    const g = y(-64.4, -27);
    box(-67.6, g - 0.8, -31.4, -64.5, g + 0.95, -24.4, CONC, { skip: "b" });
    quad(
      [-67.4, g + 0.96, -31.2],
      [-64.7, g + 0.96, -31.2],
      [-64.7, g + 0.96, -24.6],
      [-67.4, g + 0.96, -24.6],
      "#6b5d45",
      [0, 1, 0],
    );
    K.bush(-67.3, -31.1, -64.8, -24.7, g + 0.9, g + 1.3, {
      cell: 1.1,
      j: 0.16,
      leaves: 3,
    });
    H.solid(rect(-67.6, -31.4, -64.5, -24.4), g - 1, g + 0.95);
  }
  flat(rect(X0, Z1, X1, -19), "#cbbfaa");
  for (const z of [-104, -90, -76, -62, -48, -34])
    trees.push({ x: -100.6, z, kind: z % 4 ? "broad" : "olive", s: 0.9 });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-99, -116, -65, -18)],
    solids: H.solids,
    spots: {
      beckmanLabs: {
        x: -54.5,
        y: y(-54.5, -36),
        z: -36,
        yaw: 0.62,
        pitch: 0.06,
      },
    },
  };
  return m;
}
