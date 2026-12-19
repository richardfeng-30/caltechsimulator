// character.js: the big-headed little student, their vehicles and their rocket pack. Parts are painted geometry merged
// per joint; pose() animates them. Forward is local -z. Everyone on campus (player and passers-by) uses this rig.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial, toonMaterial, skinDepth, casts } from './look.js';

// `style` is saved by its place in the list, so add new hairstyles at the end.
export const LOOKS = {
  skin: ['#f6d5ba', '#eabb94', '#d19a6c', '#a9714a', '#875639', '#66422f'],
  hair: ['#3a2b27', '#6f4a36', '#9c683c', '#dcb061', '#b24f36', '#e6dfd2', '#46628e', '#835693'],
  style: ['Swoop', 'Bob', 'Curls', 'Bun', 'Short', 'Beanie', 'Long', 'Waves', 'Ponytail', 'Pigtails', 'Braids', 'Side braid', 'Space buns', 'Half-up bow', 'Headband'],
  top: ['#ee8440', '#eadfc8', '#4d7b69', '#46638f', '#b9444a', '#e0b650', '#785b89', '#45454d'],
  bottom: ['#4a5468', '#80694f', '#3a3a42', '#879270', '#c6b794'],
};
export const DEFAULT_LOOK = { skin: 1, hair: 1, style: 0, top: 0, bottom: 0 };

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const sph = (r, sx = 1, sy = 1, sz = 1, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const at = (g, x, y, z) => g.translate(x, y, z);
const join = list => { const g = mergeGeometries(list); g.computeBoundingSphere(); return g; };
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const blend = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// A closed skin over rings of points, smooth across its seam.
function skin(rings) {
  const n = rings[0].length, pos = [], idx = []; for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, b + n, a, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Nothing on them is machine made. `lump` is a slow bumpy field in space (-1..1); rough() pushes a surface in and out along
// its own normals by it, so that cloth bunches and hems wander. Parts that touch see the same field and stay together.
const lump = (x, y, z) => (Math.sin(x * 31 + Math.sin(y * 23 + 1.7) * 1.4) * Math.sin(y * 37 + z * 19 + .6) + Math.sin(z * 33 + y * 12 + 2.1) * Math.cos(x * 24 - y * 29) + .36 * Math.sin(x * 71 + z * 63 + y * 52)) / 2;
function rough(g, d, { hem = 0, fold = null, keep = false } = {}) {
  const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = d * lump(x, y, z) + (fold ? fold(x, y, z) : 0); p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k + hem * lump(x * .8 + 3, .4, z * .8), z + n.getZ(i) * k); }
  if (!keep) g.computeVertexNormals(); return g; // keep: leave the shading alone (a ball has a seam that would show)
}
// more rings between the given ones, so there is something to dent
const finer = (prof, k = 3) => prof.flatMap((q, i) => i + 1 < prof.length ? Array.from({ length: k }, (_, j) => q.map((v, m) => v + ((prof[i + 1][m] ?? prof[i + 1][1]) - v) * j / k)) : [q]);
const loft = (prof, n = 18) => skin(prof.map(([y, rx, rz = rx]) => Array.from({ length: n }, (_, i) => V(Math.sin(i / n * 2 * PI) * rx, y, -Math.cos(i / n * 2 * PI) * rz))));
// A tapering strand through pts: w wide, th thick, flat side facing out along nrm. size(s) shapes it from root to tip.
function strand(pts, nrm, w, th, size, seg = 7) {
  const t = V(0, 0, 0), b = V(0, 0, 0), u = V(0, 0, 0), L = pts.length - 1;
  return skin(pts.map((p, i) => { t.subVectors(pts[Math.min(L, i + 1)], pts[Math.max(0, i - 1)]); b.crossVectors(t, nrm[i]).normalize(); u.crossVectors(b, t).normalize(); const k = size(i / L); return Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * PI; return p.clone().addScaledVector(b, Math.cos(a) * w * k).addScaledVector(u, Math.sin(a) * th * k); }); }));
}
const pointed = s => (.62 + .38 * Math.min(1, s / .35)) * Math.pow(Math.max(0, 1 - s ** 3.2), .75), tail = s => (.4 + .6 * step(0, .45, s)) * Math.pow(Math.max(0, 1 - s ** 3), .75), blunt = s => (.7 + .3 * Math.min(1, s / .3)) * (s > .97 ? .55 : 1 - .18 * s);

