// turtle-pond.js: the Turtle Ponds in Throop Memorial Garden: a spring by the Caltech Pond, a stream in small falls
// under a footbridge to the upper pond, and on to the long lower pond. Sprayed-concrete banks set with San Gabriel
// boulders, strap-leaf clumps, pink hawthorn, cattails and lilies. From photos on Wikimedia Commons, filming.caltech.edu,
// hmdb.org, waymarking.com and the California Tech. The terrain cannot be cut, so the water sits a few cm above it.

const BANK = "#aba18e",
  WET = "#7d7463",
  ROCK = ["#a19c93", "#b3ada2", "#8d8982", "#b3a493", "#75736f", "#bfbab0"],
  LEAF = ["#6f8f3f", "#5f8038", "#7f9c49", "#577436"],
  WOOD = "#6f5138";

export default function build(ctx) {
  const {
    THREE,
    data,
    heightAt,
    paint,
    mergeGeometries,
    material,
    water,
    body,
    spray,
    closest,
    inside,
    area,
  } = ctx;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(rnd() * a.length)];
  const soup = new Map(),
    parts = [],
    wet = [],
    solids = [],
    lamps = [];
  const face = (hex, pts, glow = 0) => {
    const k = hex + glow;
    let s = soup.get(k);
    if (!s) soup.set(k, (s = { hex, glow, p: [] }));
    for (let i = 1; i + 1 < pts.length; i++)
      s.p.push(...pts[0], ...pts[i], ...pts[i + 1]);
  };
  const add = (g, hex, o) => {
    const q = paint(g, hex, o);
    parts.push(q);
    return q;
  };
  const ground = (g, y0, y1, k) => {
    const p = g.attributes.position,
      c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const f =
        k + (1 - k) * Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)));
      c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
    }
  }; // darker toward the soil
  const solid = (ring, base, top) => solids.push({ rings: [ring], base, top });
  const paths = data.paths
    .map((p) => {
      const q = [];
      for (let i = 0; i < p.p.length; i += 2) q.push([p.p[i], p.p[i + 1]]);
      return q;
    })
    .filter((q) => q.some(([x, z]) => x > -45 && x < 12 && z > 60 && z < 140));
  const line = (x, z, pts) => {
      let d = 1e9;
      for (let i = 0; i + 1 < pts.length; i++)
        d = Math.min(d, closest(x, z, ...pts[i], ...pts[i + 1])[2]);
      return Math.sqrt(d);
    },
    toPath = (x, z) => Math.min(...paths.map((p) => line(x, z, p)));

  // ---- shapes
  function spline(pts, step, closed) {
    // Catmull-Rom through [x, z, ...extra], extra taken from the segment start
    const out = [],
      n = pts.length,
      at = (i) =>
        closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        m = Math.max(
          1,
          Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step),
        ),
        hard = b[2] === "line";
      for (let k = 0; k < m; k++) {
        const t = k / m,
          f = (j) =>
            hard
              ? b[j] + (c[j] - b[j]) * t
              : 0.5 *
                (2 * b[j] +
                  (c[j] - a[j]) * t +
                  (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
                  (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        out.push([f(0), f(1), b[2]]);
      }
    }
    if (!closed) out.push(pts[n - 1].slice(0, 3));
    return out;
  }
  const UP = 0.48,
    LOW = -0.38;
  const upper = spline(
    [
      [-16.3, 105.1, "line"],
      [-15.4, 112.2],
      [-17.2, 113.4],
      [-19.8, 113.5],
      [-21.7, 112.2],
      [-22.4, 109.5],
      [-21.9, 106.8],
      [-22.1, 104.6],
      [-19.7, 103.3],
      [-17.6, 103.6],
    ],
    0.45,
    true,
  );
  const lower = spline(
    [
      [-8.7, 98.3],
      [-7.0, 95.2],
      [-6.6, 91],
      [-7.6, 87.4],
      [-7.2, 84.5],
      [-5.4, 82.9],
      [-2.4, 83.1],
      [-0.9, 85.4],
      [-0.8, 88.2],
      [-3.2, 91.2],
      [-4.2, 93.8],
      [-2.9, 96],
      [-2.3, 97.5],
      [-5.2, 98.5],
    ],
    0.45,
    true,
  );
  // [x, z, water level from here on]
  const runA = spline(
    [
      [-31.4, 97.3, 1.42],
      [-30.3, 97.35, 0.97],
      [-28.8, 97.5, 0.97],
      [-27.2, 97.7, 0.86],
      [-26.1, 98.8, 0.78],
      [-25.5, 100.2, 0.74],
      [-24.6, 101.9, 0.68],
      [-23.3, 103.5, 0.6],
      [-22, 104.9, UP],
    ],
    0.34,
  );
  const runB = spline(
    [
      [-17.2, 104.4, UP],
      [-16.2, 103.9, 0.12],
      [-14.6, 103, 0.12],
      [-13.3, 101.9, -0.02],
      [-12.3, 100.2, -0.14],
      [-11, 99.2, -0.25],
      [-9.4, 98.4, LOW],
      [-8, 97.6, LOW],
    ],
    0.34,
  );
  const ringOf = (p) => p.map((q) => [q[0], q[1]]),
    ponds = [
      { ring: ringOf(upper), y: UP },
      { ring: ringOf(lower), y: LOW },
    ],
    inWater = (x, z) => ponds.some((p) => inside([p.ring], x, z));
  const stream = (x, z) => {
    let best = 1e9,
      y = 0;
    for (const r of [runA, runB])
      for (const p of r) {
        const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
        if (d < best) {
          best = d;
          y = p[2];
        }
      }
    return [Math.sqrt(best), y];
  };
  const sheet = (ring, y) => {
    const s = new THREE.Shape(ring.map((p) => new THREE.Vector2(p[0], -p[1])));
    wet.push([
      new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0),
    ]);
  };
  for (const p of ponds) sheet(p.ring, p.y);

  function rock(
    x,
    y,
    z,
    r,
    h,
    hex,
    {
      flat = 9,
      detail = r > 0.35 ? 1 : 0,
      calm = detail ? 0.85 : 0.55,
      hit,
    } = {},
  ) {
    // y: where it sits; h: height above y. flat: cut the top at this share of h
    const g = new THREE.IcosahedronGeometry(1, detail),
      p = g.attributes.position,
      E = [],
      a = rnd() * 9,
      b = rnd() * 9,
      ry = rnd() * 6.28,
      c = Math.cos(ry),
      s = Math.sin(ry),
      ox = 0.85 + rnd() * 0.4;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i),
        k =
          1 +
          calm *
            (0.15 * Math.sin(X * 4.1 + a) +
              0.12 * Math.sin(Z * 4.7 + b) +
              0.08 * Math.sin(Y * 6 + a * 2));
      const px = X * k * r * ox,
        pz = (Z * k * r) / ox,
        ex = X / ox,
        ez = Z * ox,
        top = Y * k > flat;
      E.push(
        top ? 0 : ex * c - ez * s,
        top ? 1 : (Y * r) / h,
        top ? 0 : ex * s + ez * c,
      );
      p.setXYZ(
        i,
        x + px * c - pz * s,
        y + Math.min(Y * k, flat) * h,
        z + px * s + pz * c,
      );
    }
    g.computeVertexNormals();
    const N = g.attributes.normal,
      v = new THREE.Vector3(),
      w = new THREE.Vector3();
    for (let i = 0; i < N.count; i++) {
      v.fromBufferAttribute(N, i);
      w.fromArray(E, i * 3).normalize();
      v.lerp(w, 0.68).normalize();
      N.setXYZ(i, v.x, v.y, v.z);
    } // water-worn: facets mostly smoothed away
    ground(add(g, hex), y - 0.05, y + h * 0.5, 0.72);
    if (hit ?? r > 0.42) {
      const q = [];
      for (let i = 0; i < 6; i++)
        q.push([
          x + Math.cos(i * 1.047) * r * 0.82,
          z + Math.sin(i * 1.047) * r * 0.82,
        ]);
      solid(q, y - 1, y + h * Math.min(flat, 0.82));
    }
  }
  function blades(x, y, z, n, H, spread, wide, hex, upright = 0.25) {
    // strap leaves from one crown: two bends and a point, shaded softly
    const P = [],
      N = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rnd() * 0.6,
        c = Math.cos(a),
        s = Math.sin(a),
        k = upright + (1 - upright) * Math.sqrt((i + 0.5) / n),
        R = spread * k * (0.8 + rnd() * 0.4),
        h = H * (1.05 - 0.35 * k) * (0.85 + rnd() * 0.3),
        w = wide * (0.8 + rnd() * 0.4),
        bx = x + c * 0.06,
        bz = z + s * 0.06;
      const pt = (f, yy, e) => [
          bx + c * R * f - s * w * e,
          y + yy,
          bz + s * R * f + c * w * e,
        ],
        A = pt(0, 0, -0.7),
        B = pt(0, 0, 0.7),
        C = pt(0.38, h * 0.8, 1),
        D = pt(0.38, h * 0.8, -1),
        E = pt(1, h * (1 - k * 0.55), 0),
        n0 = [c * 0.55, 0.83, s * 0.55];
      P.push(...A, ...C, ...B, ...A, ...D, ...C, ...D, ...E, ...C);
      for (let j = 0; j < 9; j++) N.push(...n0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    ground(add(g, hex), y, y + H * 0.55, 0.5);
  }
  function bush(x, z, r, h, hex, flower) {
    const y = heightAt(x, z) - 0.05,
      a = rnd() * 9;
    ctx.leafy.puff(x, y + h * 0.5, z, r, h * 0.75, hex);
    if (flower)
      for (let i = 0; i < 7; i++) {
        const q = i * 2.4 + a,
          e = 0.25 + 0.6 * rnd(),
          u = Math.sqrt(1 - e * e);
        add(
          new THREE.OctahedronGeometry(0.07 + rnd() * 0.05)
            .scale(1, 0.7, 1)
            .translate(
              x + Math.cos(q) * u * r * 1.02,
              y + h * (0.25 + e * 1.02),
              z + Math.sin(q) * u * r * 1.02,
            ),
          flower,
        );
      }
  }

  // ---- banks: lip under the water, rounded shoulder, then down to the ground; opened where the stream passes
  const deckSide = (x, z) => x > -16.6 && z > 105.3 && z < 112;
  for (const { ring, y } of ponds) {
    const cw = area(ring) > 0 ? 1 : -1,
      n = ring.length,
      rows = ring.map((p, i) => {
        const a = ring[(i + n - 1) % n],
          b = ring[(i + 1) % n],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          nx = ((b[1] - a[1]) / l) * cw,
          nz = (-(b[0] - a[0]) / l) * cw,
          out = (d) => [p[0] + nx * d, p[1] + nz * d];
        const g = heightAt(...out(1)),
          drop = Math.max(0, y + 0.15 - g),
          room = Math.max(
            0.75,
            Math.min(
              1.25 + drop * 1.5 + 0.25 * Math.sin(i * 0.9),
              toPath(...out(0.5)) + 0.5 - 1.3,
            ),
          ),
          top = Math.max(y + 0.13 + 0.04 * Math.sin(i * 1.7), g + 0.05),
          [d, sy] = stream(...out(0.4)),
          k = d < 0.62 ? 1 : 0;
        const v = (o, h) => {
          const q = out(o);
          return [q[0], k ? Math.min(h, sy - 0.07) : h, q[1]];
        };
        return [
          v(-0.12, y - 0.2),
          v(0.1, y + 0.05),
          v(Math.min(0.3, room * 0.4), top),
          v(
            room * 0.68,
            Math.max(top - 0.03, heightAt(...out(room * 0.68)) + 0.04),
          ),
          v(room, heightAt(...out(room)) - 0.12),
          top,
          k,
        ];
      });
    for (let i = 0; i < n; i++) {
      const a = rows[i],
        b = rows[(i + 1) % n];
      if (deckSide(...ring[i]) || deckSide(...ring[(i + 1) % n])) continue;
      face(WET, [a[0], b[0], b[1], a[1]]);
      for (let j = 1; j < 4; j++)
        face(j === 3 ? "#a99c84" : BANK, [a[j], b[j], b[j + 1], a[j + 1]]);
      if (i % 2 === 0 && !a[6] && !b[6]) {
        const c = rows[(i + 2) % n],
          m = deckSide(...ring[(i + 2) % n]) ? b : c;
        solid(
          [a[1], a[3], m[3], m[1]].map((q) => [q[0], q[2]]),
          -3,
          (a[5] + m[5]) / 2 - 0.02,
        );
      }
      const R = rnd();
      if (a[6] || b[6]) continue; // boulders set into the shoulder, as found
      if (i % 3 === 0) {
        const q = a[2],
          r = 0.22 + R * R * 0.42;
        rock(
          q[0],
          y + 0.02,
          q[2],
          r,
          r * (0.6 + rnd() * 0.25) + 0.06,
          pick(ROCK),
        );
      } else if (R < 0.3) {
        const q = a[3];
        rock(q[0], q[1] - 0.02, q[2], 0.14 + rnd() * 0.14, 0.16, pick(ROCK), {
          detail: 0,
        });
      }
    }
  }
  const falls = [],
    beds = []; // beds: the outlines of the streams
  for (const run of [runA, runB]) {
    let down = 0; // metres downstream
    const n = run.length,
      rows = run.map((p, i) => {
        const a = run[Math.max(0, i - 1)],
          b = run[Math.min(n - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          nx = (b[1] - a[1]) / l,
          nz = -(b[0] - a[0]) / l,
          w = 0.42 + 0.1 * Math.sin(i * 1.3);
        return {
          p,
          nx,
          nz,
          w,
          at: (o, y) => [p[0] + nx * o, y, p[1] + nz * o],
        };
      });
    beds.push(
      [
        ...rows.map((r) => r.at(-r.w, 0)),
        ...rows.map((r) => r.at(r.w, 0)).reverse(),
      ].map((p) => [p[0], p[2]]),
    );
    const strip = (q, c, speed) => {
      const g = new THREE.BufferGeometry(),
        o = [0, 2, 1, 0, 3, 2];
      g.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          o.flatMap((k) => q[k]),
          3,
        ),
      );
      wet.push([g, (i) => [...c[o[i]], speed]]);
    };
    for (let i = 0; i + 1 < n; i++) {
      const a = rows[i],
        b = rows[i + 1],
        y = a.p[2],
        y1 = b.p[2];
      const L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
      strip(
        [a.at(-a.w, y), a.at(a.w, y), b.at(b.w, y), b.at(-b.w, y)],
        [
          [down, -a.w],
          [down, a.w],
          [down + L, b.w],
          [down + L, -b.w],
        ],
        0.55,
      );
      down += L;
      if (y1 < y - 0.01) {
        // a fall: the water curls over a lip, with rocks to both sides
        const dx = b.p[0] - a.p[0],
          dz = b.p[1] - a.p[1],
          l = Math.hypot(dx, dz),
          f = (o, yy, s) => {
            const q = b.at(o, yy);
            return [q[0] + (dx / l) * s, yy, q[2] + (dz / l) * s];
          };
        falls.push({
          a: f(0, y, 0),
          dx: dx / l,
          dz: dz / l,
          nx: b.nx,
          nz: b.nz,
          w: b.w,
          y0: y,
          y1,
        });
        const D = y - y1,
          lip = (k) => [y + 0.012 - (D + 0.02) * k * k, -0.04 + 0.2 * k];
        for (let k = 0; k < 4; k++) {
          const [h0, s0] = lip(k / 4),
            [h1, s1] = lip((k + 1) / 4),
            d0 = down + (D * k) / 4,
            d1 = down + (D * (k + 1)) / 4;
          strip(
            [f(-b.w, h0, s0), f(b.w, h0, s0), f(b.w, h1, s1), f(-b.w, h1, s1)],
            [
              [d0, -b.w],
              [d0, b.w],
              [d1, b.w],
              [d1, -b.w],
            ],
            1.9,
          );
        }
        down += D;
        for (let k = 0; k < 10; k++) rnd(); // keeps the stones below where they have always lain
        for (const s of [-1, 1]) {
          const q = f(s * (b.w + 0.12), y, 0.05);
          rock(
            q[0],
            y1 - 0.05,
            q[2],
            0.2 + rnd() * 0.12,
            y - y1 + 0.2,
            pick(ROCK),
            { hit: false },
          );
        }
        const q = f((rnd() - 0.5) * 0.5, y1, 0.42);
        if (!inWater(q[0], q[2]))
          rock(q[0], y1 - 0.03, q[2], 0.13, 0.14, pick(ROCK), {
            detail: 0,
            hit: false,
          });
        for (let k = 0; k < 12; k++) rnd();
      }
      for (const s of [-1, 1]) {
        const prof = (r) => {
          const h = heightAt(...[r.at(s * 1.1, 0)].map((q) => [q[0], q[2]])[0]),
            yy = r.p[2],
            top = Math.max(yy + 0.1, h + 0.05),
            e = Math.max(0.35, (top - h) * 1.2);
          return [
            r.at(s * (r.w - 0.06), yy - 0.1),
            r.at(s * (r.w + 0.06), yy + 0.05),
            r.at(s * (r.w + 0.2), top),
            r.at(s * (r.w + 0.42), top - 0.02),
            r.at(s * (r.w + 0.42 + e), h - 0.1),
          ];
        };
        const A = prof(a),
          B = prof(b),
          mid = A[2];
        if (inWater(mid[0], mid[2]) || inWater(B[2][0], B[2][2])) continue;
        for (let j = 0; j < 4; j++)
          face(j ? BANK : WET, [A[j], B[j], B[j + 1], A[j + 1]]);
        if (rnd() < 0.42) {
          const q = rnd() < 0.6 ? A[2] : A[4],
            r = 0.16 + rnd() * 0.2;
          if (toPath(q[0], q[2]) > 1.15)
            rock(q[0], q[1] - 0.04, q[2], r, r * 0.8, pick(ROCK), {
              detail: r > 0.26 ? 1 : 0,
              hit: false,
            });
        }
      }
    }
  }
  for (const [dx, dz, r, h] of [
    [-0.5, 0, 0.75, 1.0],
    [-0.15, -0.85, 0.6, 0.75],
    [-0.1, 0.85, 0.62, 0.7],
    [-1.1, 0.5, 0.5, 0.5],
    [-1.0, -0.6, 0.55, 0.55],
  ]) {
    const x = -31.6 + dx,
      z = 97.3 + dz;
    rock(x, heightAt(x, z) + 0.1, z, r, h, pick(ROCK));
  } // the spring

  // ---- footbridges: dark planks on two beams, arched a little
  for (const [x0, z0, x1, z1, w, mid] of [
    [-28.95, 95.2, -28.75, 99.9, 2.0, 1.32],
    [-15.05, 100.9, -13.75, 104.9, 1.9, 0.46],
  ]) {
    const l = Math.hypot(x1 - x0, z1 - z0),
      ux = (x1 - x0) / l,
      uz = (z1 - z0) / l,
      g0 = heightAt(x0, z0),
      g1 = heightAt(x1, z1),
      n = 16,
      top = (t) =>
        g0 +
        (g1 - g0) * t +
        0.04 +
        (mid - (g0 + g1) / 2 - 0.04) * (1 - (2 * t - 1) ** 2),
      pt = (t, o, y) => [x0 + ux * l * t - uz * o, y, z0 + uz * l * t + ux * o];
    for (let i = 0; i < n; i++) {
      const a = i / n + 0.004,
        b = (i + 1) / n - 0.004,
        ya = top(a),
        yb = top(b),
        h = w / 2,
        c = pick([WOOD, "#785942", "#664a33", "#80624a"]);
      face(c, [pt(a, -h, ya), pt(a, h, ya), pt(b, h, yb), pt(b, -h, yb)]);
      face("#4f3a29", [
        pt(a, -h, ya - 0.06),
        pt(a, h, ya - 0.06),
        pt(b, h, yb - 0.06),
        pt(b, -h, yb - 0.06),
      ]);
      for (const s of [-1, 1]) {
        face("#5c4430", [
          pt(a, s * h, ya),
          pt(b, s * h, yb),
          pt(b, s * h, yb - 0.06),
          pt(a, s * h, ya - 0.06),
        ]);
        const u = i / n,
          v = (i + 1) / n,
          f = s * (h - 0.1),
          e = s * (h - 0.2),
          q = [top(u), top(v)];
        face("#574130", [
          pt(u, f, q[0] + 0.09),
          pt(v, f, q[1] + 0.09),
          pt(v, f, q[1] - 0.2),
          pt(u, f, q[0] - 0.2),
        ]);
        face("#574130", [
          pt(u, e, q[0] + 0.09),
          pt(v, e, q[1] + 0.09),
          pt(v, e, q[1]),
          pt(u, e, q[0]),
        ]);
        face("#7a5c43", [
          pt(u, f, q[0] + 0.09),
          pt(v, f, q[1] + 0.09),
          pt(v, e, q[1] + 0.09),
          pt(u, e, q[0] + 0.09),
        ]);
      }
      if (i % 2 === 0) {
        const t1 = (i + 2) / n;
        solid(
          [pt(i / n, -h, 0), pt(i / n, h, 0), pt(t1, h, 0), pt(t1, -h, 0)].map(
            (q) => [q[0], q[2]],
          ),
          Math.min(top(i / n), top(t1)) - 0.3,
          top((i + 1) / n) - 0.01,
        );
      }
    }
    for (const t of [0, 1])
      for (const s of [-1, 1]) {
        const q = pt(t, s * (w / 2 + 0.3), 0);
        rock(
          q[0],
          heightAt(q[0], q[2]) - 0.02,
          q[2],
          0.3 + rnd() * 0.1,
          0.34,
          pick(ROCK),
        );
      }
  }

  // ---- the paved edge on the straight side of the upper pond, with two broad steps down to the path
  {
    const a = [-16.25, 105.5],
      b = [-15.5, 111.9],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      pt = (s, o, y) => [a[0] + ux * s + uz * o, y, a[1] + uz * s - ux * o];
    for (const [o0, o1, top, hex] of [
      [-0.12, 1.35, UP + 0.09, "#c4b9a3"],
      [1.35, 1.75, UP - 0.13, "#bcb09a"],
      [1.75, 2.15, UP - 0.35, "#c4b9a3"],
    ]) {
      for (let i = 0; i < 4; i++) {
        const s0 = (l * i) / 4 + 0.015,
          s1 = (l * (i + 1)) / 4 - 0.015;
        face(i % 2 ? hex : "#cabfa9", [
          pt(s0, o0, top),
          pt(s1, o0, top),
          pt(s1, o1, top),
          pt(s0, o1, top),
        ]);
      }
      const q = [pt(0, o0, 0), pt(l, o0, 0), pt(l, o1, 0), pt(0, o1, 0)];
      face(
        "#8f8470",
        q.map((p) => [p[0], top - 0.012, p[2]]),
      );
      q.forEach((p, i) => {
        const r = q[(i + 1) % 4];
        face("#a89c86", [
          [p[0], -0.9, p[2]],
          [r[0], -0.9, r[2]],
          [r[0], top, r[2]],
          [p[0], top, p[2]],
        ]);
      });
      solid(
        q.map((p) => [p[0], p[2]]),
        -3,
        top,
      );
    }
    for (const [s, o, r] of [
      [-0.2, 0.5, 0.55],
      [-0.1, 1.3, 0.42],
      [l + 0.15, 0.55, 0.5],
      [l + 0.1, 1.35, 0.45],
      [l + 0.2, 2.0, 0.3],
    ]) {
      const q = pt(s, o, 0);
      rock(
        q[0],
        heightAt(q[0], q[2]),
        q[2],
        r,
        UP + 0.28 - heightAt(q[0], q[2]) - o * 0.12,
        pick(ROCK),
      );
    }
  }

  // ---- in the water: basking rocks and logs (their tops are flat and known), cattails, lilies
  const turtleRocks = [],
    bask = (x, z, r, h, y, hex) => {
      rock(x, y - 0.12, z, r * 1.3, (h + 0.12) / 0.62, hex, {
        flat: 0.62,
        hit: true,
      });
      turtleRocks.push({ x, y: y + h, z, r });
    };
  bask(-18.9, 107.6, 0.62, 0.24, UP, "#c9c4b9");
  bask(-20.6, 110.9, 0.42, 0.2, UP, "#aaa499");
  bask(-4.3, 86.4, 0.6, 0.25, LOW, "#c4beb2");
  bask(-5.4, 90.1, 0.45, 0.2, LOW, "#a59f94");
  bask(-5.8, 95.4, 0.5, 0.22, LOW, "#bfb7a9");
  bask(-2.6, 88.8, 0.36, 0.18, LOW, "#b5a898");
  const log = (x, z, yaw, L, y) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      r = 0.17;
    add(
      new THREE.CylinderGeometry(r * 0.8, r * 1.1, L, 9)
        .rotateZ(Math.PI / 2)
        .rotateY(-yaw)
        .translate(x, y + 0.05, z),
      "#7c6650",
    );
    for (const e of [-1, 1])
      add(
        new THREE.CircleGeometry(r * 0.8, 9)
          .rotateY((e * Math.PI) / 2)
          .translate(e * (L / 2 + 0.012), 0, 0)
          .rotateY(-yaw)
          .translate(x, y + 0.05, z),
        "#b89a75",
      );
    add(
      new THREE.CylinderGeometry(0.035, 0.06, 0.5, 5)
        .rotateZ(0.7)
        .translate(x + c * L * 0.3, y + 0.32, z + s * L * 0.3),
      "#6d5946",
    );
    for (const o of [-0.55, 0.25])
      turtleRocks.push({
        x: x + c * o,
        y: y + 0.05 + r * 0.94,
        z: z + s * o,
        r: 0.2,
      });
  };
  log(-20.1, 105.6, 0.35, 2.3, UP);
  log(-4.6, 93.2, 1.15, 2.1, LOW);
  for (const [x, z, y, k] of [
    [-17.2, 110.6, UP, 1.15],
    [-17.8, 111.5, UP, 0.9],
    [-21.3, 108.4, UP, 0.7],
    [-2.0, 85.2, LOW, 1.05],
    [-6.5, 88.0, LOW, 0.8],
    [-3.5, 96.9, LOW, 0.75],
  ]) {
    // cattails on their mud islands
    rock(x, y - 0.06, z, 0.5 * k, 0.14, "#5d4c38", { detail: 0, hit: false });
    blades(x, y, z, 26, 2.0 * k, 0.7 * k, 0.028, "#8fa351", 0.12);
    blades(x + 0.12, y, z - 0.1, 12, 1.5 * k, 0.85 * k, 0.026, "#b3a05c", 0.2);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + x,
        q = 0.2 * k;
      add(
        new THREE.CylinderGeometry(0.035, 0.035, 0.24, 5).translate(
          x + Math.cos(a) * q,
          y + 1.75 * k - i * 0.1,
          z + Math.sin(a) * q,
        ),
        "#583a22",
      );
      add(
        new THREE.CylinderGeometry(0.008, 0.012, 1.7 * k, 3, 1, true).translate(
          x + Math.cos(a) * q,
          y + 0.85 * k,
          z + Math.sin(a) * q,
        ),
        "#8a9650",
      );
    }
  }
  for (const [cx, cz, y, n] of [
    [-20.2, 112, UP, 9],
    [-17.6, 105.4, UP, 7],
    [-3.2, 84.6, LOW, 8],
    [-5.9, 92.6, LOW, 8],
    [-4.6, 97, LOW, 7],
  ])
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        d = 0.22 * Math.sqrt(i) + rnd() * 0.18,
        r = 0.13 + rnd() * 0.1,
        x = cx + Math.cos(a) * d * 1.7,
        z = cz + Math.sin(a) * d * 1.7;
      if (!inWater(x, z)) continue;
      add(
        new THREE.CircleGeometry(r, 8, rnd() * 6, 5.7)
          .rotateX(-Math.PI / 2)
          .translate(x, y + 0.014 + i * 0.001, z),
        pick(["#6f9448", "#7fa052", "#5f8540"]),
      );
      if (i % 4 === 1) {
        add(
          new THREE.ConeGeometry(0.085, 0.1, 7, 1, true)
            .rotateX(Math.PI)
            .translate(x, y + 0.08, z),
          "#f0a9c0",
        );
        add(
          new THREE.ConeGeometry(0.045, 0.09, 5, 1, true)
            .rotateX(Math.PI)
            .translate(x, y + 0.1, z),
          "#fbe3ea",
        );
      }
    }

  // ---- planting: strap-leaf clumps and shrubs scattered round the banks, clear of paths and water
  const free = (x, z, m) =>
    toPath(x, z) > 1.35 + m &&
    !inWater(x, z) &&
    stream(x, z)[0] > 0.95 + m &&
    Math.min(
      line(x, z, [...ponds[0].ring, ponds[0].ring[0]]),
      line(x, z, [...ponds[1].ring, ponds[1].ring[0]]),
    ) >
      0.95 + m &&
    !(x > -17.2 && x < -12.6 && z > 104.6 && z < 112.6) &&
    Math.hypot(x + 2.6, z - 102.2) > 1.8 + m;
  const taken = [],
    put = (n, near, far, m, fn) => {
      for (let i = 0, k = 0; k < n && i < 900; i++) {
        const x = -33.5 + rnd() * 35,
          z = 79 + rnd() * 40,
          d = Math.min(
            ...ponds.map((p) => line(x, z, p.ring)),
            stream(x, z)[0],
          );
        if (
          d < near ||
          d > far ||
          !free(x, z, m) ||
          taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + m * 1.6)
        )
          continue;
        taken.push([x, z, m * 1.2]);
        fn(x, z, k++);
      }
    };
  put(37, 0.9, 3.6, 0.25, (x, z, k) => {
    const s = 0.8 + rnd() * 0.5;
    blades(x, heightAt(x, z), z, 18, 0.85 * s, 0.8 * s, 0.065, pick(LEAF));
    if (k % 4 === 0)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1;
        add(
          new THREE.OctahedronGeometry(0.07).translate(
            x + Math.cos(a) * 0.25,
            heightAt(x, z) + 0.85 * s,
            z + Math.sin(a) * 0.25,
          ),
          k % 8 ? "#f4efe2" : "#8f86c9",
        );
      }
  });
  put(11, 1.2, 5.2, 0.5, (x, z) =>
    bush(x, z, 0.6 + rnd() * 0.35, 0.62 + rnd() * 0.2, "#6b7f46", "#e8a3b4"),
  );
  put(12, 1.4, 7, 0.55, (x, z) =>
    bush(
      x,
      z,
      0.65 + rnd() * 0.45,
      0.6 + rnd() * 0.3,
      pick(["#5d7a3a", "#6a8742", "#54702f"]),
    ),
  );
  put(7, 1.5, 8, 0.6, (x, z) => {
    const r = 0.4 + rnd() * 0.35;
    rock(x, heightAt(x, z) - 0.05, z, r, r * 0.95, pick(ROCK));
  });

  rock(-20.9, heightAt(-20.9, 101.7) - 0.05, 101.7, 1.0, 1.05, "#7f7e7c");
  rock(-19.5, heightAt(-19.5, 101.9) - 0.05, 101.9, 0.5, 0.5, ROCK[1]); // the big dark one over the falls
  // the memorial boulder with its two bronze plaques, facing the walk
  {
    const x = -2.6,
      z = 102.2,
      y = heightAt(x, z);
    rock(x, y - 0.05, z, 1.02, 1.2, "#c4a997", { detail: 2, calm: 0.22 });
    for (const [a, w] of [
      [0.2, 0.46],
      [0.95, 0.34],
    ])
      add(
        new THREE.BoxGeometry(w, 0.38, 0.06)
          .rotateX(-0.42)
          .translate(0, 0.72, 0.83)
          .rotateY(a)
          .translate(x, y, z),
        "#5d432b",
      );
  }
  // benches: timber slats on dark iron
  for (const [x, z, yaw] of [
    [-19.6, 117.8, Math.PI],
    [-12.3, 87.2, Math.PI / 2],
    [-30.9, 104.4, Math.PI / 2],
  ]) {
    const y = heightAt(x, z),
      B = (w, h, d, a, b, c, hex, rx = 0) =>
        add(
          new THREE.BoxGeometry(w, h, d)
            .rotateX(rx)
            .translate(a, b, c)
            .rotateY(yaw)
            .translate(x, y, z),
          hex,
        ); // yaw 0 looks toward +z
    for (let i = 0; i < 4; i++)
      B(1.7, 0.04, 0.1, 0, 0.46, 0.2 - i * 0.125, "#9a6b42");
    for (let i = 0; i < 3; i++)
      B(1.7, 0.1, 0.035, 0, 0.6 + i * 0.135, -0.24 - i * 0.03, "#9a6b42", -0.2);
    for (const s of [-0.72, 0.72]) {
      B(0.06, 0.46, 0.06, s, 0.22, 0.18, "#35322f");
      B(0.06, 0.92, 0.06, s, 0.45, -0.27, "#35322f", -0.1);
      B(0.06, 0.05, 0.5, s, 0.67, -0.02, "#35322f");
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    solid(
      [
        [-0.85, -0.3],
        [0.85, -0.3],
        [0.85, 0.26],
        [-0.85, 0.26],
      ].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]),
      y - 1,
      y + 0.48,
    );
  }
  // low bollard lights by the water
  for (const [x, z] of [
    [-24.9, 110.9],
    [-12.7, 98.4],
    [-11.9, 90.6],
    [-23.6, 114.0],
    [-27.2, 94.9],
    [-6.6, 104.4],
  ]) {
    const y = heightAt(x, z);
    add(
      new THREE.CylinderGeometry(0.07, 0.08, 0.62, 8).translate(x, y + 0.3, z),
      "#3a3733",
    );
    add(
      new THREE.CylinderGeometry(0.075, 0.075, 0.14, 8).translate(
        x,
        y + 0.68,
        z,
      ),
      "#ffdca0",
      { glow: 1 },
    );
    add(
      new THREE.ConeGeometry(0.13, 0.09, 8).translate(x, y + 0.79, z),
      "#3a3733",
    );
    lamps.push({ x, y: y + 0.7, z });
  }

  for (const { hex, glow, p } of soup.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    parts.push(paint(g, hex, { glow }));
  }
  const surface = body({
    shapes: [ringOf(upper), ringOf(lower), ...beds],
    rocks: turtleRocks.map((r) => [r.x, r.z, r.r * 1.06]),
    drops: falls.map((f) => [
      f.a[0] + f.dx * 0.22,
      f.a[2] + f.dz * 0.22,
      0.3 + (f.y0 - f.y1) * 0.4,
    ]),
    kind: 0,
    foam: 0.8,
  });
  const out = new THREE.Group();
  out.add(
    new THREE.Mesh(mergeGeometries(parts), material),
    new THREE.Mesh(
      mergeGeometries(wet.map(([g, run]) => surface(g, run))),
      water,
    ),
    splash(),
  );

  function splash() {
    // drops tumbling over the falls
    return spray(
      falls.flatMap((f) => {
        const D = f.y0 - f.y1;
        return [-0.6, 0, 0.6].map((o) => ({
          p: [f.a[0] + f.nx * f.w * o, f.y0 + 0.02, f.a[2] + f.nz * f.w * o],
          v: [f.dx * 0.55, 0.35, f.dz * 0.55],
          y: f.y1 + 0.01,
          w: 0,
          n: 3 + D * 12,
          j: 0.3,
          size: 0.013,
          splash: 3 + D * 14,
          mist: D > 0.3 ? 1 : 0,
        }));
      }),
      rnd,
    );
  }

  const big =
      Math.abs(area(ponds[0].ring)) > Math.abs(area(ponds[1].ring))
        ? ponds[0]
        : ponds[1],
    mid = big === ponds[0] ? [-18.9, 109.4] : [-4.6, 89.4];
  const tree = (x, z, kind, s) => ({ x, z, kind, s });
  out.userData = {
    solids,
    lamps,
    trees: [
      tree(-25.7, 107.6, "broad", 1.0),
      tree(-33.2, 102.2, "broad", 1.05),
      tree(-32.4, 108.6, "olive", 1.2),
      tree(-32.2, 88.6, "broad", 1.05),
      tree(-25.4, 92.6, "oak", 1.0),
      tree(-20.2, 98.4, "broad", 1.1),
      tree(-17.8, 91.6, "broad", 1.0),
      tree(-25.7, 82, "oak", 1.0),
      tree(-14, 82.5, "broad", 0.95),
      tree(-31, 78, "broad", 0.95),
      tree(-19.5, 76.2, "olive", 1.1),
      tree(-3.6, 76.6, "broad", 1.0),
      tree(-27.5, 119.4, "broad", 1.05),
      tree(-31.4, 125, "oak", 0.95),
      tree(-20.6, 121.6, "olive", 1.15),
      tree(-10.2, 120.8, "oak", 1.0),
      tree(-3.8, 117.6, "broad", 0.9),
      tree(-15.8, 127, "broad", 1.0),
      tree(-0.4, 92.6, "broad", 0.95),
      tree(1, 109.6, "olive", 0.95),
    ],
    keep: [
      [
        [-38.6, 72],
        [2.8, 72],
        [2.8, 131],
        [-38.6, 131],
      ],
    ],
    paint: [
      {
        rings: [
          spline(
            [
              [-33.6, 94],
              [-32, 84],
              [-24, 80.6],
              [-13, 80],
              [-4, 79.4],
              [2, 84],
              [2.2, 96],
              [1.6, 106],
              [-1, 111.4],
              [-9, 115],
              [-17, 119],
              [-28, 117.4],
              [-34, 110],
            ],
            1.2,
            true,
          ).map((p) => [p[0], p[1]]),
        ],
        color: "#75604d",
        under: true,
        mask: "#00f",
      },
      ...[
        [-21.5, 88.5, 4.2, 3],
        [-30.8, 106.5, 2.2, 4.6],
        [-16.8, 96.6, 2, 3],
        [-6, 110, 4.2, 1.6],
        [-0.4, 98.6, 1.5, 2.6],
      ].map(([x, z, a, b]) => ({
        rings: [
          Array.from({ length: 14 }, (_, i) => [
            x + Math.cos(i * 0.4488) * a * (1 + 0.12 * Math.sin(i * 2)),
            z + Math.sin(i * 0.4488) * b * (1 + 0.12 * Math.cos(i * 3)),
          ]),
        ],
        color: "#7f9448",
        under: true,
        mask: "#f00",
      })),
    ],
    spots: {
      pond: { x: mid[0], y: big.y, z: mid[1] },
      turtleRocks,
      pondRings: ponds.map((p) => ({ ring: p.ring, y: p.y })),
    },
  };
  return out;
}
