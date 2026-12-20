// character.js: the big-headed little student, their vehicles and their rocket pack. Parts are painted geometry merged
// per joint; pose() animates them. Forward is local -z. Everyone on campus (player and passers-by) uses this rig.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  paint,
  solidMaterial,
  toonMaterial,
  skinDepth,
  casts,
} from "./look.js";

// `style` is saved by its place in the list, so add new hairstyles at the end.
export const LOOKS = {
  skin: ["#f6d5ba", "#eabb94", "#d19a6c", "#a9714a", "#875639", "#66422f"],
  hair: [
    "#3a2b27",
    "#6f4a36",
    "#9c683c",
    "#dcb061",
    "#b24f36",
    "#e6dfd2",
    "#46628e",
    "#835693",
  ],
  style: [
    "Swoop",
    "Bob",
    "Curls",
    "Bun",
    "Short",
    "Beanie",
    "Long",
    "Waves",
    "Ponytail",
    "Pigtails",
    "Braids",
    "Side braid",
    "Space buns",
    "Half-up bow",
    "Headband",
  ],
  top: [
    "#ee8440",
    "#eadfc8",
    "#4d7b69",
    "#46638f",
    "#b9444a",
    "#e0b650",
    "#785b89",
    "#45454d",
  ],
  bottom: ["#4a5468", "#80694f", "#3a3a42", "#879270", "#c6b794"],
};
export const DEFAULT_LOOK = { skin: 1, hair: 1, style: 0, top: 0, bottom: 0 };

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  PI = Math.PI;
const sph = (r, sx = 1, sy = 1, sz = 1, w = 20, h = 14) =>
  new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz);
const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const at = (g, x, y, z) => g.translate(x, y, z);
const join = (list) => {
  const g = mergeGeometries(list);
  g.computeBoundingSphere();
  return g;
};
const shade = (hex, k) =>
  "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
