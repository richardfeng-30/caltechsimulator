// trees.js: instanced trees built from a trunk, limbs and leaf-cluster cards, in two levels of detail, plus grass tufts
// around the player. Trees come from OSM points, from landmarks (userData.trees), along streets, and as loose groves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, CHUNKS, SWAY, palette } from './look.js';
import { toPts, inside, rng, hash } from './geom.js';

export const KINDS = ['broad', 'oak', 'olive', 'palm', 'conifer', 'jacaranda'];

function leafTexture() { // one sheet, four tiles: broad leaves, slim olive leaves, needles, palm fan
  const S = 256, c = Object.assign(document.createElement('canvas'), { width: S * 2, height: S * 2 }), x = c.getContext('2d'), r = rng(5);
  const leaf = (cx, cy, L, w, a, v) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, -w, L, 0); x.quadraticCurveTo(L * .5, w, 0, 0); x.fill(); x.restore(); };
  const sheet = (ox, oy, n, L, w) => { x.save(); x.beginPath(); x.rect(ox + 2, oy + 2, S - 4, S - 4); x.clip(); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * S * .34, k = .6 + r() * .6; leaf(ox + S / 2 + Math.cos(a) * d, oy + S / 2 + Math.sin(a) * d, L * k, w * k, a + (r() - .5) * 1.6, 150 + i / n * 70 + r() * 35 | 0); } x.restore(); };
  sheet(0, 0, 74, 52, 17); sheet(S, 0, 100, 50, 6.5); sheet(0, S, 210, 46, 2.4);
  x.save(); x.translate(S * 1.5, S * 1.96); for (let i = 0; i < 25; i++) { const a = -Math.PI / 2 + (i - 12) * 0.115, v = 170 + (i % 3) * 30; leaf(0, 0, S * .9 * (1 - Math.abs(i - 12) * .012), 9, a, v); } x.restore();
  // colour the transparent texels too, or mips darken the leaf edges
  const im = x.getImageData(0, 0, S * 2, S * 2), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 128) d[i] = d[i + 1] = d[i + 2] = 195; 
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S * 2, S * 2); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.flipY = false; t.needsUpdate = true; return t;
}

