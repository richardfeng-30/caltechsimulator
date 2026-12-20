// shrubs.js: hedges, bushes and climbers as lists of leafy puffs. trees.js draws every puff with the same painted foliage as
// the tree crowns. A puff is { x, y, z, r, h, c }: middle, radius across, radius up, colour.
export const GREENS = ["#63793f", "#6d8446", "#5b713a", "#748b4c"];
export function shrubbery(out) {
  let n = 0;
  const j = (k) => {
      const v = Math.sin(++n * 127.1 + k * 311.7) * 43758.5453;
      return v - Math.floor(v);
    },
    of = (t) => (Array.isArray(t) ? t[(j(5) * t.length) | 0] : t);
  const puff = (x, y, z, r, h = r, c = GREENS) =>
    out.push({ x, y, z, r, h, c: of(c) });
  // a run of hedge from a to b (points on the ground plan), w wide, between heights y0 and y1
  function row(a, b, w, y0, y1, c = GREENS) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3,
      H = y1 - y0,
      r = Math.min(
        0.62,
        Math.max(0.2, Math.min(Math.max(w, 0.4), H * 1.3) / 2),
      ),
      ux = (b[0] - a[0]) / L,
      uz = (b[1] - a[1]) / L;
    const nl = Math.max(1, Math.round((L - r) / (r * 1.15)) + 1),
      nw = Math.max(1, Math.round((w - r) / (r * 1.2)) + (w > r * 2.6 ? 1 : 0)),
      nh = Math.max(1, Math.round((H - r) / (r * 1.2)) + (H > r * 2.4 ? 1 : 0)),
      mid = (i, n, S) =>
        n > 1 ? r * 0.85 + ((S - r * 1.7) * i) / (n - 1) : S / 2;
    for (let k = 0; k < nh; k++)
      for (let q = 0; q < nw; q++)
        for (let i = 0; i < nl; i++) {
          if (k < nh - 1 && q > 0 && q < nw - 1 && i > 0 && i < nl - 1)
            continue; // nobody sees the middle
          const s = mid(i, nl, L) + (j(1) - 0.5) * r * 0.4,
            t = mid(q, nw, w) - w / 2,
            v = nh > 1 ? mid(k, nh, H) : H * 0.52,
            e = r * (0.96 + 0.16 * j(2));
          puff(
            a[0] + ux * s - uz * t,
            y0 + v + (j(3) - 0.5) * r * 0.16,
            a[1] + uz * s + ux * t,
            e,
            nh > 1 ? e : Math.max(e * 0.7, H * 0.5),
            c,
          );
        }
  }
  const box = (x0, z0, x1, z1, y0, y1, c) =>
    x1 - x0 > z1 - z0
      ? row([x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2], z1 - z0, y0, y1, c)
      : row([(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1], x1 - x0, y0, y1, c);
  return { puff, row, box };
}
