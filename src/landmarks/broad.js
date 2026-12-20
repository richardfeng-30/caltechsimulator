// Broad Center for the Biological Sciences (James Ingo Freed, 2002): a laboratory block in stainless steel with a hinged shade
// on every window, and in front of it, across a glazed slot, stacked blocks of banded travertine. Plan from the architects'
// site plan and OSM, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const TRAV = "#dccfba",
  TRAV2 = "#d5c7b0",
  BAND = "#b39c7b",
  JOINT = "#c3b59b",
  STEEL = "#c2c7c9",
  SEAM = "#9ea4a7",
  RAIL = "#eef1f1",
  GLASS = "#506069",
  DARK = "#2f383d";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 173),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, tube, lathe, night, rnd, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const b = Math.max(y(-206, -197), y(-230, -197), y(-219, -240)) + 0.05,
    foot = b - 2,
    LAB = b + 15;
  rec.plan = rec.rings;
  rec.base = b;
  rec.pitch = 0;

  // ---- the steel block: three floors of panels hung between bright rails, with a slot vent under each floor line
  const lab = [
      [-239.7, -238.4],
      [-199, -238.4],
      [-199, -235.9],
      [-194.5, -235.9],
      [-194.5, -212],
      [-244.4, -212],
      [-244.4, -235.9],
      [-239.7, -235.9],
    ],
    fl = [0, 5, 10],
    awn = (f, u, h) => {
      const w = 0.62,
        p = f.at;
      quad(
        p(u - w, h + 0.12, 0.06),
        p(u + w, h + 0.12, 0.06),
        p(u + w, h - 0.52, 0.82),
        p(u - w, h - 0.52, 0.82),
        "#dfe4e5",
        [f.n[0], 1, f.n[2]],
      );
      quad(
        p(u - w, h - 0.56, 0.82),
        p(u + w, h - 0.56, 0.82),
        p(u + w, h - 0.5, 0.84),
        p(u - w, h - 0.5, 0.84),
        RAIL,
        f.n,
      );
      for (const s of [-w, w])
        tube(
          p(u + s, h - 0.52, 0.8),
          p(u + s, h - 1.25, 0.05),
          0.022,
          0.022,
          4,
          "#8d9396",
        );
    };
  const bayW = 3.25,
    es = H.walls([lab], {
      self: rec,
      foot,
      top: LAB,
      col: STEEL,
      at: (e) => {
        if (e.side === "S" || e.L < 6) return [];
        const n = Math.floor((e.L - 0.6) / bayW),
          m = (e.L - n * bayW) / 2,
          out = [];
        for (let i = 0; i < n; i++) {
          const u = m + bayW * (i + 0.5);
          if (e.side === "N" && Math.abs(u - e.L / 2) < 2) continue;
          for (const h of fl)
            out.push({
              u,
              y: b + h + 1.35,
              w: 1,
              h: 1.75,
              d: 0.16,
              mx: 0,
              my: 0,
              pane: DARK,
              sur: 0.07,
              flat: 1,
              sc: RAIL,
              sill: 0,
              g: night(),
              lab: 1,
            });
        }
        e.n = n;
        e.m = m;
        return out;
      },
    });
  for (const e of es) {
    if (e.side === "S") continue;
    const f = e.f;
    for (let h = b + 0.95; h < LAB - 0.2; h += 0.95)
      slab(f, 0, e.L, h, h + 0.022, 0.006, 0.014, SEAM, { open: "stb" });
    for (const h of [4.75, 9.75, 14.4])
      slab(f, 0.1, e.L - 0.1, b + h, b + h + 0.13, 0.008, 0.02, "#6f777b", {
        open: "stb",
      });
    if (e.L < 6) {
      // the corner stairs: ladders of glass
      if (e.L > 4) {
        slab(f, 0.5, e.L - 0.5, b + 0.4, LAB - 0.6, 0.01, 0.04, GLASS, {
          open: "stb",
          g: 0.5,
        });
        for (let h = b + 0.4; h < LAB - 0.5; h += 0.72)
          slab(f, 0.5, e.L - 0.5, h, h + 0.06, 0.03, 0.09, STEEL, {
            open: "s",
          });
      }
      continue;
    }
    for (let i = 0; i <= e.n; i++) {
      const u = e.m + bayW * i;
      slab(f, u - 0.035, u + 0.035, b, LAB, 0, 0.06, RAIL, { open: "tb" });
      if (i < e.n && e.side !== "N")
        for (const h of fl) awn(f, u + bayW / 2, b + h + 3.15);
    }
  }
  {
    const f = frame(-199, -238.4, "N"),
      m = 20.35;
    slab(f, m - 1.2, m + 1.2, b, LAB - 0.5, 0.01, 0.05, GLASS, {
      open: "stb",
      g: 0.6,
    });
    for (let h = b + 2.9; h < LAB - 0.6; h += 0.95)
      slab(f, m - 1.2, m + 1.2, h, h + 0.06, 0.04, 0.1, STEEL, { open: "s" });
    for (const s of [-1.2, 0, 1.2])
      slab(f, m + s - 0.05, m + s + 0.05, b, LAB - 0.5, 0.03, 0.16, RAIL, {
        open: "tb",
      });
    slab(f, m - 4.5, m + 4.5, b + 3.1, b + 3.35, 0, 2.1, STEEL);
    H.solid(H.plot(f, m - 4.5, m + 4.5, 0, 2.1), b + 3.1, b + 3.35);
    lamps.push({ x: -219.3, y: b + 2.9, z: -239.8 });
  }
  H.flat([lab], LAB - 0.6, LAB, { trim: RAIL, col: "#cbccc9" });
  H.solid(lab, b - 2, LAB - 0.6);
  H.plant(-241, -234, -198, -215, LAB - 0.6, 18, [
    "#b9bdbe",
    "#a7acae",
    "#cdd0d0",
  ]);
  lathe(
    [-228.5, LAB - 0.6, -216],
    [-228.5, LAB, -216],
    [
      [1.25, 0],
      [1.25, 3.6],
      [1.1, 3.6],
    ],
    14,
    "#d9dddd",
  );
  box(-236, LAB - 0.6, -233, -203, LAB + 1.4, -228, "#b4b9bb");

  // ---- travertine blocks: coursed, with two darker bands that line up from block to block
  const stone = (r, top, at = {}, o = {}) => {
    const list = H.walls([r], {
      self: rec,
      foot,
      top,
      col: (e) => (e.i % 2 ? TRAV : TRAV2),
      at: (e) => at[e.side] || [],
    });
    for (const e of list) {
      for (let h = b + 0.95; h < top - 0.1; h += 0.95)
        slab(e.f, 0, e.L, h, h + 0.022, 0.005, 0.012, JOINT, { open: "stb" });
      for (let u = 1.9; u < e.L - 0.3; u += 1.9)
        slab(e.f, u, u + 0.02, b, top, 0.004, 0.01, JOINT, { open: "stb" });
      for (const h of [5.35, 9.9, 14.5])
        if (b + h < top - 0.2)
          slab(e.f, 0, e.L, b + h, b + h + 0.32, 0.006, 0.02, BAND, {
            open: "stb",
          });
      slab(e.f, 0, e.L, b - 2, b + 0.28, 0, 0.03, "#b9b4a9", { open: "sb" });
    }
    H.flat([r], top - 0.5, top, { trim: o.trim || TRAV });
    H.solid(r, foot, top - 0.5);
    return list;
  };
  const tall = (u) =>
      [1.1, 5.95, 10.85].map((h) => ({
        u,
        y: b + h,
        w: 1.05,
        h: 2,
        d: 0.22,
        mx: 0,
        my: 1,
        pane: GLASS,
        bar: RAIL,
        sur: 0.09,
        flat: 1,
        sc: RAIL,
        sill: 0,
        g: night(),
      })),
    FR = -198.5;
  const A = rect(-218.2, -209.4, -194.6, FR);
  stone(A, b + 15.8, {
    S: [11.8, 14.7, 17.6].flatMap(tall),
    E: [2.6, 5.4, 8.2].flatMap(tall),
  });
  {
    const f = frame(-218.2, FR, "S");
    H.text(f, "BROAD CENTER", 12.2, b + 14.95, 0.62, "#8a7350", {
      w: 0.05,
      t: 0.13,
      gap: 1.2,
    });
    H.text(f, "BROAD CENTER FOR THE", 5, b + 2.5, 0.24, "#7a664a", {
      w: 0.03,
      t: 0.14,
    });
    H.text(f, "BIOLOGICAL SCIENCES", 5, b + 2.1, 0.24, "#7a664a", {
      w: 0.03,
      t: 0.14,
    });
  }
  stone(rect(-235.6, -212, -226.6, -205.6), b + 16.4);
  stone(rect(-227.2, -209.2, -220.2, -202.6), b + 19.2, {}, { trim: STEEL });
  {
    const f = frame(-227.2, -209.2, "W");
    slab(f, 0.4, 5.8, b + 11, b + 18.4, 0.02, 0.06, GLASS, {
      open: "stb",
      g: 0.55,
    });
    for (let h = b + 11; h < b + 18.5; h += 1.06)
      slab(f, 0.4, 5.8, h, h + 0.06, 0.05, 0.1, RAIL, { open: "s" });
    for (let u = 0.4; u < 6; u += 1.08)
      slab(f, u - 0.03, u + 0.03, b + 11, b + 18.4, 0.05, 0.1, RAIL, {
        open: "tb",
      });
  }
  stone(rect(-234.8, -205.8, -225.4, -200), b + 10.4, {
    S: [
      {
        u: 4.9,
        y: b + 0.05,
        w: 2.3,
        h: 2.5,
        d: 0.9,
        mx: 1,
        my: 1,
        pane: GLASS,
        bar: RAIL,
        g: 0.6,
      },
    ],
    W: [1.5, 4.2].map((u) => ({
      u,
      y: b + 7.4,
      w: 0.7,
      h: 0.9,
      d: 0.2,
      pane: GLASS,
    })),
  });
  {
    const f = frame(-234.8, -200, "S");
    slab(f, 3.1, 7.4, b + 2.75, b + 3.5, 0, 0.12, "#7b8387");
  }
  {
    const arc = Array.from({ length: 7 }, (_, i) => {
        const a = ((Math.PI / 2) * i) / 6;
        return [-240.2 - Math.sin(a) * 4.2, -205.2 - Math.cos(a) * 4.2];
      }),
      r = [[-234.8, -200.4], [-234.8, -209.4], ...arc, [-244.4, -200.4]],
      t = b + 6.2;
    stone(r, t);
    const lo = t + 0.02,
      hi = t + 2.1,
      q = H.inset(r, 0.5);
    for (let i = 1; i + 1 < q.length; i++) {
      const h = (p) =>
        lo + (hi - lo) * Math.max(0, Math.min(1, (p[0] + 244) / 9.2));
      tri(
        [q[0][0], h(q[0]), q[0][1]],
        [q[i][0], h(q[i]), q[i][1]],
        [q[i + 1][0], h(q[i + 1]), q[i + 1][1]],
        "#b9bec1",
        [0, 1, 0],
      );
    }
    for (let i = 0; i < q.length; i++) {
      const p = q[i],
        s = q[(i + 1) % q.length],
        h = (v) =>
          lo + (hi - lo) * Math.max(0, Math.min(1, (v[0] + 244) / 9.2));
      quad(
        [p[0], lo - 0.5, p[1]],
        [s[0], lo - 0.5, s[1]],
        [s[0], h(s), s[1]],
        [p[0], h(p), p[1]],
        STEEL,
        [(p[0] + s[0]) / 2 + 239.6, 0, (p[1] + s[1]) / 2 + 205],
      );
    }
    rec.rings = [
      [
        ...lab.slice(0, 5),
        [-194.6, FR],
        [-218.2, FR],
        [-218.2, -200.8],
        [-225.4, -200.8],
        [-225.4, -200],
        [-234.8, -200],
        [-234.8, -200.4],
        [-244.4, -200.4],
        [-244.4, -205.2],
        [-244.4, -235.9],
        [-239.7, -235.9],
      ],
    ];
    rec.top = t - 0.5;
    rec.roofAt = () => t - 0.5;
  }

  // ---- between them: the glazed stair and, over the door, steel balconies one above another
  {
    const f = frame(-225.4, -200.8, "S"),
      L = 7.2,
      t = b + 14.2,
      glass = (u0, u1, h0, h1, n, m) => {
        slab(f, u0, u1, h0, h1, 0.01, 0.04, GLASS, {
          open: "stb",
          g: 0.3 + rnd() * 0.4,
        });
        for (let i = 0; i <= n; i++) {
          const u = u0 + ((u1 - u0) * i) / n;
          slab(f, u - 0.03, u + 0.03, h0, h1, 0.03, 0.09, RAIL, { open: "tb" });
        }
        for (let i = 0; i <= m; i++) {
          const h = h0 + ((h1 - h0) * i) / m;
          slab(f, u0, u1, h - 0.03, h + 0.03, 0.03, 0.09, RAIL, { open: "s" });
        }
      };
    K.wall(f, L, foot, t, [], STEEL);
    for (let h = b + 0.95; h < t; h += 0.95)
      slab(f, 0, L, h, h + 0.022, 0.004, 0.01, SEAM, { open: "stb" });
    glass(0.2, 3.2, b + 4.4, b + 8, 3, 4);
    glass(1.6, 3.2, b + 9.6, b + 13.4, 2, 4);
    glass(1.9, 3.2, b + 0.3, b + 3.2, 2, 4);
    for (const h of [0.05, 5.2, 10.2]) glass(4.7, 6.8, b + h, b + h + 3, 2, 2);
    for (const h of [3.6, 8.6, 13.6]) {
      slab(
        f,
        4.3,
        7.15,
        b + h,
        b + h + 0.95,
        0,
        1.9,
        h > 9 ? STEEL : "#aab0b3",
      );
      H.solid(H.plot(f, 4.3, 7.15, 0, 1.9), b + h, b + h + 0.95);
      if (h < 9)
        for (const s of [
          [
            [4.35, 1.85],
            [7.1, 1.85],
          ],
        ]) {
          const [[u0, w0], [u1, w1]] = s;
          tube(
            f.at(u0, b + h + 1.95, w0),
            f.at(u1, b + h + 1.95, w1),
            0.03,
            0.03,
            5,
            "#8d9396",
          );
          for (let i = 0; i < 5; i++) {
            const u = u0 + ((u1 - u0) * i) / 4;
            tube(
              f.at(u, b + h + 0.95, w0),
              f.at(u, b + h + 1.95, w1),
              0.02,
              0.02,
              4,
              "#8d9396",
            );
          }
        }
    }
    H.cap([rect(-225.4, -209.3, -218.2, -200.8)], t, "#cbccc9");
    H.solid(rect(-225.4, -209.3, -218.2, -200.8), foot, t);
    lamps.push(
      { x: -219.6, y: b + 2.8, z: -199.2 },
      { x: -230, y: b + 2.4, z: -198.8 },
    );
    const s0 = rect(-226.6, -212.2, -194.9, -209.3);
    H.walls([s0], {
      self: rec,
      foot,
      top: b + 14.4,
      col: GLASS,
      only: (e) => e.side === "E",
    });
    H.cap([s0], b + 14.4, "#b9ccd2");
    H.solid(s0, foot, b + 14.4);
    const E = frame(-194.9, -209.3, "E");
    for (let h = b + 0.9; h < b + 14.4; h += 0.95)
      slab(E, 0, 2.9, h, h + 0.06, 0.01, 0.06, RAIL, { open: "s" });
    const S = frame(-234.8, -209.4, "W");
    slab(S, -2.6, 0, foot, b + 11, 0, 0.02, GLASS, { open: "stb", g: 0.4 });
  }

  // ---- the front: a terrace, a long bed of lilies, and grasses, palms and trees in rows round the other sides
  flat(rect(-246, -200.6, -192.5, -193.4), "#cdc5b5");
  for (const [a, c] of [
    [-234, -221.5],
    [-216.5, -196],
  ]) {
    const g = y((a + c) / 2, -192.6);
    box(a, g - 0.6, -193.4, c, g + 0.42, -191.9, "#c9c0ae", { skip: "b" });
    bush(a + 0.2, -193.2, c - 0.2, -192.1, g + 0.4, g + 0.95, {
      cell: 0.9,
      j: 0.18,
      leaves: 12,
      size: 0.22,
      tone: ["#6f8a45", "#7f9a50", "#d98a3a"],
    });
    H.solid(rect(a, -193.4, c, -191.9), g - 1, g + 0.42);
  }
  for (let i = 0; i < 90; i++) {
    const side = i % 3,
      x = side === 0 ? -249 + rnd() * 3.6 : -246 + rnd() * 50,
      z = side === 0 ? -237 + rnd() * 30 : -243.4 + rnd() * 3.2,
      h = y(x, z),
      s = 0.7 + rnd() * 0.6;
    if (side && x > -224 && x < -214) continue;
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + rnd(),
        w = 0.1;
      tri(
        [
          x + Math.cos(a) * w - Math.sin(a) * 0.07,
          h - 0.05,
          z + Math.sin(a) * w + Math.cos(a) * 0.07,
        ],
        [
          x + Math.cos(a) * w + Math.sin(a) * 0.07,
          h - 0.05,
          z + Math.sin(a) * w - Math.cos(a) * 0.07,
        ],
        [x + Math.cos(a) * 0.55 * s, h + 1.1 * s, z + Math.sin(a) * 0.55 * s],
        ["#a9a45c", "#bdb26c", "#8e9450", "#cfc388"][(rnd() * 4) | 0],
        [Math.cos(a), 0.7, Math.sin(a)],
      );
    }
  }
  for (const [x, z, k, s] of [
    [-187.5, -240, "palm", 0.55],
    [-183.5, -244.5, "palm", 0.5],
    [-189.5, -246.5, "palm", 0.6],
    [-238, -247.5, "broad", 0.75],
    [-230, -247.5, "broad", 0.7],
    [-209, -247.5, "broad", 0.75],
    [-201, -247.5, "broad", 0.7],
    [-187.5, -226, "oak", 1.3],
  ])
    trees.push({ x, z, kind: k, s });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-251, -249, -184, -187)],
    solids: H.solids,
    spots: {
      broad: { x: -236.5, y: y(-236.5, -178), z: -178, yaw: -0.5, pitch: 0.1 },
    },
  };
  return m;
}
