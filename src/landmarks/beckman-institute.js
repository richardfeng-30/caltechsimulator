// Beckman Institute (Albert C. Martin, 1989): a cream front with five big arches under bougainvillea, a scallop shell over
// the middle window, tiled attics east and west, and an octagonal court with a fountain. You can walk straight through it,
// from the long pool to the court and out the other side. Plan from OSM and aerial views, the front from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CREAM = "#eadcbf",
  IN = "#dfd0b0",
  TRIM = "#c9c2a8",
  GREY = "#aea98f",
  PANE = "#3c4a50",
  BAR = "#4d5350",
  PAVE = "#c9b294";

export default function build(ctx) {
  const {
      THREE,
      building: rec,
      inside,
      heightAt: y,
      material,
      water,
      body,
      spray,
      mergeGeometries,
    } = ctx,
    K = kit(ctx, 71),
    H = shell(ctx, K),
    { box, frame, slab, quad, wall, lathe, night, rnd, lantern } = K,
    trees = [],
    lamps = [],
    paint = [],
    keep = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const b = rec.base,
    [OUT, OCT] = rec.rings,
    ZC = -154.8,
    FR = b + 12.9,
    AT = b + 15.7,
    A = [
      rect(-146.5, -172, -130.4, -137.6),
      rect(-184.4, -172, -170.9, -137.6),
    ];
  rec.plan = rec.rings;
  rec.top = FR - 0.6;
  delete rec.pitch;
  rec.roofAt = () => FR - 0.6;
  for (const [p0, p1] of [
    [-132.5, -146.8],
    [-170.6, -185],
  ])
    H.tunnel(rec, {
      axis: "x",
      c: ZC,
      w: p0 > -150 ? 4 : 3.6,
      p0,
      p1,
      h: 4.35,
      col: IN,
      floor: PAVE,
      ring: 0.3,
      rc: TRIM,
      lamps,
    });

  // ---- the walls: pairs of square-paned windows, small attic ones on the wings, a cornice all round
  const sq = (e, h, o) =>
      H.row(e, {
        step: 3.5,
        m: 1.6,
        y: b + h,
        w: 1.35,
        h: 1.75,
        d: 0.28,
        mx: 1,
        my: 2,
        bar: BAR,
        pane: PANE,
        ...o,
      }),
    mid = (u, e) => {
      const p = e.f.at(u, 0);
      return Math.abs(p[2] - ZC) < 20.6;
    };
  const es = H.walls([OUT, OCT], {
    self: { rings: [OUT, OCT], box: rec.box },
    top: FR,
    col: CREAM,
    at: (e) =>
      e.ring
        ? [1.3, 5.3, 9.2].flatMap((h) => sq(e, h, { step: 2.9, m: 0.9 }))
        : e.side === "E"
          ? [1.3, 5.2]
              .flatMap((h) => sq(e, h, { skip: (u) => mid(u, e) }))
              .concat(
                sq(e, 9.7, {
                  w: 0.6,
                  h: 0.65,
                  mx: 0,
                  my: 0,
                  skip: (u) => mid(u, e),
                }),
              )
          : [1.3, 5.3, 9.2].flatMap((h) => sq(e, h)),
  });
  const oes = es.filter((e) => !e.ring);
  H.band(oes, FR - 1.35, FR - 1.1, 0.16, TRIM);
  H.band(oes, FR - 1.1, FR - 0.82, 0.34, TRIM, { open: "" });
  H.band(
    es.filter((e) => e.ring),
    FR - 0.5,
    FR - 0.2,
    0.18,
    TRIM,
  );
  H.band(oes, b + 4.5, b + 4.68, 0.06, TRIM, { open: "s" });
  for (const e of oes)
    slab(e.f, 0, e.L, e.ground - 0.9, b + 0.55, 0, 0.08, "#d3c4a3", {
      open: "sb",
    });
  H.flat([OUT, OCT], FR - 0.6, FR, { trim: TRIM });
  H.plant(-181, -188, -136, -174.5, FR - 0.6, 11);
  H.plant(-181, -135.4, -136, -122, FR - 0.6, 10);
  const tops = A.map((r, i) => {
    const [p, , q] = r;
    H.walls([r], {
      self: rec,
      foot: FR - 0.7,
      top: AT,
      col: IN,
      at: (e) =>
        H.row(e, {
          step: 3.3,
          m: 0.9,
          y: FR + 0.55,
          w: 2.35,
          h: 1.5,
          d: 0.3,
          mx: 1,
          my: 1,
          bar: BAR,
          pane: PANE,
        }),
    });
    return [
      r,
      K.roof(p[0], p[1], q[0], q[1], AT, {
        o: 1.25,
        p: 0.32,
        step: 0.95,
        seg: 2,
      }),
    ];
  });
  rec.roofAt = (x, z) => {
    for (const [r, f] of tops)
      if (inside([r], x, z)) return Math.max(AT, f(x, z));
    return FR - 0.6;
  };

  // ---- the east front: the arched porch, and three storeys of bays over it
  const g = Math.max(y(-129, ZC - 13), y(-129, ZC + 13), y(-131, ZC)) + 0.12,
    XF = -128.3,
    L = 27.5,
    Z0 = ZC + L / 2,
    f = frame(XF, Z0, "E"),
    P = H.arcade(f, L, 5, 2.15, 4.15, {
      g,
      spring: 2.3,
      above: 0.95,
      t: 0.7,
      col: CREAM,
      inner: IN,
      trim: TRIM,
      floor: PAVE,
      joint: "#ab8f70",
      back: (i) => i === 2,
      ends: "lr",
    });
  {
    const XU = -129.6,
      u = frame(XU, Z0 - 0.6, "E"),
      W = L - 1.2,
      T = FR + 0.05,
      c = W / 2,
      B = (W - 5) / 8,
      at = (i) => (i < 4 ? B * (i + 0.5) : W - B * (7.5 - i)),
      o = [];
    for (let i = 0; i < 8; i++)
      for (const h of [b + 6.5, b + 9.1])
        o.push({
          u: at(i),
          y: h,
          w: 1.25,
          h: 1.65,
          d: 0.3,
          mx: 1,
          my: 2,
          bar: BAR,
          pane: PANE,
          g: night(),
        });
    for (const d of [-1.15, 0, 1.15]) {
      o.push({
        u: c + d,
        y: b + 6.5,
        w: 0.9,
        h: 1.65,
        d: 0.3,
        mx: 1,
        my: 2,
        bar: BAR,
        pane: PANE,
        g: night(),
      });
      o.push({
        u: c + d,
        y: b + 8.9,
        w: 0.9,
        h: d ? 1.75 : 2.05,
        d: 0.3,
        arch: 1,
        mx: 1,
        my: 2,
        bar: BAR,
        pane: PANE,
        g: 0.5,
      });
    }
    wall(u, W, P - 0.4, T, o, CREAM);
    for (const z of [Z0 - 0.6, Z0 - 0.6 - W]) {
      const s = z > ZC ? "S" : "N",
        F = frame(s === "S" ? -132.6 : XU, z, s);
      wall(F, 3, P - 0.4, T, [], CREAM);
      slab(F, 0, 3, FR - 1.85, FR - 1.6, 0, 0.12, TRIM);
    }
    for (let i = 0; i <= 8; i++) {
      const q = i < 4 ? B * i : i === 4 ? c - 2.5 : W - B * (8 - i);
      if (i !== 4)
        slab(
          u,
          Math.max(0, q - 0.17),
          Math.min(W, q + 0.17),
          P,
          FR - 1.85,
          0,
          0.13,
          "#f0e4ca",
          { open: "b" },
        );
    }
    for (const s of [-1, 1])
      slab(
        u,
        c + s * 2.5 - 0.2,
        c + s * 2.5 + 0.2,
        P,
        FR - 1.85,
        0,
        0.2,
        TRIM,
        { open: "b" },
      );
    for (const [a, d, w] of [
      [-1.85, -1.65, 0.2],
      [-0.6, -0.35, 0.25],
      [-0.35, 0.06, 0.5],
    ])
      slab(u, -w * 0.5, W + w * 0.5, FR + a, FR + d, 0, w, TRIM);
    H.text(u, "BECKMAN", c - 6.3, FR - 1.42, 0.62, "#6f6d5c", {
      w: 0.05,
      gap: 0.55,
    });
    H.text(u, "INSTITUTE", c + 6.3, FR - 1.42, 0.62, "#6f6d5c", {
      w: 0.05,
      gap: 0.55,
    });
    slab(u, c - 2.1, c + 2.1, FR - 2.05, FR - 1.8, 0, 0.36, TRIM);
    H.fan(u, c, FR - 1.8, 2, 9, ["#d8d2b8", GREY, TRIM], { w: 0.22 });
    H.solid(rect(-132.6, Z0 - 0.6 - W, XU, Z0 - 0.6), P - 0.3, FR);
    H.cap([rect(-132.6, Z0 - 0.6 - W, XU, Z0 - 0.6)], FR, "#cfc8ba");
    slab(f, -0.1, L + 0.1, P - 0.16, P + 0.04, -0.2, 0.16, TRIM);
    // bougainvillea: up each pier, then out along the ledge
    const BG = [
      "#c21f3c",
      "#b3173a",
      "#d43550",
      "#a1142f",
      "#c92a52",
      "#5f7a3e",
      "#6d8848",
    ];
    for (let i = 0; i <= 5; i++) {
      const q = Math.min(L - 0.5, Math.max(0.5, 5.5 * i));
      H.bloom(
        f,
        [
          [q, g + 2],
          [q, P - 0.9],
        ],
        120,
        0.32,
        BG,
        0.4,
      );
      H.bloom(
        f,
        [
          [Math.max(0.2, q - 2), P - 0.25],
          [q, P - 0.5],
          [Math.min(L - 0.2, q + 2), P - 0.25],
        ],
        190,
        0.34,
        BG,
        0.5,
      );
      H.bloom(
        f,
        [
          [q, g + 0.2],
          [q, g + 2],
        ],
        26,
        0.12,
        ["#7a5a3c", "#5f7a3e", "#6d8848"],
        0.2,
      );
    }
  }
  // one ornate window each side: scrolled pediment, long panel, round-headed light below
  for (const s of [-1, 1]) {
    const F = frame(-132.45, ZC + s * 17.2 + 3, "E"),
      q = (a, c, h0, h1, w0, w1, col = TRIM, o) =>
        slab(F, 3 + a, 3 + c, b + h0, b + h1, w0, w1, col, o),
      glass = (a, c, h0, h1) => {
        q(a, c, h0, h1, 0, 0.05, PANE, { open: "stb", g: night() });
        const m = (a + c) / 2;
        q(m - 0.03, m + 0.03, h0, h1, 0.05, 0.09, BAR, { open: "stb" });
        for (let i = 1; i < 4; i++)
          q(
            a,
            c,
            h0 + ((h1 - h0) * i) / 4 - 0.03,
            h0 + ((h1 - h0) * i) / 4 + 0.03,
            0.05,
            0.09,
            BAR,
            { open: "stb" },
          );
      };
    glass(-0.85, 0.85, 4.7, 7.6);
    for (const e of [-1, 1])
      q(e * 1.1 - 0.25, e * 1.1 + 0.25, 1.9, 7.6, 0, 0.16);
    q(-1.5, 1.5, 4.35, 4.6, 0, 0.34);
    q(-1.6, 1.6, 7.6, 7.95, 0, 0.32);
    H.fan(F, 3, b + 7.95, 1.25, 5, ["#d8d2b8", GREY, TRIM], { w: 0.14 });
    for (const e of [-1, 1]) {
      const c = F.at(3 + e * 1.25, b + 8.2, 0.05);
      lathe(
        c,
        [c[0] + 1, c[1], c[2]],
        [
          [0.34, 0],
          [0.34, 0.2],
          [0.16, 0.24],
        ],
        9,
        TRIM,
        { cap: true },
      );
    }
    q(-0.35, 0.35, 9.1, 9.75, 0, 0.22);
    glass(-0.5, 0.5, 10.1, 11.2);
    q(-0.75, 0.75, 1.9, 4.35, 0, 0.06, "#d9d2ba");
    const c = F.at(3, b + 1.35, 0.03),
      n = 10;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * i) / n,
        d = (Math.PI * (i + 1)) / n;
      K.tri(
        F.at(3, b + 1, 0.05),
        F.at(3 + Math.cos(a) * 0.75, b + 1 + Math.sin(a) * 0.75, 0.05),
        F.at(3 + Math.cos(d) * 0.75, b + 1 + Math.sin(d) * 0.75, 0.05),
        PANE,
        F.n,
      );
    }
    q(-0.75, 0.75, 0.6, 1, 0, 0.05, PANE);
  }

  // ---- the terrace walls and hedges that frame the front
  for (const s of [-1, 1]) {
    const a = ZC + s * 15.4,
      c = ZC + s * 35,
      z0 = Math.min(a, c),
      z1 = Math.max(a, c),
      G = y(-126.6, (z0 + z1) / 2);
    box(-127, G - 1, z0, -126.5, G + 0.85, z1, CREAM, { skip: "b" });
    box(-127.06, G + 0.85, z0 - 0.06, -126.44, G + 0.95, z1 + 0.06, TRIM, {
      skip: "b",
    });
    H.solid(rect(-127, z0, -126.5, z1), G - 1, G + 0.95);
    K.bush(-128.1, z0 + 0.2, -127.05, z1 - 0.2, G - 0.1, G + 1.2, {
      cell: 1.1,
      j: 0.13,
      leaves: 2,
    });
    for (const z of [z0 + 4.4, z1 - 4.6])
      trees.push({ x: -122.4, z, kind: s < 0 ? "conifer" : "broad", s: 0.95 });
  }

  // ---- the octagonal court: banded paving, a fountain, citrus in the corners
  flat(OCT, PAVE);
  for (const [k, c] of [
    [0.82, "#b08f70"],
    [0.76, PAVE],
    [0.42, "#b08f70"],
    [0.38, "#d6c4a8"],
  ])
    flat(
      OCT.map(([x, z]) => [-158.7 + (x + 158.7) * k, ZC + (z - ZC) * k]),
      c,
    );
  keep.push(OCT);
  const G = y(-158.7, ZC),
    cx = -158.7,
    at = (r, h) => [
      [cx, G + h, ZC],
      [cx, G + h + 1, ZC],
    ];
  lathe(
    ...at(0, 0),
    [
      [2.5, -0.5],
      [2.5, 0.5],
      [2.15, 0.5],
      [2.15, 0.1],
    ],
    8,
    TRIM,
    { turn: Math.PI / 8 },
  );
  lathe(
    ...at(0, 0),
    [
      [0.5, 0],
      [0.34, 0.25],
      [0.2, 0.5],
      [0.16, 1.1],
      [0.3, 1.2],
      [1, 1.45],
      [1, 1.52],
      [0.3, 1.46],
    ],
    10,
    "#d8ceb4",
  );
  lathe(
    ...at(0, 0),
    [
      [0.14, 1.45],
      [0.1, 1.85],
      [0.2, 1.95],
      [0.5, 2.1],
      [0.5, 2.16],
      [0.1, 2.1],
      [0.06, 2.35],
      [0, 2.5],
    ],
    10,
    "#d8ceb4",
  );
  H.solid(
    Array.from({ length: 8 }, (_, i) => [
      cx + Math.cos(((i + 0.5) * Math.PI) / 4) * 2.5,
      ZC + Math.sin(((i + 0.5) * Math.PI) / 4) * 2.5,
    ]),
    G - 1,
    G + 0.5,
  );
  for (const [x, z] of [
    [-165.4, -161.6],
    [-152, -161.6],
    [-165.4, -148],
    [-152, -148],
  ]) {
    const h = y(x, z);
    lathe(
      [x, h, z],
      [x, h + 1, z],
      [
        [0.95, -0.3],
        [1.1, 0.55],
        [0.95, 0.55],
      ],
      8,
      "#b8735a",
      { cap: true },
    );
    trees.push({ x, z, kind: "olive", s: 0.62 });
    H.solid(rect(x - 0.95, z - 0.95, x + 0.95, z + 0.95), h - 1, h + 0.55);
    lamps.push({ x: x * 0.6 + cx * 0.4, y: h + 2.6, z: z * 0.6 + ZC * 0.4 });
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(K.geometry(), material));
  const disc = (r, h, n) =>
      new THREE.CircleGeometry(r, n, Math.PI / n)
        .rotateX(-Math.PI / 2)
        .translate(cx, G + h, ZC),
    round = (n, r, f) =>
      Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5) / n) * 6.283;
        return f(Math.cos(a), Math.sin(a), r);
      });
  group.add(
    new THREE.Mesh(
      body({
        shapes: [round(8, 2.16, (c, s, r) => [cx + c * r, ZC + s * r])],
        rocks: [[cx, ZC, 0.5]],
        drops: round(12, 1.2, (c, s, r) => [cx + c * r, ZC + s * r, 0.42]),
        cell: 0.1,
        foam: 0.5,
        y: G + 0.38,
      })(
        mergeGeometries([
          disc(2.16, 0.38, 8),
          disc(0.86, 1.507, 14),
          disc(0.4, 2.135, 10),
        ]),
      ),
      water,
    ),
  ); // the pool and both bowls
  group.add(
    spray([
      ...round(5, 0.34, (c, s, r) => ({
        p: [cx, G + 2.5, ZC],
        v: [c * r, 1.7, s * r],
        y: G + 2.14,
        w: 0.014,
        n: 5,
        j: 0.08,
        size: 0.011,
        splash: 2,
      })),
      ...round(13, 0.52, (c, s, r) => ({
        p: [cx + c * r, G + 2.15, ZC + s * r],
        v: [c * 0.22, 0.1, s * 0.22],
        y: G + 1.51,
        w: 0.015,
        brk: 0.45,
        n: 4,
        j: 0.05,
        size: 0.01,
        splash: 2,
      })),
      ...round(26, 1.01, (c, s, r) => ({
        p: [cx + c * r, G + 1.525, ZC + s * r],
        v: [c * 0.34, 0.12, s * 0.34],
        y: G + 0.38,
        w: 0.019 + 0.01 * Math.abs(c * s),
        brk: 0.35,
        n: 6,
        j: 0.09,
        size: 0.012,
        splash: 3,
      })),
    ]),
  );
  group.userData = {
    trees,
    lamps,
    paint,
    keep: [...keep, rect(-128.4, ZC - 36, -126, ZC + 36)],
    solids: H.solids,
    spots: {
      beckmanInstitute: { x: -104, y: y(-104, -148.6), z: -148.6, yaw: 1.4 },
    },
  };
  return group;
}
