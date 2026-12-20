// props.js: path lamps, benches, parked bikes, hedges and walls, and the map of lamplight every shader reads at night.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { U, paint, solidMaterial, casts } from "./look.js";
import { toPts, rng } from "./geom.js";
import { createBike } from "./character.js";

export function buildProps({
  data,
  heightAt,
  inBuilding,
  land,
  ground,
  scene,
}) {
  const r = rng(21),
    lamps = [],
    benches = [],
    near = (l, x, z, d) =>
      l.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < d * d),
    core = (x, z) => x > -290 && x < 330 && z > -335 && z < 285;
  for (const p of data.paths) {
    if (p.k === "steps" || (p.k === "road" && p.w < 5)) continue;
    const q = toPts(p.p),
      road = p.k === "road";
    let c = 5,
      side = 1;
    for (let i = 0; i + 1 < q.length; i++) {
      const a = q[i],
        b = q[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uz = (b[1] - a[1]) / L;
      for (; c < L; c += 6) {
        const o = side * (p.w / 2 + (road ? 1.2 : 0.75)),
          x = a[0] + ux * c - uz * o,
          z = a[1] + uz * c + ux * o;
        if (
          !core(x, z) ||
          inBuilding(x, z) ||
          inBuilding(x + uz, z - ux) ||
          (!road && ground.blocked(x, z) && r() < 0.7)
        )
          continue;
        if (!near(lamps, x, z, 23)) {
          lamps.push({ x, z, yaw: Math.atan2(-uz * side, ux * side), road });
          side = -side;
        } else if (
          !road &&
          r() < 0.16 &&
          !near(benches, x, z, 24) &&
          !near(lamps, x, z, 2.5)
        )
          benches.push({ x, z, yaw: Math.atan2(uz * side, -ux * side) });
      }
      c -= L;
    }
  }
  const inst = (geo, list, sc = 1) => {
    const m = casts(new THREE.InstancedMesh(geo, solidMaterial(), list.length)),
      o = new THREE.Object3D();
    list.forEach((p, i) => {
      o.position.set(p.x, heightAt(p.x, p.z) - 0.03, p.z);
      o.rotation.y = p.yaw || 0;
      o.scale.setScalar(sc);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.computeBoundingSphere();
    scene.add(m);
    return m;
  };
  const cy = (a, b, h, y, n = 10) =>
      new THREE.CylinderGeometry(a, b, h, n).translate(0, y + h / 2, 0),
    ink = "#3d4540";
  inst(
    mergeGeometries([
      paint(cy(0.1, 0.15, 0.45, 0), ink),
      paint(cy(0.045, 0.065, 2.7, 0.4), ink),
      paint(cy(0.1, 0.06, 0.1, 3.05), ink),
      paint(cy(0.14, 0.1, 0.34, 3.15, 6), "#ffe9bd", { glow: 1 }),
      paint(new THREE.ConeGeometry(0.21, 0.2, 6).translate(0, 3.58, 0), ink),
      paint(new THREE.SphereGeometry(0.035, 8, 6).translate(0, 3.7, 0), ink),
    ]),
    lamps,
  );
  const bx = (w, h, d, x, y, z) =>
      new THREE.BoxGeometry(w, h, d).translate(x, y, z),
    wood = "#8d6842";
  inst(
    mergeGeometries([
      ...[-0.2, -0.07, 0.06, 0.19].map((z) =>
        paint(bx(1.7, 0.035, 0.11, 0, 0.45, z), wood),
      ),
      ...[0.62, 0.76, 0.9].map((y, i) =>
        paint(bx(1.7, 0.1, 0.03, 0, y, 0.27 + i * 0.035), wood),
      ),
      ...[-0.7, 0.7].flatMap((x) => [
        paint(bx(0.06, 0.45, 0.07, x, 0.22, -0.17), ink),
        paint(bx(0.06, 0.95, 0.06, x, 0.47, 0.28), ink),
        paint(bx(0.06, 0.04, 0.5, x, 0.42, 0.04), ink),
        paint(bx(0.06, 0.04, 0.46, x, 0.66, 0.02), ink),
      ]),
    ]),
    benches,
  );
  // bikes parked by the doors students use
  const proto = createBike().group;
  proto.updateMatrixWorld(true);
  const bg = [];
  proto.traverse((o) => {
    if (o.isMesh) bg.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
  });
  const parked = [];
  for (const [x, z, n, yaw] of [
    [118, 40, 7, 1.57],
    [75, -8, 6, 0],
    [-70, 30, 6, 0],
    [196, 98, 7, 0],
    [-20, 12, 5, 0],
    [150, 98, 6, 0],
    [60, -250, 5, 0],
  ])
    for (let i = 0; i < n; i++) {
      const px = x + Math.cos(yaw) * i * 0.75,
        pz = z - Math.sin(yaw) * i * 0.75;
      if (!inBuilding(px, pz))
        parked.push({ x: px, z: pz, yaw: yaw + (r() - 0.5) * 0.2 });
    }
  if (parked.length) inst(mergeGeometries(bg), parked);
  // garden walls, and what stops you walking through them and the mapped hedges (world.js grows those)
  const hw = [];
  for (const b of data.barriers) {
    const q = toPts(b.p),
      hedge = b.k === "hedge",
      w = hedge ? 0.7 : 0.3;
    for (let i = 0; i + 1 < q.length; i++) {
      const a = q[i],
        d = q[i + 1],
        L = Math.hypot(d[0] - a[0], d[1] - a[1]),
        y = Math.min(heightAt(...a), heightAt(...d)),
        top = Math.max(heightAt(...a), heightAt(...d)) + b.h,
        yaw = Math.atan2(-(d[1] - a[1]), d[0] - a[0]),
        mx = (a[0] + d[0]) / 2,
        mz = (a[1] + d[1]) / 2;
      if (L < 0.4) continue;
      if (!hedge)
        hw.push(
          paint(
            new THREE.BoxGeometry(L + w * 0.9, top - y + 0.6, w)
              .rotateY(yaw)
              .translate(mx, (top + y - 0.6) / 2, mz),
            "#d8c7a2",
          ),
        );
      const nx = -Math.sin(yaw) * 0,
        n = [(((d[1] - a[1]) / L) * w) / 2, ((-(d[0] - a[0]) / L) * w) / 2],
        ring = [
          [a[0] + n[0], a[1] + n[1]],
          [d[0] + n[0], d[1] + n[1]],
          [d[0] - n[0], d[1] - n[1]],
          [a[0] - n[0], a[1] - n[1]],
        ];
      land.solids.push({ rings: [ring], base: y - 1, top, late: true });
    }
  }
  if (hw.length)
    scene.add(casts(new THREE.Mesh(mergeGeometries(hw), solidMaterial())));

  // lamplight on the ground: rgb = light, a = ground height, one texel per 1.25 m
  const N = 512,
    R = { x: -300, z: -345, w: 640 },
    A = new Float32Array(N * N * 4),
    px = R.w / N,
    all = [
      ...lamps.map((l) => ({ x: l.x, z: l.z, r: 9.5, c: [1.0, 0.64, 0.3] })),
      ...land.lamps.map((l) => ({ r: 7, c: [1.0, 0.66, 0.34], ...l })),
    ];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++)
      A[(j * N + i) * 4 + 3] = heightAt(
        R.x + (i + 0.5) * px,
        R.z + (j + 0.5) * px,
      );
  for (const l of all) {
    const i0 = (l.x - R.x) / px,
      j0 = (l.z - R.z) / px,
      k = l.r / px;
    for (let j = Math.max(0, (j0 - k) | 0); j < Math.min(N, j0 + k); j++)
      for (let i = Math.max(0, (i0 - k) | 0); i < Math.min(N, i0 + k); i++) {
        const d = Math.hypot(i + 0.5 - i0, j + 0.5 - j0) / k;
        if (d >= 1) continue;
        const f = (1 - d * d) ** 2 * 1.25,
          o = (j * N + i) * 4;
        for (let c = 0; c < 3; c++) A[o + c] += l.c[c] * f;
      }
  }
  for (let i = 0; i < A.length; i += 4)
    for (let c = 0; c < 3; c++) A[i + c] = A[i + c] / (1 + A[i + c] * 0.28);
  const h = new Uint16Array(A.length);
  for (let i = 0; i < A.length; i++) h[i] = THREE.DataUtils.toHalfFloat(A[i]);
  const t = new THREE.DataTexture(
    h,
    N,
    N,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  U.uLampMap.value = t;
  U.uLampRect.value.set(R.x, R.z, R.w, R.w);
  return { lamps, benches };
}

// Four moving lights shared by flickering lamps, the rocket pack, and the cannon flash. Claimed fresh each frame.
export function createLights() {
  let n = 0;
  return {
    begin() {
      n = 0;
    },
    add(x, y, z, r, c, k) {
      if (n > 3 || k <= 0.003) return;
      U.uDynP.value[n].set(x, y, z, r);
      U.uDynC.value[n++].set(c[0] * k, c[1] * k, c[2] * k);
    },
    end() {
      for (; n < 4; n++) U.uDynP.value[n].w = 0;
    },
  };
}
