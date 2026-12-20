// Moore Laboratory (1996): two flat-topped blocks and a tiled centre round a courtyard, a long arcade behind the jacarandas
// on Moore Walk, and the 6 m radio telescope on the east roof, stowed pointing straight up. Plan from OSM and aerial views.
import { kit } from "./athenaeum.js";
import { shell, rect } from "./shell.js";

const CREAM = "#e0d2b4",
  TRIM = "#cfc0a0",
  STONE = "#b9aa8e",
  IN = "#d8c9a9",
  WHITE = "#eceae4",
  STEEL = "#cfd0cc",
  BRICK = "#b26c52";

export default function build(ctx) {
  const { THREE, building: rec, inside, heightAt: y, material } = ctx,
    K = kit(ctx, 61),
    H = shell(ctx, K),
    { box, frame, slab, quad, tri, lathe, tube, night, rnd, lantern } = K,
    trees = [],
    lamps = [],
    paint = [],
    flat = (r, color, mask) => paint.push({ rings: [r], color, mask });
  const b = rec.base,
    W = rect(-5.9, -232.8, 15.2, -206.8),
    E = rect(41, -232.8, 61.9, -206.5),
    C = rect(13, -217, 42.8, -201.8),
    TW = rec.top + 1.3,
    TE = rec.top,
    TC = b + 8.5,
    win = (e, rows, o) =>
      rows.flatMap((h) =>
        H.row(e, {
          step: 3.7,
          m: 1.2,
          y: b + h,
          w: 1.5,
          h: 1.85,
          d: 0.3,
          mx: 1,
          my: 1,
          bar: "#2f302d",
          pane: "#37434a",
          ...o,
        }),
      ),
    hid = (rs, e) => (u) => {
      const p = e.f.at(u, 0, 0.4);
      return rs.some((r) => inside([r], p[0], p[2]));
    };

  // ---- the two side blocks, with a stepped cornice under a plain parapet
  for (const [r, T] of [
    [W, TW],
    [E, TE],
  ]) {
    const es = H.walls([r], {
      self: rec,
      top: T,
      col: CREAM,
      at: (e) =>
        win(e, [1.5, 5.75, 9.2], {
          skip: (u) => {
            const p = e.f.at(u, 0, 0.4);
            return (
              inside([C], p[0], p[2]) ||
              (T === TW && e.side === "N" && Math.abs(u - e.L / 2) < 3)
            );
          },
        }),
    });
    H.flat([r], T - 0.75, T, { trim: TRIM });
    H.band(es, T - 1.25, T - 1, 0.2, TRIM);
    H.band(es, T - 1, T - 0.78, 0.38, TRIM, { open: "" });
    H.band(es, b + 4.75, b + 4.95, 0.06, TRIM, { open: "s" });
  }
  {
    const f = frame(15.2, -232.8, "N"),
      m = 10.55;
    for (const s of [-1, 1])
      slab(
        f,
        m + s * 2.1 - 0.42,
        m + s * 2.1 + 0.42,
        b + 4.95,
        TW - 1,
        0,
        0.28,
        CREAM,
      );
    for (const h of [5.4, 9]) {
      slab(f, m - 1, m + 1, b + h, b + h + 1.9, -0.02, 0.03, "#37434a", {
        open: "stb",
        g: night(),
      });
      slab(f, m - 0.04, m + 0.04, b + h, b + h + 1.9, 0.03, 0.06, "#2f302d", {
        open: "stb",
      });
      slab(f, m - 1, m + 1, b + h + 0.95, b + h + 1.02, 0.03, 0.06, "#2f302d", {
        open: "stb",
      });
    }
    H.fan(f, m, b + 11.15, 1.45, 7, [STONE, "#9c8d72", TRIM], { w: 0.1 });
  }
  H.plant(-3.5, -230, 13, -209, TW - 0.75, 7);

  // ---- the centre: two floors to a ledge, then a set-back floor of wide windows under a tiled hip
  const es = H.walls([C], {
    self: rec,
    top: TC,
    col: CREAM,
    at: (e) =>
      win(e, [1.5, 5.2], {
        skip: (u) =>
          hid([W, E], e)(u) ||
          (e.side === "N" && Math.abs(u - 14.8) < 5 && e.f.at(u, 0)[1] === 0),
      }).filter(
        (o) => !(e.side === "N" && o.y < b + 3 && Math.abs(o.u - 14.8) < 10.5),
      ),
  });
  H.band(
    es.filter((e) => "NS".includes(e.side)),
    TC - 0.25,
    TC,
    0.3,
    TRIM,
  );
  H.cap([C], TC, "#c8bfae");
  {
    const A = rect(14.2, -215.6, 41.6, -203),
      t = b + 11.7;
    H.walls([A], {
      self: rec,
      foot: TC - 0.1,
      top: t,
      col: IN,
      at: (e) =>
        H.row(e, {
          step: 5.3,
          m: 0.8,
          y: TC + 0.75,
          w: 4.1,
          h: 1.5,
          d: 0.25,
          mx: 3,
          my: 0,
          bar: "#2f302d",
          pane: "#37434a",
          skip: hid([W, E], e),
        }),
    });
    const top = K.roof(14.2, -215.6, 41.6, -203, t, {
      o: 0.9,
      p: 0.3,
      step: 0.8,
      seg: 2,
    });
    rec.roofAt = (x, z) =>
      inside([W], x, z)
        ? TW - 0.75
        : inside([E], x, z)
          ? TE - 0.75
          : inside([A], x, z)
            ? Math.max(t, top(x, z))
            : TC;
  }

  // ---- the arcade on Moore Walk
  const g = Math.max(y(-6, -236), y(62, -236), y(28, -236)) + 0.12,
    L = 68,
    n = 17,
    f = frame(62, -236.5, "N"),
    back = (i) => {
      const x = 62 - (i + 0.5) * 4;
      return x > 16 && x < 40;
    },
    AT = H.arcade(f, L, n, 1.55, 3.7, {
      g,
      col: CREAM,
      inner: IN,
      trim: TRIM,
      floor: BRICK,
      joint: "#96563f",
      back,
      ends: "lr",
      above: 1.35,
    });
  for (let i = 1; i < n; i += 3) {
    const p = f.at(4 * i, g + 1.75, 0.14);
    lantern(...p, 0.8);
    lamps.push({ x: p[0], y: g + 2, z: p[2] - 1 });
    lamps.push({ x: p[0] + 6, y: g + 3, z: -234.6 });
  }

  // ---- the courtyard: brick walk to a wooden door under a big stone arch, with stairs climbing away on both sides
  {
    const D = frame(42.8, -217, "N"),
      m = 42.8 - 28,
      gd = y(28, -218.5) + 0.05,
      R = 1.35,
      sp = gd + 1.9,
      p = (i, r, w, k = 12) => {
        const a = (Math.PI * i) / k;
        return D.at(m + Math.cos(a) * r, sp + Math.sin(a) * r, w);
      };
    for (let i = 0; i < 12; i++) {
      for (const [r0, r1, w, c] of [
        [R, R + 0.5, 0.3, i % 2 ? STONE : "#c4b598"],
        [R + 0.5, R + 0.72, 0.2, "#a89a80"],
      ]) {
        quad(
          p(i, r0, w),
          p(i + 1, r0, w),
          p(i + 1, r1, w),
          p(i, r1, w),
          c,
          D.n,
        );
        quad(
          p(i, r1, 0),
          p(i + 1, r1, 0),
          p(i + 1, r1, w),
          p(i, r1, w),
          c,
          [0, 1, 0],
        );
        quad(
          p(i, r0, 0),
          p(i + 1, r0, 0),
          p(i + 1, r0, w),
          p(i, r0, w),
          "#8f8169",
          [0, -1, 0],
        );
      }
      tri(
        D.at(m, sp, 0.05),
        p(i, R, 0.05),
        p(i + 1, R, 0.05),
        i % 2 ? "#8a5a38" : "#7d5031",
        D.n,
        1,
        i % 2 ? 0.35 : 0,
      );
    }
    quad(
      D.at(m - R, gd, 0.05),
      D.at(m + R, gd, 0.05),
      D.at(m + R, sp, 0.05),
      D.at(m - R, sp, 0.05),
      "#7d4e30",
      D.n,
    );
    for (const u of [-0.9, -0.3, 0.3, 0.9])
      for (const [a, c] of [
        [0.15, 0.85],
        [0.98, 1.72],
      ])
        slab(
          D,
          m + u - 0.22,
          m + u + 0.22,
          gd + a,
          gd + c,
          0.05,
          0.08,
          a > 0.5 ? "#d9a35c" : "#8f5c39",
          { open: "b", g: a > 0.5 ? 0.5 : 0 },
        );
    for (const s of [-1, 1]) {
      const q = m + s * (R + 0.42);
      slab(D, q - 0.45, q + 0.45, gd - 0.5, sp, 0, 0.34, STONE);
      slab(D, q - 0.52, q + 0.52, sp, sp + 0.22, 0, 0.42, "#c4b598");
    }
    slab(D, m - 0.3, m + 0.3, sp + R - 0.05, sp + R + 0.85, 0, 0.42, "#c4b598");
    for (const s of [-1, 1]) {
      const q = D.at(m + s * 2.5, gd + 2.4, 0.4);
      lantern(...q, 0.8, [0, 0, -0.35]);
    }
    lamps.push({ x: 28, y: gd + 3, z: -219.5 });
    for (const s of [-1, 1]) {
      const x = (u) => 28 + s * u,
        u0 = 2.6,
        u1 = 8.8,
        rise = 2.9,
        z0 = -217,
        z1 = -219.1,
        Y = (u) => gd + Math.max(0, Math.min(1, (u - u0) / (u1 - u0))) * rise;
      const q = (a, c, z, up) =>
        quad(
          [x(a), gd - 0.5, z],
          [x(c), gd - 0.5, z],
          [x(c), Y(c) + up, z],
          [x(a), Y(a) + up, z],
          CREAM,
          [0, 0, -1],
        );
      q(u0, u1, z1, 0.75);
      q(u1, 12.6, z1, 0.75);
      quad(
        [x(u0), gd - 0.5, z0],
        [x(u0), gd - 0.5, z1],
        [x(u0), gd + 0.75, z1],
        [x(u0), gd + 0.75, z0],
        CREAM,
        [-s, 0, 0],
      );
      for (const [a, c] of [
        [u0, u1],
        [u1, 12.6],
      ]) {
        quad(
          [x(a), Y(a) + 0.75, z1],
          [x(c), Y(c) + 0.75, z1],
          [x(c), Y(c) + 0.75, z1 + 0.28],
          [x(a), Y(a) + 0.75, z1 + 0.28],
          TRIM,
          [0, 1, 0],
        );
        quad(
          [x(a), Y(a), z1 + 0.28],
          [x(c), Y(c), z1 + 0.28],
          [x(c), Y(c) + 0.75, z1 + 0.28],
          [x(a), Y(a) + 0.75, z1 + 0.28],
          CREAM,
          [0, 0, 1],
        );
      }
      for (let i = 0; i < 16; i++) {
        const a = u0 + ((u1 - u0) * i) / 16,
          c = a + (u1 - u0) / 16;
        box(
          Math.min(x(a), x(c)),
          gd - 0.4,
          z1 + 0.28,
          Math.max(x(a), x(c)),
          Y(c),
          z0,
          "#cabda2",
          { skip: "bs" },
        );
      }
      box(
        Math.min(x(u1), x(12.6)),
        gd - 0.4,
        z1 + 0.28,
        Math.max(x(u1), x(12.6)),
        gd + rise,
        z0,
        "#cabda2",
        { skip: "bs" },
      );
      H.solid(
        rect(Math.min(x(u0), x(12.6)), z1 + 0.28, Math.max(x(u0), x(12.6)), z0),
        gd - 1,
        gd + rise,
        { roofAt: (X) => Y(Math.abs(X - 28)) },
      );
      H.solid(
        rect(
          Math.min(x(u0 + 1), x(12.6)),
          z1,
          Math.max(x(u0 + 1), x(12.6)),
          z1 + 0.28,
        ),
        gd - 1,
        gd + rise * 0.6,
      );
      const P = (a, c, zz0, zz1, h = 0.48) => {
        const X0 = Math.min(x(a), x(c)),
          X1 = Math.max(x(a), x(c)),
          G = y((X0 + X1) / 2, (zz0 + zz1) / 2);
        box(X0, G - 0.5, zz0, X1, G + h, zz1, "#c9c0ae", { skip: "b" });
        quad(
          [X0 + 0.2, G + h + 0.01, zz0 + 0.2],
          [X1 - 0.2, G + h + 0.01, zz0 + 0.2],
          [X1 - 0.2, G + h + 0.01, zz1 - 0.2],
          [X0 + 0.2, G + h + 0.01, zz1 - 0.2],
          "#6f7d5a",
          [0, 1, 0],
        );
        K.bush(
          X0 + 0.35,
          zz0 + 0.35,
          X1 - 0.35,
          zz1 - 0.35,
          G + h,
          G + h + 0.4,
          {
            cell: 0.9,
            j: 0.15,
            leaves: 5,
            tone: ["#6d8a73", "#7c9a80", "#5f7d58"],
          },
        );
        H.solid(rect(X0, zz0, X1, zz1), G - 1, G + h);
      };
      P(3, 7.6, -222.6, -220.4);
      P(3, 5.4, -231.4, -224.4);
      H.table(28 + s * 8.4, -226.4, "#e9b7a2", "#8a5436");
      H.table(28 + s * 10, -230.2, s > 0 ? "#e9b7a2" : 0, "#8a5436");
      trees.push({ x: 28 + s * 11.4, z: -220.6 - 6.8, kind: "olive", s: 0.75 });
      for (const z of [-223.6]) {
        const X = 28 + s * 11.6,
          G = y(X, z);
        box(
          X - 0.25,
          G + 0.4,
          z - 0.9,
          X + 0.25,
          G + 0.46,
          z + 0.9,
          "#8a5436",
          { skip: "" },
        );
        box(
          X + s * 0.25 - 0.04,
          G + 0.4,
          z - 0.9,
          X + s * 0.25 + 0.04,
          G + 0.95,
          z + 0.9,
          "#8a5436",
        );
        for (const q of [-0.8, 0.8])
          box(
            X - 0.22,
            G - 0.1,
            z + q - 0.05,
            X + 0.22,
            G + 0.4,
            z + q + 0.05,
            "#6f4229",
            { skip: "b" },
          );
        H.solid(rect(X - 0.3, z - 0.9, X + 0.3, z + 0.9), G - 1, G + 0.46);
      }
    }
  }
  flat(rect(15.2, -233, 41, -217), "#d2c8b2");
  flat(rect(25.4, -252, 30.6, -217), BRICK);
  for (let z = -250; z < -218; z += 2.2)
    flat(rect(25.4, z, 30.6, z + 0.12), "#c4907a");

  // ---- the radio telescope: a white bowl on splayed struts over a low steel stand, a tripod holding the feed
  {
    const x = 48.2,
      z = -225.2,
      r0 = TE - 0.75,
      rim = r0 + 4.7,
      R = 3.2,
      D = 1.15,
      N = 24;
    box(x - 1.5, r0, z - 1.5, x + 1.5, r0 + 0.35, z + 1.5, "#b9b6ac");
    const pr = Array.from({ length: 8 }, (_, i) => {
      const r = 0.25 + ((R - 0.25) * i) / 7;
      return [r, D * (r / R) ** 2 - D];
    });
    lathe(
      [x, rim, z],
      [x, rim + 1, z],
      pr.map(([r, h]) => [r, h - 0.07]),
      N,
      "#dcdcd6",
    );
    const In = pr.slice().reverse();
    lathe([x, rim, z], [x, rim + 1, z], In, N, WHITE);
    lathe(
      [x, rim, z],
      [x, rim + 1, z],
      [
        [R, -0.1],
        [R + 0.07, -0.06],
        [R + 0.07, 0.03],
        [R, 0.03],
      ],
      N,
      "#f4f3ee",
    );
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 6.2832,
        c = Math.cos(a),
        s = Math.sin(a);
      tube(
        [x + c * 1.15, r0 + 0.35, z + s * 1.15],
        [x + c * (R - 0.05), rim - 0.1, z + s * (R - 0.05)],
        0.075,
        0.06,
        5,
        "#e2e2dc",
      );
      const t = ((i + 1.5) / 8) * 6.2832;
      tube(
        [x + c * 1.15, r0 + 0.4, z + s * 1.15],
        [x + Math.cos(t) * 1.15, r0 + 0.4, z + Math.sin(t) * 1.15],
        0.06,
        0.06,
        4,
        STEEL,
      );
    }
    lathe(
      [x, r0, z],
      [x, r0 + 1, z],
      [
        [0.75, 0.35],
        [0.75, 1.3],
        [1.05, 1.35],
        [1.05, 1.75],
        [0.6, 1.8],
        [0.45, 3],
      ],
      10,
      "#c9cac6",
    );
    box(x - 1.2, r0 + 1.5, z - 0.16, x + 1.2, r0 + 1.85, z + 0.16, STEEL, {
      skip: "",
    });
    box(x - 0.16, r0 + 1.1, z - 1.2, x + 0.16, r0 + 1.45, z + 1.2, STEEL, {
      skip: "",
    });
    const ap = [x, rim + 2.15, z];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.2832 + 0.4;
      tube(
        [x + Math.cos(a) * R, rim, z + Math.sin(a) * R],
        ap,
        0.06,
        0.05,
        5,
        "#f0efe9",
      );
    }
    lathe(
      [x, rim, z],
      [x, rim + 1, z],
      [
        [0.42, 1.35],
        [0.4, 1.42],
        [0.2, 1.55],
        [0.14, 1.78],
        [0.2, 1.82],
        [0.2, 2.05],
        [0.05, 2.15],
      ],
      12,
      "#b9bab7",
    );
    lathe(
      [x, rim, z],
      [x, rim - 1, z],
      [
        [0, -1.5],
        [0.36, -1.36],
      ],
      12,
      "#6d6f6e",
    );
    H.solid(rect(x - 1.5, z - 1.5, x + 1.5, z + 1.5), r0, rim - 0.9);
    H.solid(rect(x - 2.3, z - 2.3, x + 2.3, z + 2.3), rim - 0.9, rim - 0.3);
    for (const [a, c, w, d, h] of [
      [45.5, -212.5, 1.6, 1.3, 1.3],
      [57, -211.5, 2, 1.5, 1],
      [57.6, -227.6, 1.2, 1.8, 1.5],
      [45.5, -216.5, 1, 1, 0.8],
    ])
      box(a - w, r0, c - d, a + w, r0 + h, c + d, "#b7b1a3");
    tube([58.6, r0, -216], [58.6, r0 + 5.5, -216], 0.05, 0.03, 5, "#8d8f8c");
  }

  for (const x of [5, 15.6, 37.6, 50, 60])
    trees.push({
      x,
      z: -240.6 + rnd(),
      kind: "jacaranda",
      s: 0.85 + rnd() * 0.25,
    });
  for (const [a, c] of [
    [-4, 12],
    [14, 24],
    [32.4, 44],
    [46, 60],
  ])
    K.bush(a, -238.6, c, -237.7, y(a, -238) - 0.2, y(a, -238) + 0.65, {
      cell: 1.2,
      j: 0.16,
      leaves: 2,
    });
  const m = new THREE.Mesh(K.geometry(), material);
  m.userData = {
    trees,
    lamps,
    paint,
    keep: [rect(15, -237, 41, -217), rect(-6, -251, 63, -236)],
    solids: H.solids,
    spots: {
      moore: {
        x: 29,
        y: y(29, -253.5),
        z: -253.5,
        yaw: Math.PI + 0.28,
        pitch: 0.1,
      },
    },
  };
  return m;
}
