// model-view.js: draws the loading model with plain WebGL 2. Runs as a worker on an OffscreenCanvas, or on the page.
const BG = [0.122, 0.125, 0.129],
  C0 = [-30, 70]; // backdrop (matches style.css) and the middle of campus
const COMMON = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec2 uShift; uniform float uNow, uRise, uLand, uIn; out vec3 vC;
const vec3 BG = vec3(${BG}); const vec2 C0 = vec2(${C0.map((v) => v.toFixed(1))});
float grow(float t) { t = clamp(t, 0.0, 1.0); float s = t - 1.0; return 1.0 + 2.2 * s * s * s + 1.2 * s * s; }
void place(vec3 p) { gl_Position = uVP * vec4(p, 1.0); gl_Position.xy += uShift * gl_Position.w; vC = mix(vC, BG, max(1.0 - uIn, smoothstep(560.0, 960.0, distance(p.xz, C0)))); }
`;
const VS =
  COMMON +
  `in vec3 aPos; in vec4 aCol, aNor;
void main() { vec3 p = aPos, n = aNor.xyz; float k = aNor.w * 127.0; vC = aCol.rgb;
  if (k > 0.5) { float g = grow((uNow - uRise - aCol.a * 1.3) / 0.75); p.y *= g; if (g <= 0.002) p.y = -1.0; if (k > 1.5) vC = mix(vec3(0.85, 0.835, 0.80), vC, smoothstep(0.0, 0.7, uNow - uLand - aCol.a * 0.8)); vC *= n.y > 0.5 ? 1.0 : 0.66 + 0.2 * dot(n, vec3(-0.55, 0.0, 0.83)) - 0.06 * (1.0 - smoothstep(0.0, 9.0, p.y)); }
  place(p); }`;
const TS =
  COMMON +
  `in vec3 aPos; in vec4 aTree; uniform float uTrees;
void main() { float h = fract(sin(dot(aTree.xy, vec2(12.9898, 78.233))) * 43758.5453), g = grow((uNow - uTrees - distance(aTree.xy, C0) / 900.0 * 0.9 - h * 0.3) / 0.6); vec3 p = aPos * vec3(1.0, 1.0, 1.0) * aTree.z * g * (0.8 + 0.4 * h); vC = mix(vec3(0.15, 0.19, 0.15), mix(vec3(0.36, 0.52, 0.28), vec3(0.49, 0.63, 0.34), h), aTree.w) * (0.72 + 0.4 * smoothstep(0.0, 6.0, aPos.y)); p.xz += aTree.xy; if (g <= 0.0) p.y = -1.0; place(p); }`;
const FS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o; void main() { o = vec4(vC, 1.0); }`;
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

