// The Athenaeum (Gordon Kaufmann, 1930): two long tiled wings with open loggias at their west ends, joined by a
// seven-arch loggia at the end of Olive Walk, a brick courtyard behind it, the taller dining-room block at the back with
// its own top-floor loggia, and the arched porte-cochere on the south side. Plan from OSM and aerial views, heights from photos.
// Also exports kit(), the small set of Kaufmann parts (walls with cut openings, tiled planes, columns) olive-walk.js shares.

export function kit({ THREE }, seed = 7) {
  const P = [], N = [], C = [], G = [], cache = new Map(), V2 = THREE.Vector2; let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lin = h => { let c = cache.get(h); if (!c) cache.set(h, c = new THREE.Color(h).toArray()); return c; };
  const put = (p, n, c, k, g) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0] * k, c[1] * k, c[2] * k); G.push(g); };
  const cross = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2], n = [y * w - z * v, z * u - x * w, x * v - y * u], l = Math.hypot(...n); return l < 1e-7 ? null : n.map(q => q / l); };
  // Every face says which way it looks; the winding is fixed to match, because the shader flips normals on back faces.
  function tri(a, b, c, col, n, k = 1, g = 0) { const q = cross(a, b, c); if (!q) return; const f = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] < 0, m = f ? q.map(v => -v) : q; col = lin(col); put(a, m, col, k, g); put(f ? c : b, m, col, k, g); put(f ? b : c, m, col, k, g); }
  const quad = (a, b, c, d, col, n, k, g) => { tri(a, b, c, col, n, k, g); tri(a, c, d, col, n, k, g); };
  function box(x0, y0, z0, x1, y1, z1, col, { k = 1, g = 0, skip = 'b' } = {}) {
    const p = (i, j, l) => [i ? x1 : x0, j ? y1 : y0, l ? z1 : z0], F = { w: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], [-1, 0, 0]], e: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0], [1, 0, 0]], n: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, -1]], s: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], t: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], [0, 1, 0]], b: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, -1, 0]] };
    for (const f in F) if (!skip.includes(f)) { const q = F[f]; quad(p(...q[0]), p(...q[1]), p(...q[2]), p(...q[3]), col, q[4], k, g); }
  }
  // A wall frame: origin at the wall's left end as seen from outside, u runs right, w points out. dir is the way it faces.
  const frame = (x, z, dir) => { const d = { S: [1, 0], N: [-1, 0], W: [0, 1], E: [0, -1] }[dir], n = [-d[1], d[0]]; return { n: [n[0], 0, n[1]], d: [d[0], 0, d[1]], at: (u, y, w = 0) => [x + d[0] * u + n[0] * w, y, z + d[1] * u + n[1] * w] }; };
  const neg = v => [-v[0], -v[1], -v[2]];
  function slab(f, u0, u1, y0, y1, w0, w1, col, { k = 1, g = 0, open = '' } = {}) {
    const p = f.at; quad(p(u0, y0, w1), p(u1, y0, w1), p(u1, y1, w1), p(u0, y1, w1), col, f.n, k, g);
    if (!open.includes('s')) { quad(p(u0, y0, w0), p(u0, y0, w1), p(u0, y1, w1), p(u0, y1, w0), col, neg(f.d), k, g); quad(p(u1, y0, w0), p(u1, y0, w1), p(u1, y1, w1), p(u1, y1, w0), col, f.d, k, g); }
    if (!open.includes('t')) quad(p(u0, y1, w0), p(u1, y1, w0), p(u1, y1, w1), p(u0, y1, w1), col, [0, 1, 0], k, g);
    if (!open.includes('b')) quad(p(u0, y0, w0), p(u1, y0, w0), p(u1, y0, w1), p(u0, y0, w1), col, [0, -1, 0], k * .9, g);
  }
  // Round things, with smooth normals: a profile of [radius, height] turned about an axis from a towards b.
  function lathe(a, b, prof, sides, col, { k = 1, g = 0, cap = false, turn = 0 } = {}) {
    const ax = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(), e = Math.abs(ax.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = new THREE.Vector3().crossVectors(e, ax).normalize(), v = new THREE.Vector3().crossVectors(ax, u), c = lin(col);
    const pt = (r, h, i) => { const t = (i / sides) * Math.PI * 2 + turn, x = Math.cos(t), y = Math.sin(t); return [a[0] + ax.x * h + (u.x * x + v.x * y) * r, a[1] + ax.y * h + (u.y * x + v.y * y) * r, a[2] + ax.z * h + (u.z * x + v.z * y) * r]; };
    for (let j = 0; j + 1 < prof.length; j++) { const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], sl = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / sl, nh = (r0 - r1) / sl;
      const nm = i => { const t = (i / sides) * Math.PI * 2 + turn, x = Math.cos(t) * nr, y = Math.sin(t) * nr; return [u.x * x + v.x * y + ax.x * nh, u.y * x + v.y * y + ax.y * nh, u.z * x + v.z * y + ax.z * nh]; };
      for (let i = 0; i < sides; i++) { const A = pt(r0, h0, i), B = pt(r0, h0, i + 1), D = pt(r1, h1, i + 1), E = pt(r1, h1, i), n0 = nm(i), n1 = nm(i + 1), tr = (p, q, r, np, nq, nr_) => { const w = cross(p, q, r); if (!w) return; const f = w[0] * np[0] + w[1] * np[1] + w[2] * np[2] < 0; put(p, np, c, k, g); if (f) { put(r, nr_, c, k, g); put(q, nq, c, k, g); } else { put(q, nq, c, k, g); put(r, nr_, c, k, g); } };
        tr(A, B, D, n0, n1, n1); tr(A, D, E, n0, n1, n0); } }
    if (cap) for (const [j, d] of [[0, -1], [prof.length - 1, 1]]) if (prof[j][0] > .001) for (let i = 1; i + 1 < sides; i++) tri(pt(...prof[j], 0), pt(...prof[j], i), pt(...prof[j], i + 1), col, [ax.x * d, ax.y * d, ax.z * d], k, g);
  }
  const tube = (a, b, r0, r1, sides, col, o) => lathe(a, b, [[r0, 0], [r1, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])]], sides, col, o);

  // A wall with openings cut out of it. o = { u centre, y bottom, w, h, arch, door (open to the wall's foot), thru, d depth,
  // ring, sur, sill, hood, mx, my, g glow, pane }. back > 0 draws the far face too, for arcades.
  function wall(f, L, y0, y1, open, col, { back = 0, k = 1, seg = 8, inner = col } = {}) {
    const path = (o, e = 0) => { const r = o.w / 2 + e, top = o.y + o.h + e, sp = o.arch ? top - r : top, p = []; if (sp > o.y + .01) p.push([o.u - r, o.y]); if (o.arch) for (let i = 0; i <= seg; i++) { const a = Math.PI * (1 - i / seg); p.push([o.u + Math.cos(a) * r, sp + Math.sin(a) * r]); } else p.push([o.u - r, sp], [o.u + r, sp]); if (sp > o.y + .01) p.push([o.u + r, o.y]); return p; };
    const out = [[0, y0]], holes = []; for (const o of [...open].sort((a, b) => a.u - b.u)) { const p = path(o); if (o.door) { if (p[0][0] < .001) out.length = 0; out.push(...p); } else holes.push(p); } if (out.at(-1)[0] < L - .001) out.push([L, y0]); out.push([L, y1], [0, y1]);
    const all = [out, ...holes].flat(), fs = THREE.ShapeUtils.triangulateShape(out.map(p => new V2(...p)), holes.map(h => h.map(p => new V2(...p))));
    for (const t of fs) { const [a, b, c] = t.map(i => all[i]); tri(f.at(...a), f.at(...b), f.at(...c), col, f.n, k); if (back) tri(f.at(...a, -back), f.at(...b, -back), f.at(...c, -back), inner, neg(f.n), k * .92); }
    for (const o of open) { const p = path(o), d = o.thru ? back : o.d ?? .3, mid = o.y + o.h * .5, m = p.length;
      for (let i = 0; i < (o.door ? m - 1 : m); i++) { const a = p[i], b = p[(i + 1) % m], n = [(a[1] - b[1]), (b[0] - a[0])], cx = o.u - (a[0] + b[0]) / 2, cy = mid - (a[1] + b[1]) / 2, sg = n[0] * cx + n[1] * cy < 0 ? -1 : 1; quad(f.at(...a), f.at(...b), f.at(...b, -d), f.at(...a, -d), o.rev || col, [f.d[0] * n[0] * sg, n[1] * sg, f.d[2] * n[0] * sg], k * .9); }
      if (!o.thru) { const c = [o.u, mid], g = o.g || 0; for (let i = 0; i < m; i++) tri(f.at(...c, -d), f.at(...p[i], -d), f.at(...p[(i + 1) % m], -d), o.pane || '#39444a', f.n, 1, g);
        const bar = (a, b, y, yy) => quad(f.at(a, y, .05 - d), f.at(b, y, .05 - d), f.at(b, yy, .05 - d), f.at(a, yy, .05 - d), o.bar || '#5d5a4e', f.n), tp = o.y + o.h, w = o.bw || .05;
        for (let i = 1; i <= (o.mx || 0); i++) { const u = o.u - o.w / 2 + o.w * i / (o.mx + 1), e = o.arch ? o.w / 2 - Math.sqrt(Math.max(0, o.w * o.w / 4 - (u - o.u) ** 2)) : 0; bar(u - w / 2, u + w / 2, o.y, tp - e); }
        for (let i = 1; i <= (o.my || 0); i++) { const y = o.y + (o.arch ? o.h - o.w / 2 : o.h) * i / (o.arch ? o.my : o.my + 1); bar(o.u - o.w / 2, o.u + o.w / 2, y - w / 2, y + w / 2); } }
      if (o.ring) { const q = path(o, o.ring), z0 = o.door || o.arch ? 0 : 1; for (let i = z0; i + 1 < m; i++) quad(f.at(...p[i], .05), f.at(...p[i + 1], .05), f.at(...q[i + 1], .05), f.at(...q[i], .05), o.rc || '#d9c8a6', f.n, k); }
      if (o.sur && o.flat) { const r = o.w / 2, t = o.y + o.h, e = o.sur, c = o.sc || '#bfb09a'; for (const [a, b, y, z] of [[-r - e, -r, o.y, t], [r, r + e, o.y, t], [-r - e, r + e, t, t + e]]) slab(f, o.u + a, o.u + b, y, z, 0, .045, c, { open: 'stb' }); if (!o.sill) slab(f, o.u - r - e, o.u + r + e, o.y - .16, o.y, 0, .1, c, { open: 's' }); }
      else if (o.sur) { const r = o.w / 2, t = o.y + o.h, e = o.sur, c = o.sc || '#bfb09a'; slab(f, o.u - r - e, o.u - r, o.y, t, 0, .06, c, { open: 'tb' }); slab(f, o.u + r, o.u + r + e, o.y, t, 0, .06, c, { open: 'tb' }); slab(f, o.u - r - e, o.u + r + e, t, t + e, 0, .06, c, { open: 'b' }); if (!o.sill) slab(f, o.u - r - e, o.u + r + e, o.y - .16, o.y, 0, .12, c); }
      if (o.sill) { const ends = o.grille, r = o.w / 2 + (o.sur || 0) + .12; slab(f, o.u - r, o.u + r, o.y - .2, o.y, 0, .34, '#d8c8a8'); if (ends) slab(f, o.u - r + .05, o.u - r + .4, o.y - .62, o.y - .2, 0, .2, '#d8c8a8', { open: 't' }); if (ends) slab(f, o.u + r - .4, o.u + r - .05, o.y - .62, o.y - .2, 0, .2, '#d8c8a8', { open: 't' }); }
      if (o.hood) { const r = o.w / 2 + (o.sur || 0) + .1, t = o.y + o.h + (o.sur || 0); slab(f, o.u - r + .05, o.u + r - .05, t, t + o.hood, 0, .07, col, { open: 'b' }); slab(f, o.u - r - .12, o.u + r + .12, t + o.hood, t + o.hood + .16, 0, .3, '#e3d5b8'); }
      if (o.grille) { const r = o.w / 2 + .12; for (let i = 0; i <= 5; i++) { const u = o.u - r + 2 * r * i / 5; slab(f, u - .03, u + .03, o.y, o.y + o.h - .1, .2, .26, '#2c2c2b', { open: 'stb' }); } for (const y of [.02, .36, .7, .96]) slab(f, o.u - r, o.u + r, o.y + o.h * y - .03, o.y + o.h * y + .03, .2, .27, '#2c2c2b', { open: 'stb' }); } }
  }
  // One slope of clay tile: rolls run up from the eave. kL, kR = 1 clips that end at 45 degrees, for a hip.
  const TILES = ['#b0603f', '#a95b3c', '#b56746', '#a15537', '#b46d4b', '#ac5c3b'];
  function slope(ax, az, dir, L, T, y, p, { kL = 0, kR = 0, step = .9, seg = 2, rib = .12, t0 = 0, k = 1 } = {}) {
    const f = frame(ax, az, dir), n = Math.max(2, Math.round(L / step)), du = L / n, cut = u => Math.max(t0, Math.min(T, kL ? u / kL : 1e9, kR ? (L - u) / kR : 1e9)), at = (u, t, h) => { t = Math.min(t, cut(u)); return f.at(u, y + t * p + h, -t); };
    for (let i = 0; i < n; i++) { const a = i * du, m = a + du / 2, b = a + du; if (cut(m) <= t0 + .01) continue; for (let j = 0; j < seg; j++) { const s0 = t0 + (T - t0) * j / seg, s1 = t0 + (T - t0) * (j + 1) / seg, kk = k * (.93 + rnd() * .13), c = TILES[rnd() * 6 | 0], up = [f.n[0] * .3, 1, f.n[2] * .3]; if (cut(a) <= s0 && cut(b) <= s0) continue;
      quad(at(a, s0, 0), at(m, s0, rib), at(m, s1, rib), at(a, s1, 0), c, up, kk); quad(at(m, s0, rib), at(b, s0, 0), at(b, s1, 0), at(m, s1, rib), c, up, kk * .97); } }
  }
  const ridge = (a, b, r = .15) => tube(a, b, r, r, 5, '#c27a55');
  // The edge under the tiles: a dark gutter board and the soffit back to the wall. w = overhang.
  function eave(f, L, y, w, { col = '#e2d5bb', wood, e0 = 0, e1 = 0 } = {}) {
    quad(f.at(-e0, y + .08, w + .01), f.at(L + e1, y + .08, w + .01), f.at(L + e1, y - .13, w), f.at(-e0, y - .13, w), '#5a3a2a', f.n); quad(f.at(-e0, y - .13, w), f.at(L + e1, y - .13, w), f.at(L + e1, y - .1, 0), f.at(-e0, y - .1, 0), wood ? '#6b4931' : col, [0, -1, 0], .92);
    if (wood) for (let i = 0, n = Math.round(L / wood); i <= n; i++) { const u = L * i / n; slab(f, u - .07, u + .07, y - .3, y - .12, 0, w - .1, '#5b3d29', { open: 't' }); } else slab(f, 0, L, y - .34, y - .1, 0, .16, '#e7dabf', { open: 'ts' });
  }
  // Hip or gable roof over a rectangle of walls whose tops are at y. Returns its height function.
  function roof(x0, z0, x1, z1, y, { p = .36, o = .75, axis = x1 - x0 > z1 - z0 ? 'x' : 'z', lo = 1, hi = 1, sides = '--', seg = 2, step, wood, col } = {}) {
    const ol = lo ? o : 0, oh = hi ? o : 0, ye = y - o * p, ew = axis === 'x', X0 = x0 - (ew ? ol : o), X1 = x1 + (ew ? oh : o), Z0 = z0 - (ew ? o : ol), Z1 = z1 + (ew ? o : oh), T = ew ? (Z1 - Z0) / 2 : (X1 - X0) / 2, yr = ye + T * p, q = { p: null, seg, step };
    const E = { wood, col };
    if (ew) { const L = X1 - X0; slope(X1, Z0, 'N', L, T, ye, p, { ...q, kL: hi, kR: lo }); slope(X0, Z1, 'S', L, T, ye, p, { ...q, kL: lo, kR: hi }); eave(frame(x1, z0, 'N'), x1 - x0, ye, o, { ...E, e0: oh, e1: ol }); eave(frame(x0, z1, 'S'), x1 - x0, ye, o, { ...E, e0: ol, e1: oh });
      if (lo) { slope(X0, Z0, 'W', Z1 - Z0, T, ye, p, { ...q, kL: 1, kR: 1 }); eave(frame(x0, z0, 'W'), z1 - z0, ye, o, { ...E, e0: o, e1: o }); } if (hi) { slope(X1, Z1, 'E', Z1 - Z0, T, ye, p, { ...q, kL: 1, kR: 1 }); eave(frame(x1, z1, 'E'), z1 - z0, ye, o, { ...E, e0: o, e1: o }); }
      const zm = (Z0 + Z1) / 2, a = [X0 + (lo ? T : 0), yr, zm], b = [X1 - (hi ? T : 0), yr, zm]; ridge(a, b); if (lo) for (const z of [Z0, Z1]) ridge([X0, ye, z], a, .13); if (hi) for (const z of [Z0, Z1]) ridge([X1, ye, z], b, .13);
    } else { const L = Z1 - Z0; slope(X0, Z0, 'W', L, T, ye, p, { ...q, kL: lo, kR: hi }); slope(X1, Z1, 'E', L, T, ye, p, { ...q, kL: hi, kR: lo }); eave(frame(x0, z0, 'W'), z1 - z0, ye, o, { ...E, e0: ol, e1: oh }); eave(frame(x1, z1, 'E'), z1 - z0, ye, o, { ...E, e0: oh, e1: ol });
      if (lo) { slope(X1, Z0, 'N', X1 - X0, T, ye, p, { ...q, kL: 1, kR: 1 }); eave(frame(x1, z0, 'N'), x1 - x0, ye, o, { ...E, e0: o, e1: o }); } if (hi) { slope(X0, Z1, 'S', X1 - X0, T, ye, p, { ...q, kL: 1, kR: 1 }); eave(frame(x0, z1, 'S'), x1 - x0, ye, o, { ...E, e0: o, e1: o }); }
      const xm = (X0 + X1) / 2, a = [xm, yr, Z0 + (lo ? T : 0)], b = [xm, yr, Z1 - (hi ? T : 0)]; ridge(a, b); if (lo) for (const x of [X0, X1]) ridge([x, ye, Z0], a, .13); if (hi) for (const x of [X0, X1]) ridge([x, ye, Z1], b, .13); }
    return (x, z) => x < X0 || x > X1 || z < Z0 || z > Z1 ? -1e9 : ye + p * Math.min(ew ? Math.min(z - Z0, Z1 - z) : Math.min(x - X0, X1 - x), lo ? (ew ? x - X0 : z - Z0) : 1e9, hi ? (ew ? X1 - x : Z1 - z) : 1e9);
  }
  // A cast-stone column: moulded base, tapering shaft, leafy capital, square abacus.
  function column(x, z, y0, y1, r, col, { sides = 7, cap = .42, ab = 1.55 } = {}) {
    const h = y1 - y0; lathe([x, y0, z], [x, y0 + 1, z], [[r * 1.45, 0], [r * 1.4, .13], [r, .25], [r * .9, h - cap - .06], [r * 1.12, h - cap], [r * 1.5, h - (ab ? .1 : 0)]], sides, col); if (ab) box(x - r * ab, y1 - .1, z - r * ab, x + r * ab, y1, z + r * ab, col, { skip: 't' });
  }
  // Groin vault over one bay: the higher of two crossing barrels.
  function vault(x0, z0, x1, z1, ys, h, n, col) {
    const t = i => -Math.cos(Math.PI * i / n), a = i => Math.sin(Math.PI * i / n), p = (i, j) => [x0 + (x1 - x0) * (t(i) + 1) / 2, ys + h * Math.max(a(i), a(j)), z0 + (z1 - z0) * (t(j) + 1) / 2], d = [0, -1, 0];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], m = (i < n / 2) === (j < n / 2) ? 0 : 1; tri(q[m], q[m + 1], q[m + 2], col, d, .86); tri(q[m], q[m + 2], q[(m + 3) % 4], col, d, .86); } // creased along the groin
  }
  // Clipped hedge: a box pushed in and out a little. Climbing vine: the same on a wall.
  const GREEN = ['#4c6133', '#53693a', '#455a2f', '#5b7040'];
  const leaf = (p, n, s) => { const a = rnd() * 6.283, q = () => (rnd() - .5) * .8, m = [n[0] + q(), n[1] + q() + .25, n[2] + q()], e = Math.abs(n[1]) > .7 ? [1, 0, 0] : [0, 1, 0], u = [m[1] * e[2] - m[2] * e[1], m[2] * e[0] - m[0] * e[2], m[0] * e[1] - m[1] * e[0]], v = [m[1] * u[2] - m[2] * u[1], m[2] * u[0] - m[0] * u[2], m[0] * u[1] - m[1] * u[0]], at = (t, r) => [0, 1, 2].map(i => p[i] + n[i] * .07 + (u[i] * Math.cos(t) + v[i] * Math.sin(t)) * r * s); tri(at(a, 1), at(a + 2.3, .6), at(a + 3.9, .6), ['#546a39', '#5f7641', '#4b6133', '#677d47'][rnd() * 4 | 0], m, .85 + rnd() * .35); };
  function bush(x0, z0, x1, z1, y0, y1, { cell = .75, j = .12, tone = GREEN, leaves = 4, size = .2 } = {}) {
    const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), ny = Math.max(1, Math.round((y1 - y0) / cell)), jt = new Map(), J = (a, b, c) => { const key = a + ',' + b + ',' + c; if (!jt.has(key)) jt.set(key, [0, 1, 2].map(() => (rnd() - .5) * 2 * j)); return jt.get(key); };
    const pt = (a, b, c) => { const q = J(a, b, c), top = b === ny, e = top ? .12 : 0; return [x0 + (x1 - x0) * a / nx + q[0] + (a === 0 ? e : a === nx ? -e : 0), b ? y0 + (y1 - y0) * b / ny + q[1] : y0, z0 + (z1 - z0) * c / nz + q[2] + (c === 0 ? e : c === nz ? -e : 0)]; };
    const q4 = (a, b, c, d, n) => quad(a, b, c, d, tone[rnd() * tone.length | 0], n, .85 + rnd() * .3);
    for (let i = 0; i < nx; i++) { for (let b = 0; b < ny; b++) { q4(pt(i, b, 0), pt(i + 1, b, 0), pt(i + 1, b + 1, 0), pt(i, b + 1, 0), [0, 0, -1]); q4(pt(i, b, nz), pt(i + 1, b, nz), pt(i + 1, b + 1, nz), pt(i, b + 1, nz), [0, 0, 1]); } for (let c = 0; c < nz; c++) q4(pt(i, ny, c), pt(i + 1, ny, c), pt(i + 1, ny, c + 1), pt(i, ny, c + 1), [0, 1, 0]); }
    for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) { q4(pt(0, b, c), pt(0, b, c + 1), pt(0, b + 1, c + 1), pt(0, b + 1, c), [-1, 0, 0]); q4(pt(nx, b, c), pt(nx, b, c + 1), pt(nx, b + 1, c + 1), pt(nx, b + 1, c), [1, 0, 0]); }
    const X = x1 - x0, Z = z1 - z0, Y = y1 - y0, at = (a, b, c, n, m) => { for (let i = m * leaves; i > rnd(); i--) leaf([a ?? x0 + rnd() * X, b ?? y0 + rnd() * Y, c ?? z0 + rnd() * Z], n, size * (.7 + rnd() * .6)); }; at(null, y1, null, [0, 1, 0], X * Z); at(null, null, z0, [0, 0, -1], X * Y); at(null, null, z1, [0, 0, 1], X * Y); at(x0, null, null, [-1, 0, 0], Z * Y); at(x1, null, null, [1, 0, 0], Z * Y);
  }
  function vine(f, u0, u1, y0, y1, { taper = .5, n = 150 } = {}) {
    const ny = Math.round((y1 - y0) / 1.3), m = (u0 + u1) / 2, half = t => (u1 - u0) / 2 * (1 - taper * t * t), g = []; for (let b = 0; b <= ny; b++) { const t = b / ny; g.push([-1, 0, 1].map(i => f.at(m + i * half(t) * (.35 + rnd() * .35), y0 + (y1 - y0) * t * .95, i ? .03 : .16))); }
    for (let b = 0; b < ny; b++) for (let i = 0; i < 2; i++) quad(g[b][i], g[b][i + 1], g[b + 1][i + 1], g[b + 1][i], GREEN[rnd() * 4 | 0], f.n, .85); for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), 1.15), e = rnd() * 2 - 1; leaf(f.at(m + e * half(t) * 1.02, y0 + (y1 - y0) * t, .12 * (1 - e * e)), f.n, .17 + rnd() * .17); }
  }
  // Black iron lantern: glass that glows at night, a pointed cap. arm = the wall direction it hangs from.
  function lantern(x, y, z, s = 1, arm) { lathe([x, y, z], [x, y + 1, z], [[.1 * s, 0], [.17 * s, .44 * s]], 6, '#ffe2ab', { g: 1 }); lathe([x, y, z], [x, y + 1, z], [[.21 * s, .44 * s], [.07 * s, .62 * s], [.015, .86 * s]], 6, '#262524'); lathe([x, y, z], [x, y + 1, z], [[.02, -.12 * s], [.12 * s, 0]], 6, '#262524'); if (arm) tube([x, y - .1 * s, z], [x - arm[0], y - .34 * s, z - arm[2]], .03, .03, 4, '#262524'); }
  function chimney(x, z, y0, y1, s, wallCol) { const h = s / 2; box(x - h, y0, z - h, x + h, y1, z + h, wallCol); box(x - h - .1, y1, z - h - .1, x + h + .1, y1 + .14, z + h + .1, '#e3d5b8', { skip: '' }); box(x - h * .8, y1 + .14, z - h * .8, x + h * .8, y1 + .5, z + h * .8, '#4b3a30', { skip: 'bt' }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(x + a * h * .8 - .1, y1 + .14, z + b * h * .8 - .1, x + a * h * .8 + .1, y1 + .5, z + b * h * .8 + .1, wallCol, { skip: 'bt' }); const q = h + .12, t = y1 + .5; for (const [a, b, n] of [[[-q, -q], [q, -q], [0, 0, -1]], [[q, -q], [q, q], [1, 0, 0]], [[q, q], [-q, q], [0, 0, 1]], [[-q, q], [-q, -q], [-1, 0, 0]]]) tri([x + a[0], t, z + a[1]], [x + b[0], t, z + b[1]], [x, t + s * .5, z], '#c0764f', [n[0], .8, n[2]]); }
  const geometry = () => { const g = new THREE.BufferGeometry(); for (const [n, a, i] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['aGlow', G, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, i)); return g; };
  return { rnd, tri, quad, box, frame, slab, lathe, tube, wall, slope, ridge, eave, roof, column, vault, bush, vine, lantern, chimney, geometry, neg, get tris() { return P.length / 9; }, night: () => rnd() < .42 ? .5 + rnd() * .5 : 0 };
}

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export default function build(ctx) {
  const { THREE, building, heightAt, material, area } = ctx, K = kit(ctx, 21), { box, frame, slab, wall, slope, eave, roof, column, lathe, tube, quad, tri, lantern, night } = K;
  const WALL = '#e9dbbf', WARM = '#e6d6b8', TRIM = '#e0d2b4', STONE = '#cbb692', BRICK = '#a9644d', IN = '#e4d2ae';
  const g0 = heightAt(279, 104), Y = v => g0 + v, F = Y(.9), foot = g0 - 3.6, STR = Y(8.2), EAVE = Y(11.2), LOG = Y(10.25), BLOCK = Y(12.9), ARC = Y(5.35);
  const N0 = 84.4, N1 = 95.5, S0 = 112.8, S1 = 124.8, W0 = 274.2, W1 = 277.5, E1 = 322.8, C0 = 281.2, C1 = 286.4, C2 = 299.8, B0 = 302.4, B1 = 317.1, solids = [], roofs = [];

  // ---- the two wings. Upper windows sit on one string course; the main floor has tall windows with stone hoods.
  const up = (u, o) => ({ u, y: STR + .2, w: 1.15, h: 1.6, sur: .26, flat: 1, mx: 1, my: 2, g: night(), ...o }), tall = (u, o) => ({ u, y: Y(1.3), w: 1.7, h: 3.3, sur: .2, sc: '#d9cbb0', sill: 1, hood: .4, grille: 1, mx: 1, my: 3, g: night(), ...o }), small = (u, y, o) => ({ u, y, w: .8, h: .9, sur: .18, flat: 1, mx: 1, my: 1, g: night(), ...o });
  function band(f, u0, u1, y = STR) { slab(f, u0, u1, y - .14, y + .1, 0, .12, TRIM, { open: 's' }); }
  function plinth(f, u0, u1, y = foot + .1, top = Y(.25)) { slab(f, u0, u1, y, top, 0, .07, '#d6c5a3', { open: 'sb' }); }
  function longSide(f, L, low, high, o = 0) { wall(f, L, foot, STR, low, WALL); band(f, 0, L); wall({ ...f, at: (u, y, w) => f.at(u + o, y, w) }, L - (W1 - W0), STR, EAVE, high, WALL); }
  // south wing, south side
  let f = frame(W0, S1, 'S');
  longSide(f, E1 - W0, [tall(5.6), tall(9.7), small(27.2, Y(4.4)), tall(30.2), tall(34.4), tall(38.6), tall(42.8)], [2.4, 6.6, 27.2, 31.2, 35.2, 39.3].map(u => up(u)), W1 - W0); plinth(f, 0, 14, foot, Y(-.4)); plinth(f, 25, E1 - W0, foot, Y(-.4));
  // north wing, north side: the door with its stone hood is near the west end
  f = frame(E1, N0, 'N'); { const L = E1 - W0, u = x => E1 - x;
    wall(f, L, foot, STR, [{ u: u(280.4), y: Y(.15), w: 1.5, h: 2.7, d: .4, sur: .35, hood: .35, sc: STONE, pane: '#4a3527', g: 0 }, ...[286, 291, 296.2, 301.4, 306.6, 311.8, 317].map((x, i) => i % 3 === 1 ? small(u(x), Y(3.2)) : tall(u(x), { flat: 1, grille: i === 0 || i === 3, y: Y(1.5), h: 2.9, hood: .25 }))], WALL); band(f, 0, L);
    wall(f, L - 3.3, STR, EAVE, [280.4, 285.6, 290.8, 296, 301.2, 306.4, 311.6, 316.8].map(x => up(u(x))), WALL); plinth(f, 0, L, foot, Y(-.1)); }
  // the sides that face each other across the lawn, the courtyard and the terrace
  f = frame(W0, N1, 'S'); wall(f, 46.7 + 1.9, foot, STR, [small(1.9, Y(4.2), { w: .7 }), ...[15.1, 22.6].map(u => ({ u, y: F, w: 1.5, h: 3.5, arch: 1, d: .25, ring: .18, mx: 1, my: 3, g: night() }))], WALL, { seg: 8 }); band(f, 0, C0 - W0); band(f, B1 - W0, E1 - W0);
  wall({ ...f, at: (u, y, w) => f.at(u + 3.3, y, w) }, E1 - W1, STR, EAVE, [2.6, 7.4, 12.2, 17, 21.8].map(u => up(u)), WALL);
  f = frame(E1, S0, 'N'); wall(f, 48.6, foot, STR, [26, 33.5].map(u => ({ u, y: F, w: 1.5, h: 3.5, arch: 1, d: .25, ring: .18, mx: 1, my: 3, g: night() })), WALL, { seg: 8 }); band(f, 0, E1 - B1); band(f, E1 - C0, E1 - W0);
  wall(f, E1 - W1, STR, EAVE, [23.5, 28.3, 33.1, 37.9, 42.7].map(u => up(u)), WALL);
  for (const [z, L] of [[N1, N1 - N0], [S1, S1 - S0]]) { const e = frame(E1, z, 'E'); wall(e, L, foot, STR, [tall(L * .28, { grille: 0, flat: 1 }), tall(L * .72, { grille: 0, flat: 1 })], WALL); band(e, 0, L); wall(e, L, STR, EAVE, [up(L * .25), up(L * .5), up(L * .75)], WALL); plinth(e, 0, L, foot, Y(-.6)); }
  roofs.push(roof(W1, N0, E1, N1, EAVE, { o: .8 }), roof(W1, S0, E1, S1, EAVE, { o: .8 }));
  // the open loggias at the west ends, under their own lower skirt of tile
  for (const [a, b] of [[N0, N1], [S0, S1]]) {
    const w = frame(W0, a, 'W'), L = b - a, big = a === S0; wall(w, L, foot, STR, big ? [tall(L / 2, { w: 2, h: 3.5, y: Y(1.1) })] : [], WALL); band(w, -.12, L + .12); plinth(w, 0, L, foot, Y(.2));
    const back = frame(W1, a, 'W'); wall(back, L, STR - .6, EAVE, [.2, .5, .8].map(t => ({ u: L * t, y: STR - .55, w: 1.25, h: 2.1, sur: .2, mx: 1, my: 2, g: night() })), IN, { k: .94 }); quad([W0, STR - .5, a], [W1, STR - .5, a], [W1, STR - .5, b], [W0, STR - .5, b], '#a98f70', [0, 1, 0]); quad([W0 + .2, LOG - .03, a + .2], [W1, LOG - .03, a + .2], [W1, LOG - .03, b - .2], [W0 + .2, LOG - .03, b - .2], '#6b4931', [0, -1, 0]);
    for (const [x0, z0, x1, z1] of [[W0, a, W0 + .28, b], [W0, a, W1, a + .28], [W0, b - .28, W1, b]]) { box(x0, STR - .5, z0, x1, STR + .14, z1, WALL, { skip: 'b' }); box(x0, LOG - .34, z0, x1, LOG, z1, '#6b4931', { skip: 't' }); }
    for (const z of [a + .28, b - .28]) { box(W0 - .02, STR, z - .3, W0 + .56, LOG - .34, z + .3, WALL); box(W0 - .08, LOG - .5, z - .36, W0 + .62, LOG - .34, z + .36, TRIM, { skip: '' }); box(W1 - .3, STR, z - .28, W1, LOG - .34, z + .28, WALL); }
    for (const t of [1 / 3, 2 / 3]) column(W0 + .28, a + L * t, STR + .12, LOG - .34, .17, '#e6dac0', { cap: .3 });
    const o = .85, p = .2, ye = LOG - o * p, T = W1 - W0 + o; slope(W0 - o, a - o, 'W', L + 2 * o, T, ye, p, { kL: 1, kR: 1, seg: 2 }); slope(W1, a - o, 'N', T, T, ye, p, { kR: 1, seg: 1 }); slope(W0 - o, b + o, 'S', T, T, ye, p, { kL: 1, seg: 1 });
    eave(w, L, ye, o, { wood: .78, e0: o, e1: o }); eave(frame(W1, a, 'N'), W1 - W0, ye, o, { wood: .8, e1: o }); eave(frame(W0, b, 'S'), W1 - W0, ye, o, { wood: .8, e0: o }); for (const [z, e] of [[a - o, a - o + T], [b + o, b + o - T]]) K.ridge([W0 - o, ye, z], [W1, ye + T * p, e], .13);
  }

  // ---- the gabled bay over the south entrance
  { const a = 288.6, b = 299.8, z = S1 + .28, q = frame(a, z, 'S'), h = (b - a) / 2 * .36; wall(q, b - a, foot, EAVE, [{ u: 5.6, y: STR + .2, w: 1.2, h: 1.6, sur: .28, hood: .12, mx: 1, my: 2, g: 1, d: .2 }, { u: 5, y: F, w: 1.7, h: 2.9, d: .2, pane: '#4a3223', g: .12, mx: 1, my: 2, bar: '#2c1f17', bw: .09 }], WALL); band(q, 0, b - a); for (const x of [a, b]) quad([x, foot, S1], [x, foot, z], [x, EAVE, z], [x, EAVE, S1], WALL, [x === a ? -1 : 1, 0, 0]);
    tri(q.at(0, EAVE), q.at(b - a, EAVE), q.at((b - a) / 2, EAVE + h), WALL, q.n); slab(q, 0, b - a, EAVE - .22, EAVE, 0, .2, TRIM); for (const [u, v] of [[0, 1], [b - a, -1]]) { const m = (b - a) / 2, P = (t, y, w) => q.at(u + v * t, EAVE + t * .36 + y, w); quad(P(-.3, -.05, .34), P(m, -.05, .34), P(m, .16, .34), P(-.3, .16, .34), TRIM, q.n); quad(P(-.3, -.05, 0), P(m, -.05, 0), P(m, -.05, .34), P(-.3, -.05, .34), TRIM, [0, -1, 0]); }
    const T = (b - a) / 2 + .3, ye = EAVE - .3 * .36 + .14; slope(a - .3, z - 8.2, 'W', 8.6, T, ye, .36, { seg: 1 }); slope(b + .3, z + .4, 'E', 8.6, T, ye, .36, { seg: 1 }); K.ridge([(a + b) / 2, ye + T * .36, z - 6], [(a + b) / 2, ye + T * .36, z + .4]); roofs.push((x, w) => x > a - .3 && x < b + .3 && w > S1 - 6 && w < z + .4 ? ye + .36 * Math.min(x - a + .3, b + .3 - x) : -1e9); }

  // ---- the dining-room block at the back, a storey higher, with five wide openings under the eaves
  f = frame(B0, N1, 'W'); { const L = S0 - N1, hole = { u: L / 2, y: Y(10.75), w: 13.2, h: 1.5, d: 1.3, pane: '#57483c', rev: IN }; wall(f, L, foot, BLOCK, [...[3.7, 8.65, 13.6].map((u, i) => ({ u, y: F, w: i === 1 ? 2 : 1.7, h: 3.9, arch: 1, d: .3, ring: .2, mx: 2, my: 4, g: .6 + .3 * K.rnd() })), ...[3.7, 8.65, 13.6].map(u => up(u, { y: Y(6.95), h: 1.5 })), hole], WALL);
    slab(f, 1.6, L - 1.6, Y(10.55), Y(10.75), 0, .16, TRIM); for (let i = 1; i < 5; i++) { const u = L / 2 - 6.6 + 13.2 * i / 5; slab(f, u - .22, u + .22, Y(10.75), Y(12.25), -.5, .02, WALL, { open: 'tb' }); slab(f, u - .42, u + .42, Y(11.98), Y(12.25), -.5, .04, WALL, { open: 't' }); }
    for (const u of [4.3, 6.7, 11.6]) { const c = f.at(u, Y(10.75), -.15); lathe(c, [c[0], c[1] + 1, c[2]], [[.12, 0], [.18, .22]], 6, '#b5653f'); lathe([c[0], c[1] + .18, c[2]], [c[0], c[1] + 2, c[2]], [[.1, 0], [.26, .16], [.12, .34], [0, .42]], 6, '#6d7f3f'); } }
  f = frame(B1, S0, 'E'); wall(f, S0 - N1, foot, BLOCK, [...[2.4, 5.5, 8.65, 11.8, 14.9].map(u => ({ u, y: Y(.1), w: 1.9, h: 4.4, arch: 1, d: .35, ring: .22, mx: 1, my: 3, g: .45 + .5 * K.rnd() })), ...[2.4, 5.5, 8.65, 11.8, 14.9].map(u => up(u, { y: STR + .3 }))], WALL, { seg: 8 }); band(f, 0, S0 - N1);
  for (const [z, d] of [[N1, 'N'], [S0, 'S']]) { const q = frame(d === 'N' ? B1 : B0, z, d), L = B1 - B0; quad(q.at(0, STR), q.at(L, STR), q.at(L, BLOCK), q.at(0, BLOCK), WALL, q.n); tri(q.at(0, BLOCK), q.at(L, BLOCK), q.at(L / 2, BLOCK + L / 2 * .3), WALL, q.n); for (const [u, v] of [[0, 1], [L, -1]]) { const A = t => q.at(u + v * t, BLOCK + t * .3 - .05, .1), B = t => q.at(u + v * t, BLOCK + t * .3 + .28, .1); quad(A(-.7), A(L / 2), B(L / 2), B(-.7), TRIM, q.n); } }
  roofs.push(roof(B0, N1, B1, S0, BLOCK, { p: .3, o: .95, axis: 'z', lo: 0, hi: 0, wood: 1 }));
  for (const [x, z, y, s, b] of [[282.2, 93.6, 13.3, 1.15, 10.6], [282.9, 114.6, 13.3, 1.15, 10.6], [298, 118.9, 14.6, 1.3, 12.4], [316.4, 118.4, 14.5, 1.1, 12], [317.4, 90, 14.5, 1.1, 12], [314, 94.6, 16, 1.5, 11], [313.8, 113.7, 16, 1.5, 11]]) K.chimney(x, z, Y(b), Y(y), s, WALL);

  // ---- the courtyard: brick floor nine tenths of a metre up, arcades all round, seven arches open to Olive Walk
  box(C0, foot, N1, B0, F, S0, '#c6b698', { skip: 'ben' }); const tq = (x0, z0, x1, z1, y, c, k) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, [0, 1, 0], k);
  tq(C1 + .5, 98.5, C2 - .3, 109.8, F + .03, BRICK); for (let i = 0; i < 13; i++) tq(C1 + .5 + i * 1.02, 98.5, C1 + .56 + i * 1.02, 109.8, F + .045, '#bd7f65'); for (let i = 0; i < 6; i++) tq(C1 + .5, 99.9 + i * 1.75, C2 - .3, 99.97 + i * 1.75, F + .045, '#94533f');
  const R = 1.0, SP = Y(3.35), bay = (S0 - N1) / 7, ring = { ring: .16, rc: TRIM }, arcs = (n, b, r = R) => Array.from({ length: n }, (_, i) => ({ u: b * (i + .5), y: SP, w: 2 * r, h: r, arch: 1, door: 1, thru: 1, ...ring }));
  const cor = (q, L) => { slab(q, 0, L, ARC - .5, ARC - .22, 0, .1, TRIM, { open: 's' }); slab(q, 0, L, ARC - .22, ARC, 0, .24, '#e7dabf', { open: 's' }); for (let u = .12; u < L; u += .5) slab(q, u, u + .25, ARC - .36, ARC - .22, .1, .2, '#e7dabf', { open: 'tb' }); };
  { const w = frame(C0, N1, 'W'), L = S0 - N1; wall(w, L, SP, ARC, arcs(7, bay), WALL, { back: .9, inner: IN }); cor(w, L); for (let i = 0; i <= 7; i++) { const z = N1 + bay * i, e = i === 0 ? .22 : i === 7 ? -.22 : 0; for (const x of [C0 + .22, C0 + .68]) column(x, z + e, F, SP - .16, .185, STONE, { ab: 0, sides: x > C0 + .5 ? 6 : 8 }); box(C0 - .1, SP - .16, z + e - .32, C0 + 1, SP + .02, z + e + .32, TRIM, { skip: '' }); }
    const r = frame(C1, S0, 'E'); wall(r, L, SP, ARC, arcs(7, bay), WALL, { back: .5, inner: IN }); for (let i = 0; i <= 7; i++) { const z = N1 + bay * i, e = i === 0 ? .2 : i === 7 ? -.2 : 0; column(C1 - .25, z + e, F, SP - .16, .2, STONE, { ab: 0, sides: 6 }); box(C1 - .56, SP - .16, z + e - .3, C1 + .06, SP + .02, z + e + .3, TRIM, { skip: '' }); }
    for (let i = 0; i < 7; i++) K.vault(C0 + .9, N1 + bay * i, C1 - .5, N1 + bay * (i + 1), SP, 1.45, 4, IN);
    roofs.low = roof(C0, N1, C1, S0, ARC + .04, { p: .36, o: .5, axis: 'z', lo: 0, hi: 0, seg: 1 }); cor(frame(C1, S0 - bay, 'E'), L - 2 * bay); }
  const zn = N1 + bay, zs = S0 - bay, bx = (C2 - C1) / 5, bz = (zs - zn) / 5;
  for (const [q, L, b] of [[frame(C1, zn, 'S'), C2 - C1, bx], [frame(C2, zs, 'N'), C2 - C1, bx], [frame(C2, zn, 'W'), zs - zn, bz]]) { wall(q, L, SP, ARC, arcs(5, b), WALL, { back: .4, inner: IN, seg: 8 }); cor(q, L); for (let i = q.n[0] ? 0 : 1; i <= (q.n[0] ? 5 : 4); i++) { const p = q.at(b * i, 0, -.2); column(p[0], p[2], F, SP - .16, .2, STONE, { ab: 0 }); box(p[0] - .3, SP - .16, p[2] - .3, p[0] + .3, SP + .02, p[2] + .3, TRIM, { skip: '' }); } }
  for (const [a, b, c, d] of [[C1, N1, B0, zn], [C1, zs, B0, S0], [C2, zn, B0, zs]]) quad([a, Y(5), b], [c, Y(5), b], [c, Y(5), d], [a, Y(5), d], IN, [0, -1, 0], .82);
  { const o = .4, p = .34, ye = ARC + .04 - o * p, T = bay + o; slope(C1, zn + o, 'S', B0 - C1, T, ye, p, { seg: 1 }); slope(B0, zs - o, 'N', B0 - C1, T, ye, p, { seg: 1 }); slope(C2 - o, N1, 'W', S0 - N1, B0 - C2 + o, ye, p, { seg: 1 }); for (const [q, L] of [[frame(C1, zn, 'S'), C2 - C1], [frame(C2, zs, 'N'), C2 - C1], [frame(C2, zn, 'W'), zs - zn]]) quad(q.at(0, ye + .03, o), q.at(L, ye + .03, o), q.at(L, ye - .12, 0), q.at(0, ye - .12, 0), '#5a3a2a', q.n);
    roofs.court = (x, z) => ye + p * Math.max(0, zn + o - z, z - zs + o, x - C2 + o); }
  // steps up from the forecourt, cheek walls, the two big terracotta urns
  const ST = 5, T = .36; for (let i = 0; i < ST; i++) { const x = C0 - T * (ST - i), y = g0 + .9 * (i + 1) / (ST + 1); box(x, foot, 97.3, C0, y, 111, '#b59f7c', { skip: 'bet' }); quad([x - .03, y + .01, 97.3], [C0, y + .01, 97.3], [C0, y + .01, 111], [x - .03, y + .01, 111], '#e0d2b4', [0, 1, 0]); solids.push({ rings: [rect(x, 97.3, C0, 111)], base: foot, top: y }); }
  solids.push({ rings: [rect(C0, N1, B0, S0)], base: foot, top: F }); for (const z of [96.4, 111]) { box(277.2, foot, z, C0, Y(1.05), z + .9, WALL); box(277.1, Y(1.05), z - .06, C0, Y(1.17), z + .96, TRIM, { skip: 'b' }); solids.push({ rings: [rect(277.2, z, C0, z + .9)], base: foot, top: Y(1.17) }); }
  const urn = (x, y, z, s) => { lathe([x, y, z], [x, y + 1, z], [[.34 * s, 0], [.62 * s, .4 * s], [.64 * s, .75 * s], [.44 * s, 1.1 * s], [.52 * s, 1.18 * s]], 9, '#a9603f'); for (let i = 0; i < 18; i++) { const a = i * 2.4, t = .35 + (i % 6) * .2, l = (1 + K.rnd() * .35) * s, c = Math.cos(a), d = Math.sin(a), o = (r, h, w) => [x + c * r * l - d * w * s, y + (1.12 + h) * s, z + d * r * l + c * w * s], m = [Math.cos(t) * .55, Math.sin(t) * .7], e = [Math.cos(t), Math.sin(t) * .95], g = ['#5d7340', '#6b8048', '#50663a'][i % 3], n = [-c * Math.sin(t), Math.cos(t) + .4, -d * Math.sin(t)]; tri(o(.06, 0, -.05), o(.06, 0, .05), o(...m, .09), g, n); tri(o(.06, 0, -.05), o(...m, -.09), o(...m, .09), g, n); tri(o(...m, -.09), o(...m, .09), o(...e, 0), g, n, 1.1); } };
  urn(276.3, g0, 100.1, 1); urn(276.3, g0, 108.3, 1); urn(290.2, F, 99.6, .7); urn(296.4, F, 99.6, .7); urn(290.2, F, 108.7, .7); urn(296.4, F, 108.7, .7);
  lantern(C0 + .5, Y(3.15), (N1 + S0) / 2, 1.25); tube([C0 + .5, Y(4.2), (N1 + S0) / 2], [C0 + .5, Y(4.9), (N1 + S0) / 2], .015, .015, 3, '#262524'); for (const z of [100.4, 107.9]) lantern(B0 - .3, F + 2.2, z, .8, [-.3, 0, 0]);

  // ---- the porte-cochere on the south: one tall arch in front, three down each side, steps up to the door inside
  const p0 = 288.3, p1 = 298.9, q1 = 138.2, yp = Math.max(heightAt(293.6, 136), heightAt(293.6, 130)) + .05, PE = yp + 6.9, ps = yp + 3.35;
  { const s = frame(p0, q1, 'S'), L = p1 - p0, len = q1 - S1 - .28; wall(s, L, foot, PE, [{ u: L / 2, y: foot, w: 3.8, h: ps + 1.9 - foot, arch: 1, door: 1, thru: 1, ring: .34, rc: STONE }], WALL, { back: .6, inner: IN, seg: 14 });
    const open = m => [{ u: m(3.4), y: foot, w: 3.5, h: ps + 1.75 - foot, arch: 1, door: 1, thru: 1, ring: .28, rc: STONE }, { u: m(6.7), y: yp + 2.05, w: 2.2, h: 2.75, arch: 1, thru: 1, ring: .2, rc: STONE }, { u: m(9.35), y: yp + 2.05, w: 2.2, h: 2.75, arch: 1, thru: 1, ring: .2, rc: STONE }];
    const w = frame(p0, S1 + .28, 'W'), e = frame(p1, q1, 'E'); wall(w, len, foot, PE, open(u => len - u), WALL, { back: .6, inner: IN }); wall(e, len, foot, PE, open(u => u), WALL, { back: .6, inner: IN });
    for (const [q, a, b] of [[s, 0, 3.2], [s, 7.4, L], [w, len - 1.5, len], [e, 0, 1.5]]) { slab(q, a, b, ps - .1, ps + .16, 0, .12, TRIM); slab(q, a, b, foot, yp + .5, 0, .08, '#d6c5a3', { open: 'sb' }); }
    for (const [x, sg] of [[p0 + .3, -1], [p1 - .3, 1]]) for (const [d, r] of [[5.37, .24], [8.02, .2], [10.6, .2]]) { const z = q1 - d; box(x - .34, yp + (d < 6 ? 0 : 2.05), z - r, x + .34, ps - .1, z + r, STONE, { skip: 'bt' }); box(x - .42, ps - .42, z - r - .1, x + .42, ps + .05, z + r + .1, '#d8c5a2', { skip: '' }); }
    for (const [x, d] of [[p0, -1], [p1, 1]]) { box(x - (d < 0 ? .16 : .5), yp + 1.9, q1 - 10.55, x + (d < 0 ? .5 : .16), yp + 2.08, q1 - 5.5, TRIM, { skip: '' }); K.bush(x - .22, q1 - 10.3, x + .22, q1 - 5.8, yp + 2.08, yp + 2.42, { cell: .55, j: .07 }); }
    // lattice across the foot of the front arch, with a flower bed outside
    slab(s, 3.4, 7.2, foot, yp + .16, -.4, -.1, STONE); slab(s, 3.4, 7.2, yp + .85, yp + 1, -.4, -.06, STONE); for (let i = 0; i < 7; i++) for (const d of [-1, 1]) { const a = 3.45 + i * .53, b = a + .53, u0 = d > 0 ? a : b, u1 = d > 0 ? b : a; quad(s.at(u0, yp + .16, -.2), s.at(u0 + .09, yp + .16, -.2), s.at(u1 + .09, yp + .86, -.2), s.at(u1, yp + .86, -.2), STONE, s.n); }
    tq(p0 + .5, S1, p1 - .5, q1 - .5, yp, '#a48f78'); quad([p0 + .5, PE - .25, S1], [p1 - .5, PE - .25, S1], [p1 - .5, PE - .25, q1 - .5], [p0 + .5, PE - .25, q1 - .5], '#7a5638', [0, -1, 0]); for (let i = 0; i < 5; i++) { const z = 127 + i * 2.4; box(p0 + .5, PE - .58, z, p1 - .5, PE - .25, z + .3, '#6a4830', { skip: 'tew' }); } for (const x of [291.4, 295.5]) box(x, PE - .5, S1, x + .3, PE - .25, q1 - .5, '#6a4830', { skip: 'tns' });
    // landing, its balustrade, twin flights
    const l0 = p0 + .6, l1 = p1 - .6, a = l0 + 1.9, b = l1 - 1.9, zl = 128.4; box(l0, foot, S1, l1, F, zl, WALL, { skip: 'bwe' }); tq(l0, S1, l1, zl, F + .02, '#b79f83'); box(a, F, zl - .3, b, F + .18, zl, STONE, { skip: 'b' }); box(a - .1, F + .82, zl - .34, b + .1, F + .98, zl + .05, STONE, { skip: '' }); for (const x of [a, (a + b) / 2, b]) box(x - .16, F, zl - .34, x + .16, F + .98, zl + .04, STONE, { skip: 'b' });
    for (let i = 0; i < 10; i++) for (const d of [-1, 1]) { const x = a + .16 + i * (b - a - .32) / 10, c = x + (b - a - .32) / 10, u0 = d > 0 ? x : c, u1 = d > 0 ? c : x; quad([u0, F + .18, zl - .12], [u0 + .07, F + .18, zl - .12], [u1 + .07, F + .84, zl - .12], [u1, F + .84, zl - .12], STONE, [0, 0, 1]); }
    const n = 11, h = (F - yp) / (n + 1); for (let i = 0; i < n; i++) { const z = zl + .33 * (n - i), y = yp + h * (i + 1); for (const [x0, x1] of [[l0, a - .25], [b + .25, l1]]) { quad([x0, y, z], [x1, y, z], [x1, y, zl], [x0, y, zl], i % 2 ? '#8d7157' : '#957a5f', [0, 1, 0]); quad([x0, y - h, z], [x1, y - h, z], [x1, y, z], [x0, y, z], '#80654d', [0, 0, 1]); if (i % 2 || i === n - 1) solids.push({ rings: [rect(x0, zl, x1, z)], base: foot, top: y }); } }
    for (const x of [a - .25, b - .1]) { box(x, foot, zl, x + .35, yp + 1.3, zl + 2.4, WALL); box(x - .04, yp + 1.3, zl, x + .39, yp + 1.42, zl + 2.44, STONE, { skip: 'b' }); solids.push({ rings: [rect(x, zl, x + .35, zl + 2.4)], base: foot, top: yp + 1.42 }); K.bush(x, zl + 1.5, x + .35, zl + 2.2, yp + 1.42, yp + 1.85, { cell: .4, j: .06 }); } solids.push({ rings: [rect(l0, S1, l1, zl)], base: foot, top: F });
    // the stone portal: pilasters, lintel, arched tympanum, finials
    const d = frame(288.6, S1 + .28, 'S'), c = 5; for (const u of [c - 1.5, c + 1.02]) slab(d, u, u + .48, F, F + 2.95, 0, .3, STONE, { open: 'b' }); slab(d, c - 1.75, c + 1.75, F + 2.95, F + 3.5, 0, .42, STONE); for (let i = 0; i < 9; i++) { const t = Math.PI * i / 9, t1 = Math.PI * (i + 1) / 9, pt = (r, g, w) => d.at(c - Math.cos(g) * r, F + 3.5 + Math.sin(g) * r, w); tri(pt(0, 0, .16), pt(.95, t, .16), pt(.95, t1, .16), '#d7c49e', d.n); quad(pt(.95, t, .34), pt(.95, t1, .34), pt(1.22, t1, .34), pt(1.22, t, .34), STONE, d.n); quad(pt(1.22, t, 0), pt(1.22, t1, 0), pt(1.22, t1, .34), pt(1.22, t, .34), STONE, [0, 1, 0]); }
    for (const u of [c - 1.5, c + 1.5]) { const o = d.at(u, F + 3.5, .2); lathe(o, [o[0], o[1] + 1, o[2]], [[.16, 0], [.2, .25], [.1, .4], [.16, .55], [0, .95]], 6, STONE); } for (const u of [c - 2.2, c + 2.2]) { const o = d.at(u, F + 1.75, .36); lantern(o[0], o[1], o[2], 1.05, [0, 0, .33]); } lantern(293.6, yp + 4.6, 132.4, 1.6); tube([293.6, yp + 5.8, 132.4], [293.6, PE - .5, 132.4], .02, .02, 3, '#262524');
    roofs.porte = roof(p0, S1 + .5, p1, q1, PE, { p: .34, o: .6, axis: 'z', lo: 0, hi: 1 });
    solids.push({ rings: [rect(p0, q1 - .6, p1, q1)], base: foot, top: PE - .2 }, ...[p0, p1 - .6].flatMap(x => [{ rings: [rect(x, q1 - 1.65, x + .6, q1)], base: foot, top: PE - .2 }, { rings: [rect(x, S1, x + .6, q1 - 5.15)], base: foot, top: PE - .2 }]), { rings: [rect(p0 - .5, S1 + .5, p1 + .5, q1 + .5)], base: PE - .5, top: PE, roofAt: roofs.porte });
    // curved bed with a stone kerb in the turning circle
    const bed = Array.from({ length: 13 }, (_, i) => { const t = Math.PI * i / 12; return [293.6 - Math.cos(t) * 5.6, q1 + .1 + Math.sin(t) * 2.2]; }); for (let i = 0; i < 12; i++) { const [A, B] = [bed[i], bed[i + 1]], m = [293.6, q1 + .1], gy = yp + .22, inn = p => [p[0] + (m[0] - p[0]) * .06, p[1] + (m[1] - p[1]) * .12], a1 = inn(A), b1 = inn(B), o = [A[0] - m[0], 0, (A[1] - m[1]) * 3]; quad([A[0], yp - .6, A[1]], [B[0], yp - .6, B[1]], [B[0], gy, B[1]], [A[0], gy, A[1]], STONE, o); quad([A[0], gy, A[1]], [B[0], gy, B[1]], [b1[0], gy, b1[1]], [a1[0], gy, a1[1]], STONE, [0, 1, 0]); tri([m[0], gy + .12, m[1]], [a1[0], gy - .02, a1[1]], [b1[0], gy - .02, b1[1]], i % 2 ? '#61763c' : '#6c8244', [0, 1, 0]); }
    solids.push({ rings: [bed], base: foot, top: yp + .24 }); }

  // ---- east terrace, under the cream canopy that shows in the aerial view
  { const x0 = B1, x1 = 324.4, z0 = 97, z1 = 108.4, yt = Y(-.35), t = Y(2.6); box(x0, foot, z0, x1, yt, z1, '#c9b99a', { skip: 'bw' }); solids.push({ rings: [rect(x0, z0, x1, z1)], base: foot, top: yt }); const A = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], r0 = [x0, t + 1.4, 101.4], r1 = [320.6, t + 1.4, 101.4], r2 = [320.6, t + 1.4, 104], r3 = [x0, t + 1.4, 104], P = i => [A[i][0], t, A[i][1]], c = '#e8dcc2'; quad(P(0), P(1), r1, r0, c, [0, 1, -.4]); quad(P(1), P(2), r2, r1, c, [.4, 1, 0]); quad(P(2), P(3), r3, r2, c, [0, 1, .4]); quad(r0, r1, r2, r3, c, [0, 1, 0]); for (const [a, b, n] of [[0, 1, [0, 0, -1]], [1, 2, [1, 0, 0]], [2, 3, [0, 0, 1]]]) quad(P(a), P(b), [A[b][0], t - .32, A[b][1]], [A[a][0], t - .32, A[a][1]], '#dccdb0', n);
    for (const [x, z] of [[x1 - .1, z0 + .1], [x1 - .1, 100.8], [x1 - .1, 104.6], [x1 - .1, z1 - .1], [320.8, z0 + .1], [320.8, z1 - .1]]) tube([x, yt, z], [x, t, z], .05, .05, 5, '#4a4038'); for (const [a, b, c2, d] of [[x1 - .25, z0, x1, 101.6], [x1 - .25, 103.8, x1, z1]]) { box(a, yt, b, c2, yt + .75, d, WALL); solids.push({ rings: [rect(a, b, c2, d)], base: foot, top: yt + .75 }); } }

  // ---- planting: clipped hedges at the wing ends, vines at the corners of the arcade, low shrubs along the south wall
  const hedge = (x0, z0, x1, z1, h, o) => { const y = Math.min(heightAt(x0, z0), heightAt(x1, z1)); K.bush(x0, z0, x1, z1, y - .2, y + h, { leaves: 2.4, ...o }); solids.push({ rings: [rect(x0, z0, x1, z1)], base: foot, top: y + h - .1 }); };
  hedge(271.4, 84.2, 273.2, 94, 2.1, { cell: 1 }); hedge(271.4, 114.4, 273.2, 117, 1.5, { cell: .9 }); hedge(271.4, 120.4, 273.2, 124.6, 1.5, { cell: .9 }); hedge(276, 125.7, 286.6, 126.6, .7, { cell: .8 }); hedge(300.6, 125.7, 320, 126.6, .7, { cell: 1 }); hedge(284, 82.6, 298, 83.6, .8, { cell: 1.1 });
  K.vine(frame(W0, N1, 'S'), .5, 2.9, g0, Y(8.1), { taper: .35 }); K.vine(frame(W0, S0, 'W'), .1, 3.6, g0, Y(6.6), { taper: .45 }); K.vine(frame(W0, S0, 'W'), 8.8, 11.6, g0, Y(5.6), { taper: .5 }); K.vine(frame(C0, S0, 'N'), .3, 2.6, g0, Y(7.2), { taper: .4 });
  for (const [x, z, d] of [[303.5, 127.6, 0], [268.2, 100, 1], [268.2, 108.4, 1]]) { const y = heightAt(x, z); if (d) { box(x - .25, y - .2, z - .9, x + .25, y + .45, z + .9, STONE); } else { box(x - 1, y + .38, z - .25, x + 1, y + .5, z + .25, STONE, { skip: '' }); for (const e of [-.7, .5]) box(x + e, y - .2, z - .2, x + e + .2, y + .38, z + .2, STONE); } solids.push({ rings: [d ? rect(x - .25, z - .9, x + .25, z + .9) : rect(x - 1, z - .25, x + 1, z + .25)], base: foot, top: y + .48 }); }

  // ---- what the engine needs: walls you bump into, roofs you can land on, columns, trees, paving
  let ringOut = [[W0, N0], [E1, N0], [E1, N1], [B1, N1], [B1, S0], [E1, S0], [E1, S1], [W0, S1], [W0, S0], [B0, S0], [B0, N1], [W0, N1]]; if (Math.sign(area(ringOut)) !== Math.sign(area(building.rings[0]))) ringOut.reverse();
  building.rings = [ringOut]; building.base = g0 - 1.2; building.top = LOG; building.roofAt = (x, z) => { let y = x < W1 ? LOG + (x - W0) * .2 : EAVE; for (const r of roofs) y = Math.max(y, r(x, z)); return y; };
  solids.push({ rings: [rect(C0 - .4, N1, C1 + .4, S0)], base: ARC - .3, top: ARC, roofAt: roofs.low }, { rings: [rect(C1 + .4, N1, B0, zn), rect(C1 + .4, zs, B0, S0), rect(C2, zn, B0, zs)].slice(0, 1), base: ARC - .3, top: ARC, roofAt: roofs.court }, { rings: [rect(C1 + .4, zs, B0, S0)], base: ARC - .3, top: ARC, roofAt: roofs.court }, { rings: [rect(C2, zn, B0, zs)], base: ARC - .3, top: ARC, roofAt: roofs.court });
  for (let i = 1; i < 7; i++) { const z = N1 + bay * i; solids.push({ rings: [rect(C0, z - .24, C0 + .9, z + .24)], base: foot, top: ARC - .4 }, { rings: [rect(C1 - .48, z - .22, C1 - .04, z + .22)], base: foot, top: ARC - .4 }); } for (let i = 1; i < 5; i++) for (const [x, z] of [[C1 + bx * i, zn - .2], [C1 + bx * i, zs + .2], [C2 + .2, zn + bz * i]]) solids.push({ rings: [rect(x - .22, z - .22, x + .22, z + .22)], base: foot, top: ARC - .4 }); for (const z of [zn, zs]) solids.push({ rings: [rect(C2, z - .22, C2 + .44, z + .22)], base: foot, top: ARC - .4 });
  const mesh = new THREE.Mesh(K.geometry(), material), g = new THREE.Group(); g.add(mesh); const tree = (x, z, kind, s) => ({ x, z, kind, s }), brick = '#a96a54', pale = '#b98068';
  g.userData = { solids,
    trees: [tree(271.4, 109.6, 'olive', 1.15), tree(268.8, 92.6, 'olive', 1.35), tree(269, 121.5, 'olive', .95), tree(267, 79.5, 'conifer', 1.35), tree(280.5, 129.6, 'olive', .9), tree(306.5, 131.5, 'oak', 1), tree(318, 129, 'oak', 1.1), tree(328, 91, 'broad', 1), tree(327.5, 101, 'broad', .8), tree(328, 111, 'broad', 1), tree(327, 121, 'oak', 1), tree(281.5, 80.5, 'oak', 1), tree(310, 79.5, 'broad', .95),
      ...[[286.6, 140.2, .25], [287.6, 139.5, .31], [285.7, 139.2, .22], [300.2, 139.4, .31], [301.2, 140.1, .25], [301.6, 138.8, .22], [283.6, 127.2, .62]].map(([x, z, s]) => tree(x, z, 'palm', s))],
    keep: [rect(262, 80, 332, 145)],
    paint: [{ rings: [rect(264.6, 97.6, 280, 110.6)], color: brick }, { rings: [rect(266.4, 94, 270.2, 131)], color: brick }, { rings: [rect(264.6, 103, 280, 105.4)], color: pale }, { rings: [rect(270.2, 95.6, 281.2, 97.6)], color: brick }, { rings: [rect(281, 126.8, 306, 147)], color: '#8d8880' }, { rings: [rect(W0, N0, E1, S1)], color: '#9b8a6c', mask: '#00f' }],
    lamps: [{ x: 279, y: Y(2.6), z: 104.2 }, { x: 293, y: F + 2, z: 104.2 }, { x: 293.6, y: yp + 3, z: 133 }], spots: { athenaeum: { x: 264.5, y: heightAt(264.5, 104.3), z: 104.3, yaw: -Math.PI / 2 }, athCourt: { x: 293, y: F, z: 104.2, yaw: Math.PI / 2 }, athPorte: { x: 293.6, y: heightAt(293.6, 147), z: 147, yaw: 0 } } };
  return g;
}
