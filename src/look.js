// look.js: the palette, the shared uniforms, and the shader chunks every material uses (noise, shadows, light, fog).
// Shaders write linear HDR; post.js does the tone curve and sRGB. Time of day and weather only ever touch U (sky.js).
import * as THREE from "three";

export const palette = {
  stucco: "#e6d3ae",
  trim: "#f0e4ca",
  base: "#c9b48e",
  tile: "#a9674b",
  concrete: "#f1ece0",
  panel: "#cfc6b6",
  glass: "#3d4a52",
  roof: "#dcd6ca",
  metal: "#8d9296",
  darkMetal: "#4a4b4d",
  wood: "#7a5236",
  brick: "#a3553b",
  ground: "#86896a",
  grass: "#70885a",
  park: "#6b8556",
  wood_: "#647c50",
  pitch: "#698c57",
  water: "#4f7f7c",
  path: "#c3baa9",
  road: "#6d7078",
  steps: "#c2b8a5",
  paving: "#a19c98",
  curb: "#b9b2a4",
  soil: "#8a6a4a",
  broad: "#8a9f5c",
  oak: "#758d52",
  olive: "#9aa582",
  palm: "#84955c",
  conifer: "#5f7d5a",
  jacaranda: "#a796cf",
  trunk: "#645b50",
  orange: "#ff6c0c",
  ink: "#3a2a1e",
  paper: "#fff6e6",
  red: "#b3261e",
  window: "#ffc27a",
};