export function createModelView(canvas, { w, h, dpr, wide, calm }) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl) throw new Error("no webgl2");
  const program = (vs) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, FS],
    ]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) || "link");
    const u = {};
    for (const n of [
      "uVP",
      "uShift",
      "uNow",
      "uRise",
      "uLand",
      "uIn",
      "uTrees",
    ])
      u[n] = gl.getUniformLocation(p, n);
    return { p, u, at: (n) => gl.getAttribLocation(p, n) };
  };
  const solid = program(VS),
    tree = program(TS),
    buf = (data, loc, n, type, norm, div) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, type, norm, 0, 0);
      if (div) gl.vertexAttribDivisor(loc, div);
    };
  const now = () => performance.now() / 1000,
    t0 = now(),
    T = { in: 1e9, rise: 1e9, land: 1e9, trees: 1e9, dive: 1e9 };
  let mesh = null,
    wood = null,
    goal = C0,
    dead = false,
    yaw = 0.34,
    last = t0;
  const size = (s) => {
    ({ w, h, dpr, wide } = s);
    canvas.width = Math.max(2, Math.round(w * dpr));
    canvas.height = Math.max(2, Math.round(h * dpr));
  };
  size({ w, h, dpr, wide });
  const camera = (t) => {
    // orbit the middle of campus; at the end, drop towards where the player stands
    const k = calm ? 0 : ease((t - T.dive) / 1.1),
      asp = w / h,
      fov = 0.5,
      fit = wide ? Math.max(1, 1.55 / asp) : Math.max(0.8, 0.62 / asp),
      D = 1960 * fit * (1 - k) + 330 * k,
      pitch = 0.74 - 0.2 * k,
      tx = C0[0] + (goal[0] - C0[0]) * k,
      tz = C0[1] + (goal[1] - C0[1]) * k;
    const cp = Math.cos(pitch),
      e = [
        tx + Math.sin(yaw) * cp * D,
        Math.sin(pitch) * D,
        tz + Math.cos(yaw) * cp * D,
      ],
      f = [tx - e[0], -e[1], tz - e[2]].map((v) => v / D),
      r = [Math.cos(yaw), 0, -Math.sin(yaw)],
      u = [
        r[1] * f[2] - r[2] * f[1],
        r[2] * f[0] - r[0] * f[2],
        r[0] * f[1] - r[1] * f[0],
      ],
      n = D * 0.1,
      z = D * 3 + 1500,
      s = 1 / Math.tan(fov / 2),
      a = -(z + n) / (z - n),
      b = (-2 * z * n) / (z - n),
      dot = (v) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    return {
      m: new Float32Array([
        (s / asp) * r[0],
        s * u[0],
        -a * f[0],
        f[0],
        (s / asp) * r[1],
        s * u[1],
        -a * f[1],
        f[1],
        (s / asp) * r[2],
        s * u[2],
        -a * f[2],
        f[2],
        (s / asp) * dot(r),
        s * dot(u),
        -a * dot(f) + b,
        dot(f),
      ]),
      shift: wide ? [0.17 * (1 - k), 0.02 * (1 - k)] : [0, 0.42 * (1 - k)],
    };
  };
  const draw = () => {
    if (dead) return;
    const t = now(),
      dt = Math.min(0.1, t - last);
    last = t;
    if (!calm) yaw += dt * 0.045;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...BG, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (mesh) {
      const { m, shift } = camera(t),
        q = calm ? 99 : 0;
      const use = (P) => {
        gl.useProgram(P.p);
        gl.uniformMatrix4fv(P.u.uVP, false, m);
        gl.uniform2fv(P.u.uShift, shift);
        gl.uniform1f(P.u.uNow, t - t0);
        gl.uniform1f(P.u.uRise, T.rise - t0 - q);
        gl.uniform1f(P.u.uLand, T.land - t0 - q);
        gl.uniform1f(P.u.uIn, ease((t - T.in) / 0.6 + q));
        if (P.u.uTrees) gl.uniform1f(P.u.uTrees, T.trees - t0 - q);
      };
      use(solid);
      gl.bindVertexArray(mesh.vao);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.ground);
      gl.enable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, mesh.ground, mesh.n - mesh.ground);
      if (wood) {
        use(tree);
        gl.bindVertexArray(wood.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, wood.verts, wood.n);
      }
    }
    next(draw);
  };
  const next = (f) =>
    typeof requestAnimationFrame === "function"
      ? requestAnimationFrame(f)
      : setTimeout(f, 16);
  next(draw);
  return {
    message(m) {
      if (m.size) size(m.size);
      if (m.mesh) {
        const { pos, col, nor, ground } = m.mesh,
          vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        buf(pos, solid.at("aPos"), 3, gl.FLOAT);
        buf(col, solid.at("aCol"), 4, gl.UNSIGNED_BYTE, true);
        buf(nor, solid.at("aNor"), 4, gl.BYTE, true);
        mesh = { vao, ground, n: pos.length / 3 };
        T.in = now();
      }
      if (m.trees) {
        const v = [],
          R = 3.1,
          n = 6;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283,
            b = ((i + 1) / n) * 6.283,
            p = [Math.cos(a) * R, 3.2, Math.sin(a) * R],
            q = [Math.cos(b) * R, 3.2, Math.sin(b) * R];
          v.push(...p, 0, 7, 0, ...q, ...p, ...q, 0, 0, 0);
        }
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        buf(new Float32Array(v), tree.at("aPos"), 3, gl.FLOAT);
        buf(m.trees, tree.at("aTree"), 4, gl.FLOAT, false, 1);
        wood = { vao, verts: v.length / 3, n: m.trees.length / 4 };
        T.trees = now();
      }
      if (m.stage) T[m.stage] = now();
      if (m.goal) goal = m.goal;
      if (m.stop) {
        dead = true;
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    },
  };
}

if (typeof document === "undefined") {
  let view = null;
  self.onmessage = (e) => {
    if (!e.data.canvas) return view?.message(e.data);
    try {
      view = createModelView(e.data.canvas, e.data);
      self.postMessage("ok");
    } catch (err) {
      self.postMessage("no: " + err.message);
    }
  };
}
