// post.js: HDR scene target -> sun shafts + soft glow at low resolution -> film curve, grade, vignette, grain.
import * as THREE from 'three';
import { U } from './look.js';

const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function createPost(renderer) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera(), scene = new THREE.Scene(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; scene.add(quad);
  const H = { type: THREE.HalfFloatType, depthBuffer: false }, mk = (fs, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs });
  let main, b0, b1, b2, b3, samples = 4;
  const uT = () => ({ t: { value: null }, d: { value: new THREE.Vector2() } });
  const bright = mk(`uniform sampler2D t; uniform vec2 d; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(texture2D(t, vUv + d * (vec2(i & 1, i >> 1) - 0.5) * 2.0).rgb, 12.0) * 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.25, 3.0, l), 1.0); }`, uT());
  const blur = mk(`uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, vUv).rgb * 0.227; float w[4] = float[4](0.194, 0.121, 0.054, 0.016); for (int i = 0; i < 4; i++) { vec2 o = d * (float(i) + 1.0) * 1.4; c += (texture2D(t, vUv + o).rgb + texture2D(t, vUv - o).rgb) * w[i]; } gl_FragColor = vec4(c, 1.0); }`, uT());
  // sun shafts: smear the bright sky from the sun's place on screen
  const shafts = mk(`uniform sampler2D t, g; uniform vec2 uSun; uniform float uK; void main() { vec3 c = vec3(0.0); if (uK > 0.001) { vec2 s = (uSun - vUv) / 22.0, p = vUv + s * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.067, 0.00584)))); float w = 1.0; for (int i = 0; i < 20; i++) { c += min(texture2D(t, p).rgb, 5.0) * w; w *= 0.93; p += s; } c *= uK * 0.055; } gl_FragColor = vec4(c + texture2D(g, vUv).rgb, 1.0); }`, { t: { value: null }, g: { value: null }, uSun: { value: new THREE.Vector2() }, uK: { value: 0 } });
  const out = mk(/* glsl */`uniform sampler2D t, g0, g1; uniform float uTime, uNight, uGlow, uFade, uRain; uniform vec2 uRes;
    vec3 film(vec3 x) { x *= 0.80; float p = max(x.r, max(x.g, x.b)); x = mix(x, vec3(dot(x, vec3(0.3, 0.5, 0.2))), smoothstep(0.9, 5.0, p) * 0.4); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 c = texture2D(t, vUv).rgb; c = max(c, 0.0);
      c += (texture2D(g0, vUv).rgb * 0.55 + texture2D(g1, vUv).rgb * 0.75) * uGlow;
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.62;
      c = film(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.02);
      c = mix(c, c * vec3(1.025, 1.0, 0.955) + vec3(0.018, 0.013, 0.018), 0.85);             // warm print, lifted blacks
      c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      float n = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453); c += (n - 0.5) * 0.022 * (1.0 - l * 0.6);
      gl_FragColor = vec4(c * uFade, 1.0);
    }`, { t: { value: null }, g0: { value: null }, g1: { value: null }, uTime: U.uTime, uNight: U.uNight, uGlow: { value: 0.5 }, uFade: { value: 1 }, uRain: { value: 0 }, uRes: { value: new THREE.Vector2() } });
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const pass = (m, src, to, dx, dy) => { m.uniforms.t.value = src.texture; m.uniforms.d.value.set(dx / src.width, dy / src.height); run(m, to); };
  const v = new THREE.Vector3(), f = new THREE.Vector3(); let effects = true;
  return {
    out, get target() { return main; }, set effects(x) { effects = x; },
    resize(w, h, s = samples) { samples = s; for (const r of [main, b0, b1, b2, b3]) r?.dispose(); const R = (k, o) => new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o);
      main = R(1, { type: THREE.HalfFloatType, samples }); b0 = R(4, H); b1 = R(4, H); b2 = R(12, H); b3 = R(12, H); out.uniforms.uRes.value.set(w, h); },
    render(world, camera, sunPos) {
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(world, camera);
      const info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      if (effects) {
        pass(bright, main, b0, 1, 1); pass(blur, b0, b1, 1, 0); pass(blur, b1, b0, 0, 1);
        pass(blur, b0, b2, 2.5, 0); pass(blur, b2, b3, 0, 1); pass(blur, b3, b2, 1, 0);
        camera.getWorldDirection(f); v.copy(sunPos).multiplyScalar(1000).add(camera.position).project(camera); const face = f.dot(sunPos);
        shafts.uniforms.uSun.value.set(v.x * .5 + .5, v.y * .5 + .5); shafts.uniforms.uK.value = THREE.MathUtils.smoothstep(face, .25, .85) * THREE.MathUtils.smoothstep(sunPos.y, -.04, .04) * (1 - U.uCloud.value * .75) * .55;
        shafts.uniforms.t.value = b0.texture; shafts.uniforms.g.value = b0.texture; run(shafts, b1); pass(blur, b1, b3, 1, 1);
        out.uniforms.g0.value = b1.texture; out.uniforms.g1.value = b2.texture; out.uniforms.uGlow.value = .42 + .25 * U.uNight.value;
      } else out.uniforms.uGlow.value = 0;
      out.uniforms.t.value = main.texture; run(out, null); return info;
    },
  };
}
