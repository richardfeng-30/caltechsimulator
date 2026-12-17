// character.js: the big-headed little student, their vehicles and their rocket pack. Parts are painted geometry merged
// per joint; pose() animates them. Forward is local -z. Everyone on campus (player and passers-by) uses this rig.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial, casts } from './look.js';

export const LOOKS = {
  skin: ['#f6d2b3', '#eab98f', '#cf9466', '#a86d43', '#7b4a2d', '#55321f'],
  hair: ['#33241e', '#6b4530', '#9a6234', '#d9a552', '#b4432a', '#e9e2d4', '#3d5b8c', '#7d4a8f'],
  style: ['Swoop', 'Bob', 'Curls', 'Bun', 'Short', 'Beanie'],
  top: ['#ff7a1f', '#f2e6cf', '#3e6b5c', '#34507c', '#b8434a', '#e6b23c', '#6b4c7d', '#3a3a3e'],
  bottom: ['#3f4c63', '#7a6248', '#2f2f35', '#8a9a6a', '#c9b58f'],
};
export const DEFAULT_LOOK = { skin: 1, hair: 1, style: 0, top: 0, bottom: 0 };

const sph = (r, sx = 1, sy = 1, sz = 1, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const cap = (r, l, n = 12) => new THREE.CapsuleGeometry(r, l, 5, n);
const at = (g, x, y, z) => g.translate(x, y, z);
const join = list => { const g = mergeGeometries(list); g.computeBoundingSphere(); return g; };
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

function headGeo(L) {
  const skin = LOOKS.skin[L.skin], hair = LOOKS.hair[L.hair], p = [], H = (g, c, o) => p.push(paint(g, c, o)), style = LOOKS.style[L.style];
  H(at(sph(.37, 1, .95, .96, 28, 20), 0, .34, 0), skin); H(at(sph(.2, 1.15, .7, .9), 0, .16, -.12), skin); // skull, soft jaw
  for (const s of [-1, 1]) {
    H(at(sph(.075, .6, 1, .8, 10, 8), s * .365, .30, .02), shade(skin, .93));
    H(at(sph(.062, .78, 1.28, .42, 14, 10), s * .135, .335, -.335), '#231a1c'); H(at(sph(.021, 1, 1, .5, 8, 6), s * .135 + .02, .372, -.361), '#ffffff'); H(at(sph(.011, 1, 1, .5, 6, 5), s * .135 - .018, .31, -.361), '#ffffff');
    H(at(sph(.055, 1.15, .62, .3, 10, 8), s * .215, .232, -.292), new THREE.Color(skin).lerp(new THREE.Color('#f0776a'), .42).getStyle());
    H(at(new THREE.BoxGeometry(.085, .019, .02).rotateZ(s * -.14), s * .135, .452, -.335), shade(hair, .8));
  }
  H(at(sph(.026, 1.1, .8, .8, 10, 8), 0, .268, -.362), shade(skin, .9));
  const mouth = new THREE.TorusGeometry(.044, .0095, 6, 12, Math.PI).rotateZ(Math.PI); H(at(mouth, 0, .212, -.346), '#8e3b34');
  const shell = (r, t, tilt, y = .35, z = .015) => at(new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, t).scale(1, .97, 1).rotateX(tilt), 0, y, z);
  if (style === 'Beanie') {
    H(shell(.395, 1.36, .22), LOOKS.top[(L.top + 3) % LOOKS.top.length]); H(at(new THREE.TorusGeometry(.388, .042, 8, 28).rotateX(Math.PI / 2 + .22), 0, .43, .028), shade(LOOKS.top[(L.top + 3) % LOOKS.top.length], .82)); H(at(sph(.075), 0, .775, .1), '#f6ead2');
    for (const s of [-1, 1]) H(at(sph(.1, .6, 1.2, 1), s * .33, .27, .08), hair); H(at(sph(.3, 1, .8, .5), 0, .25, .2), hair);
  } else {
    H(shell(.398, 1.72, .62), hair);
    if (style === 'Swoop') { for (const [x, y, z, r, a] of [[-.16, .62, -.22, .17, .5], [.02, .655, -.25, .18, .25], [.18, .60, -.21, .15, -.2], [-.29, .52, -.12, .12, .8]]) H(at(sph(r, 1.25, .62, .85).rotateZ(a), x, y, z), hair); H(at(sph(.1, .8, 1.3, .8).rotateZ(-.5), .1, .76, -.02), hair); }
    if (style === 'Bob') { for (const s of [-1, 1]) H(at(sph(.19, .62, 1.55, 1.15), s * .315, .24, .05), hair); H(at(sph(.34, 1.02, .95, .62), 0, .22, .17), hair); for (let i = -2; i <= 2; i++) H(at(sph(.1, 1, .9, .6), i * .105, .555 - Math.abs(i) * .012, -.285 + Math.abs(i) * .03), hair); }
    if (style === 'Curls') for (let i = 0; i < 34; i++) { const y = 1 - i / 33 * 1.25, a = i * 2.4, s = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.sin(a) * s; if (z < -.5 && y < .45) continue; H(at(sph(.115, 1, 1, 1, 8, 6), Math.cos(a) * s * .37, .37 + y * .35, z * .36 + .02), shade(hair, .9 + (i % 4) * .07)); }
    if (style === 'Bun') { H(at(sph(.16, 1, .95, 1), 0, .80, .08), hair); H(at(new THREE.TorusGeometry(.1, .022, 6, 16).rotateX(Math.PI / 2 - .2), 0, .70, .06), LOOKS.top[L.top]); for (const s of [-1, 1]) H(at(sph(.17, 1.25, .5, .7).rotateZ(s * -.45), s * .15, .60, -.23), hair); }
    if (style === 'Short') for (let i = -3; i <= 3; i++) H(at(sph(.085, 1, .75, .9), i * .085, .60 - Math.abs(i) * .022, -.27 + Math.abs(i) * .03), hair);
  }
  return join(p);
}
function packGeo() {
  const p = [], H = (g, c, o) => p.push(paint(g, c, o)), a = '#e9e3d6', o = '#ff6c0c', d = '#4a4b4d';
  H(at(new THREE.BoxGeometry(.2, .24, .08), 0, .26, .19), d);
  for (const s of [-1, 1]) { H(at(cyl(.072, .078, .27, 14), s * .1, .27, .245), a); H(at(sph(.073, 1, .95, 1, 14, 8), s * .1, .405, .245), o); H(at(cyl(.08, .08, .035, 14), s * .1, .22, .245), o); H(at(cyl(.045, .07, .075, 12), s * .1, .10, .245), d); H(at(new THREE.BoxGeometry(.012, .13, .09), s * .185, .17, .26), o); }
  return join(p);
}
const limbGeo = (parts) => join(parts.map(([g, c]) => paint(g, c)));

