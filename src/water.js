// water.js: every pond, stream and fountain. Surfaces share one material; spray() draws jets and drops. All of it moves on the GPU.
import * as THREE from "three";
import { U, CHUNKS } from "./look.js";

// ---- the pool map: one small texture in which each body of water has a cell.
// r = metres to the bank or the nearest rock, g = distance to the nearest splash (in splash sizes), ba = direction away from it
const W = 512,
  H = 320,
  half = THREE.DataUtils.toHalfFloat,
  texels = new Uint16Array(W * H * 4);
for (let i = 0; i < texels.length; i += 4) texels[i] = texels[i + 1] = half(4);
const map = new THREE.DataTexture(
  texels,
  W,
  H,
  THREE.RGBAFormat,
  THREE.HalfFloatType,
);
map.magFilter = map.minFilter = THREE.LinearFilter;
map.needsUpdate = true;
const shelf = { x: 4, y: 0, h: 4 },
  pools = [];

const signed = (ring, x, z) => {
  // metres to the outline, positive inside
  let d = 1e9,
    odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j],
      [bx, bz] = ring[i],
      ex = bx - ax,
      ez = bz - az,
      t = Math.min(
        1,
        Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)),
      ),
      qx = ax + ex * t - x,
      qz = az + ez * t - z;
    d = Math.min(d, qx * qx + qz * qz);
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
      odd = !odd;
  }
  return (odd ? 1 : -1) * Math.sqrt(d);
};

// Measure a body of water and return surface(geometry, run), which makes a geometry ready for waterMaterial().
// shapes: rings [[x, z], ...] that join into one; holes: rings cut out; rocks: [x, z, radius]; drops: [x, z, size] where water lands.
// kind: 0 a natural pond, 1 a built pool, 2 the tiled Gene Pool. foam: width of the white edge, against a pond's. run(i) -> [metres downstream, metres across, speed] for flowing water.
export function body({
  shapes,
  holes = [],
  rocks = [],
  drops = [],
  kind = 1,
  cell = 0.2,
  foam = 1,
  y,
}) {
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9;
  for (const r of shapes)
    for (const [x, z] of r) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
  x0 -= cell * 2;
  z0 -= cell * 2;
  const w = Math.ceil((x1 - x0) / cell) + 3,
    h = Math.ceil((z1 - z0) / cell) + 3;
  if (shelf.x + w > W) {
    shelf.y += shelf.h;
    shelf.x = 0;
    shelf.h = 0;
  }
  const ox = shelf.x,
    oy = shelf.y,
    fits = oy + h <= H && w <= W;
  if (fits) {
    shelf.x += w;
    shelf.h = Math.max(shelf.h, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = x0 + i * cell,
          z = z0 + j * cell,
          o = ((oy + j) * W + ox + i) * 4;
        let s = -1e9,
          g = 4,
          gx = 0,
          gz = 0;
        for (const r of shapes) s = Math.max(s, signed(r, x, z));
        for (const r of holes) s = Math.min(s, -signed(r, x, z));
        for (const [a, b, r] of rocks)
          s = Math.min(s, Math.hypot(x - a, z - b) - r);
        for (const [a, b, k = 1] of drops) {
          const dx = x - a,
            dz = z - b,
            l = Math.hypot(dx, dz),
            d = l / k;
          if (d < g) {
            g = d;
            gx = dx / (l || 1);
            gz = dz / (l || 1);
          }
        }
        texels[o] = half(Math.max(-1, Math.min(4, s)));
        texels[o + 1] = half(g);
        texels[o + 2] = half(gx);
        texels[o + 3] = half(gz);
      }
    map.needsUpdate = true;
  } else console.warn("water.js: the pool map is full");
  pools.push({ shapes, box: [x0, z0, x1, z1], y });
  return (g, run) => {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position,
      n = p.count,
      a = new Float32Array(n * 4),
      r = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a.set(
        fits
          ? [
              (ox + 0.5 + (p.getX(i) - x0) / cell) / W,
              (oy + 0.5 + (p.getZ(i) - z0) / cell) / H,
              kind,
              foam,
            ]
          : [0.5 / W, 0.5 / H, kind, foam],
        i * 4,
      );
      if (run) r.set(run(i), i * 3);
    }
    for (const k of Object.keys(g.attributes))
      if (k !== "position") g.deleteAttribute(k);
    g.setAttribute("aPool", new THREE.BufferAttribute(a, 4));
    g.setAttribute("aRun", new THREE.BufferAttribute(r, 3));
    return g;
  };
}
export const overWater = (x, z, y = 0) =>
  pools.some(
    (p) =>
      Math.abs((p.y ?? y) - y) < 0.9 &&
      x > p.box[0] &&
      x < p.box[2] &&
      z > p.box[1] &&
      z < p.box[3] &&
      p.shapes.some((r) => signed(r, x, z) > 0),
  );