const blend = (a, b, k) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const step = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// A closed skin over rings of points, smooth across its seam.
function skin(rings) {
  const n = rings[0].length,
    pos = [],
    idx = [];
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let j = 0; j + 1 < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      idx.push(a, b, b + n, a, b + n, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Nothing on them is machine made. `lump` is a slow bumpy field in space (-1..1); rough() pushes a surface in and out along
// its own normals by it, so that cloth bunches and hems wander. Parts that touch see the same field and stay together.
const lump = (x, y, z) =>
  (Math.sin(x * 31 + Math.sin(y * 23 + 1.7) * 1.4) *
    Math.sin(y * 37 + z * 19 + 0.6) +
    Math.sin(z * 33 + y * 12 + 2.1) * Math.cos(x * 24 - y * 29) +
    0.36 * Math.sin(x * 71 + z * 63 + y * 52)) /
  2;
function rough(g, d, { hem = 0, fold = null, keep = false } = {}) {
  const p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = d * lump(x, y, z) + (fold ? fold(x, y, z) : 0);
    p.setXYZ(
      i,
      x + n.getX(i) * k,
      y + n.getY(i) * k + hem * lump(x * 0.8 + 3, 0.4, z * 0.8),
      z + n.getZ(i) * k,
    );
  }
  if (!keep) g.computeVertexNormals();
  return g; // keep: leave the shading alone (a ball has a seam that would show)
}
// more rings between the given ones, so there is something to dent
const finer = (prof, k = 3) =>
  prof.flatMap((q, i) =>
    i + 1 < prof.length
      ? Array.from({ length: k }, (_, j) =>
          q.map(
            (v, m) => v + (((prof[i + 1][m] ?? prof[i + 1][1]) - v) * j) / k,
          ),
        )
      : [q],
  );
const loft = (prof, n = 18) =>
  skin(
    prof.map(([y, rx, rz = rx]) =>
      Array.from({ length: n }, (_, i) =>
        V(Math.sin((i / n) * 2 * PI) * rx, y, -Math.cos((i / n) * 2 * PI) * rz),
      ),
    ),
  );
// A tapering strand through pts: w wide, th thick, flat side facing out along nrm. size(s) shapes it from root to tip.
function strand(pts, nrm, w, th, size, seg = 7) {
  const t = V(0, 0, 0),
    b = V(0, 0, 0),
    u = V(0, 0, 0),
    L = pts.length - 1;
  return skin(
    pts.map((p, i) => {
      t.subVectors(pts[Math.min(L, i + 1)], pts[Math.max(0, i - 1)]);
      b.crossVectors(t, nrm[i]).normalize();
      u.crossVectors(b, t).normalize();
      const k = size(i / L);
      return Array.from({ length: seg }, (_, j) => {
        const a = (j / seg) * 2 * PI;
        return p
          .clone()
          .addScaledVector(b, Math.cos(a) * w * k)
          .addScaledVector(u, Math.sin(a) * th * k);
      });
    }),
  );
}
const pointed = (s) =>
    (0.62 + 0.38 * Math.min(1, s / 0.35)) *
    Math.pow(Math.max(0, 1 - s ** 3.2), 0.75),
  tail = (s) =>
    (0.4 + 0.6 * step(0, 0.45, s)) * Math.pow(Math.max(0, 1 - s ** 3), 0.75),
  blunt = (s) =>
    (0.7 + 0.3 * Math.min(1, s / 0.3)) * (s > 0.97 ? 0.55 : 1 - 0.18 * s);

// ---- the head: one smooth shape given by its half-width and half-depth at height t (-1 chin, 1 crown). Face and hair both sit on it.
const HC = 0.37,
  HH = 0.352,
  prof = (t) => Math.sqrt(Math.max(0, 1 - Math.abs(t) ** (t > 0 ? 2.05 : 2.7))),
  wide = (t) =>
    0.336 * prof(t) * (1 + 0.05 * Math.exp(-(((t + 0.42) / 0.34) ** 2))),
  deep = (t) => 0.336 * prof(t);
// A point at angle a round the head (0 = nose, + = their right) and height t, `off` above the scalp. Below the cheeks it hangs straight down, or with `hug` follows the skull in to the neck.
function on(a, t, off = 0, hug = false) {
  const f = Math.max(t, hug ? -0.86 : -0.18),
    k = off * Math.min(1, prof(f) * 1.6),
    fall = 1 - 0.16 * step(-0.5, -1.6, t);
  return V(
    Math.sin(a) * (wide(f) + k) * fall,
    HC + HH * t + off * Math.max(0, t),
    -Math.cos(a) * (deep(f) + k) * fall,
  );
}
const out = (a, t) =>
  V(Math.sin(a), Math.max(0, t) * 1.5, -Math.cos(a)).normalize();
const faceZ = (x, y) => {
  const t = (y - HC) / HH,
    q = x / Math.max(0.01, wide(t));
  return -deep(t) * Math.sqrt(Math.max(0, 1 - q * q));
};
// Paint laid on a curved surface z = surf(x, y): an oval, or a line through points.
function oval(surf, cx, cy, rx, ry, lift = 0.004, tilt = 0) {
  const pos = [],
    idx = [],
    n = 20,
    put = (u, v) => {
      const x = cx + u * Math.cos(tilt) - v * Math.sin(tilt),
        y = cy + u * Math.sin(tilt) + v * Math.cos(tilt);
      pos.push(x, y, surf(x, y) - lift);
    };
  put(0, 0);
  for (const k of [0.55, 1])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      put(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
    }
  for (let i = 0; i < n; i++) {
    const a = 1 + i,
      b = 1 + ((i + 1) % n);
    idx.push(0, b, a, a, b, b + n, a, b + n, a + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function line(surf, pts, w, lift = 0.004, taper = 0) {
  const pos = [],
    idx = [],
    L = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const [a, b] = pts[Math.max(0, i - 1)],
      [c, d] = pts[Math.min(L, i + 1)],
      l = Math.hypot(c - a, d - b) || 1,
      k = (w / 2) * (1 - taper * Math.abs((i / L) * 2 - 1) ** 2),
      nx = (-(d - b) / l) * k,
      ny = ((c - a) / l) * k;
    for (const s of [1, -1])
      pos.push(x + nx * s, y + ny * s, surf(x + nx * s, y + ny * s) - lift);
    if (i < L) {
      const q = i * 2;
      idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const arc = (cx, cy, rx, ry, a0, a1, n = 9) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
const EYE = HC - 0.145,
  SOFT = { glow: 1 };

function headGeo(L) {
  const skinC = LOOKS.skin[L.skin],
    deepSkin = L.skin > 3,
    hair = LOOKS.hair[L.hair],
    p = [],
    H = (g, c, o) => p.push(paint(g, c, o)),
    style = LOOKS.style[L.style],
    accent = LOOKS.top[(L.top + 3) % LOOKS.top.length],
    R = 22,
    C = 32;
  const skull = paint(
    skin(
      Array.from({ length: R + 1 }, (_, j) =>
        Array.from({ length: C }, (_, i) => {
          const t = -Math.cos((j / R) * PI),
            a = (i / C) * 2 * PI;
          return V(Math.sin(a) * wide(t), HC + HH * t, -Math.cos(a) * deep(t));
        }),
      ),
    ),
    skinC,
    { glow: 1 },
  );
  {
    const q = skull.attributes.position,
      c = skull.attributes.color;
    for (let i = 0; i < q.count; i++) {
      const k = 1 - 0.16 * step(-0.22, 0.12, (q.getY(i) - HC) / HH);
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * k, c.getZ(i) * k * k);
    }
  }
  p.push(skull); // the fringe shades the brow
  for (const s of [-1, 1]) {
    // the plainest of faces: ears, a blush under each eye, a small smile. The eyes are eyesGeo()
    H(
      at(sph(0.062, 0.5, 1, 0.72, 12, 9), s * 0.342, EYE + 0.004, 0.015),
      skinC,
      SOFT,
    );
    H(
      at(sph(0.036, 0.4, 1, 0.7, 10, 7), s * 0.366, EYE + 0.002, 0.006),
      blend(skinC, "#d8574f", 0.3),
      SOFT,
    );
    H(
      oval(faceZ, s * 0.195, EYE - 0.056, 0.046, 0.025),
      blend(skinC, deepSkin ? "#d8635a" : "#f0716a", deepSkin ? 0.42 : 0.46),
      SOFT,
    );
  }
  H(
    line(
      faceZ,
      arc(0, EYE - 0.044, 0.042, 0.022, PI * 1.14, PI * 1.86),
      0.0095,
      0.005,
      0.5,
    ),
    deepSkin ? shade(skinC, 0.42) : blend(skinC, "#7a3028", 0.7),
    SOFT,
  );

  // ---- hair: a cap over the skull, then chunky locks laid over it. Neighbouring locks differ a little in tone.
  let tone = 0;
  const tint = () => shade(hair, [1, 0.84, 1.13, 0.93, 1.05, 0.88][tone++ % 6]),
    odd = (k) => {
      const v = Math.sin((tone + 1) * 12.9898 + k * 78.233) * 43758.5453;
      return v - Math.floor(v) - 0.5;
    }; // odd: how far off this lock is cut
  const cap = (hem, off = 0.03, c = hair, top = 1) => {
    const n = 36,
      m = 10;
    H(
      skin([
        ...Array.from({ length: m + 1 }, (_, j) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * 2 * PI,
              h = hem(a > PI ? a - 2 * PI : a);
            return on(
              a,
              top - (top - h) * (1 - Math.cos(((j / m) * PI) / 2)),
              off,
              true,
            );
          }),
        ),
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 2 * PI;
          return on(a, hem(a > PI ? a - 2 * PI : a) + 0.02, -0.01, true);
        }),
      ]),
      c,
      { glow: 0.12 },
    );
  };
  // path: [angle, height, lift] stops from root to tip
  const lock = (path, w = 0.08, th = 0.036, o = {}) => {
    const n = o.n || (o.wave ? 11 : 6),
      last = path.length - 1,
      A = new THREE.CatmullRomCurve3(
        path.map(([a, t, l], i) =>
          V(
            a + odd(3 + i) * 0.05 * (i / last),
            t + (i === last ? odd(9) * 0.07 : 0),
            l + odd(13 + i) * 0.014,
          ),
        ),
      ),
      pts = [],
      nr = [];
    for (let i = 0; i <= n; i++) {
      const q = A.getPoint(i / n),
        wav = o.wave
          ? Math.sin((i / n) * PI * o.wave + (o.ph || 0)) *
            0.045 *
            step(0, 0.35, i / n)
          : 0;
      pts.push(on(q.x + wav * 1.4, q.y, q.z + wav * 0.6, o.hug));
      nr.push(out(q.x, q.y));
    }
    H(
      rough(
        strand(
          pts,
          nr,
          w * (1 + odd(1) * 0.34),
          th * (1 + odd(2) * 0.5),
          o.size || pointed,
          6,
        ),
        0.007,
      ),
      o.c || tint(),
      { glow: 0.12 },
    );
  };
  const free = (pts, w, th, o = {}) => {
    const A = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))),
      n = o.n || 8,
      P = [],
      N = [];
    for (let i = 0; i <= n; i++) {
      P.push(A.getPoint(i / n));
      N.push(V(...(o.out || [0, 0.2, 1])).normalize());
    }
    H(rough(strand(P, N, w, th, o.size || pointed, 8), 0.009), o.c || tint(), {
      glow: 0.12,
    });
  };
  const hem = (front, side, back) => (a) => {
    const q = Math.abs(a);
    return q < 1.15
      ? front + (side - front) * step(0.6, 1.15, q)
      : side + (back - side) * step(1.15, 2.2, q);
  };
  const full = (end = -0.07) => {
    for (let i = -3; i <= 3; i++)
      lock(
        [
          [i * 0.1, 0.86, 0.03],
          [i * 0.165, 0.56, 0.062],
          [i * 0.205, end + Math.abs(i) * 0.02 + (i % 2 ? 0.03 : 0), 0.036],
        ],
        0.072,
        0.032,
      );
  }; // a straight fringe
  const swept = (d = 1, end = -0.05) => {
    for (const [a, b, t, w] of [
      [0.42, 0.62, 0.05, 0.06],
      [0.36, 0.36, 0.12, 0.075],
      [0.3, 0.06, 0.17, 0.085],
      [0.24, -0.24, 0.16, 0.085],
      [0.16, -0.52, 0.1, 0.08],
      [0.06, -0.78, -0.02, 0.07],
    ])
      lock(
        [
          [a * d, 0.88, 0.03],
          [(a * 0.45 + b * 0.55) * d, 0.56, 0.075],
          [b * d, end + t - 0.16, 0.038],
        ],
        w,
        0.036,
      );
  };
  const parted = (end = -0.12, d = 0) => {
    for (const s of [-1, 1])
      for (const [b, t, w] of [
        [0.34, 0.2, 0.075],
        [0.6, -0.02, 0.085],
        [0.86, end - 0.06, 0.08],
      ])
        lock(
          [
            [d + s * 0.04, 0.9, 0.03],
            [d + s * b * 0.62, 0.6, 0.07],
            [s * b, t, 0.05],
          ],
          w,
          0.036,
        );
  }; // swept away from a middle parting
  const frame = (len, wave = 0) => {
    for (const s of [-1, 1]) {
      lock(
        [
          [s * 0.98, 0.6, 0.035],
          [s * 1.02, 0.0, 0.045],
          [s * 0.98, len, 0.03],
        ],
        0.075,
        0.034,
        { wave, ph: s },
      );
      lock(
        [
          [s * 1.28, 0.55, 0.038],
          [s * 1.28, -0.1, 0.05],
          [s * 1.22, len - 0.12, 0.035],
        ],
        0.09,
        0.04,
        { wave, ph: s + 1 },
      );
    }
  }; // in front of the ears
  const back = (
    len,
    {
      wave = 0,
      from = 1.5,
      w = 0.098,
      th = 0.046,
      size,
      lift = 0.05,
      hug,
    } = {},
  ) => {
    const n = Math.round(((PI - from) * 2) / 0.33);
    for (let i = 0; i <= n; i++) {
      const a = from + ((2 * PI - 2 * from) * i) / n,
        m = Math.abs(i / n - 0.5) * 2;
      lock(
        [
          [a, 0.9, 0.016],
          [a, 0.56, lift * 0.8],
          [a, -0.05, lift + 0.02],
          [a, len * 0.55, lift],
          [a, len + m * 0.1 + (i % 2) * 0.07, lift * 0.7],
        ],
        w,
        th,
        { n: wave ? 13 : 10, wave, ph: i * 0.9, size, hug },
      );
    }
  };
  const tie = (x, y, z, r = 0.05, c = accent) =>
    H(at(sph(r, 1, 0.72, 1, 12, 8), x, y, z), c);
  const bow = (x, y, z, k, c = accent) => {
    for (const s of [-1, 1]) {
      H(
        at(
          sph(0.1 * k, 1.15, 0.72, 0.42, 12, 9).rotateZ(s * 0.38),
          x + s * 0.1 * k,
          y + 0.02 * k,
          z,
        ),
        c,
      );
      H(
        at(
          sph(0.06 * k, 0.5, 1.5, 0.32, 10, 8).rotateZ(s * 0.42),
          x + s * 0.055 * k,
          y - 0.1 * k,
          z + 0.006,
        ),
        shade(c, 0.86),
      );
    }
    H(at(sph(0.038 * k, 1, 1, 0.9, 10, 8), x, y, z + 0.012), shade(c, 0.8));
  };
  const braid = (pts, r, n) => {
    const A = new THREE.CatmullRomCurve3(pts.map((q) => V(...q)));
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1),
        q = A.getPoint(s),
        k = r * (1 - 0.35 * s),
        d = i % 2 ? 1 : -1;
      H(
        at(
          sph(k, 1.12, 0.86, 0.95, 10, 8).rotateZ(d * 0.5),
          q.x + d * k * 0.34,
          q.y,
          q.z,
        ),
        tint(),
      );
    }
    const e = A.getPoint(1);
    tie(e.x, e.y - r * 0.55, e.z, r * 0.62);
    free(
      [
        [e.x, e.y - r * 0.7, e.z],
        [e.x, e.y - r * 1.7, e.z],
        [e.x, e.y - r * 2.6, e.z],
      ],
      r * 0.72,
      r * 0.6,
      { n: 4 },
    );
  };
  const bun = (x, y, z, r) => {
    H(
      at(rough(sph(r, 1, 0.94, 1, 18, 13), 0.009, { keep: true }), x, y, z),
      hair,
    );
    for (let i = 0; i < 3; i++)
      H(
        at(
          new THREE.TorusGeometry(r * 0.8, r * 0.2, 6, 18, 4.2)
            .rotateX(PI / 2 - 0.35 + i * 0.5)
            .rotateY(i * 2.1 + x * 4),
          x,
          y + r * 0.06,
          z,
        ),
        tint(),
      );
  };

  if (style === "Swoop") {
    cap(hem(0.2, -0.02, -0.74));
    swept();
    for (const s of [-1, 1])
      lock(
        [
          [s * 1.02, 0.62, 0.035],
          [s * 1.1, 0.2, 0.042],
          [s * 1.06, -0.2, 0.02],
        ],
        0.085,
        0.032,
      );
    back(-0.84, { from: 1.38, w: 0.105, th: 0.036, lift: 0.034, hug: true });
    for (const [a, b] of [
      [0.5, 0.3],
      [-0.5, -0.3],
      [2.4, 2.7],
      [-2.4, -2.7],
      [0, -0.4],
    ])
      lock(
        [
          [a, 0.94, 0.03],
          [a, 0.84, 0.058],
          [b, 0.6, 0.046],
        ],
        0.085,
        0.034,
      );
  }
  if (style === "Short") {
    cap(hem(0.22, 0.0, -0.72), 0.026);
    for (let i = -3; i <= 3; i++)
      lock(
        [
          [i * 0.1, 0.9, 0.02],
          [i * 0.17, 0.66, 0.06],
          [i * 0.2 + 0.06, 0.08 + (i % 2 ? 0.07 : 0), 0.035],
        ],
        0.08,
        0.033,
      );
    for (const s of [-1, 1])
      lock(
        [
          [s * 1.02, 0.6, 0.035],
          [s * 1.08, 0.25, 0.045],
          [s * 1.06, 0.0, 0.02],
        ],
        0.07,
        0.03,
      );
    back(-0.74, { from: 1.4, w: 0.105, th: 0.032, lift: 0.026, hug: true });
  }
  if (style === "Bob") {
    cap(hem(0.2, -0.1, -0.5));
    full();
    for (const s of [-1, 1])
      lock(
        [
          [s * 0.98, 0.62, 0.035],
          [s * 1.04, -0.2, 0.052],
          [s * 0.92, -0.84, 0.015],
        ],
        0.095,
        0.04,
      );
    back(-0.9, { from: 1.28, size: blunt, w: 0.105, lift: 0.05 });
  }
  if (style === "Curls") {
    cap(hem(0.2, -0.1, -0.45), 0.04);
    for (let i = 0; i < 46; i++) {
      const y = 1 - (i / 45) * 1.5,
        a = i * 2.39996,
        f = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if ((f < 1.0 && y < 0.2) || (f < 1.35 && y < -0.12)) continue;
      const q = on(a, y * 0.96, 0.055);
      H(
        at(
          rough(sph(0.098 + (i % 3) * 0.016, 1, 0.94, 1, 10, 8), 0.012, {
            keep: true,
          }),
          q.x,
          q.y,
          q.z,
        ),
        tint(),
        { glow: 0.55 },
      );
    }
  }
  if (style === "Bun") {
    cap(hem(0.2, -0.05, -0.66), 0.026);
    parted(-0.2);
    for (let i = 0; i < 8; i++) {
      const a = 1.5 + (i * (2 * PI - 3)) / 7;
      lock(
        [
          [a, -0.22 - 0.44 * Math.sin(((a - 1.2) / (2 * PI - 2.4)) * PI), 0.02],
          [a, 0.2, 0.042],
          [a * 0.9 + PI * 0.1, 0.8, 0.05],
        ],
        0.1,
        0.034,
        { size: blunt, hug: true, n: 8 },
      );
    }
    bun(0, 0.8, 0.09, 0.155);
    tie(0, 0.7, 0.075, 0.1);
  }
  if (style === "Long") {
    cap(hem(0.2, -0.1, -0.5));
    full();
    frame(-1.35);
    back(-2.05, { from: 1.45, w: 0.105, size: blunt });
  }
  if (style === "Waves") {
    cap(hem(0.2, -0.1, -0.5), 0.034);
    parted(-0.3, 0.12);
    frame(-1.15, 2.6);
    back(-1.75, { from: 1.4, wave: 3.2, w: 0.11, th: 0.056, lift: 0.065 });
  }
  if (style === "Ponytail") {
    cap(hem(0.2, -0.02, -0.66), 0.026);
    swept(1, -0.04);
    for (const s of [-1, 1])
      lock(
        [
          [s * 0.98, 0.5, 0.035],
          [s * 1.02, 0.0, 0.04],
          [s * 0.94, -0.55, 0.015],
        ],
        0.05,
        0.026,
      );
    for (let i = 0; i < 8; i++) {
      const a = 1.45 + (i * (2 * PI - 2.9)) / 7;
      lock(
        [
          [a, -0.22 - 0.44 * Math.sin(((a - 1.2) / (2 * PI - 2.4)) * PI), 0.02],
          [a, 0.1, 0.042],
          [a * 0.85 + PI * 0.15, 0.62, 0.05],
        ],
        0.1,
        0.034,
        { size: blunt, hug: true, n: 8 },
      );
    }
    tie(0, 0.64, 0.33, 0.085);
    for (const [x, z, w, e] of [
      [0, 0.03, 0.105, -0.2],
      [-0.075, 0, 0.08, -0.06],
      [0.075, 0, 0.08, -0.1],
      [0, -0.05, 0.09, -0.02],
    ])
      free(
        [
          [x * 0.3, 0.64, 0.33],
          [x * 0.8, 0.71, 0.46 + z],
          [x * 1.3, 0.47, 0.56 + z],
          [x * 1.2, 0.18, 0.52 + z],
          [x * 0.6, e, 0.45 + z],
        ],
        w,
        0.09,
        { n: 9, size: tail },
      );
  }
  if (style === "Pigtails") {
    cap(hem(0.2, -0.05, -0.66), 0.028);
    full();
    for (const s of [-1, 1]) {
      lock(
        [
          [s * 1.0, 0.5, 0.035],
          [s * 1.04, 0.0, 0.04],
          [s * 0.96, -0.46, 0.015],
        ],
        0.055,
        0.028,
      );
      tie(s * 0.375, 0.5, 0.1, 0.072);
      for (const [z, w, e] of [
        [0, 0.1, -0.12],
        [0.06, 0.075, -0.02],
        [-0.06, 0.075, -0.04],
      ])
        free(
          [
            [s * 0.37, 0.5, 0.1 + z * 0.3],
            [s * 0.5, 0.52, 0.11 + z],
            [s * 0.56, 0.28, 0.11 + z * 1.2],
            [s * 0.5, 0.06, 0.1 + z],
            [s * 0.43, e, 0.08 + z * 0.5],
          ],
          w,
          0.08,
          { out: [s, 0.2, 0], size: tail },
        );
    }
    for (let i = 0; i < 6; i++) {
      const a = 1.9 + (i * (2 * PI - 3.8)) / 5;
      lock(
        [
          [PI + (a - PI) * 0.12, 0.72, 0.03],
          [PI + (a - PI) * 0.62, 0.2, 0.042],
          [a, -0.3 - 0.36 * Math.sin(((a - 1.2) / (2 * PI - 2.4)) * PI), 0.02],
        ],
        0.105,
        0.032,
        { size: blunt, hug: true, n: 8 },
      );
    }
  }
  if (style === "Braids") {
    cap(hem(0.2, -0.05, -0.66), 0.028);
    parted(-0.1);
    for (const s of [-1, 1])
      braid(
        [
          [s * 0.33, 0.22, 0.07],
          [s * 0.36, 0.06, 0.02],
          [s * 0.31, -0.12, -0.08],
          [s * 0.27, -0.3, -0.13],
        ],
        0.07,
        8,
      );
    for (let i = 0; i < 6; i++) {
      const a = 1.42 + (i * (2 * PI - 2.84)) / 5;
      lock(
        [
          [PI + (a - PI) * 0.12, 0.74, 0.03],
          [PI + (a - PI) * 0.62, 0.2, 0.042],
          [a, -0.3 - 0.36 * Math.sin(((a - 1.2) / (2 * PI - 2.4)) * PI), 0.02],
        ],
        0.105,
        0.032,
        { size: blunt, hug: true, n: 8 },
      );
    }
  }
  if (style === "Side braid") {
    cap(hem(0.2, -0.08, -0.46), 0.03);
    swept(-1);
    lock(
      [
        [1.0, 0.55, 0.035],
        [1.04, -0.05, 0.042],
        [0.98, -0.62, 0.015],
      ],
      0.065,
      0.03,
    );
    back(-0.68, { from: 1.45, size: blunt, w: 0.105, lift: 0.036 });
    braid(
      [
        [-0.3, 0.12, 0.18],
        [-0.34, -0.02, 0.06],
        [-0.29, -0.18, -0.1],
        [-0.22, -0.38, -0.17],
      ],
      0.085,
      9,
    );
  }
  if (style === "Space buns") {
    cap(hem(0.2, -0.05, -0.66), 0.028);
    full();
    for (const s of [-1, 1]) {
      lock(
        [
          [s * 0.98, 0.5, 0.035],
          [s * 1.04, -0.1, 0.042],
          [s * 0.96, -0.95, 0.015],
        ],
        0.062,
        0.03,
      );
      bun(s * 0.245, 0.735, 0.04, 0.128);
      tie(s * 0.215, 0.655, 0.035, 0.085);
    }
    for (let i = 0; i < 6; i++) {
      const a = 1.8 + (i * (2 * PI - 3.6)) / 5;
      lock(
        [
          [a, -0.24 - 0.42 * Math.sin(((a - 1.2) / (2 * PI - 2.4)) * PI), 0.02],
          [a, 0.1, 0.04],
          [a < PI ? 2.1 : 2 * PI - 2.1, 0.68, 0.04],
        ],
        0.1,
        0.032,
        { hug: true, n: 8 },
      );
    }
  }
  if (style === "Half-up bow") {
    cap(hem(0.2, -0.1, -0.5));
    parted(-0.22);
    frame(-1.1, 1.4);
    back(-1.7, { from: 1.45, wave: 1.6, w: 0.105, size: pointed });
    for (const s of [-1, 1])
      lock(
        [
          [s * 1.0, 0.62, 0.035],
          [s * 1.9, 0.54, 0.075],
          [s * PI * 0.97, 0.46, 0.08],
        ],
        0.075,
        0.04,
        {
          size: (s) =>
            0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.7)),
          n: 9,
        },
      );
    free(
      [
        [0, 0.56, 0.38],
        [0, 0.46, 0.47],
        [0, 0.28, 0.47],
        [0, 0.08, 0.45],
      ],
      0.09,
      0.06,
    );
    bow(0, 0.56, 0.445, 1.25);
  }
  if (style === "Headband") {
    cap(hem(0.2, -0.1, -0.5), 0.032);
    full(-0.05);
    frame(-0.75);
    back(-1.05, { from: 1.4, w: 0.11, size: blunt, lift: 0.06 });
    H(
      skin(
        Array.from({ length: 25 }, (_, i) => {
          const a = (i / 24 - 0.5) * PI * 1.04,
            c = on(a < 0 ? -1.5 : 1.5, Math.cos(a), 0.092),
            n = V(Math.sin(a), Math.cos(a), 0);
          return Array.from({ length: 8 }, (_, j) => {
            const q = (j / 8) * 2 * PI;
            return c
              .clone()
              .addScaledVector(n, Math.sin(q) * 0.018)
              .add(V(0, 0, Math.cos(q) * 0.042));
          });
        }),
      ),
      accent,
    );
    bow(-0.255, 0.752, -0.03, 0.85);
  }
  if (style === "Beanie") {
    cap(hem(0.12, -0.05, -0.74), 0.024);
    for (let i = -3; i <= 3; i++)
      lock(
        [
          [i * 0.16, 0.5, 0.03],
          [i * 0.19, 0.22, 0.05],
          [i * 0.2 + (i % 2 ? 0.05 : -0.03), -0.1 + (i % 2 ? 0.07 : 0), 0.035],
        ],
        0.082,
        0.035,
      );
    for (const s of [-1, 1])
      lock(
        [
          [s * 1.02, 0.4, 0.035],
          [s * 1.08, 0.05, 0.05],
          [s * 1.0, -0.3, 0.025],
        ],
        0.085,
        0.036,
      );
    back(-0.82, { from: 1.35, w: 0.105, th: 0.038, lift: 0.036, hug: true });
    // the hat is sewn from bands, each a little wider than the one above, none quite round
    const n = 22,
      m = 5,
      band = (list, c, seg = n) =>
        H(
          skin(
            list.map(([t, o]) =>
              Array.from({ length: seg }, (_, i) => {
                const a = (i / seg) * 2 * PI;
                return on(
                  a,
                  t + 0.02 * lump(Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3),
                  o +
                    0.007 *
                      lump(Math.sin(a) * 0.34, t * 0.4, Math.cos(a) * 0.34),
                );
              }),
            ),
          ),
          c,
        ),
      high = (j) => Math.cos((j / m) * 1.14);
    for (let j = 0; j < m; j++)
      band(
        [
          [high(j), 0.066 + j * 0.003],
          [high(j + 1), 0.074 + j * 0.004],
          [high(j + 1) + 0.02, 0.03],
        ],
        shade(accent, [1.08, 1, 0.93, 1.03, 0.95][j]),
      );
    band(
      [
        [0.47, 0.06],
        [0.46, 0.102],
        [0.22, 0.104],
      ],
      shade(accent, 0.8),
    );
    band(
      [
        [0.22, 0.104],
        [0.205, 0.05],
      ],
      shade(accent, 0.62),
    ); // the turned-up brim and its underside
    const y = HC + HH + 0.1;
    for (const [a, b, r0, r1, k] of [
      [-0.062, -0.03, 0.05, 0.068, 0.9],
      [-0.03, 0.012, 0.072, 0.074, 1.02],
      [0.012, 0.05, 0.07, 0.046, 1.1],
      [0.05, 0.064, 0.046, 0.004, 1.16],
    ])
      H(
        at(
          rough(
            loft(
              [
                [a, r0],
                [b, r1],
              ],
              12,
            ),
            0.006,
          ),
          0,
          y,
          0,
        ),
        shade(accent, k),
      );
  }
  return join(p);
}
function eyesGeo() {
  // two small flat ovals, low and wide apart. Their own piece, so that they can blink. Origin at eye height
  return join(
    [-1, 1].map((s) =>
      paint(
        oval((x, y) => faceZ(x, y + EYE), s * 0.142, 0, 0.0245, 0.036, 0.007),
        "#3d4356",
        SOFT,
      ),
    ),
  );
}
function packGeo() {
  const p = [],
    H = (g, c, o) => p.push(paint(g, c, o)),
    a = "#e9e3d6",
    o = "#ff6c0c",
    d = "#4a4b4d";
  H(at(new THREE.BoxGeometry(0.2, 0.24, 0.08), 0, 0.26, 0.19), d);
  for (const s of [-1, 1]) {
    H(at(cyl(0.072, 0.078, 0.27, 14), s * 0.1, 0.27, 0.245), a);
    H(at(sph(0.073, 1, 0.95, 1, 14, 8), s * 0.1, 0.405, 0.245), o);
    H(at(cyl(0.08, 0.08, 0.035, 14), s * 0.1, 0.22, 0.245), o);
    H(at(cyl(0.045, 0.07, 0.075, 12), s * 0.1, 0.1, 0.245), d);
    H(at(new THREE.BoxGeometry(0.012, 0.13, 0.09), s * 0.185, 0.17, 0.26), o);
    H(
      line(
        (x, y) => coatZ(x, y),
        [
          [s * 0.125, 0.07],
          [s * 0.13, 0.2],
          [s * 0.1, 0.33],
        ],
        0.032,
        0.008,
      ),
      d,
    );
  }
  return join(p);
}
// Worn under the parachute: straps over the shoulders and across the chest, and the little pack the canopy came out of.
function harnessGeo() {
  const p = [],
    H = (g, c, o) => p.push(paint(g, c, o)),
    a = "#e9e3d6",
    o = "#ff6c0c",
    d = "#4a4b4d",
    z = (x, y) => coatZ(x, y);
  H(
    at(
      rough(sph(0.125, 0.98, 1.12, 0.52, 16, 12), 0.006, { keep: true }),
      0,
      0.25,
      0.185,
    ),
    a,
  );
  H(
    at(
      rough(sph(0.1, 1, 0.5, 0.42, 14, 8), 0.004, { keep: true }),
      0,
      0.335,
      0.2,
    ),
    o,
  );
  H(at(sph(0.02, 1, 1, 0.6, 8, 6), 0, 0.29, 0.252), d);
  for (const s of [-1, 1])
    H(
      line(
        z,
        [
          [s * 0.128, 0.06],
          [s * 0.134, 0.13],
          [s * 0.13, 0.2],
          [s * 0.118, 0.28],
          [s * 0.1, 0.35],
        ],
        0.036,
        0.008,
      ),
      d,
    );
  H(
    line(
      z,
      [
        [-0.135, 0.2],
        [-0.07, 0.204],
        [0, 0.206],
        [0.07, 0.204],
        [0.135, 0.2],
      ],
      0.032,
      0.0095,
    ),
    d,
  );
  H(oval(z, 0, 0.206, 0.024, 0.022, 0.013), o);
  return join(p);
}
// ---- the parachute: a round canopy of puffed panels in two colours with a darker hem. player.js strings its lines.
// Its middle is where the panels are widest; `rim` is where each line is sewn on (x > 0: their right hand's).
const CHUTE = {
  n: 12,
  R: 1.4,
  H: 1.02,
  up: 3.05,
  hand: [0.4, 1.13, -0.04],
  strap: [0.105, 0.355, 0.01],
};
function canopyGeo() {
  const { n, R, H } = CHUTE,
    p = [],
    seg = 7,
    A = 1.72,
    odd = (k) => {
      const v = Math.sin(k * 12.9898 + 4.1) * 43758.5453;
      return v - Math.floor(v) - 0.5;
    };
  const pt = (k, u, s) => {
    // panel k, u across it (0..1), s from the crown (0) to the hem (1)
    const a = (0.055 + 0.945 * s) * A,
      th = ((k + u + 0.5) / n) * 2 * PI,
      puff = Math.sin(u * PI) ** 0.8,
      q = Math.sin(a),
      r0 = R * q,
      w = lump(Math.sin(th) * r0 * 0.13, a * 0.09, Math.cos(th) * r0 * 0.13); // no two panels fill alike
    const r = r0 * (1 + (0.085 + 0.05 * odd(k)) * puff * q * q + 0.03 * w);
    return V(
      Math.sin(th) * r,
      H * Math.cos(a) +
        (0.12 + 0.05 * odd(k + 9)) * puff * s ** 5 +
        0.03 * w * q,
      -Math.cos(th) * r,
    ); // the hem lifts between the lines
  };
  const strip = (k, s0, s1, m, c) => {
    const pos = [],
      idx = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= seg; i++) {
        const q = pt(k, i / seg, s0 + ((s1 - s0) * j) / m);
        pos.push(q.x, q.y, q.z);
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < seg; i++) {
        const b = j * (seg + 1) + i;
        idx.push(b, b + seg + 2, b + 1, b, b + seg + 1, b + seg + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    p.push(paint(g, c));
  };
  for (let k = 0; k < n; k++) {
    const c = shade(k % 2 ? "#f6ecd8" : "#ff6c0c", 1 + 0.14 * odd(k + 3));
    strip(k, 0, 0.925, 12, c);
    strip(k, 0.925, 1, 2, shade(c, 0.78));
  }
  p.push(
    paint(
      at(
        sph(R * Math.sin(0.055 * A) * 1.25, 1, 0.4, 1, 12, 6),
        0,
        H * Math.cos(0.055 * A) - 0.004,
        0,
      ),
      "#c9540a",
    ),
  );
  return {
    geo: join(p),
    rim: Array.from({ length: n }, (_, k) => pt(k, 0, 1)),
  };
}
export function createParachute() {
  const { geo, rim } = canopyGeo(),
    group = new THREE.Group(),
    canopy = casts(new THREE.Mesh(geo, toonMaterial()));
  group.add(canopy);
  group.visible = false;
  const lines = new THREE.InstancedMesh(
    paint(cyl(0.009, 0.009, 1, 5).translate(0, 0.5, 0), "#453f3c"),
    solidMaterial(),
    rim.length + 2,
  );
  lines.frustumCulled = false;
  lines.visible = false; // one thin rod a line, stretched from hand to hem each frame
  return { group, canopy, lines, rim, ...CHUTE };
}
// ---- the body: one skin over a skeleton, so that elbows, knees and shoulders bend instead of hinging. Lengths in metres.
const HIP = 0.5,
  HX = 0.09,
  THIGH = 0.235,
  SHIN = 0.21,
  SX = 0.146,
  SY = 0.352,
  UPPER = 0.2,
  FORE = 0.225,
  REST = 0.5,
  HEAD = 0.85; // FORE reaches the middle of the hand; REST is how far out the arms hang while they are modelled
// the coat bunches above its hem and creases at the shoulders
// and lies flatter where the letter and the pockets are sewn on
const sag = (x, y) =>
    0.005 * Math.sin(y * 62 + Math.sin(x * 14) * 1.6) * step(0.17, 0.05, y) +
    0.004 * Math.sin(y * 48 - Math.abs(x) * 40) * step(0.2, 0.3, y),
  patch = (x, y, a, b) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 0.0035);
