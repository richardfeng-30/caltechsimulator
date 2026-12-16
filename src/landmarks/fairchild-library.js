// fairchild-library.js: Sherman Fairchild Library (Moore Ruble Yudell, 1997). Tan stucco wings of three window strips
// either side of a scored stone centre. West: the arched door under its hood, lanterns, steps and reading balconies.
// East: three French doors on a terrace above a tiled court. A clay-tiled roof rises behind the parapets over the
// vaulted reading room. (The real east court is sunk a full storey; here it sits at ground level.)
const C = {
  wall: '#bba88a', strip: '#a99475', scored: '#b5a080', line: '#8c785a', ledge: '#cab899', cap: '#d2c3a5', steel: '#33383b', pane: '#465a64', blind: '#93a6a9', tile: '#b5603c', tileLo: '#9a4c2e',
  brick: '#97604f', court: '#ad5f45', stone: '#c2a085', rail: '#4a4340', hedge: '#54702f', roof: '#b9ae9a', lamp: '#a89870', door: '#2c2f31', umbrella: '#eadfc9', orange: '#ee6a2c', table: '#a7824f',
};
const GLYPH = { // strokes in a unit cell
  A: [[0, 0, .5, 1], [.5, 1, 1, 0], [.22, .38, .78, .38]], B: [[0, 0, 0, 1], [0, 1, .85, 1], [.85, 1, .85, .52], [0, .52, 1, .52], [1, .52, 1, 0], [1, 0, 0, 0]], C: [[0, .15, 0, .85], [0, .85, .25, 1], [.25, 1, 1, 1], [0, .15, .25, 0], [.25, 0, 1, 0]],
  D: [[0, 0, 0, 1], [0, 1, .7, 1], [.7, 1, 1, .72], [1, .72, 1, .28], [1, .28, .7, 0], [.7, 0, 0, 0]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, .85, .5], [0, 0, 1, 0]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, .85, .5]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], I: [[.5, 0, .5, 1]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], M: [[0, 0, 0, 1], [0, 1, .5, .35], [.5, .35, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, .5], [1, .5, 0, .5], [.45, .5, 1, 0]], S: [[1, 1, 0, 1], [0, 1, 0, .5], [0, .5, 1, .5], [1, .5, 1, 0], [1, 0, 0, 0]], Y: [[0, 1, .5, .5], [1, 1, .5, .5], [.5, .5, .5, 0]],
};