// Value noise in a small tiling texture (r, g, b, a = four independent fields): no sin() hashes in hot shaders.
function noiseTexture(n = 256) {
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const a = new Uint8Array(n * n * 4);
  for (let i = 0; i < a.length; i++) a[i] = rnd() * 255;
  const t = new THREE.DataTexture(a, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const V = (...a) => ({ value: new THREE.Vector3(...a) }),
  F = (v) => ({ value: v });
export const U = {
  uTime: F(0),
  uSunDir: V(0.5, 0.5, 0.2),
  uSunTint: V(1.9, 1.5, 1.05),
  uSkyAmb: V(0.42, 0.5, 0.66),
  uBounce: V(0.3, 0.22, 0.14),
  uHorizon: V(0.8, 0.75, 0.7),
  uHorizonSun: V(1.2, 0.9, 0.6),
  uSkyTop: V(0.2, 0.4, 0.8),
  uSkyMid: V(0.5, 0.65, 0.85),
  uSunColor: V(1, 0.8, 0.5),
  uFog: { value: new THREE.Vector4(0.00035, 0.0001, 1 / 40, 0.93) },
  uNight: F(0),
  uWet: F(0),
  uCloud: F(0.3),
  uWind: { value: new THREE.Vector2(1, 0.4) },
  uFlash: F(0),
  uLamp: F(0),
  uNoise: { value: noiseTexture() },
  uShadow0: F(null),
  uShadow1: F(null),
  uShadowM0: { value: new THREE.Matrix4() },
  uShadowM1: { value: new THREE.Matrix4() },
  uShadowOn: F(1),
  uDynP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  uDynC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, // four moving lights: xyz + radius
  uLampMap: F(null),
  uLampRect: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, // rgb = lamplight on the ground, a = ground height (props.js)
};

export const COMMON = /* glsl */ `
precision highp sampler2DShadow;
uniform float uTime, uNight, uWet, uCloud, uShadowOn, uFlash, uLamp; uniform vec2 uWind; uniform sampler2D uNoise;
uniform vec3 uSunDir, uSunTint, uSkyAmb, uBounce, uHorizon, uHorizonSun, uSkyMid, uSkyTop; uniform vec4 uFog;
uniform sampler2D uLampMap; uniform vec4 uLampRect; uniform vec4 uDynP[4]; uniform vec3 uDynC[4];
uniform sampler2DShadow uShadow0, uShadow1; uniform mat4 uShadowM0, uShadowM1;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec4 noise(vec2 p) { return texture2D(uNoise, p / 256.0); }           // one lattice cell per unit
float fbm(vec2 p) { return noise(p).r * 0.5 + noise(p * 2.03 + 17.0).g * 0.3 + noise(p * 4.1 + 41.0).b * 0.2; }`;

export const SHADOW = /* glsl */ `
float tap(sampler2DShadow s, vec3 p, float r) {
  return (texture(s, p) * 2.0 + texture(s, p + vec3(r, r * .4, 0)) + texture(s, p + vec3(-r * .4, r, 0)) + texture(s, p + vec3(-r, -r * .4, 0)) + texture(s, p + vec3(r * .4, -r, 0))) / 6.0;
}
float shadowAt(vec3 wp, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec3 q = wp + n * 0.06 + uSunDir * 0.04;
  vec3 a = (uShadowM0 * vec4(q, 1.0)).xyz; vec2 e = abs(a.xy - 0.5);
  float m = max(e.x, e.y), s0 = 1.0, s1 = 1.0;
  if (m < 0.5 && a.z < 1.0) s0 = tap(uShadow0, vec3(a.xy, a.z - 0.0004), 0.0007);
  if (m > 0.42) {
    vec3 b = (uShadowM1 * vec4(q + n * 0.35, 1.0)).xyz; vec2 f = abs(b.xy - 0.5); float k = max(f.x, f.y);
    if (k < 0.5 && b.z < 1.0) s1 = mix(tap(uShadow1, vec3(b.xy, b.z - 0.0008), 0.0005), 1.0, smoothstep(0.42, 0.5, k));
  }
  return mix(s0, s1, smoothstep(0.42, 0.5, m));
}
float cloudShade(vec2 p) { // slow cloud shadows drifting over the ground
  float c = fbm(p / 190.0 + uTime * 0.004 * uWind);
  return 1.0 - smoothstep(0.62 - uCloud * 0.35, 0.78 - uCloud * 0.3, c) * 0.55 * min(1.0, uCloud * 1.6);
}`;

// Warm sun + cool sky from above + warm bounce from below, all multiplied into the surface's own colour, so shade keeps its hue.
export const LIGHT = /* glsl */ `
vec3 lit(vec3 albedo, vec3 n, float shadow, vec3 wp, float wrap) {
  float ndl = dot(n, uSunDir);
  float s = smoothstep(-wrap, 1.0, ndl) * 1.12; s = mix(s, smoothstep(0.0, 0.14, ndl) * 0.86, 0.62);   // mostly one clean step from light to shade, like paint
  vec3 sun = uSunTint * s * shadow * cloudShade(wp.xz);
  vec3 amb = mix(uBounce, uSkyAmb, n.y * 0.5 + 0.5) + uBounce * 0.35 * (1.0 - abs(n.y)) + uFlash * vec3(0.9, 1.0, 1.3);
  if (uLamp > 0.01) { vec2 q = (wp.xz - uLampRect.xy) / uLampRect.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { vec4 m = texture2D(uLampMap, q); amb += m.rgb * uLamp * exp(-max(wp.y - m.a - 2.5, 0.0) * 0.55) * (0.7 + 0.3 * abs(n.y)); } }
  for (int i = 0; i < 4; i++) { float r = uDynP[i].w; if (r > 0.0) { vec3 d = uDynP[i].xyz - wp; float a = max(0.0, 1.0 - dot(d, d) / (r * r)); if (a > 0.0) amb += uDynC[i] * a * a * (0.4 + 0.6 * max(dot(n, normalize(d)), 0.0)); } }
  return albedo * (sun + amb);
}
vec3 lit(vec3 albedo, vec3 n, vec3 wp) { return lit(albedo, n, dot(n, uSunDir) > -0.05 ? shadowAt(wp, n) : 0.0, wp, 0.08); }`;

export const FOG = /* glsl */ `
vec3 horizonColor(vec3 dir) {
  vec2 d = normalize(dir.xz + 1e-5), s = normalize(uSunDir.xz + 1e-5);
  return mix(uHorizon, uHorizonSun, pow(max(dot(d, s), 0.0), 3.0)) + uFlash * 0.4;
}
vec3 fog(vec3 col, vec3 wp) {
  vec3 v = wp - cameraPosition; float d = length(v), k = uFog.z;
  float fd = 1.0 - exp(-uFog.x * d);
  float hi = abs(v.y) > 0.01 ? (exp(-k * cameraPosition.y) - exp(-k * wp.y)) / (k * v.y) * d : exp(-k * cameraPosition.y) * d;
  float f = min(1.0 - (1.0 - fd) * exp(-uFog.y * max(hi, 0.0)), uFog.w);
  return mix(col, horizonColor(v / max(d, 1e-3)), f);
}`;
// Walls are never one flat colour. p runs along the wall and up it, in metres; fw is how much of it one pixel covers.
export const WORN = /* glsl */ `
vec3 worn(vec3 c, vec2 p, float fw) {
  float far = 1.0 - smoothstep(0.02, 0.30, fw), big = fbm(p * vec2(0.45, 0.62)), mid = fbm(p * vec2(1.7, 1.15) + 31.0);
  c *= 0.90 + 0.20 * big;
  c = mix(c, c * vec3(1.07, 1.05, 1.01), smoothstep(0.54, 0.56 + fw, mid) * 0.8 * far);                       // fresher patches with a trowelled edge
  c = mix(c, c * vec3(0.91, 0.89, 0.86), smoothstep(0.415, 0.39 - fw, mid) * 0.8 * far);                       // and older ones
  c *= 1.0 - 0.13 * smoothstep(0.56, 0.76, noise(vec2(p.x * 3.1, p.y * 0.22 + 5.0)).g) * far;                  // rain streaks
  return c * (1.0 + (noise(p * 14.0).b - 0.5) * 0.09 * (1.0 - smoothstep(0.01, 0.07, fw)));                    // grit
}`;
// What a material writes to alpha, for post.js to cut its outline by: 1 = unevenly, 0.5 = in plain steps (faces, and things
// too far off to take more), 0 = leave it smooth (sky, ground, water, grass), -1 = smooth
// even against something rough (letters on a wall).
export const ROUGH = /* glsl */ `
float rough(vec3 wp, float reach) { return 1.0 - 0.5 * smoothstep(reach * 0.5, reach, distance(wp, cameraPosition)); }`;
export const CHUNKS = COMMON + SHADOW + LIGHT + FOG + WORN + ROUGH;

// Depth-only materials for the shadow pass (shadow.js swaps them in). `sway` must match the colour material.
export const SWAY = /* glsl */ `
uniform float uTime; uniform vec2 uWind; uniform sampler2D uNoise;
vec3 sway(vec3 wp, float k) { // slow gusts over a small flutter; k grows toward the tips
  float g = texture2D(uNoise, (wp.xz * 0.06 - uWind * uTime * 1.3) / 256.0 * 3.0).r - 0.35;
  float w = length(uWind);
  wp.xz += uWind * k * g * 0.55 + k * 0.05 * w * vec2(sin(uTime * 3.1 + wp.x * 1.7 + wp.y), cos(uTime * 2.7 + wp.z * 1.9));
  return wp;
}`;
export const depthMaterial = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: U,
  vertexShader: `void main() { mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
    m = m * instanceMatrix;
    #endif
    gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }`,
  fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
});

