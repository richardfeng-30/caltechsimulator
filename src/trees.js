// trees.js: instanced trees with painted foliage, in two levels of detail, plus grass tufts around the player. A crown is a
// handful of round clumps; each clump is a shell of leaf-cluster cards that turn to face the camera. The light comes partly
// from the shape of the clump and partly from the card's own place on it, and every card has its own green, so the crown reads
// as many rough, nibbled tufts laid over each other by hand.
// Trees come from OSM points, from landmarks (userData.trees), along streets, and as loose groves.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { U, CHUNKS, SWAY, palette } from "./look.js";
import { toPts, inside, rng, hash } from "./geom.js";

export const KINDS = ["broad", "oak", "olive", "palm", "conifer", "jacaranda"];

// One sheet, four tiles: round leaves, slim olive leaves, needles, palm fan. Alpha is the outline; red is a quiet leaf
// pattern around 0.5 that only nudges where light turns to shade.
function leafTexture() {
  const S = 512,
    c = Object.assign(document.createElement("canvas"), {
      width: S * 2,
      height: S * 2,
    }),
    x = c.getContext("2d"),
    r = rng(5);
  const leaf = (cx, cy, L, w, a, v) => {
    x.save();
    x.translate(cx, cy);
    x.rotate(a);
    x.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
    x.beginPath();
    x.moveTo(0, 0);
    x.bezierCurveTo(L * 0.25, -w, L * 0.72, -w, L, 0);
    x.bezierCurveTo(L * 0.72, w, L * 0.25, w, 0, 0);
    x.fill();
    x.restore();
  };
  // a lumpy disc with a nibbled rim and a few holes
  const tuft = (ox, oy, R) => {
    const X = ox + S / 2,
      Y = oy + S / 2,
      p = [0, 1, 2, 3].map(() => r() * 6.283),
      rim = (a) =>
        S *
        R *
        (1 +
          0.035 * Math.sin(a * 3 + p[0]) +
          0.03 * Math.sin(a * 5 + p[1]) +
          0.02 * Math.sin(a * 9 + p[2]));
    x.fillStyle = "rgb(128,128,128)";
    x.beginPath();
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283,
        d = rim(a) * 0.97;
      x.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d);
    }
    x.fill();
    for (let i = 0; i < 58; i++) {
      const a = (i / 58) * 6.283 + (r() - 0.5) * 0.1,
        d = rim(a) - S * (0.03 + r() * 0.03);
      if (r() < 0.12) continue;
      leaf(
        X + Math.cos(a) * d,
        Y + Math.sin(a) * d,
        S * (0.05 + r() * 0.055),
        S * (0.018 + r() * 0.02),
        a + (r() - 0.5) * 1.7,
        112 + r() * 32,
      );
    }
    for (let i = 0; i < 54; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * S * (R - 0.06),
        k = 0.7 + r() * 0.5;
      leaf(
        X + Math.cos(a) * d,
        Y + Math.sin(a) * d,
        S * 0.1 * k,
        S * 0.036 * k,
        a + (r() - 0.5) * 2,
        92 + r() * 72,
      );
    }
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.283,
        d = rim(a) * (i < 18 ? 0.96 + r() * 0.08 : 0.62 + r() * 0.26),
        k = i < 18 ? 0.012 + r() * 0.022 : 0.008 + r() * 0.012;
      leaf(
        X + Math.cos(a) * d,
        Y + Math.sin(a) * d,
        S * k * 2.6,
        S * k,
        r() * 6.283,
        0,
      );
    }
    x.globalCompositeOperation = "source-over";
  };
  const cluster = (ox, oy, rim, fill, L, w, core) => {
    const X = ox + S / 2,
      Y = oy + S / 2;
    x.fillStyle = "rgb(128,128,128)";
    x.beginPath();
    x.arc(X, Y, S * core, 0, 7);
    x.fill();
    for (let i = 0; i < rim; i++) {
      const a = (i / rim) * 6.283 + (r() - 0.5) * 0.25,
        d = S * (core - 0.07 + r() * 0.11),
        k = 0.8 + r() * 0.4;
      leaf(
        X + Math.cos(a) * d,
        Y + Math.sin(a) * d,
        Math.min(S * 0.485 - d, S * L * k),
        S * w * k,
        a + (r() - 0.5) * 1.0,
        108 + r() * 40,
      );
    }
    for (let i = 0; i < fill; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * S * (core - 0.03),
        k = 0.7 + r() * 0.5;
      leaf(
        X + Math.cos(a) * d,
        Y + Math.sin(a) * d,
        S * L * k * 0.8,
        S * w * k * 0.9,
        a + (r() - 0.5) * 2,
        92 + r() * 72,
      );
    }
  };
  tuft(0, 0, 0.4);
  cluster(S, 0, 46, 60, 0.19, 0.022, 0.28);
  cluster(0, S, 74, 90, 0.2, 0.011, 0.27);
  x.save();
  x.translate(S * 1.5, S * 1.96);
  for (let i = 0; i < 25; i++) {
    const a = -Math.PI / 2 + (i - 12) * 0.115;
    leaf(
      0,
      0,
      S * 0.9 * (1 - Math.abs(i - 12) * 0.012),
      17,
      a,
      118 + (i % 2) * 22,
    );
  }
  x.restore();
  // colour the transparent texels too, or mips drag the pattern off its middle
  const im = x.getImageData(0, 0, S * 2, S * 2),
    d = im.data;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3] < 128) d[i] = d[i + 1] = d[i + 2] = 128;
  const t = new THREE.DataTexture(
    new Uint8Array(d.buffer.slice(0)),
    S * 2,
    S * 2,
  );
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

