// Resnick Sustainability Center (Yazdani Studio, 2024): three storeys of glass that ripple round the north-west corner
// behind slanting white aluminium fins, with plain stone-faced labs at the back. Plan from OSM, the curtain from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const STONE = "#cdbfa8",
  STONE2 = "#c4b59d",
  FIN = "#eceeee",
  FIN2 = "#d3d8d9",
  GLASS = ["#5d747d", "#546a73", "#6a828a", "#5f6f70"],
  TIMBER = "#9c7248",
  FRAME = "#5e666a",
  CONC = "#bfb9ad";

export default function build(ctx) {
  const { THREE, building: rec, inside, heightAt: y, material } = ctx,
    K = kit(ctx, 101),
    H = shell(ctx, K),
    { frame, slab, quad, tri, box, lathe, night, rnd, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  // the rippling side, from the west front round the corner and along the service road, as a smooth line
  const pts = [
      [-241.9, -66.2],
      [-243, -71],
      [-242.2, -77],
      [-243.7, -83],
      [-242.4, -89.5],
      [-243.6, -96],
      [-242, -101.6],
      [-238.4, -104.2],
      [-234.4, -102.6],
      [-231.6, -101.2],
      [-228.6, -103.2],
      [-225.4, -104.6],
      [-222, -102.2],
      [-218.6, -102.2],
      [-215.2, -105],
      [-211, -105.6],
      [-207.4, -103.6],
      [-203.6, -104.9],
    ],
    C = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(p[0], 0, p[1])),
    ),
    LEN = C.getLength(),
    curve = C.getSpacedPoints(90).map((v) => [v.x, v.z]);
  const back = [
      [-187.5, -104.9],
      [-187.5, -57.4],
      [-189.2, -55.4],
      [-193.1, -57],
      [-197.3, -56.3],
      [-199.3, -57.3],
      [-200.5, -59.2],
      [-202.1, -65.1],
      [-205.9, -66.2],
    ],
    ring = [...curve, ...back];
  rec.plan = rec.rings;
  rec.rings = [[...curve.filter((_, i) => i % 3 === 0), ...back]];
  const b = rec.base,
    T = b + 14.4,
    gr = Math.max(y(-243, -70), y(-243, -100), y(-215, -105)) + 0.1;
  rec.top = T;
  rec.roofAt = () => T;

  // ---- glass in thin facets that follow the curve, floor edges, and timber showing through
  const N = curve.length - 1,
    nrm = (i) => {
      const a = curve[Math.max(0, i - 1)],
        c = curve[Math.min(N, i + 1)],
        L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      return [(c[1] - a[1]) / L, -(c[0] - a[0]) / L];
    },
    sg = (() => {
      const m = nrm(30),
        p = curve[30];
      return inside(rec.rings, p[0] + m[0], p[1] + m[1]) ? -1 : 1;
    })(),
    out = (i, w) => {
      const k = Math.max(0, Math.min(N, i)),
        j = Math.min(N - 1, k | 0),
        t = k - j,
        n0 = nrm(j),
        n1 = nrm(j + 1);
      return [
        curve[j][0] +
          (curve[j + 1][0] - curve[j][0]) * t +
          (n0[0] + (n1[0] - n0[0]) * t) * sg * w,
        curve[j][1] +
          (curve[j + 1][1] - curve[j][1]) * t +
          (n0[1] + (n1[1] - n0[1]) * t) * sg * w,
      ];
    },
    P = (i, h, w = 0) => {
      const p = out(i, w);
      return [p[0], h, p[1]];
    },
    nv = (i) => {
      const n = nrm(Math.round(i));
      return [n[0] * sg, 0, n[1] * sg];
    };
  const floors = [gr, gr + 4.6, gr + 9, T];
  for (let i = 0; i < N; i++)
    for (let f = 0; f < 3; f++) {
      const g = f === 0 ? 0.4 : night();
      quad(
        P(i, floors[f]),
        P(i + 1, floors[f]),
        P(i + 1, floors[f + 1] - 0.35),
        P(i, floors[f + 1] - 0.35),
        GLASS[(rnd() * 4) | 0],
        nv(i),
        1,
        g,
      );
      quad(
        P(i, floors[f + 1] - 0.35, 0.03),
        P(i + 1, floors[f + 1] - 0.35, 0.03),
        P(i + 1, floors[f + 1], 0.03),
        P(i, floors[f + 1], 0.03),
        f < 2 ? TIMBER : FRAME,
        nv(i),
      );
      const m = floors[f],
        h = floors[f + 1] - m;
      if (i % 2 === 0)
        quad(
          P(i, m, 0.03),
          P(i + 0.13, m, 0.03),
          P(i + 0.13, m + h - 0.35, 0.03),
          P(i, m + h - 0.35, 0.03),
          FRAME,
          nv(i),
        );
      const d = (i + f) % 4 < 2;
      if (i % 2 === 0)
        quad(
          P(i + (d ? 0 : 2), m + 0.2, 0.015),
          P(i + (d ? 0.22 : 2.22), m + 0.2, 0.015),
          P(i + (d ? 2.22 : 0.22), m + h - 0.5, 0.015),
          P(i + (d ? 2 : 0), m + h - 0.5, 0.015),
          "#75685a",
          nv(i),
        );
    }
  for (let i = 0; i < N; i++) {
    const lo = Math.min(y(...curve[i]), y(...curve[i + 1])) - 0.9;
    quad(
      P(i, lo, 0.06),
      P(i + 1, lo, 0.06),
      P(i + 1, gr + 0.05, 0.06),
      P(i, gr + 0.05, 0.06),
      CONC,
      nv(i),
    );
    quad(
      P(i, gr + 0.05, 0.06),
      P(i + 1, gr + 0.05, 0.06),
      P(i + 1, gr + 0.05, -0.02),
      P(i, gr + 0.05, -0.02),
      CONC,
      [0, 1, 0],
    );
  }

  // ---- the fins: blades that lean one way on the crest of each ripple and back in the trough, lifted over the west door
  const per = N / LEN,
    step = 0.86 * per,
    door = [5.5 * per, 15 * per],
    SEG = 5;
  for (let s = 0.4; s < N - 0.3; s += step) {
    const ph = (s / N) * Math.PI * 2 * 5.2,
      lean = (2.5 + 1.5 * Math.cos(ph)) * per,
      hem =
        s > door[0] && s < door[1]
          ? 4
          : s > door[0] - 3 && s < door[1] + 3
            ? 2
            : 0.35,
      topH = T + 0.75 + 0.35 * Math.sin(ph + 1),
      A = (t) => s + lean * (t - 0.25),
      W = (t) => 0.28 + 0.28 * Math.sin(ph) ** 2 * Math.sin(Math.PI * t),
      wd = 0.46,
      th = 0.085 * per,
      n = nv(Math.min(N - 1, s));
    if (A(1) > N || A(0) < 0) continue;
    for (let k = 0; k < SEG; k++) {
      const t0 = k / SEG,
        t1 = (k + 1) / SEG,
        h0 = gr + hem + (topH - gr - hem) * t0,
        h1 = gr + hem + (topH - gr - hem) * t1,
        a = A(t0),
        c = A(t1),
        i0 = P(a, h0, W(t0)),
        o0 = P(a, h0, W(t0) + wd),
        i1 = P(c, h1, W(t1)),
        o1 = P(c, h1, W(t1) + wd),
        q0 = P(a + th, h0, W(t0) + wd),
        q1 = P(c + th, h1, W(t1) + wd),
        d = nrm(Math.round(Math.min(N, s))),
        tx = [-d[1], 0, d[0]];
      quad(i0, o0, o1, i1, k % 2 ? FIN : FIN2, tx);
      quad(
        P(a + th, h0, W(t0)),
        q0,
        q1,
        P(c + th, h1, W(t1)),
        FIN2,
        tx.map((v) => -v),
        0.95,
      );
      quad(o0, q0, q1, o1, FIN, n);
    }
  }
  for (const h of [gr + 4.45, gr + 8.85, T - 0.2])
    for (let i = 0; i < N; i += 2)
      quad(
        P(i, h, 0),
        P(i + 2, h, 0),
        P(i + 2, h, 0.34),
        P(i, h, 0.34),
        FIN2,
        [0, 1, 0],
      );

  // ---- the west door under its lifted hem
  {
    const a = door[0] + 1,
      c = door[1] - 1,
      k = 8,
      h = gr + 3.5;
    for (let i = 0; i < k; i++) {
      const u = a + ((c - a) * i) / k,
        v = a + ((c - a) * (i + 1)) / k;
      quad(
        P(u, h, 0),
        P(v, h, 0),
        P(v, h, 2.3),
        P(u, h, 2.3),
        "#b48a5c",
        [0, -1, 0],
      );
      quad(
        P(u, h + 0.3, 0),
        P(v, h + 0.3, 0),
        P(v, h + 0.3, 2.3),
        P(u, h + 0.3, 2.3),
        FIN2,
        [0, 1, 0],
      );
      quad(
        P(u, h, 2.3),
        P(v, h, 2.3),
        P(v, h + 0.3, 2.3),
        P(u, h + 0.3, 2.3),
        FIN,
        nv(u),
      );
      if (i > 1 && i < 6)
        quad(
          P(u + 0.1, gr + 0.05, 0.06),
          P(v - 0.1, gr + 0.05, 0.06),
          P(v - 0.1, gr + 2.5, 0.06),
          P(u + 0.1, gr + 2.5, 0.06),
          "#39464b",
          nv(u),
          1,
          0.5,
        );
    }
    const l = P((a + c) / 2, h - 0.3, 1.4);
    lamps.push({ x: l[0], y: l[1], z: l[2] });
  }

  // ---- the quiet sides: stone panels with long window bands
  const es = H.walls([ring], {
    self: rec,
    foot: b - 2,
    top: T + 0.5,
    col: (e) => (e.i % 2 ? STONE : STONE2),
    only: (e) => e.i >= N,
    at: (e) =>
      e.L < 5
        ? []
        : [1.2, 5.6, 10].flatMap((h) =>
            H.row(e, {
              step: 4.6,
              m: 1,
              y: b + h,
              w: 3.4,
              h: 2,
              d: 0.25,
              mx: 2,
              my: 0,
              bar: FRAME,
              pane: "#4b5d64",
              skip: (u) => {
                const q = e.f.at(u, 0, 0.6);
                return b + h < y(q[0], q[2]) + 0.5;
              },
            }),
          ),
  }).filter((e) => e.i >= N);
  for (const e of es) {
    slab(e.f, 0, e.L, T + 0.3, T + 0.55, 0, 0.12, "#dcd2c0", { open: "s" });
    for (const h of [4.6, 9])
      slab(e.f, 0, e.L, b + h, b + h + 0.06, 0, 0.03, "#a89a84", { open: "s" });
  }
  H.cap([ring], T, "#d0cec6");
  H.panels(-236, -98, -196, -82, T, 7);
  H.plant(-232, -80, -192, -68, T, 8);

  // ---- the corner terrace: steps, planting, and the low curved wall with the name
  flat(
    [
      [-262, -106.5],
      [-244, -106.5],
      [-243, -66],
      [-262, -62],
    ],
    "#c9c3b7",
  );
  const gw = y(-250, -90),
    ARC = (t, r) => {
      const a = Math.PI * (0.8 + 0.4 * t);
      return [-226 + Math.cos(a) * r, -84 + Math.sin(a) * r * 1.35];
    };
  const R = 25.2,
    M = 16;
  for (let i = 0; i < M; i++) {
    const a = ARC(i / M, R),
      c = ARC((i + 1) / M, R),
      a2 = ARC(i / M, R - 0.45),
      c2 = ARC((i + 1) / M, R - 0.45),
      n = [a[0] + 226, 0, a[1] + 84],
      t = gw + 0.95,
      lo = gw - 1;
    quad(
      [a[0], lo, a[1]],
      [c[0], lo, c[1]],
      [c[0], t, c[1]],
      [a[0], t, a[1]],
      "#8f897d",
      n,
    );
    quad(
      [a2[0], lo, a2[1]],
      [c2[0], lo, c2[1]],
      [c2[0], t, c2[1]],
      [a2[0], t, a2[1]],
      CONC,
      n.map((v) => -v),
    );
    quad(
      [a[0], t, a[1]],
      [c[0], t, c[1]],
      [c2[0], t, c2[1]],
      [a2[0], t, a2[1]],
      "#d3cdc1",
      [0, 1, 0],
    );
    H.solid([a, c, c2, a2], gw - 2, t);
  }
  {
    const name = "RESNICK SUSTAINABILITY CENTER",
      k = name.length;
    for (let i = 0; i < k; i++) {
      const p = ARC(0.3 + 0.46 * (1 - i / (k - 1)), R),
        q = ARC(0.3 + 0.46 * (1 - i / (k - 1)) + 0.01, R),
        dx = q[0] - p[0],
        dz = q[1] - p[1],
        L = Math.hypot(dx, dz),
        f = { d: [-dx / L, 0, -dz / L], n: [dz / L, 0, -dx / L] };
      const o = [p[0] + 226, p[1] + 84];
      if (f.n[0] * o[0] + f.n[2] * o[1] < 0) f.n = f.n.map((v) => -v);
      f.at = (u, h, w = 0) => [
        p[0] + f.d[0] * u + f.n[0] * w,
        h,
        p[1] + f.d[2] * u + f.n[2] * w,
      ];
      H.text(f, name[i], 0, gw + 0.3, 0.42, "#f2f2ee", { w: 0.05, t: 0.16 });
    }
  }
  const pl = Array.from({ length: 12 }, (_, i) => ARC(i / 11, R - 0.5));
  flat([...pl, [-244.6, -101], [-244.8, -70]], "#8f8a62", "#00f");
  for (let i = 1; i < 11; i++) {
    const p = ARC(i / 11, R - 2.2);
    for (let k = 0; k < 2; k++) {
      const x = p[0] + (k ? 1.7 : 0),
        z = p[1] + rnd();
      lathe(
        [x, gw - 0.1, z],
        [x, gw + 1, z],
        [
          [0.55, 0],
          [0.75, 0.35],
          [0.4, 0.8],
          [0, 0.95],
        ],
        7,
        ["#8a9a5e", "#7d8f58", "#a3a56c"][(i + k) % 3],
        { turn: rnd() * 3 },
      );
    }
  }
  for (const [x, z, k, s] of [
    [-254.6, -72, "broad", 1.15],
    [-256.5, -92, "broad", 1.05],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-262, -109, -242, -60), rect(-244, -109, -186, -104)],
    solids: H.solids,
    spots: { resnick: { x: -258.4, y: y(-258.4, -79), z: -79, yaw: -1.05 } },
  };
  return m;
}
