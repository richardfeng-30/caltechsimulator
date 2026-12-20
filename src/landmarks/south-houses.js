// The South Houses (Gordon Kaufmann, 1931): Fleming, Ricketts, Dabney and Blacker, four courtyards in cream stucco under
// clay tile. Olive Walk already has the Fleming and Ricketts portals and the arcade between them; this file has the walls,
// the courts behind, and the vaulted passages into them. The tiled roofs come from buildings.js. Plan from OSM, the
// arcades, doors, loggia and orange trees from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const TRIM = "#dccdb0",
  STONE = "#cdbb9b",
  IRON = "#2a2928",
  BRICK = "#a4614c",
  BASE = "#d3c19c",
  WOOD = "#5b3d29",
  RED = "#a02c25";

export default function build(ctx) {
  const { THREE, byId, heightAt: y, material } = ctx,
    trees = [],
    lamps = [],
    paint = [],
    solids = [],
    group = new THREE.Group(),
    keep = [];
  const FL = byId.get("r10129302"),
    RI = byId.get("r10130305"),
    DA = byId.get("w32735459"),
    BL = byId.get("w32735471");
  const flat = (r, color, mask) => paint.push({ rings: [r], color, mask }),
    tree = (x, z, kind, s) => trees.push({ x, z, kind, s });

  for (const [pair, seed] of [
    [[FL, RI], 31],
    [[DA, BL], 32],
  ]) {
    const K = kit(ctx, seed),
      H = shell(ctx, K),
      {
        box,
        frame,
        slab,
        quad,
        tri,
        wall,
        slope,
        column,
        lathe,
        tube,
        lantern,
        night,
        rnd,
      } = K;

    // ---- walls: rows of small casements hung from the eaves, a string course, a darker foot
    function house(rec, col, special = () => null, passages = []) {
      const R = rec.rings;
      for (const p of passages)
        H.tunnel(rec, { ring: 0.24, rc: STONE, lamps, ...p });
      const es = H.walls(R, {
        self: rec,
        top: rec.top,
        col,
        at: (e) => {
          const s = special(e);
          if (s?.only) return s.open;
          const out = s?.open || [];
          if (e.L < 2.6) return out;
          for (let k = 0; k < 4; k++) {
            const b = rec.top - 2.45 - 3.15 * k;
            out.push(
              ...H.row(e, {
                step: 3.5,
                m: 1,
                y: b,
                w: 1.15,
                h: k ? 1.55 : 1.4,
                d: 0.2,
                mx: 1,
                my: 1,
                bar: "#4a4a44",
                pane: "#333d42",
                skip: (u) => {
                  const p = e.f.at(u, 0, 0.6);
                  return (
                    b < y(p[0], p[2]) + 0.75 ||
                    s?.skip?.(p[0], p[2], k) ||
                    out.some(
                      (o) =>
                        Math.abs(o.u - u) < (o.w + 1.15) / 2 + 0.25 &&
                        o.y < b + 1.7 &&
                        o.y + o.h > b - 0.2,
                    )
                  );
                },
              }),
            );
          }
          return out;
        },
      });
      const own = es.filter((e) => e.L > 1 && e.open(e.L / 2));
      H.band(own, rec.top - 0.62, rec.top - 0.45, 0.07, TRIM, { open: "s" });
      for (const e of own)
        if (
          !H.gates.some((g) => {
            const a = e.f.at(0, 0),
              dx = g.x - a[0],
              dz = g.z - a[2];
            return Math.abs(dx * e.f.n[0] + dz * e.f.n[2]) < 0.5;
          })
        )
          slab(e.f, 0, e.L, e.ground - 0.6, e.ground + 0.5, 0, 0.06, BASE, {
            open: "sb",
          });
      return es;
    }
    // ---- a lean-to arcade on one side of a court: round arches on columns, tiled roof, steps down to the paving
    function cloister(
      x,
      z,
      dir,
      L,
      dp,
      n,
      { fl, r = 0.17, ring, rc, low, steps = 2, col, round, seat } = {},
    ) {
      const F = frame(x, z, dir),
        o = F.at(0, 0, dp),
        A = frame(o[0], o[2], dir),
        B = L / n,
        ra = B / 2 - 0.2,
        sp = fl + 2.3,
        top = sp + ra + 0.5,
        p = 0.28,
        T = dp + 0.5,
        q = (u0, u1, w0, w1) =>
          [
            F.at(u0, 0, w0),
            F.at(u1, 0, w0),
            F.at(u1, 0, w1),
            F.at(u0, 0, w1),
          ].map((v) => [v[0], v[2]]);
      wall(
        A,
        L,
        sp,
        top,
        Array.from({ length: n }, (_, i) => ({
          u: B * (i + 0.5),
          y: sp,
          w: ra * 2,
          h: ra,
          arch: 1,
          door: 1,
          thru: 1,
          ring,
          rc,
        })),
        col,
        { back: 0.36 },
      );
      for (let i = 0; i <= n; i++) {
        const u = i === 0 ? 0.2 : i === n ? L - 0.2 : B * i,
          c = A.at(u, 0, -0.18);
        if (i && i < n) {
          column(c[0], c[2], fl + (low || 0), sp, r, STONE, {
            sides: 8,
            cap: 0.36,
          });
          H.solid(q(u - 0.2, u + 0.2, dp - 0.38, dp + 0.02), fl - 1, sp);
        } else slab(A, i ? L - 0.34 : 0, i ? L : 0.34, fl, sp, -0.36, 0, col);
        if (round && i && i < n) {
          const a = A.at(u, sp + ra * 0.78, 0);
          lathe(
            a,
            [a[0] + A.n[0], a[1], a[2] + A.n[2]],
            [
              [0.3, 0],
              [0.3, 0.05],
              [0.2, 0.06],
            ],
            10,
            rc,
            { cap: true },
          );
        }
      }
      if (low)
        for (let i = 0; i < n; i++)
          if (i !== n >> 1) {
            slab(A, B * i, B * (i + 1), fl, fl + low, -0.34, -0.02, col);
            H.solid(q(B * i, B * (i + 1), dp - 0.36, dp), fl - 1, fl + low);
          }
      const e = A.at(0, 0, 0.5);
      slope(e[0], e[2], dir, L, T, top, p, { seg: 1, step: 0.62 });
      quad(
        A.at(0, top + 0.03, 0.5),
        A.at(L, top + 0.03, 0.5),
        A.at(L, top - 0.12, 0.5),
        A.at(0, top - 0.12, 0.5),
        "#4a3226",
        A.n,
      );
      quad(
        A.at(0, top - 0.12, 0.5),
        A.at(L, top - 0.12, 0.5),
        A.at(L, top - 0.12 + T * p, 0.5 - T),
        A.at(0, top - 0.12 + T * p, 0.5 - T),
        "#6b4931",
        [0, -1, 0],
        0.9,
      );
      for (let i = 0; i <= n * 2; i++) {
        const u = 0.1 + ((L - 0.2) * i) / (n * 2);
        quad(
          A.at(u - 0.07, top - 0.22, 0.4),
          A.at(u + 0.07, top - 0.22, 0.4),
          A.at(u + 0.07, top - 0.22 + (T - 0.1) * p, 0.5 - T),
          A.at(u - 0.07, top - 0.22 + (T - 0.1) * p, 0.5 - T),
          WOOD,
          [0, -1, 0],
        );
      }
      const a = F.at(0, 0, 0),
        b = F.at(L, 0, dp);
      box(
        Math.min(a[0], b[0]),
        fl - 1.6,
        Math.min(a[2], b[2]),
        Math.max(a[0], b[0]),
        fl,
        Math.max(a[2], b[2]),
        "#b06a52",
        { skip: "b" },
      );
      H.solid(q(0, L, 0, dp), fl - 2, fl);
      for (let i = 1; i <= steps; i++) {
        slab(A, 0.5, L - 0.5, fl - 1.4, fl - 0.16 * i, 0, 0.36 * i, "#c9bda6");
        H.solid(
          q(0.5, L - 0.5, dp + 0.36 * (i - 1), dp + 0.36 * i),
          fl - 2,
          fl - 0.16 * i,
        );
      }
      H.solid(q(0, L, 0, dp + 0.4), top - 0.3, top, {
        roofAt: (X, Z) => {
          const w = (X - F.at(0, 0)[0]) * F.n[0] + (Z - F.at(0, 0)[2]) * F.n[2];
          return top + (dp + 0.5 - w) * p;
        },
      });
      for (const t of [0.25, 0.75]) {
        const l = F.at(L * t, 0, dp / 2);
        lantern(l[0], sp + 0.2, l[2], 0.8);
        lamps.push({ x: l[0], y: sp + 0.2, z: l[2] });
      }
      if (seat)
        for (const t of [0.3, 0.7]) {
          const s = q(L * t - 0.9, L * t + 0.9, 0.25, 0.8);
          box(
            Math.min(s[0][0], s[2][0]),
            fl,
            Math.min(s[0][1], s[2][1]),
            Math.max(s[0][0], s[2][0]),
            fl + 0.42,
            Math.max(s[0][1], s[2][1]),
            "#4b3b31",
          );
        }
      return top + T * p;
    }
    const court = (r, t, n = 1) => {
      flat(r, BRICK);
      const [a, , c] = r;
      for (let x = Math.ceil(a[0] / 2.6) * 2.6; x < c[0]; x += 2.6)
        flat(rect(x, a[1], x + 0.12, c[1]), "#b98a76");
      if (n)
        for (let z = Math.ceil(a[1] / 2.6) * 2.6; z < c[1]; z += 2.6)
          flat(rect(a[0], z, c[0], z + 0.12), "#b98a76");
      keep.push(r);
    };
    // an orange tree: one of the engine's small broad trees, hung with fruit
    function orange(x, z, s = 0.42) {
      tree(x, z, "oak", s);
      const g = y(x, z);
      for (let i = 0; i < 34; i++) {
        const a = rnd() * 6.283,
          t = rnd() * 1.9 - 0.5,
          r = s * 3.75 * Math.cos(t * 0.8),
          h = g + s * 5.1 + Math.sin(t) * s * 2.6,
          p = [x + Math.cos(a) * r, h, z + Math.sin(a) * r];
        lathe(
          [p[0], p[1] - 0.09, p[2]],
          [p[0], p[1] + 1, p[2]],
          [
            [0, 0],
            [0.1, 0.09],
            [0, 0.18],
          ],
          4,
          i % 3 ? "#f08a24" : "#f6a53a",
        );
      }
    }
    const pots = (rec, l) => {
      for (const [x, z, s = 0.95] of l)
        K.chimney(
          x,
          z,
          rec.roofAt ? rec.roofAt(x, z) - 0.5 : rec.top,
          rec.top + rec.rise + 0.9,
          s,
          "#ece2cd",
        );
    };
    const dark = (u, g, w = 1.5, h = 2.5, o) => ({
      u,
      y: g,
      w,
      h,
      d: 0.32,
      mx: 1,
      my: 2,
      pane: "#2d3130",
      bar: "#1f2120",
      ...o,
    });

    if (pair[0] === FL) {
      // ---- Fleming: red doors at the end of a court with two orange trees
      const g = y(153, 137),
        CF = "#e7d8ba";
      house(
        FL,
        CF,
        (e) => ({
          open:
            e.ring === 1 && e.side === "E"
              ? [
                  dark(e.L / 2, g + 0.75, 1.9, 2.5, {
                    pane: RED,
                    bar: "#7d1f1a",
                    sur: 0.3,
                    sc: STONE,
                    sill: 0,
                    g: 0.1,
                  }),
                  ...[-4.6, 4.6].map((d) =>
                    dark(e.L / 2 + d, g + 0.75, 1.5, 2.4, {
                      pane: RED,
                      bar: "#7d1f1a",
                    }),
                  ),
                ]
              : [],
          only:
            (e.side === "N" && e.z < 114.5 && e.x > 160) ||
            (e.L < 4.4 && e.side !== "W" && e.z < 119),
          skip: (x, z, k) =>
            (x > 175 && z < 122) ||
            (z < 118.5 && x > 151 && x < 166.4 && k === 1),
        }),
        [{ axis: "x", c: 137, w: 3, p0: 163.3, p1: 176.2, h: 3.5, col: CF }],
      );
      const c = rect(143.3, 129.3, 163.2, 144.2);
      court(c);
      for (const r of [
        rect(151, 130.4, 161.5, 134.6),
        rect(151, 139.6, 161.5, 143.2),
      ])
        flat(r, "#6f8a4c", "#f00");
      for (const [a, b] of [
        [0, 0.75],
        [1, 0.5],
        [2, 0.25],
      ]) {
        box(
          143.2,
          g - 1,
          133.2 - a * 0.4,
          145.4 + a * 0.4,
          g + b,
          140.4 + a * 0.4,
          "#c9bda6",
        );
        H.solid(
          rect(143.2, 133.2 - a * 0.4, 145.4 + a * 0.4, 140.4 + a * 0.4),
          g - 1,
          g + b,
        );
      }
      orange(155.4, 132.4, 0.46);
      orange(155.4, 141.4, 0.46);
      H.table(149.6, 133, 0);
      H.table(160.2, 136.9, 0);
      lamps.push({ x: 146, y: g + 3.2, z: 137 });
      for (const z of [135.4, 138.4])
        lantern(143.6, g + 2.6, z, 0.9, [0.36, 0, 0]);
      pots(FL, [
        [137, 127],
        [138, 148],
        [152, 123.4],
        [171.5, 128],
        [170.4, 149.5],
        [153, 150],
      ]);
      // ---- Ricketts: brick-banded arches on the sunny side of the court
      const gr = y(220, 137),
        CR = "#e4d3b1";
      house(
        RI,
        CR,
        (e) => ({
          open:
            e.ring === 1 && e.side === "S"
              ? [2.4, 7.25, 12.1].map((u) => dark(u, gr + 0.4, 1.6, 2.5))
              : [],
          only:
            (e.side === "N" && e.z < 114.5 && e.x < 213) ||
            (e.L < 4.6 && e.side !== "W" && e.z < 119),
          skip: (x, z, k) =>
            (x < 203 && z < 122) ||
            (z < 118.8 && x > 212 && x < 228 && k === 1) ||
            (e.ring === 1 && e.side === "S" && k === 1),
        }),
        [{ axis: "x", c: 137, w: 3, p0: 202, p1: 212.5, h: 3.5, col: CR }],
      );
      court(rect(212.7, 129.5, 227, 144.5));
      cloister(212.65, 129.5, "S", 14.4, 3, 4, {
        fl: gr + 0.38,
        low: 0.6,
        ring: 0.26,
        rc: "#a4513c",
        col: CR,
        round: 1,
        seat: 1,
      });
      H.table(217, 140.6, 0);
      H.table(223, 140.2, "#c9532f");
      tree(225.4, 142.6, "olive", 0.8);
      pots(RI, [
        [207.5, 124],
        [207, 149.5],
        [222, 123.5],
        [233.5, 127],
        [233, 139.5],
        [222, 150.4],
        [240.5, 156],
      ]);
    } else {
      // ---- Dabney: the carved portal and Venetian balcony on Orange Walk, then a court with a five-arch loggia
      const gw = y(137, 163),
        g = y(157, 163),
        CD = "#e8dcc2";
      house(
        DA,
        CD,
        (e) =>
          e.side === "W" && e.x < 138.5
            ? {
                open: [
                  {
                    u: 7.6,
                    y: gw + 5.35,
                    w: 5.2,
                    h: 2.1,
                    d: 1.5,
                    pane: "#6b5a48",
                  },
                ],
                skip: (x, z) => Math.abs(z - 163) < 3.6,
              }
            : {
                open:
                  e.side === "W" && e.x > 160
                    ? [2, 5.1, 8, 10.9, 14].map((u, i) =>
                        dark(u, g + 0.5, i === 2 ? 1.9 : 1.5, 2.5, {
                          arch: i !== 2,
                        }),
                      )
                    : [],
                skip: (x, z, k) => e.side === "W" && e.x > 160 && k === 1,
              },
        [
          {
            axis: "x",
            c: 163,
            w: 2.6,
            p0: 137.8,
            p1: 148,
            h: 3.1,
            arch: 0,
            col: CD,
            ring: 0,
          },
        ],
      );
      {
        const f = frame(137.7, 155.4, "W"),
          s = (a, b, c, d, w0, w1, col = STONE, o) =>
            slab(f, 7.6 + a, 7.6 + b, gw + c, gw + d, w0, w1, col, o);
        for (const e of [-1, 1]) {
          const u = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
          s(...u(1.3, 1.62), -0.5, 3.5, 0, 0.34);
          s(...u(1.62, 2), -0.5, 3.5, 0, 0.2);
          for (let v = 0.3; v < 3.2; v += 0.42)
            s(...u(1.38, 1.54), v, v + 0.22, 0.34, 0.4, "#b7a27e");
        }
        s(-1.62, 1.62, 3.1, 3.5, 0, 0.34);
        s(-2.1, 2.1, 3.5, 3.72, 0, 0.42);
        for (let u = -1.5; u < 1.5; u += 0.3)
          s(u, u + 0.16, 3.2, 3.4, 0.34, 0.39, "#b7a27e");
        s(-0.62, 0.62, 3.72, 5.02, 0, 0.1, "#d9c9aa");
        for (const [a, b, c] of [
          [0.42, 3.8, 4.5],
          [0.3, 4.5, 4.72],
          [0.16, 4.72, 4.9],
        ])
          s(-a, a, b, c, 0.1, 0.13, "#8f7b5c"); // the stepped niche over the door
        s(-3.2, 3.2, 5.05, 5.3, 0, 1.05, TRIM);
        for (const u of [-2.9, -1.75, 1.75, 2.9]) {
          s(u - 0.13, u + 0.13, 4.75, 5.05, 0, 0.85);
          s(u - 0.13, u + 0.13, 4.45, 4.75, 0, 0.45);
        }
        s(-3.2, 3.2, 6.05, 6.18, 0.85, 1.05, TRIM);
        for (const u of [-3.1, -1.9, -0.64, 0.64, 1.9, 3.1])
          s(u - 0.1, u + 0.1, 5.3, 6.05, 0.86, 1.04, TRIM);
        for (const [a, b] of [
          [-3, -2],
          [-1.8, -0.74],
          [-0.54, 0.54],
          [0.74, 1.8],
          [2, 3],
        ]) {
          s(a, b, 5.36, 5.99, 0.9, 0.98, "#a3573d");
          for (let u = a + 0.14; u < b - 0.1; u += 0.27)
            s(u, u + 0.12, 5.48, 5.86, 0.98, 0.985, "#5b3327");
        }
        for (const e of [-3.2, 3.06]) s(e, e + 0.14, 5.3, 6.18, 0, 1.05, TRIM);
        const n = 4,
          B = 5.2 / n,
          o = f.at(5, 0, 0.02),
          A = frame(o[0], o[2], "W"),
          t = gw + 7.46;
        wall(
          A,
          5.2,
          t - 1.02,
          t + 0.1,
          Array.from({ length: n }, (_, i) => ({
            u: B * (i + 0.5),
            y: t - 1.02,
            w: B - 0.22,
            h: 0.72,
            arch: 1,
            door: 1,
            thru: 1,
            ring: 0.07,
            rc: STONE,
          })),
          "#e9dfca",
          { back: 0.22 },
        );
        for (let i = 0; i <= n; i++) {
          const p = A.at(Math.min(5.1, Math.max(0.1, B * i)), 0, -0.11);
          column(p[0], p[2], gw + 5.35, t - 1.02, 0.075, "#e6dcc6", {
            sides: 6,
            cap: 0.2,
          });
        }
        for (let i = 1; i < n; i++) {
          const p = A.at(B * i, t - 0.28, 0);
          lathe(
            p,
            [p[0] - 1, p[1], p[2]],
            [
              [0.15, 0],
              [0.15, 0.05],
              [0.07, 0.06],
            ],
            8,
            STONE,
            { cap: true },
          );
        }
        lamps.push({ x: 138.4, y: gw + 6.8, z: 163 });
        H.solid(rect(136.6, 159.8, 137.8, 166.2), gw + 5, gw + 6.18);
        for (const u of [-2.6, 2.6]) {
          const c = f.at(7.6 + u, gw + 2.3, 0.42);
          lantern(c[0], c[1], c[2], 1, [-0.38, 0, 0]);
        }
      }
      flat(
        [
          [128.4, 160.6],
          [137.8, 161.2],
          [137.8, 164.8],
          [128.4, 165.4],
        ],
        BRICK,
      );
      orange(134.2, 158.4, 0.48);
      orange(134.4, 168, 0.44);
      tree(133.6, 171.4, "olive", 0.8);
      keep.push(rect(128.6, 155, 137.6, 173));
      court(rect(148.2, 155.8, 164.4, 171.4));
      cloister(164.5, 155.65, "W", 15.8, 3.2, 5, {
        fl: g + 0.5,
        r: 0.16,
        ring: 0.24,
        rc: "#c4ae8a",
        steps: 3,
        col: CD,
        round: 1,
        seat: 1,
      });
      tree(150.4, 169.6, "palm", 0.62);
      H.table(153.4, 160, "#b23a2c");
      H.table(154.6, 167.4, "#b23a2c");
      pots(DA, [
        [143, 158.4],
        [142.6, 178],
        [156, 178],
        [171, 162],
        [171.6, 182],
      ]);
      // ---- Blacker: twin pointed doors under broad moulded arches, and the sycamore leaning over the court
      const gb = y(223, 165),
        CB = "#e3d0ad",
        D = [10.5, 15.9];
      house(
        BL,
        CB,
        (e) => ({
          open:
            e.side === "N" && e.z > 171.5 && e.x > 214 && e.x < 233
              ? D.flatMap((d) =>
                  [-0.72, 0.72].map((k) => ({
                    u: d + k,
                    y: gb + 0.45,
                    w: 1.2,
                    h: 2.7,
                    arch: 1,
                    d: 0.55,
                    mx: 1,
                    my: 3,
                    pane: "#22272a",
                    bar: "#151718",
                  })),
                )
              : [],
          skip: (x, z, k) => e.side === "N" && e.z > 171.5 && k === 1,
        }),
        [
          {
            axis: "z",
            c: 229.2,
            w: 2.8,
            p0: 172.1,
            p1: 185.4,
            h: 3.3,
            col: CB,
          },
        ],
      );
      {
        const f = frame(233.5, 172.12, "N");
        for (const m of D) {
          for (const [r, c, w] of [
            [2.05, "#c9b591", 0.07],
            [1.8, "#b9a37d", 0.1],
            [1.62, "#d5c4a2", 0.06],
          ]) {
            const n = 10,
              p = (i, q, h) => {
                const a = (Math.PI * i) / n;
                return f.at(
                  m + Math.cos(a) * q,
                  gb + 2.35 + Math.sin(a) * q * 0.98,
                  h,
                );
              };
            for (let i = 0; i < n; i++) {
              quad(
                p(i, r, w),
                p(i + 1, r, w),
                p(i + 1, r - 0.2, w),
                p(i, r - 0.2, w),
                c,
                f.n,
              );
              quad(
                p(i, r, 0),
                p(i + 1, r, 0),
                p(i + 1, r, w),
                p(i, r, w),
                c,
                [0, 1, 0],
              );
            }
            for (const s of [-1, 1])
              slab(
                f,
                m + (s > 0 ? r - 0.2 : -r),
                m + (s > 0 ? r : 0.2 - r),
                gb,
                gb + 2.35,
                0,
                w,
                c,
              );
          }
          const q = f.at(m, gb + 3.5, 0.02);
          lathe(
            q,
            [q[0], q[1], q[2] - 1],
            [
              [0.3, 0],
              [0.3, 0.06],
              [0.17, 0.07],
            ],
            8,
            "#b9a37d",
            { cap: true },
          );
          slab(f, m - 1.75, m + 1.75, gb - 0.6, gb + 0.45, 0, 1.1, "#c9bda6");
          slab(f, m - 2.1, m + 2.1, gb - 0.6, gb + 0.22, 0, 1.5, "#c9bda6");
          const a = f.at(m - 1.75, 0, 0),
            b = f.at(m + 1.75, 0, 1.1);
          H.solid(rect(b[0], b[2], a[0], a[2]), gb - 1, gb + 0.45);
        }
      }
      court(rect(212.8, 156.8, 233.4, 172));
      tree(221.4, 163.4, "broad", 0.95);
      H.table(217.4, 161, 0);
      H.table(228.6, 161.2, "#31506b");
      tree(231.8, 158.4, "olive", 0.7);
      lamps.push({ x: 223, y: gb + 3, z: 170 });
      flat(rect(227.4, 185.4, 231, 199), "#c8b79c");
      pots(BL, [
        [207.3, 161],
        [207.4, 182],
        [219, 179],
        [226.5, 179.4],
        [239, 172.5],
        [192, 172],
      ]);
    }
    const m = new THREE.Mesh(K.geometry(), material);
    m.name = pair[0].name;
    group.add(m);
    solids.push(...H.solids);
  }
  const at = (x, z, yaw) => ({ x, y: y(x, z), z, yaw }),
    PI = Math.PI;
  group.userData = {
    trees,
    solids,
    lamps,
    paint,
    keep,
    spots: {
      fleming: at(172.4, 107.4, PI),
      ricketts: at(205.6, 107.4, PI),
      dabney: at(128.8, 163, -PI / 2),
      blacker: at(229.2, 193, 0),
    },
  };
  return group;
}