const dent = (x, y, z) =>
  (0.0085 * lump(x, y, z) + sag(x, y)) *
  (z < 0
    ? 1 -
      0.85 *
        Math.min(
          1,
          patch(x, y, -0.088, 0.278) +
            patch(x, y, -0.112, 0.115) +
            patch(x, y, 0.112, 0.115),
        )
    : 1);
const COAT = [
  [0.008, 0.176, 0.132],
  [0.035, 0.194, 0.148],
  [0.09, 0.2, 0.152],
  [0.17, 0.194, 0.148],
  [0.25, 0.182, 0.14],
  [0.31, 0.172, 0.131],
  [0.355, 0.156, 0.12],
  [0.388, 0.128, 0.106],
  [0.41, 0.104, 0.094],
  [0.425, 0.09, 0.086],
];
const coatZ = (x, y) => {
  let i = 0;
  while (i < COAT.length - 2 && COAT[i + 1][0] < y) i++;
  const [a, b] = [COAT[i], COAT[i + 1]],
    k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))),
    rx = a[1] + (b[1] - a[1]) * k,
    rz = a[2] + (b[2] - a[2]) * k;
  const z = -rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
  return z - dent(x, y, z);
};
// bones: 0 hips, 1 chest, 2-3 upper arms, 4-5 forearms, 6-7 thighs, 8-9 shins, 10-11 feet (left, right)
function bodyGeo(L) {
  const top = LOOKS.top[L.top],
    bot = LOOKS.bottom[L.bottom],
    skinC = LOOKS.skin[L.skin],
    rib = shade(top, 0.8),
    light = new THREE.Color(top).getHSL({}).l > 0.62,
    trim = light ? shade(top, 0.56) : blend(top, "#fff6e6", 0.74),
    p = [];
  // add a part: w(x, y, z) -> [bone, share, bone, share, ...]
  const H = (g, c, w, glow = 0.25) => {
    g = paint(g, c, { glow });
    const q = g.attributes.position,
      n = q.count,
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++)
      w(q.getX(i), q.getY(i), q.getZ(i)).forEach((v, k) => {
        (k % 2 ? sw : si)[i * 4 + (k >> 1)] = v;
      });
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    p.push(g);
  };
  const up = (g) => g.translate(0, HIP, 0),
    chest = (x, y) => {
      const k =
        0.45 * step(0.09, 0.17, Math.abs(x)) * step(HIP + 0.2, HIP + 0.34, y);
      return [1, 1 - k, x < 0 ? 2 : 3, k];
    },
    only = (b) => () => [b, 1];
  H(up(rough(loft(finer(COAT, 2), 34), 0, { fold: dent })), top, chest);
  H(
    up(
      rough(
        loft(
          [
            [-0.04, 0.15, 0.115],
            [-0.032, 0.166, 0.126],
            [0.0, 0.172, 0.13],
            [0.014, 0.17, 0.128],
            [0.045, 0.166, 0.124],
          ],
          26,
        ),
        0.005,
        { hem: 0.009 },
      ),
    ),
    rib,
    () => [1, 0.6, 0, 0.4],
  );
  H(
    up(
      rough(
        loft(
          [
            [0.405, 0.098, 0.092],
            [0.428, 0.097, 0.093],
            [0.447, 0.085, 0.083],
            [0.44, 0.07, 0.07],
          ],
          20,
        ),
        0.004,
        { hem: 0.007 },
      ),
    ),
    rib,
    only(1),
  );
  H(
    up(
      loft(
        [
          [0.39, 0.07],
          [0.46, 0.064],
          [0.53, 0.06],
        ],
        14,
      ),
    ),
    shade(skinC, 0.88),
    only(1),
    1,
  );
  for (const y of [0.075, 0.15, 0.225, 0.3, 0.37])
    H(up(oval(coatZ, 0, y, 0.0135, 0.0135, 0.011)), trim, only(1));
  H(
    up(
      line(
        coatZ,
        arc(-0.088, 0.278, 0.03, 0.037, PI * -0.74, PI * 0.74, 15),
        0.02,
        0.013,
      ),
    ),
    trim,
    only(1),
  ); // a plain letter C on the chest
  for (const s of [-1, 1])
    H(
      up(
        line(
          coatZ,
          [
            [s * 0.098, 0.155],
            [s * 0.112, 0.115],
            [s * 0.126, 0.075],
          ],
          0.022,
          0.01,
        ),
      ),
      shade(top, 0.72),
      only(1),
    );
  H(
    up(
      loft(
        [
          [-0.115, 0.05, 0.06],
          [-0.085, 0.12, 0.098],
          [-0.04, 0.152, 0.118],
          [0.02, 0.154, 0.118],
        ],
        22,
      ),
    ),
    bot,
    (x, y) => {
      const k = 0.6 * step(HIP - 0.02, HIP - 0.1, y);
      return [0, 1 - k, x < 0 ? 6 : 7, k];
    },
    0.7,
  );
  for (const i of [0, 1]) {
    const s = i ? 1 : -1,
      hang = new THREE.Matrix4()
        .makeRotationZ(s * REST)
        .setPosition(s * SX, HIP + SY, 0),
      back = hang.clone().invert(),
      v = V(0, 0, 0),
      n = V(0, 0, 0);
    const along = (f) => (x, y, z) => f(-v.set(x, y, z).applyMatrix4(back).y),
      tube = (r, seg = 18) =>
        loft(
          r.map(([u, a, b]) => [-u, a, b]),
          seg,
        ).applyMatrix4(hang);
    const arm = along((u) => {
      const a = step(-0.05, 0.06, u),
        e = step(UPPER - 0.06, UPPER + 0.06, u);
      return [1, 1 - a, 2 + i, a * (1 - e), 4 + i, a * e];
    });
    const sl = tube(
      [
        [-0.05, 0.026],
        [-0.035, 0.04],
        [-0.01, 0.052],
        [0.02, 0.06],
        [0.05, 0.065],
        [0.08, 0.067],
        [0.11, 0.067],
        [0.145, 0.066],
        [0.17, 0.067],
        [0.19, 0.068],
        [0.21, 0.069],
        [0.235, 0.071],
        [0.265, 0.075],
        [0.295, 0.077],
        [0.32, 0.074],
        [0.338, 0.064],
        [0.35, 0.05],
        [0.354, 0.04],
      ],
      20,
    );
    rough(sl, 0.007, {
      fold: (x, y, z) => {
        const u = -n.set(x, y, z).applyMatrix4(back).y;
        return (
          step(0.06, 0.12, u) *
          (0.0045 *
            Math.sin(u * 95 + x * 9 + z * 22) *
            step(0.31, 0.2, Math.abs(u - 0.2)) -
            0.003)
        );
      },
    });
    {
      const q = sl.attributes.position,
        m = sl.attributes.normal;
      for (let k = 0; k < q.count; k++) {
        v.set(q.getX(k), q.getY(k), q.getZ(k));
        const u = -n.copy(v).applyMatrix4(back).y,
          t = 1 - step(-0.01, 0.09, u);
        if (t <= 0) continue;
        n.set(v.x / 0.021, 5, v.z / 0.0155).normalize();
        v.set(m.getX(k), m.getY(k), m.getZ(k)).lerp(n, t).normalize();
        m.setXYZ(k, v.x, v.y, v.z);
      }
    }
    H(sl, top, arm); // the shoulder is lit like the coat it grows out of
    H(
      tube(
        [
          [0.336, 0.04],
          [0.342, 0.049],
          [0.368, 0.048],
          [0.378, 0.042],
          [0.374, 0.03],
        ],
        16,
      ),
      rib,
      only(4 + i),
    );
    H(
      tube(
        [
          [0.36, 0.028, 0.03],
          [0.38, 0.032, 0.038],
          [0.4, 0.038, 0.049],
          [0.425, 0.041, 0.054],
          [0.448, 0.038, 0.05],
          [0.466, 0.028, 0.038],
          [0.477, 0.014, 0.019],
          [0.48, 0.003, 0.004],
        ],
        16,
      ),
      skinC,
      only(4 + i),
      0.6,
    );
    H(
      at(
        sph(0.019, 0.95, 1.75, 1, 10, 8).rotateX(0.5),
        -s * 0.008,
        -0.412,
        -0.05,
      ).applyMatrix4(hang),
      skinC,
      only(4 + i),
      0.6,
    );
    const leg = (x, y) => {
      const d = HIP - y,
        a = step(-0.02, 0.09, d),
        k = step(THIGH - 0.065, THIGH + 0.065, d);
      return [0, 1 - a, 6 + i, a * (1 - k), 8 + i, a * k];
    };
    const trouser = skin(
      [
        [-0.03, 0.05],
        [-0.01, 0.076],
        [0.03, 0.09],
        [0.08, 0.095],
        [0.13, 0.093],
        [0.175, 0.088],
        [0.205, 0.085],
        [0.235, 0.083],
        [0.265, 0.081],
        [0.3, 0.08],
        [0.34, 0.081],
        [0.38, 0.084],
        [0.41, 0.088],
        [0.432, 0.09],
        [0.444, 0.086],
        [0.438, 0.066],
      ]
        .flatMap((q, j, L) =>
          j + 1 < L.length ? [q, q.map((v, m) => (v + L[j + 1][m]) / 2)] : [q],
        )
        .map(([d, r]) =>
          Array.from({ length: 24 }, (_, j) => {
            const a = (j / 24) * 2 * PI,
              k = d / 0.44;
            return V(
              s * (HX + 0.006 * k) + Math.sin(a) * r,
              HIP - d,
              0.006 * Math.sin(k * PI) - Math.cos(a) * r * 1.04,
            );
          }),
        ),
    );
    rough(trouser, 0.0075, {
      hem: 0.012,
      fold: (x, y, z) => {
        const d = HIP - y,
          q = (x - s * HX) * 16;
        return (
          0.0055 *
          Math.sin(d * 88 + q + i * 2) *
          (step(0.31, 0.4, d) + 0.6 * step(0.07, 0.02, Math.abs(d - THIGH)))
        );
      },
    });
    H(trouser, bot, leg, 0.5); // cloth piles up on the shoes and at the knee
    const shoe = (g, c) =>
      H(at(g, s * (HX + 0.006), HIP - THIGH - SHIN, 0), c, only(10 + i));
    shoe(
      at(
        rough(sph(0.08, 0.96, 0.84, 1.5, 18, 12), 0.005, { keep: true }),
        0,
        0.0,
        -0.04,
      ),
      "#34313a",
    );
    shoe(
      at(
        rough(
          loft(
            [
              [-0.055, 0.068, 0.112],
              [-0.05, 0.078, 0.124],
              [-0.028, 0.08, 0.126],
              [-0.02, 0.07, 0.112],
            ],
            20,
          ),
          0.004,
        ),
        0,
        0,
        -0.04,
      ),
      "#1f1d23",
    );
  }
  return join(p);
}

