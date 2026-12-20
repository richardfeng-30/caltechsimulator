// red-door.js: the Red Door cafe in the Hameetman Center (GGA+, 2019). White upper storey floating on glass; the red
// portal faces north beside the north-east corner, the patio fills the inner corner of the L, and a passage under the
// south wing leads to the Olive Walk. The cafe can be walked into: its glass walls are thin solids, not building.rings.
const C = {
  white: "#e8e1d5",
  joint: "#bdb4a4",
  slate: "#7d8594",
  dark: "#3a393b",
  soffit: "#c4b5a2",
  red: "#bd2329",
  redDeep: "#8f181d",
  cream: "#fff4e0",
  coral: "#ee6f4a",
  coralDeep: "#d4532f",
  teak: "#c18a4d",
  teakDark: "#9a6a38",
  floor: "#b9b0a2",
  ceiling: "#4c4745",
  glass: "#42525c",
  glassHi: "#7f97a3",
  steel: "#b9bcbd",
  wood: "#b98552",
  sofa: "#b3a48d",
  concrete: "#cdc4b4",
  gravel: "#8d857a",
  rock: "#a08c74",
  brick: "#a3553b",
  bulb: "#ffe3ae",
  leaf: "#5f7f3c",
};
const GLYPH = {
  // boxy letters: strokes in a unit cell
  A: [
    [0, 0, 0.5, 1],
    [0.5, 1, 1, 0],
    [0.22, 0.38, 0.78, 0.38],
  ],
  C: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [0, 0, 1, 0],
  ],
  D: [
    [0, 0, 0, 1],
    [0, 1, 0.58, 1],
    [0.68, 1, 1, 0.72],
    [1, 0.66, 1, 0.34],
    [1, 0.28, 0.68, 0],
    [0.58, 0, 0, 0],
  ],
  E: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [0, 0.5, 0.85, 0.5],
    [0, 0, 1, 0],
  ],
  F: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [0, 0.5, 0.85, 0.5],
  ],
  H: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 0.5, 1, 0.5],
  ],
  M: [
    [0, 0, 0, 1],
    [0, 1, 0.5, 0.35],
    [0.5, 0.35, 1, 1],
    [1, 1, 1, 0],
  ],
  N: [
    [0, 0, 0, 1],
    [0, 1, 1, 0],
    [1, 0, 1, 1],
  ],
  O: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [1, 1, 1, 0],
    [1, 0, 0, 0],
  ],
  R: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [1, 1, 1, 0.5],
    [1, 0.5, 0, 0.5],
    [0.45, 0.5, 1, 0],
  ],
  T: [
    [0, 1, 1, 1],
    [0.5, 1, 0.5, 0],
  ],
};