// ---- prototypes. Attributes: position, normal, uv, color, aK = (tint amount, sway, 0 bark / 1 fixed card / 2 facing card),
// aB = middle of the clump, aC = the corner's offset in the plane of the screen. A facing card keeps its own middle in
// position, the middle of the crown in normal, and (crown radius / 10, how deep inside, brightness) in color.
const ATTR = [
  ["position", 3],
  ["normal", 3],
  ["uv", 2],
  ["color", 3],
  ["aK", 3],
  ["aB", 3],
  ["aC", 2],
];
const P = (x, y, z) => new THREE.Vector3(x, y, z);
const build = (a) => {
  const g = new THREE.BufferGeometry(),
    n = a.position.length / 3;
  for (const [k, s] of ATTR)
    g.setAttribute(
      k,
      new THREE.Float32BufferAttribute(a[k] || new Float32Array(n * s), s),
    );
  return g;
};
function finish(geo, color, tint = 0, sway = 0) {
  // any plain geometry, in one colour
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count,
    c = [],
    k = [];
  for (let i = 0; i < n; i++) {
    c.push(...color);
    k.push(tint, sway, 0);
  }
  return build({
    position: geo.attributes.position.array,
    normal: geo.attributes.normal.array,
    color: c,
    aK: k,
  });
}
const bark = new THREE.Color(palette.trunk).toArray();
// A tapering stem through a few points; radii are read along it. `flare` widens the foot. It is whittled, not turned: it
// wanders a little off its line, and is thicker here and thinner there.
const whittle = rng(77);
function stem(pts, r0, r1, rings = 6, seg = 7, flare = 0) {
  const curve = new THREE.CatmullRomCurve3(pts),
    pos = [],
    nor = [],
    col = [],
    ak = [],
    R = [],
    t = P(0, 0, 0),
    u = P(0, 0, 0),
    v = P(0, 0, 0);
  const r = whittle,
    odd = Array.from({ length: seg }, () => (r() - 0.5) * 0.22);
  for (let j = 0; j <= rings; j++) {
    const s = j / rings,
      w = rings > 3 && j > 0 && j < rings ? r0 * 0.32 : 0,
      c = curve.getPoint(s).add(P((r() - 0.5) * w, 0, (r() - 0.5) * w)),
      q = (r0 + (r1 - r0) * s) * (1 + flare * Math.exp(-s * 9));
    curve.getTangent(s, t);
    u.set(1, 0, 0.01).addScaledVector(t, -t.x).normalize();
    v.crossVectors(t, u);
    const ring = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * 6.2832,
        n = u
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(v, Math.sin(a));
      ring.push([
        n
          .clone()
          .multiplyScalar(q * (1 + (i < seg ? odd[i] + (r() - 0.5) * 0.16 : 0)))
          .add(c),
        n,
      ]);
    }
    ring[seg] = ring[0];
    R.push(ring);
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++)
      for (const [a, b] of [
        [j, i],
        [j, i + 1],
        [j + 1, i + 1],
        [j, i],
        [j + 1, i + 1],
        [j + 1, i],
      ]) {
        const [p, n] = R[a][b];
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        col.push(...bark);
        ak.push(0, 0, 0);
      }
  return build({ position: pos, normal: nor, color: col, aK: ak });
}
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [1, 1],
  [-1, 1],
];
// blobs: [x, y, z, radius, flatness]. n cards are shared out by surface; two big dark ones fill each clump's middle.
function foliage(r, blobs, n, size, tile, crown, R, sway) {
  const a = {
      position: [],
      normal: [],
      uv: [],
      color: [],
      aK: [],
      aB: [],
      aC: [],
    },
    tot = blobs.reduce((s, b) => s + b[3] * b[3], 0);
  const card = (x, y, z, b, h, deep, tone) => {
    const roll = r() * 6.283,
      c = Math.cos(roll) * h,
      s = Math.sin(roll) * h;
    for (const [u, w] of CORNERS) {
      a.position.push(x, y, z);
      a.normal.push(crown.x, crown.y, crown.z);
      a.uv.push(
        ((tile % 2) + 0.5 + u * 0.495) / 2,
        ((tile >> 1) + 0.5 + w * 0.495) / 2,
      );
      a.color.push(R / 10, deep, tone);
      a.aK.push(1, sway, 2);
      a.aB.push(b[0], b[1], b[2]);
      a.aC.push(u * c - w * s, u * s + w * c);
    }
  };
  for (const b of blobs) {
    const [bx, by, bz, br, fl = 0.85] = b,
      tone = 0.93 + r() * 0.14,
      m = Math.max(4, Math.round((n * br * br) / tot)),
      off = r() * 6.28;
    card(bx, by - br * 0.05, bz, b, br * 0.84, 1, tone);
    card(bx, by - br * 0.25 * fl, bz, b, br * 0.72, 1, tone);
    for (let i = 0; i < m; i++) {
      const y = 1 - (2 * (i + 0.5)) / m,
        q = i * 2.39996 + off,
        s = Math.sqrt(1 - y * y),
        k = br * (0.74 + 0.2 * r());
      card(
        bx + Math.cos(q) * s * k,
        by + y * k * fl,
        bz + Math.sin(q) * s * k,
        b,
        size * (0.8 + 0.4 * r()),
        0,
        tone,
      );
    }
  }
  return build(a);
}
function crownTree(
  seed,
  {
    h,
    r: R,
    trunk,
    blobs: nb,
    n,
    size,
    tile,
    flat = 0.82,
    lean = 0.12,
    fork = 0.55,
  },
  lod,
) {
  const r = rng(seed),
    parts = [],
    c = P(0, h + R * 0.05, 0),
    top = P((r() - 0.5) * lean * 2, h * fork, (r() - 0.5) * lean * 2),
    blobs = [
      [
        (r() - 0.5) * R * 0.2,
        h + R * 0.42,
        (r() - 0.5) * R * 0.2,
        R * 0.5,
        flat,
      ],
    ],
    low = Math.ceil(nb * 0.62);
  parts.push(
    stem(
      [P(0, -0.4, 0), P(top.x * 0.2, h * fork * 0.45, top.z * 0.25), top],
      trunk * 1.1,
      trunk * 0.62,
      lod ? 2 : 8,
      lod ? 4 : 9,
      0.6,
    ),
  );
  for (let i = 0; i < nb; i++) {
    const up = i >= low,
      a =
        (up ? (i - low) / (nb - low) : i / low) * 6.283 +
        (up ? 0.5 : 0) +
        (r() - 0.5) * 0.5,
      d = R * (up ? 0.34 : 0.6) * (0.9 + 0.2 * r()),
      b = P(
        Math.cos(a) * d,
        h + R * (up ? 0.28 : -0.1) + (r() - 0.5) * R * 0.16,
        Math.sin(a) * d,
      );
    blobs.push([
      b.x,
      b.y,
      b.z,
      R * (up ? 0.42 : 0.44) * (0.88 + 0.26 * r()),
      flat,
    ]);
    if (!up && (!lod || i % 2)) {
      const m = top.clone().lerp(b, 0.5);
      m.y -= R * 0.05;
      m.x *= 1.15;
      m.z *= 1.15;
      const s = top.clone();
      s.y -= trunk * 1.6;
      parts.push(
        stem([s, m, b], trunk * 0.56, trunk * 0.05, lod ? 2 : 5, lod ? 3 : 6),
      );
    }
  }
  parts.push(
    foliage(
      r,
      blobs,
      lod ? n * 0.2 : n,
      lod ? size * 1.7 : size,
      tile,
      c,
      R,
      0.5,
    ),
  );
  return mergeGeometries(parts);
}
function palm(lod) {
  // Mexican fan palm: the tall skinny street palm of Pasadena
  const r = rng(9),
    H = 15,
    parts = [
      stem(
        [P(0, -0.4, 0), P(0.3, H * 0.5, 0), P(0.1, H, 0)],
        0.3,
        0.16,
        lod ? 3 : 8,
        lod ? 4 : 9,
        0.4,
      ),
    ],
    a = { position: [], normal: [], uv: [], color: [], aK: [], aB: [], aC: [] };
  parts.push(
    finish(
      new THREE.ConeGeometry(0.72, 2.2, lod ? 6 : 12, 1, true)
        .rotateX(Math.PI)
        .translate(0.1, H - 1.2, 0),
      [0.34, 0.25, 0.15],
    ),
  );
  const n = lod ? 12 : 34,
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, "YXZ");
  for (let i = 0; i < n; i++) {
    const pitch = 1.35 - 2.3 * Math.sqrt(i / n),
      s = (lod ? 1.9 : 1.35) * (0.9 + r() * 0.25);
    e.set(pitch, i * 2.39996, 0);
    q.setFromEuler(e);
    for (const [u, w] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const v = P(
          u * s * 0.9,
          Math.abs(u) * -0.25,
          -(1 + w * s * 1.5),
        ).applyQuaternion(q),
        N = P(v.x, v.y + 1.1, v.z).normalize(),
        d = 0.72 + (0.28 * (pitch + 1)) / 2.3;
      a.position.push(v.x + 0.1, v.y + H + 0.2, v.z);
      a.normal.push(N.x, N.y, N.z);
      a.uv.push((1.5 + u * 0.49) / 2, (1.98 - w * 0.96) / 2);
      a.color.push(d, d, d);
      a.aK.push(1, 0.7, 1);
    }
  }
  for (const [k, s] of [
    ["aB", 3],
    ["aC", 2],
  ])
    a[k] = new Float32Array((a.position.length / 3) * s);
  return mergeGeometries([...parts, build(a)]);
}
function conifer(lod) {
  // tiers of drooping clumps round a straight stem
  const r = rng(13),
    blobs = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      R = 2.5 * (1 - t) + 0.55,
      k = i < 5 ? 5 - (i >> 1) : 1;
    for (let j = 0; j < k; j++) {
      const a = (j / k) * 6.283 + i * 0.7;
      blobs.push([
        Math.cos(a) * R * (k > 1 ? 0.55 : 0),
        2.4 + t * 9.2 + r() * 0.2,
        Math.sin(a) * R * (k > 1 ? 0.55 : 0),
        R * 0.55,
        0.62,
      ]);
    }
  }
  return mergeGeometries([
    stem(
      [P(0, -0.4, 0), P(0, 5, 0), P(0, 11, 0)],
      0.32,
      0.06,
      lod ? 2 : 5,
      lod ? 4 : 8,
      0.5,
    ),
    foliage(
      r,
      blobs,
      lod ? 60 : 280,
      lod ? 1.25 : 0.8,
      2,
      P(0, 5.4, 0),
      4.6,
      0.35,
    ),
  ]);
}
function shrub(lod) {
  // one puff of hedge or bush, a metre in radius: shrubs.js says where they go
  const r = rng(17);
  return foliage(
    r,
    [[0, 0, 0, 0.86, 0.92]],
    lod ? 7 : 24,
    lod ? 0.62 : 0.4,
    0,
    P(0, 0, 0),
    1,
    0.05,
  );
}
const SPEC = {
  broad: { h: 5.6, r: 3.2, trunk: 0.18, blobs: 10, n: 290, size: 0.7, tile: 0 },
  oak: {
    h: 5.5,
    r: 4.7,
    trunk: 0.29,
    blobs: 14,
    n: 400,
    size: 0.84,
    tile: 0,
    flat: 0.74,
    lean: 0.5,
    fork: 0.42,
  },
  olive: {
    h: 3.9,
    r: 2.6,
    trunk: 0.19,
    blobs: 8,
    n: 260,
    size: 0.62,
    tile: 1,
    flat: 0.8,
    lean: 0.5,
    fork: 0.4,
  },
  jacaranda: {
    h: 6,
    r: 3.6,
    trunk: 0.2,
    blobs: 10,
    n: 280,
    size: 0.76,
    tile: 0,
    flat: 0.7,
    lean: 0.4,
    fork: 0.45,
  },
};
const TOP = {
  broad: 9,
  oak: 9,
  olive: 6.5,
  palm: 17,
  conifer: 12.5,
  jacaranda: 9,
};

