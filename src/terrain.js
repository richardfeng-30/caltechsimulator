// terrain.js: the ground mesh and heightAt(x, z), which agree exactly (same lattice, same diagonal).
import * as THREE from "three";
import { U, CHUNKS, palette } from "./look.js";

export function makeHeightField(t) {
  const { x0, z0, dx, dz, nx, nz, h } = t,
    W = dx * (nx - 1),
    D = dz * (nz - 1);
  const grid = (x, z) => {
    // Catmull-free bilinear, clamped
    const fx = Math.min(Math.max((x - x0) / dx, 0), nx - 1.0001),
      fz = Math.min(Math.max((z - z0) / dz, 0), nz - 1.0001);
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      k = j * nx + i;
    return (
      (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) +
      (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v
    );
  };
  const sx = 240,
    sz = 240,
    cx = W / sx,
    cz = D / sz,
    H = new Float32Array((sx + 1) * (sz + 1));
  for (let j = 0; j <= sz; j++)
    for (let i = 0; i <= sx; i++)
      H[j * (sx + 1) + i] = grid(x0 + i * cx, z0 + j * cz);
  const heightAt = (x, z) => {
    const fx = Math.min(Math.max((x - x0) / cx, 0), sx - 1e-4),
      fz = Math.min(Math.max((z - z0) / cz, 0), sz - 1e-4);
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      k = j * (sx + 1) + i;
    const a = H[k],
      b = H[k + 1],
      c = H[k + sx + 1],
      d = H[k + sx + 2];
    return u + v <= 1
      ? a + (b - a) * u + (c - a) * v
      : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  return { heightAt, H, x0, z0, W, D, sx, sz, cx, cz };
}

export function buildTerrain(field, ground) {
  const { H, x0, z0, W, D, sx, sz, cx, cz } = field,
    pos = [],
    idx = [],
    row = sx + 1;
  for (let j = 0; j <= sz; j++)
    for (let i = 0; i <= sx; i++)
      pos.push(x0 + i * cx, H[j * row + i], z0 + j * cz);
  for (let j = 0; j < sz; j++)
    for (let i = 0; i < sx; i++) {
      const a = j * row + i,
        b = a + 1,
        c = a + row,
        d = c + 1;
      idx.push(a, c, b, c, d, b);
    }
  const ring = []; // apron to the horizon
  for (let i = 0; i <= sx; i++) ring.push(i);
  for (let j = 1; j <= sz; j++) ring.push(j * row + sx);
  for (let i = sx - 1; i >= 0; i--) ring.push(sz * row + i);
  for (let j = sz - 1; j >= 1; j--) ring.push(j * row);
  const base = pos.length / 3,
    mx = x0 + W / 2,
    mz = z0 + D / 2;
  ring.forEach((v) => {
    const x = pos[v * 3],
      z = pos[v * 3 + 2];
    const ox = Math.abs(x - mx) > W / 2 - 0.01 ? Math.sign(x - mx) : 0,
      oz = Math.abs(z - mz) > D / 2 - 0.01 ? Math.sign(z - mz) : 0;
    pos.push(x + ox * 7000, pos[v * 3 + 1] - 20, z + oz * 7000);
  });
  ring.forEach((v, k) => {
    const w = ring[(k + 1) % ring.length],
      s0 = base + k,
      s1 = base + ((k + 1) % ring.length);
    idx.push(v, w, s0, w, s1, s0);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const r = ground.core;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uMap: { value: ground.texture },
      uCoreMap: { value: r.texture },
      uCover: { value: r.cover },
      uWalk: { value: new THREE.Color(palette.path) },
      uRoad: { value: new THREE.Color(palette.road) },
      uKerb: { value: new THREE.Color("#b5a88f") },
      uMask: { value: ground.mask.texture },
      uRect: { value: new THREE.Vector4(x0, z0, W, D) },
      uCore: { value: new THREE.Vector4(r.x0, r.z0, r.W, r.D) },
      uEdge: { value: new THREE.Color(palette.ground) },
    },
    vertexShader: `varying vec3 vWorld, vN; void main() { vWorld = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${CHUNKS}
      uniform sampler2D uMap, uCoreMap, uMask, uCover; uniform vec3 uWalk, uRoad, uKerb; uniform vec4 uRect, uCore; uniform vec3 uEdge;
      varying vec3 vWorld, vN;
      void main() {
        vec2 w = vWorld.xz, uv = (w - uRect.xy) / uRect.zw, cv = (w - uCore.xy) / uCore.zw;
        float dist = length(vWorld - cameraPosition), near = 1.0 - smoothstep(18.0, 70.0, dist);
        bool off = any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)));
        vec2 e = min(cv, 1.0 - cv); float core = smoothstep(0.0, 0.01, min(e.x, e.y));
        vec3 a; vec3 m = vec3(0.0);
        if (off) { // beyond the data: a soft patchwork of trees, roofs and streets
          float t = fbm(w * 0.045), s = noise(w * 0.07 + 5.0).g; a = mix(uEdge * 0.62, uEdge * 1.02, t); a = mix(a, vec3(0.52, 0.42, 0.34), smoothstep(0.72, 0.8, s) * 0.7);
          vec2 st = abs(fract(w / vec2(110.0, 190.0)) - 0.5); a = mix(a, vec3(0.28), step(0.465, max(st.x, st.y)) * 0.6);
        } else { a = texture2D(uMap, vec2(uv.x, 1.0 - uv.y)).rgb; m = texture2D(uMask, vec2(uv.x, 1.0 - uv.y)).rgb; }
        if (core > 0.0) { vec2 q = vec2(cv.x, 1.0 - cv.y); vec3 b = texture2D(uCoreMap, q).rgb, k = texture2D(uCover, q).rgb; float fw = clamp(length(fwidth(w)) * 3.2, 0.06, 0.5); k.r += (noise(w * 5.0).r - 0.5) * 0.035 * near; vec3 s = smoothstep(0.5 - fw, 0.5 + fw, k);
          b = mix(b, uKerb, s.b); b = mix(b, uWalk, s.r); b = mix(b, uKerb, s.b * step(0.5, k.g + k.b) * (1.0 - s.r)); b = mix(b, uRoad, s.g); m.r *= 1.0 - max(s.r, max(s.g, s.b)) * core; m.g = max(m.g * (1.0 - s.g), s.r * core); a = mix(a, b, core); }
        float big = fbm(w * 0.06), mid = fbm(w * 0.55), fine = fbm(w * 7.0);
        float g = m.r, pv = m.g;
        a *= 1.0 + (smoothstep(0.40, 0.60, big) - 0.5) * 0.13 * (0.35 + g);    // broad soft strokes: sun-bleached and lush
        a = mix(a, a * vec3(1.12, 1.02, 0.80), g * smoothstep(0.52, 0.75, fbm(w * 0.11 + 30.0)) * 0.55);
        a *= 1.0 + (mid - 0.5) * 0.10 + (fine - 0.5) * 0.10 * near;
        if (pv > 0.1) { // walks: scored joints every 1.5 m, with slabs of slightly different value
          vec2 q = w / 1.5, f = abs(fract(q) - 0.5); float fw = fwidth(q.x) + fwidth(q.y);
          float j = smoothstep(0.485 - fw, 0.492, max(f.x, f.y)) * (1.0 - smoothstep(0.1, 0.5, fw));
          a *= 1.0 - pv * (0.22 * j) + pv * (noise(floor(q) * 3.0 + 0.5).b - 0.5) * 0.09 * near;
        }
        vec3 n = normalize(vN); float puddle = uWet * smoothstep(0.50, 0.66, fbm(w * 0.35 + 3.0)) * (1.0 - g);
        a *= 1.0 - uWet * 0.32;
        vec3 c = lit(a, n, vWorld);
        vec3 v = normalize(cameraPosition - vWorld); float fr = pow(1.0 - max(v.y, 0.0), 3.0);
        if (uWet > 0.01) { vec3 r = reflect(-v, normalize(vec3((fine - 0.5) * 0.06, 1.0, (mid - 0.5) * 0.06)));
          c = mix(c, mix(horizonColor(r), uSkyTop, smoothstep(0.0, 0.7, r.y)), (0.10 * uWet * (1.0 - g) + puddle * 0.75) * (0.15 + 0.85 * fr)); }
        gl_FragColor = vec4(fog(c, vWorld), 0.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "terrain";
  return mesh;
}
