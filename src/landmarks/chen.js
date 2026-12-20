// Tianqiao and Chrissy Chen Neuroscience Research Building (SmithGroup, 2020): two floors of glass, travertine and copper
// blades raised over a recessed base, under a white steel sunshade that reaches far out on every side. Fan palms stand in
// the plaza at its south-west corner and a dry garden fills the elbow. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const COPPER = ["#6b4233", "#5f3a2d", "#774b39", "#54342a"],
  STONE = ["#ded3be", "#d6cab4", "#e4dac7"],
  GLASS = ["#6f8b94", "#7c98a0", "#647f88", "#86a0a6"],
  FRAME = "#4a4e50",
  WHITE = "#e6e7e4",
  STEEL = "#c3c7c6",
  CONC = "#c9c2b4";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 91),
    H = shell(ctx, K),
    { box, frame, slab, quad, lathe, tube, night, rnd, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const b = rec.base,
    up = rec.rings[0],
    G = Math.max(...up.map((p) => y(...p))),
    F1 = G + 3.9,
    T = rec.top - 1.6,
    SH = rec.top - 0.4,
    foot = H.inset(up, 2.3);
  rec.plan = rec.rings;
  rec.rings = [foot];
  rec.top = T;
  H.solid(up, F1 - 0.25, T);

  // ---- the recessed base: travertine and dark glass, round columns holding the corners
  for (const e of H.edges([foot], rec)) {
    const n = Math.max(1, Math.round(e.L / 2.6));
    for (let i = 0; i < n; i++) {
      const a = (e.L * i) / n,
        c = (e.L * (i + 1)) / n,
        st = e.side === "N" || e.side === "W" ? rnd() < 0.62 : rnd() < 0.22;
      if (st)
        quad(
          e.f.at(a, e.ground - 1, 0),
          e.f.at(c, e.ground - 1, 0),
          e.f.at(c, F1, 0),
          e.f.at(a, F1, 0),
          STONE[(rnd() * 3) | 0],
          e.f.n,
          0.96,
        );
      else {
        quad(
          e.f.at(a, e.ground - 1, 0),
          e.f.at(c, e.ground - 1, 0),
          e.f.at(c, F1, 0),
          e.f.at(a, F1, 0),
          "#46545a",
          e.f.n,
          1,
          rnd() < 0.7 ? 0.45 : 0,
        );
        slab(e.f, a - 0.04, a + 0.04, e.ground, F1, 0, 0.08, FRAME, {
          open: "tb",
        });
        slab(e.f, a, c, G + 2.55, G + 2.63, 0, 0.07, FRAME, { open: "s" });
      }
    }
    slab(
      e.f,
      0,
      e.L,
      e.ground - 1,
      Math.min(G + 0.25, e.ground + 0.6),
      0,
      0.1,
      CONC,
      { open: "sb" },
    );
  }
  H.cap([up], F1 - 0.25, "#b9b3a6", -1, 0.9);
  const cols = H.inset(up, 0.7);
  cols.forEach((p, i) => {
    const q = cols[(i + 1) % cols.length],
      L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.round(L / 7.4);
    for (let k = 0; k < n; k++) {
      const x = p[0] + ((q[0] - p[0]) * k) / n,
        z = p[1] + ((q[1] - p[1]) * k) / n,
        h = y(x, z);
      tube([x, h - 0.6, z], [x, F1 - 0.2, z], 0.27, 0.27, 9, "#cfcac0");
      H.solid(rect(x - 0.25, z - 0.25, x + 0.25, z + 0.25), h - 1, F1);
    }
  });

  // ---- the upper floors. Street ends are travertine striped with copper blades; the long sides are glass between them.
  const es = H.edges([up], rec),
    y0 = F1 - 0.25,
    h = T - y0;
  let blades = 0;
  const blade = (f, u, w, a, c, d = 0.32) => {
    slab(f, u, u + w, a, c, 0, d, COPPER[(rnd() * 4) | 0], {
      open: a > y0 + 0.1 ? "" : "b",
    });
    for (let k = 0.28; k < w - 0.1; k += 0.28)
      slab(f, u + k, u + k + 0.03, a, c, d, d + 0.012, "#3d241c", {
        open: "stb",
      });
    blades++;
  };
  for (const e of es) {
    const f = e.f,
      stone =
        e.side === "W" ||
        (e.side === "E" && e.x > -170) ||
        (e.side === "N" && e.z < -325);
    slab(f, 0, e.L, y0, y0 + 0.32, 0, 0.1, "#8f8b82", { open: "s" });
    const big = stone
        ? [e.L * (e.side === "W" ? 0.7 : 0.42), e.L > 40 ? 11 : 8.4]
        : null,
      inBig = (u) => big && Math.abs(u - big[0]) < big[1] / 2;
    const pane = (u0, u1, a, c, g) =>
      quad(
        f.at(u0, a, 0),
        f.at(u1, a, 0),
        f.at(u1, c, 0),
        f.at(u0, c, 0),
        GLASS[(rnd() * 4) | 0],
        f.n,
        1,
        g,
      );
    if (stone) {
      const n = Math.round(e.L / 1.15),
        s = e.L / n;
      for (let i = 0; i < n; i++) {
        const u = i * s;
        if (inBig(u + s / 2)) continue;
        quad(
          f.at(u, y0, 0),
          f.at(u + s, y0, 0),
          f.at(u + s, T, 0),
          f.at(u, T, 0),
          STONE[(rnd() * 3) | 0],
          f.n,
        );
        if (rnd() < 0.64) {
          const a = rnd() < 0.45 ? y0 + 0.3 : y0 + h * (0.12 + rnd() * 0.4),
            c = rnd() < 0.5 ? T : a + h * (0.3 + rnd() * 0.35);
          blade(f, u + 0.12, s * 0.66, a, Math.min(T, c), 0.24);
        }
      }
      const [m, w] = big,
        a = y0 + h * 0.2,
        c = T - h * 0.12;
      quad(
        f.at(m - w / 2 - 0.3, y0, 0),
        f.at(m + w / 2 + 0.3, y0, 0),
        f.at(m + w / 2 + 0.3, a, 0),
        f.at(m - w / 2 - 0.3, a, 0),
        STONE[1],
        f.n,
      );
      quad(
        f.at(m - w / 2 - 0.3, c, 0),
        f.at(m + w / 2 + 0.3, c, 0),
        f.at(m + w / 2 + 0.3, T, 0),
        f.at(m - w / 2 - 0.3, T, 0),
        STONE[1],
        f.n,
      );
      const k = Math.round(w / 1.7);
      for (let i = 0; i < k; i++)
        for (let j = 0; j < 3; j++)
          pane(
            m - w / 2 + (w * i) / k,
            m - w / 2 + (w * (i + 1)) / k,
            a + ((c - a) * j) / 3,
            a + ((c - a) * (j + 1)) / 3,
            0.35,
          );
      for (let i = 0; i <= k; i++)
        slab(
          f,
          m - w / 2 + (w * i) / k - 0.05,
          m - w / 2 + (w * i) / k + 0.05,
          a,
          c,
          0,
          0.12,
          FRAME,
          { open: "tb" },
        );
      for (let j = 0; j <= 3; j++)
        slab(
          f,
          m - w / 2,
          m + w / 2,
          a + ((c - a) * j) / 3 - 0.05,
          a + ((c - a) * j) / 3 + 0.05,
          0,
          0.13,
          FRAME,
          { open: "s" },
        );
    } else {
      const n = Math.round(e.L / 1.6),
        s = e.L / n;
      let run = 0;
      for (let i = 0; i < n; i++) {
        const u = i * s;
        for (const [a, c] of [
          [0, 0.5],
          [0.5, 1],
        ])
          pane(u, u + s, y0 + h * a, y0 + h * c, night() * 0.8);
        slab(f, u - 0.035, u + 0.035, y0, T, 0, 0.1, FRAME, { open: "tb" });
        if (run <= 0 && rnd() < 0.42) {
          blade(f, u + 0.1, i % 3 ? 0.62 : s - 0.2, y0 + 0.02, T, 0.42);
          if (rnd() < 0.4) blade(f, u + s * 0.72, 0.4, y0 + 0.02, T, 0.3);
          run = rnd() < 0.5 ? 1 : 2;
        } else run--;
      }
      for (const t of [0.25, 0.47, 0.53, 0.78])
        slab(
          f,
          0,
          e.L,
          y0 + h * t - 0.04,
          y0 + h * t + 0.04,
          0,
          0.08,
          t > 0.4 && t < 0.6 ? "#777a78" : FRAME,
          { open: "s" },
        );
    }
  }
  for (const p of up)
    if (p[0] < -240 || p[0] > -165 || p[1] < -330) {
      const c = p[0] < -200 ? 1 : -1,
        d = p[1] < -300 ? 1 : -1;
      box(
        p[0] - (c > 0 ? 0.3 : 1.9),
        y0,
        p[1] - (d > 0 ? 0.3 : 1.9),
        p[0] + (c > 0 ? 1.9 : 0.3),
        T,
        p[1] + (d > 0 ? 1.9 : 0.3),
        COPPER[0],
        { skip: "" },
      );
    }
  H.cap([up], T, "#cfcdc6");
  box(-232, T, -324, -221, T + 1.7, -275, "#c5c6c3");
  box(-214, T, -287, -172, T + 1.7, -271, "#c5c6c3");
  H.plant(-233, -326, -221, -274, T + 1.7, 4);
  H.plant(-212, -286, -174, -272, T + 1.7, 5);
  rec.roofAt = () => T;

  // ---- the sunshade: white frames with fine slats, running right round past the walls
  {
    const O = 3.7,
      rin = H.inset(up, 1.1),
      ro = H.inset(up, -O),
      N = up.length,
      at = (r, i, yy) => [r[i][0], yy, r[i][1]];
    const ringAt = (t) =>
      rin.map((p, i) => [
        p[0] + (ro[i][0] - p[0]) * t,
        p[1] + (ro[i][1] - p[1]) * t,
      ]);
    for (let k = 0; k < 11; k++) {
      const a = ringAt((k + 0.15) / 11),
        c = ringAt((k + 0.62) / 11);
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        quad(
          at(a, i, SH),
          at(a, j, SH),
          at(c, j, SH + 0.07),
          at(c, i, SH + 0.07),
          WHITE,
          [0, 1, 0],
        );
      }
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      for (const [r, lo, hi] of [
        [ro, -0.16, 0.2],
        [rin, -0.16, 0.16],
      ]) {
        const s = H.inset(r, 0.14);
        quad(
          at(r, i, SH + lo),
          at(r, j, SH + lo),
          at(r, j, SH + hi),
          at(r, i, SH + hi),
          WHITE,
          [r[i][0] - s[i][0] || 0.01, 0, r[i][1] - s[i][1] || 0.01],
        );
        quad(
          at(r, i, SH + hi),
          at(r, j, SH + hi),
          at(s, j, SH + hi),
          at(s, i, SH + hi),
          WHITE,
          [0, 1, 0],
        );
        quad(
          at(r, i, SH + lo),
          at(r, j, SH + lo),
          at(s, j, SH + lo),
          at(s, i, SH + lo),
          STEEL,
          [0, -1, 0],
        );
      }
      const L = Math.hypot(rin[j][0] - rin[i][0], rin[j][1] - rin[i][1]),
        n = Math.round(L / 3.8),
        dx = (rin[j][0] - rin[i][0]) / L,
        dz = (rin[j][1] - rin[i][1]) / L;
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          p = [
            rin[i][0] + (rin[j][0] - rin[i][0]) * t,
            rin[i][1] + (rin[j][1] - rin[i][1]) * t,
          ],
          q = [
            ro[i][0] + (ro[j][0] - ro[i][0]) * t,
            ro[i][1] + (ro[j][1] - ro[i][1]) * t,
          ],
          w = 0.07;
        for (const [a, c, n2] of [
          [-w, -w, -1],
          [w, w, 1],
        ])
          quad(
            [p[0] + dx * a, SH - 0.26, p[1] + dz * a],
            [q[0] + dx * c, SH - 0.12, q[1] + dz * c],
            [q[0] + dx * c, SH, q[1] + dz * c],
            [p[0] + dx * a, SH, p[1] + dz * a],
            STEEL,
            [dx * n2, 0, dz * n2],
          );
        quad(
          [p[0] - dx * w, SH - 0.26, p[1] - dz * w],
          [p[0] + dx * w, SH - 0.26, p[1] + dz * w],
          [q[0] + dx * w, SH - 0.12, q[1] + dz * w],
          [q[0] - dx * w, SH - 0.12, q[1] - dz * w],
          STEEL,
          [0, -1, 0],
        );
        if (k % 2 === 0)
          tube([p[0], T, p[1]], [p[0], SH - 0.2, p[1]], 0.07, 0.07, 5, STEEL);
      }
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      H.solid([rin[i], rin[j], ro[j], ro[i]], SH - 0.2, SH + 0.1);
    }
  }

  // ---- the palm plaza and the sign wall
  flat(
    [
      [-261, -264],
      [-243, -264],
      [-243, -268],
      [-238, -268],
      [-196, -266],
      [-196, -253],
      [-261, -253],
    ],
    "#c3b8a6",
  );
  for (const [x, z] of [
    [-258, -261.4],
    [-251.6, -261.4],
    [-245.2, -261.4],
    [-258, -255.6],
    [-251.6, -255.6],
    [-245.2, -255.6],
    [-238.8, -258.6],
    [-232.4, -258.6],
  ]) {
    flat(rect(x - 1.15, z - 1.15, x + 1.15, z + 1.15), "#8d8a84");
    flat(rect(x - 0.85, z - 0.85, x + 0.85, z + 0.85), "#9a7f5c");
    trees.push({ x, z, kind: "palm", s: 0.78 + rnd() * 0.12 });
  }
  {
    const x = -224,
      z = -259.4,
      g = y(x, z),
      f = frame(x - 3.4, z, "S");
    box(x - 3.4, g - 0.6, z - 0.34, x + 3.4, g + 1.55, z, "#2b2a2a", {
      skip: "b",
    });
    H.text(f, "TIANQIAO & CHRISSY CHEN", 3.4, g + 0.98, 0.27, "#e9e6de", {
      w: 0.03,
      t: 0.14,
    });
    H.text(f, "NEUROSCIENCE RESEARCH BUILDING", 3.4, g + 0.5, 0.2, "#e9e6de", {
      w: 0.03,
      t: 0.14,
    });
    H.solid(rect(x - 3.4, z - 0.34, x + 3.4, z), g - 1, g + 1.55);
    bush(-229, -262, -202, -260.8, g - 0.2, g + 0.55, {
      cell: 1.4,
      j: 0.18,
      leaves: 2,
      tone: ["#7d9073", "#8a9c7d", "#6c8162"],
    });
    lamps.push({ x, y: g + 1.6, z: z + 1.5 });
  }

  // ---- the dry garden in the elbow: terrace, boulders, agaves, an old oak
  flat(
    [
      [-213.8, -292.6],
      [-164.6, -292.6],
      [-164.6, -302],
      [-184, -303],
      [-198, -311],
      [-204, -331],
      [-213.8, -331],
    ],
    "#c8bdab",
  );
  const bed = (r) => {
    flat(r, "#a48f70", "#00f");
  };
  bed([
    [-196, -331],
    [-190, -315],
    [-178, -307],
    [-164, -306],
    [-160, -316],
    [-176, -331],
  ]);
  bed([
    [-209, -331],
    [-209, -316],
    [-205.4, -316],
    [-204.6, -331],
  ]);
  const agave = (x, z, s) => {
      const g = y(x, z);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 + rnd() * 0.3,
          c = Math.cos(a),
          d = Math.sin(a),
          r = s * (0.8 + rnd() * 0.3);
        K.tri(
          [x - d * 0.11 * s, g + 0.04, z + c * 0.11 * s],
          [x + d * 0.11 * s, g + 0.04, z - c * 0.11 * s],
          [x + c * r, g + s * (0.45 + rnd() * 0.5), z + d * r],
          ["#7f9a86", "#8fa893", "#6f8a78"][i % 3],
          [-c * 0.4, 1, -d * 0.4],
        );
      }
    },
    rock = (x, z, s) => {
      const g = y(x, z);
      lathe(
        [x, g - 0.15, z],
        [x, g + 1, z],
        [
          [s, 0],
          [s * 1.05, s * 0.3],
          [s * 0.7, s * 0.75],
          [0, s * 0.85],
        ],
        6,
        ["#b39a7b", "#c2ab8d", "#a58b6e"][(rnd() * 3) | 0],
        { turn: rnd() * 3 },
      );
      if (s > 0.6)
        H.solid(
          rect(x - s * 0.8, z - s * 0.8, x + s * 0.8, z + s * 0.8),
          g - 1,
          g + s * 0.6,
        );
    };
  for (const [x, z, s] of [
    [-189, -317, 0.9],
    [-186.6, -315, 0.6],
    [-181, -310.5, 0.8],
    [-173, -309, 0.7],
    [-169, -313, 1],
    [-183, -323, 0.7],
    [-192, -325, 0.85],
    [-207, -322, 0.6],
  ])
    rock(x, z, s);
  for (const [x, z, s] of [
    [-187.6, -318.6, 0.9],
    [-184, -313, 1],
    [-178.6, -311.4, 0.85],
    [-175.4, -315, 1.1],
    [-170.6, -309.4, 0.8],
    [-190.4, -322, 1],
    [-181, -319, 0.8],
    [-207.2, -319, 0.9],
    [-207, -326, 1],
  ])
    agave(x, z, s);
  bush(-176, -327, -166, -324.5, y(-170, -325) - 0.2, y(-170, -325) + 0.7, {
    cell: 1.5,
    j: 0.25,
    leaves: 2,
    tone: ["#8a9c7d", "#7d9073", "#95a68a"],
  });
  trees.push(
    { x: -193.4, z: -311, kind: "oak", s: 0.85 },
    { x: -179, z: -317, kind: "olive", s: 1 },
    { x: -166.4, z: -319, kind: "olive", s: 0.9 },
    { x: -207.2, z: -328.6, kind: "olive", s: 0.8 },
  );
  for (const [x, z, u] of [
    [-203, -301, "#efe9dc"],
    [-195, -298, "#efe9dc"],
    [-186, -299.6, 0],
  ])
    H.table(x, z, u, "#8a4a34");
  lamps.push(
    { x: -200, y: y(-200, -299) + 3, z: -299 },
    { x: -178, y: y(-178, -297) + 3, z: -297 },
  );
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-262, -268, -196, -252), rect(-214, -331.4, -160, -292)],
    solids: H.solids,
    spots: { chen: { x: -255, y: y(-255, -249.4), z: -249.4, yaw: -0.72 } },
  };
  return m;
}