const VERT = /* glsl */ `${SWAY}
  attribute vec3 aK, aB; attribute vec2 aC; varying vec3 vCol, vN, vWorld, vBlob, vInfo; varying vec2 vUv; varying vec4 vCard;
  void main() {
    vUv = uv; vCard = vec4(0.0); mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); float y = position.y, k = aK.y * 0.35 + y * y * 0.0035; vec3 s = sway(w.xyz, k);
    vInfo = vec3(aK.z, 0.0, 0.0); vBlob = vec3(0.0);
    if (aK.z > 1.5) { // a card that faces the camera (or the sun, in the shadow pass)
      float size = length(instanceMatrix[0].xyz); vec3 move = s - w.xyz; vBlob = (m * vec4(aB, 1.0)).xyz + move; vN = (m * vec4(normal, 1.0)).xyz + move;
      vInfo = vec3(aK.z, color.r * 10.0 * size, color.g); vCol = instanceColor * color.b; vCard = vec4(s, fract(sin(dot(position, vec3(12.99, 78.23, 37.72)) + instanceMatrix[3].x) * 4375.85));
      s += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * aC.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * aC.y) * size;
    } else { vN = mat3(instanceMatrix) * normal; vCol = mix(color, color * instanceColor, aK.x); }
    vWorld = s; gl_Position = projectionMatrix * viewMatrix * vec4(s, 1.0);
  }`;
