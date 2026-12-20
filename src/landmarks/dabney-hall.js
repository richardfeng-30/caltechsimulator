// Dabney Hall (Bertram Goodhue's office, 1928): three plain storeys with blue steel windows, a stone doorway under a notched
// balcony, and the tiled lounge at the foot of its olive garden (Beatrix Farrand). Plan from OSM, the rest from photos.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const WALL = "#e3d5b8",
  WHITE = "#eae0ca",
  STONE = "#cbbd9f",
  DEEP = "#a99a7c",
  BLUE = "#7398ab",
  PANE = "#3b474d",
  BRICK = "#98604c",
  DOOR = "#5d2e2a";

export default function build(ctx) {
  const { THREE, building: rec, heightAt: y, material } = ctx,
    K = kit(ctx, 137),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, tube, night, rnd, lantern, bush } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const X0 = -45,
    X1 = -29.8,
    Z0 = 27.8,
    Z1 = 67.2,
    b = y(-46.5, 47),
    T = b + 12.1,
    M = rect(X0, Z0, X1, Z1);
  rec.plan = rec.rings;
  rec.rings = [M];
  rec.base = b;
  rec.top = T - 0.7;
  rec.pitch = 0;
  rec.roofAt = () => rec.top;
  const win = (u, w, mx, o) =>
    [
      [1.3, 2.7, 3],
      [5.6, 2.15, 2],
      [9.3, 1.5, 1],
    ].map(([h, t, my]) => ({
      u,
      y: b + h,
      w,
      h: t,
      d: 0.3,
      mx,
      my,
      pane: PANE,
      bar: BLUE,
      bw: 0.07,
      g: night(),
      ...o,
    }));

  // ---- the three-storey block: wide steel windows either side of the door, single lights between, pairs at the ends
  const W = frame(X0, Z0, "W"),
    C = 19.7,
    es = H.walls([M], {
      self: rec,
      foot: b - 2.2,
      top: T,
      col: WALL,
      at: (e) =>
        e.side === "W"
          ? [
              ...[-14.6, 14.6].flatMap((d) => win(C + d, 2.5, 5)),
              ...[-7.3, 7.3].flatMap((d) => win(C + d, 3, 6)),
              ...[-3.2, 3.2].flatMap((d) => win(C + d, 0.95, 1).slice(1)),
              {
                u: C,
                y: b + 1,
                w: 1.8,
                h: 2.9,
                d: 0.7,
                mx: 1,
                my: 2,
                pane: DOOR,
                bar: "#3c1d1b",
                g: 0.2,
              },
              {
                u: C,
                y: b + 5.75,
                w: 1.8,
                h: 2.4,
                d: 0.35,
                mx: 3,
                my: 2,
                pane: PANE,
                bar: "#cfdbe0",
                g: 0.5,
              },
              {
                u: C,
                y: b + 9.3,
                w: 1.6,
                h: 1.5,
                d: 0.3,
                mx: 3,
                my: 1,
                pane: PANE,
                bar: BLUE,
              },
            ]
          : e.side === "E"
            ? Array.from({ length: 7 }, (_, i) => 13.2 + i * 4).flatMap((u) =>
                win(u, 1.9, 3).slice(1),
              )
            : [3.2, 7.6, 12].flatMap((u) =>
                win(u, e.side === "S" ? 1.1 : 1.9, e.side === "S" ? 1 : 3),
              ),
    });
  H.band(es, b - 2.2, b + 0.75, 0.07, "#d8c9ab", { open: "sb" });
  for (const [a, c, w] of [
    [8.5, 8.72, 0.12],
    [8.72, 8.86, 0.22],
    [8.34, 8.42, 0.07],
  ])
    slab(W, C - 10.3, C + 10.3, b + a, b + c, 0, w, STONE);
  for (const s of [-1, 1]) {
    const u = C + s * 10.6;
    slab(
      W,
      Math.min(u, u + s * 9.1),
      Math.max(u, u + s * 9.1),
      T - 0.02,
      T + 0.5,
      -0.5,
      0.02,
      WALL,
    );
    const q = C + s * 7.3;
    slab(W, q - 1.5, q + 1.5, b + 4.15, b + 5.45, 0, 0.04, STONE, {
      open: "stb",
    });
    H.lattice(W, q - 1.5, q + 1.5, b + 4.2, b + 5.4, 5, 2, DEEP, {
      w: 0.07,
      t: 0.07,
    });
  }
  H.flat([M], T - 0.7, T, { trim: STONE });

  // ---- the doorway: coursed stone, brick steps between scrolled walls, and the balcony with its row of notches
  {
    for (const s of [-1, 1]) {
      const a = C + s * 0.92,
        c = C + s * 2.1;
      slab(
        W,
        Math.min(a, c),
        Math.max(a, c),
        b - 0.4,
        b + 8.35,
        0,
        0.14,
        STONE,
      );
      for (let h = b + 0.5; h < b + 8; h += 0.62)
        slab(W, Math.min(a, c), Math.max(a, c), h, h + 0.04, 0.14, 0.15, DEEP, {
          open: "stb",
        });
      const l = W.at(C + s * 1.55, b + 3.4, 0.45);
      lantern(...l, 0.85, [0, 0, 0]);
      tube(
        W.at(C + s * 1.55, b + 3.95, 0.1),
        W.at(C + s * 1.55, b + 4.1, 0.45),
        0.03,
        0.03,
        4,
        "#262524",
      );
    }
    slab(W, C - 0.92, C + 0.92, b + 3.9, b + 5.7, 0, 0.14, STONE);
    H.text(W, "DABNEY HALL", C, b + 4.5, 0.2, "#6b5f48", { w: 0.16, t: 0.15 });
    H.text(W, "OF THE HUMANITIES", C, b + 4.16, 0.14, "#6b5f48", {
      w: 0.16,
      t: 0.15,
    });
    for (let i = 0; i < 9; i++)
      tri(
        W.at(C - 0.92 + i * 0.2044, b + 3.9, 0.16),
        W.at(C - 0.92 + (i + 1) * 0.2044, b + 3.9, 0.16),
        W.at(C - 0.92 + (i + 0.5) * 0.2044, b + 3.72, 0.16),
        STONE,
        W.n,
      );
    slab(W, C - 1.75, C + 1.75, b + 4.95, b + 5.2, 0, 0.85, STONE);
    slab(W, C - 1.65, C + 1.65, b + 5.2, b + 6.15, 0.62, 0.78, STONE, {
      open: "b",
    });
    for (const s of [-1, 1])
      slab(
        W,
        C + s * 1.57 - 0.08,
        C + s * 1.57 + 0.08,
        b + 5.2,
        b + 6.15,
        0,
        0.78,
        STONE,
        { open: "b" },
      );
    slab(W, C - 1.75, C + 1.75, b + 6.1, b + 6.24, 0.56, 0.86, "#d8cbb0");
    for (let i = 0; i < 6; i++) {
      const u = C - 1.4 + i * 0.56;
      tri(
        W.at(u - 0.22, b + 5.36, 0.8),
        W.at(u + 0.22, b + 5.36, 0.8),
        W.at(u, b + 5.98, 0.8),
        DEEP,
        W.n,
      );
      tri(
        W.at(u - 0.1, b + 5.42, 0.815),
        W.at(u + 0.1, b + 5.42, 0.815),
        W.at(u, b + 5.72, 0.815),
        STONE,
        W.n,
      );
    }
    const g = y(X0 - 2, Z0 + C);
    slab(W, C - 1.3, C + 1.3, g - 0.6, b + 1, 0, 1.1, BRICK, { open: "b" });
    H.solid(H.plot(W, C - 1.3, C + 1.3, 0, 1.1), g - 1, b + 1);
    H.steps(W, C - 1.3, C + 1.3, g, b + 1 - 0.16, 1.1, 1.7, 5, BRICK);
    for (const s of [-1, 1]) {
      const a = C + s * 1.3,
        c = C + s * 1.85,
        u0 = Math.min(a, c),
        u1 = Math.max(a, c);
      slab(W, u0, u1, g - 0.6, b + 1.75, 0, 1.2, STONE, { open: "b" });
      slab(W, u0, u1, g - 0.6, b + 1.1, 1.2, 2.2, STONE, { open: "b" });
      slab(W, u0, u1, g - 0.6, b + 0.55, 2.2, 3, STONE, { open: "b" });
      H.solid(H.plot(W, u0, u1, 0, 1.2), g - 1, b + 1.75);
      H.solid(H.plot(W, u0, u1, 1.2, 3), g - 1, b + 1.1);
    }
    lamps.push({ x: X0 - 1.6, y: b + 3.6, z: Z0 + C });
  }
  H.plant(-42, 32, -32, 62, T - 0.7, 11);
  box(-40, T - 0.7, 44, -34, T + 1.4, 51, "#cfc4ac");

  // ---- the garden side: a tiled lean-to along the block, and the lounge with three arched doors under a tiled gable
  {
    const g = y(-26, 45) + 0.05,
      z0 = 36,
      z1 = 55,
      x = -27,
      f = frame(x, z1, "E"),
      top = g + 3.3;
    K.wall(
      f,
      z1 - z0,
      g - 1,
      top,
      Array.from({ length: 5 }, (_, i) => ({
        u: 2.1 + i * 3.7,
        y: g + 0.05,
        w: 2.3,
        h: 2.6,
        d: 0.5,
        mx: 3,
        my: 2,
        pane: "#4a4238",
        bar: DOOR,
        g: 0.5,
      })),
      WHITE,
    );
    for (const [a, d] of [
      [z0, "N"],
      [z1, "S"],
    ])
      K.wall(
        frame(d === "N" ? x : X1, a, d),
        x - X1,
        g - 1,
        top + 0.9,
        [],
        WHITE,
      );
    K.slope(x + 0.55, z1 + 0.4, "E", z1 - z0 + 0.8, 3.3, top - 0.12, 0.34, {
      step: 0.8,
      seg: 2,
    });
    K.eave(f, z1 - z0, top - 0.12, 0.55, { wood: 1.6 });
    H.solid(rect(X1, z0, x, z1), g - 1, top + 0.3);
  }
  const g = y(-18, 55) + 0.06,
    LX = -8,
    LZ = 57,
    EV = g + 5.7;
  {
    const f = frame(LX, LZ, "N"),
      S = frame(X1, Z1, "S"),
      c = 10.2;
    K.wall(
      f,
      LX - X1,
      g - 1.2,
      EV,
      [-5.4, 0, 5.4].map((d) => ({
        u: c + d,
        y: g,
        w: 2.7,
        h: 3.9,
        arch: 1,
        d: 0.5,
        mx: 3,
        my: 3,
        pane: "#6a5138",
        bar: DOOR,
        bw: 0.12,
        ring: 0.22,
        rc: "#f3ecda",
        g: 0.75,
      })),
      WHITE,
    );
    K.wall(
      S,
      LX - X1,
      y(-20, 68) - 1.2,
      EV,
      [3.4, 7.6, 11.8, 16, 20.2].map((u) => ({
        u,
        y: g + 1.5,
        w: 1.5,
        h: 2.7,
        d: 0.3,
        mx: 2,
        my: 3,
        pane: PANE,
        bar: BLUE,
        g: night(),
      })),
      WHITE,
    );
    const top = K.roof(X1, LZ, LX, Z1, EV, {
      o: 0.7,
      p: 0.42,
      axis: "x",
      lo: 0,
      hi: 0,
      step: 0.8,
      seg: 3,
    });
    for (const x of [LX]) {
      const yr = top((X1 + LX) / 2, (LZ + Z1) / 2);
      tri(
        [x, EV - 0.2, LZ - 0.3],
        [x, EV - 0.2, Z1 + 0.3],
        [x, yr - 0.1, (LZ + Z1) / 2],
        WHITE,
        [1, 0, 0],
      );
    }
    const er = rect(LX, LZ, -1.6, Z1),
      et = g + 5.2;
    H.walls([er], {
      self: rec,
      foot: g - 1.6,
      top: et,
      col: WHITE,
      only: (e) => e.side !== "W",
      at: (e) =>
        H.row(e, {
          step: 3.2,
          m: 0.8,
          y: g + 1.3,
          w: 1.3,
          h: 2,
          d: 0.3,
          mx: 2,
          my: 2,
          pane: PANE,
          bar: BLUE,
        }),
    });
    H.flat([er], et - 0.4, et, { trim: STONE });
    H.solid(er, g - 2, et - 0.4);
    H.solid(rect(X1, LZ, LX, Z1), g - 2, EV, {
      roofAt: (x, z) => Math.max(EV, top(x, z)),
    });
    for (const d of [-2.7, 2.7]) {
      const l = f.at(c + d, g + 2.7, 0.4);
      lantern(...l, 0.9, [0, 0, -0.35]);
      lamps.push({ x: l[0], y: g + 2.8, z: l[2] - 0.6 });
      const p = f.at(c + d, g, 0.75);
      lathe(
        [p[0], g - 0.1, p[2]],
        [p[0], g + 1, p[2]],
        [
          [0.28, 0],
          [0.42, 0.5],
          [0.46, 0.62],
          [0.4, 0.62],
        ],
        9,
        "#4d5f73",
      );
      lathe(
        [p[0], g, p[2]],
        [p[0], g + 1, p[2]],
        [
          [0.3, 0.55],
          [0.6, 1.1],
          [0.45, 1.8],
          [0, 2.2],
        ],
        7,
        "#5f7d45",
      );
    }
  }

  // ---- the garden: old olives in raked gravel, a straight walk down the middle, and a paved terrace behind a low wall
  const gw = y(-18, 44);
  flat(rect(-29, 12.6, -2.6, 44), "#cdb184", "#00f");
  flat(rect(X1, 44, -1.6, LZ), "#c9c2b2");
  flat(rect(-19.4, 11, -16.8, 46), "#a5a297");
  for (const [a, c] of [
    [-26.8, -20.2],
    [-16, -2.4],
  ]) {
    box(a, gw - 0.8, 43.8, c, gw + 0.62, 44.25, STONE, { skip: "b" });
    box(a - 0.05, gw + 0.62, 43.72, c + 0.05, gw + 0.74, 44.33, "#d8ccb2", {
      skip: "",
    });
    H.solid(rect(a, 43.8, c, 44.25), gw - 1, gw + 0.74);
  }
  for (const [x, z] of [
    [-20.4, 39],
    [-15.8, 39],
    [-20.4, 24],
    [-15.8, 24],
  ]) {
    const q = y(x, z);
    tube([x, q - 0.2, z], [x, q + 2.5, z], 0.06, 0.045, 6, "#2f3b36");
    lantern(x, q + 2.55, z, 1.1);
    lamps.push({ x, y: q + 2.9, z });
  }
  for (const [x, z] of [
    [-24.5, 34],
    [-11.5, 33],
    [-24, 19],
    [-11, 20],
  ]) {
    const q = y(x, z);
    box(x - 0.95, q + 0.38, z - 0.22, x + 0.95, q + 0.46, z + 0.22, "#8a5a3c", {
      skip: "",
    });
    box(x - 0.95, q + 0.46, z + 0.16, x + 0.95, q + 0.95, z + 0.22, "#8a5a3c", {
      skip: "",
    });
    for (const s of [-0.75, 0.75])
      box(
        x + s - 0.05,
        q - 0.1,
        z - 0.2,
        x + s + 0.05,
        q + 0.4,
        z + 0.2,
        "#3a3833",
      );
    H.solid(rect(x - 0.95, z - 0.25, x + 0.95, z + 0.25), q - 0.5, q + 0.5);
  }
  for (const [x, z, s] of [
    [-25.5, 15.5, 1.15],
    [-21.8, 20.5, 1.05],
    [-26, 26, 1.2],
    [-22, 30.5, 1.1],
    [-25.6, 40, 1.15],
    [-14.4, 16, 1.1],
    [-8.4, 17.5, 1.2],
    [-13.8, 26.5, 1.15],
    [-7.6, 27.5, 1.05],
    [-14, 36.5, 1.2],
    [-7.8, 38, 1.1],
    [-23, 48.5, 1],
    [-12.4, 48.8, 1],
  ])
    trees.push({ x, z, kind: "olive", s });
  bush(-28.6, 13, -27.6, 35, y(-28, 24) - 0.4, y(-28, 24) + 1.5, {
    cell: 1.2,
    j: 0.16,
    leaves: 2,
  });
  for (const [x, z, k, s] of [
    [-49.4, 33, "olive", 1],
    [-49.4, 42.5, "olive", 0.85],
    [-49.6, 59, "olive", 1],
  ])
    trees.push({ x, z, kind: k, s });
  for (const [a, c] of [
    [29, 41],
    [53, 65.6],
  ])
    bush(-46.5, a, -45.6, c, y(-46, a) - 0.4, y(-46, a) + 0.65, {
      cell: 1.1,
      j: 0.15,
      leaves: 2,
    });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(-30, 11, -1.5, 57), rect(-50.5, 28, -45, 66)],
    solids: H.solids,
    spots: {
      dabneyHall: {
        x: -18.1,
        y: y(-18.1, 30),
        z: 30,
        yaw: Math.PI,
        pitch: -0.02,
      },
    },
  };
  return m;
}
