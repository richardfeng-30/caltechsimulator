// caltech-hall.js: Caltech Hall (Millikan Library, 1966): a white concrete frame, dark stone east and west faces, a
// concave granite slab climbing past the roof on each, vaulted arcades north and south, and the board room standing in
// the Caltech Pond. From photos: Wikimedia Commons (2010, 2022, 1967, 1968, 1974) and Thomas Guignard (2019).
// The roof deck (D) is where the pumpkins are thrown from, so its west strip is kept clear; the real roof is busier.

const WHITE = "#ebe8df",
  RIB = "#e3dfd5",
  SHADE = "#d6d1c6",
  GRAN = ["#9fa1a0", "#9c9e9d", "#a2a4a3", "#9a9c9b"];
const STONE = {
  "-1": ["#5b6167", "#575d63", "#5f656b", "#545a60"],
  1: ["#4c6079", "#485b73", "#50647e", "#45576e"],
}; // polished: the east side mirrors the sky
const PANE = ["#34404a", "#3d4a54", "#2f3a43", "#465460"],
  STEEL = "#c8d0d4",
  LEAF = ["#5d7a3c", "#6b8a45", "#54703a"];

export default function build(ctx) {
  const {
    THREE,
    building,
    heightAt,
    paint,
    mergeGeometries,
    material,
    water,
    body,
    spray,
  } = ctx;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(rnd() * a.length)];

  // ---- a soup of flat faces, grouped by colour and glow, painted and merged at the end
  const soup = new Map(),
    parts = [];
  const face = (hex, pts, glow = 0) => {
    const k = hex + glow;
    let s = soup.get(k);
    if (!s) soup.set(k, (s = { hex, glow, p: [] }));
    for (let i = 1; i + 1 < pts.length; i++)
      s.p.push(...pts[0], ...pts[i], ...pts[i + 1]);
  };
  const box = (
    x0,
    x1,
    y0,
    y1,
    z0,
    z1,
    hex,
    { under, glow = 0, top = hex } = {},
  ) => {
    face(
      hex,
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      glow,
    );
    face(
      hex,
      [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
      ],
      glow,
    );
    face(
      hex,
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      glow,
    );
    face(
      hex,
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
      glow,
    );
    face(
      top,
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      glow,
    );
    if (under)
      face(
        hex,
        [
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ],
        glow,
      );
  };
  const add = (g, hex, o) => {
    const q = paint(g, hex, o);
    parts.push(q);
    return q;
  };
  const tube = (a, b, r, hex, n = 5) => {
    const A = new THREE.Vector3(...a),
      d = new THREE.Vector3(...b).sub(A),
      L = d.length();
    add(
      new THREE.CylinderGeometry(r, r, L, n, 1, true)
        .translate(0, L / 2, 0)
        .applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            d.normalize(),
          ),
        )
        .translate(...a),
      hex,
    );
  };
  const bush = (x, y, z, r, h, hex) =>
    ctx.leafy.puff(x, y + h * 0.35, z, r * 0.95, h * 0.85, hex);
  const solids = [],
    lamps = [],
    rect = (x0, x1, z0, z1) => [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    solid = (ring, base, top) => solids.push({ rings: [ring], base, top });

  // ---- levels and plan
  const X0 = -116.7,
    X1 = -93.1,
    Z0 = 91.4,
    Z1 = 113.5,
    W = X1 - X0,
    L = Z1 - Z0,
    AR = 4; // AR: arcade depth
  const F = 2.45,
    Y1 = F + 5.6,
    TOP = building.base + 43.9,
    D = TOP - 0.44,
    YT = TOP - 0.6,
    FH = (YT - Y1) / 8;
  const slabs = [
      { x: X0, s: -1, a: 97.8 - Z0, b: 106.9 - Z0, p: 4.5, sag: 1.0, n: 8 },
      { x: X1, s: 1, a: 98.8 - Z0, b: 106.5 - Z0, p: 2.6, sag: 0.7, n: 7 },
    ],
    ST = D + 2.35;

  // ---- north and south: three bays of five windows, eight floors, over segmental arches
  const EP = 1.1,
    IP = 0.7,
    BW = (W - 2 * EP - 2 * IP) / 3,
    P = BW / 5,
    bays = [0, 1, 2].map((i) => EP + i * (BW + IP));
  for (const at of [
    (u, v, d) => [X0 + u, v, Z1 + d],
    (u, v, d) => [X1 - u, v, Z0 - d],
  ]) {
    const bar = (u0, u1, v0, v1, d0, d1, hex, cap) => {
      face(hex, [
        at(u0, v0, d1),
        at(u1, v0, d1),
        at(u1, v1, d1),
        at(u0, v1, d1),
      ]);
      face(hex, [
        at(u1, v0, d1),
        at(u1, v0, d0),
        at(u1, v1, d0),
        at(u1, v1, d1),
      ]);
      face(hex, [
        at(u0, v0, d0),
        at(u0, v0, d1),
        at(u0, v1, d1),
        at(u0, v1, d0),
      ]);
      if (cap)
        face(hex, [
          at(u0, v0, d1),
          at(u0, v0, d0),
          at(u1, v0, d0),
          at(u1, v0, d1),
        ]);
    };
    for (const [u, w] of [
      [0, EP],
      [EP + BW, IP],
      [EP + 2 * BW + IP, IP],
      [W - EP, EP],
    ]) {
      bar(u, u + w, F - 0.1, Y1, -1.1, 0, WHITE);
      face(WHITE, [
        at(u + w, F - 0.1, -1.1),
        at(u, F - 0.1, -1.1),
        at(u, Y1, -1.1),
        at(u + w, Y1, -1.1),
      ]);
      bar(u, u + w, Y1, YT, -0.6, 0, WHITE);
    }
    bar(0, W, YT, TOP, -0.5, 0, WHITE, true);
    bays.forEach((u0, bay) => {
      // the arch and the arcade behind it
      const spring = F + 3.05,
        rise = 0.95,
        N = 10,
        curve = (t) =>
          spring +
          rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2 * 0.96)) -
          rise * 0.2;
      for (let i = 0; i < N; i++) {
        const a = u0 + (BW * i) / N,
          b = u0 + (BW * (i + 1)) / N,
          va = curve(i / N),
          vb = curve((i + 1) / N);
        face(WHITE, [at(a, va, 0), at(b, vb, 0), at(b, Y1, 0), at(a, Y1, 0)]);
        face(SHADE, [
          at(a, va, -1.1),
          at(b, vb, -1.1),
          at(b, vb, 0),
          at(a, va, 0),
        ]);
        face(SHADE, [
          at(b, vb, -1.1),
          at(a, va, -1.1),
          at(a, F + 4.4, -1.1),
          at(b, F + 4.4, -1.1),
        ]);
      }
      face(RIB, [
        at(u0, Y1, -0.3),
        at(u0 + BW, Y1, -0.3),
        at(u0 + BW, Y1, 0),
        at(u0, Y1, 0),
      ]);
      const glazed = bay === 1 ? 6 : 5,
        gw = BW / glazed,
        back = -AR + 0.03; // lobby glass in bronze frames, a pair of doors in the middle bay
      for (let i = 0; i < glazed; i++) {
        const a = u0 + gw * i,
          door = bay === 1 && (i === 2 || i === 3),
          hex = pick(["#5a5347", "#4d4a44", "#635a49"]);
        face(
          hex,
          [
            at(a + 0.06, F + (door ? 0.08 : 0.42), back),
            at(a + gw - 0.06, F + (door ? 0.08 : 0.42), back),
            at(a + gw - 0.06, F + 2.75, back),
            at(a + 0.06, F + 2.75, back),
          ],
          0.75,
        );
        face(
          hex,
          [
            at(a + 0.06, F + 2.87, back),
            at(a + gw - 0.06, F + 2.87, back),
            at(a + gw - 0.06, F + 4.1, back),
            at(a + 0.06, F + 4.1, back),
          ],
          0.6,
        );
        if (door)
          bar(
            i === 2 ? a + gw - 0.22 : a + 0.14,
            i === 2 ? a + gw - 0.14 : a + 0.22,
            F + 0.7,
            F + 1.9,
            back,
            back + 0.12,
            "#b58d4f",
          );
      }
      for (const q of [1.6, 5]) {
        const c = at(u0 + q, F + 4.36, -2.5);
        box(
          c[0] - 0.22,
          c[0] + 0.22,
          c[1] - 0.08,
          c[1],
          c[2] - 0.22,
          c[2] + 0.22,
          "#ffe6b8",
          { glow: 1, under: true },
        );
      }
      // ribs, spandrels, and the splayed, round-cornered windows
      for (let i = 1; i < 5; i++)
        bar(u0 + i * P - 0.13, u0 + i * P + 0.13, Y1, YT, -0.3, -0.07, RIB);
      const r0 = (k) => Y1 + k * FH + 0.72,
        r1 = (k) => Y1 + k * FH + (k === 7 ? 4.15 : 3.75);
      for (let k = 0; k <= 8; k++)
        face(RIB, [
          at(u0, k ? r1(k - 1) : Y1, -0.3),
          at(u0 + BW, k ? r1(k - 1) : Y1, -0.3),
          at(u0 + BW, k < 8 ? r0(k) : YT, -0.3),
          at(u0, k < 8 ? r0(k) : YT, -0.3),
        ]);
      for (let k = 0; k < 8; k++)
        for (let i = 0; i < 5; i++) {
          const a = u0 + i * P,
            b = a + P,
            v0 = r0(k),
            v1 = r1(k),
            o0 = a + 0.22,
            o1 = b - 0.22,
            w0 = v0 + 0.42,
            w1 = v1 - 0.28,
            c = 0.2,
            d = -0.8;
          const A = at(a, v0, -0.3),
            B = at(b, v0, -0.3),
            C = at(b, v1, -0.3),
            E = at(a, v1, -0.3),
            o = [
              [o0 + c, w0],
              [o1 - c, w0],
              [o1, w0 + c],
              [o1, w1 - c],
              [o1 - c, w1],
              [o0 + c, w1],
              [o0, w1 - c],
              [o0, w0 + c],
            ].map((q) => at(q[0], q[1], d));
          face(WHITE, [A, B, o[1], o[0]]);
          face(RIB, [B, o[2], o[1]]);
          face(RIB, [B, C, o[3], o[2]]);
          face(SHADE, [C, o[4], o[3]]);
          face(SHADE, [C, E, o[5], o[4]]);
          face(SHADE, [E, o[6], o[5]]);
          face(RIB, [E, A, o[7], o[6]]);
          face(RIB, [A, o[0], o[7]]);
          face(pick(PANE), o, rnd() < 0.4 ? pick([0.5, 0.75, 1]) : 0);
        }
    });
    face("#e9e2d3", [
      at(0.2, F + 4.4, -AR),
      at(W - 0.2, F + 4.4, -AR),
      at(W - 0.2, F + 4.4, -1.1),
      at(0.2, F + 4.4, -1.1),
    ]); // arcade ceiling
    face("#8d8272", [
      at(0.2, F - 0.1, -AR),
      at(W - 0.2, F - 0.1, -AR),
      at(W - 0.2, F + 4.4, -AR),
      at(0.2, F + 4.4, -AR),
    ]);
  }

  // ---- east and west: white frame, a grid of dark polished stone, and the concave granite slab
  for (const S of slabs) {
    const at = (u, v, d) => [S.x + S.s * d, v, Z0 + u],
      q = (hex, u0, u1, v0, v1, d, g) =>
        face(
          hex,
          [at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d)],
          g,
        );
    const side = (hex, u, v0, v1, d0, d1) =>
        face(hex, [at(u, v0, d0), at(u, v0, d1), at(u, v1, d1), at(u, v1, d0)]),
      flat = (hex, u0, u1, v, d0, d1) =>
        face(hex, [at(u0, v, d0), at(u1, v, d0), at(u1, v, d1), at(u0, v, d1)]);
    for (const [u0, u1, inner] of [
      [0, EP, EP],
      [L - EP, L, L - EP],
    ]) {
      q(WHITE, u0, u1, F - 0.1, YT, 0);
      side(SHADE, inner, F - 0.1, YT, -1.1, 0);
    }
    q(WHITE, 0, L, YT, TOP, 0);
    flat(SHADE, EP, L - EP, YT, -0.5, 0);
    const soffit = F + 4.05;
    for (const [u0, u1, hall, strip] of [
      [EP, S.a, [EP, AR], S.s < 0],
      [S.b, L - EP, [L - AR, L - EP], S.s > 0],
    ]) {
      q(WHITE, u0, u1, soffit, Y1, -0.1);
      flat(SHADE, u0, u1, soffit, -1.1, -0.1);
      flat(WHITE, u0, u1, Y1, -0.45, -0.1);
      const g0 = hall[0] === EP ? AR - 0.04 : u0,
        g1 = hall[0] === EP ? u1 : L - AR + 0.04;
      q(STONE[S.s][3], g0, g1, F - 0.1, soffit, -0.16);
      side(
        STONE[S.s][1],
        hall[0] === EP ? AR - 0.04 : L - AR + 0.04,
        F - 0.1,
        soffit,
        -1.4,
        -0.16,
      );
      for (let i = 1; i < 3; i++)
        q(
          "#2c2f34",
          g0 + ((g1 - g0) * i) / 3 - 0.02,
          g0 + ((g1 - g0) * i) / 3 + 0.02,
          F,
          soffit,
          -0.13,
        );
      q("#2a3038", u0, u1, Y1, YT, -0.45); // the joints
      const nu = 5,
        nv = 29,
        du = (u1 - u0) / nu,
        dv = (YT - Y1) / nv;
      for (let i = 0; i < nu; i++) {
        const glass = strip ? (S.s < 0 ? i === nu - 1 : i === 0) : false;
        for (let k = 0; k < nv; k++)
          q(
            glass ? pick(["#26384a", "#2b3f53", "#22323f"]) : pick(STONE[S.s]),
            u0 + i * du + 0.025,
            u0 + (i + 1) * du - 0.025,
            Y1 + k * dv + 0.025,
            Y1 + (k + 1) * dv - 0.025,
            glass ? -0.44 : -0.4,
            glass && rnd() < 0.42 ? pick([0.5, 0.7, 0.9]) : 0,
          );
      }
    }
    const w = S.b - S.a,
      front = (t) => S.p - S.sag * (1 - (2 * t - 1) ** 2),
      rows = 30,
      dv = (ST - F + 0.1) / rows,
      U = (t) => S.a + w * t;
    for (let i = 0; i < S.n; i++) {
      const t0 = i / S.n,
        t1 = (i + 1) / S.n,
        d0 = front(t0),
        d1 = front(t1);
      for (let k = 0; k < rows; k++) {
        const v0 = F - 0.1 + k * dv,
          v1 = v0 + dv;
        face(pick(GRAN), [
          at(U(t0), v0, d0),
          at(U(t1), v0, d1),
          at(U(t1), v1, d1),
          at(U(t0), v1, d0),
        ]);
      }
      if (i && i % 2 === 0)
        face("#8f8a81", [
          at(U(t0) - 0.025, F, d0 + 0.02),
          at(U(t0) + 0.025, F, d0 + 0.02),
          at(U(t0) + 0.025, ST, d0 + 0.02),
          at(U(t0) - 0.025, ST, d0 + 0.02),
        ]);
      face("#cfcabf", [
        at(U(t0), ST, d0),
        at(U(t1), ST, d1),
        at(U(t1), ST, d1 - 1.1),
        at(U(t0), ST, d0 - 1.1),
      ]);
      face("#cfcabf", [
        at(U(t1), D, d1 - 1.1),
        at(U(t0), D, d0 - 1.1),
        at(U(t0), ST, d0 - 1.1),
        at(U(t1), ST, d1 - 1.1),
      ]);
    }
    for (const t of [0, 1]) {
      const u = U(t),
        o = t ? 0.03 : -0.03;
      side("#d5d0c5", u, F - 0.1, D, -0.45, S.p);
      side("#d5d0c5", u, D, ST, S.p - 1.1, S.p);
      for (let k = 0; k < 8; k++)
        for (let j = 0; j < 6; j++)
          for (const c of [0.42, 0.68])
            side(
              "#5f5d58",
              u + o,
              Y1 + k * FH + 0.9 + j * 0.42,
              Y1 + k * FH + 1.14 + j * 0.42,
              S.p * c,
              S.p * c + 0.24,
            );
    } // the vent grilles
    flat("#b6afa2", S.a, S.b, D, -0.45, S.p - S.sag - 0.1);
    const outer = [],
      inner = [];
    for (let i = 0; i <= 4; i++) {
      outer.push([S.x + S.s * front(i / 4), Z0 + U(i / 4)]);
      inner.unshift([S.x + S.s * (front(i / 4) - 1.1), Z0 + U(i / 4)]);
    }
    S.ring = outer;
    solid([...outer, ...inner], D - 3, ST);
  }
  {
    // CALTECH HALL in bronze, with four steel downlights over it, on the west slab
    const S = slabs[0],
      mid = (S.a + S.b) / 2,
      w = S.b - S.a,
      front = (u) => {
        const t = (u - S.a) / w;
        return S.p - S.sag * (1 - (2 * t - 1) ** 2);
      },
      h = 0.42,
      lw = 0.27,
      th = 0.085;
    const G = {
      C: [
        [0, 0, 0, 1],
        [0, 1, 1, 1],
        [0, 0, 1, 0],
      ],
      A: [
        [0, 0, 0.5, 1],
        [0.5, 1, 1, 0],
        [0.2, 0.35, 0.8, 0.35],
      ],
      L: [
        [0, 0, 0, 1],
        [0, 0, 1, 0],
      ],
      T: [
        [0.5, 0, 0.5, 1],
        [0, 1, 1, 1],
      ],
      E: [
        [0, 0, 0, 1],
        [0, 0, 1, 0],
        [0, 0.5, 0.8, 0.5],
        [0, 1, 1, 1],
      ],
      H: [
        [0, 0, 0, 1],
        [1, 0, 1, 1],
        [0, 0.5, 1, 0.5],
      ],
    };
    [..."CALTECH HALL"].forEach((ch, i) => {
      if (ch === " ") return;
      const u0 = mid + (i - 5.5) * 0.41 - lw / 2,
        d = front(u0) + 0.1,
        y0 = F + 3.6;
      for (const [x0, v0, x1, v1] of G[ch]) {
        const ax = u0 + x0 * lw,
          ay = y0 + v0 * h,
          bx = u0 + x1 * lw,
          by = y0 + v1 * h,
          l = Math.hypot(bx - ax, by - ay),
          nx = ((-(by - ay) / l) * th) / 2,
          ny = (((bx - ax) / l) * th) / 2,
          ex = (((bx - ax) / l) * th) / 2,
          ey = (((by - ay) / l) * th) / 2;
        face(
          "#6e4f24",
          [
            [ax - ex + nx, ay - ey + ny],
            [ax - ex - nx, ay - ey - ny],
            [bx + ex - nx, by + ey - ny],
            [bx + ex + nx, by + ey + ny],
          ].map((q) => [S.x - d, q[1], Z0 + q[0]]),
          0.18,
        );
      }
    });
    for (const o of [-3.6, -1.2, 1.2, 3.6]) {
      const u = mid + o,
        x = S.x - front(u) - 0.3,
        z = Z0 + u;
      add(
        new THREE.CylinderGeometry(0.16, 0.16, 1.05, 10).translate(
          x,
          F + 5.2,
          z,
        ),
        "#a7abac",
      );
      add(
        new THREE.CircleGeometry(0.14, 10)
          .rotateX(Math.PI / 2)
          .translate(x, F + 4.66, z),
        "#ffe2ad",
        { glow: 1 },
      );
      lamps.push({ x: x - 0.3, y: F + 4.6, z });
      [
        [4.6, 3.7, 0.34, 0.5, 0.34],
        [3.7, 2.5, 0.5, 0.66, 0.2],
        [2.5, 1.1, 0.66, 0.8, 0.1],
      ].forEach(([v1, v0, w1, w0, g]) =>
        face(
          GRAN[0],
          [
            [u - w0, v0],
            [u + w0, v0],
            [u + w1, v1],
            [u - w1, v1],
          ].map((q) => [S.x - front(q[0]) - 0.05, F + q[1], Z0 + q[0]]),
          g,
        ),
      );
    } // the light they throw down the stone
  }

  // ---- roof: a clear deck to the west, the lift house in the middle, cooling plant to the east
  face("#aaa69c", [
    [X0, D, Z1],
    [X1, D, Z1],
    [X1, D, Z0],
    [X0, D, Z0],
  ]);
  const I = 0.5;
  for (const [a, b, c, d] of [
    [X0, Z0, X1, Z0 + I],
    [X0, Z1 - I, X1, Z1],
    [X0, Z0, X0 + I, Z1],
    [X1 - I, Z0, X1, Z1],
  ]) {
    box(a, c, D - 0.02, TOP, b, d, WHITE);
    solid(rect(a, c, b, d), D - 2, TOP);
  }
  for (let i = 1; i < 5; i++)
    box(
      X0 + I,
      -111.2,
      D,
      D + 0.012,
      Z0 + i * 4.42 - 0.03,
      Z0 + i * 4.42 + 0.03,
      "#928e85",
    );
  const PH = [-110.4, -104.4, 98.8, 106.4],
    ph = D + 3.3;
  box(PH[0], PH[1], D, ph, PH[2], PH[3], "#d3ccbf");
  box(
    PH[0] - 0.25,
    PH[1] + 0.25,
    ph,
    ph + 0.28,
    PH[2] - 0.25,
    PH[3] + 0.25,
    "#8f9090",
    { under: true },
  );
  solid(rect(...PH), D - 1, ph + 0.28);
  box(PH[0] - 0.06, PH[0], D + 0.02, D + 2.25, 101.3, 102.5, "#6c5a45");
  box(PH[0] - 0.09, PH[0] - 0.05, D + 1.05, D + 1.15, 101.42, 101.6, "#c9a55b");
  box(PH[0] - 0.3, PH[0], D + 2.45, D + 2.6, 101.6, 102.2, "#ffe2ad", {
    glow: 1,
    under: true,
  });
  lamps.push({ x: PH[0] - 1, y: D + 2.4, z: 101.9 });
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      const x = -102.6 + i * 3.3,
        z = 96.2 + j * 3.2,
        h = 1.9 + (i ? 0.25 : 0);
      box(x, x + 2.8, D + 0.25, D + h, z, z + 2.6, "#dcd8cf", {
        top: "#c6c2b8",
      });
      box(
        x + 0.25,
        x + 2.55,
        D + 0.7,
        D + h - 0.35,
        z - 0.03,
        z + 2.63,
        "#8c8a84",
      );
      add(
        new THREE.CylinderGeometry(0.95, 0.95, 0.3, 12).translate(
          x + 1.4,
          D + h + 0.15,
          z + 1.3,
        ),
        "#8b8f90",
      );
    }
  solid(rect(-102.6, -96.5, 96.2, 108.4), D - 1, D + 2.2);
  for (const z of [95.5, 109.2])
    tube([-104, D + 0.35, z], [-95.8, D + 0.35, z], 0.13, "#9aa0a0", 6);
  for (const [x, z] of [
    [X0 + 0.9, Z0 + 0.9],
    [X0 + 0.9, Z1 - 0.9],
    [X1 - 0.9, Z0 + 0.9],
    [X1 - 0.9, Z1 - 0.9],
  ]) {
    tube([x, D, z], [x, D + 4.4, z], 0.035, "#e4e2dc", 4);
    tube([x - 0.9, D + 3.6, z], [x + 0.7, D + 4.3, z], 0.02, "#c9c8c3", 4);
    for (const k of [-0.6, 0, 0.5])
      tube(
        [x + k, D + 3.95 + k * 0.42, z - 0.35],
        [x + k, D + 3.95 + k * 0.42, z + 0.35],
        0.014,
        "#c9c8c3",
        3,
      );
  }

  // ---- the terrace it stands on, its steps, planters and hedge
  const TX = -124.5,
    TE = -92.4,
    TN = 90.7,
    TS = 114.2,
    PAVE = ["#d3c9b6", "#cdc2ae", "#d6cdbb"];
  box(TX + 0.12, TE - 0.12, 0.6, F - 0.02, TN + 0.12, TS - 0.12, "#bcb2a0");
  box(TX, TE, F - 0.2, F, TN, TS, "#d9d0be", { under: true });
  solid(rect(TX, TE, TN, TS), 0, F);
  for (let x = TX + 0.2, i = 0; x < TE - 1; x += 3.17, i++)
    for (let z = TN + 0.2, j = 0; z < TS - 1; z += 3.28, j++)
      if (x < X0 - 1 || z < Z0 + 2 || z > Z1 - 5)
        face(PAVE[(i * 2 + j) % 3], [
          [x, F + 0.012, z + 3.22],
          [x + 3.11, F + 0.012, z + 3.22],
          [x + 3.11, F + 0.012, z],
          [x, F + 0.012, z],
        ]);
  box(TE, -90.3, 0.6, F - 0.2, 94.9, 110.2, "#c9c2b4");
  box(TE, -90.0, F - 0.24, F, 94.75, 110.35, "#e2dccd", { under: true });
  solid(rect(TE, -90, 94.75, 110.35), 0, F);
  const stairs = (x, z, dx, dz, w) => {
    // from the terrace edge (x, z) down toward (dx, dz)
    let n = 1;
    while (
      n < 9 &&
      F - n * 0.15 > heightAt(x + dx * n * 0.36, z + dz * n * 0.36) + 0.05
    )
      n++;
    for (let i = 1; i < n; i++) {
      const a = (i - 1) * 0.36,
        b = i * 0.36 + 0.02,
        y = F - i * 0.15,
        r = dx
          ? [
              Math.min(x + dx * a, x + dx * b),
              Math.max(x + dx * a, x + dx * b),
              z - w / 2,
              z + w / 2,
            ]
          : [
              x - w / 2,
              x + w / 2,
              Math.min(z + dz * a, z + dz * b),
              Math.max(z + dz * a, z + dz * b),
            ];
      box(r[0], r[1], 0.6, y, r[2], r[3], "#cfc6b4", { top: "#ddd5c5" });
      solid(rect(...r), 0, y);
    }
    const e = (n - 1) * 0.36,
      yb = F - (n - 1) * 0.15;
    for (const s of [-1, 1]) {
      const ox = dx ? 0 : s * (w / 2 - 0.08),
        oz = dx ? s * (w / 2 - 0.08) : 0,
        A = [x - dx * 0.3 + ox, F + 0.92, z - dz * 0.3 + oz],
        B = [x + dx * e + ox, yb + 0.92, z + dz * e + oz];
      tube(A, B, 0.028, "#b9bcbc");
      tube([A[0], F, A[2]], A, 0.028, "#b9bcbc");
      tube([B[0], yb - 0.2, B[2]], B, 0.028, "#b9bcbc");
    }
  };
  stairs(TX, 110.8, -1, 0, 2.8);
  stairs(TE, 112.0, 1, 0, 2.6);
  stairs(TE, 92.9, 1, 0, 2.4);
  stairs(-111.8, TS, 0, 1, 3.2);
  stairs(-119, TN, 0, -1, 2.6);
  for (const z of [92.3, 97.2, 102.4, 107.5]) {
    const x = -123.5;
    add(
      new THREE.CylinderGeometry(0.74, 0.7, 1.05, 14).translate(
        x,
        F + 0.525,
        z,
      ),
      "#f4f0e6",
    );
    add(
      new THREE.CircleGeometry(0.66, 12)
        .rotateX(-Math.PI / 2)
        .translate(x, F + 1.06, z),
      "#5d4836",
    );
    bush(x, F + 1.45, z, 1.12, 0.72, LEAF[0], 11);
    solid(rect(x - 0.62, x + 0.62, z - 0.62, z + 0.62), F - 0.5, F + 1.05);
  }
  for (let z = 91.8, i = 0; z < 109; z += 1.12, i++)
    bush(
      -125.3 + rnd() * 0.1,
      heightAt(-125.3, z) + 0.2,
      z,
      0.72,
      0.5,
      LEAF[i % 3],
      7,
    );

  // ---- the board room: an octagon of tapered piers under a shell roof, standing in the pond
  const CX = -81,
    CZ = 102.5,
    oct = (R, y, i, f = 0) => {
      const a = ((i + 0.5) * Math.PI) / 4,
        b = a + Math.PI / 4,
        x = Math.cos(a) * (1 - f) + Math.cos(b) * f,
        z = Math.sin(a) * (1 - f) + Math.sin(b) * f;
      return [CX + x * R, y, CZ + z * R];
    };
  const PB = 2.75,
    SP = 6.15,
    RISE = 0.72,
    fasT = (t) => 7.28 + 0.14 * 4 * t * (1 - t),
    arch = (t) => SP + RISE * 4 * t * (1 - t);
  for (let i = 0; i < 8; i++) {
    for (const [R0, R1, y0, y1, hex] of [
      [7.45, 7.45, 1.2, PB - 0.3, "#b9b2a4"],
      [8.0, 8.0, PB - 0.3, PB, WHITE],
    ])
      face(hex, [
        oct(R0, y0, i),
        oct(R0, y0, i, 1),
        oct(R1, y1, i, 1),
        oct(R1, y1, i),
      ]);
    face(SHADE, [
      oct(7.45, PB - 0.3, i),
      oct(7.45, PB - 0.3, i, 1),
      oct(8, PB - 0.3, i, 1),
      oct(8, PB - 0.3, i),
    ]);
    face(WHITE, [
      oct(8, PB, i),
      oct(8, PB, i, 1),
      oct(7.1, PB, i, 1),
      oct(7.1, PB, i),
    ]);
    const N = 8,
      RO = 8.75,
      RG = 7.65;
    for (let k = 0; k < N; k++) {
      const a = k / N,
        b = (k + 1) / N;
      face(WHITE, [
        oct(RO, arch(a), i, a),
        oct(RO, arch(b), i, b),
        oct(RO, fasT(b), i, b),
        oct(RO, fasT(a), i, a),
      ]);
      face(SHADE, [
        oct(RG, arch(a) - 0.12, i, a),
        oct(RG, arch(b) - 0.12, i, b),
        oct(RO, arch(b), i, b),
        oct(RO, arch(a), i, a),
      ]);
      face("#e8e2d4", [
        oct(RO, fasT(a), i, a),
        oct(RO, fasT(b), i, b),
        oct(4.4, 7.72, i, b),
        oct(4.4, 7.72, i, a),
      ]);
      if (k % 2 === 0)
        face("#e8e2d4", [
          oct(4.4, 7.72, i, a),
          oct(4.4, 7.72, i, k / N + 0.25),
          [CX, 7.9, CZ],
        ]);
    }
    for (let k = 0; k < 3; k++) {
      const a = 0.075 + (0.85 * k) / 3,
        b = 0.075 + (0.85 * (k + 1)) / 3,
        m = (a + b) / 2,
        g = pick([0.35, 0.5, 0.6]),
        hex = pick(["#39434a", "#333c43", "#40494c"]),
        e = 0.008; // three panes wide, a transom above head height
      face(
        hex,
        [
          oct(RG, PB + 0.1, i, a + e),
          oct(RG, PB + 0.1, i, b - e),
          oct(RG, PB + 2.3, i, b - e),
          oct(RG, PB + 2.3, i, a + e),
        ],
        g,
      );
      face(
        hex,
        [
          oct(RG, PB + 2.4, i, a + e),
          oct(RG, PB + 2.4, i, b - e),
          oct(RG, arch(b) - 0.14, i, b - e),
          oct(RG, arch(m) - 0.1, i, m),
          oct(RG, arch(a) - 0.14, i, a + e),
        ],
        g,
      );
    }
    face("#4b3a2c", [
      oct(RG - 0.05, PB, i, 0.02),
      oct(RG - 0.05, PB, i, 0.98),
      oct(RG - 0.05, arch(0.98), i, 0.98),
      oct(RG - 0.05, arch(0.75), i, 0.75),
      oct(RG - 0.05, arch(0.5), i, 0.5),
      oct(RG - 0.05, arch(0.25), i, 0.25),
      oct(RG - 0.05, arch(0.02), i, 0.02),
    ]);
    // the pier at each corner flares outward as it rises
    const a = ((i + 0.5) * Math.PI) / 4,
      r = [Math.cos(a), Math.sin(a)],
      t = [-r[1], r[0]],
      pt = (R, s, y) => [CX + r[0] * R + t[0] * s, y, CZ + r[1] * R + t[1] * s],
      o0 = 7.98,
      o1 = 8.6,
      yb = PB,
      yt = SP + 0.12;
    face(WHITE, [
      pt(o0, -0.2, yb),
      pt(o0, 0.2, yb),
      pt(o1, 0.3, yt),
      pt(o1, -0.3, yt),
    ]);
    for (const s of [-1, 1])
      face(RIB, [
        pt(7.5, s * 0.2, yb),
        pt(o0, s * 0.2, yb),
        pt(o1, s * 0.3, yt),
        pt(7.5, s * 0.3, yt),
      ]);
  }
  solid(
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const q = oct(8, 0, i);
      return [q[0], q[2]];
    }),
    0,
    7.3,
  );
  box(-90.6, -87.6, 1, 5.6, 100.7, 104.5, GRAN[1], { top: "#c9c3b6" });
  solid(rect(-90.6, -87.2, 100.7, 104.5), 0, 5.6);

  // ---- the Caltech Pond: two level basins, a low arched footbridge between them, and the steel "Water Forms"
  const pond = ctx.data.areas.find((a) => a.name === "Caltech Pond").rings[0],
    PZ0 = 94.95,
    PZ1 = 110.15,
    BX = -60.4,
    WW = 1.89,
    WE = 1.72;
  const east = [[BX, PZ0]];
  for (let i = 0; i < pond.length; i += 2)
    if (pond[i] > -45) east.push([pond[i], pond[i + 1]]);
  east.push([BX, PZ1]);
  const V = (x, z) => new THREE.Vector2(x, -z),
    sheet = (pts, y) =>
      new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => V(...p))))
        .rotateX(-Math.PI / 2)
        .translate(0, y, 0);
  const pool = mergeGeometries([
      sheet(
        [
          [-90.35, PZ0],
          [BX, PZ0],
          [BX, PZ1],
          [-90.35, PZ1],
        ],
        WW,
      ),
      sheet(east, WE),
    ]),
    SX = -50.6,
    SZ = 102.5;
  const waterMesh = new THREE.Mesh(
    body({
      shapes: [
        [
          [-90.35, PZ0],
          [BX, PZ0],
          [BX, PZ1],
          [-90.35, PZ1],
        ],
        east,
      ],
      holes: [
        Array.from({ length: 8 }, (_, i) => {
          const p = oct(7.45, 0, i);
          return [p[0], p[2]];
        }),
      ],
      rocks: [
        [SX - 2.1, SZ, 0.82],
        [SX + 2.1, SZ, 0.82],
        [SX, SZ, 0.36],
      ],
      drops: [[SX, SZ, 1.25]],
      cell: 0.25,
    })(pool),
    water,
  );
  const coping = (a, b, top, w = 0.42) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz),
      nx = ((-dz / l) * w) / 2,
      nz = ((dx / l) * w) / 2,
      ex = ((dx / l) * w) / 2,
      ez = ((dz / l) * w) / 2,
      r = [
        [a[0] - ex + nx, a[1] - ez + nz],
        [b[0] + ex + nx, b[1] + ez + nz],
        [b[0] + ex - nx, b[1] + ez - nz],
        [a[0] - ex - nx, a[1] - ez - nz],
      ];
    r.forEach((p, i) => {
      const q = r[(i + 1) % 4];
      face("#b7ad9b", [
        [p[0], 0.6, p[1]],
        [q[0], 0.6, q[1]],
        [q[0], top, q[1]],
        [p[0], top, p[1]],
      ]);
    });
    face(
      "#dcd3c1",
      r.map((p) => [p[0], top, p[1]]),
    );
    solid(r, 0, top);
  };
  coping([-90.3, PZ0], [BX, PZ0], WW + 0.1);
  coping([-90.3, PZ1], [BX, PZ1], WW + 0.1);
  for (let i = 0; i + 1 < east.length; i++)
    coping(east[i], east[i + 1], WE + 0.1);
  box(-40, -39.25, 0.6, 1.58, PZ0 - 0.2, PZ1 + 0.2, "#d3cab8");
  solid(rect(-40, -39.25, PZ0 - 0.2, PZ1 + 0.2), 0, 1.58); // the ground falls away here: a low step takes up the difference
  box(BX - 0.35, BX + 0.35, 0.6, WW - 0.02, PZ0, PZ1, "#a89f8f");
  const ZC = 102.55,
    HL = 9.6,
    deck = (z) => 1.7 + 0.9 * (1 - ((z - ZC) / HL) ** 2),
    n = 18;
  for (let i = 0; i < n; i++) {
    const a = ZC - HL + (2 * HL * i) / n,
      b = a + (2 * HL) / n,
      ya = deck(a),
      yb = deck(b),
      x0 = BX - 1.45,
      x1 = BX + 1.45,
      t = 0.26;
    face("#ded5c4", [
      [x0, yb, b],
      [x1, yb, b],
      [x1, ya, a],
      [x0, ya, a],
    ]);
    face("#c4baa8", [
      [x1, yb - t, b],
      [x1, ya - t, a],
      [x1, ya, a],
      [x1, yb, b],
    ]);
    face("#c4baa8", [
      [x0, ya - t, a],
      [x0, yb - t, b],
      [x0, yb, b],
      [x0, ya, a],
    ]);
    face("#a89f8f", [
      [x0, ya - t, a],
      [x1, ya - t, a],
      [x1, yb - t, b],
      [x0, yb - t, b],
    ]);
    solid(rect(x0, x1, a, b), Math.min(ya, yb) - 0.3, Math.max(ya, yb) - 0.02);
  }
  // kinetic sculpture: two pairs of long steel blades over dark stone
  const blade = (x, z, yaw, len, wide, lift, y0) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      N = 7,
      pt = (k, e) => {
        const t = k / N,
          w = wide * (1 - t) ** 0.8 * (0.55 + 0.45 * Math.min(1, t * 4 + 0.2)),
          f = -len * 0.22 + t * len;
        return [
          x + c * f - s * w * e,
          y0 + lift * t * t + Math.abs(e) * w * 0.28 * (e > 0 ? 1 : 0.2),
          z + s * f + c * w * e,
        ];
      };
    for (let k = 0; k < N; k++) {
      face(STEEL, [pt(k, 0), pt(k + 1, 0), pt(k + 1, 1), pt(k, 1)]);
      face("#aab4b9", [pt(k, -1), pt(k + 1, -1), pt(k + 1, 0), pt(k, 0)]);
    }
  };
  for (const [x, yaw] of [
    [SX - 2.1, 2.75],
    [SX + 2.1, -0.35],
  ]) {
    add(
      new THREE.CylinderGeometry(0.42, 0.9, 0.5, 9).translate(x, WE + 0.2, SZ),
      "#6b665d",
    );
    blade(x, SZ, yaw, 5.0, 0.8, 0.62, WE + 0.5);
    blade(x, SZ + 0.1, yaw + 2.7, 3.8, 0.6, 0.12, WE + 0.42);
  }
  add(
    new THREE.CylinderGeometry(0.22, 0.4, 0.35, 8).translate(SX, WE + 0.1, SZ),
    "#4a4742",
  );
  lamps.push({ x: SX, y: WE, z: SZ });
  tube([-39.2, 0.9, 102.7], [-39.2, 15.5, 102.7], 0.075, "#dcdad2", 7);
  add(
    new THREE.SphereGeometry(0.16, 8, 6).translate(-39.2, 15.6, 102.7),
    "#d2a94e",
  );

  // ---- low rose planters in the paved bays of the court lawns
  const notch = [
    [-75.2, -68.6, 84.4, 92.5],
    [-52.8, -46, 84.4, 92.5],
    [-74.8, -67.9, 113, 120.9],
    [-52.6, -45.6, 113, 120.9],
  ];
  for (const [a, b, c, d] of notch) {
    const x = (a + b) / 2,
      z = c < 100 ? c + 3.1 : d - 3.1,
      y = heightAt(x, z),
      s = 2.1;
    box(x - s, x + s, y - 0.5, y + 0.38, z - s, z + s, "#c9bfac");
    box(
      x - s - 0.1,
      x + s + 0.1,
      y + 0.3,
      y + 0.46,
      z - s - 0.1,
      z + s + 0.1,
      "#ded5c4",
      { under: true },
    );
    box(
      x - s + 0.3,
      x + s - 0.3,
      y + 0.3,
      y + 0.5,
      z - s + 0.3,
      z + s - 0.3,
      "#6b4f3a",
    );
    solid(rect(x - s, x + s, z - s, z + s), y - 1, y + 0.46);
    for (let i = 0; i < 6; i++) {
      const bx = x + ((i % 3) - 1) * 1.15,
        bz = z + (i < 3 ? -0.75 : 0.75);
      bush(bx, y + 0.72, bz, 0.62, 0.5, LEAF[i % 3], 7);
      for (let k = 0; k < 3; k++) {
        const q = rnd() * 6.3;
        add(
          new THREE.OctahedronGeometry(0.085).translate(
            bx + Math.cos(q) * 0.38,
            y + 1.08 + rnd() * 0.06,
            bz + Math.sin(q) * 0.36,
          ),
          i % 2 ? "#d8718a" : "#f3ddd0",
        );
      }
    }
  }

  // ---- merge
  for (const { hex, glow, p } of soup.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    parts.push(paint(g, hex, { glow }));
  }
  const out = new THREE.Group();
  out.add(new THREE.Mesh(mergeGeometries(parts), material), waterMesh, jet());

  function jet() {
    // a tall plume in a crown of low arcs
    const p = [SX, WE + 0.28, SZ],
      fan = (n, r, up, o) =>
        Array.from({ length: n }, (_, i) => {
          const a = ((i + rnd() * 0.3) / n) * 6.283;
          return {
            p,
            v: [Math.cos(a) * r, up * (0.95 + rnd() * 0.1), Math.sin(a) * r],
            y: WE,
            ...o,
          };
        });
    return spray(
      [
        ...fan(5, 0.2, 6.9, {
          w: 0.045,
          brk: 0.3,
          n: 26,
          j: 0.42,
          size: 0.024,
          splash: 8,
          mist: 2,
        }),
        ...fan(9, 0.95, 4.3, {
          w: 0.02,
          brk: 0.4,
          n: 9,
          j: 0.18,
          splash: 5,
          mist: 0.5,
        }),
      ],
      rnd,
    );
  }

  // ---- what the game needs to know. The arcades are open: the walls are the core and the slabs, the tower above is a solid.
  const [wr, er] = slabs.map((s) => s.ring);
  building.rings = [
    [
      [X0, Z0 + AR],
      [X1, Z0 + AR],
      [X1, 98.8],
      ...er,
      [X1, 106.5],
      [X1, Z1 - AR],
      [X0, Z1 - AR],
      [X0, 106.9],
      ...[...wr].reverse(),
      [X0, 97.8],
    ],
  ];
  building.top = D;
  building.roofAt = () => D;
  solid(rect(X0, X1, Z0, Z0 + AR), F + 4.05, D);
  solid(rect(X0, X1, Z1 - AR, Z1), F + 4.05, D);
  for (const u of [0, EP + BW, EP + 2 * BW + IP, W - EP]) {
    const w = u === 0 || u === W - EP ? EP : IP;
    solid(rect(X0 + u, X0 + u + w, Z0, Z0 + 1.1), 0, F + 4.1);
    solid(rect(X0 + u, X0 + u + w, Z1 - 1.1, Z1), 0, F + 4.1);
  }
  for (const x of [-113, -105, -97])
    for (const z of [Z0 + 2.4, Z1 - 2.4]) lamps.push({ x, y: F + 4, z });
  const tz = 94.6,
    tx = -127.4;
  out.userData = {
    solids,
    lamps,
    trees: [
      [-134.5, 114.6, "oak", 1.1],
      [-146, 91.4, "oak", 0.85],
      [-97, 77.2, "broad", 1.05],
      [-90.4, 80.6, "broad", 0.95],
      [-104.5, 80, "oak", 0.85],
      [-78.6, 79.6, "broad", 1.0],
      [-58, 79.5, "broad", 0.95],
      [-64.2, 72.4, "olive", 1.1],
      [-106, 121.8, "broad", 1.0],
      [-99.2, 126.2, "oak", 1.0],
      [-89.6, 121.6, "broad", 1.05],
      [-78.4, 127, "broad", 0.95],
      [-65, 124.6, "broad", 1.05],
      [-56.2, 125.6, "olive", 1.0],
      [-45.5, 79.6, "broad", 0.95],
    ].map(([x, z, kind, s]) => ({ x, z, kind, s })),
    keep: [
      rect(-152, -89, 84, 117),
      rect(-196, -152, 96, 107),
      rect(-110, -39, 72, 131),
    ],
    paint: [
      { rings: [rect(-132.4, -124, 88.6, 116.4)], color: "#cfc3ab" },
      { rings: [rect(TX, TE, TN - 0.4, TS + 0.4)], color: "#cfc3ab" },
      {
        rings: [rect(-125.9, TX, 91.2, 109.2)],
        color: "#6b5a3f",
        mask: "#00f",
      },
      ...notch.map((q) => ({ rings: [rect(...q)], color: "#cbbb9c" })),
    ],
    spots: {
      pumpkinCrate: { x: X0 + 2.5, y: D, z: tz, yaw: Math.PI / 2 },
      pumpkinEdge: { x: X0 + 0.85, y: D, z: tz, yaw: Math.PI / 2 },
      pumpkinTarget: { x: tx, y: heightAt(tx, tz), z: tz, yaw: -Math.PI / 2 },
      elevator: { x: -104.9, y: F, z: Z1 - AR + 1.1, yaw: 0 },
      elevatorTop: { x: PH[0] - 1.2, y: D, z: 101.9, yaw: Math.PI / 2 },
    },
  };
  return out;
}
