// player.js: movement, collision and the camera. Modes: walk, skip, bike, scooter, fly; leaving fly in mid-air opens a parachute. Yaw 0 faces north (-z);
// forward = (-sin yaw, 0, -cos yaw). Step and wheel phase advance by distance, never by time.
import * as THREE from "three";
import { inside, closest } from "./geom.js";
import { roofAt } from "./buildings.js";
import { createBike, createScooter, createParachute } from "./character.js";
import { createFlame } from "./flame.js";
import { overWater, stir } from "./water.js";

const R = 0.3,
  STEP = 0.55,
  TALL = 1.5,
  G = 19;
//            speed, fast, acceleration, turn rate, metres per cycle (slow, fast), camera distance
export const MODES = {
  walk: { v: 3.1, f: 7.2, a: 22, t: 12, c: [1.75, 3.3], d: 4.5 },
  skip: { v: 4.6, f: 6.8, a: 16, t: 9, c: [3.1, 4.2], d: 4.7 },
  bike: { v: 8.5, f: 14, a: 7, t: 3.2, c: [5.4, 6.5], d: 5.2 },
  scooter: { v: 7.0, f: 11, a: 8, t: 4.2, c: [5, 6], d: 4.8 },
  fly: { v: 13, f: 34, a: 16, t: 3.4, c: [1, 1], d: 6.4 },
};

