// player.js: movement, collision and the camera. Modes: walk, skip, bike, scooter, fly. Yaw 0 faces north (-z);
// forward = (-sin yaw, 0, -cos yaw). Step and wheel phase advance by distance, never by time.
import * as THREE from 'three';
import { inside, closest } from './geom.js';
import { roofAt } from './buildings.js';
import { createBike, createScooter } from './character.js';
import { createFlame } from './flame.js';
import { overWater, stir } from './water.js';

const R = .3, STEP = .55, TALL = 1.5, G = 19;
//            speed, fast, acceleration, turn rate, metres per cycle (slow, fast), camera distance
export const MODES = {
  walk:    { v: 3.1, f: 7.2, a: 22, t: 12, c: [1.75, 3.3], d: 4.5 },
  skip:    { v: 4.6, f: 6.8, a: 16, t: 9,  c: [3.1, 4.2],  d: 4.7 },
  bike:    { v: 8.5, f: 14,  a: 7,  t: 3.2, c: [5.4, 6.5], d: 5.2 },
  scooter: { v: 7.0, f: 11,  a: 8,  t: 4.2, c: [5, 6],     d: 4.8 },
  fly:     { v: 13,  f: 34,  a: 16, t: 3.4, c: [1, 1],     d: 6.4 },
};

