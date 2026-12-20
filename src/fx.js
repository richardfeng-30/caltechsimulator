// fx.js: one pooled particle system (smoke, sparks, flame, leaves, splashes), rain, and drifting motes.
import * as THREE from "three";
import { U, CHUNKS } from "./look.js";
import { SMOOTH } from "./water.js";

export function createFx(scene, phone) {
  const N = phone ? 500 : 1400,
    P = new Float32Array(N * 3),
    V = new Float32Array(N * 3),
    C = new Float32Array(N * 4),
    S = new Float32Array(N * 3),
    L = new Float32Array(N * 2),
    K = [],
    D = new Float32Array(N * 3);
  let cur = 0;
  for (let i = 0; i < N; i++) K.push(null);
  const g = new THREE.BufferGeometry(),
    dyn = (a, n) =>
      new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", dyn(P, 3));
  g.setAttribute("aCol", dyn(C, 4));
  g.setAttribute("aS", dyn(S, 3));
  const pts = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U, uH: { value: 800 } },
      vertexShader: `attribute vec4 aCol; attribute vec3 aS; uniform float uH; varying vec4 vC; varying vec2 vG; varying vec3 vW; void main() { vC = aCol; vG = aS.yz; vW = position; vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(aS.x * uH / max(-m.z, 0.2), 420.0); }`,
      fragmentShader: /* glsl */ `${CHUNKS}${SMOOTH} varying vec4 vC; varying vec2 vG; varying vec3 vW; void main() { vec2 q = gl_PointCoord - 0.5; float r = length(q); if (r > 0.5) discard; float a = vC.a;
      if (vG.x > 3.5) { // vapour: no outline and no shaded side, only a soft veil with wisps in it that thins as it spreads
        float t = vG.x - 4.0, s = vG.y * 211.0, n = sn(q * 3.0 + s + t * 0.8).r * 0.65 + sn(q * 7.0 - s - t * 1.5).g * 0.35; a *= smoothstep(0.5, 0.05, r) * smoothstep(0.28, 0.82, n + 0.42 - r * 0.9) * 1.25 * (1.0 - t) * smoothstep(0.0, 0.08, t); if (a < 0.004) discard;
        vec3 c = lit(vC.rgb, vec3(0, 1, 0), 1.0, vW, 0.6) * (0.94 + 0.1 * n); c = mix(c, vec3(1.8, 0.85, 0.28), smoothstep(0.3, 0.0, t) * 0.75); gl_FragColor = vec4(fog(c, vW) * a, a); return; }
      if (vG.x > 2.5) { vec3 l = lit(vec3(0.95), vec3(0, 1, 0), 1.0, vW, 0.6) * mix(vec3(0.62, 0.80, 0.84), vec3(1.0), max(smoothstep(0.26, 0.36, r), smoothstep(0.16, 0.1, length(q + vec2(0.12, 0.14))))); a *= smoothstep(0.5, 0.42, r); gl_FragColor = vec4(fog(l, vW) * a, a); return; } // water
      if (vG.x > 1.5) { if (abs(q.x * 1.8 + q.y) > 0.42) discard; gl_FragColor = vec4(fog(lit(vC.rgb, vec3(0, 1, 0), 1.0, vW, 0.3), vW) * a, a); return; } // leaf, shard
      a *= smoothstep(0.5, 0.05, r); vec3 c = vG.x > 0.5 ? vC.rgb * a : fog(lit(vC.rgb, normalize(vec3(q.x, 0.8 - q.y, 0.2)), 1.0, vW, 0.6), vW) * a; gl_FragColor = vec4(c, vG.x > 0.5 ? a * 0.15 : a); }`,
    }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  scene.add(pts);
  const col = new THREE.Color(),
    R = () => Math.random() * 2 - 1;
  // emit({ p, v, spread, color, size, grow, life, a, kind: 'smoke' | 'glow' | 'leaf' | 'drop' | 'vapour', g (gravity), drag, floor }, n)
  function emit(o, n = 1) {
    for (let k = 0; k < n; k++) {
      const i = (cur = (cur + 1) % N),
        j = i * 3,
        s = o.spread ?? 0,
        b = o.box ?? 0;
      K[i] = o;
      P[j] = o.p.x + R() * b;
      P[j + 1] = o.p.y + R() * (o.boxY ?? b);
      P[j + 2] = o.p.z + R() * b;
      V[j] = (o.v?.x || 0) + R() * s;
      V[j + 1] = (o.v?.y || 0) + R() * s * (o.flat ?? 1);
      V[j + 2] = (o.v?.z || 0) + R() * s;
      L[i * 2] = L[i * 2 + 1] = (o.life ?? 1) * (0.7 + Math.random() * 0.6);
      col.set(
        Array.isArray(o.color)
          ? o.color[(Math.random() * o.color.length) | 0]
          : o.color,
      );
      const h = o.hdr ?? 1;
      D[j] = col.r * h;
      D[j + 1] = col.g * h;
      D[j + 2] = col.b * h;
    }
  }
  // rain: streaks in a box that travels with the camera; the GPU drops them
  const RN = phone ? 1400 : 4200,
    rp = [],
    rq = [];
  for (let i = 0; i < RN; i++) {
    const a = Math.random(),
      b = Math.random(),
      c = Math.random(),
      d = Math.random();
    rp.push(a, b, c, a, b, c);
    rq.push(0, d, 1, d);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
  rg.setAttribute("aE", new THREE.Float32BufferAttribute(rq, 2));
  const rain = new THREE.LineSegments(
    rg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...U, uRain: { value: 0 } },
      vertexShader: `attribute vec2 aE; uniform float uTime, uRain; uniform vec2 uWind; varying float vA; void main() { vec3 B = vec3(34.0, 22.0, 34.0); float sp = 17.0 + aE.y * 7.0; vec3 v = vec3(uWind.x * 2.6, -sp, uWind.y * 2.6); vec3 p = position * B + v * uTime; p = cameraPosition + mod(p - cameraPosition, B) - B * 0.5; p += v * aE.x * 0.030; vA = step(aE.y, uRain) * (1.0 - aE.x * 0.7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform vec3 uHorizon; varying float vA; void main() { gl_FragColor = vec4(uHorizon * 1.15 + 0.12, vA * 0.5); }`,
    }),
  );
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  // motes: dust in the sun by day, fireflies after dark
  const MN = phone ? 110 : 260,
    mp = [];
  for (let i = 0; i < MN; i++)
    mp.push(Math.random(), Math.random(), Math.random());
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.Float32BufferAttribute(mp, 3));
  const motes = new THREE.Points(
    mg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U, uH: pts.material.uniforms.uH, uDry: { value: 1 } },
      vertexShader: `uniform float uTime, uNight, uH; uniform vec2 uWind; varying float vA; void main() { vec3 B = vec3(26.0, 7.0, 26.0); vec3 p = position * B; float s = position.x * 40.0; p += vec3(uWind.x * uTime * 0.35 + sin(uTime * 0.4 + s), sin(uTime * 0.3 + s * 1.7) * 0.7, uWind.y * uTime * 0.35 + cos(uTime * 0.35 + s * 2.3)); vec3 c = cameraPosition; p = c + mod(p - c, B) - B * 0.5; vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m;
      float d = -m.z; vA = smoothstep(1.0, 3.5, d) * smoothstep(13.0, 8.0, d) * mix(0.35, step(0.72, position.y) * smoothstep(0.2, 1.0, sin(uTime * (1.0 + position.z) + s)) * 2.2, uNight); gl_PointSize = mix(0.016, 0.05, uNight) * uH / max(d, 0.5); }`,
      fragmentShader: `uniform vec3 uSunTint; uniform float uNight, uDry; varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(mix(uSunTint * 0.5, vec3(1.0, 0.95, 0.35), uNight) * smoothstep(0.5, 0.0, r) * vA * uDry, 1.0); }`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  let leafT = 0;
  return {
    emit,
    setHeight(h) {
      pts.material.uniforms.uH.value = h;
    },
    update(dt, env, cam, heightAt) {
      rain.visible = env.rain > 0.03;
      rain.material.uniforms.uRain.value = env.rain;
      motes.material.uniforms.uDry.value = 1 - Math.min(1, env.rain * 2);
      if (env.now.wind > 1.9 && (leafT -= dt) < 0) {
        leafT = 0.05;
        emit(
          {
            p: {
              x: cam.x + R() * 22 - 14,
              y: cam.y + 1 + R() * 4,
              z: cam.z + R() * 22,
            },
            v: { x: 7, y: 0.3, z: 3 },
            spread: 2,
            color: ["#b98a3c", "#9a6a34", "#8b9870", "#c9a24e"],
            size: 0.09,
            life: 3.5,
            kind: "leaf",
            g: 0.8,
            flutter: 1,
          },
          1,
        );
      }
      for (let i = 0; i < N; i++) {
        const o = K[i],
          j = i * 3;
        if (!o) {
          C[i * 4 + 3] = 0;
          S[i * 3] = 0;
          continue;
        }
        const l = (L[i * 2] -= dt);
        if (l <= 0) {
          K[i] = null;
          C[i * 4 + 3] = 0;
          S[i * 3] = 0;
          continue;
        }
        const t = 1 - l / L[i * 2 + 1],
          dr = Math.exp(-dt * (o.drag ?? 0));
        V[j] *= dr;
        V[j + 1] = V[j + 1] * dr - (o.g ?? 0) * dt;
        V[j + 2] *= dr;
        if (o.flutter) {
          V[j] += Math.sin(l * 7 + i) * dt * 8;
          V[j + 1] += Math.cos(l * 5 + i) * dt * 6;
        }
        P[j] += V[j] * dt;
        P[j + 1] += V[j + 1] * dt;
        P[j + 2] += V[j + 2] * dt;
        if (o.floor !== undefined && P[j + 1] < o.floor + 0.03) {
          P[j + 1] = o.floor + 0.03;
          V[j] *= 0.4;
          V[j + 2] *= 0.4;
          V[j + 1] *= -0.35;
        }
        C[i * 4] = D[j];
        C[i * 4 + 1] = D[j + 1];
        C[i * 4 + 2] = D[j + 2];
        C[i * 4 + 3] =
          (o.a ?? 1) *
          (o.kind === "vapour"
            ? 1
            : o.kind === "leaf" || o.kind === "drop"
              ? Math.min(1, (1 - t) * 5)
              : (1 - t) * Math.min(1, t * 12 + 0.3));
        S[i * 3] =
          (o.size ?? 0.2) *
          (1 +
            (o.grow ?? 0) * (o.kind === "vapour" ? 1 - (1 - t) * (1 - t) : t));
        S[i * 3 + 1] =
          o.kind === "glow"
            ? 1
            : o.kind === "leaf"
              ? 2
              : o.kind === "drop"
                ? 3
                : o.kind === "vapour"
                  ? 4 + Math.min(t, 0.999)
                  : 0;
        S[i * 3 + 2] = (i * 0.618) % 1;
      }
      for (const k of ["position", "aCol", "aS"])
        g.attributes[k].needsUpdate = true;
    },
  };
}