export function createCharacter(look = DEFAULT_LOOK, { pack = true } = {}) {
  const mat = toonMaterial(),
    rig = new THREE.Group(),
    J = (parent, x, y, z) => {
      const j = new THREE.Group();
      j.position.set(x, y, z);
      parent.add(j);
      return j;
    };
  const M = (g) => casts(new THREE.Mesh(g || new THREE.BufferGeometry(), mat)),
    body = J(rig, 0, HIP, 0),
    torso = J(body, 0, 0, 0),
    head = J(torso, 0, 0.465, 0);
  head.scale.setScalar(HEAD);
  const headM = M(),
    packM = pack ? M(packGeo()) : null,
    harnessM = pack ? M(harnessGeo()) : null,
    eyes = new THREE.Mesh(eyesGeo(), mat);
  eyes.position.y = EYE;
  head.add(headM, eyes);
  for (const m of [packM, harnessM])
    if (m) {
      torso.add(m);
      m.visible = false;
    } // worn only in the air: player.js shows them
  const arms = [-1, 1].map((s) => {
      const a = J(torso, s * SX, SY, 0);
      a.rotation.z = s * REST;
      return { a, e: J(a, 0, -UPPER, 0), s };
    }),
    legs = [-1, 1].map((s) => {
      const h = J(body, s * HX, 0, 0),
        k = J(h, 0, -THIGH, 0);
      return { h, k, f: J(k, 0, -SHIN, 0), s };
    });
  rig.updateMatrixWorld(true);
  const skinM = casts(
    new THREE.SkinnedMesh(new THREE.BufferGeometry(), toonMaterial(true)),
    skinDepth,
  );
  skinM.bind(
    new THREE.Skeleton([
      body,
      torso,
      ...arms.map((a) => a.a),
      ...arms.map((a) => a.e),
      ...legs.map((l) => l.h),
      ...legs.map((l) => l.k),
      ...legs.map((l) => l.f),
    ]),
    new THREE.Matrix4(),
  );
  skinM.boundingSphere = new THREE.Sphere(V(0, 0.7, 0), 1.4);
  rig.add(skinM);
  function dress(L) {
    for (const [m, g] of [
      [headM, headGeo(L)],
      [skinM, bodyGeo(L)],
    ]) {
      m.geometry.dispose();
      m.geometry = g;
    }
  }
  dress(look);

  // Angles that put a hand or an ankle on a given point: hands from the chest, ankles from the hips.
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    bend = (a, b, d) =>
      Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1));
  const hold = (c, i, x, y, z) => {
    x -= arms[i].s * SX;
    y -= SY;
    const d = clamp(Math.hypot(x, y, z), 0.1, UPPER + FORE - 0.003),
      e = bend(UPPER, FORE, d),
      Y = -(UPPER + FORE * Math.cos(e)),
      g = Math.asin(clamp(-x / Y, -1, 1)),
      a = Math.atan2(z, y) - Math.atan2(-FORE * Math.sin(e), Y * Math.cos(g));
    c["a" + i + "x"] = Math.atan2(Math.sin(a), Math.cos(a));
    c["a" + i + "z"] = g;
    c["e" + i] = e;
  };
  const stand = (c, i, y, z, tip = 0) => {
    const r = c.brx;
    y -= HIP + c.by;
    z -= c.bz;
    [y, z] = [
      y * Math.cos(r) + z * Math.sin(r),
      z * Math.cos(r) - y * Math.sin(r),
    ];
    const d = clamp(Math.hypot(y, z), 0.12, THIGH + SHIN - 0.002),
      k = bend(THIGH, SHIN, d),
      h =
        Math.atan2(-z, -y) + Math.asin(clamp((SHIN * Math.sin(k)) / d, -1, 1));
    c["h" + i] = h;
    c["k" + i] = -k;
    c["f" + i] = k - h - r + tip;
  };
  const grip = (c, i, x, y, z) => {
    const r = c.brx + c.trx;
    y -= HIP + c.by;
    z -= c.bz;
    hold(
      c,
      i,
      x,
      y * Math.cos(r) + z * Math.sin(r),
      z * Math.cos(r) - y * Math.sin(r),
    );
  };

  // ---- poses: every channel eases toward its target, so modes blend into each other
  const ch = {
      by: 0,
      bz: 0,
      brx: 0,
      brz: 0,
      bry: 0,
      trx: 0,
      try_: 0,
      hrx: 0,
      hry: 0,
      hrz: 0,
      a0x: 0,
      a0z: 0,
      e0: 0,
      a1x: 0,
      a1z: 0,
      e1: 0,
      h0: 0,
      k0: 0,
      f0: 0,
      h1: 0,
      k1: 0,
      f1: 0,
      s0: 0,
      s1: 0,
    },
    cur = { ...ch };
  let blink = 0,
    ride = 0,
    kick = 0,
    t = Math.random() * 9;
  const S = Math.sin,
    C = Math.cos,
    TAU = Math.PI * 2;
  // s: { mode ('chute' under the parachute), phase (0..1, two steps), speed 0..1, run 0..1, air, vy, lean, steer, coast (rolling: both feet on the scooter), throw_ (0..1), carry, near (0..1: the ground is close) }
  function pose(s, dt) {
    t += dt;
    const c = { ...ch },
      p = s.phase * TAU,
      w = Math.min(1, s.speed),
      m = s.mode;
    c.by = S(t * 1.7) * 0.006;
    c.a0z = -0.5 + w * 0.18;
    c.a1z = -c.a0z;
    c.e0 = c.e1 = 0.24;
    c.s0 = -0.03;
    c.s1 = 0.03;
    c.hry = S(t * 0.5) * 0.1 * (1 - w);
    c.hrz = S(t * 0.7) * 0.03;
    if (m === "bike") {
      const a = s.steer || 0;
      c.by = 0.228;
      c.bz = 0.1;
      c.brx = -0.3;
      c.hrx = 0.24;
      c.brz = s.lean * 0.25;
      c.s0 = c.s1 = 0;
      for (const i of [0, 1]) {
        const k = i ? 1 : -1,
          gx = k * 0.222;
        stand(
          c,
          i,
          BB[1] - k * CRANK * C(p) + 0.066,
          BB[2] + k * CRANK * S(p) + 0.045,
          0.08,
        );
        grip(
          c,
          i,
          gx * C(a) + 0.12 * S(a),
          0.797,
          -0.36 - gx * S(a) + 0.12 * C(a),
        );
      } // feet on the pedals, hands on the grips
    } else if (m === "scooter") {
      kick +=
        ((s.run < 0.5 && !s.coast ? Math.min(1, w * 3) : 0) - kick) *
        Math.min(1, dt * 7);
      const go = kick,
        push = go * Math.max(0, S(p)),
        a = s.steer || 0;
      c.by = 0.125 - push * 0.075;
      c.brx = -0.1 - push * 0.06;
      c.hrx = 0.06;
      c.brz = s.lean * 0.18;
      c.s0 = 0;
      c.s1 = go * 0.22;
      stand(c, 0, 0.2, -0.05);
      stand(
        c,
        1,
        0.2 + go * (-0.12 + 0.12 * Math.max(0, -S(p))),
        0.16 + go * (-0.06 - 0.27 * C(p)),
        -push * 0.3 * C(p),
      );
      for (const i of [0, 1]) {
        const gx = (i ? 1 : -1) * 0.17;
        grip(
          c,
          i,
          gx * C(a) + 0.09 * S(a),
          0.82,
          -0.4 - gx * S(a) + 0.09 * C(a),
        );
      }
    } else if (m === "fly") {
      const f = w;
      c.brx = -0.15 - f * 1.0;
      c.hrx = 0.1 + f * 0.78;
      c.brz = s.lean * 0.5;
      c.a0z = -0.75 + f * 0.3;
      c.a1z = 0.75 - f * 0.3;
      c.a0x = -0.1 - f * 0.5;
      c.a1x = -0.1 - f * 0.5;
      c.e0 = c.e1 = 0.2;
      const k = S(t * 3.1) * 0.1;
      c.h0 = -0.05 + k;
      c.h1 = -0.18 - k;
      c.k0 = -0.35 - k;
      c.k1 = -0.62 + k;
      c.f0 = c.f1 = -0.5;
      c.by = S(t * 2.2) * 0.05;
    } else if (m === "chute") {
      // hanging in the harness: hands up on the straps, legs loose, knees coming up as the ground does
      const k = S(t * 1.6) * 0.07,
        g = s.near || 0;
      c.brx = 0.07;
      c.hrx = -0.14 + g * 0.1;
      c.by = 0;
      c.s0 = -0.05;
      c.s1 = 0.05;
      c.h0 = 0.24 + k + g * 0.3;
      c.k0 = -0.52 - k - g * 0.45;
      c.h1 = 0.04 - k + g * 0.3;
      c.k1 = -0.3 + k - g * 0.45;
      c.f0 = c.f1 = -0.28 + g * 0.35;
      for (const i of [0, 1])
        grip(c, i, (i ? 1 : -1) * CHUTE.hand[0], CHUTE.hand[1], CHUTE.hand[2]);
    } else if (s.air) {
      const up = s.vy > 0;
      c.a0z = -1.0;
      c.a1z = 1.0;
      c.a0x = 0.3;
      c.a1x = 0.3;
      c.h0 = up ? 0.75 : 0.35;
      c.k0 = up ? -1.1 : -0.5;
      c.h1 = up ? -0.2 : 0.1;
      c.k1 = -0.55;
      c.hrx = up ? 0.08 : -0.12;
    } else if (m === "skip") {
      // step-hop: the knee drives up and the same foot hops
      const a = S(p),
        hop = Math.abs(S(p));
      c.by = (hop * 0.16 - 0.02) * w;
      c.brx = -0.06 * w;
      c.brz = a * 0.05 * w;
      c.a0x = -a * 1.15 * w;
      c.a1x = a * 1.15 * w;
      c.e0 = c.e1 = 0.75 * w + 0.16;
      c.a0z = -0.34;
      c.a1z = 0.34;
      c.h0 = (a > 0 ? a * 1.25 : a * 0.4) * w;
      c.k0 = (a > 0 ? -a * 1.45 : -0.15) * w;
      c.h1 = (a < 0 ? -a * 1.25 : -a * 0.4) * w;
      c.k1 = (a < 0 ? a * 1.45 : -0.15) * w;
      c.hrz = a * 0.12 * w;
      c.f0 = a > 0 ? -0.4 * w : 0;
      c.f1 = a < 0 ? -0.4 * w : 0;
    } else {
      const r = s.run,
        amp = (0.56 + r * 0.42) * w,
        reach = (i) =>
          THIGH * C(c["h" + i]) + SHIN * C(c["h" + i] + c["k" + i]);
      c.h0 = S(p) * amp;
      c.h1 = -S(p) * amp;
      c.k0 = -(0.12 + Math.max(0, C(p)) * (0.75 + r * 0.75)) * w;
      c.k1 = -(0.12 + Math.max(0, -C(p)) * (0.75 + r * 0.75)) * w;
      c.f0 = -S(p) * 0.25 * w;
      c.f1 = S(p) * 0.25 * w;
      c.a0x = -S(p) * (0.5 + r * 0.5) * w;
      c.a1x = S(p) * (0.5 + r * 0.5) * w;
      c.e0 = 0.24 + (0.12 - S(p) * 0.12 + r * 0.95) * w;
      c.e1 = 0.24 + (0.12 + S(p) * 0.12 + r * 0.95) * w;
      c.by +=
        Math.max(reach(0), reach(1)) -
        THIGH -
        SHIN +
        Math.abs(C(p)) * r * 0.05 * w; // the lower foot stays on the ground
      c.brx = -(0.05 + r * 0.16) * w;
      c.hrx = r * 0.12 * w;
      c.try_ = S(p) * 0.14 * w;
      c.hrz += S(p) * 0.04 * w;
      c.brz = s.lean * 0.12 * w;
    }
    if (s.carry) {
      hold(c, 0, -0.17, 0.2, -0.32);
      hold(c, 1, 0.17, 0.2, -0.32);
      c.trx = 0.08;
    }
    if (s.throw_ > 0) {
      const k = s.throw_;
      c.a0x = c.a1x = k < 0.45 ? 1.35 + k * 3.2 : 2.8 - (k - 0.45) * 4.2;
      c.e0 = c.e1 = 0.25;
      c.trx = k < 0.45 ? 0.28 : -0.4;
    }
    if (s.wave > 0) {
      c.a1z = 2.12 + S(t * 13) * 0.24;
      c.a1x = 0;
      c.e1 = 0.3;
      c.hrz = -0.14;
    }
    ride = m === "bike" || m === "scooter" ? Math.min(1, ride + dt * 2.5) : 0;
    const k = 1 - Math.exp(-dt * (s.throw_ > 0 ? 26 : 16 + ride * 60)); // once settled, feet keep up with the pedals
    for (const n in cur) cur[n] += (c[n] - cur[n]) * k;
    const q = cur;
    body.position.set(0, HIP + q.by, q.bz);
    body.rotation.set(q.brx, q.bry, q.brz);
    torso.rotation.set(q.trx, q.try_, 0);
    head.rotation.set(q.hrx, q.hry + (s.look || 0), q.hrz);
    arms[0].a.rotation.set(q.a0x, 0, q.a0z);
    arms[1].a.rotation.set(q.a1x, 0, q.a1z);
    arms[0].e.rotation.x = q.e0;
    arms[1].e.rotation.x = q.e1;
    legs.forEach((l, i) => {
      l.h.rotation.set(q["h" + i], 0, q["s" + i]);
      l.k.rotation.x = q["k" + i];
      l.f.rotation.x = q["f" + i];
    });
    blink -= dt;
    if (blink < -0.13) blink = 2 + Math.random() * 3.5;
    eyes.scale.y = blink < 0 ? 0.12 : 1;
  }
  return { rig, body, torso, head, dress, pose, packM, harnessM };
}