export function createCharacter(look = DEFAULT_LOOK, { pack = true } = {}) {
  const mat = solidMaterial(), rig = new THREE.Group(), body = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); rig.add(body); body.add(torso); torso.add(head);
  const M = g => casts(new THREE.Mesh(g || new THREE.BufferGeometry(), mat)), J = (parent, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
  const headM = M(), torsoM = M(), packM = pack ? M(packGeo()) : null; head.add(headM); torso.add(torsoM); if (packM) { torso.add(packM); packM.visible = false; } // worn only in the air: player.js shows it
  body.position.y = .42; head.position.set(0, .43, 0);
  const arms = [-1, 1].map(s => { const a = J(torso, s * .2, .345, 0), am = M(), e = J(a, 0, -.15, 0), em = M(); a.add(am); e.add(em); return { a, am, e, em, s }; });
  const legs = [-1, 1].map(s => { const h = J(body, s * .095, 0, 0), hm = M(), k = J(h, 0, -.19, 0), km = M(), f = J(k, 0, -.175, 0), fm = M(); h.add(hm); k.add(km); f.add(fm); return { h, hm, k, km, f, fm, s }; });
  function dress(L) {
    const top = LOOKS.top[L.top], bot = LOOKS.bottom[L.bottom], skin = LOOKS.skin[L.skin], set = (m, g) => { m.geometry.dispose(); m.geometry = g; };
    set(headM, headGeo(L));
    const tp = [[at(cap(.175, .17, 18).scale(1.08, 1, .84), 0, .22, 0), top], [at(cyl(.178, .185, .05, 18).scale(1.06, 1, .86), 0, .045, 0), shade(top, .82)], [at(sph(.15, 1.15, .5, .75), 0, .40, .085), shade(top, .9)], [at(new THREE.BoxGeometry(.19, .085, .03), 0, .145, -.142), shade(top, .88)], [at(sph(.168, 1.06, .62, .86), 0, .0, 0), bot]];
    for (const s of [-1, 1]) tp.push([at(cyl(.007, .007, .12, 5), s * .045, .315, -.146), '#fff6e6'], [at(new THREE.BoxGeometry(.035, .30, .02).rotateX(-.12), s * .115, .28, -.128), '#4a4b4d']);
    set(torsoM, limbGeo(tp));
    for (const { am, em } of arms) { set(am, limbGeo([[at(cap(.064, .12), 0, -.07, 0), top]])); set(em, limbGeo([[at(cap(.057, .09), 0, -.055, 0), top], [at(cyl(.06, .06, .03), 0, -.115, 0), shade(top, .82)], [at(sph(.064, 1, 1.05, .9, 12, 9), 0, -.165, 0), skin]])); }
    for (const { hm, km, fm, s } of legs) { set(hm, limbGeo([[at(cap(.082, .11), 0, -.075, 0), bot], [at(cyl(.092, .098, .09), 0, -.145, 0), bot]])); set(km, limbGeo([[at(cap(.056, .11), 0, -.08, 0), skin], [at(cyl(.06, .058, .06), 0, -.135, 0), '#fff6e6']]));
      set(fm, limbGeo([[at(sph(.082, .92, .72, 1.42, 14, 9), 0, -.005, -.035), '#f7f0e2'], [at(new THREE.BoxGeometry(.14, .032, .235), 0, -.048, -.03), shade(top, .95)], [at(sph(.045, 1.1, .5, 1), 0, .04, -.05), shade(top, .9)]])); }
  }
  dress(look);

  // ---- poses: every channel eases toward its target, so modes blend into each other
  const ch = { by: 0, brx: 0, brz: 0, bry: 0, trx: 0, try_: 0, hrx: 0, hry: 0, hrz: 0, a0x: 0, a0z: 0, e0: 0, a1x: 0, a1z: 0, e1: 0, h0: 0, k0: 0, f0: 0, h1: 0, k1: 0, f1: 0 }, cur = { ...ch }; let blink = 0, t = Math.random() * 9;
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
  // s: { mode, phase (0..1, two steps), speed 0..1, run 0..1, air, vy, lean, steer, throw_ (0..1), carry }
  function pose(s, dt) {
    t += dt; const c = { ...ch }, p = s.phase * TAU, w = Math.min(1, s.speed), m = s.mode;
    c.by = S(t * 1.7) * .006; c.a0z = -.12; c.a1z = .12; c.e0 = c.e1 = .16; c.hry = S(t * .5) * .1 * (1 - w); c.hrz = S(t * .7) * .03;
    if (m === 'bike') {
      const q = [p, p + Math.PI]; c.by = .30; c.brx = -.42; c.hrx = .34; c.a0x = c.a1x = 1.12; c.e0 = c.e1 = .22; c.a0z = -.22; c.a1z = .22; c.brz = s.lean * .25;
      legs.forEach((_, i) => { const a = q[i]; c['h' + i] = 1.18 + S(a) * .42; c['k' + i] = -1.05 - C(a) * .42; c['f' + i] = .1; });
    } else if (m === 'scooter') {
      const push = w > .05 && s.run < .5 ? Math.max(0, S(p)) : 0, sw = s.run < .5 ? C(p) * Math.min(1, w * 2) : 0; c.by = .12 - push * .03; c.brx = -.12; c.a0x = c.a1x = .95; c.e0 = c.e1 = .55; c.h0 = .12 + push * .1; c.k0 = -.25 - push * .12; c.h1 = -.1 - sw * .55 * (push > 0 ? 1 : .5); c.k1 = -.5 + push * .3; c.hrx = .05; c.brz = s.lean * .18;
    } else if (m === 'fly') {
      const f = w; c.brx = -.15 - f * 1.0; c.hrx = .1 + f * .78; c.brz = s.lean * .5; c.a0z = -.75 + f * .3; c.a1z = .75 - f * .3; c.a0x = -.1 - f * .5; c.a1x = -.1 - f * .5; c.e0 = c.e1 = .2; const k = S(t * 3.1) * .1; c.h0 = -.05 + k; c.h1 = -.18 - k; c.k0 = -.35 - k; c.k1 = -.62 + k; c.f0 = c.f1 = -.5; c.by = S(t * 2.2) * .05;
    } else if (s.air) {
      const up = s.vy > 0; c.a0z = -1.0; c.a1z = 1.0; c.a0x = .3; c.a1x = .3; c.h0 = up ? .75 : .35; c.k0 = up ? -1.1 : -.5; c.h1 = up ? -.2 : .1; c.k1 = -.55; c.hrx = up ? .08 : -.12;
    } else if (m === 'skip') { // step-hop: the knee drives up and the same foot hops
      const a = S(p), hop = Math.abs(S(p)); c.by = (hop * .16 - .02) * w; c.brx = -.06 * w; c.brz = a * .05 * w; c.a0x = -a * 1.15 * w; c.a1x = a * 1.15 * w; c.e0 = c.e1 = .75 * w + .16; c.a0z = -.25; c.a1z = .25; c.h0 = (a > 0 ? a * 1.25 : a * .4) * w; c.k0 = (a > 0 ? -a * 1.45 : -.15) * w; c.h1 = (a < 0 ? -a * 1.25 : -a * .4) * w; c.k1 = (a < 0 ? a * 1.45 : -.15) * w; c.hrz = a * .12 * w; c.f0 = a > 0 ? -.4 * w : 0; c.f1 = a < 0 ? -.4 * w : 0;
    } else {
      const r = s.run, amp = (.62 + r * .42) * w; c.h0 = S(p) * amp; c.h1 = -S(p) * amp; c.k0 = -(.12 + Math.max(0, C(p)) * (.75 + r * .75)) * w; c.k1 = -(.12 + Math.max(0, -C(p)) * (.75 + r * .75)) * w; c.f0 = -S(p) * .25 * w; c.f1 = S(p) * .25 * w;
      c.a0x = -S(p) * (.62 + r * .5) * w; c.a1x = S(p) * (.62 + r * .5) * w; c.e0 = c.e1 = .2 + (.3 + r * .9) * w; c.by += Math.abs(C(p)) * (.028 + r * .04) * w - .012 * w; c.brx = -(.05 + r * .16) * w; c.hrx = r * .12 * w; c.try_ = S(p) * .14 * w; c.hrz += S(p) * .04 * w; c.brz = s.lean * .12 * w;
    }
    if (s.carry) { c.a0x = c.a1x = 1.35; c.e0 = c.e1 = .5; c.a0z = .12; c.a1z = -.12; c.trx = .08; }
    if (s.throw_ > 0) { const k = s.throw_; c.a0x = c.a1x = k < .45 ? 1.35 + k * 3.2 : 2.8 - (k - .45) * 4.2; c.e0 = c.e1 = .25; c.trx = k < .45 ? .28 : -.4; }
    if (s.wave > 0) { c.a1z = 2.5; c.a1x = 0; c.e1 = .5 + S(t * 13) * .45; c.hrz = -.14; }
    const k = 1 - Math.exp(-dt * (s.throw_ > 0 || m === 'bike' ? 26 : 16)); for (const n in cur) cur[n] += (c[n] - cur[n]) * k;
    const q = cur; body.position.y = .42 + q.by; body.rotation.set(q.brx, q.bry, q.brz); torso.rotation.set(q.trx, q.try_, 0); head.rotation.set(q.hrx, q.hry + (s.look || 0), q.hrz);
    arms[0].a.rotation.set(q.a0x, 0, q.a0z); arms[1].a.rotation.set(q.a1x, 0, q.a1z); arms[0].e.rotation.x = q.e0; arms[1].e.rotation.x = q.e1;
    legs.forEach((l, i) => { l.h.rotation.x = q['h' + i]; l.k.rotation.x = q['k' + i]; l.f.rotation.x = q['f' + i]; });
    blink -= dt; if (blink < -.13) blink = 2 + Math.random() * 3.5; head.scale.y = blink < 0 ? .985 : 1;
  }
  return { rig, body, torso, head, hands: arms.map(a => a.e), dress, pose, packM };
}

