// shell.js: what the whole-building landmarks share on top of kit(): walls with real window openings round a mapped
// footprint, flat roofs behind a parapet, carved names, and passages you can walk through (cut out of the walls and out
// of the footprint the player collides with).
import { FONT as BASE } from "./annenberg.js";
import { roofAt } from "../buildings.js";

const FONT = {
  ...BASE,
  J: "1030 3041 4146 0110",
  K: "0006 0246 1340",
  P: "0006 0636 3645 4534 3403",
  U: "0601 0110 1030 3041 4146",
  Q: `${BASE.O} 2240`,
  V: "0620 2046",
  X: "0046 0640",
  Z: "0646 4600 0040",
  "&": "4014 1415 1526 2635 3524 2402 0201 0110 1030 3042",
};
export const rect = (x0, z0, x1, z1) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];

export function shell(ctx, K) {
  const { THREE, records, heightAt, inside, area } = ctx,
    { wall, slab, quad, tri, box, lathe, rnd, night } = K,
    solids = [],
    gates = [],
    V2 = THREE.Vector2;
  // Wall frame for a footprint edge a -> b: origin at the left end seen from outside, u to the right, w outwards.
  const frameOf = (a, b) => {
    const dx = a[0] - b[0],
      dz = a[1] - b[1],
      L = Math.hypot(dx, dz) || 1,
      d = [dx / L, 0, dz / L],
      n = [-d[2], 0, d[0]];
    return {
      d,
      n,
      L,
      at: (u, y, w = 0) => [
        b[0] + d[0] * u + n[0] * w,
        y,
        b[1] + d[2] * u + n[2] * w,
      ],
    };
  };
  const SIDE = (n) =>
    Math.abs(n[0]) > Math.abs(n[2])
      ? n[0] > 0
        ? "E"
        : "W"
      : n[2] > 0
        ? "S"
        : "N";
  function edges(rings, self) {
    let X0 = 1e9,
      Z0 = 1e9,
      X1 = -1e9,
      Z1 = -1e9;
    for (const [x, z] of rings[0]) {
      X0 = Math.min(X0, x);
      X1 = Math.max(X1, x);
      Z0 = Math.min(Z0, z);
      Z1 = Math.max(Z1, z);
    }
    const near = records.filter(
        (o) =>
          o !== self &&
          o.box[0] < X1 + 3 &&
          o.box[2] > X0 - 3 &&
          o.box[1] < Z1 + 3 &&
          o.box[3] > Z0 - 3,
      ),
      out = [];
    rings.forEach((r, ring) =>
      r.forEach((p, i) => {
        let a = p,
          b = r[(i + 1) % r.length],
          f = frameOf(a, b);
        if (f.L < 0.3) return;
        const m = f.at(f.L / 2, 0, 0.12);
        if (inside(rings, m[0], m[2])) {
          [a, b] = [b, a];
          f = frameOf(a, b);
        }
        let g = 1e9;
        for (let u = 0; u <= f.L; u += 3) {
          const q = f.at(u, 0);
          g = Math.min(g, heightAt(q[0], q[2]));
        }
        const c = f.at(f.L / 2, 0);
        out.push({
          f,
          L: f.L,
          a,
          b,
          ring,
          i,
          x: c[0],
          z: c[2],
          side: SIDE(f.n),
          ground: g,
          open: (u) => {
            const q = f.at(u, 0, 1.3);
            return !near.some((o) => inside(o.rings, q[0], q[2]));
          },
        });
      }),
    );
    return out;
  }
  // Evenly spaced openings along an edge, leaving out any that would look straight into the next building.
  function row(e, { step = 3.4, m = 1.3, n, skip, ...o }) {
    const k = n ?? Math.max(0, Math.round((e.L - 2 * m) / step)),
      s = (e.L - 2 * m) / Math.max(1, k),
      out = [];
    for (let i = 0; i < k; i++) {
      const u = m + s * (i + 0.5);
      if (e.open(u) && !skip?.(u, i, k, e))
        out.push({
          u,
          g: night(),
          ...(typeof o.each === "function" ? { ...o, ...o.each(u, i, k) } : o),
        });
    }
    return out;
  }
  // Walls round a footprint. at(e) returns that edge's openings; passages cut by tunnel() are added by themselves.
  function walls(rings, { self, foot, top, col, at, k = 1, inner, only }) {
    const es = edges(rings, self);
    for (const e of es) {
      if (only && !only(e)) continue;
      const y0 = foot ?? e.ground - 0.9,
        y1 = typeof top === "function" ? top(e) : top;
      let open = (at?.(e) || []).filter(
        (o) =>
          o.u - o.w / 2 > 0.15 &&
          o.u + o.w / 2 < e.L - 0.15 &&
          o.y + o.h < y1 - 0.1,
      );
      for (const g of gates) {
        const dx = g.x - e.b[0],
          dz = g.z - e.b[1],
          u = dx * e.f.d[0] + dz * e.f.d[2],
          w = dx * e.f.n[0] + dz * e.f.n[2];
        if (
          g.top <= y0 + 0.1 ||
          Math.abs(w) > 0.4 ||
          u < g.w / 2 ||
          u > e.L - g.w / 2
        )
          continue;
        open = open.filter(
          (o) =>
            Math.abs(o.u - u) > (o.w + g.w) / 2 + 0.35 || o.y > g.top + 0.35,
        );
        open.push({
          u,
          y: y0,
          w: g.w,
          h: g.top - y0,
          arch: g.arch,
          door: 1,
          thru: 1,
          ring: g.ring,
          rc: g.rc,
        });
      }
      wall(e.f, e.L, y0, y1, open, typeof col === "function" ? col(e) : col, {
        k,
        inner,
      });
      e.y0 = y0;
      e.y1 = y1;
    }
    return es;
  }
  // A moulding right round: proud by w, mitred by running past the corners.
  const band = (es, y0, y1, w, col, o = {}) => {
    for (const e of es)
      slab(e.f, -w, e.L + w, y0, y1, 0, w, col, { open: "s", ...o });
  };
  const inset = (r, d) => {
    const s = area(r) > 0 ? 1 : -1;
    return r.map((p, i) => {
      const q = r[(i - 1 + r.length) % r.length],
        t = r[(i + 1) % r.length],
        N = (a, b) => {
          const x = b[0] - a[0],
            z = b[1] - a[1],
            l = Math.hypot(x, z) || 1;
          return [(z / l) * s, (-x / l) * s];
        },
        a = N(q, p),
        b = N(p, t);
      let mx = a[0] + b[0],
        mz = a[1] + b[1];
      const l = Math.hypot(mx, mz) || 1;
      mx /= l;
      mz /= l;
      const k = d / Math.max(0.4, mx * a[0] + mz * a[1]);
      return [p[0] - mx * k, p[1] - mz * k];
    });
  };
  function cap(rings, y, col, up = 1, k = 1) {
    const c = rings.map((r) => r.map((p) => new V2(p[0], p[1]))),
      all = c.flat();
    for (const f of THREE.ShapeUtils.triangulateShape(c[0], c.slice(1)))
      tri(...f.map((i) => [all[i].x, y, all[i].y]), col, [0, up, 0], k);
  }
  // Flat roof at y behind a parapet that stands up to par, with a coping.
  function flat(
    rings,
    y,
    par,
    { col = "#cfc8ba", trim = "#e2d8c2", t = 0.34 } = {},
  ) {
    const ins = rings.map((r, i) => inset(r, i ? -t : t));
    cap(ins, y, col);
    rings.forEach((r, i) => {
      const q = ins[i];
      r.forEach((p, j) => {
        const m = (j + 1) % r.length;
        quad(
          [p[0], par, p[1]],
          [r[m][0], par, r[m][1]],
          [q[m][0], par, q[m][1]],
          [q[j][0], par, q[j][1]],
          trim,
          [0, 1, 0],
        );
        const c = [(q[j][0] + q[m][0]) / 2, (q[j][1] + q[m][1]) / 2],
          o = [(p[0] + r[m][0]) / 2, (p[1] + r[m][1]) / 2];
        quad(
          [q[j][0], y, q[j][1]],
          [q[m][0], y, q[m][1]],
          [q[m][0], par, q[m][1]],
          [q[j][0], par, q[j][1]],
          trim,
          [c[0] - o[0], 0, c[1] - o[1]],
          0.9,
        );
      });
    });
  }
  // Boxes of plant on a flat roof, kept clear of the edge.
  function plant(
    x0,
    z0,
    x1,
    z1,
    y,
    n,
    cols = ["#bdb7aa", "#aba79d", "#c9c3b6", "#9fa09b"],
  ) {
    for (let i = 0; i < n; i++) {
      const w = 1 + rnd() * 2.4,
        d = 1 + rnd() * 2,
        h = 0.8 + rnd() * 1.5,
        x = x0 + w + rnd() * (x1 - x0 - 2 * w),
        z = z0 + d + rnd() * (z1 - z0 - 2 * d),
        c = cols[(rnd() * cols.length) | 0];
      box(x - w, y, z - d, x + w, y + h, z + d, c);
      box(
        x - w * 0.7,
        y + h,
        z - d * 0.7,
        x + w * 0.7,
        y + h + 0.12,
        z + d * 0.7,
        "#85857f",
      );
    }
  }
  const panels = (x0, z0, x1, z1, y, rows) => {
    for (let j = 0; j < rows; j++) {
      const d = (z1 - z0) / rows,
        a = z0 + d * j + 0.2,
        b = a + d * 0.72;
      quad(
        [x0, y + 0.75, a],
        [x1, y + 0.75, a],
        [x1, y + 0.3, b],
        [x0, y + 0.3, b],
        "#26303f",
        [0, 1, 0.3],
      );
      quad(
        [x0, y, a],
        [x1, y, a],
        [x1, y + 0.75, a],
        [x0, y + 0.75, a],
        "#6d7176",
        [0, 0, -1],
      );
      for (let x = x0 + 2; x < x1; x += 2)
        quad(
          [x, y + 0.765, a],
          [x + 0.05, y + 0.765, a],
          [x + 0.05, y + 0.315, b],
          [x, y + 0.315, b],
          "#8d95a0",
          [0, 1, 0.3],
        );
    }
  };
  // Letters in strokes on a wall frame, left edge at u (or centred on it), foot at y.
  function text(
    f,
    str,
    u,
    y,
    h,
    col,
    { w = 0.03, t = 0.13, gap = 0.34, wide = 0.62, centre = true } = {},
  ) {
    const cw = (c) =>
        c === " "
          ? h * 0.5
          : c === "I"
            ? h * 0.12
            : h * wide * (c === "M" || c === "W" ? 1.2 : 1),
      L = [...str].reduce((a, c) => a + cw(c) + h * gap, -h * gap);
    let s = centre ? u - L / 2 : u;
    for (const c of str) {
      for (const q of (FONT[c] || "").split(" ")) {
        if (!q) continue;
        const [a, b, x, z] = [...q].map(Number),
          g = cw(c) / 4,
          ax = s + (c === "I" ? cw(c) / 2 : a * g),
          ay = y + (b * h) / 6,
          bx = s + (c === "I" ? cw(c) / 2 : x * g),
          by = y + (z * h) / 6,
          l = Math.hypot(bx - ax, by - ay) || 1,
          r = (h * t) / 2,
          ox = (-(by - ay) / l) * r,
          oy = ((bx - ax) / l) * r,
          ex = ((bx - ax) / l) * r * 0.8,
          ey = ((by - ay) / l) * r * 0.8;
        quad(
          f.at(ax - ex - ox, ay - ey - oy, w),
          f.at(bx + ex - ox, by + ey - oy, w),
          f.at(bx + ex + ox, by + ey + oy, w),
          f.at(ax - ex + ox, ay - ey + oy, w),
          col,
          f.n,
          1,
          -1,
        );
      }
      s += cw(c) + h * gap;
    }
    return L;
  }
  // A straight passage through a building along x or z, centred on c, between the walls near p0 and p1. It is taken out of
  // rec.rings, lined, floored, and roofed with a solid, so you walk under it and can still stand on the roof above.
  function tunnel(
    rec,
    {
      axis,
      c,
      w = 2.8,
      p0,
      p1,
      h = 3.1,
      arch = 1,
      col = "#e0cfab",
      floor = "#a56a55",
      ring = 0,
      rc,
      lamps,
    },
  ) {
    const A = axis === "x" ? 0 : 1,
      B = 1 - A,
      hit = (s, p) => {
        let best = null;
        rec.rings.forEach((r, ri) =>
          r.forEach((a, i) => {
            const b = r[(i + 1) % r.length];
            if ((a[B] - s) * (b[B] - s) > 0 || Math.abs(a[B] - b[B]) < 0.01)
              return;
            const t = (s - a[B]) / (b[B] - a[B]),
              v = a[A] + (b[A] - a[A]) * t,
              d = Math.abs(v - p);
            if (!best || d < best.d) best = { d, r: ri, i, v };
          }),
        );
        return best;
      };
    const s0 = c - w / 2,
      s1 = c + w / 2,
      a0 = hit(s0, p0),
      a1 = hit(s1, p0),
      b0 = hit(s0, p1),
      b1 = hit(s1, p1),
      pt = (v, s) => (A ? [s, v] : [v, s]);
    if (a0.r !== a1.r || a0.i !== a1.i || b0.r !== b1.r || b0.i !== b1.i)
      throw new Error("tunnel: the ends must each lie on one wall");
    const flip = (r) => {
        const p = rec.rings[a0.r][a0.i],
          q = rec.rings[a0.r][(a0.i + 1) % rec.rings[a0.r].length];
        return q[B] > p[B];
      },
      up = flip(),
      P1 = up ? pt(a0.v, s0) : pt(a1.v, s1),
      P2 = up ? pt(a1.v, s1) : pt(a0.v, s0),
      Q1 = up ? pt(b0.v, s0) : pt(b1.v, s1),
      Q2 = up ? pt(b1.v, s1) : pt(b0.v, s0),
      R = rec.rings,
      old = { ...rec, rings: R };
    rec.roofAt ||= (x, z) => roofAt(old, x, z);
    if (a0.r !== b0.r) {
      const O = R[a0.r];
      let H = R[b0.r],
        i = b0.i;
      const n = H.length,
        h0 = H[i],
        h1 = H[(i + 1) % n];
      if (h1[B] > h0[B] === up) {
        H = [...H].reverse();
        i = (n - 2 - i + n) % n;
      }
      const hole = [...H.slice(i + 1), ...H.slice(0, i + 1)];
      const m = [
        ...O.slice(0, a0.i + 1),
        P1,
        Q1,
        ...hole,
        Q2,
        P2,
        ...O.slice(a0.i + 1),
      ];
      rec.rings = [m, ...R.filter((_, k) => k !== a0.r && k !== b0.r)];
    } else {
      const r = R[a0.r],
        sw = a0.i > b0.i,
        a = sw ? b0.i : a0.i,
        b = sw ? a0.i : b0.i,
        [p1_, p2_, q1_, q2_] = sw ? [Q2, Q1, P2, P1] : [P1, P2, Q1, Q2];
      rec.rings = [
        [p2_, ...r.slice(a + 1, b + 1), q2_],
        [...r.slice(0, a + 1), p1_, q1_, ...r.slice(b + 1)],
        ...R.filter((_, k) => k !== a0.r),
      ];
    }
    const g = (t) => {
        const x = A ? c : t,
          z = A ? t : c;
        return heightAt(x, z);
      },
      v0 = (a0.v + a1.v) / 2,
      v1 = (b0.v + b1.v) / 2,
      gm = Math.max(g(v0), g(v1)),
      top = gm + h,
      r = w / 2,
      spring = arch ? top - r : top,
      at = (t, s, y) => (A ? [c + s, y, t] : [t, y, c + s]),
      lo = Math.min(g(v0), g(v1)) - 0.6;
    const prof = [
      [-r, lo],
      [-r, spring],
    ];
    if (arch)
      for (let i = 1; i < 10; i++) {
        const a = Math.PI * (1 - i / 10);
        prof.push([Math.cos(a) * r, spring + Math.sin(a) * r]);
      }
    prof.push([r, spring], [r, lo]);
    for (let i = 0; i + 1 < prof.length; i++) {
      const [x0, y0] = prof[i],
        [x1, y1] = prof[i + 1],
        mx = (x0 + x1) / 2,
        my = (y0 + y1) / 2,
        n = A
          ? [-mx, Math.min(0, spring - my) - 0.01, 0]
          : [0, Math.min(0, spring - my) - 0.01, -mx];
      quad(
        at(v0, x0, y0),
        at(v1, x0, y0),
        at(v1, x1, y1),
        at(v0, x1, y1),
        col,
        n,
        0.86,
      );
    }
    const n = Math.max(1, Math.round(Math.abs(v1 - v0) / 1.5));
    for (let i = 0; i < n; i++) {
      const t0 = v0 + ((v1 - v0) * i) / n,
        t1 = v0 + ((v1 - v0) * (i + 1)) / n,
        y0 = g(t0) + 0.05,
        y1 = g(t1) + 0.05;
      quad(
        at(t0, -r, y0),
        at(t1, -r, y1),
        at(t1, r, y1),
        at(t0, r, y0),
        i % 2 ? floor : "#9b604d",
        [0, 1, 0],
      );
    }
    for (const v of [v0, v1])
      gates.push({ x: A ? c : v, z: A ? v : c, w, top, arch, ring, rc });
    const q = [pt(a0.v, s0), pt(b0.v, s0), pt(b1.v, s1), pt(a1.v, s1)],
      mid = (v0 + v1) / 2;
    solids.push({
      rings: [q],
      base: arch ? top - 0.5 : top,
      get top() {
        return rec.top;
      },
      roofAt: rec.roofAt,
    });
    if (lamps) {
      const p = at(mid, 0, top - 0.75);
      K.lantern(p[0], p[1], p[2], 0.8);
      lamps.push({ x: p[0], y: top - 0.5, z: p[2] });
    }
    return { ring: q, top };
  }
  const solid = (r, base, top, more) =>
    solids.push({
      rings: Array.isArray(r[0][0]) ? r : [r],
      base,
      top,
      ...more,
    });
  // A shell of fluted rays in a half circle, the ornament Caltech's plaster fronts share.
  function fan(f, u, y, r, n, cols, { w = 0.08, r0 = 0.25, ring = 1 } = {}) {
    const p = (a, q, h) => f.at(u + Math.cos(a) * q, y + Math.sin(a) * q, h);
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * i) / n,
        b = (Math.PI * (i + 1)) / n,
        m = (a + b) / 2,
        k = r * (ring ? 0.86 : 1);
      for (const [s, e, c] of [
        [a, m, cols[0]],
        [m, b, cols[1]],
      ])
        quad(
          p(s, r * r0, s === m ? w : 0.01),
          p(e, r * r0, e === m ? w : 0.01),
          p(e, e === m ? k : k * 0.94, e === m ? w * 2.2 : 0.01),
          p(s, s === m ? k : k * 0.94, s === m ? w * 2.2 : 0.01),
          c,
          [
            f.n[0] + f.d[0] * (s === a ? 0.5 : -0.5),
            0,
            f.n[2] + f.d[2] * (s === a ? 0.5 : -0.5),
          ],
        );
      if (ring) {
        quad(
          p(a, r * 0.88, w),
          p(b, r * 0.88, w),
          p(b, r, w),
          p(a, r, w),
          cols[2],
          f.n,
        );
        quad(
          p(a, r, 0),
          p(b, r, 0),
          p(b, r, w),
          p(a, r, w),
          cols[2],
          [0, 1, 0],
        );
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 6,
        b = (Math.PI * (i + 1)) / 6;
      tri(f.at(u, y, w * 1.5), p(a, r * r0, w), p(b, r * r0, w), cols[2], f.n);
    }
  }
  // Round arches in a row between two wall lines: frame f runs along the front, n arches of radius r, depth dp behind it.
  // back(i) says whether bay i is open at the rear too. Returns the level of the roof.
  function arcade(
    f,
    L,
    n,
    r,
    dp,
    {
      g,
      spring = 2.35,
      above = 1.1,
      t = 0.55,
      col,
      inner = col,
      trim,
      floor,
      ceil = inner,
      joint,
      back = () => 1,
      ends = "",
      roofCol = "#ddd5c4",
    },
  ) {
    const B = L / n,
      sp = g + spring,
      top = sp + r + above,
      ce = sp + r + 0.3,
      hole = (i) => ({
        u: B * (i + 0.5),
        y: sp,
        w: 2 * r,
        h: r,
        arch: 1,
        door: 1,
        thru: 1,
      }),
      b0 = f.at(L, 0, -dp),
      all = Array.from({ length: n }, (_, i) => i),
      F = {
        n: K.neg(f.n),
        d: K.neg(f.d),
        at: (u, y, w = 0) => f.at(L - u, y, -dp - w),
      },
      rr = (u0, u1, w0, w1) =>
        [
          f.at(u0, 0, w0),
          f.at(u1, 0, w0),
          f.at(u1, 0, w1),
          f.at(u0, 0, w1),
        ].map((p) => [p[0], p[2]]);
    wall(f, L, sp, top, all.map(hole), col, { back: t, inner });
    const open = all.filter(back);
    if (open.length) {
      let s = open[0];
      for (let k = 1; k <= open.length; k++)
        if (k === open.length || open[k] !== open[k - 1] + 1) {
          const e = open[k - 1],
            len = (e - s + 1) * B,
            R = {
              n: F.n,
              d: F.d,
              at: (u, y, w = 0) => F.at(L - B * (e + 1) + u, y, w),
            };
          wall(
            R,
            len,
            sp,
            top,
            Array.from({ length: e - s + 1 }, (_, j) => hole(j)),
            col,
            { back: t, inner },
          );
          s = open[k];
        }
    }
    const pier = (w0, u0, u1) => {
      const out = w0 === 0 ? 0 : -dp + t;
      for (const [a, b, c, d, y0, y1, e] of [
        [u0, u1, out - t, out, g - 1.3, sp, 0],
        [u0, u1, out - t, out, sp - 0.2, sp, 0.07],
        [u0, u1, out - t, out, g - 1.3, g + 0.38, 0.05],
      ]) {
        const A = f.at(a - e, 0, c - e),
          C = f.at(b + e, 0, d + e);
        box(
          Math.min(A[0], C[0]),
          y0,
          Math.min(A[2], C[2]),
          Math.max(A[0], C[0]),
          y1,
          Math.max(A[2], C[2]),
          e ? trim : col,
          { skip: e ? "b" : "tb" },
        );
      }
      solid(rr(u0, u1, out - t, out), g - 2, top - 0.1);
    };
    for (let i = 0; i <= n; i++) {
      const u0 = i ? B * i - B / 2 + r : 0,
        u1 = i < n ? B * i + B / 2 - r : L;
      pier(0, u0, u1);
      const a = i > 0 && back(i - 1),
        b = i < n && back(i);
      if (a || b) pier(1, a ? u0 : B * i, b ? u1 : B * i);
    }
    for (const e of ends) {
      const w = e === "l",
        R = w
          ? { n: K.neg(f.d), d: f.n, at: (u, y, q = 0) => f.at(-q, y, u - dp) }
          : { n: f.d, d: K.neg(f.n), at: (u, y, q = 0) => f.at(L + q, y, -u) },
        q = Math.min(r, dp / 2 - 0.3);
      wall(
        R,
        dp,
        sp,
        top,
        [{ u: dp / 2, y: sp, w: 2 * q, h: q, arch: 1, door: 1, thru: 1 }],
        col,
        { back: 0.4, inner },
      );
    }
    const c0 = rr(0, L, -dp, 0),
      X = c0.map((p) => p[0]),
      Z = c0.map((p) => p[1]),
      q = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
    quad(
      [q[0], ce, q[1]],
      [q[2], ce, q[1]],
      [q[2], ce, q[3]],
      [q[0], ce, q[3]],
      ceil,
      [0, -1, 0],
      0.9,
    );
    for (let i = 0; i <= n; i++)
      slab(
        f,
        Math.max(0, B * i - 0.14),
        Math.min(L, B * i + 0.14),
        ce - 0.28,
        ce,
        -dp + 0.02,
        -t,
        ceil,
        { open: "t", k: 0.93 },
      );
    for (let i = 0; i < n; i++)
      if (!back(i))
        quad(
          F.at(L - B * (i + 1), sp, 0),
          F.at(L - B * i, sp, 0),
          F.at(L - B * i, top, 0),
          F.at(L - B * (i + 1), top, 0),
          col,
          F.n,
        );
    flat([rect(...q)], top - 0.3, top, { col: roofCol, trim });
    solid(rect(...q), ce, top - 0.28);
    box(q[0], g - 1.5, q[1], q[2], g, q[3], floor, { skip: "b" });
    solid(rect(...q), g - 2, g);
    if (joint) {
      for (let u = 0.7; u < L; u += 0.7)
        quad(
          f.at(u, g + 0.012, -dp),
          f.at(u + 0.035, g + 0.012, -dp),
          f.at(u + 0.035, g + 0.012, 0),
          f.at(u, g + 0.012, 0),
          joint,
          [0, 1, 0],
        );
      for (let w = 0.9; w < dp; w += 0.9)
        quad(
          f.at(0, g + 0.013, -w),
          f.at(L, g + 0.013, -w),
          f.at(L, g + 0.013, 0.035 - w),
          f.at(0, g + 0.013, 0.035 - w),
          joint,
          [0, 1, 0],
        );
    }
    return top;
  }
  // A painted or raised line from (u0, y0) to (u1, y1) on a wall frame, and a diamond lattice of them filling a panel.
  const stroke = (f, u0, y0, u1, y1, t, w, col) => {
    const l = Math.hypot(u1 - u0, y1 - y0) || 1,
      a = ((-(y1 - y0) / l) * t) / 2,
      b = (((u1 - u0) / l) * t) / 2;
    quad(
      f.at(u0 - a, y0 - b, w),
      f.at(u1 - a, y1 - b, w),
      f.at(u1 + a, y1 + b, w),
      f.at(u0 + a, y0 + b, w),
      col,
      f.n,
    );
  };
  function lattice(
    f,
    u0,
    u1,
    y0,
    y1,
    n,
    m,
    col,
    { w = 0.03, t = 0.06, dot } = {},
  ) {
    const a = (u1 - u0) / n,
      b = (y1 - y0) / m;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const u = u0 + a * i,
          y = y0 + b * j;
        stroke(f, u, y + b / 2, u + a / 2, y + b, t, w, col);
        stroke(f, u + a / 2, y + b, u + a, y + b / 2, t, w, col);
        stroke(f, u, y + b / 2, u + a / 2, y, t, w, col);
        stroke(f, u + a / 2, y, u + a, y + b / 2, t, w, col);
        if (dot) {
          const c = u + a / 2,
            d = y + b / 2,
            r = Math.min(a, b) * 0.17;
          quad(
            f.at(c - r, d, w + 0.02),
            f.at(c, d - r * 1.5, w + 0.02),
            f.at(c + r, d, w + 0.02),
            f.at(c, d + r * 1.5, w + 0.02),
            dot,
            f.n,
          );
        }
      }
  }
  const plot = (f, u0, u1, w0, w1) =>
    [f.at(u0, 0, w0), f.at(u1, 0, w0), f.at(u1, 0, w1), f.at(u0, 0, w1)].map(
      (p) => [p[0], p[2]],
    ); // a rectangle in wall terms, as a ring on the ground
  // Steps climbing to a wall frame from w0 + run out: n risers between ground g0 and the landing g1, each one solid.
  function steps(f, u0, u1, g0, g1, w0, run, n, col, { side } = {}) {
    for (let i = 0; i < n; i++) {
      const h = g1 - ((g1 - g0) * i) / n,
        a = w0 + (run * i) / n,
        b = w0 + (run * (i + 1)) / n;
      slab(f, u0, u1, g0 - 0.6, h, a, b, col, {
        open: "b",
        k: i % 2 ? 0.97 : 1,
      });
      solid(plot(f, u0, u1, a, b), g0 - 1, h);
    }
    if (side)
      for (const [a, b] of [
        [u0 - 0.4, u0],
        [u1, u1 + 0.4],
      ]) {
        slab(f, a, b, g0 - 0.6, g1 + 0.25, w0, w0 + run * 0.55, side, {
          open: "b",
        });
        slab(
          f,
          a,
          b,
          g0 - 0.6,
          (g0 + g1) / 2 + 0.25,
          w0 + run * 0.55,
          w0 + run,
          side,
          { open: "b" },
        );
        solid(plot(f, a, b, w0, w0 + run), g0 - 1, g1 + 0.25);
      }
  }
  // Stone balusters under a rail from p to q ([x, y, z] at foot level; it may slope).
  function balustrade(
    p,
    q,
    col,
    { h = 0.85, gap = 0.36, cols = col, w = 0.15 } = {},
  ) {
    const dx = q[0] - p[0],
      dz = q[2] - p[2],
      L = Math.hypot(dx, dz),
      s = (q[1] - p[1]) / L,
      f = {
        n: [-dz / L, 0, dx / L],
        d: [dx / L, 0, dz / L],
        at: (u, y, v = 0) => [
          p[0] + (dx / L) * u - (dz / L) * v,
          p[1] + s * u + y,
          p[2] + (dz / L) * u + (dx / L) * v,
        ],
      },
      n = Math.max(1, Math.round(L / gap));
    for (const [a, b, e] of [
      [0, 0.1, w],
      [h - 0.15, h, w * 1.15],
    ]) {
      for (const k of [-1, 1])
        quad(
          f.at(0, a, e * k),
          f.at(L, a, e * k),
          f.at(L, b, e * k),
          f.at(0, b, e * k),
          col,
          f.n.map((v) => v * k),
        );
      quad(
        f.at(0, b, -e),
        f.at(L, b, -e),
        f.at(L, b, e),
        f.at(0, b, e),
        col,
        [0, 1, 0],
      );
    }
    for (let i = 0; i < n; i++) {
      const c = f.at((L * (i + 0.5)) / n, 0.08);
      lathe(
        c,
        [c[0], c[1] + 1, c[2]],
        [
          [0.05, 0],
          [0.105, 0.2],
          [0.045, 0.42],
          [0.07, h - 0.22],
        ],
        5,
        cols,
      );
    }
  }
  const urn = (x, y, z, s, col) =>
    lathe(
      [x, y, z],
      [x, y + 1, z],
      [
        [0.3, 0],
        [0.22, 0.12],
        [0.12, 0.22],
        [0.34, 0.55],
        [0.36, 0.72],
        [0.2, 0.86],
        [0.14, 1],
        [0.06, 1.14],
        [0, 1.2],
      ].map(([r, h]) => [r * s, h * s]),
      8,
      col,
    );
  // A round table with four chairs, and an umbrella in the given colour.
  function table(x, z, umbrella, wood = "#a67f57") {
    const g = heightAt(x, z);
    K.lathe(
      [x, g, z],
      [x, g + 1, z],
      [
        [0.05, 0],
        [0.05, 0.7],
        [0.75, 0.7],
        [0.75, 0.76],
      ],
      9,
      "#8f6a48",
      { cap: true },
    );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.5,
        u = x + Math.cos(a) * 1.15,
        v = z + Math.sin(a) * 1.15;
      box(u - 0.22, g, v - 0.22, u + 0.22, g + 0.44, v + 0.22, wood);
      box(
        u + Math.cos(a) * 0.2 - 0.2,
        g + 0.44,
        v + Math.sin(a) * 0.2 - 0.2,
        u + Math.cos(a) * 0.2 + 0.2,
        g + 0.9,
        v + Math.sin(a) * 0.2 + 0.2,
        wood,
      );
    }
    if (umbrella) {
      K.tube([x, g + 0.7, z], [x, g + 2.5, z], 0.03, 0.03, 5, "#d8d0c0");
      K.lathe(
        [x, g, z],
        [x, g + 1, z],
        [
          [1.6, 2.15],
          [0.05, 2.75],
        ],
        8,
        umbrella,
      );
    }
    solid(rect(x - 0.7, z - 0.7, x + 0.7, z + 0.7), g - 0.5, g + 0.76);
  }
  // Flowers on a wall: loose little leaves in the given colours, thickest along the line pts of [u, y].
  function bloom(f, pts, n, spread, cols, w = 0.22) {
    for (let i = 0; i < n / 7; i++) {
      const t = rnd() * (pts.length - 1),
        j = t | 0,
        q = t - j,
        at = (k) =>
          pts[j][k] +
          (pts[j + 1]?.[k] - pts[j][k] || 0) * q +
          (rnd() + rnd() - 1) * spread,
        r = 0.2 + rnd() * 0.12;
      ctx.leafy.puff(
        ...f.at(at(0), at(1), 0.04 + rnd() * w * 0.5),
        r,
        r * 0.9,
        cols,
      );
    }
  } // a flowering climber
  return {
    frameOf,
    edges,
    row,
    walls,
    band,
    inset,
    cap,
    flat,
    plant,
    panels,
    text,
    tunnel,
    solid,
    table,
    fan,
    arcade,
    bloom,
    stroke,
    lattice,
    plot,
    steps,
    balustrade,
    urn,
    solids,
    gates,
  };
}