export default function build({ THREE, building: b, heightAt, paint, mergeGeometries, material }) {
  const geos = [], solids = [], lamps = [];
  let seed = 43; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (g, c, glow = 0) => geos.push(paint(g, c, { glow }));
  const box = (x0, y0, z0, x1, y1, z1, c, glow) => add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c, glow);
  const poly = (pts, c, glow) => { const p = []; for (let i = 1; i < pts.length - 1; i++) p.push(...pts[0], ...pts[i], ...pts[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); add(g, c, glow); };
  const flat = (x0, z0, x1, z1, y, c) => poly([[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], c);
  // a wall plane x = at, a runs along z, d is metres proud of it (out = -1 faces west, +1 east)
  const face = (at, out) => ({ P: (a, y, d) => [at + out * d, y, a], right: -out });
  const fbox = (f, a0, y0, d0, a1, y1, d1, c, glow) => box(...f.P(a0, y0, d0), ...f.P(a1, y1, d1), c, glow);
  const fquad = (f, a0, y0, a1, y1, d, c, glow) => poly([f.P(a0, y0, d), f.P(a1, y0, d), f.P(a1, y1, d), f.P(a0, y1, d)], c, glow);
  const letters = (f, str, at, h, d, c, w = .62, gap = .4, t = .15) => [...str].forEach((ch, i) => { for (const [p, q, r, s] of GLYPH[ch] || []) { // at(i) -> [a, y, tilt] of the letter's foot
    const [oa, oy, tilt] = at((i - (str.length - 1) / 2) * h * (w + gap)), co = Math.cos(tilt), si = Math.sin(tilt), T = (u, v) => f.P(oa + f.right * (u * co - v * si), oy + u * si + v * co, d);
    const ax = (p - .5) * h * w, ay = q * h, bx = (r - .5) * h * w, by = s * h, L = Math.hypot(bx - ax, by - ay), k = h * t / 2, ux = (bx - ax) / L * k, uy = (by - ay) / L * k;
    poly([T(ax - ux - uy, ay - uy + ux), T(bx + ux - uy, by + uy + ux), T(bx + ux + uy, by + uy - ux), T(ax - ux + uy, ay - uy - ux)], c); } });
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const solid = (x0, z0, x1, z1, base, top, more) => solids.push({ rings: [rect(x0, z0, x1, z1)], base, top, ...more });
  // top edge of a segmental arch between a0 and a1
  const arc = (a0, a1, y, rise, k) => { const w = (a1 - a0) / 2, R = (w * w + rise * rise) / (2 * rise), m = Math.asin(w / R), out = []; for (let i = 0; i <= k; i++) { const t = -m + 2 * m * i / k; out.push([(a0 + a1) / 2 + Math.sin(t) * R, y + rise - R + Math.cos(t) * R]); } return out; };

  const gW = heightAt(7, 50), gE = heightAt(30, 50), F = gW + .62, lo = Math.min(gW, gE) - 1.2, T = F + 11.9, P = F + 12.4; // first floor, roof, parapet
  const X0 = 10.55, X1 = 26.15, Z0 = 28.3, Z1 = 71.3, M0 = 45.6, M1 = 54.1, IN = .34;

  // a steel window set back in the wall: panes with a blind row, then mullions
  const win = (f, a0, a1, y0, y1, nx, ny, d, glow = -1) => {
    const g = glow >= 0 ? glow : rnd() < .42 ? .5 + rnd() * .5 : 0, ym = y1 - (y1 - y0) / ny, t = .045;
    fquad(f, a0, y0, a1, ym, d, C.pane, g); fquad(f, a0, ym, a1, y1, d, rnd() < .6 ? C.blind : C.pane, g * .8);
    for (let i = 0; i <= nx; i++) { const a = a0 + (a1 - a0) * i / nx, k = i % nx ? t * (i * 2 === nx ? 1.3 : .75) : t * 1.5; fquad(f, a - k, y0, a + k, y1, d + .04, C.steel); }
    for (let i = 0; i <= ny; i++) { const y = y0 + (y1 - y0) * i / ny, k = i % ny ? t * .75 : t * 1.5; fquad(f, a0, y - k, a1, y + k, d + .045, C.steel); }
  };
  // a wing: piers at the wall plane, window strips set back between them
  const wing = (f, z0, z1, mids, foot) => {
    const w = .98, xs = [z0, ...mids.flatMap(m => [m - w, m + w]), z1];
    for (let i = 0; i < xs.length; i += 2) fbox(f, xs[i], foot, -IN, xs[i + 1], F + 8.45, 0, C.wall);
    for (const m of mids) { const a0 = m - w, a1 = m + w;
      fbox(f, a0, foot, -IN, a1, F + .25, 0, C.wall); fbox(f, a0 - .05, F + .25, -IN, a1 + .05, F + .36, .1, C.ledge);
      win(f, a0 + .03, a1 - .03, F + .36, F + 3.02, 4, 3, -IN + .05);
      const top = arc(a0, a1, F + 2.62, .36, 8), q = top.map(([a, y]) => f.P(a, y, -.1)); // scored panel with an arched foot
      for (let i = 0; i < 8; i++) { poly([q[i], q[i + 1], f.P(top[i + 1][0], F + 4.55, -.1), f.P(top[i][0], F + 4.55, -.1)], C.strip); poly([q[i], q[i + 1], f.P(top[i + 1][0], top[i + 1][1], -IN), f.P(top[i][0], top[i][1], -IN)], C.line);
        poly([f.P(top[i][0], top[i][1], -.06), f.P(top[i + 1][0], top[i + 1][1], -.06), f.P(top[i + 1][0], top[i + 1][1] + .13, -.06), f.P(top[i][0], top[i][1] + .13, -.06)], C.ledge); }
      for (let i = 0; i < 5; i++) fquad(f, a0, F + 3.3 + i * .25, a1, F + 3.33 + i * .25, -.07, C.line);
      fbox(f, a0 - .04, F + 4.5, -IN, a1 + .04, F + 4.62, .08, C.ledge); win(f, a0 + .03, a1 - .03, F + 4.62, F + 6.75, 4, 3, -IN + .05); fbox(f, a0, F + 6.75, -IN, a1, F + 8.45, 0, C.wall);
    }
    // top floor: one long recessed band, groups of three narrow windows between slim piers
    const b0 = mids[0] - 1.7, b1 = mids.at(-1) + 1.7; fbox(f, z0, F + 8.45, -IN, b0, F + 10.6, 0, C.wall); fbox(f, b1, F + 8.45, -IN, z1, F + 10.6, 0, C.wall); fquad(f, b0, F + 8.5, b1, F + 10.6, -.14, C.strip);
    for (const m of mids) { const g = rnd() < .45 ? .5 + rnd() * .45 : 0; for (const o of [-1.1, 0, 1.1]) { fbox(f, m + o - .42, F + 8.6, -.16, m + o + .42, F + 10.55, -.13, C.steel); win(f, m + o - .38, m + o + .38, F + 8.62, F + 10.52, 2, 3, -.1, g); } for (const o of [-1.65, -.55, .55, 1.65]) fbox(f, m + o - .13, F + 8.5, -IN, m + o + .13, F + 10.6, 0, C.wall); }
    fbox(f, z0, F + 8.36, 0, z1, F + 8.5, .09, C.ledge); fbox(f, z0, F + 10.6, -IN, z1, P, 0, C.wall); fbox(f, z0, F + 10.6, 0, z1, F + 10.76, .12, C.ledge); fbox(f, z0, P - .02, -IN - .08, z1, P + .1, .07, C.cap);
  };

  // ---- core, and the roof behind the parapets
  box(X0 + IN, lo, Z0, X1 - IN, T, M0, C.strip); box(X0 + IN, lo, M1, X1 - IN, T, Z1, C.strip); box(15, lo, M0, X1 - IN, T, M1, C.wall);
  for (const [z0, z1] of [[Z0, Z0 + .3], [Z1 - .3, Z1]]) box(X0, lo, z0, X1, P, z1, C.wall); for (const z of [M0, M1]) { const s = z === M0 ? -1 : 1; box(X0, F + 8, z + s * .34, 15, P, z, C.wall); fbox(face(0, 1), z - .03, F + 10.6, X0 - .05, z + .03, F + 10.76, 15, C.ledge); box(X0 - .07, P - .02, z + s * .42, 15, P + .1, z - s * .07, C.cap); }
  flat(X0 + IN, Z0, X1 - IN, M0 - .34, T + .03, C.roof); flat(X0 + IN, M1 + .34, X1 - IN, Z1, T + .03, C.roof); for (const [x, z, a, d, h] of [[13, 33, .9, 1.6, 1], [24, 35, .8, 1.3, 1.2], [12.8, 66.5, .8, 1.4, 1.1], [24, 64, .9, 1.8, .9]]) box(x - a, T, z - d, x + a, T + h, z + d, '#c5b89f');
  const x0 = 15, x1 = 21.8, z0 = 35, z1 = 65, eave = F + 14, xm = (x0 + x1) / 2, oh = .55, slope = .44, ridge = eave + (xm - x0 + oh) * slope; // clerestory under a hipped tile roof
  box(x0, T, z0, x1, eave, z1, C.wall); for (const [f, g] of [[face(x0, -1), .7], [face(x1, 1), .5]]) for (let i = 0; i < 18; i++) { const a = 36.4 + i * 1.6; if (f.right < 0 && i % 2) continue; win(f, a, a + .85, F + 12.75, F + 13.65, 2, 1, .04, i % 5 ? g * (.4 + rnd() * .6) : 0); }
  for (const s of [-1, 1]) { const ex = xm + s * (xm - x0 + oh), hip = xm - x0 + oh, n = 64, A = z0 - oh, Z = z1 + oh, Y = t => eave + t * hip * slope; // rolled tiles: each strip is a shallow ridge running up the slope
    for (let i = 0; i < n; i++) { const a = A + (Z - A) * i / n, c = A + (Z - A) * (i + 1) / n, m = (a + c) / 2, up = z => Math.min(1, Math.min(z - A, Z - z) / hip), V = (z, t, l) => [ex - s * hip * t, Y(t) + l, z];
      poly([V(a, 0, 0), V(m, 0, .09), V(m, up(m), .09), V(a, up(a), 0)], i % 5 ? C.tile : '#a95634'); poly([V(m, 0, .09), V(c, 0, 0), V(c, up(c), 0), V(m, up(m), .09)], i % 7 ? C.tileLo : '#a5512f'); } }
  for (const s of [-1, 1]) { const ez = s < 0 ? z0 - oh : z1 + oh, hip = xm - x0 + oh, n = 16; for (let i = 0; i < n; i++) { const a = xm - hip + 2 * hip * i / n, c = a + 2 * hip / n, m = (a + c) / 2, up = x => 1 - Math.abs(x - xm) / hip, V = (x, t, l) => [x, eave + t * hip * slope + l, ez - s * hip * t]; poly([V(a, 0, 0), V(m, 0, .09), V(m, up(m), .09), V(a, up(a), 0)], C.tile); poly([V(m, 0, .09), V(c, 0, 0), V(c, up(c), 0), V(m, up(m), .09)], C.tileLo); } }
  box(xm - .14, ridge - .06, z0 + 3.4, xm + .14, ridge + .16, z1 - 3.4, C.tile); box(x0 - oh, eave - .1, z0 - oh, x1 + oh, eave, z1 + oh, '#7a5236');

  // ---- wings
  const W = face(X0, -1), E = face(X1, 1), S = [57.1, 62.4, 67.7], Nw = [32, 37.3, 42.6];
  wing(W, Z0, M0, Nw, lo); wing(W, M1, Z1, S, lo); wing(E, 30.2, M0 - .1, [33.4, 37.9, 42.4], lo); wing(E, M1 + .1, Z1, S, lo);
  fbox(W, Z0, F - .1, 0, M0, F + .02, .08, C.ledge); fbox(W, M1, F - .1, 0, Z1, F + .02, .08, C.ledge); fbox(E, 30.2, F - .1, 0, M0 - .1, F + .02, .08, C.ledge); fbox(E, M1 + .1, F - .1, 0, Z1, F + .02, .08, C.ledge);

  // ---- west centre: scored stone bays, hooded arch, balconies
  const side = 11.6, mid = 12.9, hood = 12.1, a0 = 48.05, a1 = 51.65, am = (a0 + a1) / 2, Fl = face(side, -1), Mi = face(mid, -1), Ho = face(hood, -1);
  for (const [p, q] of [[M0, a0], [a1, M1]]) { const wm = p === M0 ? 46.75 : 52.95, h = .46;
    for (const [c, d] of [[p, wm - h], [wm + h, q]]) box(side, lo, c, 15, F + 8.2, d, C.scored); for (const [c, d] of [[lo, F + .5], [F + 3.02, F + 4.62], [F + 6.75, F + 8.2]]) box(side, c, wm - h, 15, d, wm + h, C.scored); box(side + .3, F + .5, wm - h, 15, F + 6.75, wm + h, C.strip);
    win(Fl, wm - h, wm + h, F + .5, F + 3.02, 2, 3, -.22); win(Fl, wm - h, wm + h, F + 4.62, F + 6.75, 2, 3, -.22); for (const y of [F + .42, F + 4.5]) fbox(Fl, wm - h - .1, y, -.1, wm + h + .1, y + .12, .1, C.ledge);
    for (let i = 0; i < 7; i++) { const y = F + 1 + i * 1.12; if (y > F + 3.02 && y < F + 4.5 || y > F + 6.8 || y < F + .5) fquad(Fl, p, y, q, y + .05, .03, C.line); else { fquad(Fl, p, y, wm - h, y + .05, .03, C.line); fquad(Fl, wm + h, y, q, y + .05, .03, C.line); } const jf = p === M0 ? 1 : -1; poly([[side, y, jf > 0 ? q + .03 : p - .03], [mid, y, jf > 0 ? q + .03 : p - .03], [mid, y + .05, jf > 0 ? q + .03 : p - .03], [side, y + .05, jf > 0 ? q + .03 : p - .03]], C.line); }
    box(side - .12, F + 8.1, p, 15, F + 8.26, q, C.cap); const r0 = p + .08, r1 = q - .08; for (const y of [F + 8.4, F + 9.15]) box(side + .03, y, r0, side + .08, y + .05, r1, C.rail); for (let a = r0; a <= r1 + .01; a += .155) box(side + .04, F + 8.26, a - .012, side + .07, F + 9.15, a + .012, C.rail);
  }
  box(mid, F + 6.95, a0, 15, F + 8.6, a1, C.wall); box(mid, F + 4.2, a0, 15, F + 5, a1, C.wall); box(mid + .3, F + 5, a0, 15, F + 6.95, a1, C.strip); for (const [p, q] of [[a0, am - .95], [am + .95, a1]]) box(mid, F + 5, p, mid + .31, F + 6.95, q, C.wall); win(Mi, am - .95, am + .95, F + 5, F + 6.95, 4, 3, -.24, .7); box(mid - .1, F + 8.6, a0, 15, F + 8.75, a1, C.cap); box(mid - .1, F + 4.88, am - 1.05, mid, F + 5, am + 1.05, C.ledge);
  // the arch wall: a segmental hood over a round opening, 1.3 m deep
  const ar = 1.28, sp = F + 1.95, K = 14, top = arc(a0, a1, F + 4.05, .62, K), back = mid + .55; const op = []; for (let i = 0; i <= K; i++) { const t = Math.PI * (1 - i / K); op.push([am + Math.cos(t) * ar, sp + Math.sin(t) * ar]); }
  box(hood, lo, a0, back, sp, am - ar, C.scored); box(hood, lo, am + ar, back, sp, a1, C.scored);
  for (let i = 0; i < K; i++) { const o0 = op[i], o1 = op[i + 1], t0 = top[i], t1 = top[i + 1]; poly([Ho.P(...o0, 0), Ho.P(...o1, 0), Ho.P(...t1, 0), Ho.P(...t0, 0)], C.wall); poly([Ho.P(...o0, 0), Ho.P(...o1, 0), [back, o1[1], o1[0]], [back, o0[1], o0[0]]], C.ledge, .12); poly([Ho.P(...t0, .18), Ho.P(...t1, .18), [mid + .02, t1[1], t1[0]], [mid + .02, t0[1], t0[0]]], C.cap);
    const u = ([a, y], k) => [am + (a - am) * k, sp + (y - sp) * k]; poly([Ho.P(...o0, .07), Ho.P(...o1, .07), Ho.P(...u(o1, 1.17), .07), Ho.P(...u(o0, 1.17), .07)], C.cap); poly([Ho.P(...u(o0, 1.17), .07), Ho.P(...u(o1, 1.17), .07), Ho.P(...u(o1, 1.17), 0), Ho.P(...u(o0, 1.17), 0)], C.ledge);
    poly([Ho.P(t0[0], t0[1] - .24, .18), Ho.P(t1[0], t1[1] - .24, .18), Ho.P(...t1, .18), Ho.P(...t0, .18)], C.cap); poly([Ho.P(t0[0], t0[1] - .24, .18), Ho.P(t1[0], t1[1] - .24, .18), Ho.P(t1[0], t1[1] - .24, 0), Ho.P(t0[0], t0[1] - .24, 0)], C.line); }
  poly([[hood, sp, a0], [hood, sp, am - ar], Ho.P(...op[0], 0), Ho.P(...top[0], 0)], C.wall); poly([[hood, sp, a1], [hood, sp, am + ar], Ho.P(...op[K], 0), Ho.P(...top[K], 0)], C.wall);
  const R1 = 6.2, R2 = 5.75, bow = (R, y) => s => { const t = s / R; return [am + Math.sin(t) * R, y - R * (1 - Math.cos(t)), -t]; }; letters(Ho, 'SHERMAN FAIRCHILD', bow(R1, F + 3.94), .205, .05, '#59432a', .58, .3); letters(Ho, 'LIBRARY', bow(R2, F + 3.6), .205, .05, '#59432a', .58, .3);
  const D = face(back, -1); fquad(D, am - ar, F, am + ar, sp + ar, .03, C.door); for (const s of [-1, 1]) { const p = am + s * .6; fquad(D, p - .46, F + .28, p + .46, F + 2.05, .07, '#4d4c44', .8); fbox(D, p - s * .42 - .03, F + .9, .1, p - s * .42 + .03, F + 1.4, .16, '#b89a5a'); } // glass doors and fanlight
  for (let i = 0; i < K; i++) { const q = ([a, y]) => D.P(am + (a - am) * .86, Math.max(sp + .24, sp + (y - sp) * .86), .07); poly([D.P(am, sp + .24, .07), q(op[i]), q(op[i + 1])], i % 4 < 2 ? '#4d4c44' : '#55534a', .75); } for (const k of [.28, .5, .72]) { const t = Math.PI * k, c = Math.cos(t), n = Math.sin(t); poly([D.P(am - n * .025, sp + .24, .1), D.P(am + n * .025, sp + .24, .1), D.P(am + c * 1.1 + n * .025, sp + n * 1.1, .1), D.P(am + c * 1.1 - n * .025, sp + n * 1.1, .1)], C.door); }
  const lantern = (x, y, z, sx, sz) => { box(x - sx, y, z - sz, x + sx, y + .6, z + sz, C.steel); for (let i = 0; i < 4; i++) box(x - sx - .015, y + .07 + i * .13, z - sz - .015, x + sx + .015, y + .14 + i * .13, z + sz + .015, C.lamp, .9); };
  for (const s of [-1, 1]) { const z = am + s * 1.66; lantern(hood - .22, F + 3.72, z, .16, .16); lantern(hood - .2, F + 1.5, z, .14, .14); }
  box(hood - .05, F + 1.15, a1 - .42, hood - .02, F + 1.6, a1 - .02, '#3a3230');
  // set-back top floor: ribbon window and terrace doors
  const Up = face(15, -1); win(Up, 47.1, 49.9, F + 9, F + 10.4, 5, 1, .05, .75); win(Up, 45.95, 46.75, F + 8.3, F + 10.4, 2, 3, .05, .6); win(Up, 50.9, 51.7, F + 9.4, F + 10.3, 2, 1, .05, 0); win(Up, 52.7, 53.5, F + 8.3, F + 10.4, 2, 3, .05, .5); fbox(Up, M0, F + 11.3, 0, M1, F + 11.45, .1, C.ledge);

  // ---- west terrace, steps, plinths, hedges
  const tx = 7.4; box(tx, lo, M0 + .1, 15, F, M1 - .1, C.brick); for (let i = 0; i < 4; i++) box(tx - (i + 1) * .38, lo, M0 + .5, tx - i * .38, F - (i + 1) * .155 + .02, M1 - .5, i % 2 ? '#d8cab0' : C.cap); solid(tx - .76, M0 + .5, tx, M1 - .5, lo, F - .3); solid(tx, M0 + .1, 15, M1 - .1, lo, F);
  for (const z of [47.5, 52.2]) { box(8.9, F, z - .5, 10, F + 1.15, z + .5, C.stone); box(8.8, F + 1.15, z - .6, 10.1, F + 1.32, z + .6, C.cap); box(8.86, F + .5, z - .52, 10.04, F + .54, z + .52, C.line); lantern(9.45, F + .55, z + (z < 50 ? .48 : -.48), .3, .06); solid(8.9, z - .5, 10, z + .5, lo, F + 1.32); lamps.push({ x: 9.2, y: F + 1.6, z }); }
  for (const z of [M0 + .55, 49, 50.7, M1 - .55]) { const pts = [[tx + .9, F + .92], [tx, F + .92], [tx - 1.6, gW + .92]]; for (let i = 0; i < 2; i++) { const [p, q] = [pts[i], pts[i + 1]]; for (const o of [[0, .03, 0], [0, 0, .03]]) poly([[p[0], p[1] - o[1], z - o[2]], [q[0], q[1] - o[1], z - o[2]], [q[0], q[1] + o[1], z + o[2]], [p[0], p[1] + o[1], z + o[2]]], C.rail); } for (const [x, y] of pts) box(x - .025, y - 1.1, z - .025, x + .025, y, z + .025, C.rail); }
  const hedge = (x0, z0, x1, z1, h) => { const y0 = Math.min(heightAt(x0, z0), heightAt(x1, z1)) - .2, n = Math.round((z1 - z0) / .9), g = new THREE.BoxGeometry(x1 - x0, h + .2, z1 - z0, 2, 2, n), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`, j = m[k] ??= [rnd() - .5, rnd() - .5, rnd() - .5]; p.setXYZ(i, p.getX(i) + j[0] * .16, p.getY(i) + j[1] * .14, p.getZ(i) + j[2] * .2); } g.translate((x0 + x1) / 2, y0 + (h + .2) / 2, (z0 + z1) / 2); const q = g.toNonIndexed(); q.computeVertexNormals(); add(q, C.hedge); solid(x0, z0, x1, z1, y0, y0 + h + .35); };
  for (const [z0, z1] of [[29.2, M0 - .5], [M1 + .6, 70.6]]) { box(8.75, lo, z0, 9, gW + .42, z1, C.ledge); flat(9, z0, X0, z1, gW + .34, '#7a5a40'); hedge(9.1, z0 + .1, 10, z1 - .1, 1.15); hedge(7.5, z0 + .3, 8.3, z1 - .8, .75); solid(8.75, z0, X0, z1, lo, gW + .42); }

  // ---- east centre: three bays of windows over three French doors on a terrace
  const bays = [47.2, 49.85, 52.5], w = .98, Ec = face(X1, 1), xs = [M0 - .1, ...bays.flatMap(m => [m - w, m + w]), M1 + .1];
  for (let i = 0; i < xs.length; i += 2) fbox(Ec, xs[i], lo, -IN, xs[i + 1], F + 10.6, .06, C.wall);
  for (const m of bays) { const c = arc(m - w, m + w, F + 2.72, .42, 8); for (let i = 0; i < 8; i++) { poly([Ec.P(...c[i], -.05), Ec.P(...c[i + 1], -.05), Ec.P(c[i + 1][0], F + 4.6, -.05), Ec.P(c[i][0], F + 4.6, -.05)], C.strip); poly([Ec.P(...c[i], -.05), Ec.P(...c[i + 1], -.05), Ec.P(...c[i + 1], -IN), Ec.P(...c[i], -IN)], C.line); }
    win(Ec, m - w, m + w, F + .05, F + 3.14, 4, 4, -IN + .06, .8); fbox(Ec, m - w, F + 4.55, -IN, m + w, F + 4.66, .1, C.ledge); win(Ec, m - w, m + w, F + 4.66, F + 6.78, 4, 3, -IN + .06); fbox(Ec, m - w, F + 6.78, -IN, m + w, F + 8.55, -.05, C.wall); const h = m === bays[1] ? w : .5; for (const s of [-1, 1]) if (h < w) fbox(Ec, m + s * h, F + 8.55, -IN, m + s * w, F + 10.6, -.05, C.wall); fbox(Ec, m - h - .05, F + 8.5, -IN, m + h + .05, F + 8.6, .1, C.ledge); win(Ec, m - h, m + h, F + 8.6, F + 10.55, h === w ? 6 : 2, 3, -IN + .06); }
  fbox(Ec, M0 - .1, F + 10.6, -IN, M1 + .1, P + .25, .06, C.wall); fbox(Ec, M0 - .1, F + 10.6, .06, M1 + .1, F + 10.76, .18, C.ledge); fbox(Ec, M0 - .18, P + .23, -IN - .08, M1 + .18, P + .35, .14, C.cap);
  [['SHERMAN', bays[2]], ['FAIRCHILD', bays[1]], ['LIBRARY', bays[0]]].forEach(([t, m]) => letters(Ec, t, s => [m + Ec.right * s, F + 7.5, 0], .22, .1, '#6f5535', .6, .4));
  const te = 29.2; box(X1, lo, M0 - .5, te, F, M1 + .5, C.wall); flat(X1, M0 - .5, te, M1 + .5, F + .03, C.court); box(X1, F - .16, M0 - .6, te + .1, F, M1 + .6, C.ledge); solid(X1, M0 - .5, te, M1 + .5, lo, F);
  const piers = [M0 - .1, 48.5, 51.2, M1 + .1]; for (const z of piers) { box(te - .5, lo, z - .28, te + .06, F + 1.15, z + .28, C.wall); box(te - .58, F + 1.15, z - .36, te + .14, F + 1.28, z + .36, C.cap); solid(te - .5, z - .28, te + .06, z + .28, lo, F + 1.28); }
  for (let i = 0; i < 3; i++) { const p = piers[i] + .28, q = piers[i + 1] - .28; for (const y of [F + .12, F + .95]) box(te - .25, y, p, te - .2, y + .05, q, C.rail); const k = Math.round((q - p) / .17); for (let j = 1; j < k; j++) { const z = p + (q - p) * j / k; box(te - .238, F + .12, z - .011, te - .212, F + .95, z + .011, C.rail); } solid(te - .3, p, te - .15, q, F, F + 1); }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const h = F - (i + 1) * (F - gE) / 8, z = s < 0 ? M0 - .5 - i * .34 : M1 + .5 + i * .34; box(X1 + .15, lo, z, te - .7, h, z + s * .34, i % 2 ? C.ledge : C.cap); if (i % 2) solid(X1 + .15, Math.min(z - s * .34, z + s * .34), te - .7, Math.max(z - s * .34, z + s * .34), lo, h); }
  // the court: a ring of seat steps round a tiled floor, shade umbrellas and study tables
  const ox = 30.5, oz = 49.9, tn = 18; for (const [r, h] of [[9.6, .45], [8.8, .24]]) for (let i = 0; i < tn; i++) { const t0 = -1.18 + 2.36 * i / tn, t1 = -1.18 + 2.36 * (i + 1) / tn, q = (t, k, y) => [ox + Math.cos(t) * k, y, oz + Math.sin(t) * k]; const y = gE + h; if (Math.abs((t0 + t1) / 2) < .14) continue; poly([q(t0, r, y - .9), q(t1, r, y - .9), q(t1, r, y), q(t0, r, y)], C.ledge); poly([q(t0, r, y), q(t1, r, y), q(t1, r + .8, y), q(t0, r + .8, y)], C.cap); poly([q(t0, r + .8, y - .9), q(t1, r + .8, y - .9), q(t1, r + .8, y), q(t0, r + .8, y)], C.ledge);
    solids.push({ rings: [[q(t0, r, 0), q(t1, r, 0), q(t1, r + .8, 0), q(t0, r + .8, 0)].map(v => [v[0], v[2]])], base: y - 1, top: y }); }
  const seat = (x, z, ry) => { const g0 = geos.length, y = heightAt(x, z); box(-.22, .44, -.21, .22, .48, .22, C.orange); box(-.2, .52, -.24, .2, .84, -.2, C.orange); for (const [u, v] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(u - .012, 0, v - .012, u + .012, .46, v + .012, C.rail); const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); for (const g of geos.slice(g0)) g.applyMatrix4(m); };
  for (const [x, z] of [[33, 46.2], [34.6, 50.6], [32.6, 54.4]]) { const y = heightAt(x, z); box(x - .45, y + .7, z - .85, x + .45, y + .76, z + .85, C.table); for (const s of [-.7, .7]) box(x - .3, y, z + s - .04, x + .3, y + .7, z + s + .04, C.rail); solid(x - .45, z - .85, x + .45, z + .85, y - 1, y + .76); for (const [dx, dz] of [[-.75, -.4], [-.75, .4], [.75, -.4], [.75, .4]]) seat(x + dx, z + dz, dx < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (let i = 0; i < 8; i++) { const q = (j, r, v) => [x + Math.cos(j * Math.PI / 4) * r, y + v, z + Math.sin(j * Math.PI / 4) * r]; poly([[x, y + 2.95, z], q(i, 1.75, 2.35), q(i + 1, 1.75, 2.35)], i % 2 ? C.umbrella : '#ddd0b6'); poly([q(i, 1.75, 2.35), q(i + 1, 1.75, 2.35), q(i + 1, 1.75, 2.22), q(i, 1.75, 2.22)], '#cfc09f'); } box(x - .03, y, z - .03, x + .03, y + 2.95, z + .03, C.rail); box(x - .06, y + .76, z - .25, x + .06, y + .98, z - .13, C.lamp, .9); lamps.push({ x, y: y + 1.6, z }); }
  for (const m of [46, 53.7]) { fbox(Ec, m - .12, F + 2.2, .06, m + .12, F + 2.75, .26, C.steel); fbox(Ec, m - .08, F + 2.28, .25, m + .08, F + 2.67, .28, C.lamp, 1); lamps.push({ x: 28, y: F + 2.4, z: m }); }

  // ---- collision: the wings and everything behind the balconies are the footprint; the balconies are lids you can land on
  b.rings = [[[26.15, Z0], [26.15, Z1], [X0, Z1], [X0, M1], [15, M1], [15, M0], [X0, M0], [X0, Z0]]]; b.base = gW; b.top = T;
  solids.push({ rings: [[[15, M0], [side, M0], [side, a0], [hood, a0], [hood, am - ar], [back, am - ar], [back, am + ar], [hood, am + ar], [hood, a1], [side, a1], [side, M1], [15, M1]]], base: lo, top: F + 8.26 }, { rings: [rect(hood, am - ar, 15, am + ar)], base: sp + ar, top: F + 8.26 });
  solid(x0, z0, x1, z1, T, eave, { roofAt: (x) => eave + Math.max(0, (xm - x0 + oh - Math.abs(x - xm)) * slope) });

  const mesh = new THREE.Mesh(mergeGeometries(geos), material);
  mesh.userData = {
    solids, lamps, trees: [{ x: 42.2, z: 43.4, kind: 'broad', s: .7 }, { x: 42.2, z: 56.4, kind: 'broad', s: .7 }, { x: 33.5, z: 37.5, kind: 'conifer', s: .6 }, { x: 33.2, z: 63, kind: 'broad', s: .6 }, { x: 7.4, z: 36.2, kind: 'jacaranda', s: .7 }],
    keep: [[rect(-1.5, 27, 47, 73)], [rect(44, 45, 58, 55)]],
    paint: [{ rings: [rect(2.6, 28, 10.6, 71.6)], color: '#d6c6ac', under: true }, { rings: [(() => { const r = []; for (let i = 0; i <= 16; i++) { const t = -1.25 + 2.5 * i / 16; r.push([ox + Math.cos(t) * 8.8, oz + Math.sin(t) * 8.8]); } return [...r, [26, 60.5], [26, 39.4]]; })()], color: '#bd7256' }, { rings: [rect(6.9, 29, 10.6, 45.4), rect(6.9, 54.6, 10.6, 70.8)].slice(0, 1), color: '#7a5f44', mask: '#00f' }, { rings: [rect(6.9, 54.6, 10.6, 70.8)], color: '#7a5f44', mask: '#00f' }],
    spots: { fairchild: { x: 3.6, y: heightAt(3.6, 49.85), z: 49.85, yaw: -Math.PI / 2 } },
  };
  return mesh;
}