// rings round whatever moves in the water: the player and the nearest turtles, named afresh every frame
const stirs = Array.from({ length: 6 }, () => new THREE.Vector3());
let stirred = 0;
export const stir = {
  begin() {
    for (const s of stirs) s.z = 0;
    stirred = 0;
  },
  add(x, z, k) {
    if (stirred < stirs.length && k > 0.01)
      stirs[stirred++].set(x, z, Math.min(1.5, k));
  },
};

// the Gene Pool's floor: one texel per tile
const bed = { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) },
  bedBox = { value: new THREE.Vector4(0, 0, 1, 1) };
export function tiles(x, z, size, cols, rows, at) {
  const d = new Uint8Array(cols * rows * 4),
    c = new THREE.Color();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const hex = at(i, j);
      if (hex) {
        c.set(hex);
        d.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * cols + i) * 4);
      }
    }
  bed.value = new THREE.DataTexture(d, cols, rows);
  bed.value.needsUpdate = true;
  bedBox.value.set(x, z, size, 0);
}

export const SMOOTH = /* glsl */ `vec4 sn(vec2 p) { vec2 i = floor(p), f = p - i; return texture2D(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0); }`; // noise without the lattice showing

let water;
export function waterMaterial() {
  if (water) return water;
  const tone = (...h) => ({ value: h.map((c) => new THREE.Color(c)) });
  water = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...U,
      uPools: { value: map },
      uStir: { value: stirs },
      uBed: bed,
      uBedBox: bedBox,
      uPond: tone("#9ba27a", "#5a8a78", "#2d6262"),
      uPool: tone("#a3c4b8", "#5b9a9a", "#2f6f7e"),
    },
    vertexShader: `attribute vec4 aPool; attribute vec3 aRun; varying vec3 vWorld, vRun; varying vec4 vPool; void main() { vPool = aPool; vRun = aRun; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${CHUNKS}${SMOOTH}
      varying vec3 vWorld, vRun; varying vec4 vPool; uniform sampler2D uPools, uBed; uniform vec4 uBedBox; uniform vec3 uStir[6], uPond[3], uPool[3];
      vec3 patter(vec2 p, float t) { vec2 i = floor(p); vec4 h = texture2D(uNoise, (i * 7.0 + 0.5) / 256.0); float k = fract(t + h.b); vec2 d = fract(p) - 0.3 - h.rg * 0.4; float l = length(d), e = smoothstep(0.07, 0.0, abs(l - k * 0.42)) * (1.0 - k); return vec3(d / max(l, 0.01) * e, e); } // one raindrop's ring per cell
      void main() {
        vec4 m = texture2D(uPools, vPool.xy); vec3 V = cameraPosition - vWorld; float far = length(V); V /= far; float T = uTime, gust = 0.7 + 0.35 * min(length(uWind), 2.4), flow = vRun.z;
        // three layers of ripples, each bending the next
        vec2 q = flow > 0.0 ? vec2(vRun.y * 1.5, vRun.x - T * flow) : vWorld.xz, dr = flow > 0.0 ? vec2(0.0) : normalize(uWind + 1e-3) * T * 0.2;
        vec4 na = sn(q * 0.85 + dr); vec2 a = na.xy - 0.5; vec4 nb = sn(mat2(0.8, 0.6, -0.6, 0.8) * q * 2.1 + a * 0.9 - dr * 1.6 + T * 0.05); vec2 b = nb.yz - 0.5; vec4 nc = sn(mat2(0.6, -0.8, 0.8, 0.6) * q * 4.9 + b * 1.2 + dr * 2.7); vec2 c = nc.zx - 0.5;
        vec2 s = (a * 0.75 + b * 0.7 + c * 0.42) * 0.3 * gust; float arcs = 0.0;
        // rings running out from splashes, from swimmers and from rain
        float k = exp(-m.g * 1.05) * smoothstep(3.6, 2.0, m.g), ph = m.g * 13.0 - T * 7.5 + a.x * 3.0 + (nb.a - 0.5) * 3.4; s += m.ba * cos(ph) * k * 0.42; arcs += smoothstep(0.72, 0.9, sin(ph) + b.x * 1.1) * k * 1.3 * vPool.w;
        for (int i = 0; i < 6; i++) { float p = uStir[i].z; if (p > 0.0) { vec2 d = vWorld.xz - uStir[i].xy; float l = length(d), e = exp(-l * 2.1) * p, w = l * 19.0 - T * 8.0; s += d / max(l, 0.05) * cos(w) * e * 0.5; arcs += smoothstep(0.7, 0.92, sin(w) + a.y * 0.8) * e; } }
        if (uWet > 0.1) { vec3 r = patter(vWorld.xz * 2.3, T * 0.9) + patter(vWorld.xz * 3.7 + 11.3, T * 1.15 + 0.4); s += r.xy * 0.5 * uWet; arcs += r.z * 0.5 * uWet * smoothstep(26.0, 8.0, far); }
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), r = reflect(-V, n); r.y = abs(r.y) + 0.004; r = normalize(r);
        float sh = shadowAt(vWorld, vec3(0, 1, 0)); vec3 L = lit(vec3(1.0), vec3(0, 1, 0), sh, vWorld, 0.1), sun = uSunTint * sh * (1.0 - uCloud * 0.75);

        // the water itself: clear over the edge, deepening in soft painted steps; the floor shifts with the view and the ripples
        float edge = m.r + a.x * 0.14, dep = smoothstep(0.0, 1.1, m.r); vec2 bp = vWorld.xz - V.xz / max(V.y, 0.2) * dep * 0.4 + s * 0.5;
        vec3 c0 = vPool.z < 0.5 ? uPond[0] : uPool[0], c1 = vPool.z < 0.5 ? uPond[1] : uPool[1], c2 = vPool.z < 0.5 ? uPond[2] : uPool[2];
        vec3 col = mix(c0, c1, smoothstep(0.02, 0.42, edge)); col = mix(col, mix(c1, c2, 0.55), smoothstep(0.55, 0.85, edge + b.x * 0.25)); col = mix(col, c2, smoothstep(1.35, 1.9, edge + b.y * 0.5));
        if (vPool.z > 1.5) { vec2 t = (vWorld.xz - V.xz / max(V.y, 0.2) * 0.12 + s * 0.16 - uBedBox.xy) / uBedBox.z, f = abs(fract(t) - 0.5); ivec2 id = ivec2(floor(t)), sz = textureSize(uBed, 0); col = mix(c0, c1, 0.35);
          if (id.x >= 0 && id.y >= 0 && id.x < sz.x && id.y < sz.y) { vec4 tc = texelFetch(uBed, id, 0); float g = max(f.x, f.y), aa = fwidth(t.x) + fwidth(t.y); col = mix(col, mix(tc.rgb, c1, 0.10), tc.a * (1.0 - smoothstep(0.47 - aa, 0.47 + aa, g) * step(aa, 0.5))); } }
        float web = abs(sn(bp * 1.5 + T * 0.17).r - sn(bp * 1.68 + 37.0 - T * 0.14).g); web = 1.0 - smoothstep(0.0, 0.11, web); // a net of sunlight on the floor
        vec3 o = col * L + (col * 0.5 + 0.06) * sun * web * web * mix(0.75, 0.3, dep) * (1.0 - uNight * 0.6);

        // what it mirrors: sky with a few painted clouds, and a ragged line of trees and walls low down
        vec3 sky = mix(horizonColor(r), uSkyMid, smoothstep(0.0, 0.25, r.y)); sky = mix(sky, uSkyTop, smoothstep(0.15, 0.85, r.y));
        sky = mix(sky, mix(uHorizon, uSunTint * 0.5 + uSkyAmb, 0.5), smoothstep(0.56, 0.6, sn(r.xz / (r.y + 0.25) * 1.6 + T * 0.01).b * 0.7 + nb.a * 0.3) * 0.55);
        vec4 wood = sn(normalize(r.xz) * 5.5 + floor(vWorld.xz / 64.0)); vec3 bank = (uSkyAmb * 0.55 + uSunTint * 0.3) * mix(vec3(0.10, 0.19, 0.08), vec3(0.34, 0.30, 0.22), smoothstep(0.6, 0.64, wood.g)); float top = 0.08 + 0.26 * wood.r;
        sky = mix(sky, bank, smoothstep(top + 0.05, top - 0.05, r.y) * 0.7);
        if (uLamp > 0.01) { vec2 p = (vWorld.xz + r.xz / r.y * 2.4 - uLampRect.xy) / uLampRect.zw; if (p.x > 0.0 && p.y > 0.0 && p.x < 1.0 && p.y < 1.0) { vec3 l = texture2D(uLampMap, p).rgb; sky += l * luma(l) * uLamp * 1.5 * smoothstep(0.13, 0.34, r.y); } } // lanterns; at a glance the ripples would scatter them into specks
        float fr = 0.05 + 0.95 * pow(1.0 - max(dot(n, V), 0.0), 4.0); o = mix(o, sky, min(fr, 0.86));

        // painted on top: curling highlights, foam where it meets the bank, white water where it falls
        float fade = smoothstep(70.0, 16.0, far), line = abs(sn(q * 0.8 + b * 0.55 + dr * 1.2 + 9.0).a - 0.5), curl = (1.0 - smoothstep(0.004, 0.016, line)) * smoothstep(0.52, 0.66, nb.a * 0.5 + na.b * 0.5) * 0.42;
        float ew = (m.r + (a.x * 0.14 + (nc.b - 0.5) * 0.07) * vPool.w) / vPool.w, lap = fract(T * 0.11 + na.b * 0.7), foam = 1.0 - smoothstep(0.03, 0.05, ew); foam = max(foam, (1.0 - smoothstep(0.01, 0.026, abs(ew - 0.1 - lap * 0.28))) * (1.0 - lap) * smoothstep(0.4, 0.5, nb.r) * 0.8);
        foam = max(foam, 1.0 - smoothstep(0.0, 0.07, m.g - 0.3 - (sn(m.ba * 1.5 + q * 3.5 + (m.g * 2.5 - T * 1.8) * vec2(0.8, 0.6)).r - 0.5) * 0.75)); // the boil under a jet
        if (flow > 0.0) { float st = sn(vec2(vRun.y * 10.0, (vRun.x - T * flow) * 1.7)).r; foam = max(foam, smoothstep(0.0, 0.06, st - mix(0.66, 0.40, smoothstep(0.7, 1.6, flow)))); }
        float white = min(1.0, max(foam * 0.92, max(arcs * 0.55, curl)) * mix(0.35, 1.0, fade)); o = mix(o, L * vec3(0.80, 0.88, 0.88) * mix(1.0, 0.80 + 0.2 * smoothstep(0.44, 0.50, sn((flow > 0.0 ? vec2(vRun.y * 15.0, (vRun.x - T * flow) * 2.6) : vWorld.xz * 8.0 + dr * 5.0)).b), smoothstep(0.3, 0.8, foam)), white); // foam in two tones
        // the sun breaks into sparks
        vec3 r2 = reflect(-V, normalize(vec3(-s.x * 1.5 - c.x * 0.16, 1.0, -s.y * 1.5 - c.y * 0.16))); float sp = max(dot(r2, uSunDir), 0.0); o += sun * (pow(sp, 46.0) * 0.16 + smoothstep(0.984, 0.994, sp) * smoothstep(0.42, 0.6, nc.a) * 2.6) * (1.0 - foam);
        gl_FragColor = vec4(fog(o, vWorld), 0.0);
      }`,
  });
  water.userData.water = true;
  return water;
}

