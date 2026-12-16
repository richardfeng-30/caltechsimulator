// Beckman Mall, once the "Court of Man": a plain lawn between two rows of old olives, on axis with the auditorium.
// Also the Gene Pool in front of the Beckman Institute: jets arch over a double helix laid in the tiles.
export default function build({ THREE, data, heightAt, palette, paint, mergeGeometries, material, water }) {
  const parts = [], solids = [], lamps = [], trees = [], add = (g, c, o) => parts.push(paint(g, c, o)), PI = Math.PI;
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const walk = palette.path, bed = '#6f7a45', stone = '#cfc5b4';

  // clipped hedge: a box whose faces are nudged about, darker toward the ground
  const hedge = (x0, z0, x1, z1, h, c = '#5c7839') => {
    const L = x1 - x0, W = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = Math.min(heightAt(x0, z0), heightAt(x1, z1), heightAt(cx, cz)) - .15, top = Math.max(heightAt(x0, z0), heightAt(x1, z1)) + h - y;
    const g = new THREE.BoxGeometry(L, top, W, Math.max(1, Math.round(L / 1.1)), 2, Math.max(1, Math.round(W / 1.1))).translate(cx, y + top / 2, cz), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.round(p.getX(i) * 20), b = Math.round(p.getZ(i) * 20 + p.getY(i) * 70); p.setXYZ(i, p.getX(i) + (rnd(a, b) - .5) * .16, p.getY(i) + (rnd(b, a) - .5) * .1, p.getZ(i) + (rnd(a + 9, b) - .5) * .16); }
    g.computeVertexNormals(); const q = paint(g, c), pos = q.attributes.position, col = q.attributes.color; for (let i = 0; i < pos.count; i++) { const k = .62 + .5 * (pos.getY(i) - y) / top; col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k); } parts.push(q);
    if (h > .6) solids.push({ rings: [rect(x0, z0, x1, z1)], base: y, top: y + top });
  };
  const bench = (x, z, yaw = 0) => { // backless concrete slab, as beside the mall walks
    const y = heightAt(x, z), b = (w, h, d, u, v, c) => add(new THREE.BoxGeometry(w, h, d).translate(u, v, 0).rotateY(yaw).translate(x, y, z), c); b(2.1, .11, .46, 0, .45, '#c6beb0'); b(.16, .5, .36, -.72, .18, '#a59d8f'); b(.16, .5, .36, .72, .18, '#a59d8f');
    const l = yaw ? [.23, 1.05] : [1.05, .23]; solids.push({ rings: [rect(x - l[0], z - l[1], x + l[0], z + l[1])], base: y - .2, top: y + .5 });
  };
  const post = (x, z, y = heightAt(x, z), lit = true) => { add(box(.26, .95, .26, x, y + .4, z), '#b9ad98'); add(box(.3, .07, .3, x, y + .91, z), '#d3c9b7'); if (lit) { add(box(.2, .12, .275, x, y + .72, z), '#ffe6b5', { glow: 1 }); lamps.push({ x, y: y + .8, z, r: 4.5 }); } };

  // ---- the mall: lawn, olive rows, beds, benches
  const rows = [[-34.1, 1.14], [-65.5, 1.04]];
  for (const [x, s] of rows) for (let i = 0; i < 16; i++) { const z = -111.5 + i * 5.7 + (rnd(i, x) - .5) * 1.2; if (Math.abs(z + 82.7) < 2.4) continue; trees.push({ x: x + (rnd(x, i) - .5) * .7, z, kind: 'olive', s: s * (.94 + rnd(i + 3, x) * .22) }); }
  for (const [z0, z1] of [[-113.5, -87], [-78.5, -25.5]]) for (let z = z0; z < z1 - 2; z += 9) { const e = Math.min(z1, z + 8.6); hedge(-32.5, z, -31.2, e, .72, '#556f38'); hedge(-66.3, z, -65.7, e, .34, '#6c8446'); }
  for (const z of [-103, -71, -56.5, -35.5]) { bench(-35.6, z, PI / 2); bench(-65.15, z + 3.4, PI / 2); }
  for (const [x, z] of [[-35.5, -66.6], [-35.5, -90.6]]) for (const k of [0, .68]) { const y = heightAt(x, z); add(box(.6, 1, .6, x, y + .48, z + k), '#8d8573'); add(box(.64, .1, .64, x, y + 1.02, z + k), '#5d5a50'); add(box(.03, .34, .34, x - .315, y + .62, z + k), k ? '#4d6f86' : '#6b8a4a'); }

  // ---- long pools south of Beckman Laboratories and Baxter: the engine draws the water, this is the stone edge
  for (const a of data.areas) if (a.k === 'water' && !a.name && a.rings[0].length === 8) { const r = a.rings[0]; if (!(r[1] > -20 && r[1] < -10 && r[0] > -105 && r[0] < 5)) continue;
    const X = [r[0], r[2], r[4], r[6]], Z = [r[1], r[3], r[5], r[7]], x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), y = Math.max(...X.map((x, i) => heightAt(x, Z[i]))) + .04; rim(x0, z0, x1, z1, y, .42, .14, stone); }
  function rim(x0, z0, x1, z1, y, w, up, c) { // coping with a dark waterline, deep enough to meet the sloping ground
    const h = 1.7, t = y + up, f = (a, b, d, e) => { add(box(d - a, h, e - b, (a + d) / 2, t - h / 2, (b + e) / 2), c); solids.push({ rings: [rect(a, b, d, e)], base: t - h, top: t }); };
    f(x0 - w, z0 - w, x1 + w, z0 + .04); f(x0 - w, z1 - .04, x1 + w, z1 + w); f(x0 - w, z0 + .04, x0 + .04, z1 - .04); f(x1 - .04, z0 + .04, x1 + w, z1 - .04);
    for (const z of [z0 + .055, z1 - .055]) add(box(x1 - x0, .07, .03, (x0 + x1) / 2, y + .035, z), '#3c5560');
  }

  // ---- Gene Pool
  const gx0 = -126.7, gx1 = -88.6, gz0 = -158.1, gz1 = -151.2, gm = (gz0 + gz1) / 2; let gy = -1e9; for (let x = gx0; x <= gx1; x += 4) for (const z of [gz0, gz1]) gy = Math.max(gy, heightAt(x, z)); gy += .05;
  rim(gx0, gz0, gx1, gz1, gy, .55, .16, '#d5cab7'); rim(gx0 - .5, gz0 - .5, gx1 + .5, gz1 + .5, gy - .16, .42, .12, '#c3b7a2'); // a lower step, which only shows where the ground falls away to the east
  const S = .46, wave = x => { const t = ((x + 112.1) / 12.1 % 1 + 1) % 1; return (Math.abs(t - .5) * 4 - 1) * 2.55; }; // zigzag of the mapped strand: north peak at x = -112
  for (const s of [-1, 1]) for (let i = 0; i < Math.floor((gx1 - gx0 - .6) / S); i++) { const x = gx0 + .5 + i * S, c = Math.round(wave(x) * s / S); for (const k of [-1, 0, 1]) { if (k === 0 && i % 2) continue; const z = gm + (c + k) * S; if (z < gz0 + .3 || z > gz1 - .3) continue; add(new THREE.PlaneGeometry(S * .94, S * .94).rotateX(-PI / 2).translate(x, gy + (s > 0 ? .012 : .02), z), s > 0 ? (k ? '#7b7d4e' : '#8f8f64') : (k ? '#704539' : '#85594b')); } }
  for (let i = 0; i < 12; i++) { // jets from both long sides, each landing on the far strand
    const s = i % 2 ? 1 : -1, x = gx0 + 3.2 + i * 2.85, za = gm + s * 3.3, zb = gm - s * (1.2 + rnd(i) * 1.6), H = 2 + rnd(i, 2) * .7, at = t => new THREE.Vector3(x + t * .5, gy + .08 + 4 * H * t * (1 - t) , za + (zb - za) * t), c = new THREE.CatmullRomCurve3([0, .13, .26, .39, .52, .65, .78].map(at));
    add(new THREE.TubeGeometry(c, 15, .022, 4), '#dbe8ea'); for (const t of [.795, .82, .845, .87, .895, .92, .95, .98]) add(new THREE.OctahedronGeometry(.032 + rnd(i, t) * .026).translate(...at(t).toArray()), '#eef5f6'); add(new THREE.CircleGeometry(.34, 8).rotateX(-PI / 2).translate(x + .5, gy + .03, zb), '#b9d0d2'); add(new THREE.CylinderGeometry(.05, .07, .18, 6).translate(x, gy + .06, za), '#6b5f4c');
  }
  for (let x = -123.5; x < -97; x += 6.4) for (const [a, b, c, d, p] of [[-164.2, -163, -166, -164.5, -162.6], [-146.3, -145.1, -144.8, -143.3, -146.7]]) { hedge(x, a, x + 5.5, b, .62); hedge(x - .2, c, x + 5.7, d, 1.15, '#4f6b33'); post(x - .45, p); }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0).rotateX(-PI / 2).translate((gx0 + gx1) / 2, gy, gm), water);

  // ---- trees: pines by the pool, palms at its east end, broad crowns around the auditorium and the south lawn (from the aerial photo)
  const T = (kind, s, l) => l.forEach(([x, z], i) => trees.push({ x, z, kind, s: s * (.9 + rnd(x, z) * .22) }));
  T('conifer', 1.1, [[-123, -169.5], [-113.5, -168.6], [-104, -169.8], [-122, -140.5], [-112, -141.2], [-102.5, -140.2]]);
  T('palm', .95, [[-92.5, -164.8], [-92.3, -144.6]]);
  T('broad', 1.25, [[-118, -177], [-98, -172], [-80.5, -166.5], [-83, -180], [-70, -199], [-39.5, -198], [-17, -183], [-14, -141.5], [-91, -136], [-84, -123.5], [-27, -117.8], [-13, -121], [-107, -134]]);
  T('oak', 1.1, [[-108, -176], [-85, -172.5], [-62.5, -195], [-28, -191.5], [-9, -170], [-6.5, -147], [-20, -120.5], [-92, -127.5], [-118, -134.5]]); T('oak', .85, [[-62.8, -15], [-39.8, -15.5]]); T('oak', 1.55, [[-28, -7]]); T('broad', .85, [[-39.9, -4.5], [-61.8, -5]]);

  const obj = new THREE.Group(); obj.add(new THREE.Mesh(mergeGeometries(parts), material), pool);
  obj.userData = {
    trees, solids, lamps,
    keep: [rect(-66.8, -131, -30.2, -19.5), rect(-60, -20, -40, 5), rect(-128, -163, -72, -146), rect(-60, -204, -40, -186), rect(-26, -158, -8, -149)],
    paint: [
      { rings: [rect(-66.6, -115, -64.8, -24)], color: bed, mask: '#00f' }, { rings: [rect(-36.2, -114.3, -30.4, -24.6)], color: bed, mask: '#00f' },
      { rings: [rect(-128.5, -167.5, -95, -162.4)], color: '#8a7350', mask: '#00f' }, { rings: [rect(-128.5, -147, -95, -141)], color: '#8a7350', mask: '#00f' },
      { rings: [rect(-128.5, -162.4, -85, -147)], color: '#d3c3a6' }, { rings: [rect(-85.2, -159, -72, -151.2)], color: '#d3c3a6' }, { rings: [rect(-27, -157.4, -17.8, -150)], color: walk },
      { rings: [rect(-61.7, -85.5, -38.8, -79.9)], color: walk }, { rings: [rect(-64.9, -117.5, -61.7, -24)], color: walk }, { rings: [rect(-38.9, -118, -36.2, -24)], color: walk }],
    spots: { mallView: { x: -50, y: heightAt(-50, -58), z: -58, yaw: 0 }, genePool: { x: -84.5, y: heightAt(-84.5, -154.7), z: -154.7, yaw: PI / 2 } },
  };
  return obj;
}