const FRAG = /* glsl */ `${CHUNKS} uniform sampler2D uLeaf; uniform float uCut; varying vec3 vCol, vN, vWorld, vBlob, vInfo; varying vec2 vUv; varying vec4 vCard;
  void main() {
    vec3 v = normalize(cameraPosition - vWorld), hue = vCol; float al = 1.0, d = length(vWorld - cameraPosition), back = pow(max(dot(-v, uSunDir), 0.0), 3.0); vec3 c;
    if (vInfo.x > 0.5) {
      vec4 t = texture2D(uLeaf, vUv); al = clamp((t.a - mix(0.5, 0.3, smoothstep(40.0, 200.0, d))) / max(fwidth(t.a), 0.02) + 0.5, 0.0, 1.0); if (al < uCut) discard;
      float leaf = (t.r - 0.5) * (1.0 - 0.8 * smoothstep(20.0, 90.0, d)), reach = 3.0, deep = 0.0, h = 1.0; vec3 n = normalize(vN), at = vWorld;
      if (vInfo.x > 1.5) { // half the light goes by the whole tuft, so each one is a patch of its own green: darker, limier or browner than its neighbours
        vec3 p = mix(vWorld, vCard.xyz, 0.7), o = p - vN; at = p; n = normalize(normalize(p - vBlob) * 0.62 + normalize(o) * 0.5); h = clamp(o.y / vInfo.y * 0.62 + 0.6, 0.0, 1.0); deep = vInfo.z; reach = vInfo.y * 1.5;
        float odd = vCard.w - 0.5, k = fract(vCard.w * 7.3) - 0.5; leaf += odd * 0.46 * (1.0 - deep); hue *= 1.0 + vec3(0.30, 0.05, -0.45) * k + odd * 0.30; }
      float sh = shadowAt(at + uSunDir * reach, n), x = dot(n, uSunDir) + leaf * 1.5 - deep;             // step out of the tree's own shadow: its shape does that job
      float b1 = smoothstep(-0.10, 0.12, x), b2 = smoothstep(0.50, 0.66, x) * (1.0 - deep);
      vec3 a = mix(hue * vec3(0.66, 0.80, 0.70) * mix(0.68, 1.0, h), hue, b1 * (0.35 + 0.65 * sh)); a = mix(a, hue * vec3(1.20, 1.12, 0.86), b2 * sh);
      c = lit(a, normalize(n + vec3(0.0, 0.7, 0.0)), 0.0, vWorld, 0.0) + a * uSunTint * cloudShade(vWorld.xz) * sh * (b1 * 0.54 + b2 * 0.24) + a * vec3(1.1, 1.15, 0.5) * uSunTint * back * 0.34 * sh * (1.0 - deep);
    } else { // bark: long uneven streaks
      vec3 n = normalize(vN); float a = atan(n.x, n.z) + (noise(vWorld.xy * 2.0).a - 0.5) * 0.35, st = fbm(vec2(a * 2.6, vWorld.y * 0.9)), gap = noise(vec2(a * 5.0, vWorld.y * 1.4 + 9.0)).g;
      c = lit(vCol * (0.72 + 0.62 * st) * (1.0 - 0.34 * smoothstep(0.66, 0.74, gap) * (1.0 - smoothstep(12.0, 45.0, d))), n, vWorld); }
    gl_FragColor = vec4(fog(c, vWorld), al); // coverage, and (being near 1) a rough outline
  }`;