// ---- vehicles. Wheels are children named wheel so they can roll; steer is the front assembly.
function wheel(r, w, spokes) {
  const p = [paint(new THREE.TorusGeometry(r - w, w, 8, 26).rotateY(Math.PI / 2), '#2e2c2c'), paint(new THREE.TorusGeometry(r - w * 2.2, w * .4, 6, 26).rotateY(Math.PI / 2), '#d8d4c8'), paint(cyl(w * 1.1, w * 1.1, w * 3, 8).rotateZ(Math.PI / 2), '#8d9296')];
  for (let i = 0; i < spokes; i++) p.push(paint(new THREE.BoxGeometry(.006, (r - w * 2) * 2, .006).rotateX(i / spokes * Math.PI), '#c9c6bc')); return join(p);
}
const tube = (a, b, r, c) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return paint(cyl(r, r, L, 8).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), c); };
export function createBike() {
  const g = new THREE.Group(), mat = solidMaterial(), o = '#ff6c0c', M = geo => casts(new THREE.Mesh(geo, mat)), R = .27, seat = [0, .66, .12], bb = [0, .27, .03], hd = [0, .62, -.36];
  g.add(M(join([tube(bb, seat, .018, o), tube([0, .60, .10], hd, .02, o), tube(bb, [0, .55, -.35], .02, o), tube([.04, R, .43], bb, .012, o), tube([-.04, R, .43], bb, .012, o), tube([.04, R, .43], [0, .6, .1], .01, o), tube([-.04, R, .43], [0, .6, .1], .01, o), paint(at(sph(.1, .8, .32, 1.35), 0, .69, .13), '#5a3a26'), paint(at(new THREE.BoxGeometry(.05, .012, .34), 0, .56, .43), '#8d9296'), paint(at(new THREE.BoxGeometry(.24, .17, .2), 0, .66, .46), '#b98a52'), paint(new THREE.TorusGeometry(.285, .012, 5, 12, 2.2).rotateY(Math.PI / 2).rotateX(-.5).translate(0, R, .43), '#f2e6cf')])));
  const rear = M(wheel(R, .022, 7)); rear.position.set(0, R, .43); g.add(rear);
  const steer = new THREE.Group(); steer.position.set(0, .62, -.36); g.add(steer);
  steer.add(M(join([tube([0, 0, 0], [0, .17, .03], .014, '#8d9296'), tube([.04, 0, 0], [.04, -.35, -.09], .012, o), tube([-.04, 0, 0], [-.04, -.35, -.09], .012, o), tube([-.2, .18, .08], [.2, .18, .08], .012, '#8d9296'), tube([-.2, .18, .08], [-.24, .17, .16], .019, '#5a3a26'), tube([.2, .18, .08], [.24, .17, .16], .019, '#5a3a26'), paint(at(sph(.04), 0, .06, -.07), '#fff0c0', { glow: 1 })])));
  const front = M(wheel(R, .022, 7)); front.position.set(0, -.35, -.09); steer.add(front);
  const crank = new THREE.Group(); crank.position.set(...bb); g.add(crank); crank.add(M(join([paint(cyl(.06, .06, .012, 16).rotateZ(Math.PI / 2).translate(.05, 0, 0), '#c9c6bc'), tube([.07, 0, 0], [.07, -.11, 0], .009, '#8d9296'), tube([-.07, 0, 0], [-.07, .11, 0], .009, '#8d9296'), paint(at(new THREE.BoxGeometry(.07, .015, .06), .11, -.11, 0), '#2e2c2c'), paint(at(new THREE.BoxGeometry(.07, .015, .06), -.11, .11, 0), '#2e2c2c')])));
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