export function createPlayer({
  camera,
  input,
  heightAt,
  buildings,
  character,
  scene,
  fx,
  on,
}) {
  const pos = new THREE.Vector3(),
    vel = new THREE.Vector3(),
    rig = character.rig,
    bike = createBike(),
    scooter = createScooter();
  scene.add(rig, bike.group, scooter.group);
  bike.group.visible = scooter.group.visible = false;
  const st = {
    mode: "walk",
    last: "walk",
    yaw: 0,
    camYaw: 0,
    camPitch: -0.1,
    ground: true,
    phase: 0,
    dist: 4,
    zoom: 1,
    lean: 0,
    speed: 0,
    airT: 0,
    fuel: 1,
    shake: 0,
    boost: 1,
    carry: false,
    throw_: 0,
    wave: 0,
    frozen: false,
    peak: 0,
    floorY: 0,
    look: 0,
    steer: 0,
    hid: 0,
    brake: false,
    back: false,
    chute: false,
  };
  const fwd = new THREE.Vector3(),
    right = new THREE.Vector3(),
    want = new THREE.Vector3(),
    tmp = new THREE.Vector3(),
    pivot = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    cam = new THREE.Vector3();
  const floorAt = (x, z, y) => {
    let f = heightAt(x, z);
    for (const b of buildings.grid.at(x, z)) {
      if (!inside(b.rings, x, z)) continue;
      const t = roofAt(b, x, z);
      if (t > f && (t <= y + STEP || (!b.solid && y > b.top - 0.6))) f = t;
    }
    return f;
  };
  function collide() {
    let hit = false;
    for (const b of buildings.grid.at(pos.x, pos.z)) hit = push(b) || hit;
    for (const [dx, dz] of [
      [R, 0],
      [-R, 0],
      [0, R],
      [0, -R],
    ])
      for (const b of buildings.grid.at(pos.x + dx, pos.z + dz))
        hit = push(b) || hit;
    return hit;
  }
  function push(b) {
    if (
      b.solid
        ? pos.y > b.top - STEP || pos.y + TALL < b.base
        : pos.y > b.top - STEP
    )
      return false;
    const [x0, z0, x1, z1] = b.box;
    if (pos.x < x0 - R || pos.x > x1 + R || pos.z < z0 - R || pos.z > z1 + R)
      return false;
    let best = null;
    for (const r of b.rings)
      for (let i = 0; i < r.length; i++) {
        const c = closest(pos.x, pos.z, ...r[i], ...r[(i + 1) % r.length]);
        if (!best || c[2] < best[2]) best = c;
      }
    const d = Math.sqrt(best[2]),
      into = inside(b.rings, pos.x, pos.z);
    if (!into && d >= R) return false;
    const s = into ? -1 : 1,
      nx = ((pos.x - best[0]) / (d || 1)) * s,
      nz = ((pos.z - best[1]) / (d || 1)) * s;
    pos.x = best[0] + nx * R;
    pos.z = best[1] + nz * R;
    const vn = vel.x * nx + vel.z * nz;
    if (vn < 0) {
      vel.x -= vn * nx;
      vel.z -= vn * nz;
    }
    return true;
  }
  const solid = (x, y, z) => {
    if (y < heightAt(x, z) + 0.22) return true;
    for (const b of buildings.grid.at(x, z))
      if (
        (b.solid
          ? y < b.top + 0.12 && y > b.base
          : y < b.top + 0.9 && y < roofAt(b, x, z) + 0.25) &&
        (!b.solid || b.top - b.base > 1.2) &&
        inside(b.rings, x, z)
      )
        return true;
    return false;
  };
  function setMode(m) {
    if (m === st.mode) return;
    if (st.carry && (m === "bike" || m === "scooter"))
      return on.say?.("Both hands are on the pumpkin");
    const was = st.mode;
    st.mode = m;
    if (m !== "fly") st.last = m;
    st.phase = 0;
    if (m === "fly") {
      shut("cut");
      burst = 1;
      st.ground = false;
      st.airT = 0;
      on.ignite?.();
      if (vel.y < 2) vel.y = Math.max(vel.y, 0) + 3.2;
    } else if (was === "fly") {
      on.cut?.();
      if (!st.ground && pos.y - floorAt(pos.x, pos.z, pos.y) > 2.5) unfurl();
    }
    bike.group.visible = m === "bike" && !st.chute;
    scooter.group.visible = m === "scooter" && !st.chute;
    if (m === "bike" && !st.chute) on.bell?.();
    on.mode?.(m);
  }
  // ---- the parachute. It opens when the rocket is switched off in mid-air, lets you down at SINK metres a second and steers a little; a bike or scooter waits until you are down.
  // fill: how far it has opened (0..1). After that it either sinks to the ground where you landed or is cut loose (`drop`), and stays where it was let go.
  const chute = createParachute(),
    sw = { x: 0, z: 0, vx: 0, vz: 0 },
    SINK = 4.2,
    ease = (x) => x * x * (3 - 2 * x),
    over = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2,
    link = [new THREE.Vector3(), new THREE.Vector3()],
    rod = new THREE.Vector3(),
    turn4 = new THREE.Matrix4(),
    UP = new THREE.Vector3(0, 1, 0);
  scene.add(chute.group, chute.lines);
  let fill = 0,
    drop = null,
    dropT = 0,
    hung = 0,
    swing = 0;
  const pv = new THREE.Vector3();
  function unfurl() {
    st.chute = true;
    fill = 0;
    drop = null;
    swing = 0;
    pv.copy(vel);
    chute.canopy.rotation.set(0, 0, 0);
    on.chute?.(true);
  }
  function shut(how) {
    if (!st.chute) return;
    st.chute = false;
    chute.lines.visible = false;
    drop = how === "gone" ? null : how;
    dropT = 0;
    if (!drop) chute.group.visible = false;
    on.chute?.(false, how);
    if (how === "land" && st.mode === "bike") on.bell?.();
  }
  function rope(i, a, b, w) {
    rod.subVectors(b, a);
    const L = rod.length() || 1e-3;
    turned.setFromUnitVectors(UP, rod.divideScalar(L));
    chute.lines.setMatrixAt(i, turn4.compose(a, turned, rod.set(w, L, w)));
  }
  function canopy(dt) {
    const g = chute.group,
      c = chute.canopy,
      hm = character.harnessM;
    hung += ((st.chute ? 1 : 0) - hung) * Math.min(1, dt * 3.2);
    if (hm) {
      hm.scale.setScalar(
        THREE.MathUtils.clamp(
          (hm.visible ? hm.scale.x : 0) + (st.chute ? dt : -dt) * 7,
          0,
          1,
        ),
      );
      hm.visible = hm.scale.x > 0;
    }
    if (st.chute) {
      // it streams up out of the pack, then fills
      fill = Math.min(1, fill + dt / 0.65);
      swing += dt;
      const rise = ease(Math.min(1, fill / 0.5)),
        b = over(THREE.MathUtils.clamp((fill - 0.22) / 0.78, 0, 1)),
        air = Math.sin(swing * 2.3) * 0.018,
        wide = (0.09 + 0.91 * b) * (1 + air);
      g.visible = true;
      g.position.copy(rig.position);
      g.rotation.copy(rig.rotation);
      c.position.set(
        Math.sin(swing * 0.9) * 0.05 * b,
        1.15 + (chute.up - 1.15) * rise,
        0.22 * (1 - rise),
      );
      c.rotation.set(
        -sw.x * 0.5 + Math.sin(swing * 1.7) * 0.03,
        0,
        -sw.z * 0.5 + Math.sin(swing * 1.25 + 1) * 0.035,
      );
      c.scale.set(wide, (1.5 - 0.5 * b) * (1 - air), wide);
      g.updateMatrixWorld(true);
      for (const i of [0, 1]) {
        const s = i ? 1 : -1;
        link[i]
          .set(s * chute.hand[0], chute.hand[1], chute.hand[2])
          .applyMatrix4(rig.matrixWorld);
        rope(
          chute.n + i,
          tmp
            .set(s * chute.strap[0], chute.strap[1], chute.strap[2])
            .applyMatrix4(character.torso.matrixWorld),
          link[i],
          2.1,
        );
      }
      chute.rim.forEach((r, k) =>
        rope(
          k,
          link[r.x > 0 ? 1 : 0],
          tmp.copy(r).applyMatrix4(c.matrixWorld),
          1,
        ),
      );
      chute.lines.instanceMatrix.needsUpdate = true;
      chute.lines.visible = rig.visible;
    } else if (drop) {
      // let go: on the ground it tips over and folds up beside you, in the air it streams away
      dropT += dt;
      const land = drop === "land",
        k = Math.min(1, dropT / (land ? 0.95 : 0.4)),
        e = ease(k),
        gone = 1 - ease(THREE.MathUtils.clamp((k - 0.7) / 0.3, 0, 1));
      if (land) {
        c.position.y += (0.2 - c.position.y) * Math.min(1, dt * 3.2);
        c.position.x += dt * 6.5 * (1 - k);
        c.position.z += dt * 1.2 * (1 - k);
        c.rotation.z += (-0.45 - c.rotation.z) * Math.min(1, dt * 5.5);
        c.scale.set(
          (1 + 0.14 * e) * gone,
          (1 - 0.86 * e) * gone,
          (1 + 0.14 * e) * gone,
        );
      } else {
        c.position.y += dt * 2.2;
        c.position.z += dt * 2.5;
        c.scale.set(
          (1 - 0.8 * e) * gone,
          (1 + 0.3 * e) * gone,
          (1 - 0.8 * e) * gone,
        );
      }
      if (k >= 1) {
        drop = null;
        g.visible = false;
      }
    }
    // the body swings under it: toward the way it is being pulled, and a little all the time
    const ax = (vel.x - pv.x) / dt,
      az = (vel.z - pv.z) / dt,
      sn = Math.sin(st.yaw),
      cs = Math.cos(st.yaw),
      lim = THREE.MathUtils.clamp,
      on_ = st.chute ? 1 : 0;
    pv.copy(vel);
    const tx =
        on_ *
        (lim((ax * sn + az * cs) * 0.03, -0.42, 0.42) +
          Math.sin(swing * 1.3) * 0.035),
      tz =
        on_ *
        (lim((az * sn - ax * cs) * 0.03, -0.42, 0.42) +
          Math.sin(swing * 1.05 + 1) * 0.05),
      w = on_ ? 9 : 60,
      d = on_ ? 1.7 : 14;
    sw.vx += ((tx - sw.x) * w - sw.vx * d) * dt;
    sw.vz += ((tz - sw.z) * w - sw.vz * d) * dt;
    sw.x += sw.vx * dt;
    sw.z += sw.vz * dt;
    if (
      !on_ &&
      Math.abs(sw.x) + Math.abs(sw.z) + Math.abs(sw.vx) + Math.abs(sw.vz) <
        0.004
    )
      sw.x = sw.z = sw.vx = sw.vz = 0;
  }
  const flame = createFlame([-1, 1].map((s) => [s * 0.1, 0.075, 0.245])),
    drag = new THREE.Vector3(),
    axis = new THREE.Vector3(),
    turned = new THREE.Quaternion(),
    was = [new THREE.Vector3(), new THREE.Vector3()];
  character.torso.add(flame.mesh);
  let burst = 0,
    gap = 0,
    wash = 0;
  function jet(dt, thrust, on) {
    // the flame follows the pack; a thin veil of vapour hangs in the air behind it
    character.torso.getWorldQuaternion(turned);
    drag.copy(vel).multiplyScalar(-0.022).applyQuaternion(turned.invert());
    drag.z = Math.max(0.15, drag.z + 0.13);
    drag.x *= 0.6;
    flame.update(dt, on, thrust, drag);
    if (!on) return;
    axis.set(0, -1, 0.16).transformDirection(character.torso.matrixWorld);
    const sp = vel.length(),
      step = 0.15 + sp * 0.007,
      life = Math.min(1.1, 4 / (sp + 2.6));
    gap += (sp + 3.4) * dt; // at speed they are gone before they reach the camera
    const n = Math.min(8, Math.floor(gap / step));
    if (n) gap %= step;
    for (const s of [0, 1]) {
      tmp
        .set((s * 2 - 1) * 0.1, 0.075, 0.245)
        .applyMatrix4(character.torso.matrixWorld)
        .addScaledVector(axis, flame.long * 0.8);
      const b = was[s];
      if (b.distanceToSquared(tmp) > 9) b.copy(tmp);
      const v = {
        x: axis.x * 2.4 + vel.x * 0.12,
        y: axis.y * 2.4 - 0.5,
        z: axis.z * 2.4 + vel.z * 0.12,
      };
      for (let k = 1; k <= n; k++)
        fx.emit(
          {
            p: want.copy(b).lerp(tmp, k / n),
            v,
            spread: 0.3,
            color: "#e9e5de",
            size: 0.2 + thrust * 0.05,
            grow: 1.5 + life * 1.5,
            life,
            a: 0.13 + Math.min(0.08, sp * 0.01),
            drag: 2.2,
            kind: "vapour",
          },
          1,
        );
      if (Math.random() < dt * 26 * thrust)
        fx.emit(
          {
            p: tmp,
            v: {
              x: axis.x * 5 + vel.x * 0.4,
              y: axis.y * 5,
              z: axis.z * 5 + vel.z * 0.4,
            },
            spread: 1.5,
            color: ["#ffd27a", "#ff9a3c"],
            hdr: 4,
            size: 0.045,
            life: 0.35,
            kind: "glow",
            g: 4,
          },
          1,
        );
      b.copy(tmp);
    }
    const y = st.floorY,
      h = pos.y - y;
    if (burst) {
      fx.emit(
        {
          p: { x: pos.x, y: pos.y + 0.1, z: pos.z },
          v: { x: 0, y: -0.4, z: 0 },
          spread: 2.4,
          flat: 0.2,
          color: "#e9e5de",
          size: 0.5,
          grow: 2.2,
          life: 0.9,
          a: 0.3,
          drag: 2.6,
          kind: "vapour",
        },
        20,
      );
      burst = 0;
    }
    if (h < 3 && (wash += dt * (3.4 - h)) > 0.1) {
      wash = 0;
      const a = Math.random() * 6.283,
        c = Math.cos(a),
        d = Math.sin(a),
        k = 1 - h / 3,
        wet = overWater(pos.x, pos.z, y); // the blast spreads over the ground, or whips up the water
      if (wet) {
        stir.add(pos.x, pos.z, k * 1.4);
        fx.emit(
          {
            p: { x: pos.x + c * 0.5, y: y + 0.1, z: pos.z + d * 0.5 },
            v: { x: c * 2.4, y: 1.6 * k + 0.5, z: d * 2.4 },
            spread: 0.7,
            color: "#ffffff",
            size: 0.045,
            life: 0.6,
            g: 8,
            kind: "drop",
          },
          5,
        );
      } else
        fx.emit(
          {
            p: { x: pos.x + c * 0.4, y: y + 0.12, z: pos.z + d * 0.4 },
            v: { x: c * 3.4, y: 0.25, z: d * 3.4 },
            spread: 0.4,
            flat: 0.3,
            color: "#e0d3ba",
            size: 0.4,
            grow: 2.4,
            life: 0.8,
            a: 0.26 * k + 0.06,
            drag: 3,
            kind: "vapour",
          },
          2,
        );
    }
  }
  function update(dt) {
    if (!(dt > 0)) return 0; // no time, no change: speeds divide by dt, and one 0 / 0 would stick in the pose and the camera for good
    dt = Math.min(dt, 0.05);
    input.poll();
    const M = MODES[st.mode],
      free = !st.frozen;
    st.camYaw -= input.lookX;
    st.camPitch = Math.min(0.95, Math.max(-1.35, st.camPitch - input.lookY));
    st.zoom = Math.min(2.2, Math.max(0.55, st.zoom + input.zoom));
    input.lookX = input.lookY = input.zoom = 0;
    for (const m of ["walk", "skip", "bike", "scooter"])
      if (input.hit(m) && free) setMode(m === st.mode ? "walk" : m);
    if (input.hit("fly") && free)
      setMode(
        st.mode === "fly" ? (st.last === "fly" ? "walk" : st.last) : "fly",
      );
    if (input.hit("wave")) {
      st.wave = 1.6;
      on.wave?.();
    }
    if (input.hit("bell") && (st.mode === "bike" || st.mode === "scooter"))
      on.bell?.();
    const jump = input.hit("jump") && free;
    fwd.set(-Math.sin(st.camYaw), 0, -Math.cos(st.camYaw));
    right.set(-fwd.z, 0, fwd.x);
    const ix = free ? input.x : 0,
      iy = free ? input.y : 0,
      mag = Math.hypot(ix, iy),
      fly = st.mode === "fly",
      hang = st.chute,
      wheels = !hang && (st.mode === "bike" || st.mode === "scooter"),
      top = (input.run ? M.f : M.v) * st.boost;
    let thrust = 0,
      roll = false;
    if (fly) {
      want
        .copy(fwd)
        .multiplyScalar(iy * Math.cos(st.camPitch))
        .addScaledVector(right, ix);
      want.y =
        iy * Math.sin(st.camPitch) +
        (free && input.up ? 0.85 : 0) -
        (free && input.down ? 0.85 : 0);
      thrust = Math.min(1, want.length()) * (input.run ? 1 : 0.55);
      want.multiplyScalar(top);
      vel.lerp(
        want,
        1 - Math.exp(-dt * (mag > 0.05 || input.up || input.down ? 2.1 : 1.5)),
      );
      if (pos.y > 260) vel.y = Math.min(vel.y, 0);
      if (mag > 0.1) turn(Math.atan2(-vel.x, -vel.z), dt * M.t);
    } else if (hang) {
      // under the canopy: the air takes the speed you came in with, and you drift where you steer
      const b = ease(THREE.MathUtils.clamp((fill - 0.22) / 0.78, 0, 1)),
        k = 1 - Math.exp(-dt * 1.5 * b);
      want
        .copy(fwd)
        .multiplyScalar(iy)
        .addScaledVector(right, ix)
        .multiplyScalar((input.run ? 7.5 : 5) * st.boost);
      vel.x += (want.x - vel.x) * k;
      vel.z += (want.z - vel.z) * k;
      vel.y -= G * dt * (1 - b);
      vel.y += (-SINK - vel.y) * (1 - Math.exp(-dt * 5 * b));
      if (mag > 0.08) turn(Math.atan2(-want.x, -want.z), dt * 2.6);
    } else if (wheels) {
      // steer: a vehicle only goes where it points
      const s0 = -vel.x * Math.sin(st.yaw) - vel.z * Math.cos(st.yaw);
      let s = s0;
      const target = mag * top,
        aim =
          mag > 0.08
            ? Math.atan2(
                -(fwd.x * iy + right.x * ix),
                -(fwd.z * iy + right.z * ix),
              )
            : st.yaw;
      let d = wrap(aim - st.yaw);
      const k = Math.max(0, Math.cos(d));
      // a bike or scooter rolls on by itself, easing down from a sprint to cruising speed, until S brakes or something is in the way. S turns round only once stopped and pressed again
      const back = iy < -0.5 && Math.abs(ix) < 0.35;
      st.brake = back && (st.brake || (!st.back && s > 0.6 && Math.abs(d) > 2));
      st.back = back;
      roll = free && mag <= 0.08 && s > 0.6 && st.speed > 0.3;
      if (st.brake) {
        s = Math.max(0, s - (st.ground ? M.a * 1.5 * dt : 0));
        d = 0;
      } else if (roll) {
        if (st.ground) s = Math.max(Math.min(s, M.v * st.boost), s - 1.6 * dt);
      }
      if (st.ground) {
        if (!st.brake && !roll)
          s += THREE.MathUtils.clamp(
            target * (0.25 + 0.75 * k) - s,
            -M.a * 1.9 * dt,
            M.a * dt,
          );
        const rate = M.t * (1 - 0.45 * Math.min(1, s / M.f));
        st.yaw = wrap(st.yaw + THREE.MathUtils.clamp(d * 4, -rate, rate) * dt);
        st.steer +=
          (THREE.MathUtils.clamp(d, -0.55, 0.55) - st.steer) *
          Math.min(1, dt * 8);
        vel.x = -Math.sin(st.yaw) * s;
        vel.z = -Math.cos(st.yaw) * s;
      }
    } else {
      want
        .copy(fwd)
        .multiplyScalar(iy)
        .addScaledVector(right, ix)
        .multiplyScalar(top);
      const a = st.ground ? M.a : 7,
        dx = want.x - vel.x,
        dz = want.z - vel.z,
        l = Math.hypot(dx, dz),
        m = Math.min(
          l,
          (mag < 0.05 && st.ground ? a * 1.4 : a) * dt * (1 + l * 0.12),
        );
      if (l > 1e-4) {
        vel.x += (dx / l) * m;
        vel.z += (dz / l) * m;
      }
      if (mag > 0.08) turn(Math.atan2(-want.x, -want.z), dt * M.t);
    }
    if (jump) {
      if (st.ground) {
        vel.y = wheels ? 5.6 : 6.6;
        st.ground = false;
        st.airT = 0;
        on.jump?.();
      } else if (!fly) setMode("fly");
    }
    if (!fly && !hang && !st.ground) vel.y -= G * dt;
    // move in short steps so fast flight cannot tunnel
    const dist = vel.length() * dt,
      n = Math.max(1, Math.ceil(dist / 0.22)),
      x0 = pos.x,
      z0 = pos.z;
    let f = 0,
      bump = false;
    for (let i = 0; i < n; i++) {
      const py = pos.y;
      pos.addScaledVector(vel, dt / n);
      bump = collide() || bump;
      f = floorAt(pos.x, pos.z, Math.max(py, pos.y));
      if (pos.y <= f) {
        const hard = -vel.y;
        pos.y = f;
        if (!st.ground || fly) {
          if (fly ? !input.up && (mag < 0.1 || vel.y < -1) : true) {
            if (fly) setMode(st.last === "fly" ? "walk" : st.last);
            st.ground = true;
            shut("land");
            if (st.airT > 0.12) on.land?.(hard);
            st.airT = 0;
          }
        }
        vel.y = Math.max(0, vel.y);
      } else if (st.ground) {
        if (pos.y - f < STEP && vel.y <= 0) pos.y = f;
        else {
          st.ground = false;
          st.airT = 0;
        }
      }
    }
    if (!st.ground) st.airT += dt;
    st.floorY = f;
    const lim = 705;
    pos.x = THREE.MathUtils.clamp(pos.x, -lim, lim);
    pos.z = THREE.MathUtils.clamp(pos.z, -lim, lim);
    if (bump && wheels && st.speed > 7) {
      vel.multiplyScalar(0.4);
      st.shake = 0.25;
      on.bump?.();
    }
    const moved = Math.hypot(pos.x - x0, pos.z - z0);
    st.speed = moved / dt;
    const run = THREE.MathUtils.clamp(
        (st.speed - M.v * 1.1) / (M.f - M.v * 1.1),
        0,
        1,
      ),
      before = st.phase;
    if ((st.ground || wheels) && !roll && !st.brake) {
      st.phase = (st.phase + moved / (M.c[0] + (M.c[1] - M.c[0]) * run)) % 1;
      if (
        st.ground &&
        !wheels &&
        moved > 0.001 &&
        Math.floor(before * 2) !== Math.floor(st.phase * 2)
      )
        on.step?.(st.mode, run);
    }
    const yawRate = wrap(st.yaw - (st.py ?? st.yaw)) / dt;
    st.py = st.yaw;
    st.lean +=
      (THREE.MathUtils.clamp(yawRate * 0.22, -1, 1) *
        Math.min(1, st.speed / 5) -
        st.lean) *
      Math.min(1, dt * 7);
    st.wave = Math.max(0, st.wave - dt);
    // the body
    const v = st.chute
      ? null
      : st.mode === "bike"
        ? bike
        : st.mode === "scooter"
          ? scooter
          : null;
    rig.position.copy(pos);
    rig.rotation.set(sw.x, st.yaw, sw.z, "YXZ");
    if (v) {
      const a = heightOn(-0.5),
        b = heightOn(0.5),
        tilt = st.ground
          ? Math.atan2(a - b, 1)
          : THREE.MathUtils.clamp(vel.y * 0.04, -0.3, 0.3);
      v.group.position.copy(pos);
      v.group.rotation.set(tilt, st.yaw, st.lean * 0.3, "YXZ");
      rig.rotation.set(tilt, st.yaw, st.lean * 0.3, "YXZ");
      for (const w of v.wheels) w.rotation.x -= moved / v.R;
      v.steer.rotation.y = st.steer;
      if (v.crank) v.crank.rotation.x = -st.phase * Math.PI * 2;
    }
    const pk = character.packM;
    pk.scale.setScalar(
      THREE.MathUtils.clamp(
        (pk.visible ? pk.scale.x : 0) + (st.mode === "fly" ? dt : -dt) * 7,
        0,
        1,
      ),
    );
    pk.visible = pk.scale.x > 0; // the rocket pack pops on for a flight and off after it
    character.pose(
      {
        mode: st.chute ? "chute" : st.mode,
        near: THREE.MathUtils.clamp(1 - (pos.y - f) / 2.5, 0, 1),
        phase: st.phase,
        speed: fly
          ? Math.min(1, st.speed / 16)
          : Math.min(1, st.speed / (M.v * 0.7)),
        run,
        air: !st.ground,
        vy: vel.y,
        lean: st.lean,
        steer: st.steer,
        coast: roll || st.brake,
        carry: st.carry,
        throw_: st.throw_,
        wave: st.wave,
        look:
          THREE.MathUtils.clamp(wrap(st.camYaw - st.yaw), -0.6, 0.6) *
          (mag < 0.1 && !fly && Math.abs(wrap(st.camYaw - st.yaw)) < 1.6
            ? 0.7
            : 0),
      },
      dt,
    );
    rig.updateMatrixWorld(true);
    jet(dt, thrust, st.mode === "fly");
    canopy(dt);
    if (free) follow(dt, M, run, moved, fly, wheels, mag);
    return thrust;
  }
  const heightOn = (d) =>
    st.floorY === undefined
      ? 0
      : floorAt(
          pos.x - Math.sin(st.yaw) * -d,
          pos.z - Math.cos(st.yaw) * -d,
          pos.y,
        );
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    turn = (a, k) => {
      st.yaw = wrap(st.yaw + wrap(a - st.yaw) * Math.min(1, k));
    };
  // Where the appearance camera can stand: the facing nearest the present one with d metres of clear view, or else the longest view there is.
  // `drawn` is checked too: landmark planting has no collision but still hides them.
  const ray = new THREE.Raycaster();
  function stage(d, trees, drawn) {
    const y = st.mode === "fly" || st.chute ? pos.y : st.floorY,
      near = trees.filter((t) => Math.hypot(t.x - pos.x, t.z - pos.z) < d + 1),
      low = (x, h, z) =>
        buildings.grid
          .at(x, z)
          .some(
            (b) => b.solid && h < b.top && h > b.base && inside(b.rings, x, z),
          );
    const open = (a) => {
      for (let s = 0.35; s <= d + 0.3; s += 0.15) {
        const x = pos.x - Math.sin(a) * s,
          z = pos.z - Math.cos(a) * s,
          k = s / d;
        if (
          solid(x, y + 0.72 + 0.28 * k, z) ||
          low(x, y + 0.12 + 0.88 * k, z) ||
          (s > 0.8 &&
            near.some((t) => Math.hypot(t.x - x, t.z - z) < 0.75 * t.s))
        )
          return Math.max(0, s - 0.35);
      }
      let m = d;
      for (const h of [0.2, 0.85]) {
        want.set(pos.x, y + h, pos.z);
        tmp
          .set(pos.x - Math.sin(a) * d, y + 1, pos.z - Math.cos(a) * d)
          .sub(want);
        ray.near = 0.3;
        ray.far = tmp.length();
        ray.set(want, tmp.normalize());
        const hit = ray.intersectObject(drawn, true)[0];
        if (hit) m = Math.min(m, Math.max(0, hit.distance - 0.35));
      }
      return m;
    };
    let best = { yaw: st.yaw, d: 0 };
    for (let k = 0; k < 13 && best.d < d; k++) {
      const yaw = wrap(st.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.52),
        c = Math.min(open(yaw - 0.57), open(yaw - 0.35), open(yaw - 0.13));
      if (c > best.d + 0.01) best = { yaw, d: c };
    } // the camera drifts between -.57 and -.13
    best.d = Math.max(1.5, best.d);
    return best;
  }
  let py = null;
  function follow(dt, M, run, moved, fly, wheels, mag) {
    if ((wheels || fly) && mag > 0.2 && Math.abs(input.x) < 0.9)
      st.camYaw = wrap(
        st.camYaw +
          wrap(st.yaw - st.camYaw) * Math.min(1, dt * (wheels ? 0.9 : 0)),
      );
    const ey =
      pos.y + (st.mode === "bike" && !st.chute ? 1.55 : 1.42) + 0.6 * hung;
    py =
      py === null || Math.abs(ey - py) > 5
        ? ey
        : py + (ey - py) * Math.min(1, dt * (fly ? 14 : 11)); // steps and kerbs do not jolt the view
    const side = (camera.aspect < 1 ? 0.12 : 0.5) * Math.min(1, st.dist / 2.2);
    pivot.set(
      pos.x + Math.cos(st.camYaw) * side,
      py,
      pos.z - Math.sin(st.camYaw) * side,
    );
    if (solid(pivot.x, pivot.y, pivot.z)) pivot.set(pos.x, py, pos.z);
    // under the parachute the camera stands back and a little higher, far enough to see the canopy
    const cp = Math.cos(st.camPitch),
      sp = Math.sin(st.camPitch),
      full =
        (M.d + Math.max(0, 7 - M.d) * hung) *
        st.zoom *
        (1 + run * 0.12) *
        (camera.aspect < 1 ? 1.5 : 1);
    eye.set(Math.sin(st.camYaw) * cp, -sp, Math.cos(st.camYaw) * cp);
    let open = full;
    for (let t = 0.3; t <= full + 0.25; t += 0.18)
      if (
        solid(pivot.x + eye.x * t, pivot.y + eye.y * t, pivot.z + eye.z * t)
      ) {
        open = Math.max(0.35, t - 0.35);
        break;
      }
    // the line above starts beside the player, so a thin column can still stand in front of them: if it does for a moment, come round it
    tmp.copy(pivot).addScaledVector(eye, full);
    tmp.x -= pos.x;
    tmp.y -= pos.y + 0.8;
    tmp.z -= pos.z;
    const L = tmp.length();
    let clear = full;
    for (let t = 0.5; t < L - 0.2; t += 0.18) {
      const k = t / L;
      if (
        solid(pos.x + tmp.x * k, pos.y + 0.8 + tmp.y * k, pos.z + tmp.z * k)
      ) {
        clear = t - 0.35;
        break;
      }
    }
    st.hid = clear > 1.1 && clear < open - 0.6 ? st.hid + dt : 0;
    if (st.hid > 0.35) open = clear;
    st.dist =
      open < st.dist
        ? open
        : st.dist + (open - st.dist) * Math.min(1, dt * 2.6);
    cam.copy(pivot).addScaledVector(eye, st.dist);
    st.shake = Math.max(0, st.shake - dt * 1.6);
    const k = st.shake * st.shake;
    camera.position.copy(cam);
    if (k > 0)
      camera.position.add(
        tmp
          .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .multiplyScalar(k * 0.7),
      );
    camera.rotation.set(
      st.camPitch,
      st.camYaw,
      fly ? st.lean * -0.07 : 0,
      "YXZ",
    );
    rig.visible = st.dist > 0.9;
    bike.group.visible = st.mode === "bike" && !st.chute && rig.visible;
    scooter.group.visible = st.mode === "scooter" && !st.chute && rig.visible;
    const fov =
      (camera.aspect < 1 ? 74 : 54) + (moved > 0 ? run * (fly ? 14 : 6) : 0);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov += (fov - camera.fov) * Math.min(1, dt * 4);
      camera.updateProjectionMatrix();
    }
  }
  return {
    pos,
    vel,
    rig,
    state: st,
    update,
    setMode,
    stage,
    floorAt,
    solid,
    bike,
    scooter,
    chute,
    go(x, z, y) {
      shut("gone");
      pos.set(x, y ?? heightAt(x, z), z);
      vel.set(0, 0, 0);
      st.ground = y === undefined;
      py = null;
      st.dist = 2;
    },
    look(yaw, pitch = st.camPitch) {
      st.camYaw = yaw;
      st.yaw = yaw;
      st.camPitch = pitch;
    },
  };
}
