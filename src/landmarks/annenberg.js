// Walter and Leonore Annenberg Center for Information Science and Technology (Frederick Fisher and Partners, 2009).
// Three storeys of olive-leaf green and clear glass. The upper two overhang the ground floor on the north-east half and
// end in a see-through lounge at the corner; a dark steel stair climbs each short side.
// Plan, levels and panel rhythm follow the architect's published plans and Benny Chan's elevations (ArchDaily).
// s runs left to right as seen from outside, d outward from the glass plane, y up from the ground floor F.
import { rng } from "../geom.js";

const X0 = 78.5,
  X1 = 132.9,
  X2 = 135.8,
  Z0 = -232.3,
  Z1 = -204.1,
  ZB = -224.4; // the box, and the lounge that juts east to X2
const L2 = 4.4,
  L3 = 8.72,
  TOP = 13.6,
  DECK = 12.95,
  SOFF = 3.72; // levels above F
const N = 0.9,
  W = 2.66; // narrow and wide panels
const REC = -230.4,
  DOOR = -229,
  XE = 110,
  XD = 129.6,
  SA = -206.6; // recess lines: north wall, corner doors, west end; south alcoves
const FRAME = "#2a2a2c",
  STEEL = "#2e2c2d",
  PLATE = "#292728",
  GREY = "#b3b5b3",
  CONC = "#cdc8bd";
const GREENS = [
  "#93c8ab",
  "#74aa96",
  "#93c8ab",
  "#4a8884",
  "#84bd9f",
  "#378f5a",
  "#629f90",
  "#a3cfb6",
  "#437c74",
  "#93c8ab",
];
export const FONT = {
  // strokes on a 4 x 6 grid
  A: "0026 2640 1232",
  B: "0006 0636 3643 4333 0343 4340 4000",
  C: "4536 3616 1605 0501 0110 1030 3041",
  D: "0006 0626 2644 4442 4220 2000",
  E: "0006 0646 0333 0040",
  F: "0006 0646 0333",
  G: "4536 3616 1605 0501 0110 1030 3042 4222",
  H: "0006 4046 0343",
  I: "0006",
  L: "0006 0040",
  M: "0006 0623 2346 4640",
  N: "0006 0640 4046",
  O: "1030 3041 4145 4536 3616 1605 0501 0110",
  R: "0006 0636 3645 4534 3403 2340",
  S: "4536 3616 1605 0504 0442 4241 4130 3010 1001",
  T: "2026 0646",
  W: "0610 1024 2430 3046",
  Y: "2023 2306 2346",
};

