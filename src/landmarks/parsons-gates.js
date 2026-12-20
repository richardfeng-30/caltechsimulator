// Parsons-Gates Hall of Administration (Elmer Grey and Bertram Goodhue, 1917), the oldest building on campus: white plaster
// on a raised basement, nine bays of shuttered windows under iron balconies, a carved stone portal, and a double stair.
// Also the arcade that runs past its south end to Dabney Hall. Plan from OSM and aerial views, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const WALL = "#ebe2cd",
  BASE = "#e2d6bd",
  STONE = "#c3b491",
  DEEP = "#ab9c7b",
  CAP = "#d2c5a6",
  IRON = "#2b2c2b",
  WHITE = "#f0eadb",
  PANE = "#566168",
  STEP = "#b7ad99",
  ARC = "#e6d6b4";

export default function build(ctx) {
  const {
      THREE,
      building: rec,
      heightAt: y,
      material,
      water,
      body,
      spray,
    } = ctx,
    K = kit(ctx, 131),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, tube, night, rnd, lantern, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const X0 = -92,
    X1 = -74.2,
    Z0 = 28.5,
    Z1 = 67.5,
    ZC = 48,
    b = y(-72, ZC),
    F = b + 2.3,
    COR = b + 11,
    PAR = b + 12.5,
    R = rect(X0, Z0, X1, Z1);
  rec.plan = rec.rings;
  rec.rings = [R];
  rec.base = b;
  rec.top = PAR - 0.7;
  rec.pitch = 0;
  rec.roofAt = () => rec.top;

  // ---- walls: basement lights, tall windows with a shallow arch, french doors above them
  const E = frame(X1, Z1, "E"),
    N = frame(X1, Z0, "N"),
    bays = {
      E: [0, 1, 2, 3, 5, 6, 7, 8].map((i) => 19.5 + (i - 4) * 3.95),
      N: [5.2, 8.9, 12.6],
      S: [5.2, 8.9, 12.6],
      W: Array.from({ length: 8 }, (_, i) => 4.2 + i * 4.37),
    },
    fancy = { E: 1, N: 1 };
  const es = H.walls([R], {
    self: rec,
    foot: b - 2,
    top: PAR,
    col: WALL,
    at: (e) =>
      bays[e.side]
        .filter((u) => e.open(u))
        .flatMap((u) => [
          {
            u,
            y: b + 0.55,
            w: 1.5,
            h: 1.05,
            d: 0.25,
            mx: 1,
            pane: PANE,
            bar: WHITE,
            g: night(),
          },
          {
            u,
            y: F + 0.55,
            w: 1.75,
            h: 2.95,
            d: fancy[e.side] ? 0.42 : 0.2,
            mx: 2,
            my: 3,
            pane: PANE,
            bar: WHITE,
            g: night(),
          },
          {
            u,
            y: b + 6.8,
            w: 1.3,
            h: 2.6,
            d: fancy[e.side] ? 0.42 : 0.2,
            mx: 1,
            my: 3,
            pane: PANE,
            bar: WHITE,
            g: night(),
          },
        ])
        .concat(
          e.side === "E"
            ? [
                {
                  u: 19.5,
                  y: F,
                  w: 2,
                  h: 3.6,
                  arch: 1,
                  d: 1,
                  mx: 3,
                  my: 4,
                  pane: "#33291f",
                  bar: "#1f1a16",
                  rev: STONE,
                  g: 0.25,
                },
                {
                  u: 19.5,
                  y: b + 7.6,
                  w: 1.05,
                  h: 1.75,
                  d: 0.4,
                  mx: 1,
                  my: 2,
                  pane: PANE,
                  bar: WHITE,
                },
              ]
            : e.side === "N"
              ? [1.9, 15.9].flatMap((u) => [
                  {
                    u,
                    y: b + 3.4,
                    w: 0.7,
                    h: 1.6,
                    d: 0.2,
                    mx: 0,
                    pane: PANE,
                    sur: 0.12,
                    flat: 1,
                    sc: STONE,
                  },
                  {
                    u,
                    y: b + 7.2,
                    w: 0.7,
                    h: 1.2,
                    d: 0.2,
                    pane: PANE,
                    sur: 0.12,
                    flat: 1,
                    sc: STONE,
                  },
                ])
              : [],
        ),
  });
  H.band(es, b - 2, F - 0.12, 0.1, BASE, { open: "sb" });
  H.band(es, F - 0.12, F + 0.12, 0.18, CAP);
  H.band(es, COR - 0.95, COR - 0.83, 0.07, CAP);
  H.band(es, COR - 0.3, COR, 0.22, CAP);
  H.band(es, COR, COR + 0.28, 0.5, CAP);
  H.band(es, PAR - 0.12, PAR, 0.08, CAP);
  H.flat([R], PAR - 0.7, PAR, { trim: CAP });
  const dress = (f, u) => {
    // stone round a ground-floor window, the corbelled balcony it carries, and the door onto it
    const t = F + 3.5;
    for (const s of [-1, 1]) {
      const a = u + s * 0.875,
        o = u + s * 1.3;
      slab(f, Math.min(a, o), Math.max(a, o), F + 0.5, t, 0, 0.1, STONE);
      tri(
        f.at(a, t, -0.18),
        f.at(a, t - 0.42, -0.18),
        f.at(u + s * 0.32, t - 0.09, -0.18),
        DEEP,
        f.n,
      );
      tri(
        f.at(a, t, -0.18),
        f.at(u + s * 0.32, t - 0.09, -0.18),
        f.at(u, t, -0.18),
        DEEP,
        f.n,
      );
      slab(
        f,
        u + s * 1.02 - 0.16,
        u + s * 1.02 + 0.16,
        b + 5.95,
        b + 6.62,
        0,
        0.42,
        DEEP,
      );
      slab(
        f,
        u + s * 1.2 - 0.2,
        u + s * 1.2 + 0.2,
        F + 0.1,
        F + 0.35,
        0,
        0.16,
        DEEP,
      );
      const c = u + s * 0.65,
        d = u + s * 0.95;
      slab(f, Math.min(c, d), Math.max(c, d), b + 6.8, b + 9.4, 0, 0.08, STONE);
    }
    slab(f, u - 1.3, u + 1.3, t, b + 6.3, 0, 0.1, STONE);
    H.fan(f, u, t + 0.06, 0.36, 5, [CAP, DEEP, CAP], { w: 0.12 });
    slab(f, u - 1.45, u + 1.45, F + 0.33, F + 0.53, 0, 0.26, CAP);
    slab(f, u - 1.32, u + 1.32, b + 6.6, b + 6.79, 0, 0.72, CAP);
    slab(f, u - 0.95, u + 0.95, b + 9.4, b + 9.68, 0, 0.08, STONE);
    for (let i = 0; i <= 12; i++)
      slab(
        f,
        u - 1.24 + i * 0.2067 - 0.016,
        u - 1.24 + i * 0.2067 + 0.016,
        b + 6.79,
        b + 7.72,
        0.62,
        0.65,
        IRON,
        { open: "stb" },
      );
    for (const h of [b + 6.88, b + 7.7])
      slab(f, u - 1.26, u + 1.26, h, h + 0.05, 0.6, 0.67, IRON, { open: "s" });
    for (const s of [-1, 1]) {
      const v = u + s * 1.25;
      for (const h of [b + 6.88, b + 7.7])
        slab(f, v - 0.02, v + 0.02, h, h + 0.05, 0, 0.62, IRON);
      for (const w of [0.14, 0.3, 0.46])
        slab(f, v - 0.016, v + 0.016, b + 6.79, b + 7.72, w, w + 0.03, IRON, {
          open: "tb",
        });
    }
  };
  for (const u of bays.E) dress(E, u);
  for (const u of bays.N) dress(N, u);
  for (const [f, l] of [
    [E, 39],
    [N, 17.8],
  ])
    for (let u = f === E ? 1.75 : 3.4; u < l - 1; u += 3.95) {
      slab(f, u - 0.22, u + 0.22, b + 10.2, b + 10.62, 0.06, 0.075, "#4c4438", {
        open: "stb",
      });
      slab(f, u - 0.34, u + 0.34, b + 9.98, b + 10.2, 0, 0.09, STONE);
    }

  // ---- the portal: columns and a carved arch, then a crested window between pilasters with urns on top
  {
    const u = 19.5,
      r = 1.3,
      sp = F + 2.6,
      T = F + 4.15,
      p = (i) => [
        u - Math.cos((Math.PI * i) / 12) * r,
        sp + Math.sin((Math.PI * i) / 12) * r,
      ];
    slab(E, u - 2.25, u - r, F, T, 0, 0.2, STONE);
    slab(E, u + r, u + 2.25, F, T, 0, 0.2, STONE);
    for (let i = 0; i < 12; i++) {
      const [a, c] = p(i),
        [d, e] = p(i + 1);
      quad(
        E.at(a, c, 0.2),
        E.at(d, e, 0.2),
        E.at(d, T, 0.2),
        E.at(a, T, 0.2),
        STONE,
        E.n,
      );
      quad(
        E.at(a, c, 0),
        E.at(d, e, 0),
        E.at(d, e, 0.2),
        E.at(a, c, 0.2),
        DEEP,
        [0, -1, 0],
      );
      const q = (k) => [u + (d - u) * k, sp + (e - sp) * k],
        o = (k) => [u + (a - u) * k, sp + (c - sp) * k];
      quad(
        E.at(...o(0.78), 0.06),
        E.at(...q(0.78), 0.06),
        E.at(...q(0.99), 0.16),
        E.at(...o(0.99), 0.16),
        i % 2 ? CAP : STONE,
        E.n,
      );
    }
    H.fan(E, u, T - 0.62, 0.6, 7, [CAP, DEEP, CAP], { w: 0.16 });
    for (const s of [-1, 1]) {
      const v = u + s * 1.82,
        c = E.at(v, 0, 0.42);
      box(c[0] - 0.34, F, c[2] - 0.34, c[0] + 0.34, F + 0.5, c[2] + 0.34, CAP);
      lathe(
        [c[0], F + 0.5, c[2]],
        [c[0], F + 1.5, c[2]],
        [
          [0.27, 0],
          [0.22, 0.14],
          [0.2, 3],
          [0.31, 3.35],
        ],
        9,
        STONE,
      );
      slab(E, v - 0.42, v + 0.42, T, T + 0.62, 0, 0.78, CAP);
      H.fan(E, u + s * 1.02, T + 0.1, 0.34, 5, [CAP, DEEP, CAP], { w: 0.12 });
      const q = E.at(u + s * 0.95, 0, 0.24);
      lathe(
        [q[0], T + 0.62, q[2]],
        [q[0], T + 1.62, q[2]],
        [
          [0.24, 0],
          [0.2, 0.3],
          [0.13, 0.55],
          [0.2, 1],
          [0.15, 1.6],
          [0.24, 2.1],
          [0.24, 2.3],
        ],
        8,
        STONE,
      );
      H.urn(q[0], T + 2.9, q[2], 0.75, CAP);
    }
    slab(E, u - 2.25, u + 2.25, T, T + 0.34, 0, 0.34, STONE);
    slab(E, u - 2.4, u + 2.4, T + 0.34, T + 0.56, 0, 0.56, CAP);
    slab(E, u - 1.25, u + 1.25, T + 2.82, T + 3.05, 0, 0.42, CAP);
    H.fan(E, u, T + 3.05, 0.8, 9, [CAP, DEEP, CAP], { w: 0.14 });
    for (const s of [-1, 1])
      slab(
        E,
        Math.min(u + s * 0.53, u + s * 0.75),
        Math.max(u + s * 0.53, u + s * 0.75),
        T + 0.7,
        T + 2.82,
        0,
        0.12,
        STONE,
      );
    for (const s of [-1, 1]) {
      const l = E.at(u + s * 2.75, F + 2.5, 0.45);
      lantern(...l, 0.8, [0.35, 0, 0]);
    }
    lamps.push({ x: X1 + 1.4, y: F + 2.8, z: ZC });
  }

  // ---- the terrace and the double stair, its outer wall carrying the name over a little fountain
  let basin;
  {
    const x1 = X1 + 2.3,
      x2 = X1 + 4.3,
      x3 = X1 + 4.65,
      hw = 7.3,
      lz = 2.1,
      run = 4.6,
      n = 13,
      low = b - 0.02;
    box(X1, b - 1, ZC - hw, x1, F, ZC + hw, BASE, { skip: "bw" });
    box(x1, b - 1, ZC - lz, x2, F, ZC + lz, BASE, { skip: "bw" });
    H.solid(rect(X1, ZC - hw, x1, ZC + hw), b - 2, F);
    H.solid(rect(x1, ZC - lz, x2, ZC + lz), b - 2, F);
    quad(
      [X1, F + 0.01, ZC - hw],
      [x1, F + 0.01, ZC - hw],
      [x1, F + 0.01, ZC + hw],
      [X1, F + 0.01, ZC + hw],
      "#b48a6d",
      [0, 1, 0],
    );
    slab(frame(x1, ZC + hw, "E"), 0, 2 * hw, F - 0.14, F + 0.02, 0, 0.07, CAP, {
      open: "s",
    });
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const a = ZC + s * (lz + (run * i) / n),
          c = ZC + s * (lz + (run * (i + 1)) / n),
          h = F - ((F - low) * (i + 1)) / (n + 1);
        box(
          x1,
          b - 0.6,
          Math.min(a, c),
          x2,
          h,
          Math.max(a, c),
          i % 2 ? STEP : "#c0b6a2",
          { skip: "b" },
        );
        H.solid(rect(x1, Math.min(a, c), x2, Math.max(a, c)), b - 1, h);
      } // rail posts, then balusters along the terrace edge, its end, and down the outside of the flight
      H.balustrade(
        [x1 - 0.16, F, ZC + s * (lz + 0.35)],
        [x1 - 0.16, F, ZC + s * hw],
        CAP,
      );
      H.balustrade(
        [x1 - 0.16, F, ZC + s * (hw - 0.16)],
        [X1 + 0.1, F, ZC + s * (hw - 0.16)],
        CAP,
      );
      H.solid(
        rect(
          x1 - 0.34,
          Math.min(ZC + s * (lz + 0.35), ZC + s * hw),
          x1,
          Math.max(ZC + s * (lz + 0.35), ZC + s * hw),
        ),
        F - 0.2,
        F + 0.9,
      );
      H.solid(
        rect(
          X1,
          ZC + s * hw - (s > 0 ? 0.34 : 0),
          x1,
          ZC + s * hw + (s > 0 ? 0 : 0.34),
        ),
        F - 0.2,
        F + 0.9,
      );
      const z0 = ZC + s * lz,
        z1 = ZC + s * (lz + run),
        e = b + 0.25,
        k = 10,
        Y = (t) => e + (F - e) * (1 - t) ** 1.25;
      for (let i = 0; i < k; i++) {
        const t = i / k,
          q = (i + 1) / k,
          a = z0 + (z1 - z0) * t,
          c = z0 + (z1 - z0) * q;
        quad(
          [x3, b - 0.8, a],
          [x3, b - 0.8, c],
          [x3, Y(q), c],
          [x3, Y(t), a],
          BASE,
          [1, 0, 0],
        );
        quad(
          [x2, b - 0.8, a],
          [x2, b - 0.8, c],
          [x2, Y(q), c],
          [x2, Y(t), a],
          BASE,
          [-1, 0, 0],
          0.9,
        );
        if (i % 2 === 0) {
          const g = z0 + ((z1 - z0) * (i + 2)) / k;
          H.balustrade(
            [(x2 + x3) / 2, Y(t), a],
            [(x2 + x3) / 2, Y((i + 2) / k), g],
            CAP,
          );
          H.solid(
            rect(x2, Math.min(a, g), x3, Math.max(a, g)),
            b - 1,
            Y(t) + 0.85,
          );
        }
      }
      box(
        x2 - 0.08,
        b - 0.8,
        Math.min(z1, z1 + s * 0.5),
        x3 + 0.08,
        e + 1.05,
        Math.max(z1, z1 + s * 0.5),
        CAP,
      );
      H.solid(
        rect(
          x2 - 0.08,
          Math.min(z1, z1 + s * 0.5),
          x3 + 0.08,
          Math.max(z1, z1 + s * 0.5),
        ),
        b - 1,
        e + 1.05,
      );
      box(x2 - 0.05, F - 0.1, z0 - 0.2, x3 + 0.05, F + 0.98, z0 + 0.2, CAP, {
        skip: "",
      });
      box(
        x1 - 0.42,
        F,
        ZC + s * (lz + 0.05) - 0.05,
        x1 + 0.02,
        F + 0.98,
        ZC + s * (lz + 0.35) + 0.05,
        CAP,
        { skip: "b" },
      );
    }
    box(x2, b - 0.8, ZC - lz, x3, F, ZC + lz, BASE, { skip: "b" });
    H.balustrade(
      [(x2 + x3) / 2, F, ZC + lz - 0.2],
      [(x2 + x3) / 2, F, ZC - lz + 0.2],
      CAP,
    );
    H.solid(rect(x2, ZC - lz, x3, ZC + lz), b - 1, F + 0.9);
    const O = frame(x3, ZC, "E");
    slab(O, -lz, lz, F - 0.08, F + 0.06, 0, 0.06, CAP, { open: "s" });
    H.text(
      O,
      "PARSONS GATES HALL OF ADMINISTRATION",
      0,
      F - 0.52,
      0.155,
      "#3f382c",
      { w: 0.02, t: 0.16 },
    );
    H.stroke(O, -1.62, F - 0.445, -1.54, F - 0.445, 0.03, 0.02, "#3f382c");
    const g = y(x3 + 0.5, ZC);
    box(x3, g - 0.3, ZC - 0.55, x3 + 0.55, g + 0.42, ZC + 0.55, STONE, {
      skip: "bw",
    });
    basin = { x: x3, y: g + 0.426 };
    H.fan(O, 0, g + 0.55, 0.42, 7, [CAP, DEEP, CAP], { w: 0.1 });
    lathe(
      O.at(0, g + 0.85, 0),
      O.at(0, g + 0.85, 1),
      [
        [0.2, 0],
        [0.2, 0.12],
        [0.12, 0.2],
        [0, 0.24],
      ],
      8,
      DEEP,
    );
    H.solid(rect(x3, ZC - 0.55, x3 + 0.55, ZC + 0.55), g - 1, g + 0.43);
    for (const s of [-1, 1])
      bush(
        x3 + 0.15,
        ZC + s * 2.3 - 0.9,
        x3 + 1.1,
        ZC + s * 2.3 + 0.9,
        g - 0.1,
        g + 0.6,
        { cell: 0.8, j: 0.14, leaves: 4 },
      );
  }

  // ---- roof, planting, and the arcade to Dabney Hall: closed behind where it passes the building, open to both sides after it
  H.panels(-90, 31, -76.5, 44, PAR - 0.7, 8);
  H.panels(-90, 50, -76.5, 62, PAR - 0.7, 7);
  H.plant(-88, 44.5, -78, 49.5, PAR - 0.7, 4);
  {
    const g = y(-76, 69) + 0.1,
      f = frame(-91, 70.4, "S");
    H.arcade(f, 46.2, 11, 1.5, 2.85, {
      g,
      col: ARC,
      inner: "#d9c8a5",
      trim: CAP,
      floor: "#b7a78e",
      joint: "#9a8a72",
      back: (i) => i > 3,
      ends: "lr",
      above: 1.15,
      spring: 2.2,
    });
    for (const i of [1, 4, 7, 10]) {
      const p = f.at(4.2 * i, g + 3.1, -1.4);
      lantern(...p, 0.85);
      lamps.push({ x: p[0], y: p[1], z: p[2] });
    }
  }
  for (const [a, c, d, e] of [
    [-73.4, 29.6, -72.2, 39.6],
    [-73.4, 56.6, -72.2, 65.5],
  ])
    bush(a, c, d, e, y(a, c) - 0.3, y(a, c) + 0.7, {
      cell: 1.1,
      j: 0.16,
      leaves: 3,
    });
  for (const [x, z, k, s] of [
    [-69.8, 61.5, "jacaranda", 1.05],
    [-62.5, 25, "broad", 1.3],
    [-62, 59.5, "broad", 1.2],
    [-81, 24.6, "olive", 1],
  ])
    trees.push({ x, z, kind: k, s });
  flat(rect(-74.2, 40, -67.4, 56), "#c9bfab");
  const m = new THREE.Group(),
    { x: bx, y: by } = basin;
  m.add(
    new THREE.Mesh(K.geometry(), material),
    new THREE.Mesh(
      body({
        shapes: [rect(bx, ZC - 0.46, bx + 0.47, ZC + 0.46)],
        drops: [[bx + 0.34, ZC, 0.16]],
        cell: 0.05,
        foam: 0.3,
        y: by,
      })(
        new THREE.PlaneGeometry(0.47, 0.92)
          .rotateX(-Math.PI / 2)
          .translate(bx + 0.235, by, ZC),
      ),
      water,
    ),
    spray([
      {
        p: [bx + 0.22, by + 0.45, ZC],
        v: [0.36, 0.25, 0],
        y: by,
        w: 0.02,
        brk: 0.6,
        n: 6,
        j: 0.05,
        size: 0.01,
        splash: 6,
      },
    ]),
  );
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [
      rect(-93, 66, -44, 71.5),
      rect(-75, 27, -66.5, 67),
      rect(-67, 34, -54, 56),
    ],
    solids: H.solids,
    spots: {
      parsonsGates: { x: -57, y: y(-57, 39), z: 39, yaw: 2.05, pitch: 0.05 },
    },
  };
  return m;
}