// ---- jets and drops. A stream is a ribbon along its arc whose pattern is fixed to the moment each bit of water left the nozzle, so it truly flies.
const G = 9.81,
  SEG = 22;
const AIR = /* glsl */ `${CHUNKS}${SMOOTH} varying vec3 vW, vL, vSun; const float G = ${G};`;
const own = (o) =>
  Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U },
      ...o,
    }),
    { userData: { water: true } },
  );
const LIGHTS = `float sh = shadowAt(p, vec3(0, 1, 0)); vW = p; vL = lit(vec3(1.0), vec3(0, 1, 0), sh, p, 0.6); vSun = uSunTint * sh * (1.0 - uCloud * 0.75);`;
let ribbon, drop;
const ribbonMaterial = () =>
  (ribbon ||= own({
    vertexShader: /* glsl */ `${AIR} attribute vec3 aP, aV; attribute vec4 aO; varying vec4 vS; varying vec2 vB;
    void main() { float u = position.y, t = u * aO.x; vec2 w = uWind * 0.05 * t * t; vec3 p = aP + aV * t - vec3(-w.x, 0.5 * G * t * t, -w.y), d = aV - vec3(0.0, G * t, 0.0);
      vec3 eye = normalize(cameraPosition - p), side = normalize(cross(d, eye) + 1e-5); float far = distance(cameraPosition, p), wide = aO.y * (1.0 + 1.5 * u) , least = far * 0.0011; vB = vec2(aO.w, min(1.0, wide / least)); wide = max(wide, least);
      p += side * position.x * wide * 1.35; vS = vec4(position.x * 1.35, t, u, aO.z); ${LIGHTS} gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `${AIR} varying vec4 vS; varying vec2 vB;
    void main() { float born = uTime - vS.y, u = vS.z; float n1 = sn(vec2(vS.x * 1.2 + vS.w * 37.0, born * 11.0)).r, n2 = sn(vec2(vS.x * 2.6 + vS.w * 71.0, born * 27.0)).g;
      float e = abs(vS.x) + (n1 - 0.5) * (0.35 + 1.1 * u), br = smoothstep(vB.x, 1.0, u), a = (1.0 - smoothstep(0.78, 0.92, e)) * smoothstep(-0.04, 0.05, n1 * 0.5 + n2 * 0.5 - mix(-0.1, 0.60, br)); if (a < 0.02) discard;
      float st = max(smoothstep(0.5, 0.58, n2), smoothstep(0.5, 0.72, e)); vec3 V = normalize(vW - cameraPosition), c = vL * mix(vec3(0.40, 0.60, 0.64), vec3(0.88, 0.95, 0.95), st) + vSun * (0.22 * pow(max(dot(V, uSunDir), 0.0), 4.0) + 1.3 * smoothstep(0.74, 0.8, n2));
      a *= mix(0.55, 0.94, st) * vB.y; gl_FragColor = vec4(fog(c, vW) * a, a); }`,
  }));
const dropMaterial = () =>
  (drop ||= own({
    vertexShader: /* glsl */ `${AIR} attribute vec3 aP, aV; attribute vec4 aO; attribute vec2 aJ; varying vec2 vC; varying vec3 vD;
    void main() { float c = uTime / aO.x + aO.y, k = fract(c), t = k * aO.x; vec4 h = texture2D(uNoise, (vec2(floor(c) * 3.0, aO.y * 251.0) + 0.5) / 256.0) - 0.5; // each round takes its own path
      vec3 p, d; float size = aO.z, mist = aO.w, least;
      if (mist > 0.5) { p = aP + aV * t + h.xyz * vec3(0.5, 0.12, 0.5) * size + vec3(uWind.x, 0.0, uWind.y) * 0.22 * t; d = vec3(0.0); size *= 0.5 + k * 0.9; }
      else { d = aV + h.xyz * 2.0 * aJ.x; p = aP + d * t; p.y -= 0.5 * G * t * t; p.xz += uWind * 0.06 * t * t; d.y -= G * t; p.y = max(p.y, aJ.y); size *= 0.75 + h.a; }
      vec4 m = viewMatrix * vec4(p, 1.0); vec2 v = (mat3(viewMatrix) * d).xy; float l = length(v); v = l > 0.05 ? v / l : vec2(0.0, 1.0); least = -m.z * 0.0009; vD = vec3(k, mist, min(1.0, size / least)); size = max(size, least);
      ${LIGHTS} vC = position.xy; m.xy += (v * position.y * (1.0 + (1.0 - mist) * min(l * 0.28, 1.8)) + vec2(v.y, -v.x) * position.x) * size; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `${AIR} varying vec2 vC; varying vec3 vD;
    void main() { float r = length(vC); vec3 V = normalize(vW - cameraPosition); float back = pow(max(dot(V, uSunDir), 0.0), 4.0);
      if (vD.y > 0.5) { float a = smoothstep(1.0, 0.25, r + (sn(vC * 2.3 + vD.x * 2.0 + vW.xz).r - 0.5) * 0.8) * 0.16 * smoothstep(0.0, 0.2, vD.x) * smoothstep(1.0, 0.45, vD.x); gl_FragColor = vec4(fog(vL * 0.85 + vSun * back * 0.5, vW) * a, a); return; }
      if (r > 1.0) discard; float a = (1.0 - smoothstep(0.8, 1.0, r)) * 0.92 * vD.z * smoothstep(1.0, 0.93, vD.x), hi = smoothstep(0.5, 0.38, length(vC - vec2(-0.25, 0.3)));
      vec3 c = vL * mix(vec3(0.62, 0.80, 0.84), vec3(0.95, 1.0, 1.0), max(hi, smoothstep(0.55, 0.8, r))) + vSun * (hi * 0.5 + back * 0.4); gl_FragColor = vec4(fog(c, vW) * a, a); }`,
  }));

// Where and when a stream from p at velocity v comes down to height y.
export function landing(p, v, y) {
  const t =
    (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 2 * G * (p[1] - y)))) / G;
  return { t, x: p[0] + v[0] * t, z: p[2] + v[2] * t };
}
// spray([{ p, v, y, w, brk, n, j, size, splash, mist }]): p nozzle, v velocity (m/s), y the level it lands on, w half width of the stream (0 = only
// drops), brk where along the arc it starts to break up, n loose drops, j how far they stray (m/s), splash drops thrown up where it lands, mist puffs.
export function spray(list, rnd = Math.random) {
  const A = { p: [], v: [], o: [] },
    B = { p: [], v: [], o: [], j: [] },
    out = new THREE.Group(),
    box = new THREE.Box3(),
    V = new THREE.Vector3();
  const bead = (p, v, t, size, kind, j, floor) => {
    B.p.push(...p);
    B.v.push(...v);
    B.o.push(t, rnd(), size, kind);
    B.j.push(j, floor);
  };
  for (const {
    p,
    v,
    y,
    w = 0.02,
    brk = 0.45,
    n = 10,
    j = 0.25,
    size = 0.016,
    splash = 5,
    mist = 0,
  } of list) {
    const l = landing(p, v, y),
      R = () => rnd() * 2 - 1;
    for (let k = 0; k <= 6; k++) {
      const t = (l.t * k) / 6;
      box.expandByPoint(
        V.set(
          p[0] + v[0] * t,
          p[1] + v[1] * t - (G / 2) * t * t,
          p[2] + v[2] * t,
        ),
      );
    }
    if (w > 0) {
      A.p.push(...p);
      A.v.push(...v);
      A.o.push(l.t, w, rnd(), brk);
    }
    for (let i = 0; i < n; i++)
      bead(
        p,
        v,
        l.t * (0.94 + rnd() * 0.1),
        size * (0.6 + rnd() * 0.8),
        0,
        j,
        y,
      );
    for (let i = 0; i < splash; i++) {
      const a = rnd() * 6.283,
        s = 0.25 + rnd() * 0.6,
        up = 1 + rnd() * 1.5;
      bead(
        [l.x + R() * 0.05, y + 0.01, l.z + R() * 0.05],
        [Math.cos(a) * s, up, Math.sin(a) * s],
        (2 * up) / G,
        size * (0.45 + rnd() * 0.5),
        0,
        0.25,
        y,
      );
    }
    for (let i = 0; i < mist; i++)
      bead(
        [l.x, y + 0.08, l.z],
        [R() * 0.12, 0.22 + rnd() * 0.2, R() * 0.12],
        1.4 + rnd(),
        0.22 + rnd() * 0.16,
        1,
        0,
        y,
      );
  }
  const sphere = box.expandByScalar(0.7).getBoundingSphere(new THREE.Sphere()),
    add = (pos, idx, attrs, mat, n) => {
      if (!n) return;
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      for (const [k, a, s] of attrs)
        g.setAttribute(
          k,
          new THREE.InstancedBufferAttribute(new Float32Array(a), s),
        );
      g.instanceCount = n;
      g.boundingSphere = sphere;
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = 3;
      out.add(m);
    };
  const pos = [],
    idx = [];
  for (let i = 0; i <= SEG; i++) {
    pos.push(-1, i / SEG, 0, 1, i / SEG, 0);
    if (i < SEG)
      idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  add(
    pos,
    idx,
    [
      ["aP", A.p, 3],
      ["aV", A.v, 3],
      ["aO", A.o, 4],
    ],
    ribbonMaterial(),
    A.o.length / 4,
  );
  add(
    [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
    [0, 1, 2, 0, 2, 3],
    [
      ["aP", B.p, 3],
      ["aV", B.v, 3],
      ["aO", B.o, 4],
      ["aJ", B.j, 2],
    ],
    dropMaterial(),
    B.o.length / 4,
  );
  return out;
}