// ---- vehicles. Wheels are children named wheel so they can roll; steer is the front assembly.
function wheel(r, w, spokes) {
  const p = [
    paint(
      new THREE.TorusGeometry(r - w, w, 8, 26).rotateY(Math.PI / 2),
      "#2e2c2c",
    ),
    paint(
      new THREE.TorusGeometry(r - w * 2.2, w * 0.4, 6, 26).rotateY(Math.PI / 2),
      "#d8d4c8",
    ),
    paint(cyl(w * 1.1, w * 1.1, w * 3, 8).rotateZ(Math.PI / 2), "#8d9296"),
  ];
  for (let i = 0; i < spokes; i++)
    p.push(
      paint(
        new THREE.BoxGeometry(0.006, (r - w * 2) * 2, 0.006).rotateX(
          (i / spokes) * Math.PI,
        ),
        "#c9c6bc",
      ),
    );
  return join(p);
}
const tube = (a, b, r, c) => {
  const A = new THREE.Vector3(...a),
    d = new THREE.Vector3(...b).sub(A),
    L = d.length();
  return paint(
    cyl(r, r, L, 8)
      .translate(0, L / 2, 0)
      .applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          d.normalize(),
        ),
      )
      .translate(...a),
    c,
  );
};
const BB = [0, 0.325, 0.02],
  CRANK = 0.09;