// ---- the head: one smooth shape given by its half-width and half-depth at height t (-1 chin, 1 crown). Face and hair both sit on it.
const HC = .37, HH = .352, prof = t => Math.sqrt(Math.max(0, 1 - Math.abs(t) ** (t > 0 ? 2.05 : 2.7))), wide = t => .336 * prof(t) * (1 + .05 * Math.exp(-(((t + .42) / .34) ** 2))), deep = t => .336 * prof(t);
// A point at angle a round the head (0 = nose, + = their right) and height t, `off` above the scalp. Below the cheeks it hangs straight down, or with `hug` follows the skull in to the neck.
function on(a, t, off = 0, hug = false) { const f = Math.max(t, hug ? -.86 : -.18), k = off * Math.min(1, prof(f) * 1.6), fall = 1 - .16 * step(-.5, -1.6, t); return V(Math.sin(a) * (wide(f) + k) * fall, HC + HH * t + off * Math.max(0, t), -Math.cos(a) * (deep(f) + k) * fall); }
const out = (a, t) => V(Math.sin(a), Math.max(0, t) * 1.5, -Math.cos(a)).normalize();
const faceZ = (x, y) => { const t = (y - HC) / HH, q = x / Math.max(.01, wide(t)); return -deep(t) * Math.sqrt(Math.max(0, 1 - q * q)); };
// Paint laid on a curved surface z = surf(x, y): an oval, or a line through points.
function oval(surf, cx, cy, rx, ry, lift = .004, tilt = 0) {
  const pos = [], idx = [], n = 20, put = (u, v) => { const x = cx + u * Math.cos(tilt) - v * Math.sin(tilt), y = cy + u * Math.sin(tilt) + v * Math.cos(tilt); pos.push(x, y, surf(x, y) - lift); }; put(0, 0); for (const k of [.55, 1]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; put(Math.cos(a) * rx * k, Math.sin(a) * ry * k); }
  for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; idx.push(0, b, a, a, b, b + n, a, b + n, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function line(surf, pts, w, lift = .004, taper = 0) {
  const pos = [], idx = [], L = pts.length - 1; pts.forEach(([x, y], i) => { const [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[Math.min(L, i + 1)], l = Math.hypot(c - a, d - b) || 1, k = w / 2 * (1 - taper * Math.abs(i / L * 2 - 1) ** 2), nx = -(d - b) / l * k, ny = (c - a) / l * k; for (const s of [1, -1]) pos.push(x + nx * s, y + ny * s, surf(x + nx * s, y + ny * s) - lift); if (i < L) { const q = i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const arc = (cx, cy, rx, ry, a0, a1, n = 9) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const EYE = HC - .145, SOFT = { glow: 1 };

function headGeo(L) {
  const skinC = LOOKS.skin[L.skin], deepSkin = L.skin > 3, hair = LOOKS.hair[L.hair], p = [], H = (g, c, o) => p.push(paint(g, c, o)), style = LOOKS.style[L.style], accent = LOOKS.top[(L.top + 3) % LOOKS.top.length], R = 22, C = 32;
  const skull = paint(skin(Array.from({ length: R + 1 }, (_, j) => Array.from({ length: C }, (_, i) => { const t = -Math.cos(j / R * PI), a = i / C * 2 * PI; return V(Math.sin(a) * wide(t), HC + HH * t, -Math.cos(a) * deep(t)); }))), skinC, { glow: 1 });
  { const q = skull.attributes.position, c = skull.attributes.color; for (let i = 0; i < q.count; i++) { const k = 1 - .16 * step(-.22, .12, (q.getY(i) - HC) / HH); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * k, c.getZ(i) * k * k); } } p.push(skull); // the fringe shades the brow
  for (const s of [-1, 1]) { // the plainest of faces: ears, a blush under each eye, a small smile. The eyes are eyesGeo()
    H(at(sph(.062, .5, 1, .72, 12, 9), s * .342, EYE + .004, .015), skinC, SOFT); H(at(sph(.036, .4, 1, .7, 10, 7), s * .366, EYE + .002, .006), blend(skinC, '#d8574f', .3), SOFT);
    H(oval(faceZ, s * .195, EYE - .056, .046, .025), blend(skinC, deepSkin ? '#d8635a' : '#f0716a', deepSkin ? .42 : .46), SOFT);
  }
  H(line(faceZ, arc(0, EYE - .044, .042, .022, PI * 1.14, PI * 1.86), .0095, .005, .5), deepSkin ? shade(skinC, .42) : blend(skinC, '#7a3028', .7), SOFT);

  // ---- hair: a cap over the skull, then chunky locks laid over it. Neighbouring locks differ a little in tone.
  let tone = 0; const tint = () => shade(hair, [1, .84, 1.13, .93, 1.05, .88][tone++ % 6]), odd = k => { const v = Math.sin((tone + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - .5; }; // odd: how far off this lock is cut
  const cap = (hem, off = .03, c = hair, top = 1) => { const n = 36, m = 10; H(skin([...Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, h = hem(a > PI ? a - 2 * PI : a); return on(a, top - (top - h) * (1 - Math.cos(j / m * PI / 2)), off, true); })), Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return on(a, hem(a > PI ? a - 2 * PI : a) + .02, -.01, true); })]), c, { glow: .12 }); };
  // path: [angle, height, lift] stops from root to tip
  const lock = (path, w = .08, th = .036, o = {}) => { const n = o.n || (o.wave ? 11 : 6), last = path.length - 1, A = new THREE.CatmullRomCurve3(path.map(([a, t, l], i) => V(a + odd(3 + i) * .05 * (i / last), t + (i === last ? odd(9) * .07 : 0), l + odd(13 + i) * .014))), pts = [], nr = []; for (let i = 0; i <= n; i++) { const q = A.getPoint(i / n), wav = o.wave ? Math.sin(i / n * PI * o.wave + (o.ph || 0)) * .045 * step(0, .35, i / n) : 0; pts.push(on(q.x + wav * 1.4, q.y, q.z + wav * .6, o.hug)); nr.push(out(q.x, q.y)); } H(rough(strand(pts, nr, w * (1 + odd(1) * .34), th * (1 + odd(2) * .5), o.size || pointed, 6), .007), o.c || tint(), { glow: .12 }); };
  const free = (pts, w, th, o = {}) => { const A = new THREE.CatmullRomCurve3(pts.map(q => V(...q))), n = o.n || 8, P = [], N = []; for (let i = 0; i <= n; i++) { P.push(A.getPoint(i / n)); N.push(V(...(o.out || [0, .2, 1])).normalize()); } H(rough(strand(P, N, w, th, o.size || pointed, 8), .009), o.c || tint(), { glow: .12 }); };
  const hem = (front, side, back) => a => { const q = Math.abs(a); return q < 1.15 ? front + (side - front) * step(.6, 1.15, q) : side + (back - side) * step(1.15, 2.2, q); };
  const full = (end = -.07) => { for (let i = -3; i <= 3; i++) lock([[i * .10, .86, .03], [i * .165, .56, .062], [i * .205, end + Math.abs(i) * .02 + (i % 2 ? .03 : 0), .036]], .072, .032); }; // a straight fringe
  const swept = (d = 1, end = -.05) => { for (const [a, b, t, w] of [[.42, .62, .05, .06], [.36, .36, .12, .075], [.30, .06, .17, .085], [.24, -.24, .16, .085], [.16, -.52, .10, .08], [.06, -.78, -.02, .07]]) lock([[a * d, .88, .03], [(a * .45 + b * .55) * d, .56, .075], [b * d, end + t - .16, .038]], w, .036); };
  const parted = (end = -.12, d = 0) => { for (const s of [-1, 1]) for (const [b, t, w] of [[.34, .2, .075], [.6, -.02, .085], [.86, end - .06, .08]]) lock([[d + s * .04, .9, .03], [d + s * b * .62, .6, .07], [s * b, t, .05]], w, .036); }; // swept away from a middle parting
  const frame = (len, wave = 0) => { for (const s of [-1, 1]) { lock([[s * .98, .6, .035], [s * 1.02, .0, .045], [s * .98, len, .03]], .075, .034, { wave, ph: s }); lock([[s * 1.28, .55, .038], [s * 1.28, -.1, .05], [s * 1.22, len - .12, .035]], .09, .04, { wave, ph: s + 1 }); } }; // in front of the ears
  const back = (len, { wave = 0, from = 1.5, w = .098, th = .046, size, lift = .05, hug } = {}) => { const n = Math.round((PI - from) * 2 / .33); for (let i = 0; i <= n; i++) { const a = from + (2 * PI - 2 * from) * i / n, m = Math.abs(i / n - .5) * 2; lock([[a, .9, .016], [a, .56, lift * .8], [a, -.05, lift + .02], [a, len * .55, lift], [a, len + m * .1 + (i % 2) * .07, lift * .7]], w, th, { n: wave ? 13 : 10, wave, ph: i * .9, size, hug }); } };
  const tie = (x, y, z, r = .05, c = accent) => H(at(sph(r, 1, .72, 1, 12, 8), x, y, z), c);
  const bow = (x, y, z, k, c = accent) => { for (const s of [-1, 1]) { H(at(sph(.1 * k, 1.15, .72, .42, 12, 9).rotateZ(s * .38), x + s * .1 * k, y + .02 * k, z), c); H(at(sph(.06 * k, .5, 1.5, .32, 10, 8).rotateZ(s * .42), x + s * .055 * k, y - .1 * k, z + .006), shade(c, .86)); } H(at(sph(.038 * k, 1, 1, .9, 10, 8), x, y, z + .012), shade(c, .8)); };
  const braid = (pts, r, n) => { const A = new THREE.CatmullRomCurve3(pts.map(q => V(...q))); for (let i = 0; i < n; i++) { const s = i / (n - 1), q = A.getPoint(s), k = r * (1 - .35 * s), d = i % 2 ? 1 : -1; H(at(sph(k, 1.12, .86, .95, 10, 8).rotateZ(d * .5), q.x + d * k * .34, q.y, q.z), tint()); } const e = A.getPoint(1); tie(e.x, e.y - r * .55, e.z, r * .62); free([[e.x, e.y - r * .7, e.z], [e.x, e.y - r * 1.7, e.z], [e.x, e.y - r * 2.6, e.z]], r * .72, r * .6, { n: 4 }); };
  const bun = (x, y, z, r) => { H(at(rough(sph(r, 1, .94, 1, 18, 13), .009, { keep: true }), x, y, z), hair); for (let i = 0; i < 3; i++) H(at(new THREE.TorusGeometry(r * .8, r * .2, 6, 18, 4.2).rotateX(PI / 2 - .35 + i * .5).rotateY(i * 2.1 + x * 4), x, y + r * .06, z), tint()); };

  if (style === 'Swoop') { cap(hem(.2, -.02, -.74)); swept(); for (const s of [-1, 1]) lock([[s * 1.02, .62, .035], [s * 1.1, .2, .042], [s * 1.06, -.2, .02]], .085, .032); back(-.84, { from: 1.38, w: .105, th: .036, lift: .034, hug: true }); for (const [a, b] of [[.5, .3], [-.5, -.3], [2.4, 2.7], [-2.4, -2.7], [0, -.4]]) lock([[a, .94, .03], [a, .84, .058], [b, .6, .046]], .085, .034); }
  if (style === 'Short') { cap(hem(.22, .0, -.72), .026); for (let i = -3; i <= 3; i++) lock([[i * .1, .9, .02], [i * .17, .66, .06], [i * .2 + .06, .08 + (i % 2 ? .07 : 0), .035]], .08, .033); for (const s of [-1, 1]) lock([[s * 1.02, .6, .035], [s * 1.08, .25, .045], [s * 1.06, .0, .02]], .07, .03); back(-.74, { from: 1.4, w: .105, th: .032, lift: .026, hug: true }); }
  if (style === 'Bob') { cap(hem(.2, -.1, -.5)); full(); for (const s of [-1, 1]) lock([[s * .98, .62, .035], [s * 1.04, -.2, .052], [s * .92, -.84, .015]], .095, .04); back(-.9, { from: 1.28, size: blunt, w: .105, lift: .05 }); }
  if (style === 'Curls') { cap(hem(.2, -.1, -.45), .04); for (let i = 0; i < 46; i++) { const y = 1 - i / 45 * 1.5, a = i * 2.39996, f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (f < 1.0 && y < .2 || f < 1.35 && y < -.12) continue; const q = on(a, y * .96, .055); H(at(rough(sph(.098 + (i % 3) * .016, 1, .94, 1, 10, 8), .012, { keep: true }), q.x, q.y, q.z), tint(), { glow: .55 }); } }
  if (style === 'Bun') { cap(hem(.2, -.05, -.66), .026); parted(-.2); for (let i = 0; i < 8; i++) { const a = 1.5 + i * (2 * PI - 3) / 7; lock([[a, -.22 - .44 * Math.sin((a - 1.2) / (2 * PI - 2.4) * PI), .02], [a, .2, .042], [a * .9 + PI * .1, .8, .05]], .1, .034, { size: blunt, hug: true, n: 8 }); } bun(0, .80, .09, .155); tie(0, .70, .075, .1); }
  if (style === 'Long') { cap(hem(.2, -.1, -.5)); full(); frame(-1.35); back(-2.05, { from: 1.45, w: .105, size: blunt }); }
  if (style === 'Waves') { cap(hem(.2, -.1, -.5), .034); parted(-.3, .12); frame(-1.15, 2.6); back(-1.75, { from: 1.4, wave: 3.2, w: .11, th: .056, lift: .065 }); }
  if (style === 'Ponytail') { cap(hem(.2, -.02, -.66), .026); swept(1, -.04); for (const s of [-1, 1]) lock([[s * .98, .5, .035], [s * 1.02, .0, .04], [s * .94, -.55, .015]], .05, .026); for (let i = 0; i < 8; i++) { const a = 1.45 + i * (2 * PI - 2.9) / 7; lock([[a, -.22 - .44 * Math.sin((a - 1.2) / (2 * PI - 2.4) * PI), .02], [a, .1, .042], [a * .85 + PI * .15, .62, .05]], .1, .034, { size: blunt, hug: true, n: 8 }); } tie(0, .64, .33, .085); for (const [x, z, w, e] of [[0, .03, .105, -.2], [-.075, 0, .08, -.06], [.075, 0, .08, -.1], [0, -.05, .09, -.02]]) free([[x * .3, .64, .33], [x * .8, .71, .46 + z], [x * 1.3, .47, .56 + z], [x * 1.2, .18, .52 + z], [x * .6, e, .45 + z]], w, .09, { n: 9, size: tail }); }
  if (style === 'Pigtails') { cap(hem(.2, -.05, -.66), .028); full(); for (const s of [-1, 1]) { lock([[s * 1.0, .5, .035], [s * 1.04, .0, .04], [s * .96, -.46, .015]], .055, .028); tie(s * .375, .50, .10, .072); for (const [z, w, e] of [[0, .1, -.12], [.06, .075, -.02], [-.06, .075, -.04]]) free([[s * .37, .50, .10 + z * .3], [s * .50, .52, .11 + z], [s * .56, .28, .11 + z * 1.2], [s * .50, .06, .10 + z], [s * .43, e, .08 + z * .5]], w, .08, { out: [s, .2, 0], size: tail }); } for (let i = 0; i < 6; i++) { const a = 1.9 + i * (2 * PI - 3.8) / 5; lock([[PI + (a - PI) * .12, .72, .03], [PI + (a - PI) * .62, .2, .042], [a, -.3 - .36 * Math.sin((a - 1.2) / (2 * PI - 2.4) * PI), .02]], .105, .032, { size: blunt, hug: true, n: 8 }); } }
  if (style === 'Braids') { cap(hem(.2, -.05, -.66), .028); parted(-.1); for (const s of [-1, 1]) braid([[s * .33, .22, .07], [s * .36, .06, .02], [s * .31, -.12, -.08], [s * .27, -.30, -.13]], .07, 8); for (let i = 0; i < 6; i++) { const a = 1.42 + i * (2 * PI - 2.84) / 5; lock([[PI + (a - PI) * .12, .74, .03], [PI + (a - PI) * .62, .2, .042], [a, -.3 - .36 * Math.sin((a - 1.2) / (2 * PI - 2.4) * PI), .02]], .105, .032, { size: blunt, hug: true, n: 8 }); } }
  if (style === 'Side braid') { cap(hem(.2, -.08, -.46), .03); swept(-1); lock([[1.0, .55, .035], [1.04, -.05, .042], [.98, -.62, .015]], .065, .03); back(-.68, { from: 1.45, size: blunt, w: .105, lift: .036 }); braid([[-.30, .12, .18], [-.34, -.02, .06], [-.29, -.18, -.10], [-.22, -.38, -.17]], .085, 9); }
  if (style === 'Space buns') { cap(hem(.2, -.05, -.66), .028); full(); for (const s of [-1, 1]) { lock([[s * .98, .5, .035], [s * 1.04, -.1, .042], [s * .96, -.95, .015]], .062, .03); bun(s * .245, .735, .04, .128); tie(s * .215, .655, .035, .085); } for (let i = 0; i < 6; i++) { const a = 1.8 + i * (2 * PI - 3.6) / 5; lock([[a, -.24 - .42 * Math.sin((a - 1.2) / (2 * PI - 2.4) * PI), .02], [a, .1, .04], [a < PI ? 2.1 : 2 * PI - 2.1, .68, .04]], .1, .032, { hug: true, n: 8 }); } }
  if (style === 'Half-up bow') { cap(hem(.2, -.1, -.5)); parted(-.22); frame(-1.1, 1.4); back(-1.7, { from: 1.45, wave: 1.6, w: .105, size: pointed }); for (const s of [-1, 1]) lock([[s * 1.0, .62, .035], [s * 1.9, .54, .075], [s * PI * .97, .46, .08]], .075, .04, { size: s => .3 + .7 * Math.sin(Math.PI * Math.min(1, .12 + s * .7)), n: 9 }); free([[0, .56, .38], [0, .46, .47], [0, .28, .47], [0, .08, .45]], .09, .06); bow(0, .56, .445, 1.25); }
  if (style === 'Headband') { cap(hem(.2, -.1, -.5), .032); full(-.05); frame(-.75); back(-1.05, { from: 1.4, w: .11, size: blunt, lift: .06 }); H(skin(Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - .5) * PI * 1.04, c = on(a < 0 ? -1.5 : 1.5, Math.cos(a), .092), n = V(Math.sin(a), Math.cos(a), 0); return Array.from({ length: 8 }, (_, j) => { const q = j / 8 * 2 * PI; return c.clone().addScaledVector(n, Math.sin(q) * .018).add(V(0, 0, Math.cos(q) * .042)); }); })), accent); bow(-.255, .752, -.03, .85); }
  if (style === 'Beanie') {
    cap(hem(.12, -.05, -.74), .024); for (let i = -3; i <= 3; i++) lock([[i * .16, .5, .03], [i * .19, .22, .05], [i * .2 + (i % 2 ? .05 : -.03), -.1 + (i % 2 ? .07 : 0), .035]], .082, .035); for (const s of [-1, 1]) lock([[s * 1.02, .4, .035], [s * 1.08, .05, .05], [s * 1.0, -.3, .025]], .085, .036); back(-.82, { from: 1.35, w: .105, th: .038, lift: .036, hug: true });
    // the hat is sewn from bands, each a little wider than the one above, none quite round
    const n = 22, m = 5, band = (list, c, seg = n) => H(skin(list.map(([t, o]) => Array.from({ length: seg }, (_, i) => { const a = i / seg * 2 * PI; return on(a, t + .02 * lump(Math.sin(a) * .3, 1, Math.cos(a) * .3), o + .007 * lump(Math.sin(a) * .34, t * .4, Math.cos(a) * .34)); }))), c), high = j => Math.cos(j / m * 1.14);
    for (let j = 0; j < m; j++) band([[high(j), .066 + j * .003], [high(j + 1), .074 + j * .004], [high(j + 1) + .02, .03]], shade(accent, [1.08, 1, .93, 1.03, .95][j]));
    band([[.47, .06], [.46, .102], [.22, .104]], shade(accent, .8)); band([[.22, .104], [.205, .05]], shade(accent, .62)); // the turned-up brim and its underside
    const y = HC + HH + .10; for (const [a, b, r0, r1, k] of [[-.062, -.03, .05, .068, .9], [-.03, .012, .072, .074, 1.02], [.012, .05, .07, .046, 1.1], [.05, .064, .046, .004, 1.16]]) H(at(rough(loft([[a, r0], [b, r1]], 12), .006), 0, y, 0), shade(accent, k));
  }
  return join(p);
}
function eyesGeo() { // two small flat ovals, low and wide apart. Their own piece, so that they can blink. Origin at eye height
  return join([-1, 1].map(s => paint(oval((x, y) => faceZ(x, y + EYE), s * .142, 0, .0245, .036, .007), '#3d4356', SOFT)));
}
function packGeo() {
  const p = [], H = (g, c, o) => p.push(paint(g, c, o)), a = '#e9e3d6', o = '#ff6c0c', d = '#4a4b4d';
  H(at(new THREE.BoxGeometry(.2, .24, .08), 0, .26, .19), d);
  for (const s of [-1, 1]) { H(at(cyl(.072, .078, .27, 14), s * .1, .27, .245), a); H(at(sph(.073, 1, .95, 1, 14, 8), s * .1, .405, .245), o); H(at(cyl(.08, .08, .035, 14), s * .1, .22, .245), o); H(at(cyl(.045, .07, .075, 12), s * .1, .10, .245), d); H(at(new THREE.BoxGeometry(.012, .13, .09), s * .185, .17, .26), o); H(line((x, y) => coatZ(x, y), [[s * .125, .07], [s * .13, .2], [s * .1, .33]], .032, .008), d); }
  return join(p);
}
// Worn under the parachute: straps over the shoulders and across the chest, and the little pack the canopy came out of.
function harnessGeo() {
  const p = [], H = (g, c, o) => p.push(paint(g, c, o)), a = '#e9e3d6', o = '#ff6c0c', d = '#4a4b4d', z = (x, y) => coatZ(x, y);
  H(at(rough(sph(.125, .98, 1.12, .52, 16, 12), .006, { keep: true }), 0, .25, .185), a); H(at(rough(sph(.1, 1, .5, .42, 14, 8), .004, { keep: true }), 0, .335, .2), o); H(at(sph(.02, 1, 1, .6, 8, 6), 0, .29, .252), d);
  for (const s of [-1, 1]) H(line(z, [[s * .128, .06], [s * .134, .13], [s * .13, .2], [s * .118, .28], [s * .1, .35]], .036, .008), d);
  H(line(z, [[-.135, .2], [-.07, .204], [0, .206], [.07, .204], [.135, .2]], .032, .0095), d); H(oval(z, 0, .206, .024, .022, .013), o);
  return join(p);
}
// ---- the parachute: a round canopy of puffed panels in two colours with a darker hem. player.js strings its lines.
// Its middle is where the panels are widest; `rim` is where each line is sewn on (x > 0: their right hand's).
const CHUTE = { n: 12, R: 1.4, H: 1.02, up: 3.05, hand: [.4, 1.13, -.04], strap: [.105, .355, .01] };
function canopyGeo() {
  const { n, R, H } = CHUTE, p = [], seg = 7, A = 1.72, odd = k => { const v = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v) - .5; };
  const pt = (k, u, s) => { // panel k, u across it (0..1), s from the crown (0) to the hem (1)
    const a = (.055 + .945 * s) * A, th = (k + u + .5) / n * 2 * PI, puff = Math.sin(u * PI) ** .8, q = Math.sin(a), r0 = R * q, w = lump(Math.sin(th) * r0 * .13, a * .09, Math.cos(th) * r0 * .13); // no two panels fill alike
    const r = r0 * (1 + (.085 + .05 * odd(k)) * puff * q * q + .03 * w); return V(Math.sin(th) * r, H * Math.cos(a) + (.12 + .05 * odd(k + 9)) * puff * s ** 5 + .03 * w * q, -Math.cos(th) * r); // the hem lifts between the lines
  };
  const strip = (k, s0, s1, m, c) => { const pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= seg; i++) { const q = pt(k, i / seg, s0 + (s1 - s0) * j / m); pos.push(q.x, q.y, q.z); } for (let j = 0; j < m; j++) for (let i = 0; i < seg; i++) { const b = j * (seg + 1) + i; idx.push(b, b + seg + 2, b + 1, b, b + seg + 1, b + seg + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); p.push(paint(g, c)); };
  for (let k = 0; k < n; k++) { const c = shade(k % 2 ? '#f6ecd8' : '#ff6c0c', 1 + .14 * odd(k + 3)); strip(k, 0, .925, 12, c); strip(k, .925, 1, 2, shade(c, .78)); }
  p.push(paint(at(sph(R * Math.sin(.055 * A) * 1.25, 1, .4, 1, 12, 6), 0, H * Math.cos(.055 * A) - .004, 0), '#c9540a'));
  return { geo: join(p), rim: Array.from({ length: n }, (_, k) => pt(k, 0, 1)) };
}
export function createParachute() {
  const { geo, rim } = canopyGeo(), group = new THREE.Group(), canopy = casts(new THREE.Mesh(geo, toonMaterial())); group.add(canopy); group.visible = false;
  const lines = new THREE.InstancedMesh(paint(cyl(.009, .009, 1, 5).translate(0, .5, 0), '#453f3c'), solidMaterial(), rim.length + 2); lines.frustumCulled = false; lines.visible = false; // one thin rod a line, stretched from hand to hem each frame
  return { group, canopy, lines, rim, ...CHUTE };
}
// ---- the body: one skin over a skeleton, so that elbows, knees and shoulders bend instead of hinging. Lengths in metres.
const HIP = .50, HX = .09, THIGH = .235, SHIN = .21, SX = .146, SY = .352, UPPER = .20, FORE = .225, REST = .5, HEAD = .85; // FORE reaches the middle of the hand; REST is how far out the arms hang while they are modelled
// the coat bunches above its hem and creases at the shoulders
// and lies flatter where the letter and the pockets are sewn on
const sag = (x, y) => .005 * Math.sin(y * 62 + Math.sin(x * 14) * 1.6) * step(.17, .05, y) + .004 * Math.sin(y * 48 - Math.abs(x) * 40) * step(.2, .3, y), patch = (x, y, a, b) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / .0035);
const dent = (x, y, z) => (.0085 * lump(x, y, z) + sag(x, y)) * (z < 0 ? 1 - .85 * Math.min(1, patch(x, y, -.088, .278) + patch(x, y, -.112, .115) + patch(x, y, .112, .115)) : 1);
const COAT = [[.008, .176, .132], [.035, .194, .148], [.09, .2, .152], [.17, .194, .148], [.25, .182, .14], [.31, .172, .131], [.355, .156, .12], [.388, .128, .106], [.41, .104, .094], [.425, .09, .086]];
const coatZ = (x, y) => { let i = 0; while (i < COAT.length - 2 && COAT[i + 1][0] < y) i++; const [a, b] = [COAT[i], COAT[i + 1]], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), rx = a[1] + (b[1] - a[1]) * k, rz = a[2] + (b[2] - a[2]) * k; const z = -rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); return z - dent(x, y, z); };
// bones: 0 hips, 1 chest, 2-3 upper arms, 4-5 forearms, 6-7 thighs, 8-9 shins, 10-11 feet (left, right)
function bodyGeo(L) {
  const top = LOOKS.top[L.top], bot = LOOKS.bottom[L.bottom], skinC = LOOKS.skin[L.skin], rib = shade(top, .8), light = new THREE.Color(top).getHSL({}).l > .62, trim = light ? shade(top, .56) : blend(top, '#fff6e6', .74), p = [];
  // add a part: w(x, y, z) -> [bone, share, bone, share, ...]
  const H = (g, c, w, glow = .25) => { g = paint(g, c, { glow }); const q = g.attributes.position, n = q.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) w(q.getX(i), q.getY(i), q.getZ(i)).forEach((v, k) => { (k % 2 ? sw : si)[i * 4 + (k >> 1)] = v; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); p.push(g); };
  const up = g => g.translate(0, HIP, 0), chest = (x, y) => { const k = .45 * step(.09, .17, Math.abs(x)) * step(HIP + .2, HIP + .34, y); return [1, 1 - k, x < 0 ? 2 : 3, k]; }, only = b => () => [b, 1];
  H(up(rough(loft(finer(COAT, 2), 34), 0, { fold: dent })), top, chest); H(up(rough(loft([[-.04, .15, .115], [-.032, .166, .126], [.0, .172, .13], [.014, .17, .128], [.045, .166, .124]], 26), .005, { hem: .009 })), rib, () => [1, .6, 0, .4]);
  H(up(rough(loft([[.405, .098, .092], [.428, .097, .093], [.447, .085, .083], [.44, .07, .07]], 20), .004, { hem: .007 })), rib, only(1)); H(up(loft([[.39, .07], [.46, .064], [.53, .06]], 14)), shade(skinC, .88), only(1), 1);
  for (const y of [.075, .15, .225, .3, .37]) H(up(oval(coatZ, 0, y, .0135, .0135, .011)), trim, only(1));
  H(up(line(coatZ, arc(-.088, .278, .03, .037, PI * -.74, PI * .74, 15), .02, .013)), trim, only(1)); // a plain letter C on the chest
  for (const s of [-1, 1]) H(up(line(coatZ, [[s * .098, .155], [s * .112, .115], [s * .126, .075]], .022, .01)), shade(top, .72), only(1));
  H(up(loft([[-.115, .05, .06], [-.085, .12, .098], [-.04, .152, .118], [.02, .154, .118]], 22)), bot, (x, y) => { const k = .6 * step(HIP - .02, HIP - .1, y); return [0, 1 - k, x < 0 ? 6 : 7, k]; }, .7);
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, hang = new THREE.Matrix4().makeRotationZ(s * REST).setPosition(s * SX, HIP + SY, 0), back = hang.clone().invert(), v = V(0, 0, 0), n = V(0, 0, 0);
    const along = f => (x, y, z) => f(-v.set(x, y, z).applyMatrix4(back).y), tube = (r, seg = 18) => loft(r.map(([u, a, b]) => [-u, a, b]), seg).applyMatrix4(hang);
    const arm = along(u => { const a = step(-.05, .06, u), e = step(UPPER - .06, UPPER + .06, u); return [1, 1 - a, 2 + i, a * (1 - e), 4 + i, a * e]; });
    const sl = tube([[-.05, .026], [-.035, .04], [-.01, .052], [.02, .06], [.05, .065], [.08, .067], [.11, .067], [.145, .066], [.17, .067], [.19, .068], [.21, .069], [.235, .071], [.265, .075], [.295, .077], [.32, .074], [.338, .064], [.35, .05], [.354, .04]], 20); rough(sl, .007, { fold: (x, y, z) => { const u = -n.set(x, y, z).applyMatrix4(back).y; return step(.06, .12, u) * (.0045 * Math.sin(u * 95 + x * 9 + z * 22) * step(.31, .2, Math.abs(u - .2)) - .003); } });
    { const q = sl.attributes.position, m = sl.attributes.normal; for (let k = 0; k < q.count; k++) { v.set(q.getX(k), q.getY(k), q.getZ(k)); const u = -n.copy(v).applyMatrix4(back).y, t = 1 - step(-.01, .09, u); if (t <= 0) continue; n.set(v.x / .021, 5, v.z / .0155).normalize(); v.set(m.getX(k), m.getY(k), m.getZ(k)).lerp(n, t).normalize(); m.setXYZ(k, v.x, v.y, v.z); } } H(sl, top, arm); // the shoulder is lit like the coat it grows out of
    H(tube([[.336, .04], [.342, .049], [.368, .048], [.378, .042], [.374, .03]], 16), rib, only(4 + i));
    H(tube([[.36, .028, .03], [.38, .032, .038], [.4, .038, .049], [.425, .041, .054], [.448, .038, .05], [.466, .028, .038], [.477, .014, .019], [.48, .003, .004]], 16), skinC, only(4 + i), .6); H(at(sph(.019, .95, 1.75, 1, 10, 8).rotateX(.5), -s * .008, -.412, -.05).applyMatrix4(hang), skinC, only(4 + i), .6);
    const leg = (x, y) => { const d = HIP - y, a = step(-.02, .09, d), k = step(THIGH - .065, THIGH + .065, d); return [0, 1 - a, 6 + i, a * (1 - k), 8 + i, a * k]; };
    const trouser = skin([[-.03, .05], [-.01, .076], [.03, .09], [.08, .095], [.13, .093], [.175, .088], [.205, .085], [.235, .083], [.265, .081], [.3, .08], [.34, .081], [.38, .084], [.41, .088], [.432, .09], [.444, .086], [.438, .066]].flatMap((q, j, L) => j + 1 < L.length ? [q, q.map((v, m) => (v + L[j + 1][m]) / 2)] : [q]).map(([d, r]) => Array.from({ length: 24 }, (_, j) => { const a = j / 24 * 2 * PI, k = d / .44; return V(s * (HX + .006 * k) + Math.sin(a) * r, HIP - d, .006 * Math.sin(k * PI) - Math.cos(a) * r * 1.04); }))); rough(trouser, .0075, { hem: .012, fold: (x, y, z) => { const d = HIP - y, q = (x - s * HX) * 16; return .0055 * Math.sin(d * 88 + q + i * 2) * (step(.31, .4, d) + .6 * step(.07, .02, Math.abs(d - THIGH))); } }); H(trouser, bot, leg, .5); // cloth piles up on the shoes and at the knee
    const shoe = (g, c) => H(at(g, s * (HX + .006), HIP - THIGH - SHIN, 0), c, only(10 + i)); shoe(at(rough(sph(.08, .96, .84, 1.5, 18, 12), .005, { keep: true }), 0, .0, -.04), '#34313a'); shoe(at(rough(loft([[-.055, .068, .112], [-.05, .078, .124], [-.028, .08, .126], [-.02, .07, .112]], 20), .004), 0, 0, -.04), '#1f1d23');
  }
  return join(p);
}