export default function build({
  THREE,
  building: b,
  heightAt,
  paint,
  mergeGeometries,
  material,
}) {
  const geos = [],
    solids = [],
    lamps = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (g, c, glow = 0) => geos.push(paint(g, c, { glow }));
  const box = (x0, y0, z0, x1, y1, z1, c, glow) =>
    add(
      new THREE.BoxGeometry(
        Math.abs(x1 - x0),
        Math.abs(y1 - y0),
        Math.abs(z1 - z0),
      ).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
      c,
      glow,
    );
  const poly = (pts, c, glow) => {
    // flat convex fan
    const p = [];
    for (let i = 1; i < pts.length - 1; i++)
      p.push(...pts[0], ...pts[i], ...pts[i + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    add(g, c, glow);
  };
  const flat = (x0, z0, x1, z1, y, c, glow) =>
    poly(
      [
        [x0, y, z0],
        [x0, y, z1],
        [x1, y, z1],
        [x1, y, z0],
      ],
      c,
      glow,
    );
  const cyl = (x, y, z, r0, r1, h, n, c, glow) =>
    add(
      new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z),
      c,
      glow,
    );
  // a wall plane: axis 'x' is x = at with a running along z; out is the outward sign; d is metres proud of the wall
  const face = (axis, at, out) => ({
    P: (a, y, d) =>
      axis === "x" ? [at + out * d, y, a] : [a, y, at + out * d],
    right: axis === "x" ? -out : out,
  });
  const fbox = (f, a0, y0, d0, a1, y1, d1, c, glow) =>
    box(...f.P(a0, y0, d0), ...f.P(a1, y1, d1), c, glow);
  const fquad = (f, a0, y0, a1, y1, d, c, glow) =>
    poly(
      [f.P(a0, y0, d), f.P(a1, y0, d), f.P(a1, y1, d), f.P(a0, y1, d)],
      c,
      glow,
    );
  const wash = (f, a, y, ra, ry, d, c, g) => {
    // a pool of lamplight on a wall: glow fades from the middle to nothing
    const k = 14,
      P = (i) =>
        f.P(
          a + Math.cos((i / k) * 6.2832) * ra,
          Math.max(y + Math.sin((i / k) * 6.2832) * ry, S + 0.02),
          d,
        ),
      p = [];
    for (let i = 0; i < k; i++) p.push(...f.P(a, y, d), ...P(i), ...P(i + 1));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    geo.computeVertexNormals();
    add(geo, c, g);
    const q = geos.at(-1).attributes.aGlow;
    for (let i = 0; i < q.count; i++) if (i % 3) q.setX(i, 0);
  };
  const text = (
    f,
    str,
    mid,
    y,
    h,
    d,
    c,
    { w = 0.62, gap = 0.34, t = 0.13, glow = 0 } = {},
  ) => {
    const adv = h * (w + gap),
      x0 = -(str.length * adv - h * gap) / 2;
    [...str].forEach((ch, i) => {
      for (const [p, q, r, s] of GLYPH[ch] || []) {
        const ax = x0 + i * adv + p * h * w,
          ay = q * h,
          bx = x0 + i * adv + r * h * w,
          by = s * h,
          L = Math.hypot(bx - ax, by - ay),
          k = (h * t) / 2,
          ux = ((bx - ax) / L) * k,
          uy = ((by - ay) / L) * k,
          e = p !== r && q !== s ? 0.3 : 1; // diagonals stop short so corners stay clean
        poly(
          [
            [ax - ux * e - uy, ay - uy * e + ux],
            [bx + ux * e - uy, by + uy * e + ux],
            [bx + ux * e + uy, by + uy * e - ux],
            [ax - ux * e + uy, ay - uy * e - ux],
          ].map(([a, v]) => f.P(mid + f.right * a, y + v, d)),
          c,
          -1 - glow,
        );
      }
    });
  };
  const rect = (x0, z0, x1, z1) => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const solid = (x0, z0, x1, z1, base, top) =>
    solids.push({ rings: [rect(x0, z0, x1, z1)], base, top });
  const put = (parts, x, y, z, ry, s = 1) => {
    const m = new THREE.Matrix4()
      .makeRotationY(ry)
      .scale(new THREE.Vector3(s, s, s))
      .setPosition(x, y, z);
    for (const g of parts) geos.push(g.clone().applyMatrix4(m));
  };
  const part = (fn) => {
    const n = geos.length;
    fn();
    const g = geos.splice(n);
    return [mergeGeometries(g)];
  }; // build once, place many

  const B = b.base;
  let F = -1e9;
  for (let x = 91; x <= 106; x += 3)
    for (let z = 36; z <= 64; z += 3) F = Math.max(F, heightAt(x, z));
  F += 0.05;
  const lo = F - 1.6,
    S = B + 4.1,
    R = B + 11.9,
    R0 = R - 0.5,
    L = B + 4.5;

  // ---- the white upper storey, an L of plain boxes with a parapet
  for (const [x0, z0, x1, z1] of [
    [94.7, 36.2, 105.7, 63.4],
    [87.8, 39.3, 94.7, 63.4],
    [87.4, 63.4, 121.2, 78.6],
  ])
    box(x0, S, z0, x1, R0, z1, C.white);
  const par = (x0, z0, x1, z1) => box(x0, R0, z0, x1, R, z1, C.white);
  par(94.7, 36.2, 105.7, 36.5);
  par(105.4, 36.5, 105.7, 63.4);
  par(94.7, 36.5, 95, 39.6);
  par(87.8, 39.3, 94.7, 39.6);
  par(87.8, 39.6, 88.1, 63.4);
  par(105.7, 63.4, 121.2, 63.7);
  par(120.9, 63.7, 121.2, 78.6);
  par(87.4, 78.3, 120.9, 78.6);
  par(87.4, 63.4, 87.7, 78.3);
  for (const [x0, z0, x1, z1] of [
    [95, 36.5, 105.4, 63.6],
    [88.1, 39.6, 95, 63.6],
    [87.7, 63.6, 120.9, 78.3],
  ])
    flat(x0, z0, x1, z1, R0 + 0.04, "#c4bcae");
  for (const [x, z, a, d, h] of [
    [97, 49, 2.2, 1.5, 1.5],
    [92, 57, 1.6, 2.2, 1.2],
    [99, 70, 2.8, 1.7, 1.6],
    [111, 72, 1.5, 1.5, 1],
  ])
    box(x - a, R0, z - d, x + a, R0 + h, z + d, "#bdb6a8");
  const N = face("z", 36.2, -1),
    E = face("x", 105.7, 1),
    So = face("z", 78.6, 1),
    Pn = face("z", 63.4, -1),
    Ee = face("x", 121.2, 1),
    W1 = face("x", 87.8, -1),
    W2 = face("x", 87.4, -1);
  const joints = (f, a0, a1, ys, as) => {
    for (const y of ys) fquad(f, a0, y, a1, y + 0.045, 0.03, C.joint);
    for (const [a, y0, y1] of as) fquad(f, a, y0, a + 0.045, y1, 0.03, C.joint);
  };
  const y1 = S + 2.55,
    y2 = S + 5.1; // cladding joints, staggered as on the real panels
  joints(
    N,
    94.7,
    105.7,
    [y1, y2],
    [
      [103.6, S, R],
      [98.2, S, y1],
      [96, y1, R],
    ],
  );
  joints(
    E,
    36.2,
    63.4,
    [y1, y2],
    [
      [39, S, y2],
      [43.8, y2, R],
      [49, S, R],
      [56, S, y1],
      [58.8, y1, R],
    ],
  );
  joints(
    So,
    87.4,
    121.2,
    [y1, y2],
    [
      [92, S, R],
      [98, S, y1],
      [103, y1, R],
      [108, S, y1],
      [113.4, y1, R],
      [118.6, S, R],
    ],
  );
  joints(
    Pn,
    105.7,
    121.2,
    [y1, y2],
    [
      [109, S, R],
      [114.6, S, y1],
      [116.4, y1, R],
    ],
  );
  joints(
    Ee,
    63.4,
    78.6,
    [y1, y2],
    [
      [68, S, R],
      [74, S, y1],
    ],
  );
  joints(
    W1,
    39.3,
    55.5,
    [y1, y2],
    [
      [45, S, R],
      [50, S, y1],
    ],
  );
  joints(W2, 64.2, 78.6, [y1, y2], [[70, S, R]]);

  // windows: deep dark box frames, and slits
  const boxWin = (f, a0, a1, y0, y, n, glow) => {
    const D = 0.55,
      t = 0.13;
    fbox(f, a0 - t, y0 - t, 0, a0, y + t, D, C.dark);
    fbox(f, a1, y0 - t, 0, a1 + t, y + t, D, C.dark);
    fbox(f, a0, y, 0, a1, y + t, D, C.dark);
    fbox(f, a0, y0 - t, 0, a1, y0, D, C.dark);
    const w = (a1 - a0) / n,
      ym = y - (y - y0) * 0.26;
    for (let i = 0; i < n; i++) {
      const g = glow * (0.75 + 0.5 * rnd());
      fquad(
        f,
        a0 + i * w,
        y0,
        a0 + (i + 1) * w,
        ym,
        0.05,
        i % 2 ? C.glass : "#4a5c67",
        g,
      );
      fquad(f, a0 + i * w, ym, a0 + (i + 1) * w, y, 0.05, C.glassHi, g * 0.8);
      if (i)
        fbox(
          f,
          a0 + i * w - 0.05,
          y0,
          0.03,
          a0 + i * w + 0.05,
          y,
          0.16,
          C.dark,
        );
    }
    fbox(f, a0, ym - 0.04, 0.03, a1, ym + 0.04, 0.14, C.dark);
  };
  const slit = (f, a, y0, y, glow, w = 0.5) => {
    fbox(
      f,
      a - w / 2 - 0.07,
      y0 - 0.07,
      0,
      a + w / 2 + 0.07,
      y + 0.07,
      0.06,
      C.dark,
    );
    fquad(f, a - w / 2, y0, a + w / 2, y, 0.1, C.glass, glow);
  };
  boxWin(N, 96.4, 102.4, R - 5.6, R - 1.8, 4, 0.8);
  boxWin(E, 41.2, 47.6, R - 5.6, R - 1.9, 4, 0.85);
  boxWin(E, 51.3, 57, R - 5.6, R - 1.9, 4, 0.3);
  boxWin(E, 60.2, 61.5, R - 5.6, R - 2, 1, 0.7);
  boxWin(So, 110.9, 112.7, R - 6.1, R - 1.5, 2, 0.8);
  boxWin(Pn, 110.9, 113, R - 5.9, R - 1.6, 2, 0.9);
  boxWin(Ee, 68.5, 73.5, R - 5.6, R - 1.9, 4, 0.4);
  for (const [x, hi, g] of [
    [117.1, 1, 0],
    [114.7, 0, 0.7],
    [109, 0, 0],
    [106.6, 1, 0.8],
    [104.2, 0, 0],
    [101.6, 1, 0.6],
    [98.4, 0, 0.5],
    [94.8, 1, 0],
  ])
    slit(So, x, R - (hi ? 3 : 4.5), R - (hi ? 1.5 : 3), g);
  for (const [z, hi, g] of [
    [42.5, 1, 0],
    [46.8, 0, 0.6],
    [52, 1, 0.5],
  ])
    slit(W1, z, R - (hi ? 3.4 : 5), R - (hi ? 1.6 : 3.2), g);
  for (const [z, g] of [
    [68, 0.6],
    [73.5, 0],
  ])
    slit(W2, z, R - 4.2, R - 2, g);
  text(So, "HAMEETMAN CENTER", 111.9, S + 0.5, 0.36, 0.05, "#4b4a4c", {
    gap: 0.5,
  });

  // west stair hall: two storeys of glass behind vertical fins
  box(86.1, lo, 55.5, 87.8, R0, 64.2, C.white);
  const Wb = face("x", 86.1, -1);
  for (let i = 0; i < 5; i++)
    for (const [p, q, g] of [
      [F + 0.1, S - 0.2, 0.6],
      [S, S + 3.4, 0.5],
      [S + 3.5, R0 - 0.5, 0.35],
    ])
      fquad(
        Wb,
        55.9 + i * 1.6,
        p,
        57.4 + i * 1.6,
        q,
        0.04,
        i % 2 ? C.glass : "#4b5c66",
        g * (0.6 + 0.7 * rnd()),
      );
  for (let i = 0; i <= 10; i++)
    fbox(
      Wb,
      55.75 + i * 0.81,
      F,
      0,
      55.87 + i * 0.81,
      R0 - 0.3,
      0.4,
      "#d9d3c7",
    );
  box(85.7, R0 - 0.4, 55.5, 87.8, R, 64.2, C.white);
  box(85.6, S - 0.25, 60.6, 86.1, S, 63.4, C.dark);

  // ---- ground floor: solid parts, then glass lines with real rooms behind them
  box(87.8, lo, 39.3, 91, S, 63.4, C.white);
  box(87.4, lo, 63.4, 97, S, 78.6, C.white);
  box(97, lo, 63.4, 102.4, S, 74.2, "#d8cdb8", 0.12);
  box(87.8, lo, 36.2, 94.7, L - 0.02, 39.3, C.white);
  box(117.4, lo, 64.9, 121.2, S, 78.6, C.slate);
  box(117.4, lo, 63.4, 118.1, S, 64.9, C.slate);
  box(120.5, lo, 63.4, 121.2, S, 64.9, C.slate); // passage pier, with the old fireplace bricks in a niche
  box(118.1, lo, 64.6, 120.5, S, 64.95, C.brick);
  for (let i = 0; i < 9; i++)
    fquad(
      face("z", 64.6, -1),
      118.1,
      F + 0.3 + i * 0.4,
      120.5,
      F + 0.34 + i * 0.4,
      0.03,
      "#c78a6c",
    );
  box(118.8, F, 64.5, 119.8, F + 0.9, 64.6, "#33251f");
  box(118.5, F + 1.05, 64.4, 120.1, F + 1.2, 64.62, "#d8c7a6");
  fbox(face("z", 78.6, 1), 118.9, F + 1.2, 0, 119.9, F + 1.9, 0.05, "#73552f");
  flat(91, 37, 105.1, 63.4, S - 0.04, C.ceiling, 0.05);
  flat(105.1, 36.2, 105.7, 63.4, S - 0.04, C.soffit);
  flat(94.7, 36.2, 105.1, 37, S - 0.04, C.soffit);
  flat(105.7, 63.4, 117.4, 78.6, S - 0.04, C.soffit, 0.1);
  flat(97, 74.2, 105.7, 78.6, S - 0.05, C.ceiling, 0.1);
  flat(102.4, 63.4, 105.7, 74.2, S - 0.05, C.ceiling, 0.1);
  flat(117.4, 63.4, 121.2, 64.9, S - 0.04, C.soffit);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = 107.4 + i * 2.7,
        z = 65.5 + j * 3.6 + (i % 2) * 1.2;
      box(x - 0.07, S - 0.12, z - 0.8, x + 0.07, S - 0.06, z + 0.8, C.cream, 1);
    }
  const glaze = (f, a0, a1, n, d, top = S) => {
    const w = (a1 - a0) / n;
    for (let i = 0; i <= n; i++)
      fbox(
        f,
        a0 + i * w - 0.045,
        F - 0.2,
        d - 0.08,
        a0 + i * w + 0.045,
        top - 0.05,
        d + 0.08,
        C.dark,
      );
    fbox(f, a0, top - 0.2, d - 0.07, a1, top - 0.04, d + 0.07, C.dark);
    fbox(f, a0, F - 0.3, d - 0.07, a1, F + 0.1, d + 0.07, C.dark);
  };
  glaze(E, 37, 63.4, 16, -0.65);
  glaze(N, 101.5, 105.05, 3, -0.75);
  glaze(N, 94.8, 98.1, 3, -0.75);
  glaze(E, 63.5, 78.2, 8, -0.15);
  glaze(So, 97, 105.5, 5, -0.4);
  box(105.1, F, 62.9, 105.6, S, 63.5, C.dark);
  flat(91, 37, 105.1, 63.4, F, C.floor, 0.12);
  flat(97, 63.4, 105.7, 78.4, F, C.floor, 0.12);
  fquad(face("x", 91, 1), 39.4, F, 63.2, S - 0.1, 0.02, "#eadfca", 0.22);
  fquad(face("z", 39.3, 1), 91, F, 94.7, S - 0.1, 0.02, "#eadfca", 0.22);
  fquad(face("x", 94.7, 1), 37, F, 39.3, S - 0.1, 0.02, "#eadfca", 0.22);
  box(91, lo, 63.2, 105.1, S, 63.4, "#e4dac6", 0.25);
  for (const [f, a, n, d] of [
    [face("z", 74.2, 1), 97.2, 5, 0.1],
    [face("x", 102.4, 1), 64.2, 6, 0.1],
  ])
    for (let i = 0; i < n; i++) {
      const p = a + i * 1.6;
      fbox(f, p, F, 0, p + 1.45, F + 2.3, 0.35, C.wood, 0.1);
      for (let k = 0; k < 4; k++)
        fbox(
          f,
          p + 0.08,
          F + 0.25 + k * 0.52,
          0.3,
          p + 1.37,
          F + 0.58 + k * 0.52,
          0.42,
          ["#d9662b", "#4a6a78", "#e8dcc2", "#8f2b26", "#c79a4a"][
            (i * 3 + k * 2) % 5
          ],
          0.4,
        );
    }

  // ---- the red door: a portal pushed out through the glass
  const px0 = 98.1,
    px1 = 101.5,
    pz = 34.9,
    gz = 36.95,
    ph = F + 3.35,
    jw = 0.5;
  box(px0, lo, pz, px0 + jw, ph, gz + 0.1, C.red, 0.02);
  box(px1 - jw, lo, pz, px1, ph, gz + 0.1, C.red, 0.02);
  box(px0, ph - 0.62, pz, px1, ph, gz + 0.1, C.red, 0.02);
  box(px0, ph - 0.64, pz + 0.9, px1, ph - 0.6, gz, C.redDeep);
  flat(px0 + jw, pz, px1 - jw, gz, ph - 0.66, C.redDeep, 0.25);
  const side = face("x", px1, 1),
    front = face("z", pz, -1),
    y0 = F + 1.55;
  fquad(side, pz, y0 - 0.04, gz, y0, 0.03, C.redDeep);
  fquad(face("x", px0, -1), pz, y0 - 0.04, gz, y0, 0.03, C.redDeep);
  for (const a of [px0, px1 - jw])
    fquad(front, a, y0 - 0.04, a + jw, y0, 0.03, C.redDeep);
  text(side, "RED", (pz + gz) / 2, F + 2.55, 0.46, 0.04, C.cream, {
    t: 0.17,
    glow: 0.35,
  });
  text(side, "DOOR", (pz + gz) / 2, F + 1.85, 0.46, 0.04, C.cream, {
    t: 0.17,
    glow: 0.35,
  });
  text(front, "RED DOOR", (px0 + px1) / 2, ph - 0.47, 0.32, 0.04, C.cream, {
    t: 0.17,
    glow: 0.5,
  });
  const leaf = part(() => {
    box(0, 0.02, -0.04, 1.18, 2.66, 0.04, C.dark);
    for (const [p, q] of [
      [0.28, 1.12],
      [1.28, 2.5],
    ]) {
      fquad(face("z", 0.04, 1), 0.14, p, 1.04, q, 0.02, "#7d96a0", 0.5);
      fquad(face("z", -0.04, -1), 0.14, p, 1.04, q, 0.02, "#7d96a0", 0.5);
    }
    box(0.95, 1, -0.12, 1.03, 1.5, -0.08, C.steel);
  });
  put(leaf, px0 + jw, F, gz - 0.1, 0);
  put(leaf, px1 - jw, F, gz - 0.1, Math.PI * 0.55); // one leaf stands open
  box(px0 + jw, ph - 2.75 + 2.1, gz - 0.16, px1 - jw, ph - 0.55, gz, C.dark);
  box(
    px0 + 0.7,
    F - 0.08,
    pz - 1.5,
    px1 - 0.7,
    heightAt(99.8, 34) + 0.05,
    pz - 0.1,
    "#2e2d30",
  );
  flat(
    px0 + 0.78,
    pz - 1.42,
    px1 - 0.78,
    pz - 0.18,
    heightAt(99.8, 34) + 0.07,
    "#d98a34",
  );
  flat(
    px0 + 0.86,
    pz - 1.34,
    px1 - 0.86,
    pz - 0.26,
    heightAt(99.8, 34) + 0.09,
    "#2e2d30",
  );
  box(
    px0 + jw + 0.4,
    ph - 0.7,
    pz + 0.5,
    px1 - jw - 0.4,
    ph - 0.66,
    pz + 0.62,
    C.cream,
    1,
  );
  lamps.push({ x: 99.8, y: F + 2.5, z: 35 });
  solid(px0, pz, px0 + jw, gz + 0.2, lo, ph);
  solid(px1 - jw, pz, px1, gz + 0.2, lo, ph);
  solid(px0 + jw, pz, px1 - jw, gz + 0.2, ph - 0.6, ph);
  solid(px0 + jw, pz + 0.3, px1 - jw, gz + 0.3, lo, F);
  const gy = (x, z) => heightAt(x, z),
    aFrame = part(() => {
      for (const s of [-1, 1]) {
        poly(
          [
            [-0.32, 0, s * 0.3],
            [0.32, 0, s * 0.3],
            [0.32, 1.05, s * 0.04],
            [-0.32, 1.05, s * 0.04],
          ],
          C.teakDark,
        );
        poly(
          [
            [-0.26, 0.14, s * 0.29],
            [0.26, 0.14, s * 0.29],
            [0.26, 0.98, s * 0.085],
            [-0.26, 0.98, s * 0.085],
          ],
          "#2f3331",
        );
        for (let i = 0; i < 4; i++) {
          const y = 0.82 - i * 0.15,
            z = s * (0.335 - y * 0.25);
          poly(
            [
              [-0.18, y, z],
              [0.18 - (i % 3) * 0.07, y, z],
              [0.18 - (i % 3) * 0.07, y + 0.05, z - s * 0.012],
              [-0.18, y + 0.05, z - s * 0.012],
            ],
            i ? "#efe6d0" : "#f07a4a",
          );
        }
      }
    });
  put(aFrame, 102.6, gy(102.6, 35) + 0.02, 35, 0.5);

  // ---- inside the cafe: white island under a floating canopy, fridge wall, long timber table, sofas
  box(94.6, F, 41.5, 98.6, F + 1.08, 42.2, "#f3efe6", 0.2);
  box(94.6, F, 45.6, 98.6, F + 1.08, 46.3, "#f3efe6", 0.2);
  box(97.9, F, 42.2, 98.6, F + 1.08, 45.6, "#f3efe6", 0.2);
  box(94.5, F + 1.08, 41.4, 98.7, F + 1.14, 46.4, "#d9d4ca", 0.15);
  fquad(face("x", 98.6, 1), 43, F + 0.5, 45, F + 0.62, 0.04, C.red, 0.3);
  text(face("x", 98.6, 1), "CAFE", 44, F + 0.7, 0.22, 0.04, C.red, { t: 0.18 });
  box(95, F + 1.14, 41.7, 96.1, F + 1.6, 42.2, C.steel, 0.1);
  box(96.5, F + 1.14, 41.7, 97, F + 1.75, 42.1, C.dark);
  box(97.8, F + 1.14, 43, 98.5, F + 1.55, 44.8, "#f2d7a0", 0.75);
  box(97.9, F + 1.14, 45.2, 98.2, F + 1.5, 45.6, C.dark);
  box(94, S - 1.15, 40.8, 99.4, S - 0.98, 47, "#f3efe6", 0.3);
  for (const z of [41.6, 43.9, 46.2])
    box(94.4, S - 1.22, z - 0.06, 99, S - 1.16, z + 0.06, C.cream, 1);
  for (const [x, z] of [
    [94.5, 41.3],
    [98.9, 41.3],
    [94.5, 46.5],
    [98.9, 46.5],
  ])
    box(x - 0.02, S - 1, z - 0.02, x + 0.02, S, z + 0.02, C.dark);
  for (let i = 0; i < 6; i++) {
    const z = 41 + i * 1.5;
    box(91, F, z, 91.7, F + 2.3, z + 1.42, C.steel);
    box(91.7, F + 0.3, z + 0.08, 91.74, F + 2.1, z + 1.34, "#cfd9d4", 0.75);
    for (let k = 0; k < 4; k++)
      box(
        91.74,
        F + 0.42 + k * 0.42,
        z + 0.14,
        91.78,
        F + 0.66 + k * 0.42,
        z + 1.28,
        ["#d9662b", "#6b8f4a", "#c7a14a", "#a33b34"][(k + i) % 4],
        0.5,
      );
  }
  add(
    new THREE.CylinderGeometry(0.42, 0.42, 24, 10)
      .rotateX(Math.PI / 2)
      .translate(101, S - 0.75, 50),
    "#5a5553",
    0.03,
  );
  for (let i = 0; i < 6; i++)
    for (const x of [93.6, 103.3])
      box(
        x - 0.06,
        S - 0.6,
        48 + i * 2.5 - 0.7,
        x + 0.06,
        S - 0.53,
        48 + i * 2.5 + 0.7,
        C.cream,
        1,
      );
  const chair = part(() => {
    const c = C.teak;
    for (const s of [-1, 1]) {
      box(s * 0.23 - 0.028, 0, -0.24, s * 0.23 + 0.028, 0.95, -0.185, c);
      box(s * 0.23 - 0.028, 0, 0.19, s * 0.23 + 0.028, 0.62, 0.245, c);
      box(s * 0.23 - 0.03, 0.6, -0.2, s * 0.23 + 0.03, 0.64, 0.25, c);
    }
    box(-0.25, 0.4, -0.24, 0.25, 0.45, 0.25, c);
    box(-0.23, 0.85, -0.235, 0.23, 0.95, -0.19, c);
    for (let i = -1.5; i <= 1.5; i++)
      box(
        i * 0.105 - 0.028,
        0.45,
        -0.225,
        i * 0.105 + 0.028,
        0.86,
        -0.2,
        C.teakDark,
      );
  });
  const stool = part(() => {
    box(-0.2, 0.66, -0.2, 0.2, 0.7, 0.2, "#f0ebe0", 0.08);
    box(-0.2, 0.7, -0.2, 0.2, 1, -0.16, "#f0ebe0", 0.08);
    for (const [x, z] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ])
      box(x - 0.015, 0, z - 0.015, x + 0.015, 0.66, z + 0.015, C.steel);
  });
  box(101, F + 0.68, 39.6, 102.3, F + 0.76, 45.8, C.wood, 0.05);
  for (const z of [40.2, 45.2])
    box(101.2, F, z - 0.1, 102.1, F + 0.68, z + 0.1, C.wood);
  for (let i = 0; i < 5; i++) {
    put(chair, 100.75, F, 40.4 + i * 1.15, Math.PI / 2);
    put(chair, 102.55, F, 40.4 + i * 1.15, -Math.PI / 2);
  }
  for (const z of [41.5, 44])
    cyl(101.65, F + 0.76, z, 0.06, 0.05, 0.18, 8, C.bulb, 1);
  const sofa = (x0, z0, x1, z1, bx0, bz0, bx1, bz1) => {
    box(x0, F + 0.08, z0, x1, F + 0.45, z1, C.sofa, 0.05);
    box(bx0, F + 0.45, bz0, bx1, F + 0.85, bz1, C.sofa, 0.05);
    solid(x0, z0, x1, z1, F, F + 0.5);
  };
  sofa(94, 51, 97.4, 52, 94, 51, 97.4, 51.28);
  sofa(94, 55.4, 97.4, 56.4, 94, 56.12, 97.4, 56.4);
  sofa(93, 52.3, 94, 55.1, 93, 52.3, 93.28, 55.1);
  box(95, F, 53.3, 96.6, F + 0.4, 54.2, "#55504e");
  for (const [x, z, c] of [
    [94.5, 51.4, C.coral],
    [97, 56, "#8a7a9a"],
    [93.4, 54.7, "#d9a441"],
  ])
    box(x - 0.2, F + 0.46, z - 0.1, x + 0.2, F + 0.82, z + 0.12, c);
  for (const z of [49.4, 53, 56.8, 60.4]) {
    cyl(103.4, F + 1, z, 0.4, 0.4, 0.04, 12, "#8a8580");
    cyl(103.4, F, z, 0.04, 0.04, 1, 6, C.steel);
    for (const [dx, dz, r] of [
      [0, 0.72, Math.PI],
      [0, -0.72, 0],
      [-0.72, 0, Math.PI / 2],
    ])
      put(stool, 103.4 + dx, F, z + dz, r);
  }
  for (const [x, z] of [
    [95.2, 53.7],
    [99.6, 57.5],
    [101.6, 43],
  ]) {
    box(x - 0.01, S - 1.2, z - 0.01, x + 0.01, S, z + 0.01, C.dark);
    cyl(x, S - 1.42, z, 0.42, 0.12, 0.22, 12, "#fbf3e2", 0.9);
    cyl(x, S - 1.5, z, 0.16, 0.26, 0.08, 10, "#fbf3e2", 1);
  }
  for (const z of [39.5, 49, 58])
    box(91.02, F + 2.75, z - 0.5, 91.1, F + 3.3, z + 0.5, C.redDeep, 0.2);

  // ---- north stair to the upper loggia
  const n = 24,
    sx = 93.9,
    run = 0.258,
    rise = (L - F) / n;
  for (let i = 0; i < n; i++) {
    const x = sx - i * run;
    box(
      i < n - 1 ? x - run - 0.03 : x - run + 0.02,
      lo,
      34.42,
      x,
      F + (i + 1) * rise,
      36.2,
      i % 2 ? "#5b585a" : "#646163",
    );
    if (i % 2) solid(x - run, 34.4, x + run, 36.2, lo, F + (i + 1) * rise);
  }
  const ex = sx - n * run;
  box(86.3, L - 0.35, 34.4, ex, L, 36.2, C.floor);
  box(86.3, L - 0.35, 36.2, 87.8, L - 0.02, 39.3, C.white);
  flat(86.3, 36.2, 94.7, 39.3, L + 0.02, C.floor);
  box(86.3, L, 39.2, 87.8, R - 2.6, 39.45, C.white);
  box(ex - 0.12, lo, 34.4, ex, L - 0.35, 36.2, C.white);
  box(86, lo, 34.1, 86.3, R - 1, 39.3, C.white);
  solid(86, 34.1, 86.3, 39.3, lo, R - 1);
  solid(86.3, 34.4, ex, 36.2, L - 0.4, L);
  solid(86.3, 36.2, 94.7, 39.3, lo, L);
  const Ny = (z) =>
    [
      [sx + 0.3, lo],
      [sx + 0.3, F + 1],
      [ex, L + 1],
      [86.3, L + 1],
      [86.3, L - 0.35],
      [ex, L - 0.35],
      [ex, lo],
    ].map(([x, y]) => [x, y, z]); // sloping white balustrade
  for (const z of [34.1, 34.4]) {
    const p = Ny(z);
    poly([p[0], p[1], p[2], p[5], p[6]], C.white);
    poly([p[2], p[3], p[4], p[5]], C.white);
  }
  const pa = Ny(34.1),
    pb = Ny(34.4);
  for (const i of [0, 1, 2, 4, 5])
    poly([pa[i], pa[i + 1], pb[i + 1], pb[i]], C.white);
  for (let i = 0; i < 6; i++) {
    const x = sx + 0.3 - i * 1.08;
    solid(x - 1.08, 34.1, x, 34.4, lo, F + 1 + ((i + 0.5) * (L - F)) / 6);
  }
  solid(86.3, 34.1, ex, 34.4, L - 0.4, L + 1);
  box(86, R - 2.6, 34.1, 94.7, R - 1, 39.3, C.white);
  flat(86.3, 34.2, 94.68, 39.3, R - 2.64, "#dcae7c", 0.22);
  solid(86, 34.1, 94.7, 39.3, R - 2.6, R - 1);
  for (let i = 0; i < 4; i++)
    box(
      87.4 + i * 1.9,
      R - 2.7,
      36.6,
      87.6 + i * 1.9,
      R - 2.64,
      36.8,
      C.cream,
      1,
    );
  cyl(90.4, L, 36.5, 0.09, 0.09, R - 2.6 - L, 8, C.dark);
  const Lg = face("z", 39.3, -1);
  fquad(Lg, 91.2, L + 0.05, 94.4, L + 2.9, 0.05, C.glass, 0.7);
  for (const a of [91.2, 92.8, 94.4])
    fbox(Lg, a - 0.05, L, 0.02, a + 0.05, L + 2.95, 0.12, C.dark);
  fbox(Lg, 91.2, L + 2.85, 0.02, 94.4, L + 2.97, 0.12, C.dark);
  for (let i = 0; i < 7; i++)
    fbox(
      Lg,
      86.9 + i * 0.58,
      L + 0.3,
      0,
      87.1 + i * 0.58,
      R - 3,
      0.25,
      "#fbf6ea",
      0.1,
    );
  for (const [z, d] of [
    [36.14, 0.05],
    [34.46, 0.05],
  ]) {
    const a = [sx, F + 0.95, z],
      c = [ex, L + 0.95, z],
      e = 0.03;
    poly(
      [
        [a[0], a[1] - e, a[2]],
        [c[0], c[1] - e, c[2]],
        [c[0], c[1] + e, c[2]],
        [a[0], a[1] + e, a[2]],
      ],
      C.dark,
    );
    poly(
      [
        [a[0], a[1], a[2] - d],
        [c[0], c[1], c[2] - d],
        [c[0], c[1], c[2]],
        [a[0], a[1], a[2]],
      ],
      C.dark,
    );
  }

  // ---- the patio: teak sets under coral umbrellas, young sycamores, boulders, strings of bulbs
  const brolly = part(() => {
    const k = 8,
      r = 1.62,
      P = (i, q, y) => {
        const a = (i / k) * Math.PI * 2;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      };
    for (let i = 0; i < k; i++) {
      poly(
        [
          P(i, 0.2, 2.82),
          P(i + 1, 0.2, 2.82),
          P(i + 1, r, 2.28),
          P(i, r, 2.28),
        ],
        i % 2 ? C.coral : "#f27d55",
        0.05,
      );
      poly(
        [P(i, r, 2.28), P(i + 1, r, 2.28), P(i + 1, r, 2.14), P(i, r, 2.14)],
        C.coralDeep,
      );
      poly([[0, 2.96, 0], P(i, 0.3, 2.84), P(i + 1, 0.3, 2.84)], C.coral);
    }
    cyl(0, 0, 0, 0.028, 0.028, 2.95, 6, C.dark);
  });
  const table = part(() => {
    cyl(0, 0.7, 0, 0.62, 0.62, 0.05, 14, C.teak);
    for (const s of [0, 1]) {
      const a = s ? 0.06 : 0.5,
        d = s ? 0.5 : 0.06;
      box(-a, 0.62, -d, a, 0.7, d, C.teakDark);
      box(-a, 0, -d, a, 0.08, d, C.teakDark);
    }
    for (const [x, z] of [
      [0.22, 0],
      [-0.22, 0],
      [0, 0.22],
      [0, -0.22],
    ])
      box(x - 0.05, 0.08, z - 0.05, x + 0.05, 0.62, z + 0.05, C.teak);
    cyl(0.2, 0.75, 0.12, 0.055, 0.045, 0.14, 8, C.bulb, 1);
  });
  for (const [x, z, r] of [
    [108.2, 40, 0.4],
    [108.1, 45.4, 0.9],
    [108.4, 50.8, 0.2],
    [108.1, 56.4, 0.7],
    [113, 41.6, 1.2],
    [112.6, 47, 0.1],
    [121.6, 40.6, 0.5],
    [122.4, 46.2, 1],
    [121.4, 52.6, 0.3],
    [123.4, 57.4, 0.8],
  ]) {
    const y = gy(x, z) + 0.02;
    put(table, x, y, z, r);
    put(brolly, x, y, z, r * 1.7);
    for (let i = 0; i < 4; i++) {
      const a = r + 0.4 + (i * Math.PI) / 2 + (rnd() - 0.5) * 0.3,
        q = 0.95 + rnd() * 0.18;
      put(
        chair,
        x + Math.sin(a) * q,
        y,
        z + Math.cos(a) * q,
        a + Math.PI + (rnd() - 0.5) * 0.3,
      );
    }
    const o = [];
    for (let i = 0; i < 6; i++)
      o.push([
        x + Math.cos((i * Math.PI) / 3) * 0.62,
        z + Math.sin((i * Math.PI) / 3) * 0.62,
      ]);
    solids.push({ rings: [o], base: y - 1, top: y + 0.76 });
    lamps.push({ x, y: y + 1.1, z });
  }
  const rock = (x, z, a, h, d, ry) => {
    const g = new THREE.IcosahedronGeometry(1, 1),
      p = g.attributes.position,
      seen = {};
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`,
        s = (seen[k] ??= 0.82 + rnd() * 0.3);
      p.setXYZ(
        i,
        p.getX(i) * s * a,
        Math.min(0.72, p.getY(i) * s) * h,
        p.getZ(i) * s * d,
      );
    }
    g.rotateY(ry).translate(x, gy(x, z) + h * 0.3, z);
    g.computeVertexNormals();
    add(g, C.rock);
    const m = Math.min(a, d) * 0.72;
    solid(x - m, z - m, x + m, z + m, gy(x, z) - 1, gy(x, z) + h * 0.95);
  };
  rock(125.3, 51.3, 1.7, 0.95, 1.15, 0.4);
  rock(119.4, 60.6, 0.95, 0.7, 0.8, 1.1);
  rock(121.3, 61.6, 0.7, 0.5, 0.6, 0.2);
  const trees = [
    [112.4, 53.6, 0.62],
    [116.4, 56.8, 0.55],
    [119.6, 48.6, 0.6],
  ];
  for (const [x, z] of trees) {
    const y = gy(x, z) + 0.05;
    flat(x - 1.1, z - 1.1, x + 1.1, z + 1.1, y, C.gravel);
  }
  // round planter with the big sycamore, across the walk from the door
  const cx = 109.5,
    cz = 18.4,
    cr = 2.3,
    cy = gy(cx, cz),
    ring = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      c = ((i + 1) / 20) * Math.PI * 2,
      P = (t, r, y) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r];
    poly(
      [
        P(a, cr, cy - 0.6),
        P(c, cr, cy - 0.6),
        P(c, cr, cy + 0.48),
        P(a, cr, cy + 0.48),
      ],
      "#d3c6ac",
    );
    poly(
      [
        P(a, cr, cy + 0.48),
        P(c, cr, cy + 0.48),
        P(c, cr - 0.4, cy + 0.48),
        P(a, cr - 0.4, cy + 0.48),
      ],
      "#e2d7bf",
    );
    poly(
      [
        [cx, cy + 0.42, cz],
        P(a, cr - 0.38, cy + 0.36),
        P(c, cr - 0.38, cy + 0.36),
      ],
      "#7a5a40",
    );
    ring.push([P(a, cr, 0)[0], P(a, cr, 0)[2]]);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3,
      r = 1.45,
      s = 0.35 + rnd() * 0.15;
    add(
      new THREE.IcosahedronGeometry(s, 1)
        .scale(1, 0.8, 1)
        .translate(cx + Math.cos(a) * r, cy + 0.5, cz + Math.sin(a) * r),
      i % 3 ? C.leaf : "#b5683c",
    );
  }
  solids.push({ rings: [ring], base: cy - 1, top: cy + 0.48 });

  const strand = (a, c, sag, k) => {
    let prev = a;
    for (let i = 1; i <= k; i++) {
      const t = i / k,
        p = [0, 1, 2].map((j) => a[j] + (c[j] - a[j]) * t);
      p[1] -= sag * 4 * t * (1 - t);
      poly(
        [
          prev,
          p,
          [p[0], p[1] + 0.025, p[2]],
          [prev[0], prev[1] + 0.025, prev[2]],
        ],
        C.dark,
      );
      if (i < k)
        add(
          new THREE.OctahedronGeometry(0.085).translate(
            p[0],
            p[1] - 0.09,
            p[2],
          ),
          C.bulb,
          1,
        );
      prev = p;
    }
  };
  const posts = [
    [118.6, 37.6],
    [119, 45],
    [119, 54.6],
    [118.6, 62],
  ];
  for (const [x, z] of posts) {
    const y = gy(x, z);
    cyl(x, y - 0.3, z, 0.05, 0.04, 4.9, 6, C.dark);
    cyl(x, y - 0.1, z, 0.2, 0.16, 0.35, 8, C.dark);
    solid(x - 0.12, z - 0.12, x + 0.12, z + 0.12, y - 1, y + 4.5);
  }
  const top = (i, d = 4.5) => [posts[i][0], gy(...posts[i]) + d, posts[i][1]],
    wall = (z) => [105.74, S + 0.75, z];
  strand(wall(38), top(0), 0.7, 15);
  strand(wall(40.2), top(1), 0.8, 15);
  strand(wall(49.2), top(1), 0.75, 15);
  strand(wall(50), top(2), 0.75, 15);
  strand(wall(58.6), top(2), 0.75, 15);
  strand(wall(60), top(3), 0.7, 15);
  strand(top(0), top(1), 0.4, 8);
  strand(top(1), top(2), 0.5, 10);
  strand(top(2), top(3), 0.4, 8);
  for (const z of [40, 49.4, 58.7]) {
    fbox(E, z - 0.22, S + 0.95, 0, z + 0.22, S + 1.1, 0.32, C.dark);
    fquad(E, z - 0.16, S + 0.9, z + 0.16, S + 0.94, 0.28, C.bulb, 1);
    box(105.75, S + 0.9, z - 0.16, 105.98, S + 0.94, z + 0.16, C.bulb, 1);
    wash(E, z, S + 0.85, 1.9, 1.2, 0.02, C.white, 0.45);
    lamps.push({ x: 107.2, y: S + 0.9, z });
  }
  for (const x of [106.9, 117]) {
    fbox(So, x - 0.15, S + 0.5, 0, x + 0.15, S + 0.65, 0.3, C.dark);
  }
  lamps.push(
    { x: 108.5, y: S - 0.3, z: 71 },
    { x: 114.5, y: S - 0.3, z: 71 },
    { x: 111.5, y: S - 0.3, z: 66 },
    { x: 111.5, y: S - 0.3, z: 77 },
    { x: 119.3, y: F + 2.4, z: 62.6 },
    { x: 90.4, y: L + 3.5, z: 37 },
  );
  for (let i = 0; i < 5; i++) {
    const z = 49 + i * 1.1,
      y = gy(82.2, z);
    for (const s of [-0.35, 0.35])
      box(
        82.2 + s - 0.025,
        y,
        z - 0.025,
        82.2 + s + 0.025,
        y + 0.85,
        z + 0.025,
        C.dark,
      );
    box(81.85, y + 0.8, z - 0.025, 82.55, y + 0.85, z + 0.025, C.dark);
  } // bike racks

  // ---- what blocks the player: closed rooms are the footprint, glass lines are thin, the storey above is a lid
  b.rings = [
    [
      [87.8, 39.3],
      [91, 39.3],
      [91, 63.2],
      [105.7, 63.2],
      [105.7, 78.6],
      [87.4, 78.6],
      [87.4, 64.2],
      [85.7, 64.2],
      [85.7, 55.5],
      [87.8, 55.5],
    ],
  ];
  b.top = R0;
  solids.push({
    rings: [
      [
        [94.7, 36.2],
        [105.7, 36.2],
        [105.7, 63.4],
        [121.2, 63.4],
        [121.2, 78.6],
        [87.4, 78.6],
        [87.4, 63.4],
        [87.8, 63.4],
        [87.8, 39.3],
        [94.7, 39.3],
      ],
    ],
    base: S - 0.05,
    top: R0,
  });
  solid(94.6, 36.75, px0 + 0.1, 37.15, lo, S);
  solid(px1 - 0.1, 36.75, 105.25, 37.15, lo, S);
  solid(104.85, 37, 105.25, 63.4, lo, S);
  solid(117.4, 63.4, 121.2, 78.6, lo, S);
  solid(91, 37, 105, 63.4, lo, F);
  solid(94.5, 41.4, 98.7, 46.4, F, F + 1.14);
  solid(101, 39.6, 102.3, 45.8, F, F + 0.76);
  for (const z of [49.4, 53, 56.8, 60.4])
    solid(103.1, z - 0.3, 103.7, z + 0.3, F, F + 1.04);

  const mesh = new THREE.Mesh(mergeGeometries(geos), material);
  mesh.userData = {
    solids,
    lamps,
    trees: [
      ...trees.map(([x, z, s]) => ({ x, z, kind: "broad", s })),
      { x: cx, z: cz, kind: "broad", s: 1.15 },
    ],
    keep: [
      [rect(84, 32, 129.6, 81)],
      [
        [
          [84, 78],
          [119, 78],
          [119, 92],
          [98, 92],
        ],
      ],
      [rect(105.5, 14.5, 113.5, 22.5)],
      [
        [
          [84, 33],
          [114, 33],
          [128, 8],
          [114, 2],
          [90, 12],
        ],
      ],
    ],
    paint: [
      {
        rings: [
          [
            [84.6, 31.4],
            [128.9, 31.4],
            [128.9, 78.4],
            [105, 78.4],
            [105, 60],
            [104, 37.5],
            [84.6, 37.5],
          ],
        ],
        color: C.concrete,
        under: true,
      },
      {
        rings: [
          [
            [103.6, 78],
            [119.4, 78],
            [119.4, 80.5],
            [121.5, 91.4],
            [99.5, 91.4],
            [102.6, 83],
          ],
        ],
        color: C.concrete,
        under: true,
      },
      { rings: [rect(87, 37, 121, 78.4)], color: "#b9b0a2" },
    ],
    spots: {
      redDoor: { x: 99.8, y: heightAt(99.8, 31.4), z: 31.4, yaw: Math.PI },
      redDoorPatio: {
        x: 115.2,
        y: heightAt(115.2, 44),
        z: 44,
        yaw: Math.PI / 2,
      },
    },
  };
  return mesh;
}