export function createBike() {
  const g = new THREE.Group(),
    mat = solidMaterial(),
    o = "#ff6c0c",
    M = (geo) => casts(new THREE.Mesh(geo, mat)),
    R = 0.27,
    seat = [0, 0.63, 0.12],
    bb = BB,
    hd = [0, 0.62, -0.36];
  g.add(
    M(
      join([
        tube(bb, seat, 0.018, o),
        tube([0, 0.58, 0.1], hd, 0.02, o),
        tube(bb, [0, 0.55, -0.35], 0.02, o),
        tube([0.04, R, 0.43], bb, 0.012, o),
        tube([-0.04, R, 0.43], bb, 0.012, o),
        tube([0.04, R, 0.43], [0, 0.6, 0.1], 0.01, o),
        tube([-0.04, R, 0.43], [0, 0.6, 0.1], 0.01, o),
        paint(at(sph(0.1, 0.8, 0.32, 1.35), 0, 0.655, 0.13), "#5a3a26"),
        paint(
          at(new THREE.BoxGeometry(0.05, 0.012, 0.34), 0, 0.56, 0.43),
          "#8d9296",
        ),
        paint(
          at(new THREE.BoxGeometry(0.24, 0.17, 0.2), 0, 0.66, 0.46),
          "#b98a52",
        ),
        paint(
          new THREE.TorusGeometry(0.285, 0.012, 5, 12, 2.2)
            .rotateY(Math.PI / 2)
            .rotateX(-0.5)
            .translate(0, R, 0.43),
          "#f2e6cf",
        ),
      ]),
    ),
  );
  const rear = M(wheel(R, 0.022, 7));
  rear.position.set(0, R, 0.43);
  g.add(rear);
  const steer = new THREE.Group();
  steer.position.set(0, 0.62, -0.36);
  g.add(steer);
  steer.add(
    M(
      join([
        tube([0, 0, 0], [0, 0.17, 0.03], 0.014, "#8d9296"),
        tube([0.04, 0, 0], [0.04, -0.35, -0.09], 0.012, o),
        tube([-0.04, 0, 0], [-0.04, -0.35, -0.09], 0.012, o),
        tube([-0.2, 0.18, 0.08], [0.2, 0.18, 0.08], 0.012, "#8d9296"),
        tube([-0.2, 0.18, 0.08], [-0.24, 0.17, 0.16], 0.019, "#5a3a26"),
        tube([0.2, 0.18, 0.08], [0.24, 0.17, 0.16], 0.019, "#5a3a26"),
        paint(at(sph(0.04), 0, 0.06, -0.07), "#fff0c0", { glow: 1 }),
      ]),
    ),
  );
  const front = M(wheel(R, 0.022, 7));
  front.position.set(0, -0.35, -0.09);
  steer.add(front);
  const crank = new THREE.Group();
  crank.position.set(...bb);
  g.add(crank);
  crank.add(
    M(
      join([
        paint(
          cyl(0.06, 0.06, 0.012, 16)
            .rotateZ(Math.PI / 2)
            .translate(0.05, 0, 0),
          "#c9c6bc",
        ),
        tube([0.07, 0, 0], [0.07, -CRANK, 0], 0.009, "#8d9296"),
        tube([-0.07, 0, 0], [-0.07, CRANK, 0], 0.009, "#8d9296"),
        paint(
          at(new THREE.BoxGeometry(0.07, 0.015, 0.06), HX + 0.006, -CRANK, 0),
          "#2e2c2c",
        ),
        paint(
          at(new THREE.BoxGeometry(0.07, 0.015, 0.06), -HX - 0.006, CRANK, 0),
          "#2e2c2c",
        ),
      ]),
    ),
  );
  return { group: g, wheels: [rear, front], steer, crank, R };
}
export function createScooter() {
  const g = new THREE.Group(),
    mat = solidMaterial(),
    M = (geo) => casts(new THREE.Mesh(geo, mat)),
    R = 0.09,
    d = "#3b3d40",
    o = "#ff6c0c";
  g.add(
    M(
      join([
        paint(at(new THREE.BoxGeometry(0.17, 0.045, 0.62), 0, 0.115, 0.02), d),
        paint(
          at(new THREE.BoxGeometry(0.13, 0.006, 0.54), 0, 0.141, 0.02),
          "#5a5c60",
        ),
        tube([0, 0.12, -0.28], [0, 0.2, -0.4], 0.025, d),
        paint(at(new THREE.BoxGeometry(0.09, 0.02, 0.18), 0, 0.2, 0.38), o),
      ]),
    ),
  );
  const rear = M(wheel(R, 0.024, 0));
  rear.position.set(0, R, 0.36);
  g.add(rear);
  const steer = new THREE.Group();
  steer.position.set(0, 0.2, -0.4);
  g.add(steer);
  steer.add(
    M(
      join([
        tube([0, -0.1, -0.01], [0, 0.62, 0.09], 0.021, d),
        tube([0, 0.14, 0.01], [0, 0.2, 0.02], 0.0225, o),
        tube([-0.21, 0.62, 0.09], [0.21, 0.62, 0.09], 0.014, d),
        tube([-0.21, 0.62, 0.09], [-0.13, 0.62, 0.09], 0.021, o),
        tube([0.13, 0.62, 0.09], [0.21, 0.62, 0.09], 0.021, o),
        paint(at(sph(0.026), 0, 0.57, 0.05), "#fff0c0", { glow: 1 }),
      ]),
    ),
  );
  const front = M(wheel(R, 0.024, 0));
  front.position.set(0, -0.11, -0.02);
  steer.add(front);
  return { group: g, wheels: [rear, front], steer, crank: null, R };
}