export default function build({
  THREE,
  building,
  heightAt,
  paint,
  mergeGeometries,
  material,
}) {
  const F =
      Math.max(
        ...[
          [112, REC],
          [120, REC],
          [131, DOOR],
        ].map((p) => heightAt(...p)),
      ) + 0.02,
    r = rng(2009),
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = [],
    No = [],
    Co = [],
    Gl = [],
    cache = {},
    lin = (h) => (cache[h] ||= new THREE.Color(h)),
    mix = (a, b, t) => lin(a).clone().lerp(lin(b), t),
    pick = (a) => a[(r() * a.length) | 0];
  const solids = [],
    trees = [],
    lamps = [],
    ground = [],
    extra = [];

  // ---- raw quads, in the same attribute layout paint() makes. Corners run counter-clockwise seen from the front.
  const tri = (a, b, c, n, ca, cb, cc, g) => {
    for (const [p, q] of [
      [a, ca],
      [b, cb],
      [c, cc],
    ]) {
      P.push(p.x, p.y, p.z);
      No.push(n.x, n.y, n.z);
      Co.push(q.r, q.g, q.b);
      Gl.push(g);
    }
  };
  const quad = (a, b, c, d, n, lo, hi = lo, g = 0) => {
    tri(a, b, c, n, lo, lo, hi, g);
    tri(a, c, d, n, lo, hi, hi, g);
  };
  const e1 = V(),
    e2 = V();
  function hexa(q, hex, g = 0, skip = "") {
    // eight corners: 0-3 one end, 4-7 the other end in the same order
    const c = V();
    q.forEach((p) => c.addScaledVector(p, 1 / 8));
    const col = typeof hex === "string" ? lin(hex) : hex;
    [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ].forEach((f, i) => {
      if (skip.includes(i)) return;
      let [a, b, d, e] = f.map((k) => q[k]);
      const n = e1
        .subVectors(d, a)
        .cross(e2.subVectors(e, b))
        .normalize()
        .clone();
      if (n.dot(e2.subVectors(a, c)) < 0) {
        n.negate();
        [b, e] = [e, b];
      }
      quad(a, b, d, e, n, col, col, g);
    });
  }
  const box = (x0, x1, y0, y1, z0, z1, hex, g, skip) =>
    hexa(
      [
        V(x0, y0, z0),
        V(x1, y0, z0),
        V(x1, y1, z0),
        V(x0, y1, z0),
        V(x0, y0, z1),
        V(x1, y0, z1),
        V(x1, y1, z1),
        V(x0, y1, z1),
      ],
      hex,
      g,
      skip,
    );
  const rod = (a, b, w, hex, g) => {
    const d = V().subVectors(b, a).normalize(),
      s = (Math.abs(d.y) > 0.99 ? V(1, 0, 0) : V(d.z, 0, -d.x))
        .normalize()
        .multiplyScalar(w / 2),
      t = V()
        .crossVectors(d, s)
        .normalize()
        .multiplyScalar(w / 2),
      o = (p) => [
        p.clone().sub(s).sub(t),
        p.clone().add(s).sub(t),
        p.clone().add(s).add(t),
        p.clone().sub(s).add(t),
      ];
    hexa([...o(a), ...o(b)], hex, g, "01");
  };

  // ---- one straight stretch of wall
  function wall(x, z, nx, nz) {
    const ux = nz,
      uz = -nx,
      n = V(nx, 0, nz),
      at = (s, y, d) => V(x + ux * s + nx * d, F + y, z + uz * s + nz * d);
    const w = {
      at,
      n,
      rect(s0, s1, y0, y1, d, lo, hi = lo, g = 0) {
        quad(
          at(s0, y0, d),
          at(s1, y0, d),
          at(s1, y1, d),
          at(s0, y1, d),
          n,
          typeof lo === "string" ? lin(lo) : lo,
          typeof hi === "string" ? lin(hi) : hi,
          g,
        );
      },
      bar(s0, s1, y0, y1, d0 = -0.12, d1 = 0.05, hex = FRAME) {
        hexa(
          [
            at(s0, y0, d0),
            at(s1, y0, d0),
            at(s1, y1, d0),
            at(s0, y1, d0),
            at(s0, y0, d1),
            at(s1, y0, d1),
            at(s1, y1, d1),
            at(s0, y1, d1),
          ],
          hex,
          0,
          s1 - s0 > y1 - y0 ? "035" : "024",
        );
      },
      mull(s, y0, y1, t = 0.07) {
        w.bar(s - t / 2, s + t / 2, y0, y1);
      },
      // a pane set back in its frame: sky in the top of the glass, trees in the foot; some have blinds, about 40 % are lit at night
      pane(s0, s1, y0, y1, lit = r() < 0.42 ? 0.55 + r() * 0.4 : 0) {
        const k = y0 / TOP,
          j = 0.88 + r() * 0.24,
          h = y1 - y0,
          lo = mix("#263b39", "#33505a", k).multiplyScalar(j),
          mid = mix("#33504f", "#46707f", k).multiplyScalar(j),
          hi = mix("#54808c", "#86b2cb", k).multiplyScalar(j),
          ym = y0 + h * (0.3 + r() * 0.2);
        w.rect(s0, s1, y0, ym, -0.1, lo, mid, lit);
        w.rect(s0, s1, ym, y1, -0.1, mid, hi, lit);
        if (h > 1.5 && s1 - s0 > 1 && r() < 0.3) {
          const e = y1 - h * (0.25 + r() * 0.35);
          for (let y = y1; y > e; y -= 0.16)
            w.rect(s0, s1, y - 0.1, y, -0.06, "#7f959a", "#8ea4a8", lit * 0.6);
        } else if (h > 1.5 && s1 - s0 > 1 && r() < 0.4) {
          const t = 0.25 + r() * 0.5,
            u = h * 0.42,
            a = s0 + 0.1 + r() * Math.max(0.1, s1 - s0 - t - u - 0.2);
          if (a + t + u < s1)
            quad(
              w.at(a, y0, -0.06),
              w.at(a + t, y0, -0.06),
              w.at(a + t + u, y1, -0.06),
              w.at(a + u, y1, -0.06),
              n,
              mid.clone().lerp(lin("#b8d2da"), 0.03),
              hi.clone().lerp(lin("#d5e6ea"), 0.13),
              lit,
            );
        } // sky sliding across the glass
      },
      slats(s0, s1, y0, y1, lo, hi, line, pitch = 0.25) {
        w.rect(s0, s1, y0, y1, 0, lo, hi);
        const m = Math.floor((y1 - y0 - 0.1) / pitch);
        for (let i = 0; i < m; i++) {
          const y = y0 + (y1 - y0 - m * pitch) / 2 + i * pitch + 0.07;
          w.rect(s0, s1, y, y + 0.09, 0.03, line);
        }
      },
      green(s0, s1, y0, y1, hex, g = 0) {
        w.rect(
          s0,
          s1,
          y0,
          y1,
          0,
          mix(hex, "#2f5a50", 0.2),
          mix(hex, "#cfe6e6", 0.16),
          g,
        );
      },
      // wide bay: pleated-metal spandrel over a window with one narrow opening light
      wide(s0, s1, lv, dark) {
        const [y0, y1, h] =
            lv === 3
              ? [L3, TOP, 2.2]
              : lv === 2
                ? [L2, L3, 2.2]
                : [0, w.h1, 2.35],
          vent = s1 - s0 > 1.6 ? (lv === 2 ? s1 - 0.46 : s0 + 0.46) : 0,
          m = y0 + h;
        if (lv === 1)
          w.slats(
            s0,
            s1,
            m,
            y1,
            dark ? "#36464b" : "#4b636d",
            dark ? "#405359" : "#5d7987",
            dark ? "#4c6067" : "#708c98",
            0.25,
          );
        else
          w.slats(
            s0,
            s1,
            m,
            y1,
            mix("#587a8b", "#668ba2", lv - 2),
            mix("#6d91a3", "#83abc3", lv - 2),
            "#8fb0c0",
            0.22,
          );
        const on = r() < 0.42 ? 0.55 + r() * 0.4 : 0;
        if (vent) {
          const [a, b] =
            lv === 2
              ? [
                  [s0, vent],
                  [vent, s1],
                ]
              : [
                  [vent, s1],
                  [s0, vent],
                ];
          w.pane(...a, y0, m, on);
          w.pane(...b, y0, m, on);
          w.mull(vent, y0, m, 0.06);
        } else w.pane(s0, s1, y0, m, on);
        w.bar(s0, s1, m - 0.035, m + 0.035);
        w.bar(s0, s1, y0, y0 + 0.06);
      },
      h1: L2,
      // a run of bays: 'N' and 'W' alternating from s0; the last one takes what is left
      run(s0, s1, lv, first, dark) {
        for (let s = s0, t = first; s < s1 - 0.15; t = t === "N" ? "W" : "N") {
          let e = s + (t === "N" ? N : W);
          if (s1 - e < 0.55) e = s1;
          w.mull(
            s,
            lv === 3 ? L3 : lv === 2 ? L2 : 0,
            lv === 3 ? TOP : lv === 2 ? L3 : w.h1,
          );
          if (t === "N") {
            const c = pick(GREENS);
            w.green(
              s,
              e,
              lv === 3 ? L3 : lv === 2 ? L2 : 0,
              lv === 3 ? TOP : lv === 2 ? L3 : w.h1,
              lv === 1
                ? "#" + mix(c, "#3f6a58", dark ? 0.5 : 0.28).getHexString()
                : c,
            );
          } else w.wide(s, e, lv, dark);
          s = e;
        }
      },
      // double glass doors with side lights, all in a dark frame. s0..s1 is the whole glazed opening
      doors(s0, s1, h, d0, dw = 1.9, lit = 0.85) {
        const d1 = d0 + dw,
          t = 2.35;
        w.rect(s0, s1, 0, h * 0.5, -0.14, "#4b5450", "#6c746a", lit * 0.75);
        w.rect(s0, s1, h * 0.5, h, -0.14, "#6c746a", "#8a9a98", lit * 0.75);
        for (const s of [s0, d0 - 0.06, d1 + 0.06, s1]) w.mull(s, 0, h, 0.09);
        w.bar(s0, s1, t, t + 0.09);
        w.bar(s0, s1, h - 0.08, h);
        w.bar(s0, s1, 0, 0.05);
        for (const s of [d0, d0 + dw / 2]) {
          const e = s + dw / 2;
          w.bar(s, s + 0.1, 0.02, t, -0.1, 0.02);
          w.bar(e - 0.1, e, 0.02, t, -0.1, 0.02);
          w.bar(s + 0.1, e - 0.1, 0.02, 0.26, -0.1, 0.02);
          w.bar(s + 0.1, e - 0.1, 0.98, 1.05, -0.1, 0.02);
          w.bar(s + 0.1, e - 0.1, t - 0.1, t, -0.1, 0.02);
        }
        for (const k of [-0.13, 0.07])
          w.bar(
            d0 + dw / 2 + k,
            d0 + dw / 2 + k + 0.06,
            0.85,
            1.25,
            0.02,
            0.09,
            "#9a9a96",
          );
      },
      skin(s0, s1, caps = true) {
        w.bar(s0, s1, L3 - 0.05, L3 + 0.05, -0.02, 0.07);
        if (caps) w.bar(s0, s1, TOP - 0.09, TOP, -0.02, 0.08);
        w.bar(s0, s1, L2 - 0.12, L2 + 0.03, -0.1, 0.1);
      },
    };
    return w;
  }

  // ---- north: lounge glazing at the corner (left as you face it), then fourteen bays
  const north = wall(X2, Z0, 0, -1),
    LN = X2 - X0,
    Gz = X2 - 127.6;
  north.skin(0, LN);
  north.mull(0.03, L2, TOP, 0.1);
  north.mull(LN - 0.03, 0, TOP, 0.1);
  north.run(Gz, LN, 3, "N");
  north.run(Gz - N, LN, 2, "N");
  north.run(X2 - XE, LN, 1, "W");
  // ---- west: the stair climbs across it
  const west = wall(X0, Z0, -1, 0),
    LW = Z1 - Z0;
  west.skin(0, LW);
  west.mull(0.03, 0, TOP, 0.1);
  west.mull(LW - 0.03, L2, TOP, 0.1);
  west.run(0.06, LW, 3, "N");
  west.run(0, 3.2, 2, "W");
  west.run(8.9, LW, 2, "W");
  west.run(0.06, SA - Z0, 1, "N", true);
  for (const [a, b] of [
    [3.2, 5.2],
    [5.2, 6.3],
    [6.3, 8],
    [8, 8.9],
  ]) {
    west.mull(a, L2, L3);
    west.pane(a, b, L2, L2 + 3.1);
    west.pane(a, b, L2 + 3.1, L3, 0);
    west.bar(a, b, L2 + 3.06, L2 + 3.13);
  } // a studio, glass from floor to ceiling
  // ---- south: no overhang, two notches
  const south = wall(X0, Z1, 0, 1),
    LS = X1 - X0,
    S0 = 2.8,
    S1 = 33.5,
    S2 = 36.9;
  south.skin(0, LS);
  south.mull(0.03, L2, TOP, 0.1);
  south.mull(LS - 0.03, 0, TOP, 0.1);
  south.run(0.06, LS, 3, "W");
  south.run(0.06, LS, 2, "N");
  south.run(S0, S1, 1, "N");
  south.run(S2, LS, 1, "W");
  for (const s of [S0, S1, S2]) south.mull(s, 0, L2, 0.1);
  // ---- east: ground floor runs in under the lounge
  const east = wall(X1, Z1, 1, 0),
    LE = Z1 - ZB;
  east.skin(0, LE);
  east.mull(0.03, 0, TOP, 0.1);
  east.run(0.06, LE, 3, "N");
  east.run(0.06, LE, 2, "W");
  east.run(0.06, Z1 - DOOR, 1, "N");
  // ---- the recessed north wall and the two entrances behind the columns
  const rec = wall(XD, REC, 0, -1);
  rec.h1 = SOFF;
  rec.run(0, XD - 114.6, 1, "N", true);
  rec.doors(XD - 114.6, XD - XE, SOFF, XD - 114.6 + 1.25);
  const corner = wall(X1, DOOR, 0, -1);
  corner.doors(0, X1 - XD, SOFF, 0.75);
  wall(XD, DOOR, 1, 0).green(0, DOOR - REC, 0, SOFF, "#7f9a8a");
  wall(X1, DOOR, 1, 0).rect(-0.02, 0.02, 0, SOFF, 0, FRAME);
  const ew = wall(XE, REC, 1, 0);
  ew.green(0, REC - Z0, 0, SOFF, "#6f8f80");
  ew.mull(REC - Z0 - 0.03, 0, SOFF, 0.1);
  // south alcoves: the through-corridor door and the corner door under the stair foot
  const s1 = wall(X0 + S1, SA, 0, 1);
  s1.doors(0, S2 - S1, L2 - 0.1, 0.75);
  wall(X0 + S1, Z1, 1, 0).rect(0, Z1 - SA, 0, L2, 0, "#6f8a7c");
  wall(X0 + S2, SA, -1, 0).rect(0, Z1 - SA, 0, L2, 0, "#87a08f");
  const s0 = wall(X0, SA, 0, 1);
  s0.doors(0, S0, L2 - 0.1, 0.5);
  wall(X0 + S0, SA, -1, 0).green(0, Z1 - SA, 0, L2, "#7d9c8c");
  box(X0 + 0.1, X0 + 0.4, F - 1, F + L2 - 0.4, Z1 - 0.42, Z1 - 0.12, GREY);
  box(
    X0 + 0.05,
    X0 + S0,
    F + L2 - 0.5,
    F + L2 - 0.1,
    Z1 - 0.4,
    Z1 - 0.14,
    GREY,
  );
  for (const [a, b] of [
    [X0, X0 + S0],
    [X0 + S1, X0 + S2],
  ])
    box(a, b, F + L2 - 0.1, F + L2 - 0.02, SA, Z1, "#8c8479");

  const PL = "#8f8b82",
    foot = [
      [X0, Z0, XE, Z0 + 0.3],
      [XE, REC, XD, REC + 0.3],
      [X1 - 0.3, DOOR, X1, Z1],
      [X0 + S2, Z1 - 0.3, X1, Z1],
      [X0 + S0, Z1 - 0.3, X0 + S1, Z1],
      [X0, Z0, X0 + 0.3, SA],
    ];
  for (const [a, b, c, d] of foot) box(a, c, F - 1.2, F + 0.02, b, d, PL);

  // ---- overhang: bronze soffit, steel edge beam with the name on it, grey columns
  box(
    XE,
    X2 - 0.12,
    F + SOFF,
    F + SOFF + 0.06,
    Z0 + 0.12,
    REC + 0.02,
    "#7a6450",
    0.1,
  );
  box(
    XD,
    X2 - 0.12,
    F + SOFF,
    F + SOFF + 0.06,
    REC,
    DOOR + 0.02,
    "#7a6450",
    0.1,
  );
  box(X1, X2 - 0.05, F + 4.2, F + 4.27, DOOR, ZB, "#8d8576");
  for (let x = XE + 1.2; x < X2 - 0.4; x += 1.5)
    box(
      x,
      x + 0.03,
      F + SOFF - 0.015,
      F + SOFF,
      Z0 + 0.3,
      x > XD ? DOOR : REC,
      "#4a3c31",
      0,
      "13",
    );
  for (const [x, z] of [
    [111.6, -231.3],
    [116, -231.3],
    [120.5, -231.3],
    [125, -231.3],
    [129.8, -231.2],
    [132.4, -230.2],
    [134.4, -230.6],
  ])
    box(
      x - 0.1,
      x + 0.1,
      F + SOFF - 0.05,
      F + SOFF,
      z - 0.1,
      z + 0.1,
      "#ffe9c4",
      1,
    );
  const BEAM = "#a9a59c",
    yb = F + SOFF - 0.02;
  box(XE, X2 - 0.1, yb, F + L2 - 0.12, Z0 + 0.1, Z0 + 0.22, BEAM);
  box(X2 - 0.22, X2 - 0.1, yb, F + L2 - 0.12, Z0 + 0.1, DOOR, BEAM);
  box(X1, X2 - 0.1, F + 3.95, F + 4.25, ZB - 0.25, ZB - 0.1, BEAM);
  box(XE, X2 - 0.06, yb - 0.06, yb, Z0 + 0.02, Z0 + 0.3, BEAM);
  for (const x of [114.6, 123.5, 132.4]) {
    box(x - 0.16, x + 0.16, F - 0.6, yb, Z0 + 0.5, Z0 + 0.55, GREY);
    box(x - 0.16, x + 0.16, F - 0.6, yb, Z0 + 0.83, Z0 + 0.88, GREY);
    box(x - 0.03, x + 0.03, F - 0.6, yb, Z0 + 0.55, Z0 + 0.83, "#a3a29b");
    solids.push({
      rings: [
        [
          [x - 0.17, Z0 + 0.5],
          [x + 0.17, Z0 + 0.5],
          [x + 0.17, Z0 + 0.88],
          [x - 0.17, Z0 + 0.88],
        ],
      ],
      base: F - 1,
      top: F + SOFF,
    });
  }
  {
    // the name, in strokes, reading east to west along the beam
    const text =
        "WALTER AND LEONORE ANNENBERG CENTER FOR INFORMATION SCIENCE AND TECHNOLOGY",
      h = 0.36,
      y0 = SOFF + 0.09,
      ink = lin("#2e2a28"),
      u = h / 6,
      b = wall(X2, Z0 + 0.1, 0, -1);
    let s = 0.55;
    const wide = (c) =>
        c === " "
          ? 0.2
          : c === "I"
            ? 0.16
            : c === "M" || c === "W"
              ? 0.4
              : 0.325,
      sum = [...text].reduce((a, c) => a + wide(c), 0),
      k = (X2 - XE - 0.95) / sum;
    for (const c of text) {
      const cw = wide(c) * k * 0.72,
        gx = cw / 4;
      for (const q of (FONT[c] || "").split(" ")) {
        if (!q) continue;
        const [x0, a, x1, e] = [...q].map(Number),
          ax = s + x0 * gx + (c === "I" ? 0.04 : 0),
          ay = y0 + a * u,
          bx = s + x1 * gx + (c === "I" ? 0.04 : 0),
          by = y0 + e * u,
          L = Math.hypot(bx - ax, by - ay) || 1,
          t = 0.043,
          ox = (-(by - ay) / L) * t,
          oy = ((bx - ax) / L) * t,
          ex = ((bx - ax) / L) * t * 0.7,
          ey = ((by - ay) / L) * t * 0.7;
        quad(
          b.at(ax - ex - ox, ay - ey - oy, 0.05),
          b.at(bx + ex - ox, by + ey - oy, 0.05),
          b.at(bx + ex + ox, by + ey + oy, 0.05),
          b.at(ax - ex + ox, ay - ey + oy, 0.05),
          b.n,
          ink,
          ink,
          -1,
        );
      }
      s += wide(c) * k;
    }
  }

  // ---- the corner lounge: real mullions, no opaque glass, and a room behind them
  // per column: [left edge, right edge, cells from the floor: [top, kind]]; kind c clear, g green, s slatted, b reflecting
  function lounge(w, y0, cols) {
    for (const [a, b, cells] of cols) {
      let y = y0;
      for (const [t, kind, hex] of cells) {
        const e = y0 + t;
        if (kind === "g") w.green(a, b, y, e, hex, 0.04);
        else if (kind === "s")
          w.slats(a, b, y, e, "#668ba2", "#83abc3", "#8fb0c0", 0.22);
        else if (kind === "b") w.pane(a, b, y, e, 0.3);
        w.bar(a, b, e - 0.03, e + 0.03);
        y = e;
      }
      w.mull(a, y0, y0 + cells.at(-1)[0]);
    }
  }
  const H2 = L3 - L2,
    H3 = TOP - L3,
    M = "#a9c4b2",
    G2 = "#8fae9e";
  lounge(north, L3, [
    [
      0,
      0.84,
      [
        [2.5, "c"],
        [H3, "g", M],
      ],
    ],
    [
      0.84,
      1.33,
      [
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
    [
      1.33,
      2.74,
      [
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
    [
      2.74,
      3.6,
      [
        [2.35, "g", G2],
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
    [
      3.6,
      4.95,
      [
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
    [
      4.95,
      5.85,
      [
        [1.2, "c"],
        [3.6, "c"],
        [H3, "g", G2],
      ],
    ],
    [
      5.85,
      Gz,
      [
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
  ]);
  lounge(north, L2, [
    [
      0,
      1.33,
      [
        [3.55, "c"],
        [H2, "c"],
      ],
    ],
    [
      1.33,
      2.74,
      [
        [0.8, "c"],
        [3.55, "c"],
        [H2, "c"],
      ],
    ],
    [
      2.74,
      3.6,
      [
        [2.2, "c"],
        [H2, "g", M],
      ],
    ],
    [3.6, 4.1, [[H2, "c"]]],
    [
      4.1,
      5.85,
      [
        [3.55, "c"],
        [H2, "c"],
      ],
    ],
    [5.85, 6.35, [[H2, "c"]]],
    [
      6.35,
      Gz - N,
      [
        [2.2, "c"],
        [H2, "b"],
      ],
    ],
  ]);
  const eb = wall(X2, ZB, 1, 0),
    LB = ZB - Z0;
  eb.skin(0, LB);
  eb.mull(0.04, L2, TOP, 0.1);
  eb.mull(LB - 0.03, L2, TOP, 0.1);
  lounge(eb, L3, [
    [
      0,
      0.9,
      [
        [3.2, "c"],
        [H3, "s"],
      ],
    ],
    [
      0.9,
      2.2,
      [
        [1.4, "c"],
        [3.6, "c"],
        [H3, "g", G2],
      ],
    ],
    [2.2, 3, [[H3, "g", "#b5cfb0"]]],
    [
      3,
      3.45,
      [
        [2.6, "c"],
        [H3, "c"],
      ],
    ],
    [
      3.45,
      4.4,
      [
        [3.2, "c"],
        [H3, "g", M],
      ],
    ],
    [4.4, 4.9, [[H3, "c"]]],
    [
      4.9,
      6.7,
      [
        [2.3, "c"],
        [3.6, "c"],
        [H3, "s"],
      ],
    ],
    [
      6.7,
      LB,
      [
        [3.4, "c"],
        [H3, "g", G2],
      ],
    ],
  ]);
  lounge(eb, L2, [
    [
      0,
      1.2,
      [
        [1.6, "c"],
        [H2, "g", M],
      ],
    ],
    [1.2, 2.2, [[H2, "c"]]],
    [
      2.2,
      2.7,
      [
        [2.9, "c"],
        [H2, "c"],
      ],
    ],
    [
      2.7,
      3.9,
      [
        [3.4, "c"],
        [H2, "c"],
      ],
    ],
    [3.9, 4.9, [[H2, "g", "#c2d86a"]]],
    [
      4.9,
      5.4,
      [
        [2.9, "c"],
        [H2, "c"],
      ],
    ],
    [
      5.4,
      6.7,
      [
        [1, "c"],
        [H2, "c"],
      ],
    ],
    [6.7, LB, [[H2, "c"]]],
  ]);
  const sb = wall(X1, ZB, 0, 1),
    LJ = X2 - X1;
  sb.skin(0, LJ);
  sb.mull(0.04, L2, TOP, 0.09);
  lounge(sb, L3, [
    [
      0,
      1.35,
      [
        [3.5, "c"],
        [H3, "s"],
      ],
    ],
    [
      1.35,
      1.8,
      [
        [3.5, "c"],
        [H3, "s"],
      ],
    ],
    [1.8, LJ, [[H3, "g", "#bcd8b4"]]],
  ]);
  lounge(sb, L2, [
    [
      0,
      0.45,
      [
        [3.6, "c"],
        [H2, "c"],
      ],
    ],
    [
      0.45,
      1.6,
      [
        [0.9, "c"],
        [3.6, "c"],
        [H2, "c"],
      ],
    ],
    [
      1.6,
      LJ,
      [
        [0.9, "c"],
        [H2, "c"],
      ],
    ],
  ]);
  {
    // the room: cream walls, bamboo ceilings, a mezzanine, a spiral stair
    const x0 = 127.6,
      x1 = X2 - 0.14,
      z0 = Z0 + 0.14,
      z1 = -224.75,
      f = F + L2 + 0.02,
      m = F + L3,
      WOOD = "#a98255",
      CREAM = "#d9d2c3";
    box(x0, x1, f - 0.2, f, z0, ZB - 0.12, "#8f8d80");
    box(x0 - 0.15, x0, f, F + DECK, z0, z1, CREAM, 0.34);
    box(x0, X1 + 0.1, f, F + DECK, z1, z1 + 0.15, CREAM, 0.34);
    box(x0, x1, F + DECK - 0.5, F + DECK - 0.4, z0, ZB - 0.12, "#b5ad99", 0.22);
    box(x0, 133, m - 0.3, m, -229.9, z1, WOOD, 0.42);
    box(x0, 133.04, m - 0.42, m + 0.03, -230, -229.85, GREY, 0.1);
    box(132.98, 133.1, m - 0.42, m + 0.03, -230, z1, GREY, 0.1);
    for (let x = x0 + 0.3; x < 132.9; x += 0.34)
      box(x, x + 0.05, m - 0.315, m - 0.3, -229.8, z1, "#6e5236", 0, "13");
    box(x0, 132.4, F + 11.9, F + 12.05, -229.6, z1, WOOD, 0.42);
    for (let x = x0 + 0.3; x < 132.3; x += 0.34)
      box(x, x + 0.05, F + 11.885, F + 11.9, -229.5, z1, "#6e5236", 0, "13");
    for (const y of [0.5, 1]) {
      rod(V(x0, m + y, -229.95), V(133.05, m + y, -229.95), 0.05, "#b7b5ac");
      rod(V(133.05, m + y, -229.95), V(133.05, m + y, -228.2), 0.05, "#b7b5ac");
    }
    for (let x = x0 + 0.9; x < 133.2; x += 1.08)
      rod(V(x, m, -229.95), V(x, m + 1, -229.95), 0.05, "#b7b5ac");
    box(132.22, 132.58, f, F + DECK - 0.4, -231.85, -231.5, "#cfcdc5", 0.08);
    box(x0, x1, m - 0.42, m - 0.05, -231.8, -231.56, GREY, 0.06);
    box(132.28, 132.52, m - 0.42, m - 0.05, -231.6, -229.9, GREY, 0.06);
    for (const [a, b] of [
      [128.8, -227],
      [131, -227],
      [128.8, -228.8],
      [131, -228.8],
    ])
      for (const y of [m - 0.32, F + 11.88])
        box(a, a + 1.3, y - 0.03, y, b, b + 0.14, "#fff0cf", 1);
    const cx = 134.35,
      cz = -226.9,
      R = 0.95;
    rod(V(cx, f, cz), V(cx, m + 1, cz), 0.12, "#c9c7bf");
    for (let i = 0, n = 17; i < n; i++) {
      const a = -0.4 - (i / n) * 5.6,
        y = f + ((m - f) * (i + 1)) / n,
        q = (t, k, o) =>
          V(cx + Math.cos(a + t) * k, y + o, cz + Math.sin(a + t) * k);
      hexa(
        [
          q(0, 0.06, -0.04),
          q(0, R, -0.04),
          q(0, R, 0),
          q(0, 0.06, 0),
          q(-0.36, 0.06, -0.04),
          q(-0.36, R, -0.04),
          q(-0.36, R, 0),
          q(-0.36, 0.06, 0),
        ],
        "#b98a5c",
        0.12,
      );
      rod(q(0, R, 0), q(0, R, 0.95), 0.03, "#d5d2c8");
      if (i < n - 1) {
        const b = a - 5.6 / n,
          y2 = y + (m - f) / n;
        rod(
          q(0, R, 0.95),
          V(cx + Math.cos(b) * R, y2 + 0.95, cz + Math.sin(b) * R),
          0.05,
          "#c79560",
        );
      }
    }
    box(129.4, 131.4, f + 0.7, f + 0.76, -229.9, -229.1, WOOD);
    for (const z of [-230.5, -228.6])
      box(129.4, 131.4, f + 0.42, f + 0.47, z, z + 0.36, WOOD);
    for (const x of [129.7, 131])
      box(x, x + 0.08, f, f + 0.7, -230.4, -228.4, "#3b3836");
    for (const [x, z, c] of [
      [129, -227.6, "#c9432c"],
      [131.2, -226.6, "#c8c2b4"],
      [130.6, -228.5, "#c8c2b4"],
    ])
      for (const y of [m]) {
        box(x - 0.4, x + 0.4, y + 0.3, y + 0.5, z - 0.35, z + 0.35, c);
        box(x - 0.42, x + 0.42, y + 0.45, y + 1, z + 0.28, z + 0.42, c);
      }
  }

  // ---- roof: white membrane, skylight over the atrium, plant room (aerial photo)
  const RF = F + DECK,
    WHITE = "#e4dfd3";
  box(X0 + 0.12, X1 - 0.12, RF - 0.2, RF, Z0 + 0.12, Z1 - 0.12, WHITE, 0, "01");
  box(X1 - 0.12, X2 - 0.12, RF - 0.2, RF, Z0 + 0.12, ZB - 0.12, WHITE);
  const lip = [
    [X0, Z0, X2, Z0 + 0.22],
    [X0, Z1 - 0.22, X1, Z1],
    [X0, Z0 + 0.22, X0 + 0.22, Z1 - 0.22],
    [X1 - 0.22, ZB, X1, Z1 - 0.22],
    [X2 - 0.22, Z0 + 0.22, X2, ZB],
    [X1, ZB - 0.22, X2 - 0.22, ZB],
  ];
  for (const [a, b, c, d] of lip) {
    box(a + 0.02, c - 0.02, RF - 0.35, F + TOP, b + 0.02, d - 0.02, "#8f8d86");
    solids.push({
      rings: [
        [
          [a, b],
          [c, b],
          [c, d],
          [a, d],
        ],
      ],
      base: RF - 0.1,
      top: F + TOP,
    });
  }
  box(101.7, 113.4, RF, RF + 0.45, -216.6, -213.9, "#d9d4c8");
  for (let i = 0; i < 4; i++)
    box(
      101.9 + i * 2.87,
      104.6 + i * 2.87,
      RF + 0.45,
      RF + 0.52,
      -216.4,
      -214.1,
      "#7c98a3",
      0.8,
    );
  box(121.4, 128.8, RF, RF + 2.3, -225.6, -213.5, "#cfc9bb");
  for (let i = 0; i < 9; i++)
    box(
      121.35,
      128.85,
      RF + 0.25 + i * 0.22,
      RF + 0.33 + i * 0.22,
      -225.65,
      -213.45,
      "#b9b3a5",
      0,
      "23",
    );
  box(97, 99.4, RF, RF + 1.1, -210.5, -208.6, "#c4beb0");
  box(84, 85.6, RF, RF + 0.9, -226, -224.4, "#c4beb0");
  for (const [a, b, c, d, h] of [
    [101.7, -216.6, 113.4, -213.9, 0.5],
    [121.4, -225.6, 128.8, -213.5, 2.3],
  ])
    solids.push({
      rings: [
        [
          [a, b],
          [c, b],
          [c, d],
          [a, d],
        ],
      ],
      base: RF - 0.1,
      top: RF + h,
    });

  // ---- the two outside stairs. t runs along the climb; xi is the wall side, xo the open side
  const HALF = 3.3,
    REST = 1.2,
    RISE = 12,
    LAND = 3.2;
  function stair(xi, xo, zs, dir) {
    const Z = (t) => zs + dir * t,
      out = Math.sign(xo - xi),
      a = Math.min(xi, xo),
      b = Math.max(xi, xo),
      legs = [];
    let t = 0;
    for (const [y0, y1] of [
      [0, L2],
      [L2, L3],
    ]) {
      const h = (y1 - y0) / 2;
      legs.push(
        [t, t + HALF, y0, y0 + h],
        [t + HALF, t + HALF + REST, y0 + h, y0 + h],
        [t + HALF + REST, t + 2 * HALF + REST, y0 + h, y1],
        [t + 2 * HALF + REST, t + 2 * HALF + REST + LAND, y1, y1],
      );
      t += 2 * HALF + REST + LAND;
    }
    const solid = (t0, t1, x0, x1, base, top) => {
      const z0 = Math.min(Z(t0), Z(t1)),
        z1 = Math.max(Z(t0), Z(t1));
      solids.push({
        rings: [
          [
            [x0, z0],
            [x1, z0],
            [x1, z1],
            [x0, z1],
          ],
        ],
        base: F + base,
        top: F + top,
      });
    };
    const strip = (t0, t1, lo0, lo1, hi0, hi1, x0, x1, hex) =>
      hexa(
        [
          V(x0, F + lo0, Z(t0)),
          V(x0, F + lo1, Z(t1)),
          V(x0, F + hi1, Z(t1)),
          V(x0, F + hi0, Z(t0)),
          V(x1, F + lo0, Z(t0)),
          V(x1, F + lo1, Z(t1)),
          V(x1, F + hi1, Z(t1)),
          V(x1, F + hi0, Z(t0)),
        ],
        hex,
      );
    const xp = xo - out * 0.07,
      p0 = Math.min(xp, xo),
      p1 = Math.max(xp, xo),
      up = V(0, 1, 0),
      back = V(0, 0, -dir);
    for (const [t0, t1, y0, y1] of legs) {
      const flat = y0 === y1,
        g = t0 === 0;
      const ia = out > 0 ? a : p1,
        ib = out > 0 ? p0 : b;
      if (flat) {
        box(
          ia,
          ib,
          F + y0 - 0.2,
          F + y0,
          Math.min(Z(t0), Z(t1)),
          Math.max(Z(t0), Z(t1)),
          "#a39f96",
        );
        solid(t0, t1, a, b, y0 - 0.3, y0);
      } else {
        const h = (y1 - y0) / RISE,
          w = (t1 - t0) / RISE;
        for (let i = 0; i < RISE; i++) {
          const y = F + y0 + h * (i + 1),
            z = Z(t0 + w * i),
            z2 = Z(t0 + w * (i + 1)),
            [l, m] = dir > 0 ? [ib, ia] : [ia, ib];
          quad(
            V(l, y - h, z),
            V(m, y - h, z),
            V(m, y, z),
            V(l, y, z),
            back,
            lin("#4d4541"),
          );
          quad(
            V(l, y, z),
            V(m, y, z),
            V(m, y, z2),
            V(l, y, z2),
            up,
            lin("#a39f96"),
          );
        }
        strip(
          t0,
          t1,
          y0 - 0.28,
          y1 - 0.28,
          y0 - 0.04,
          y1 - 0.04,
          a + 0.04,
          b - 0.04,
          STEEL,
        );
        for (let i = 0; i < RISE; i += 2)
          solid(
            t0 + w * i,
            t0 + w * (i + 2),
            a,
            b,
            Math.max(-1, y0 + h * i - 0.25),
            y0 + h * (i + 2),
          );
      }
      // outer side: a folded steel plate, cut with a few slots; wall side: pickets and a rail
      const lo = g ? -0.9 : y0 - 0.42;
      strip(
        t0 + (flat ? 0.03 : 0),
        t1 - (flat ? 0.03 : 0),
        lo,
        y1 - 0.42,
        y0 + 1.1,
        y1 + 1.1,
        p0,
        p1,
        flat ? PLATE : STEEL,
      );
      if (flat)
        for (let i = 0; i < (t1 - t0 > 2 ? 5 : 1); i++) {
          const q = t0 + 0.2 + i * 0.58 + r() * 0.15,
            l = 0.18 + r() * 0.25,
            y = F + y0 + 0.42 + (i % 3) * 0.2;
          box(
            p0 - 0.02,
            p1 + 0.02,
            y,
            y + 0.05,
            Math.min(Z(q), Z(q + l)),
            Math.max(Z(q), Z(q + l)),
            "#8a9a9c",
          );
        }
      const n = flat ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const q0 = t0 + ((t1 - t0) * i) / n,
          q1 = t0 + ((t1 - t0) * (i + 1)) / n,
          ya = y0 + ((y1 - y0) * i) / n,
          yb2 = y0 + ((y1 - y0) * (i + 1)) / n;
        solid(q0, q1, p0, p1, Math.max(-1, ya - 0.4), yb2 + 1.08);
      }
      const xr = xi + out * 0.06,
        door = flat && t1 - t0 > 2;
      if (!door) {
        rod(V(xr, F + y0 + 1, Z(t0)), V(xr, F + y1 + 1, Z(t1)), 0.06, STEEL);
        for (
          let q = t0 + 0.15, m = Math.round((t1 - t0) / 0.3);
          q < t1;
          q += (t1 - t0) / m
        ) {
          const y = F + y0 + ((y1 - y0) * (q - t0)) / (t1 - t0);
          rod(V(xr, y, Z(q)), V(xr, y + 1, Z(q)), 0.03, STEEL);
        }
      }
    }
    const e = legs.at(-1),
      zE = Z(e[1]);
    box(
      a,
      b,
      F + L3 - 0.42,
      F + L3 + 1.1,
      Math.min(zE, zE - dir * 0.07),
      Math.max(zE, zE - dir * 0.07),
      PLATE,
    );
    solid(e[1] - 0.08, e[1], a, b, L3 - 0.4, L3 + 1.08);
    // the door at each landing, a small bridge over the gap to the wall
    const w = xi < 100 ? west : east;
    for (const l of [legs[3], legs[7]]) {
      const zm = Z((l[0] + l[1]) / 2),
        s = xi < 100 ? zm - Z0 : Z1 - zm,
        y = l[2],
        x = xi < 100 ? X0 : X1;
      box(
        Math.min(xi, x),
        Math.max(xi, x),
        F + y - 0.2,
        F + y,
        zm - 1.4,
        zm + 1.4,
        "#a39f96",
      );
      w.rect(s - 1.05, s + 1.05, y, y + 3, 0.075, "#2f3b3c", "#48585a");
      w.bar(s - 1.1, s - 1, y, y + 3, 0, 0.14);
      w.bar(s + 1, s + 1.1, y, y + 3, 0, 0.14);
      w.bar(s - 1.1, s + 1.1, y + 2.95, y + 3.05, 0, 0.14);
      w.bar(s - 1, s + 1, y + 2.3, y + 2.38, 0, 0.13);
      w.bar(s + 0.3, s + 0.38, y, y + 2.3, 0, 0.13);
      w.rect(
        s - 0.96,
        s + 0.3,
        y + 0.12,
        y + 2.26,
        0.1,
        "#44534f",
        "#6f878a",
        0.75,
      );
      w.bar(s + 0.16, s + 0.2, y + 0.85, y + 1.2, 0.1, 0.18, "#9a9a96");
    }
    for (const q of [HALF + 0.6, HALF * 2 + REST + 1.6])
      if (xi < 100)
        box(
          xo + 0.25,
          xo + 0.41,
          F - 1,
          F + (q < 5 ? L2 / 2 : L2) - 0.2,
          Z(q) - 0.08,
          Z(q) + 0.08,
          STEEL,
        ); // posts under the landings
  }
  stair(X0 - 0.5, X0 - 2.55, SA, -1);
  stair(X1 + 0.42, X1 + 2.4, DOOR - 0.2, 1);

  // ---- ground: concrete aprons at the doors, decomposed granite court, beds, the brick of Moore Walk
  const rect = (a, b, c, d) => [
      [a, b],
      [c, b],
      [c, d],
      [a, d],
    ],
    slab = (a, b, c, d, top = F) => {
      box(a, c, top - 1.2, top, b, d, CONC);
      solids.push({ rings: [rect(a, b, c, d)], base: top - 1.2, top });
    };
  slab(XD - 0.3, Z0 - 0.9, X2 + 0.6, DOOR + 0.02);
  slab(X1 - 0.02, DOOR, X2 + 0.2, DOOR + 0.9);
  slab(XE, Z0 - 0.9, 115.2, REC + 0.02);
  slab(X0 - 3, SA - 0.1, X0 + S0, Z1 + 0.9);
  slab(X0 + S1 - 0.1, SA, X0 + S2 + 0.1, Z1 + 0.7);
  slab(X0 + S1 - 0.1, Z1 + 0.7, X0 + S2 + 0.1, Z1 + 1.15, F - 0.2);
  slab(X0 - 3, Z1 + 0.9, X0 + S0, Z1 + 1.3, F - 0.18);
  const pave = (ring, color, o = {}) =>
      ground.push({ rings: [ring], color, ...o }),
    DG = "#c2aa86",
    BED = "#705f4c",
    WALK = "#d3cec2",
    BRICK = "#9d7468",
    bare = { mask: "#00f" };
  pave(rect(72.8, -245.8, 139.5, Z0 + 2), DG, { under: true, ...bare });
  pave(rect(72.7, Z0, X0, -199), "#b09a78", { under: true, ...bare });
  pave(rect(X0, Z1, 134, -201.7), BED, { under: true, ...bare });
  pave(rect(X0, -201.7, 134, -199.6), DG, { under: true, ...bare });
  pave(rect(X1, ZB - 4, 138.6, -203), BED, { under: true, ...bare });
  pave(rect(64, -253.4, 182, -245.8), BRICK);
  for (const x of [72, 88.5, 105, 121.5, 138, 154.5, 171])
    pave(rect(x, -253.4, x + 1.2, -245.8), "#b99a8c");
  pave(rect(64, -253.4, 182, -252.9), "#c9b9a4");
  pave(rect(64, -246.3, 182, -245.8), "#c9b9a4");
  pave(rect(110.6, -245.8, 114.4, Z0 - 0.8), WALK);
  pave(rect(100, -235.7, 137.4, Z0 - 0.9), WALK); // walk along the front
  for (const [x, z, w, d] of [
    [145.6, -245.8, 3.4, 2.2],
    [143.6, -243.8, 3.4, 2.2],
    [141.6, -241.8, 3.4, 2.2],
    [139.6, -239.8, 3.4, 2.2],
    [137.6, -237.8, 3.4, 2.4],
  ])
    pave(rect(x - w, z, x, z + d), WALK); // offset slabs out to the corner of the lawn
  for (const b of [
    rect(79, -234.9, 99.4, Z0),
    rect(115.3, Z0 - 0.9, 129.2, REC),
    rect(116, -239.4, 128.6, -236.6),
    rect(83, -243.6, 92, -240),
    rect(96.6, -243.6, 107, -240),
    rect(131, -243.6, 136, -240.6),
  ])
    pave(b, BED, bare);
  pave(rect(X1 + 2.8, DOOR + 0.9, 139.4, -203.6), BED, bare);
  pave(rect(X0 + S1 - 0.1, Z1 + 1, X0 + S2 + 0.1, -199), WALK);

  const Y = (x, z) => heightAt(x, z) - 0.03;
  // a clump of fine blades, one triangle each, dark at the foot
  function tuft(x, z, h, lo, hi, n = 16, spread = 0.6, wide = 0.032) {
    const y = Y(x, z),
      up = V(0, 1, 0),
      a0 = r() * 6,
      cl = lin(lo),
      ch = lin(hi);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.39996,
        f = Math.sqrt((i + 0.5) / n),
        k = h * (1.1 - f * 0.45) * (0.85 + r() * 0.3),
        o = h * spread * f,
        c = Math.cos(a),
        s = Math.sin(a),
        b = 0.1 * f,
        t = a + 1.2 + r(),
        px = Math.cos(t) * wide,
        pz = Math.sin(t) * wide;
      tri(
        V(x + c * b - px, y, z + s * b - pz),
        V(x + c * b + px, y, z + s * b + pz),
        V(x + c * o, y + k, z + s * o),
        up,
        cl,
        cl,
        ch,
        0,
      );
    }
  }
  const fescue = (x, z, k = 1) =>
      tuft(
        x,
        z,
        (0.85 + r() * 0.4) * k,
        "#5f7440",
        r() < 0.35 ? "#cdb47c" : "#a3b268",
        18,
      ),
    flax = (x, z) =>
      tuft(x, z, 0.75 + r() * 0.25, "#4a3533", "#80494a", 11, 0.55, 0.05),
    low = (x, z) =>
      tuft(x, z, 0.34 + r() * 0.15, "#4f6a3c", "#86a05a", 9, 0.9, 0.035);
  for (let x = 80; x < 99; x += 1.45)
    (r() < 0.3 ? flax : fescue)(x + r() * 0.5, -233.6 - r() * 0.8, 0.9);
  for (let x = 116.2; x < 129; x += 1.5) {
    low(x, -231.3 + r() * 0.4);
    low(x + 0.6, -232.3 + r() * 0.3);
  }
  for (const [a, b, c, d, n] of [
    [116.4, -239.1, 128.2, -237, 20],
    [83.4, -243.2, 91.6, -240.4, 15],
    [97, -243.2, 106.6, -240.4, 16],
    [131.2, -243.2, 135.8, -241, 9],
    [X2 + 0.9, -226, 139, -204.4, 28],
    [73.2, -230, 75.4, -209, 18],
    [80, Z1 + 0.6, 111, -202.2, 14],
    [116, Z1 + 0.6, 132, -202.2, 8],
  ])
    for (let i = 0; i < n; i++) {
      const x = a + (c - a) * ((i + r()) / n),
        z = b + (d - b) * r(),
        q =
          c - a < 5
            ? [a + (c - a) * r(), b + ((d - b) * (i + r())) / n]
            : [x, z];
      (r() < 0.3 ? flax : fescue)(...q);
    }

  // folding bistro sets in the court
  for (const [x, z] of [
    [94.2, -238.4],
    [103.6, -237.9],
    [108.2, -241.6],
    [118.4, -242.3],
    [124.2, -242.8],
    [129.7, -238.6],
  ]) {
    const y = Y(x, z) + 0.03,
      M1 = "#4a525c",
      a0 = r() * 6;
    extra.push(
      paint(
        new THREE.CylinderGeometry(0.4, 0.4, 0.03, 12).translate(
          x,
          y + 0.73,
          z,
        ),
        "#5a636d",
      ),
    );
    for (const s of [-1, 1])
      rod(
        V(x - 0.28 * s, y, z - 0.2),
        V(x + 0.28 * s, y + 0.72, z + 0.2),
        0.035,
        M1,
      );
    for (let i = 0; i < 3; i++) {
      const a = a0 + i * 2.09 + r() * 0.3,
        c = Math.cos(a),
        s = Math.sin(a),
        q = (u, v, h) => V(x + c * u - s * v, y + h, z + s * u + c * v),
        slat = (u0, u1, h0, h1) =>
          hexa(
            [
              q(u0, -0.2, h0),
              q(u1, -0.2, h0),
              q(u1, -0.2, h1),
              q(u0, -0.2, h1),
              q(u0, 0.2, h0),
              q(u1, 0.2, h0),
              q(u1, 0.2, h1),
              q(u0, 0.2, h1),
            ],
            M1,
          );
      slat(0.62, 0.98, 0.44, 0.47);
      slat(1.02, 1.05, 0.66, 0.86);
      for (const v of [-0.19, 0.19]) {
        rod(q(0.6, v, 0), q(1.04, v, 0.86), 0.03, M1);
        rod(q(0.98, v, 0), q(0.66, v, 0.45), 0.03, M1);
      }
    }
    solids.push({
      rings: [rect(x - 0.35, z - 0.35, x + 0.35, z + 0.35)],
      base: y - 0.1,
      top: y + 0.74,
    });
  }
  // low concrete kerbs that step the court, walk lamps, bollards
  for (const [a, b, c, d] of [
    [92.6, -243.7, 96, -243.2],
    [115.4, -240, 115.9, -236.6],
    [129, -243.6, 129.5, -240.4],
  ]) {
    const y = Y((a + c) / 2, (b + d) / 2);
    box(a, c, y - 0.4, y + 0.36, b, d, CONC);
    solids.push({ rings: [rect(a, b, c, d)], base: y - 0.4, top: y + 0.36 });
  }
  for (const [x, z] of [
    [80.6, -244.9],
    [100.2, -244.9],
    [119.9, -244.9],
    [151.5, -243.4],
    [98, -198.6],
    [124, -202.9],
  ]) {
    const y = Y(x, z);
    rod(V(x, y - 0.2, z), V(x, y + 3.5, z), 0.12, "#332f2d");
    extra.push(
      paint(
        new THREE.CylinderGeometry(0.17, 0.2, 0.25, 8).translate(
          x,
          y + 0.12,
          z,
        ),
        "#332f2d",
      ),
      paint(
        new THREE.CylinderGeometry(0.34, 0.12, 0.28, 10, 1, true).translate(
          x,
          y + 3.62,
          z,
        ),
        "#f4ead2",
        { glow: 1 },
      ),
      paint(
        new THREE.CylinderGeometry(0.34, 0.36, 0.2, 10).translate(
          x,
          y + 3.86,
          z,
        ),
        "#332f2d",
      ),
    );
    lamps.push({ x, y: y + 3.4, z });
    solids.push({
      rings: [rect(x - 0.1, z - 0.1, x + 0.1, z + 0.1)],
      base: y - 0.2,
      top: y + 3.9,
    });
  }
  for (const z of [-227, -223.5, -220, -216.5]) {
    const y = Y(72.95, z);
    extra.push(
      paint(
        new THREE.CylinderGeometry(0.09, 0.09, 1, 8).translate(
          72.95,
          y + 0.5,
          z,
        ),
        "#332f2d",
      ),
    );
  }
  lamps.push(
    { x: 131.5, y: F + SOFF, z: -231 },
    { x: 112.4, y: F + SOFF, z: -231.6 },
    { x: 113.8, y: F + 3, z: Z1 + 0.5 },
    { x: 80, y: F + 3, z: Z1 + 0.4 },
  );

  // ---- trees: palo verdes in the court, sycamores on the east lawn, an airy row on the south and west
  for (const [x, z, kind, s] of [
    [85.4, -241.8, "olive", 0.8],
    [98.8, -242, "olive", 0.86],
    [105.4, -241.2, "olive", 0.74],
    [118.8, -238.2, "olive", 0.78],
    [126.8, -238, "olive", 0.7],
    [133.6, -242.2, "olive", 0.66],
    [76.2, -240.6, "olive", 0.9],
    [140.9, -221.5, "broad", 0.7],
    [141.6, -212.6, "broad", 0.78],
    [148, -229.5, "broad", 1.12],
    [150, -214, "oak", 0.9],
    [74.1, -224.5, "olive", 0.66],
    [74.1, -216.8, "olive", 0.62],
    [74, -209.8, "olive", 0.66],
    [84.5, -201.4, "olive", 0.78],
    [92, -201, "olive", 0.72],
    [99.8, -201.4, "olive", 0.8],
    [106.6, -201.2, "olive", 0.7],
    [121, -202.4, "olive", 0.62],
    [131.6, -200.4, "broad", 0.68],
  ])
    trees.push({ x, z, kind, s });

  const quads = new THREE.BufferGeometry();
  for (const [k, a, n] of [
    ["position", P, 3],
    ["normal", No, 3],
    ["color", Co, 3],
    ["aGlow", Gl, 1],
  ])
    quads.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  const mesh = new THREE.Mesh(mergeGeometries([quads, ...extra]), material),
    group = new THREE.Group();
  group.add(mesh);

  // ---- what you can walk into: the ground floor is cut back under the overhang and at both south doors; what hangs above is solid from the soffit up
  building.rings = [
    [
      [X0, Z0],
      [XE, Z0],
      [XE, REC],
      [XD, REC],
      [XD, DOOR],
      [X1, DOOR],
      [X1, Z1],
      [X0 + S2, Z1],
      [X0 + S2, SA],
      [X0 + S1, SA],
      [X0 + S1, Z1],
      [X0 + S0, Z1],
      [X0 + S0, SA],
      [X0, SA],
    ],
  ];
  building.box = [X0, Z0, X1, Z1];
  building.base = F;
  building.top = RF;
  building.h = DECK;
  for (const [ring, y] of [
    [
      [
        [XE, Z0],
        [X2, Z0],
        [X2, DOOR],
        [XD, DOOR],
        [XD, REC],
        [XE, REC],
      ],
      SOFF,
    ],
    [rect(X1, DOOR, X2, ZB), 4.2],
    [rect(X0, SA, X0 + S0, Z1), L2 - 0.1],
    [rect(X0 + S1, SA, X0 + S2, Z1), L2 - 0.1],
  ])
    solids.push({ rings: [ring], base: F + y, top: RF });

  const spot = (x, z, tx, tz) => ({
    x,
    y: heightAt(x, z),
    z,
    yaw: Math.atan2(-(tx - x), -(tz - z)),
  });
  group.userData = {
    trees,
    solids,
    lamps,
    paint: ground,
    keep: [[rect(72.6, -246.5, 146.5, -198)]],
    spots: {
      annenberg: spot(144.6, -243.6, 131.5, -229.5),
      alleyStart: { ...spot(108, -194.6, 108, 0), yaw: Math.PI },
    },
  };
  return group;
}
