// sky.js: sun path for Pasadena, keyframed time of day, weather, the sky dome with drifting clouds, stars, and the
// San Gabriel Mountains to the north. Everything writes into the shared uniforms U; no material knows the hour.
import * as THREE from "three";
import { U, CHUNKS, palette } from "./look.js";
import { rng } from "./geom.js";

const K = (h, top, mid, hor, horSun, sun, si, amb, ai, night) => ({
  h,
  top,
  mid,
  hor,
  horSun,
  sun,
  si,
  amb,
  ai,
  night,
});
//       hour  zenith     mid sky    horizon    toward sun  sun colour  power  sky fill  power  night
const KEYS = [
  K(
    0,
    "#070d24",
    "#101b3c",
    "#1c2a4c",
    "#1f2d50",
    "#8fa8e0",
    0.3,
    "#4a66b0",
    0.3,
    1,
  ),
  K(
    5,
    "#0c1533",
    "#1d2b55",
    "#3a3f66",
    "#59486a",
    "#8fa8e0",
    0.22,
    "#5168ac",
    0.32,
    1,
  ),
  K(
    6.3,
    "#2c4a86",
    "#8a7fa6",
    "#e0a08c",
    "#ffb072",
    "#ffab6a",
    0.9,
    "#8a8fc0",
    0.48,
    0.45,
  ),
  K(
    7.5,
    "#3f78c0",
    "#9dbbd8",
    "#edd3b4",
    "#ffdca4",
    "#ffdcb4",
    1.6,
    "#a6b4d2",
    0.7,
    0.02,
  ),
  K(
    10,
    "#4b86cc",
    "#9cc3e4",
    "#cfe0ea",
    "#f2ecd6",
    "#fff0d2",
    2.35,
    "#9dbbe4",
    0.66,
    0,
  ),
  K(
    13,
    "#4683cd",
    "#98c1e6",
    "#cbe0ee",
    "#eef0e2",
    "#fff5e0",
    2.5,
    "#a2c0e8",
    0.7,
    0,
  ),
  K(
    15.5,
    "#4a82c4",
    "#a2c2da",
    "#e4dcc6",
    "#ffe8b8",
    "#ffe9c6",
    1.85,
    "#a9b9d4",
    0.74,
    0,
  ),
  K(
    17.2,
    "#3b69ac",
    "#a9b4c4",
    "#f0cb9c",
    "#ffcf8e",
    "#ffd2a0",
    1.72,
    "#a8b0c8",
    0.78,
    0.05,
  ),
  K(
    18.3,
    "#35508e",
    "#a88fa4",
    "#f0a274",
    "#ff9f58",
    "#ffa469",
    1.3,
    "#9a98ba",
    0.6,
    0.4,
  ),
  K(
    19.2,
    "#1c2b60",
    "#5b5486",
    "#b4738a",
    "#e88468",
    "#d99ab0",
    0.16,
    "#6672b0",
    0.46,
    0.85,
  ),
  K(
    20.3,
    "#0a1230",
    "#182449",
    "#2c3861",
    "#3a3e66",
    "#8fa8e0",
    0.26,
    "#4a64ac",
    0.32,
    1,
  ),
  K(
    24,
    "#070d24",
    "#101b3c",
    "#1c2a4c",
    "#1f2d50",
    "#8fa8e0",
    0.3,
    "#4a66b0",
    0.3,
    1,
  ),
].map((k) => {
  for (const c of ["top", "mid", "hor", "horSun", "sun", "amb"])
    k[c] = new THREE.Color(k[c]);
  return k;
});