export function buildTrees(data, heightAt, buildings, ground, planted, phone) {
  const r = rng(42),
    pts = [],
    taken = new Map(),
    key = (x, z) => `${Math.round(x / 4)},${Math.round(z / 4)}`;
  const inB = (x, z) =>
      buildings.grid.at(x, z).some((b) => inside(b.rings, x, z)),
    clear = (x, z, d) =>
      ![
        [0, 0],
        [d, 0],
        [-d, 0],
        [0, d],
        [0, -d],
      ].some(([a, b]) => inB(x + a, z + b));
  const keep = (planted.keep || []).map((q) =>
      typeof q[0][0] === "number" ? [q] : q,
    ),
    off = (x, z) => keep.some((q) => inside(q, x, z)); // a ring, or a list of rings
  const put = (x, z, k, s, force) => {
    const K = key(x, z);
    if (!force && (taken.has(K) || off(x, z))) return;
    taken.set(K, 1);
    pts.push({
      x,
      z,
      k,
      s: s ?? 0.75 + r() * 0.5,
      y: heightAt(x, z) - 0.1,
      a: r() * 6.28,
      c: 0,
    });
  };
  for (const t of planted.trees) put(t.x, t.z, t.kind || "broad", t.s, true);
  for (let i = 0; i < data.trees.length; i += 2) {
    const x = data.trees[i],
      z = data.trees[i + 1];
    if (!inB(x, z)) put(x, z, r() < 0.5 ? "oak" : "broad");
  }
  const lim = Math.min(Math.abs(data.terrain.x0), 715);
  for (const p of data.paths) {
    // street trees: palms on the bigger roads, oaks and camphors on the quiet ones
    const q = toPts(p.p);
    if (p.k === "path" ? p.w < 2 : p.w < 6) continue;
    const road = p.k === "road",
      seed = hash(p.p[0] + "," + p.p[1]);
    let c = 4 + seed * 8,
      side = 1;
    for (let i = 0; i + 1 < q.length; i++) {
      const [a, b] = [q[i], q[i + 1]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uz = (b[1] - a[1]) / L;
      for (; c < L; c += road ? 7.5 : 11) {
        side = -side;
        const o = side * (p.w / 2 + (road ? 2.6 : 2.3)),
          x = a[0] + ux * c - uz * o,
          z = a[1] + uz * c + ux * o;
        if (
          Math.abs(x) > lim ||
          Math.abs(z) > lim ||
          r() < (road ? 0.25 : 0.5) ||
          !clear(x, z, 2.6) ||
          (!road && ground.blocked(x, z))
        )
          continue;
        put(
          x,
          z,
          road
            ? seed < 0.3
              ? "palm"
              : seed < 0.75
                ? "oak"
                : seed < 0.85
                  ? "jacaranda"
                  : "broad"
            : r() < 0.45
              ? "broad"
              : r() < 0.5
                ? "oak"
                : r() < 0.5
                  ? "olive"
                  : "jacaranda",
        );
      }
      c -= L;
    }
  }
  const step = phone ? 17 : 13; // loose groves on open ground, yards included
  for (let x = -lim; x < lim; x += step)
    for (let z = -lim; z < lim; z += step) {
      const a = x + r() * step,
        b = z + r() * step,
        g = ground.grassAt(a, b);
      if (
        ground.blocked(a, b) ||
        r() > (g > 0.5 ? 0.34 : 0.5) ||
        !clear(a, b, 2.4)
      )
        continue;
      put(
        a,
        b,
        r() < 0.4
          ? "broad"
          : r() < 0.55
            ? "oak"
            : r() < 0.3
              ? "conifer"
              : r() < 0.3
                ? "jacaranda"
                : r() < 0.25
                  ? "palm"
                  : "olive",
      );
    }

  const uni = { ...U, uLeaf: { value: leafTexture() }, uCut: { value: 0.5 } }; // uCut: with multisampling the edge is feathered by coverage, without it cut at the middle
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: uni,
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    uniforms: uni,
    vertexShader: VERT,
    fragmentShader: `uniform sampler2D uLeaf; varying vec2 vUv; varying vec3 vCol, vN, vWorld, vBlob, vInfo; void main() { if (vInfo.x > 0.5 && texture2D(uLeaf, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }`,
  });

  const group = new THREE.Group(),
    sets = {},
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = P(0, 1, 0),
    s3 = P(1, 1, 1),
    hue = new THREE.Color();
  for (const k of KINDS) {
    const list = pts.filter((p) => p.k === k);
    if (!list.length) continue;
    const geo = [0, 1].map((l) =>
      k === "palm"
        ? palm(l)
        : k === "conifer"
          ? conifer(l)
          : crownTree(KINDS.indexOf(k) * 31 + 7, SPEC[k], l),
    );
    const base = new THREE.Color(palette[k]);
    for (const p of list) {
      q.setFromAxisAngle(up, p.a);
      p.m = m4
        .compose(
          P(p.x, p.y, p.z),
          q,
          s3.set(p.s, p.s * (0.92 + r() * 0.2), p.s),
        )
        .clone();
      hue
        .copy(base)
        .offsetHSL((r() - 0.5) * 0.04, (r() - 0.5) * 0.1, (r() - 0.5) * 0.06);
      p.c = hue.clone();
    }
    sets[k] = geo.map((g, l) => {
      const im = new THREE.InstancedMesh(g, mat, list.length);
      im.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(list.length * 3),
        3,
      );
      im.frustumCulled = false;
      im.userData.depth = depth;
      im.layers.enable(1);
      im.name = `trees:${k}:${l}`;
      group.add(im);
      return im;
    });
    sets[k].list = list;
  }
  if (planted.shrubs?.length) {
    const list = planted.shrubs.map((p) => {
      const c = new THREE.Color(p.c).multiplyScalar(1.12);
      c.offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.06, (r() - 0.5) * 0.03);
      return {
        ...p,
        c,
        m: m4
          .compose(
            P(p.x, p.y, p.z),
            q.setFromAxisAngle(up, r() * 6.28),
            s3.set(p.r, p.h, p.r),
          )
          .clone(),
      };
    });
    sets.shrub = [0, 1].map((l) => {
      const im = new THREE.InstancedMesh(shrub(l), mat, list.length);
      im.instanceColor = new THREE.InstancedBufferAttribute(
        new Float32Array(list.length * 3),
        3,
      );
      im.frustumCulled = false;
      im.userData.depth = depth;
      im.layers.enable(1);
      im.name = `shrub:${l}`;
      group.add(im);
      return im;
    });
    sets.shrub.list = list;
    sets.shrub.near = 0.35;
  }
  // Trees behind the camera only matter for their shadows, so far ones back there are dropped.
  const last = P(1e9, 0, 0),
    dir = P(0, 0, -1),
    ld = P(0, 0, 0);
  const near = phone ? 45 : 80,
    far = phone ? 420 : 900;
  let detail = 1;
  function update(cam, force) {
    cam.getWorldDirection(dir);
    if (
      !force &&
      cam.position.distanceToSquared(last) < 36 &&
      dir.dot(ld) > 0.97
    )
      return;
    last.copy(cam.position);
    ld.copy(dir);
    const cx = cam.position.x,
      cz = cam.position.z,
      cos = Math.cos(
        THREE.MathUtils.degToRad(cam.fov * Math.max(1, cam.aspect) * 0.5 + 24),
      ),
      fd = far * detail;
    for (const k in sets) {
      const [A, B] = sets[k],
        nd = near * detail * (sets[k].near || 1);
      let a = 0,
        b = 0;
      for (const p of sets[k].list) {
        const dx = p.x - cx,
          dz = p.z - cz,
          d = Math.hypot(dx, dz, (cam.position.y - p.y) * 0.7);
        if (
          d > fd ||
          (d > 60 &&
            dx * dir.x + dz * dir.z < cos * d * Math.hypot(dir.x, dir.z) - 14 &&
            Math.abs(dir.y) < 0.6)
        )
          continue;
        const im = d < nd ? A : B,
          i = d < nd ? a++ : b++;
        p.m.toArray(im.instanceMatrix.array, i * 16);
        p.c.toArray(im.instanceColor.array, i * 3);
      }
      for (const [im, n] of [
        [A, a],
        [B, b],
      ]) {
        im.count = n;
        im.visible = n > 0;
        if (n) {
          im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
        }
      }
    }
  }
  return {
    group,
    update,
    pts,
    top: TOP,
    setDetail(v, smooth) {
      detail = v;
      last.x = 1e9;
      mat.alphaToCoverage = !!smooth;
      uni.uCut.value = smooth ? 0.04 : 0.5;
      mat.needsUpdate = true;
    },
    stats: { trees: pts.length, shrubs: planted.shrubs?.length || 0 },
  };
}