// ---- prototypes. Attributes: position, normal, uv, color, aK = (tint amount, sway, card 1 / bark 0)
const tmp = new THREE.Vector3();
function finish(geo, color, tint, swayTop, card) {
  if (geo.index) geo = geo.toNonIndexed(); const n = geo.attributes.position.count, c = new Float32Array(n * 3), k = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c.set(color, i * 3); k.set([tint, swayTop, card], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('aK', new THREE.BufferAttribute(k, 3)); return geo;
}
const bark = new THREE.Color(palette.trunk).toArray();
function limb(a, b, r0, r1, seg = 5) {
  const d = tmp.copy(b).sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true).translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); return finish(g, bark, 0, 0, 0);
}
function cards(r, blobs, n, size, tile, centre, sway) {
  const pos = [], nor = [], uv = [], col = [], ak = [], q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), nn = new THREE.Vector3(), o = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const tot = blobs.reduce((s, b) => s + b[3] * b[3], 0), v = new THREE.Vector3();
  for (const [bx, by, bz, br, fl = .8] of blobs) for (let i = 0, m = Math.max(3, Math.round(n * br * br / tot)); i < m; i++) {
    const y = 1 - 2 * (i + .5) / m, a = i * 2.39996 + r(), s = Math.sqrt(1 - y * y), k = br * (.72 + .3 * r()); nn.set(Math.cos(a) * s, y, Math.sin(a) * s); p.set(bx + nn.x * k, by + nn.y * k * fl, bz + nn.z * k);
    e.set((r() - .5) * 2.2, r() * 6.28, (r() - .5) * 2.2); q.setFromEuler(e); const z = size * (.75 + .5 * r());
    const N = v.copy(p).sub(centre).normalize().lerp(nn, .45).normalize(), dark = .62 + .42 * THREE.MathUtils.clamp((p.y - centre.y) / 3.2 + .5, 0, 1) - (1 - k / br) * .3;
    for (const [u, w] of o) { tmp.set(u * z, w * z, 0).applyQuaternion(q); pos.push(p.x + tmp.x, p.y + tmp.y, p.z + tmp.z); nor.push(N.x, N.y, N.z); uv.push((tile % 2 + .5 + u * .49) / 2, ((tile >> 1) + .5 + w * .49) / 2); col.push(dark, dark, dark); ak.push(1, sway, 1); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['aK', ak, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g;
}
const P = (x, y, z) => new THREE.Vector3(x, y, z);
function crownTree(seed, { h, r: R, trunk, blobs: nb, n, size, tile, flat = .7, lean = .12, fork = .55 }, lod) {
  const r = rng(seed), parts = [], c = P(0, h, 0), blobs = [[0, h + R * .22, 0, R * .74, flat]], top = P((r() - .5) * lean * 2, h * fork, (r() - .5) * lean * 2);
  parts.push(limb(P(0, -.4, 0), top, trunk * 1.25, trunk * .85, lod ? 4 : 7));
  for (let i = 0; i < nb; i++) { const a = i / nb * 6.28 + r() * .7, d = R * (.5 + .2 * r()), b = P(Math.cos(a) * d, h + (r() - .55) * R * .5, Math.sin(a) * d), br = R * (.42 + .16 * r()); blobs.push([b.x, b.y, b.z, br, flat]); if (!lod || i % 2) parts.push(limb(top, b, trunk * .6, trunk * .16, lod ? 3 : 5)); }
  parts.push(cards(r, blobs, lod ? n * .26 : n, lod ? size * 1.75 : size, tile, c, .5)); return mergeGeometries(parts);
}
function palm(lod) { // Mexican fan palm: the tall skinny street palm of Pasadena
  const r = rng(9), H = 15, parts = [limb(P(0, -.4, 0), P(.25, H * .5, 0), .30, .2, lod ? 4 : 7), limb(P(.25, H * .5, 0), P(.1, H, 0), .2, .16, lod ? 4 : 7)], skirt = finish(new THREE.ConeGeometry(.75, 2.2, 7, 1, true).rotateX(Math.PI).translate(.1, H - 1.2, 0), [.36, .26, .15], 0, 0, 0);
  parts.push(skirt); const n = lod ? 12 : 34, pos = [], nor = [], uv = [], col = [], ak = [], q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  for (let i = 0; i < n; i++) { const pitch = 1.35 - 2.3 * Math.sqrt(i / n), s = (lod ? 1.9 : 1.35) * (.9 + r() * .25), reach = 1.0; e.set(pitch, i * 2.39996, 0); q.setFromEuler(e);
    for (const [u, w] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const v = P(u * s * .9, (Math.abs(u) * -.25), -(reach + w * s * 1.5)).applyQuaternion(q); pos.push(v.x + .1, v.y + H + .2, v.z); const N = P(v.x, v.y + 1.1, v.z).normalize(); nor.push(N.x, N.y, N.z); uv.push((1.5 + u * .49) / 2, (1.98 - w * .96) / 2); const d = .6 + .35 * (pitch + 1) / 2.3; col.push(d, d, d); ak.push(1, .7, 1); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['aK', ak, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return mergeGeometries([...parts, g].map(x => x));
}
function conifer(lod) {
  const r = rng(13), parts = [limb(P(0, -.4, 0), P(0, 11, 0), .34, .06, lod ? 4 : 6)], blobs = []; for (let i = 0; i < 9; i++) { const t = i / 8, R = 2.7 * (1 - t) + .5; for (let k = 0; k < (i < 6 ? 3 : 1); k++) { const a = k * 2.09 + i; blobs.push([Math.cos(a) * R * .55 * (i < 6 ? 1 : 0), 2.6 + t * 9, Math.sin(a) * R * .55 * (i < 6 ? 1 : 0), R * .62, .5]); } }
  parts.push(cards(r, blobs, lod ? 70 : 300, lod ? 1.35 : .85, 2, P(0, 5, 0), .35)); return mergeGeometries(parts);
}
const SPEC = {
  broad: { h: 5.6, r: 3.3, trunk: .24, blobs: 6, n: 300, size: .78, tile: 0 },
  oak: { h: 5.4, r: 4.9, trunk: .42, blobs: 8, n: 420, size: .85, tile: 0, flat: .62, lean: .5, fork: .42 },
  olive: { h: 3.9, r: 2.7, trunk: .26, blobs: 6, n: 300, size: .62, tile: 1, flat: .72, lean: .55, fork: .4 },
  jacaranda: { h: 6, r: 3.7, trunk: .24, blobs: 7, n: 300, size: .78, tile: 0, flat: .6, lean: .4, fork: .45 },
};
const TOP = { broad: 9, oak: 9, olive: 6.5, palm: 17, conifer: 12.5, jacaranda: 9 };

const VERT = /* glsl */`${SWAY}
  attribute vec3 aK; varying vec3 vCol, vN, vWorld; varying vec2 vUv; varying float vCard;
  void main() { vUv = uv; vCard = aK.z; vCol = mix(color, color * instanceColor, aK.x);
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); float y = position.y; w.xyz = sway(w.xyz, aK.y * 0.35 + y * y * 0.0035);
    vWorld = w.xyz; vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

export function buildTrees(data, heightAt, buildings, ground, planted, phone) {
  const r = rng(42), pts = [], taken = new Map(), key = (x, z) => `${Math.round(x / 4)},${Math.round(z / 4)}`;
  const inB = (x, z) => buildings.grid.at(x, z).some(b => inside(b.rings, x, z)), clear = (x, z, d) => ![[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) => inB(x + a, z + b));
  const keep = (planted.keep || []).map(q => typeof q[0][0] === 'number' ? [q] : q), off = (x, z) => keep.some(q => inside(q, x, z)); // a ring, or a list of rings
  const put = (x, z, k, s, force) => { const K = key(x, z); if (!force && (taken.has(K) || off(x, z))) return; taken.set(K, 1); pts.push({ x, z, k, s: s ?? .75 + r() * .5, y: heightAt(x, z) - .1, a: r() * 6.28, c: 0 }); };
  for (const t of planted.trees) put(t.x, t.z, t.kind || 'broad', t.s, true);
  for (let i = 0; i < data.trees.length; i += 2) { const x = data.trees[i], z = data.trees[i + 1]; if (!inB(x, z)) put(x, z, r() < .5 ? 'oak' : 'broad'); }
  const lim = Math.min(Math.abs(data.terrain.x0), 715);
  for (const p of data.paths) { // street trees: palms on the bigger roads, oaks and camphors on the quiet ones
    const q = toPts(p.p); if (p.k === 'path' ? p.w < 2 : p.w < 6) continue; const road = p.k === 'road', seed = hash(p.p[0] + ',' + p.p[1]); let c = 4 + seed * 8, side = 1;
    for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      for (; c < L; c += road ? 7.5 : 11) { side = -side; const o = side * (p.w / 2 + (road ? 2.6 : 2.3)) , x = a[0] + ux * c - uz * o, z = a[1] + uz * c + ux * o; if (Math.abs(x) > lim || Math.abs(z) > lim || r() < (road ? .25 : .5) || !clear(x, z, 2.6) || (!road && ground.blocked(x, z))) continue;
        put(x, z, road ? (seed < .3 ? 'palm' : seed < .75 ? 'oak' : seed < .85 ? 'jacaranda' : 'broad') : r() < .45 ? 'broad' : r() < .5 ? 'oak' : r() < .5 ? 'olive' : 'jacaranda'); } c -= L; }
  }
  const step = phone ? 17 : 13; // loose groves on open ground, yards included
  for (let x = -lim; x < lim; x += step) for (let z = -lim; z < lim; z += step) { const a = x + r() * step, b = z + r() * step, g = ground.grassAt(a, b); if (ground.blocked(a, b) || r() > (g > .5 ? .34 : .5) || !clear(a, b, 2.4)) continue; put(a, b, r() < .4 ? 'broad' : r() < .55 ? 'oak' : r() < .3 ? 'conifer' : r() < .3 ? 'jacaranda' : r() < .25 ? 'palm' : 'olive'); }

  const tex = leafTexture(), uni = { ...U, uLeaf: { value: tex } };
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: uni, vertexShader: VERT,
    fragmentShader: /* glsl */`${CHUNKS} uniform sampler2D uLeaf; varying vec3 vCol, vN, vWorld; varying vec2 vUv; varying float vCard;
      void main() { vec3 a = vCol, n = normalize(vN); vec3 v = normalize(cameraPosition - vWorld);
        if (vCard > 0.5) { vec4 t = texture2D(uLeaf, vUv); float d = length(vWorld - cameraPosition); if (t.a < mix(0.45, 0.22, smoothstep(30.0, 160.0, d))) discard; a *= t.rgb * 1.22;
          float sh = shadowAt(vWorld, n), back = pow(max(dot(-v, uSunDir), 0.0), 3.0);
          vec3 c = lit(a, n, mix(sh, 1.0, 0.12), vWorld, 0.35); c += a * vec3(1.1, 1.15, 0.55) * uSunTint * (0.08 + 0.5 * back) * mix(sh, 1.0, 0.25); // light through the leaves
          gl_FragColor = vec4(fog(c, vWorld), 1.0); }
        else { a *= 0.75 + 0.5 * fbm(vec2(atan(n.x, n.z) * 4.0, vWorld.y * 1.6)); gl_FragColor = vec4(fog(lit(a, n, vWorld), vWorld), 1.0); } }` });
  const depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: uni, vertexShader: VERT,
    fragmentShader: `uniform sampler2D uLeaf; varying vec2 vUv; varying float vCard; varying vec3 vCol, vN, vWorld; void main() { if (vCard > 0.5 && texture2D(uLeaf, vUv).a < 0.4) discard; gl_FragColor = vec4(1.0); }` });

  const group = new THREE.Group(), sets = {}, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = P(0, 1, 0), s3 = P(1, 1, 1), hue = new THREE.Color();
  for (const k of KINDS) {
    const list = pts.filter(p => p.k === k); if (!list.length) continue;
    const geo = [0, 1].map(l => k === 'palm' ? palm(l) : k === 'conifer' ? conifer(l) : crownTree(KINDS.indexOf(k) * 31 + 7, SPEC[k], l));
    const base = new THREE.Color(palette[k]);
    for (const p of list) { q.setFromAxisAngle(up, p.a); p.m = m4.compose(P(p.x, p.y, p.z), q, s3.set(p.s, p.s * (.92 + r() * .2), p.s)).clone(); hue.copy(base).offsetHSL((r() - .5) * .05, (r() - .5) * .12, (r() - .5) * .07); p.c = hue.clone(); }
    sets[k] = geo.map((g, l) => { const im = new THREE.InstancedMesh(g, mat, list.length); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3); im.frustumCulled = false; im.userData.depth = depth; im.layers.enable(1); im.name = `trees:${k}:${l}`; group.add(im); return im; }); sets[k].list = list;
  }
  // Trees behind the camera only matter for their shadows, so far ones back there are dropped.
  const last = P(1e9, 0, 0), dir = P(0, 0, -1), ld = P(0, 0, 0); const near = phone ? 45 : 80, far = phone ? 420 : 900; let detail = 1;
  function update(cam, force) {
    cam.getWorldDirection(dir); if (!force && cam.position.distanceToSquared(last) < 36 && dir.dot(ld) > .97) return; last.copy(cam.position); ld.copy(dir);
    const cx = cam.position.x, cz = cam.position.z, cos = Math.cos(THREE.MathUtils.degToRad(cam.fov * Math.max(1, cam.aspect) * .5 + 24)), nd = near * detail, fd = far * detail;
    for (const k in sets) { const [A, B] = sets[k]; let a = 0, b = 0;
      for (const p of sets[k].list) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz, (cam.position.y - p.y) * .7); if (d > fd || d > 60 && (dx * dir.x + dz * dir.z) < cos * d * Math.hypot(dir.x, dir.z) - 14 && Math.abs(dir.y) < .6) continue; const im = d < nd ? A : B, i = d < nd ? a++ : b++; p.m.toArray(im.instanceMatrix.array, i * 16); p.c.toArray(im.instanceColor.array, i * 3); }
      for (const [im, n] of [[A, a], [B, b]]) { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; } } }
  }
  return { group, update, pts, top: TOP, setDetail(v) { detail = v; last.x = 1e9; }, stats: { trees: pts.length } };
}

// Grass tufts in a moving window around the camera. Placement is a pure function of the cell, so nothing swims.
export function buildGrass(heightAt, ground, phone) {
  const R = phone ? 15 : 25, step = phone ? .55 : .33, N = Math.ceil(2 * R / step), max = N * N, blades = [], r = rng(3);
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, b = r() * 6.28, d = r() * .2, h = .07 + r() * .10, w = .010 + r() * .009, x = Math.cos(a) * d, z = Math.sin(a) * d, lx = Math.cos(b) * h * .5, lz = Math.sin(b) * h * .5, px = -Math.sin(b) * w, pz = Math.cos(b) * w; blades.push([x - px, 0, z - pz], [x + px, 0, z + pz], [x + lx, h, z + lz]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(blades.flat(), 3));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uMap: { value: ground.core.texture }, uCore: { value: new THREE.Vector4(ground.core.x0, ground.core.z0, ground.core.W, ground.core.D) }, uEye: { value: new THREE.Vector3() }, uR: { value: R } },
    vertexShader: /* glsl */`${SWAY} uniform float uR; uniform vec3 uEye; varying vec3 vWorld; varying float vT;
      void main() { vec4 w = instanceMatrix * vec4(position, 1.0); float d = distance(w.xz, uEye.xz), k = 1.0 - smoothstep(uR * 0.62, uR * 0.98, d); float base = instanceMatrix[3].y; vT = (w.y - base) / 0.2; w.y = base + (w.y - base) * k; w.xyz = sway(w.xyz, vT * 0.22); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`${CHUNKS} uniform sampler2D uMap; uniform vec4 uCore; varying vec3 vWorld; varying float vT;
      void main() { vec2 w = vWorld.xz, cv = (w - uCore.xy) / uCore.zw; vec3 a = texture2D(uMap, vec2(cv.x, 1.0 - cv.y)).rgb; float big = fbm(w * 0.06); a *= 1.0 + (big - 0.5) * 0.46; a = mix(a, a * vec3(1.12, 1.02, 0.80), smoothstep(0.52, 0.75, fbm(w * 0.11 + 30.0)) * 0.55);
        a *= mix(0.92, 1.3, vT); vec3 v = normalize(cameraPosition - vWorld); float sh = shadowAt(vWorld, vec3(0, 1, 0)); vec3 c = lit(a, vec3(0, 1, 0), sh, vWorld, 0.1) + a * vec3(1.1, 1.2, 0.5) * uSunTint * pow(max(dot(-v, uSunDir), 0.0), 3.0) * 0.7 * vT * sh; gl_FragColor = vec4(fog(c, vWorld), 1.0); }` });
  const im = new THREE.InstancedMesh(g, mat, max); im.frustumCulled = false; im.count = 0; im.name = 'grass'; let lx = 1e9, lz = 1e9; const A = im.instanceMatrix.array; let on = true;
  const c0 = ground.core, rd = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  return { mesh: im, set on(v) { on = v; im.visible = v; lx = 1e9; }, update(p) { if (!on) return; mat.uniforms.uEye.value.copy(p); if (Math.hypot(p.x - lx, p.z - lz) < 2.5) return; lx = p.x; lz = p.z;
      const i0 = Math.floor((p.x - R) / step), j0 = Math.floor((p.z - R) / step); let n = 0;
      for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) { const x = (i + rd(i, j, 1)) * step, z = (j + rd(i, j, 2)) * step; if ((x - p.x) ** 2 + (z - p.z) ** 2 > R * R || x < c0.x0 + 2 || z < c0.z0 + 2 || x > c0.x0 + c0.W - 2 || z > c0.z0 + c0.D - 2) continue; if (ground.grassAt(x, z) < .8 || ground.blocked(x, z)) continue;
        const s = .75 + rd(i, j, 3) * .75, a = rd(i, j, 4) * 6.28, c = Math.cos(a) * s, e = Math.sin(a) * s, o = n++ * 16; A[o] = c; A[o + 1] = 0; A[o + 2] = -e; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = s; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = e; A[o + 9] = 0; A[o + 10] = c; A[o + 11] = 0; A[o + 12] = x; A[o + 13] = heightAt(x, z); A[o + 14] = z; A[o + 15] = 1; }
      im.count = n; im.instanceMatrix.needsUpdate = true; } };
}