export function createCharacter(look = DEFAULT_LOOK, { pack = true } = {}) {
  const mat = toonMaterial(), rig = new THREE.Group(), J = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
  const M = g => casts(new THREE.Mesh(g || new THREE.BufferGeometry(), mat)), body = J(rig, 0, HIP, 0), torso = J(body, 0, 0, 0), head = J(torso, 0, .465, 0); head.scale.setScalar(HEAD);
  const headM = M(), packM = pack ? M(packGeo()) : null, harnessM = pack ? M(harnessGeo()) : null, eyes = new THREE.Mesh(eyesGeo(), mat); eyes.position.y = EYE; head.add(headM, eyes); for (const m of [packM, harnessM]) if (m) { torso.add(m); m.visible = false; } // worn only in the air: player.js shows them
  const arms = [-1, 1].map(s => { const a = J(torso, s * SX, SY, 0); a.rotation.z = s * REST; return { a, e: J(a, 0, -UPPER, 0), s }; }), legs = [-1, 1].map(s => { const h = J(body, s * HX, 0, 0), k = J(h, 0, -THIGH, 0); return { h, k, f: J(k, 0, -SHIN, 0), s }; });
  rig.updateMatrixWorld(true); const skinM = casts(new THREE.SkinnedMesh(new THREE.BufferGeometry(), toonMaterial(true)), skinDepth); skinM.bind(new THREE.Skeleton([body, torso, ...arms.map(a => a.a), ...arms.map(a => a.e), ...legs.map(l => l.h), ...legs.map(l => l.k), ...legs.map(l => l.f)]), new THREE.Matrix4()); skinM.boundingSphere = new THREE.Sphere(V(0, .7, 0), 1.4); rig.add(skinM);
  function dress(L) { for (const [m, g] of [[headM, headGeo(L)], [skinM, bodyGeo(L)]]) { m.geometry.dispose(); m.geometry = g; } }
  dress(look);

  // Angles that put a hand or an ankle on a given point: hands from the chest, ankles from the hips.
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), bend = (a, b, d) => Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
  const hold = (c, i, x, y, z) => { x -= arms[i].s * SX; y -= SY; const d = clamp(Math.hypot(x, y, z), .1, UPPER + FORE - .003), e = bend(UPPER, FORE, d), Y = -(UPPER + FORE * Math.cos(e)), g = Math.asin(clamp(-x / Y, -1, 1)), a = Math.atan2(z, y) - Math.atan2(-FORE * Math.sin(e), Y * Math.cos(g)); c['a' + i + 'x'] = Math.atan2(Math.sin(a), Math.cos(a)); c['a' + i + 'z'] = g; c['e' + i] = e; };
  const stand = (c, i, y, z, tip = 0) => { const r = c.brx; y -= HIP + c.by; z -= c.bz; [y, z] = [y * Math.cos(r) + z * Math.sin(r), z * Math.cos(r) - y * Math.sin(r)]; const d = clamp(Math.hypot(y, z), .12, THIGH + SHIN - .002), k = bend(THIGH, SHIN, d), h = Math.atan2(-z, -y) + Math.asin(clamp(SHIN * Math.sin(k) / d, -1, 1)); c['h' + i] = h; c['k' + i] = -k; c['f' + i] = k - h - r + tip; };
  const grip = (c, i, x, y, z) => { const r = c.brx + c.trx; y -= HIP + c.by; z -= c.bz; hold(c, i, x, y * Math.cos(r) + z * Math.sin(r), z * Math.cos(r) - y * Math.sin(r)); };

  // ---- poses: every channel eases toward its target, so modes blend into each other
  const ch = { by: 0, bz: 0, brx: 0, brz: 0, bry: 0, trx: 0, try_: 0, hrx: 0, hry: 0, hrz: 0, a0x: 0, a0z: 0, e0: 0, a1x: 0, a1z: 0, e1: 0, h0: 0, k0: 0, f0: 0, h1: 0, k1: 0, f1: 0, s0: 0, s1: 0 }, cur = { ...ch }; let blink = 0, ride = 0, kick = 0, t = Math.random() * 9;
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
  // s: { mode ('chute' under the parachute), phase (0..1, two steps), speed 0..1, run 0..1, air, vy, lean, steer, coast (rolling: both feet on the scooter), throw_ (0..1), carry, near (0..1: the ground is close) }
  function pose(s, dt) {
    t += dt; const c = { ...ch }, p = s.phase * TAU, w = Math.min(1, s.speed), m = s.mode;
    c.by = S(t * 1.7) * .006; c.a0z = -.5 + w * .18; c.a1z = -c.a0z; c.e0 = c.e1 = .24; c.s0 = -.03; c.s1 = .03; c.hry = S(t * .5) * .1 * (1 - w); c.hrz = S(t * .7) * .03;
    if (m === 'bike') {
      const a = s.steer || 0; c.by = .228; c.bz = .10; c.brx = -.30; c.hrx = .24; c.brz = s.lean * .25; c.s0 = c.s1 = 0;
      for (const i of [0, 1]) { const k = i ? 1 : -1, gx = k * .222; stand(c, i, BB[1] - k * CRANK * C(p) + .066, BB[2] + k * CRANK * S(p) + .045, .08); grip(c, i, gx * C(a) + .12 * S(a), .797, -.36 - gx * S(a) + .12 * C(a)); } // feet on the pedals, hands on the grips
    } else if (m === 'scooter') {
      kick += ((s.run < .5 && !s.coast ? Math.min(1, w * 3) : 0) - kick) * Math.min(1, dt * 7); const go = kick, push = go * Math.max(0, S(p)), a = s.steer || 0; c.by = .125 - push * .075; c.brx = -.10 - push * .06; c.hrx = .06; c.brz = s.lean * .18; c.s0 = 0; c.s1 = go * .22;
      stand(c, 0, .2, -.05); stand(c, 1, .2 + go * (-.12 + .12 * Math.max(0, -S(p))), .16 + go * (-.06 - .27 * C(p)), -push * .3 * C(p)); for (const i of [0, 1]) { const gx = (i ? 1 : -1) * .17; grip(c, i, gx * C(a) + .09 * S(a), .82, -.40 - gx * S(a) + .09 * C(a)); }
    } else if (m === 'fly') {
      const f = w; c.brx = -.15 - f * 1.0; c.hrx = .1 + f * .78; c.brz = s.lean * .5; c.a0z = -.75 + f * .3; c.a1z = .75 - f * .3; c.a0x = -.1 - f * .5; c.a1x = -.1 - f * .5; c.e0 = c.e1 = .2; const k = S(t * 3.1) * .1; c.h0 = -.05 + k; c.h1 = -.18 - k; c.k0 = -.35 - k; c.k1 = -.62 + k; c.f0 = c.f1 = -.5; c.by = S(t * 2.2) * .05;
    } else if (m === 'chute') { // hanging in the harness: hands up on the straps, legs loose, knees coming up as the ground does
      const k = S(t * 1.6) * .07, g = s.near || 0; c.brx = .07; c.hrx = -.14 + g * .1; c.by = 0; c.s0 = -.05; c.s1 = .05; c.h0 = .24 + k + g * .3; c.k0 = -.52 - k - g * .45; c.h1 = .04 - k + g * .3; c.k1 = -.3 + k - g * .45; c.f0 = c.f1 = -.28 + g * .35;
      for (const i of [0, 1]) grip(c, i, (i ? 1 : -1) * CHUTE.hand[0], CHUTE.hand[1], CHUTE.hand[2]);
    } else if (s.air) {
      const up = s.vy > 0; c.a0z = -1.0; c.a1z = 1.0; c.a0x = .3; c.a1x = .3; c.h0 = up ? .75 : .35; c.k0 = up ? -1.1 : -.5; c.h1 = up ? -.2 : .1; c.k1 = -.55; c.hrx = up ? .08 : -.12;
    } else if (m === 'skip') { // step-hop: the knee drives up and the same foot hops
      const a = S(p), hop = Math.abs(S(p)); c.by = (hop * .16 - .02) * w; c.brx = -.06 * w; c.brz = a * .05 * w; c.a0x = -a * 1.15 * w; c.a1x = a * 1.15 * w; c.e0 = c.e1 = .75 * w + .16; c.a0z = -.34; c.a1z = .34; c.h0 = (a > 0 ? a * 1.25 : a * .4) * w; c.k0 = (a > 0 ? -a * 1.45 : -.15) * w; c.h1 = (a < 0 ? -a * 1.25 : -a * .4) * w; c.k1 = (a < 0 ? a * 1.45 : -.15) * w; c.hrz = a * .12 * w; c.f0 = a > 0 ? -.4 * w : 0; c.f1 = a < 0 ? -.4 * w : 0;
    } else {
      const r = s.run, amp = (.56 + r * .42) * w, reach = i => THIGH * C(c['h' + i]) + SHIN * C(c['h' + i] + c['k' + i]); c.h0 = S(p) * amp; c.h1 = -S(p) * amp; c.k0 = -(.12 + Math.max(0, C(p)) * (.75 + r * .75)) * w; c.k1 = -(.12 + Math.max(0, -C(p)) * (.75 + r * .75)) * w; c.f0 = -S(p) * .25 * w; c.f1 = S(p) * .25 * w;
      c.a0x = -S(p) * (.5 + r * .5) * w; c.a1x = S(p) * (.5 + r * .5) * w; c.e0 = .24 + (.12 - S(p) * .12 + r * .95) * w; c.e1 = .24 + (.12 + S(p) * .12 + r * .95) * w; c.by += Math.max(reach(0), reach(1)) - THIGH - SHIN + Math.abs(C(p)) * r * .05 * w; // the lower foot stays on the ground
      c.brx = -(.05 + r * .16) * w; c.hrx = r * .12 * w; c.try_ = S(p) * .14 * w; c.hrz += S(p) * .04 * w; c.brz = s.lean * .12 * w;
    }
    if (s.carry) { hold(c, 0, -.17, .2, -.32); hold(c, 1, .17, .2, -.32); c.trx = .08; }
    if (s.throw_ > 0) { const k = s.throw_; c.a0x = c.a1x = k < .45 ? 1.35 + k * 3.2 : 2.8 - (k - .45) * 4.2; c.e0 = c.e1 = .25; c.trx = k < .45 ? .28 : -.4; }
    if (s.wave > 0) { c.a1z = 2.12 + S(t * 13) * .24; c.a1x = 0; c.e1 = .3; c.hrz = -.14; }
    ride = m === 'bike' || m === 'scooter' ? Math.min(1, ride + dt * 2.5) : 0; const k = 1 - Math.exp(-dt * (s.throw_ > 0 ? 26 : 16 + ride * 60)); // once settled, feet keep up with the pedals
    for (const n in cur) cur[n] += (c[n] - cur[n]) * k;
    const q = cur; body.position.set(0, HIP + q.by, q.bz); body.rotation.set(q.brx, q.bry, q.brz); torso.rotation.set(q.trx, q.try_, 0); head.rotation.set(q.hrx, q.hry + (s.look || 0), q.hrz);
    arms[0].a.rotation.set(q.a0x, 0, q.a0z); arms[1].a.rotation.set(q.a1x, 0, q.a1z); arms[0].e.rotation.x = q.e0; arms[1].e.rotation.x = q.e1;
    legs.forEach((l, i) => { l.h.rotation.set(q['h' + i], 0, q['s' + i]); l.k.rotation.x = q['k' + i]; l.f.rotation.x = q['f' + i]; });
    blink -= dt; if (blink < -.13) blink = 2 + Math.random() * 3.5; eyes.scale.y = blink < 0 ? .12 : 1;
  }
  return { rig, body, torso, head, dress, pose, packM, harnessM };
}

