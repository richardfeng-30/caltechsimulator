// flame.js: the fire under the rocket pack. Each nozzle has a soft outer flame and a white-hot core, both solid shapes, so they hold up from
// every side, even looking straight up the exhaust. Colours fall in painted steps: white, yellow, orange, red at the licking edges.
import * as THREE from "three";
import { U, COMMON } from "./look.js";

export function createFlame(nozzles) {
  // nozzles: [x, y, z] in the frame of whatever the flame is added to; it burns along -y, leaning out behind
  const P = [],
    K = [],
    I = [],
    RING = 14,
    LONG = 16;
  for (const core of [0, 1])
    for (const [i] of nozzles.entries()) {
      const o = P.length / 3;
      for (let a = 0; a <= LONG; a++)
        for (let b = 0; b <= RING; b++) {
          P.push((b / RING) * 6.28319, a / LONG, i);
          K.push(core);
          if (a < LONG && b < RING) {
            const q = o + a * (RING + 1) + b;
            I.push(q, q + RING + 1, q + 1, q + 1, q + RING + 1, q + RING + 2);
          }
        }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aCore", new THREE.Float32BufferAttribute(K, 1));
  g.setIndex(I);
  const u = {
    uPower: { value: 0 },
    uLong: { value: 0 },
    uLean: { value: new THREE.Vector3() },
    uNozzle: { value: nozzles.map((n) => new THREE.Vector3(...n)) },
  };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U, ...u },
      vertexShader: /* glsl */ `${COMMON} attribute float aCore; uniform float uPower, uLong; uniform vec3 uLean, uNozzle[${nozzles.length}]; varying vec3 vN, vV; varying vec4 vF;
      float wide(float u, float T, float k) { float r = mix(0.040, 0.072 + 0.016 * uPower, smoothstep(0.0, 0.2, u)) * pow(max(1.0 - u, 0.0), 0.62); // a drop: narrow at the nozzle, swelling, drawn to a point
        return k > 0.5 ? r * 0.50 * (1.0 + 0.30 * uPower * sin(u * 25.0 - 1.0) * (1.0 - u)) : r; } // the core pinches into the bright knots a real rocket shows
      void main() { float k = aCore, u = position.y, a = position.x, T = uTime + position.z * 7.3, L = uLong * mix(1.0, 0.60, k); vec2 d = vec2(cos(a), sin(a));
        float r = wide(u, T, k), lick = (texture2D(uNoise, vec2(a * 0.6366 + position.z * 9.0, u * 3.2 - T * 9.0) / 256.0).r - 0.5) * u * (1.0 - k * 0.7);
        vec3 p = uNozzle[int(position.z)] + vec3(d.x * r * (1.0 + lick * 0.9), -u * L, d.y * r * (1.0 + lick * 0.9)); p += uLean * u * u * L; p.xz += 0.028 * u * vec2(sin(T * 31.0 + u * 7.0), cos(T * 27.0 + u * 6.0)) * (0.5 + 0.5 * uPower);
        float e = 0.02, s = (wide(min(u + e, 1.0), T, k) - r) / (e * L + 1e-4); vN = normalize(mat3(modelMatrix) * vec3(d.x, s, d.y)); vec4 w = modelMatrix * vec4(p, 1.0); vV = cameraPosition - w.xyz; vF = vec4(a * 0.6366 + position.z * 9.0, u, k, T); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `${COMMON} uniform float uPower; varying vec3 vN, vV; varying vec4 vF;
      void main() { float u = vF.y, f = abs(dot(normalize(vN), normalize(vV))), T = vF.w; float n = texture2D(uNoise, vec2(vF.x, u * 2.6 - T * 8.0) / 256.0).r * 0.6 + texture2D(uNoise, vec2(vF.x * 2.0 + 5.0, u * 6.0 - T * 13.0) / 256.0).g * 0.4 - 0.5;
        if (vF.z > 0.5) { float h = f * 1.25 * (1.0 - u * 0.8) + n * 0.5 * u, a = smoothstep(0.10, 0.2, h); if (a < 0.02) discard; vec3 c = mix(vec3(2.6, 1.75, 0.62), vec3(3.4, 3.0, 2.3), smoothstep(0.34, 0.42, h)); c = mix(c, vec3(1.5, 2.2, 3.6), smoothstep(0.16, 0.02, u) * 0.75); gl_FragColor = vec4(c * a, a); return; }
        float h = f * 1.15 * (1.05 - u * 0.75) + n * (0.35 + 0.9 * u); float a = smoothstep(0.17, 0.22, h); if (a < 0.02) discard;
        vec3 c = mix(vec3(1.25, 0.20, 0.04), vec3(1.75, 0.55, 0.07), smoothstep(0.30, 0.35, h)); c = mix(c, vec3(2.1, 1.15, 0.22), smoothstep(0.54, 0.60, h)); a *= mix(0.72, 0.92, smoothstep(0.30, 0.5, h)); gl_FragColor = vec4(c * a, a); }`,
    }),
  );
  m.geometry.boundingSphere = new THREE.Sphere(
    new THREE.Vector3(0, -0.4, 0.2),
    1.6,
  );
  m.renderOrder = 6;
  m.frustumCulled = false;
  m.scale.setScalar(0);
  let power = 0,
    long = 0,
    warm = 2; // the first frames draw it at no size, behind the loading screen, to have its shader ready
  // on: burning; thrust 0..1; drag: how the air bends the flame, in the same frame
  return {
    mesh: m,
    get long() {
      return long;
    },
    update(dt, on, thrust, drag) {
      if (warm-- > 0) return;
      m.scale.setScalar(1);
      const want = on ? 0.42 + thrust * 0.58 : 0;
      power += (want - power) * Math.min(1, dt * (want > power ? 11 : 7));
      m.visible = power > 0.03;
      if (!m.visible) return;
      long = power * (0.95 + Math.random() * 0.16);
      u.uPower.value = power;
      u.uLong.value = long;
      u.uLean.value.lerp(drag, Math.min(1, dt * 9));
    },
  };
}