//                       cloud cover, sun kept, fog multiplier, rain, wind, warm haze, thunder
export const WEATHER = {
  clear: {
    name: "Clear",
    cloud: 0.16,
    sun: 1.0,
    fog: 1.0,
    rain: 0,
    wind: 0.6,
    haze: 0,
    bolt: 0,
  },
  clouds: {
    name: "Scattered clouds",
    cloud: 0.5,
    sun: 0.95,
    fog: 1.1,
    rain: 0,
    wind: 1.0,
    haze: 0,
    bolt: 0,
  },
  marine: {
    name: "Marine layer",
    cloud: 0.9,
    sun: 0.34,
    fog: 5.5,
    rain: 0,
    wind: 0.4,
    haze: 0,
    bolt: 0,
  },
  rain: {
    name: "Rain",
    cloud: 0.95,
    sun: 0.2,
    fog: 3.2,
    rain: 0.7,
    wind: 1.2,
    haze: 0,
    bolt: 0,
  },
  storm: {
    name: "Thunderstorm",
    cloud: 1.0,
    sun: 0.08,
    fog: 3.8,
    rain: 1,
    wind: 2.2,
    haze: 0,
    bolt: 1,
  },
  santaana: {
    name: "Santa Ana wind",
    cloud: 0.05,
    sun: 1.05,
    fog: 1.5,
    rain: 0,
    wind: 3.4,
    haze: 0.5,
    bolt: 0,
  },
};
const NEXT = {
  clear: ["clouds", "clouds", "santaana", "marine"],
  clouds: ["clear", "rain", "clear"],
  marine: ["clear", "clouds"],
  rain: ["clouds", "storm", "clouds"],
  storm: ["rain", "clouds"],
  santaana: ["clear"],
};