// Grass tufts in a moving window around the camera. Placement is a pure function of the cell, so nothing swims.
export function buildGrass(heightAt, ground, phone) {
  const R = phone ? 15 : 25,
    step = phone ? 0.55 : 0.33,
    N = Math.ceil((2 * R) / step),
    max = N * N,
    blades = [],
    r = rng(3);
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28,
      b = r() * 6.28,
      d = r() * 0.2,
      h = 0.045 + r() * 0.06,
      w = 0.009 + r() * 0.008,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      lx = Math.cos(b) * h * 0.5,
      lz = Math.sin(b) * h * 0.5,
      px = -Math.sin(b) * w,
      pz = Math.cos(b) * w;
    blades.push([x - px, 0, z - pz], [x + px, 0, z + pz], [x + lx, h, z + lz]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(blades.flat(), 3),
  );
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...U,
      uMap: { value: ground.core.texture },
      uCore: {
        value: new THREE.Vector4(
          ground.core.x0,
          ground.core.z0,
          ground.core.W,
          ground.core.D,
        ),
      },
      uEye: { value: new THREE.Vector3() },
      uR: { value: R },
    },
    vertexShader: /* glsl */ `${SWAY} uniform float uR; uniform vec3 uEye; varying vec3 vWorld; varying float vT;
      void main() { vec4 w = instanceMatrix * vec4(position, 1.0); float d = distance(w.xz, uEye.xz), k = 1.0 - smoothstep(uR * 0.62, uR * 0.98, d); float base = instanceMatrix[3].y; vT = (w.y - base) / 0.2; w.y = base + (w.y - base) * k; w.xyz = sway(w.xyz, vT * 0.22); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${CHUNKS} uniform sampler2D uMap; uniform vec4 uCore; varying vec3 vWorld; varying float vT;
      void main() { vec2 w = vWorld.xz, cv = (w - uCore.xy) / uCore.zw; vec3 a = texture2D(uMap, vec2(cv.x, 1.0 - cv.y)).rgb; float big = fbm(w * 0.06); a *= 1.0 + (smoothstep(0.40, 0.60, big) - 0.5) * 0.176; a = mix(a, a * vec3(1.12, 1.02, 0.80), smoothstep(0.52, 0.75, fbm(w * 0.11 + 30.0)) * 0.55);
        a *= mix(0.97, 1.10, vT) * (1.0 - uWet * 0.32); vec3 v = normalize(cameraPosition - vWorld); float sh = shadowAt(vWorld, vec3(0, 1, 0)); vec3 c = lit(a, vec3(0, 1, 0), sh, vWorld, 0.1) + a * vec3(1.1, 1.2, 0.5) * uSunTint * pow(max(dot(-v, uSunDir), 0.0), 3.0) * 0.7 * vT * sh; gl_FragColor = vec4(fog(c, vWorld), 0.0); }`,
  });
  const im = new THREE.InstancedMesh(g, mat, max);
  im.frustumCulled = false;
  im.count = 0;
  im.name = "grass";
  let lx = 1e9,
    lz = 1e9;
  const A = im.instanceMatrix.array;
  let on = true;
  const c0 = ground.core,
    rd = (i, j, k) => {
      let h =
        (Math.imul(i, 374761393) +
          Math.imul(j, 668265263) +
          Math.imul(k, 1274126177)) |
        0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
  return {
    mesh: im,
    set on(v) {
      on = v;
      im.visible = v;
      lx = 1e9;
    },
    update(p) {
      if (!on) return;
      mat.uniforms.uEye.value.copy(p);
      if (Math.hypot(p.x - lx, p.z - lz) < 2.5) return;
      lx = p.x;
      lz = p.z;
      const i0 = Math.floor((p.x - R) / step),
        j0 = Math.floor((p.z - R) / step);
      let n = 0;
      for (let i = i0; i < i0 + N; i++)
        for (let j = j0; j < j0 + N; j++) {
          const x = (i + rd(i, j, 1)) * step,
            z = (j + rd(i, j, 2)) * step;
          if (
            (x - p.x) ** 2 + (z - p.z) ** 2 > R * R ||
            x < c0.x0 + 2 ||
            z < c0.z0 + 2 ||
            x > c0.x0 + c0.W - 2 ||
            z > c0.z0 + c0.D - 2
          )
            continue;
          if (ground.grassAt(x, z) < 0.8 || ground.blocked(x, z)) continue;
          const s = 0.75 + rd(i, j, 3) * 0.75,
            a = rd(i, j, 4) * 6.28,
            c = Math.cos(a) * s,
            e = Math.sin(a) * s,
            o = n++ * 16;
          A[o] = c;
          A[o + 1] = 0;
          A[o + 2] = -e;
          A[o + 3] = 0;
          A[o + 4] = 0;
          A[o + 5] = s;
          A[o + 6] = 0;
          A[o + 7] = 0;
          A[o + 8] = e;
          A[o + 9] = 0;
          A[o + 10] = c;
          A[o + 11] = 0;
          A[o + 12] = x;
          A[o + 13] = heightAt(x, z);
          A[o + 14] = z;
          A[o + 15] = 1;
        }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