// ---- vehicles. Wheels are children named wheel so they can roll; steer is the front assembly.
function wheel(r, w, spokes) {
  const p = [paint(new THREE.TorusGeometry(r - w, w, 8, 26).rotateY(Math.PI / 2), '#2e2c2c'), paint(new THREE.TorusGeometry(r - w * 2.2, w * .4, 6, 26).rotateY(Math.PI / 2), '#d8d4c8'), paint(cyl(w * 1.1, w * 1.1, w * 3, 8).rotateZ(Math.PI / 2), '#8d9296')];
  for (let i = 0; i < spokes; i++) p.push(paint(new THREE.BoxGeometry(.006, (r - w * 2) * 2, .006).rotateX(i / spokes * Math.PI), '#c9c6bc')); return join(p);
}
const tube = (a, b, r, c) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return paint(cyl(r, r, L, 8).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), c); };
const BB = [0, .325, .02], CRANK = .09;
export function createBike() {
  const g = new THREE.Group(), mat = solidMaterial(), o = '#ff6c0c', M = geo => casts(new THREE.Mesh(geo, mat)), R = .27, seat = [0, .63, .12], bb = BB, hd = [0, .62, -.36];
  g.add(M(join([tube(bb, seat, .018, o), tube([0, .58, .10], hd, .02, o), tube(bb, [0, .55, -.35], .02, o), tube([.04, R, .43], bb, .012, o), tube([-.04, R, .43], bb, .012, o), tube([.04, R, .43], [0, .6, .1], .01, o), tube([-.04, R, .43], [0, .6, .1], .01, o), paint(at(sph(.1, .8, .32, 1.35), 0, .655, .13), '#5a3a26'), paint(at(new THREE.BoxGeometry(.05, .012, .34), 0, .56, .43), '#8d9296'), paint(at(new THREE.BoxGeometry(.24, .17, .2), 0, .66, .46), '#b98a52'), paint(new THREE.TorusGeometry(.285, .012, 5, 12, 2.2).rotateY(Math.PI / 2).rotateX(-.5).translate(0, R, .43), '#f2e6cf')])));
  const rear = M(wheel(R, .022, 7)); rear.position.set(0, R, .43); g.add(rear);
  const steer = new THREE.Group(); steer.position.set(0, .62, -.36); g.add(steer);
  steer.add(M(join([tube([0, 0, 0], [0, .17, .03], .014, '#8d9296'), tube([.04, 0, 0], [.04, -.35, -.09], .012, o), tube([-.04, 0, 0], [-.04, -.35, -.09], .012, o), tube([-.2, .18, .08], [.2, .18, .08], .012, '#8d9296'), tube([-.2, .18, .08], [-.24, .17, .16], .019, '#5a3a26'), tube([.2, .18, .08], [.24, .17, .16], .019, '#5a3a26'), paint(at(sph(.04), 0, .06, -.07), '#fff0c0', { glow: 1 })])));
  const front = M(wheel(R, .022, 7)); front.position.set(0, -.35, -.09); steer.add(front);
  const crank = new THREE.Group(); crank.position.set(...bb); g.add(crank); crank.add(M(join([paint(cyl(.06, .06, .012, 16).rotateZ(Math.PI / 2).translate(.05, 0, 0), '#c9c6bc'), tube([.07, 0, 0], [.07, -CRANK, 0], .009, '#8d9296'), tube([-.07, 0, 0], [-.07, CRANK, 0], .009, '#8d9296'), paint(at(new THREE.BoxGeometry(.07, .015, .06), HX + .006, -CRANK, 0), '#2e2c2c'), paint(at(new THREE.BoxGeometry(.07, .015, .06), -HX - .006, CRANK, 0), '#2e2c2c')])));
  return { group: g, wheels: [rear, front], steer, crank, R };
}
export function createScooter() {
  const g = new THREE.Group(), mat = solidMaterial(), M = geo => casts(new THREE.Mesh(geo, mat)), R = .09, d = '#3b3d40', o = '#ff6c0c';
  g.add(M(join([paint(at(new THREE.BoxGeometry(.17, .045, .62), 0, .115, .02), d), paint(at(new THREE.BoxGeometry(.13, .006, .54), 0, .141, .02), '#5a5c60'), tube([0, .12, -.28], [0, .2, -.40], .025, d), paint(at(new THREE.BoxGeometry(.09, .02, .18), 0, .2, .38), o)])));
  const rear = M(wheel(R, .024, 0)); rear.position.set(0, R, .36); g.add(rear);
  const steer = new THREE.Group(); steer.position.set(0, .2, -.40); g.add(steer); steer.add(M(join([tube([0, -.1, -.01], [0, .62, .09], .021, d), tube([0, .14, .01], [0, .2, .02], .0225, o), tube([-.21, .62, .09], [.21, .62, .09], .014, d), tube([-.21, .62, .09], [-.13, .62, .09], .021, o), tube([.13, .62, .09], [.21, .62, .09], .021, o), paint(at(sph(.026), 0, .57, .05), '#fff0c0', { glow: 1 })])));
  const front = M(wheel(R, .024, 0)); front.position.set(0, -.11, -.02); steer.add(front);
  return { group: g, wheels: [rear, front], steer, crank: null, R };
}