export function createSky(scene) {
  const env = {
    hour: 16.9,
    rate: 1 / 60,
    weather: "clear",
    auto: true,
    left: 110,
    now: { ...WEATHER.clear },
    rain: 0,
    flash: 0,
    onThunder: null,
  };
  const lat = THREE.MathUtils.degToRad(34.14),
    dec = THREE.MathUtils.degToRad(9); // a mild October-ish sun
  const t1 = new THREE.Color(),
    grey = new THREE.Color(),
    warm = new THREE.Color("#e9a860");
  const set = (u, c, k = 1) => u.value.set(c.r * k, c.g * k, c.b * k);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(8000, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...U, uSunPos: { value: new THREE.Vector3() } },
      vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `${CHUNKS}
      uniform vec3 uSunColor, uSunPos; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.0), sd = max(dot(d, uSunPos), 0.0);
        vec3 c = mix(horizonColor(d), uSkyMid, smoothstep(0.0, 0.22, h)); c = mix(c, uSkyTop, smoothstep(0.12, 0.8, h));
        float day = 1.0 - uNight;
        c += uSunColor * (0.35 * pow(sd, 6.0) * 0.5 + 0.5 * pow(sd, 60.0)) * (0.15 + day) * (1.0 - uCloud * 0.6);
        float open = 1.0 - smoothstep(0.55, 0.95, uCloud);
        c += uSunColor * smoothstep(0.99945, 0.9997, sd) * 9.0 * open * smoothstep(-0.03, 0.0, uSunPos.y);
        if (uNight > 0.02 && d.y > 0.0) { // stars, and a moon where the night light comes from
          vec2 s = d.xz / (1.0 + d.y) * 190.0, i = floor(s); vec4 r = texture2D(uNoise, (i + 0.5) / 256.0);
          float tw = 0.6 + 0.4 * sin(uTime * 2.0 + r.a * 40.0);
          c += step(0.965, r.r) * smoothstep(0.42, 0.0, length(fract(s) - 0.5)) * r.g * 1.3 * tw * smoothstep(0.55, 1.0, uNight) * open * smoothstep(0.02, 0.25, d.y);
          float m = dot(d, uSunDir); c += vec3(0.95, 0.97, 1.0) * smoothstep(0.9994, 0.9996, m) * 2.2 * smoothstep(0.6, 1.0, uNight) * open + vec3(0.25, 0.32, 0.5) * pow(max(m, 0.0), 90.0) * uNight;
        }
        float ov = smoothstep(0.7, 0.95, uCloud);
        vec3 lit1 = mix(uHorizon, uSunColor, 0.55) * (0.30 + 0.80 * day) * mix(1.08, 0.6, uCloud * uCloud), lit2 = mix(uSkyMid, uHorizon, 0.6) * mix(0.96, 0.6, uCloud * uCloud);
        if (d.y > 0.02 && ov < 1.0) { // high cloud, brushed on in long flat strokes with a clean edge
          vec2 p = d.xz / (d.y + 0.22) * 2.6 + uTime * 0.0022 * uWind, q = vec2(dot(p, vec2(0.94, 0.34)), dot(p, vec2(-0.34, 0.94))); q.y += 0.5 * fbm(q * vec2(0.5, 0.9) + 3.0);
          float f = fbm(q * vec2(0.55, 2.6)) * 0.7 + fbm(q * vec2(1.7, 7.5) + 11.0) * 0.3, gap = fbm(p * 0.55 + 20.0), th = 0.63 - uCloud * 0.20 - (gap - 0.5) * 0.36;
          float a = smoothstep(th, th + 0.035, f), b = smoothstep(th + 0.075, th + 0.11, f);
          c = mix(c, mix(mix(c, lit1, 0.42), mix(c, lit1, 0.86), b), a * smoothstep(0.02, 0.14, d.y) * (1.0 - ov) * (0.35 + 0.65 * day));
        }
        if (d.y > -0.01 && d.y < 0.5 && ov < 1.0) { // heaped cloud standing on the skyline: rows of round puffs, two flat tones
          for (int k = 0; k < 2; k++) {
            float n = k == 0 ? 150.0 : 96.0, cell = 6.2831853 / n, rise = k == 0 ? 0.085 : 0.03, u = (atan(d.z, d.x) / 6.2831853 + 0.5) * n + uTime * (k == 0 ? 0.005 : 0.009) * uWind.x, best = -1.0; vec2 nb = vec2(0.0), wob = (vec2(fbm(vec2(u, d.y / cell) * 1.1), fbm(vec2(u, d.y / cell) * 1.1 + 31.0)) - 0.5) * 0.75;
            for (int j = -3; j <= 3; j++) for (int q = 0; q < 2; q++) { // each step along the skyline has a low wide puff and a smaller one on its shoulder
              float m = mod(floor(u) + float(j), n), at = m / 9.0, e = fract(at), g0 = texelFetch(uNoise, ivec2(int(at) * 5 + 3, 40 + k), 0).r, g1 = texelFetch(uNoise, ivec2(int(mod(floor(at) + 1.0, floor(n / 9.0))) * 5 + 3, 40 + k), 0).r, heap = smoothstep(0.50 - uCloud * 0.62, 1.0, mix(g0, g1, e * e * (3.0 - 2.0 * e)));
              if (heap <= 0.02) continue; vec4 h = texelFetch(uNoise, ivec2(int(m), 20 + k * 2 + q), 0); float R = (q == 0 ? 1.0 + 0.9 * h.r : 0.6 + 0.6 * h.r) * (0.45 + 0.9 * heap);
              vec2 o = vec2(u - floor(u) - float(j) - h.g, (d.y - rise) / cell - (q == 0 ? 0.35 : 1.3 + 1.1 * h.b) * heap * 1.7) + wob; float s = 1.0 - length(o) / R; if (s > best) { best = s; nb = o / R; }
            }
            float fw = 0.02 + 0.6 * fwidth(d.y) / cell, cover = smoothstep(0.0, fw, best) * smoothstep(rise - 0.03, rise + 0.05, d.y);
            vec2 L = normalize(vec2(dot(normalize(uSunPos.xz + 1e-4), normalize(vec2(-d.z, d.x) + 1e-4)), 1.1)); float hi = 1.0 - smoothstep(0.96, 1.02, length(nb - L * 0.34)); // a crescent of shade under each puff
            c = mix(c, mix(lit2, lit1, 0.42 + 0.58 * hi), cover * (k == 0 ? 0.70 : 0.92) * (1.0 - ov) * (0.22 + 0.78 * day));
          }
        }
        if (d.y > 0.01 && ov > 0.0) { // the grey lid of an overcast or rainy day
          vec2 p = d.xz / (d.y + 0.16) * 5.0 + uTime * 0.006 * uWind; vec2 w = p + fbm(p * 0.7) * 1.4;
          float f = fbm(w) * 0.65 + fbm(w * 2.7 + 9.0) * 0.35;
          float dens = ov * 0.96;
          float f2 = fbm(w + normalize(uSunPos.xz + 1e-4) * 0.35) * 0.65 + fbm(w * 2.7 + 9.0) * 0.35;
          float lightSide = clamp(0.55 + (f - f2) * 3.2, 0.0, 1.0);
          vec3 shade = mix(uSkyMid, uHorizon, 0.45) * mix(0.82, 0.5, uCloud * uCloud), bright = mix(uHorizon, uSunColor, 0.6) * (0.35 + 0.95 * day) * mix(1.1, 0.55, uCloud * uCloud);
          vec3 cl = mix(shade, bright, mix(lightSide * (1.0 - dens * 0.35), 0.18 + 0.5 * smoothstep(0.3, 0.75, f), ov)); cl = mix(cl, dot(cl, vec3(0.3, 0.5, 0.2)) * vec3(0.95, 1.0, 1.08), ov * 0.75); cl += uSunColor * pow(sd, 10.0) * (1.0 - dens) * 0.9 * day;
          c = mix(c, cl + uFlash * 0.8, dens * smoothstep(0.01, 0.16, d.y) * 0.94);
        }
        gl_FragColor = vec4(c, 0.0);
      }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);

  // the San Gabriels: one ridged height field in polar coordinates, foothills first, the range behind
  const r = rng(77),
    lat2 = new Float32Array(64 * 64).map(() => r()),
    L2 = (i, j) => lat2[(j & 63) * 64 + (i & 63)],
    sm = (t) => t * t * (3 - 2 * t);
  const vn = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = sm(x - i),
      v = sm(y - j);
    return (
      (L2(i, j) * (1 - u) + L2(i + 1, j) * u) * (1 - v) +
      (L2(i, j + 1) * (1 - u) + L2(i + 1, j + 1) * u) * v
    );
  };
  const ridged = (x, y) => {
    let s = 0,
      w = 0.55,
      t = 1;
    for (let o = 0; o < 5; o++) {
      const n = 1 - Math.abs(vn(x + o * 17.3, y + o * 9.1) * 2 - 1);
      s += n * n * w * t;
      t = Math.min(1, n * 1.5);
      w *= 0.52;
      x = x * 2.07 + 3.1;
      y = y * 2.07 + 1.7;
    }
    return s;
  };
  const NA = 300,
    ND = 44,
    A0 = 1.78,
    D0 = 2500,
    D1 = 9000,
    high = (a, d) => {
      const e = sm(Math.min(1, Math.max(0, (1.78 - Math.abs(a)) / 0.75))),
        x = (Math.sin(a) * d) / 1500,
        z = (-Math.cos(a) * d) / 1500,
        u = (d - D0) / (D1 - D0);
      const rise =
        260 * sm(Math.min(1, u / 0.22)) +
        1050 * sm(Math.min(1, Math.max(0, (u - 0.2) / 0.6)));
      return -50 + e * rise * (0.34 + 0.95 * ridged(x + 4.2, z + 8.8));
    };
  const pos = [],
    idx = [];
  for (let j = 0; j <= ND; j++)
    for (let i = 0; i <= NA; i++) {
      const a = -A0 + (2 * A0 * i) / NA,
        d = D0 + (D1 - D0) * (j / ND) ** 1.25;
      pos.push(Math.sin(a) * d, high(a, d), -Math.cos(a) * d);
    }
  for (let j = 0; j < ND; j++)
    for (let i = 0; i < NA; i++) {
      const k = j * (NA + 1) + i;
      idx.push(k, k + 1, k + NA + 2, k, k + NA + 2, k + NA + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const hills = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: U,
      vertexShader: `varying vec3 vW, vN; void main() { vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `${CHUNKS} varying vec3 vW, vN;
      void main() {
        vec3 d = normalize(vW), n = normalize(vN); if (n.y < 0.0) n = -n; float dist = length(vW.xz), gul = fbm(vW.xz * 0.006 + vW.y * 0.004);
        vec3 a = mix(vec3(0.12, 0.15, 0.08), vec3(0.31, 0.25, 0.17), smoothstep(0.38, 0.7, gul + (1.0 - n.y) * 0.35));
        vec3 c = a * (uSunTint * smoothstep(-0.08, 0.75, dot(normalize(n * vec3(1.5, 1.0, 1.5)), uSunDir)) * 1.15 + uSkyAmb * 0.75);
        float haze = clamp(1.0 - exp(-(dist - 900.0) * 0.00019) + uFog.x * 420.0 - 0.12 + exp(-max(vW.y, 0.0) * 0.011) * 0.34, 0.0, 0.995);
        c = mix(c, mix(horizonColor(d), uSkyMid, 0.35) * (1.0 - 0.3 * smoothstep(0.75, 1.0, uCloud) * smoothstep(60.0, 700.0, vW.y)), haze);
        gl_FragColor = vec4(c, 0.0);
      }`,
    }),
  );
  hills.frustumCulled = false;
  hills.renderOrder = -9;
  scene.add(hills);

  function sunAt(h, out) {
    // hour angle -> direction; -z is north
    const H = ((h - 12.6) / 12) * Math.PI,
      y =
        Math.sin(lat) * Math.sin(dec) +
        Math.cos(lat) * Math.cos(dec) * Math.cos(H);
    const x = -Math.cos(dec) * Math.sin(H),
      z =
        Math.cos(lat) * Math.sin(dec) -
        Math.sin(lat) * Math.cos(dec) * Math.cos(H);
    return out.set(x, y, -z).normalize();
  }
  const sun = dome.material.uniforms.uSunPos.value;
  let bolt = 8;
  function apply(dt) {
    const w = env.now,
      T = WEATHER[env.weather],
      k = 1 - Math.exp(-dt * 0.22);
    for (const f of ["cloud", "sun", "fog", "rain", "wind", "haze", "bolt"])
      w[f] += (T[f] - w[f]) * k;
    let i = 0;
    while (KEYS[i + 1].h < env.hour) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      t = (env.hour - a.h) / (b.h - a.h),
      n = (v) => a[v] + (b[v] - a[v]) * t,
      c = (v) => t1.lerpColors(a[v], b[v], t);
    const day = 1 - n("night"),
      over = Math.max(0, w.cloud - 0.55) / 0.45; // 1 = fully overcast
    grey
      .setRGB(0.5, 0.53, 0.57)
      .multiplyScalar(0.1 + 0.95 * day * (1 - 0.45 * w.bolt));
    const sky = (v, gk) => {
      const q = c(v);
      return q.lerp(grey, over * gk).lerp(warm, w.haze * 0.22 * day);
    };
    set(U.uSkyTop, sky("top", 0.82));
    set(U.uSkyMid, sky("mid", 0.85));
    set(U.uHorizon, sky("hor", 0.86), 1.0);
    set(U.uHorizonSun, sky("horSun", 0.8), 1.12);
    set(U.uSunColor, c("sun"), 1);
    set(U.uSunTint, c("sun"), n("si") * w.sun);
    set(U.uSkyAmb, sky("amb", 0.6), n("ai") * 1.22 * (1 + over * 0.55));
    const s = U.uSunTint.value,
      m = U.uSkyAmb.value;
    U.uBounce.value.set(
      s.x * 0.16 + m.x * 0.42,
      s.y * 0.138 + m.y * 0.37,
      s.z * 0.11 + m.z * 0.29,
    );
    U.uFog.value.set(
      0.0003 * w.fog + 0.0002 * w.haze,
      0.00012 * w.fog,
      1 / 45,
      0.94,
    );
    U.uNight.value = n("night");
    U.uLamp.value = THREE.MathUtils.smoothstep(
      Math.max(n("night"), over * 0.55),
      0.18,
      0.6,
    );
    U.uCloud.value = w.cloud;
    U.uWind.value.set(0.9, 0.42).multiplyScalar(w.wind * 0.55);
    env.rain = w.rain;
    U.uWet.value +=
      ((w.rain > 0.15 ? 1 : 0) - U.uWet.value) *
      (1 - Math.exp(-dt * (w.rain > 0.15 ? 0.25 : 0.04)));
    sunAt(env.hour, sun);
    if (sun.y > 0.03)
      U.uSunDir.value.copy(sun); // moonlight once the sun is down
    else U.uSunDir.value.set(-0.42, 0.72, 0.55).normalize();
    if (sun.y < 0.12 && sun.y > 0.03)
      U.uSunTint.value.multiplyScalar(
        THREE.MathUtils.smoothstep(sun.y, 0.03, 0.1),
      );
  }
  return {
    env,
    dome,
    next() {
      const o = NEXT[env.weather];
      return o[Math.floor(Math.random() * o.length)];
    },
    setWeather(w, now) {
      env.weather = w;
      env.left = 100 + Math.random() * 90;
      if (now) {
        Object.assign(env.now, WEATHER[w]);
        U.uWet.value = env.now.rain > 0.15 ? 1 : 0;
      }
    },
    update(dt, cam) {
      env.hour = (env.hour + dt * env.rate) % 24;
      U.uTime.value += dt;
      if (env.auto && (env.left -= dt) < 0) this.setWeather(this.next());
      apply(dt);
      env.flash *= Math.exp(-dt * 7);
      if (env.now.bolt > 0.5 && (bolt -= dt) < 0) {
        bolt = 5 + Math.random() * 12;
        env.flash = 1.2;
        env.onThunder?.();
      }
      U.uFlash.value =
        env.flash * (Math.sin(U.uTime.value * 60) > -0.4 ? 1 : 0.3);
      dome.position.copy(cam);
      hills.position.set(cam.x, 0, cam.z);
    },
  };
}