export function createPlayer({ camera, input, heightAt, buildings, character, scene, fx, on }) {
  const pos = new THREE.Vector3(), vel = new THREE.Vector3(), rig = character.rig, bike = createBike(), scooter = createScooter(); scene.add(rig, bike.group, scooter.group); bike.group.visible = scooter.group.visible = false;
  const st = { mode: 'walk', last: 'walk', yaw: 0, camYaw: 0, camPitch: -.1, ground: true, phase: 0, dist: 4, zoom: 1, lean: 0, speed: 0, airT: 0, fuel: 1, shake: 0, boost: 1, carry: false, throw_: 0, wave: 0, frozen: false, peak: 0, floorY: 0, look: 0, steer: 0, hid: 0, brake: false, back: false };
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), want = new THREE.Vector3(), tmp = new THREE.Vector3(), pivot = new THREE.Vector3(), eye = new THREE.Vector3(), cam = new THREE.Vector3();
  const floorAt = (x, z, y) => { let f = heightAt(x, z); for (const b of buildings.grid.at(x, z)) { if (!inside(b.rings, x, z)) continue; const t = roofAt(b, x, z); if (t > f && (t <= y + STEP || (!b.solid && y > b.top - .6))) f = t; } return f; };
  function collide() {
    let hit = false;
    for (const b of buildings.grid.at(pos.x, pos.z)) hit = push(b) || hit;
    for (const [dx, dz] of [[R, 0], [-R, 0], [0, R], [0, -R]]) for (const b of buildings.grid.at(pos.x + dx, pos.z + dz)) hit = push(b) || hit;
    return hit;
  }
  function push(b) {
    if (b.solid ? pos.y > b.top - STEP || pos.y + TALL < b.base : pos.y > b.top - STEP) return false; const [x0, z0, x1, z1] = b.box; if (pos.x < x0 - R || pos.x > x1 + R || pos.z < z0 - R || pos.z > z1 + R) return false;
    let best = null; for (const r of b.rings) for (let i = 0; i < r.length; i++) { const c = closest(pos.x, pos.z, ...r[i], ...r[(i + 1) % r.length]); if (!best || c[2] < best[2]) best = c; }
    const d = Math.sqrt(best[2]), into = inside(b.rings, pos.x, pos.z); if (!into && d >= R) return false; const s = into ? -1 : 1, nx = (pos.x - best[0]) / (d || 1) * s, nz = (pos.z - best[1]) / (d || 1) * s; pos.x = best[0] + nx * R; pos.z = best[1] + nz * R;
    const vn = vel.x * nx + vel.z * nz; if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; } return true;
  }
  const solid = (x, y, z) => { if (y < heightAt(x, z) + .22) return true; for (const b of buildings.grid.at(x, z)) if ((b.solid ? y < b.top + .12 && y > b.base : y < b.top + .9 && y < roofAt(b, x, z) + .25) && (!b.solid || b.top - b.base > 1.2) && inside(b.rings, x, z)) return true; return false; };
  function setMode(m) {
    if (m === st.mode) return; if (st.carry && (m === 'bike' || m === 'scooter')) return on.say?.('Both hands are on the pumpkin'); const was = st.mode; st.mode = m; if (m !== 'fly') st.last = m; bike.group.visible = m === 'bike'; scooter.group.visible = m === 'scooter'; st.phase = 0;
    if (m === 'fly') { burst = 1; st.ground = false; st.airT = 0; on.ignite?.(); if (vel.y < 2) vel.y = Math.max(vel.y, 0) + 3.2; } else if (was === 'fly') on.cut?.(); if (m === 'bike') on.bell?.(); on.mode?.(m);
  }
  const flame = createFlame([-1, 1].map(s => [s * .1, .075, .245])), drag = new THREE.Vector3(), axis = new THREE.Vector3(), turned = new THREE.Quaternion(), was = [new THREE.Vector3(), new THREE.Vector3()]; character.torso.add(flame.mesh);
  let burst = 0, gap = 0, wash = 0;
  function jet(dt, thrust, on) { // the flame follows the pack; a thin veil of vapour hangs in the air behind it
    character.torso.getWorldQuaternion(turned); drag.copy(vel).multiplyScalar(-.022).applyQuaternion(turned.invert()); drag.z = Math.max(.15, drag.z + .13); drag.x *= .6; flame.update(dt, on, thrust, drag); if (!on) return;
    axis.set(0, -1, .16).transformDirection(character.torso.matrixWorld); const sp = vel.length(), step = .15 + sp * .007, life = Math.min(1.1, 4 / (sp + 2.6)); gap += (sp + 3.4) * dt; // at speed they are gone before they reach the camera
    const n = Math.min(8, Math.floor(gap / step)); if (n) gap %= step;
    for (const s of [0, 1]) { tmp.set((s * 2 - 1) * .1, .075, .245).applyMatrix4(character.torso.matrixWorld).addScaledVector(axis, flame.long * .8); const b = was[s]; if (b.distanceToSquared(tmp) > 9) b.copy(tmp); const v = { x: axis.x * 2.4 + vel.x * .12, y: axis.y * 2.4 - .5, z: axis.z * 2.4 + vel.z * .12 };
      for (let k = 1; k <= n; k++) fx.emit({ p: want.copy(b).lerp(tmp, k / n), v, spread: .3, color: '#e9e5de', size: .2 + thrust * .05, grow: 1.5 + life * 1.5, life, a: .13 + Math.min(.08, sp * .01), drag: 2.2, kind: 'vapour' }, 1);
      if (Math.random() < dt * 26 * thrust) fx.emit({ p: tmp, v: { x: axis.x * 5 + vel.x * .4, y: axis.y * 5, z: axis.z * 5 + vel.z * .4 }, spread: 1.5, color: ['#ffd27a', '#ff9a3c'], hdr: 4, size: .045, life: .35, kind: 'glow', g: 4 }, 1); b.copy(tmp); }
    const y = st.floorY, h = pos.y - y; if (burst) { fx.emit({ p: { x: pos.x, y: pos.y + .1, z: pos.z }, v: { x: 0, y: -.4, z: 0 }, spread: 2.4, flat: .2, color: '#e9e5de', size: .5, grow: 2.2, life: .9, a: .3, drag: 2.6, kind: 'vapour' }, 20); burst = 0; }
    if (h < 3 && (wash += dt * (3.4 - h)) > .1) { wash = 0; const a = Math.random() * 6.283, c = Math.cos(a), d = Math.sin(a), k = 1 - h / 3, wet = overWater(pos.x, pos.z, y); // the blast spreads over the ground, or whips up the water
      if (wet) { stir.add(pos.x, pos.z, k * 1.4); fx.emit({ p: { x: pos.x + c * .5, y: y + .1, z: pos.z + d * .5 }, v: { x: c * 2.4, y: 1.6 * k + .5, z: d * 2.4 }, spread: .7, color: '#ffffff', size: .045, life: .6, g: 8, kind: 'drop' }, 5); } else fx.emit({ p: { x: pos.x + c * .4, y: y + .12, z: pos.z + d * .4 }, v: { x: c * 3.4, y: .25, z: d * 3.4 }, spread: .4, flat: .3, color: '#e0d3ba', size: .4, grow: 2.4, life: .8, a: .26 * k + .06, drag: 3, kind: 'vapour' }, 2); }
  }
  function update(dt) {
    if (!(dt > 0)) return 0; // no time, no change: speeds divide by dt, and one 0 / 0 would stick in the pose and the camera for good
    dt = Math.min(dt, .05); input.poll(); const M = MODES[st.mode], free = !st.frozen;
    st.camYaw -= input.lookX; st.camPitch = Math.min(.95, Math.max(-1.35, st.camPitch - input.lookY)); st.zoom = Math.min(2.2, Math.max(.55, st.zoom + input.zoom)); input.lookX = input.lookY = input.zoom = 0;
    for (const m of ['walk', 'skip', 'bike', 'scooter']) if (input.hit(m) && free) setMode(m === st.mode ? 'walk' : m);
    if (input.hit('fly') && free) setMode(st.mode === 'fly' ? (st.last === 'fly' ? 'walk' : st.last) : 'fly'); if (input.hit('wave')) { st.wave = 1.6; on.wave?.(); } if (input.hit('bell') && (st.mode === 'bike' || st.mode === 'scooter')) on.bell?.();
    const jump = input.hit('jump') && free; fwd.set(-Math.sin(st.camYaw), 0, -Math.cos(st.camYaw)); right.set(-fwd.z, 0, fwd.x);
    const ix = free ? input.x : 0, iy = free ? input.y : 0, mag = Math.hypot(ix, iy), fly = st.mode === 'fly', wheels = st.mode === 'bike' || st.mode === 'scooter', top = (input.run ? M.f : M.v) * st.boost; let thrust = 0, roll = false;
    if (fly) {
      want.copy(fwd).multiplyScalar(iy * Math.cos(st.camPitch)).addScaledVector(right, ix); want.y = iy * Math.sin(st.camPitch) + (free && input.up ? .85 : 0) - (free && input.down ? .85 : 0); thrust = Math.min(1, want.length()) * (input.run ? 1 : .55);
      want.multiplyScalar(top); vel.lerp(want, 1 - Math.exp(-dt * (mag > .05 || input.up || input.down ? 2.1 : 1.5))); if (pos.y > 260) vel.y = Math.min(vel.y, 0);
      if (mag > .1) turn(Math.atan2(-vel.x, -vel.z), dt * M.t);
    } else if (wheels) { // steer: a vehicle only goes where it points
      const s0 = -vel.x * Math.sin(st.yaw) - vel.z * Math.cos(st.yaw); let s = s0; const target = mag * top, aim = mag > .08 ? Math.atan2(-(fwd.x * iy + right.x * ix), -(fwd.z * iy + right.z * ix)) : st.yaw; let d = wrap(aim - st.yaw); const k = Math.max(0, Math.cos(d));
      // a bike or scooter rolls on by itself, easing down from a sprint to cruising speed, until S brakes or something is in the way. S turns round only once stopped and pressed again
      const back = iy < -.5 && Math.abs(ix) < .35; st.brake = back && (st.brake || !st.back && s > .6 && Math.abs(d) > 2); st.back = back; roll = free && mag <= .08 && s > .6 && st.speed > .3;
      if (st.brake) { s = Math.max(0, s - (st.ground ? M.a * 1.5 * dt : 0)); d = 0; } else if (roll) { if (st.ground) s = Math.max(Math.min(s, M.v * st.boost), s - 1.6 * dt); }
      if (st.ground) { if (!st.brake && !roll) s += THREE.MathUtils.clamp(target * (.25 + .75 * k) - s, -M.a * 1.9 * dt, M.a * dt); const rate = M.t * (1 - .45 * Math.min(1, s / M.f)); st.yaw = wrap(st.yaw + THREE.MathUtils.clamp(d * 4, -rate, rate) * dt); st.steer += (THREE.MathUtils.clamp(d, -.55, .55) - st.steer) * Math.min(1, dt * 8); vel.x = -Math.sin(st.yaw) * s; vel.z = -Math.cos(st.yaw) * s; }
    } else {
      want.copy(fwd).multiplyScalar(iy).addScaledVector(right, ix).multiplyScalar(top); const a = st.ground ? M.a : 7, dx = want.x - vel.x, dz = want.z - vel.z, l = Math.hypot(dx, dz), m = Math.min(l, (mag < .05 && st.ground ? a * 1.4 : a) * dt * (1 + l * .12)); if (l > 1e-4) { vel.x += dx / l * m; vel.z += dz / l * m; } if (mag > .08) turn(Math.atan2(-want.x, -want.z), dt * M.t);
    }
    if (jump) { if (st.ground) { vel.y = wheels ? 5.6 : 6.6; st.ground = false; st.airT = 0; on.jump?.(); } else if (!fly) setMode('fly'); }
    if (!fly && !st.ground) vel.y -= G * dt;
    // move in short steps so fast flight cannot tunnel
    const dist = vel.length() * dt, n = Math.max(1, Math.ceil(dist / .22)), x0 = pos.x, z0 = pos.z; let f = 0, bump = false;
    for (let i = 0; i < n; i++) { const py = pos.y; pos.addScaledVector(vel, dt / n); bump = collide() || bump; f = floorAt(pos.x, pos.z, Math.max(py, pos.y));
      if (pos.y <= f) { const hard = -vel.y; pos.y = f; if (!st.ground || fly) { if (fly ? !input.up && (mag < .1 || vel.y < -1) : true) { if (fly) setMode(st.last === 'fly' ? 'walk' : st.last); st.ground = true; if (st.airT > .12) on.land?.(hard); st.airT = 0; } } vel.y = Math.max(0, vel.y); }
      else if (st.ground) { if (pos.y - f < STEP && vel.y <= 0) pos.y = f; else { st.ground = false; st.airT = 0; } } }
    if (!st.ground) st.airT += dt; st.floorY = f; const lim = 705; pos.x = THREE.MathUtils.clamp(pos.x, -lim, lim); pos.z = THREE.MathUtils.clamp(pos.z, -lim, lim); if (bump && wheels && st.speed > 7) { vel.multiplyScalar(.4); st.shake = .25; on.bump?.(); }
    const moved = Math.hypot(pos.x - x0, pos.z - z0); st.speed = moved / dt; const run = THREE.MathUtils.clamp((st.speed - M.v * 1.1) / (M.f - M.v * 1.1), 0, 1), before = st.phase;
    if ((st.ground || wheels) && !roll && !st.brake) { st.phase = (st.phase + moved / (M.c[0] + (M.c[1] - M.c[0]) * run)) % 1; if (st.ground && !wheels && moved > .001 && (Math.floor(before * 2) !== Math.floor(st.phase * 2))) on.step?.(st.mode, run); }
    const yawRate = wrap(st.yaw - (st.py ?? st.yaw)) / dt; st.py = st.yaw; st.lean += (THREE.MathUtils.clamp(yawRate * .22, -1, 1) * Math.min(1, st.speed / 5) - st.lean) * Math.min(1, dt * 7); st.wave = Math.max(0, st.wave - dt);
    // the body
    const v = st.mode === 'bike' ? bike : st.mode === 'scooter' ? scooter : null; rig.position.copy(pos); rig.rotation.set(0, st.yaw, 0);
    if (v) { const a = heightOn(-.5), b = heightOn(.5), tilt = st.ground ? Math.atan2(a - b, 1) : THREE.MathUtils.clamp(vel.y * .04, -.3, .3); v.group.position.copy(pos); v.group.rotation.set(tilt, st.yaw, st.lean * .3, 'YXZ'); rig.rotation.set(tilt, st.yaw, st.lean * .3, 'YXZ'); for (const w of v.wheels) w.rotation.x -= moved / v.R; v.steer.rotation.y = st.steer; if (v.crank) v.crank.rotation.x = -st.phase * Math.PI * 2; }
    const pk = character.packM; pk.scale.setScalar(THREE.MathUtils.clamp((pk.visible ? pk.scale.x : 0) + (st.mode === 'fly' ? dt : -dt) * 7, 0, 1)); pk.visible = pk.scale.x > 0; // the rocket pack pops on for a flight and off after it
    character.pose({ mode: st.mode, phase: st.phase, speed: fly ? Math.min(1, st.speed / 16) : Math.min(1, st.speed / (M.v * .7)), run, air: !st.ground, vy: vel.y, lean: st.lean, steer: st.steer, coast: roll || st.brake, carry: st.carry, throw_: st.throw_, wave: st.wave, look: THREE.MathUtils.clamp(wrap(st.camYaw - st.yaw), -.6, .6) * (mag < .1 && !fly && Math.abs(wrap(st.camYaw - st.yaw)) < 1.6 ? .7 : 0) }, dt); rig.updateMatrixWorld(true); jet(dt, thrust, st.mode === 'fly');
    if (free) follow(dt, M, run, moved, fly, wheels, mag); return thrust;
  }
  const heightOn = d => st.floorY === undefined ? 0 : floorAt(pos.x - Math.sin(st.yaw) * -d, pos.z - Math.cos(st.yaw) * -d, pos.y);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), turn = (a, k) => { st.yaw = wrap(st.yaw + wrap(a - st.yaw) * Math.min(1, k)); };
  // Where the appearance camera can stand: the facing nearest the present one with d metres of clear view, or else the longest view there is.
  // `drawn` is checked too: landmark planting has no collision but still hides them.
  const ray = new THREE.Raycaster();
  function stage(d, trees, drawn) {
    const y = st.mode === 'fly' ? pos.y : st.floorY, near = trees.filter(t => Math.hypot(t.x - pos.x, t.z - pos.z) < d + 1), low = (x, h, z) => buildings.grid.at(x, z).some(b => b.solid && h < b.top && h > b.base && inside(b.rings, x, z));
    const open = a => { for (let s = .35; s <= d + .3; s += .15) { const x = pos.x - Math.sin(a) * s, z = pos.z - Math.cos(a) * s, k = s / d; if (solid(x, y + .72 + .28 * k, z) || low(x, y + .12 + .88 * k, z) || (s > .8 && near.some(t => Math.hypot(t.x - x, t.z - z) < .75 * t.s))) return Math.max(0, s - .35); } let m = d; for (const h of [.2, .85]) { want.set(pos.x, y + h, pos.z); tmp.set(pos.x - Math.sin(a) * d, y + 1, pos.z - Math.cos(a) * d).sub(want); ray.near = .3; ray.far = tmp.length(); ray.set(want, tmp.normalize()); const hit = ray.intersectObject(drawn, true)[0]; if (hit) m = Math.min(m, Math.max(0, hit.distance - .35)); } return m; };
    let best = { yaw: st.yaw, d: 0 }; for (let k = 0; k < 13 && best.d < d; k++) { const yaw = wrap(st.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .52), c = Math.min(open(yaw - .57), open(yaw - .35), open(yaw - .13)); if (c > best.d + .01) best = { yaw, d: c }; } // the camera drifts between -.57 and -.13
    best.d = Math.max(1.5, best.d); return best;
  }
  let py = null;
  function follow(dt, M, run, moved, fly, wheels, mag) {
    if ((wheels || fly) && mag > .2 && Math.abs(input.x) < .9) st.camYaw = wrap(st.camYaw + wrap(st.yaw - st.camYaw) * Math.min(1, dt * (wheels ? .9 : 0)));
    const ey = pos.y + (st.mode === 'bike' ? 1.55 : 1.42); py = py === null || Math.abs(ey - py) > 5 ? ey : py + (ey - py) * Math.min(1, dt * (fly ? 14 : 11)); // steps and kerbs do not jolt the view
    const side = (camera.aspect < 1 ? .12 : .5) * Math.min(1, st.dist / 2.2); pivot.set(pos.x + Math.cos(st.camYaw) * side, py, pos.z - Math.sin(st.camYaw) * side); if (solid(pivot.x, pivot.y, pivot.z)) pivot.set(pos.x, py, pos.z);
    const cp = Math.cos(st.camPitch), sp = Math.sin(st.camPitch), full = M.d * st.zoom * (1 + run * .12) * (camera.aspect < 1 ? 1.5 : 1); eye.set(Math.sin(st.camYaw) * cp, -sp, Math.cos(st.camYaw) * cp); let open = full; for (let t = .3; t <= full + .25; t += .18) if (solid(pivot.x + eye.x * t, pivot.y + eye.y * t, pivot.z + eye.z * t)) { open = Math.max(.35, t - .35); break; }
    // the line above starts beside the player, so a thin column can still stand in front of them: if it does for a moment, come round it
    tmp.copy(pivot).addScaledVector(eye, full); tmp.x -= pos.x; tmp.y -= pos.y + .8; tmp.z -= pos.z; const L = tmp.length(); let clear = full; for (let t = .5; t < L - .2; t += .18) { const k = t / L; if (solid(pos.x + tmp.x * k, pos.y + .8 + tmp.y * k, pos.z + tmp.z * k)) { clear = t - .35; break; } }
    st.hid = clear > 1.1 && clear < open - .6 ? st.hid + dt : 0; if (st.hid > .35) open = clear;
    st.dist = open < st.dist ? open : st.dist + (open - st.dist) * Math.min(1, dt * 2.6); cam.copy(pivot).addScaledVector(eye, st.dist); st.shake = Math.max(0, st.shake - dt * 1.6); const k = st.shake * st.shake; camera.position.copy(cam); if (k > 0) camera.position.add(tmp.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(k * .7));
    camera.rotation.set(st.camPitch, st.camYaw, fly ? st.lean * -.07 : 0, 'YXZ'); rig.visible = st.dist > .9; bike.group.visible = st.mode === 'bike' && rig.visible; scooter.group.visible = st.mode === 'scooter' && rig.visible;
    const fov = (camera.aspect < 1 ? 74 : 54) + (moved > 0 ? run * (fly ? 14 : 6) : 0); if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
  return { pos, vel, rig, state: st, update, setMode, stage, floorAt, solid, bike, scooter,
    go(x, z, y) { pos.set(x, y ?? heightAt(x, z), z); vel.set(0, 0, 0); st.ground = y === undefined; py = null; st.dist = 2; }, look(yaw, pitch = st.camPitch) { st.camYaw = yaw; st.yaw = yaw; st.camPitch = pitch; } };
}
