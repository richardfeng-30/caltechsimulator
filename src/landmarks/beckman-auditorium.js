// Beckman Auditorium (Edward Durell Stone, 1964). 32 diamond columns flow into a flat soffit; the brim is pierced by 64
// half-moon openings; a white cone with a stippled circle pattern sits on top, under a bronze "atom" finial.
// Polar helper P(r, a, y): a = 0 is the south door on the mall axis, +90 degrees is east.
export default function build({ THREE, building, heightAt, palette, paint, mergeGeometries, material, water, body, spray }) {
  const CX = -49.7, CZ = -153.85, N = 32, D = Math.PI * 2 / N, WALL = 17.2, COL = 20.3, CONE = 21.25, RIM = 23.4, TERRACE = 24, BANK = 34;
  const SOF = 8.95, LIP = 9.27, CURB = 9.45, APEX = 16.3, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const white = '#e6e0d3', wallC = '#dfd8c9', line = '#a0947f', bronze = '#4c3d2e', dark = '#23282b', glass = '#39526a', walk = palette.path, lawn = palette.grass, mulch = '#97856a';
  let Y = -1e9; for (let i = 0; i < 48; i++) Y = Math.max(Y, heightAt(CX + TERRACE * sin(i / 48 * 2 * PI), CZ + TERRACE * cos(i / 48 * 2 * PI))); Y += .06; // terrace level
  const P = (r, a, y) => [CX + r * sin(a), Y + y, CZ + r * cos(a)], parts = [], add = (g, c, o) => parts.push(paint(g, c, o));
  const addLit = (g, c, f) => { const q = paint(g, c), p = q.attributes.position, l = q.attributes.aGlow; for (let i = 0; i < p.count; i++) l.setX(i, f(p.getY(i) - Y)); parts.push(q); }; // night light that fades with height
  const solids = [], lamps = [], ringAt = (r, n = 64) => Array.from({ length: n }, (_, i) => [CX + r * sin(i / n * 2 * PI), CZ + r * cos(i / n * 2 * PI)]);

  // A grid of points [rows][cols] as a smooth patch; creases stay where patches meet.
  const patch = rows => {
    const g = new THREE.BufferGeometry(), w = rows[0].length, idx = [];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < w; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(rows.length * w * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const lathe = (pts, n, a0 = 0, a1 = 2 * PI) => patch(pts.map(([r, y]) => Array.from({ length: n + 1 }, (_, i) => P(r, a0 + (a1 - a0) * i / n, y))));
  const box = (w, h, d, x, y, z, yaw = 0) => new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z);
  const at = (g, r, a, y) => { const p = P(r, a, y); return g.rotateY(a).translate(...p); };            // local +z faces outward
  const cone = r => CURB + (APEX - CURB) * (1 - r / CONE);

  // ---- roof: cone, curb, pierced brim, soffit
  add(lathe([[CONE, CURB], [CONE * .5, cone(CONE * .5)], [.12, APEX]], 64), '#e3ddd1');
  add(lathe([[CONE, LIP - .02], [CONE, CURB]], 64), '#c3b9a8');
  add(lathe([[16.6, SOF], [CONE + .06, SOF]], 64), white, { glow: .34 });
  const H0 = RIM - .5, HR = .9, hw = D / 4, A = [0, 1, 2, 3, 4, 5].map(i => i * PI / 5), face = [], inner = [], edge = [];
  for (let k = 0; k < 2 * N; k++) {
    const c = k * D / 2, arc = A.map(a => [H0 - HR * sin(a), c + HR * cos(a) / H0]), side = [[H0, 1], [CONE, 1], [CONE, .33], [CONE, -.33], [CONE, -1], [H0, -1]].map(([r, s]) => [r, c + s * hw]);
    const t = [-hw, -HR / H0, HR / H0, hw].map(a => c + a);
    for (const y of [LIP, SOF]) face.push([patch([arc.map(q => P(...q, y)), side.map(q => P(...q, y))]), y], [patch([t.map(a => P(H0, a, y)), t.map(a => P(RIM, a, y))]), y]);
    inner.push(patch([arc.map(q => P(...q, SOF)), arc.map(q => P(...q, LIP))]), patch([[t[1], t[2]].map(a => P(H0, a, SOF)), [t[1], t[2]].map(a => P(H0, a, LIP))]));
  }
  edge.push(lathe([[RIM, SOF], [RIM, LIP]], 128));
  for (const [g, y] of face) add(g, white, { glow: y === SOF ? .34 : 0 });
  for (const g of inner) add(g, '#eee8db', { glow: .12 });
  for (const g of edge) add(g, '#e0dacd');
  // stippled circles that shrink toward the apex, 32 to a ring and staggered, like the gravel pattern on the real roof
  { const q = []; let r = 18.9;
    for (let k = 0; k < 6; k++, r *= .825) { const R0 = r * D / 2 * .96, n = [9, 9, 8, 7, 6, 5][k], w = .05;
      for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const c = (i + (k % 2) / 2) * D, a0 = j / n * 2 * PI, a1 = a0 + 3.7 / n, pt = (a, s) => { const rr = r + (R0 + s) * sin(a); return P(rr, c + (R0 + s) * cos(a) / rr, cone(rr) + .035); }; q.push(patch([[pt(a0, -w), pt(a0, w)], [pt(a1, -w), pt(a1, w)]])); } }
    for (const g of q) add(g, '#a89c86'); }

  // ---- columns: a diamond shaft that opens into a four-pointed star, so the bays read as arches
  const up = y => .3 * Math.max(0, (y - 3.5) / (SOF - 3.5)) ** 2.2, TL = COL * D / 2, RL = 1.68, SPR = SOF - 1.95, lv = [[0, .2, .2, 1], [SPR, .275, .275, 1]];
  const cap = [0, .5, .76, .93, 1].map(s => { const f = 1 - Math.sqrt(1 - s * s); return [SPR + 1.95 * s, .275 + (TL - .275) * f, .275 + (RL - .275) * f, 1 - .435 * Math.min(1, s * 1.25)]; });
  for (let k = 0; k < N; k++) {
    const a = (k + .5) * D, s = sin(a), c = cos(a), O = P(COL, a, 0), pt = (u, v, y) => [O[0] + c * u + s * v, Y + y, O[2] - s * u + c * v];
    for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      addLit(patch(lv.map(([y, l, m]) => [pt(su * l, 0, y), pt(0, sv * m, y)])), white, up);
      addLit(patch(cap.map(([y, l, m, p]) => [0, 1, 2, 3, 4].map(i => { const f = i * PI / 8, e = 2 / p; return pt(su * l * Math.max(0, cos(f)) ** e, sv * m * sin(f) ** e, y); }))), white, up);
    }
    solids.push({ rings: [[[.26, 0], [0, .26], [-.26, 0], [0, -.26]].map(([u, v]) => { const p = pt(u, v, 0); return [p[0], p[2]]; })], base: Y - 1, top: Y + SOF });
  }

  // ---- drum wall with its scored diamond lattice; the south bay is the glazed lobby
  const seg = 2 * PI / 96, door = 1.5 * seg;
  const lit = y => .26 * Math.max(0, (y - 1.5) / (SOF - 1.5)) ** 1.8; addLit(lathe([[WALL, -1], [WALL, 3], [WALL, 6], [WALL, SOF]], 93, door, 2 * PI - door), wallC, lit);
  const rh = SOF / 3, lw = .024, len = Math.hypot(rh, 2 * seg * WALL), nu = rh / len * lw / WALL, nv = 2 * seg * WALL / len * lw;
  for (const dir of [1, -1]) for (let j = 0; j < 96; j++) for (let i = 0; i < 3; i++) { // each line climbs the wall in three chords and stops at the door
    const a = (j + dir * 2 * i) * seg, m = Math.atan2(sin(a + dir * seg), cos(a + dir * seg)), lo = m - seg, hi = m + seg, cut = hi <= -door + .001 || lo >= door - .001 ? [[lo, hi]] : [[lo, -door], [door, hi]];
    for (const [p, q] of cut) { if (q - p < .004) continue; const pt = (b, s) => P(WALL + .055, b + s * nu, (i + (dir > 0 ? b - lo : hi - b) / (2 * seg)) * rh - s * dir * nv); add(patch([[pt(p, -1), pt(p, 1)], [pt(q, -1), pt(q, 1)]]), line); }
  }
  { const g = 16.75, w = WALL * sin(door), z = r => r * cos(door), bar = (bw, bh, x, y, d = .12) => add(box(bw, bh, d, CX + x, Y + y, CZ + z(g) + .04), dark);
    for (const s of [-1, 1]) { add(box(.12, SOF, z(WALL) - z(g) + .04, CX + s * (w - .05), Y + SOF / 2, CZ + (z(WALL) + z(g)) / 2), dark); add(box(w - .1, 5.55, .04, CX + s * w / 2, Y + 2.775, CZ + z(g)), glass, { glow: .95 }); add(box(w - .1, SOF - 5.55, .04, CX + s * w / 2, Y + (SOF + 5.55) / 2, CZ + z(g)), '#2a3947', { glow: .42 }); }
    bar(.1, SOF, 0, SOF / 2); for (const y of [2.35, 5.6]) bar(2 * w, .1, 0, y); add(box(2 * w, .24, z(WALL) - z(g), CX, Y + SOF - .12, CZ + (z(WALL) + z(g)) / 2 - .02), dark); bar(2 * w, .14, 0, .07);
    for (const x of [-w / 2, w / 2]) bar(.07, 2.3, x, 1.17); for (const x of [-.14, .14]) add(box(.04, .8, .1, CX + x, Y + 1.1, CZ + z(g) + .14), '#9c8a63');
    add(box(2 * w, .5, z(WALL) - z(g) + .2, CX, Y - .22, CZ + (z(WALL) + z(g)) / 2), '#4a4843'); }
  for (const s of [-1, 1]) { // flush service doors and the event banners that usually hang two bays from the entrance
    const a = s * 4 * D; add(at(box(1.1, 2.3, .05, 0, 1.15, 0), WALL + .03, a, 0), '#ded6c6'); for (const [w, h, x, y] of [[.04, 2.34, -.57, 1.17], [.04, 2.34, .57, 1.17], [1.18, .04, 0, 2.34]]) add(at(box(w, h, .08, x, y, 0), WALL + .03, a, 0), '#8c8475');
    const b = s * 2 * D - s * .02, col = s < 0 ? '#b4523a' : '#41698f', r = WALL + .12; addLit(lathe([[r, 2.5], [r, 7.3]], 3, b - .075, b + .075), col, y => lit(y) * .35); add(lathe([[r + .03, 5.6], [r + .03, 6.5]], 3, b - .075, b + .075), s < 0 ? '#d99a4c' : '#86abc0'); add(lathe([[r + .03, 2.5], [r + .03, 2.75]], 3, b - .075, b + .075), '#f4ead6');
  }

  // ---- bronze lanterns "designed to suggest atoms", one in every other bay, and the matching finial
  const ball = (r, d, x, y, z) => { const g = new THREE.OctahedronGeometry(r, d), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r); return g.translate(x, y, z); };
  const atom = (r, a, y, s, d, o) => { for (const [u, v, w] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) add(at(ball(.19 * s, d, u * .27 * s, v * .27 * s, w * .27 * s), r, a, y), bronze, o); };
  for (let k = -7; k <= 8; k++) { const a = (2 * k - 1) * D; atom(19.05, a, 3.05, 1, 1, { glow: .62 }); add(at(box(.03, SOF - 3.5, .03, 0, (SOF + 3.5) / 2, 0), 19.05, a, 0), '#8a8172'); const p = P(19.4, a, 0); lamps.push({ x: p[0], y: Y + 3, z: p[2] }); }
  lamps.push({ x: CX, y: Y + 3, z: CZ + 19 });
  add(new THREE.CylinderGeometry(.05, .09, 2.9, 6).translate(CX, Y + APEX + 1.35, CZ), bronze); for (const y of [.95, 2.05]) atom(0, 0, APEX + y, 1.12, 2);
  for (const [u, v] of [[.12, 0], [-.12, 0], [0, .12]]) add(box(.025, .5, .025, CX + u, Y + APEX + 2.9, CZ + v), bronze);

  // ---- terrace: exposed aggregate crossed by a diamond lattice of white bands
  add(lathe([[WALL - .2, 0], [TERRACE, 0]], 64), '#b5aa96'); add(lathe([[TERRACE, -1.2], [TERRACE, 0]], 64), '#d6cebe');
  const band = '#ddd5c5', b1 = .025; for (const [a, b] of [[TERRACE - .32, TERRACE], [COL - .16, COL + .16], [WALL + .02, WALL + .3]]) add(lathe([[a, b1], [b, b1]], 64), band);
  for (let k = 0; k < N; k++) for (const s of [-1, 1]) for (const [r0, r1] of [[COL + .16, TERRACE - .32], [COL - .16, WALL + .3]]) { const a = (k + .5) * D, b = a + s * D / 2, w = .13; add(patch([[P(r0, a - w / r0, b1), P(r0, a + w / r0, b1)], [P(r1, b - w / r1, b1), P(r1, b + w / r1, b1)]]), band); }

  // ---- the grass bank: level with the terrace, then a short slope down to the ring walk
  const smooth = t => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t);
  const bank = (x, z) => { const r = Math.hypot(x - CX, z - CZ), t = heightAt(x, z), top = Math.max(Y - .03 - .012 * (r - TERRACE), t + .03); return top + (t - .06 - top) * smooth((r - 31) / (BANK - 31)); };
  for (const [d0, d1, c] of [[-82.5, 82.5, lawn], [82.5, 97.5, walk], [97.5, 176.25, mulch], [176.25, 183.75, walk], [183.75, 262.5, mulch], [262.5, 277.5, walk]]) { const n = Math.round((d1 - d0) / 3.75);
    add(patch([24, 31, 32, 33, 34].map(r => Array.from({ length: n + 1 }, (_, i) => { const p = P(r, (d0 + i * 3.75) * PI / 180, 0); p[1] = bank(p[0], p[2]); return p; }))), c); }
  solids.push({ rings: [ringAt(BANK), ringAt(TERRACE)], base: 1e3, top: Y, roofAt: bank }); // a base overhead: walkable, never a wall
  solids.push({ rings: [ringAt(TERRACE)], base: Y - 3, top: Y });

  // ---- south walk and steps, with black pipe rails
  const z0 = -122.6, rect = (x0, a, x1, b) => [[x0, a], [x1, a], [x1, b], [x0, b]], foot = heightAt(CX, -120), n = Math.max(4, Math.round((Y - foot) / .155)), rise = (Y - foot) / n, go = 2.5 / n, SW = 3.7;
  add(box(SW * 2, 1.6, z0 + 131, CX, Y + .03 - .8, (z0 - 131) / 2), '#c9bda8'); solids.push({ rings: [rect(CX - SW, -131, CX + SW, z0)], base: Y - 3, top: Y + .03 });
  for (let i = 1; i < n; i++) { const top = Y - i * rise, a = z0 + (i - 1) * go; add(box(SW * 2, 1.3, go, CX, top - .65, a + go / 2), i % 2 ? '#8f897f' : '#a09a8f'); solids.push({ rings: [rect(CX - SW, a, CX + SW, a + go)], base: top - 2, top }); }
  for (const s of [-1, 1]) { add(box(.3, 1.5, 2.9, CX + s * (SW + .15), Y - .78, z0 + 1.2), '#cfc6b5'); }
  const pipe = (a, b, r = .035) => { const A0 = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A0), L = d.length(); add(new THREE.CylinderGeometry(r, r, L, 5, 1, true).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), '#2b2a28'); };
  for (const x of [-SW + .12, -1.2, 1.2, SW - .12]) { const X = CX + x, a = [X, Y + .95, z0 - .25], b = [X, foot + .95, z0 + 2.45]; pipe(a, b); pipe([X, Y, z0 - .25], a); pipe([X, foot - .1, z0 + 2.45], b); pipe([X, Y + .5, z0 - .25], [X, foot + .5, z0 + 2.45], .02); }

  // ---- four round white basins at the diagonals, thin as plates, each with a bronze nozzle; low white walls cup them
  const wet = [], jets = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const x = CX + sx * 20.4, z = CZ + sz * 20.2, y = bank(x, z), prof = [[1.5, -.3], [1.7, .2], [3.3, .42], [3.62, .5], [3.62, .62], [3.4, .62], [.25, .5]], n = 18;
    add(patch(prof.slice(0, 3).map(([r, h]) => Array.from({ length: n + 1 }, (_, i) => [x + r * sin(i / n * 2 * PI), y + h, z + r * cos(i / n * 2 * PI)]))), '#cfc7b8');
    for (let k = 2; k + 1 < prof.length; k++) add(patch(prof.slice(k, k + 2).map(([r, h]) => Array.from({ length: n + 1 }, (_, i) => [x + r * sin(i / n * 2 * PI), y + h, z + r * cos(i / n * 2 * PI)]))), k < 5 ? '#e8e2d6' : '#d9d5cb');
    add(new THREE.CylinderGeometry(.12, .25, .28, 8).translate(x, y + .62, z), bronze); const round = (n, r, f) => Array.from({ length: n }, (_, i) => f(cos(i / n * 2 * PI), sin(i / n * 2 * PI), r));
    wet.push(body({ shapes: [round(28, 2.62, (c, s, r) => [x + c * r, z + s * r])], rocks: [[x, z, .2]], drops: round(8, .78, (c, s, r) => [x + c * r, z + s * r, .5]), cell: .14, foam: .7, y: y + .59 })(new THREE.CircleGeometry(2.68, 28).rotateX(-PI / 2).translate(x, y + .59, z)));
    for (const j of [...round(8, 1.02, (c, s, r) => ({ v: [c * r, 3.6, s * r], w: .018, n: 7, j: .1, splash: 5 })), ...round(3, .12, (c, s, r) => ({ v: [c * r, 4.7, s * r], w: .03, brk: .35, n: 12, j: .22, size: .02, splash: 4, mist: 1 }))]) jets.push({ p: [x, y + .77, z], y: y + .59, ...j });
    solids.push({ rings: [Array.from({ length: 20 }, (_, i) => [x + 3.6 * sin(i / 20 * 2 * PI), z + 3.6 * cos(i / 20 * 2 * PI)])], base: y - 1, top: y + .62 });
    const W = sx * sz < 0 && sz > 0 ? [[-32, 2.3], [-29.6, 11], [-28.2, 15.6], [-26.4, 22.6], [-18.9, 23.9]] : [[-26.4, 15.6], [-26.2, 23], [-18.9, 23.9]]; // the long south-west wall is the mapped one, the rest mirror its corner
    for (let i = 0; i + 1 < W.length; i++) { const f = p => [CX - p[0] * sx, CZ + p[1] * sz], a = f(W[i]), b = f(W[i + 1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), top = Math.max(bank(...a), bank(...b)) + .42, u = [-(b[1] - a[1]) / L * .19, (b[0] - a[0]) / L * .19];
      add(box(L + .3, 1.5, .38, (a[0] + b[0]) / 2, top - .75, (a[1] + b[1]) / 2, yaw), '#e4decf'); solids.push({ rings: [[[a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]], [b[0] - u[0], b[1] - u[1]], [a[0] - u[0], a[1] - u[1]]]], base: top - 2, top }); }
  }

  // ---- collision: only the drum is solid; the roof rings carry a player who lands on them and let one walk below
  const roof = (x, z) => { const r = Math.hypot(x - CX, z - CZ); return Y + (r > CONE ? LIP : cone(r)); };
  Object.assign(building, { rings: [ringAt(WALL, 48)], box: [CX - WALL, CZ - WALL, CX + WALL, CZ + WALL], base: Y, top: roof(CX + WALL - .01, CZ), h: SOF, pitch: 0, roofAt: roof });
  for (const [a, b] of [[CONE, RIM], [19.9, CONE], [18.55, 19.9], [WALL, 18.55]]) solids.push({ rings: [ringAt(b), ringAt(a)], base: Y + SOF - .05, top: roof(CX + b - .001, CZ) + .15, roofAt: roof }); // top sits near the outer lip so nobody is pushed off the slope

  const obj = new THREE.Group(); obj.add(new THREE.Mesh(mergeGeometries(parts), material), new THREE.Mesh(mergeGeometries(wet), water), spray(jets));
  const ribbon = (pts, w) => { const l = [], r = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (p[2] ?? w) / 2, n = [-(b[1] - a[1]) / L * k, (b[0] - a[0]) / L * k]; l.push([p[0] + n[0], p[1] + n[1]]); r.unshift([p[0] - n[0], p[1] - n[1]]); }); return [...l, ...r]; };
  const arc = (r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [CX + r * sin(a0 + (a1 - a0) * i / n), CZ + r * cos(a0 + (a1 - a0) * i / n)]);
  const north = [...arc(BANK + 3, PI * .565, PI * 1.435, 30), ...arc(30, PI * 1.435, PI * .565, 30)];
  obj.userData = { solids, lamps, keep: [ringAt(37, 32)],
    paint: [{ rings: [ringAt(BANK - .5)], color: lawn, mask: '#00f' }, { rings: [north], color: mulch, mask: '#00f' }, { rings: [ribbon([[-49, -203], [-49.6, -186]], 3.6)], color: walk },
      { rings: [ribbon([[-85.5, -148.3, 3.4], [-84.2, -142.6, 3.4], [-81.1, -135.4, 3.6], [-77.2, -129.4, 4.2], ...arc(36.2, -.78, .78), [-22.4, -129.3, 3.4]], 4.8)], color: walk }],
    spots: { beckmanDoor: { x: CX, y: Y, z: CZ + 21.8, yaw: 0 } } };
  return obj;
}