// The same for bodies that bend (THREE.SkinnedMesh).
export const skinDepth = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `#include <skinning_pars_vertex>
void main() { vec3 transformed = position;
#include <skinbase_vertex>
#include <skinning_vertex>
gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0); }`,
  fragmentShader: "void main() { gl_FragColor = vec4(1.0); }",
});

// The one material for everything coloured per vertex: landmarks, props, characters.
// aGlow (0..1): the surface lights up at night (window panes, lamps); -1 - glow marks lettering, which is kept crisp. aTint: how much instanceColor applies.
// `built` is the same for walls: plaster laid on by hand, in patches, with streaks and the odd chip.
const solid = {};
export function solidMaterial(built = false) {
  return (solid[built] ||= new THREE.ShaderMaterial({
    uniforms: U,
    vertexColors: true,
    side: THREE.DoubleSide,
    defines: built ? { BUILT: 1 } : {},
    vertexShader: /* glsl */ `
      varying vec3 vCol, vN, vWorld; varying float vGlow, vText;
      attribute float aGlow;
      #ifdef USE_INSTANCING_COLOR
      attribute float aTint;
      #endif
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vCol = color; vGlow = aGlow < -0.5 ? -1.0 - aGlow : aGlow; vText = step(aGlow, -0.5);
        #ifdef USE_INSTANCING_COLOR
        vCol *= mix(vec3(1.0), instanceColor, aTint);
        #endif
        vec4 wp = m * vec4(position, 1.0); vWorld = wp.xyz;
        vN = mat3(m) * normal;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `${CHUNKS}
      varying vec3 vCol, vN, vWorld; varying float vGlow, vText;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float mott = fbm((abs(n.y) > 0.5 ? vWorld.xz : vWorld.xy + vWorld.zy) * 1.3);
        vec3 a = vCol * (0.97 + 0.06 * mott) * (1.0 - 0.25 * uWet * max(n.y, 0.0));
        #ifdef BUILT
        if (vGlow < 0.01) { vec2 p = abs(n.y) > 0.6 ? vWorld.xz : abs(n.x) > abs(n.z) ? vWorld.zy : vWorld.xy; a = worn(a, p, length(fwidth(p))); }
        #endif
        vec3 c = lit(a, n, vWorld);
        vec3 v = normalize(cameraPosition - vWorld);
        if (vGlow > 0.01) c += mix(uSkyMid * 0.4 * pow(max(1.0 - abs(dot(n, v)), 0.0), 3.0), vec3(0.0), uNight) * vGlow;
        c = fog(c, vWorld) + vec3(1.0, 0.62, 0.28) * vGlow * uLamp * 1.5;
        gl_FragColor = vec4(c, vText > 0.5 ? -1.0 : rough(vWorld, 70.0));
      }`,
  }));
}

// Characters: flat colour in two tones with a soft join and a thin lit rim, and no shadow of their own across the face.
// aGlow here means how soft the join is (1 = faces: no line at all).
// Bending bodies (THREE.SkinnedMesh) get their own copy, so that three never has to switch one material between the two.
const toon = {};
export function toonMaterial(bends = false) {
  return (toon[bends] ||= new THREE.ShaderMaterial({
    uniforms: U,
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `#include <skinning_pars_vertex>
      attribute float aGlow; varying vec3 vCol, vN, vWorld, vAt; varying float vSoft;
      void main() {
        vCol = color; vSoft = aGlow; vAt = position; vec3 transformed = position, objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0); vWorld = wp.xyz; vN = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `${CHUNKS}
      varying vec3 vCol, vN, vWorld, vAt; varying float vSoft;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(cameraPosition - vWorld);
        float cloth = 1.0 - smoothstep(0.65, 0.9, vSoft), blot = fbm(vAt.xy * 17.0 + vAt.zx * 13.0 + 7.0) - 0.5; vec3 col = vCol * (1.0 + blot * 0.42 * cloth);   // cloth and hair take the paint unevenly, faces do not
        float sh = shadowAt(vWorld + uSunDir * 0.8, n), b = smoothstep(mix(-0.02, -1.25, vSoft), mix(0.16, 0.75, vSoft), dot(n, uSunDir) + blot * 0.55 * cloth) * sh, rim = smoothstep(0.60, 0.80, 1.0 - max(dot(n, v), 0.0)) * (0.5 + 0.5 * n.y);
        vec3 dark = pow(col, vec3(1.14)) * vec3(0.94, 0.88, 0.94);
        vec3 c = lit(mix(dark, col, b), normalize(n * 0.5 + vec3(0.0, 0.8, 0.0)), 0.0, vWorld, 0.0) * 0.92;
        c += col * uSunTint * cloudShade(vWorld.xz) * b * 0.43 + col * (uSkyAmb * 0.35 + uSunTint * 0.10 * sh) * rim + vCol * vec3(0.13, 0.13, 0.17) * uNight; // a little moonlight of their own, so that faces stay readable
        gl_FragColor = vec4(fog(c, vWorld), mix(0.5, rough(vWorld, 24.0), cloth));
      }`,
  }));
}

// Paint a geometry one colour. All parts you merge must go through paint() so their attributes match.
export function paint(geo, hex, { glow = 0, shade = 1 } = {}) {
  if (geo.index) geo = geo.toNonIndexed();
  const c = new THREE.Color(hex),
    n = geo.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    a.set([c.r * shade, c.g * shade, c.b * shade], i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  geo.setAttribute(
    "aGlow",
    new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1),
  );
  geo.deleteAttribute("uv");
  return geo;
}

// Still or gently moving water: sky reflection by view angle, sun glitter, rain rings.
// Tag a mesh (or a whole tree of them) as a shadow caster.
export function casts(obj, depth = depthMaterial) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.layers.enable(1);
      o.userData.depth = depth;
    }
  });
  return obj;
}
