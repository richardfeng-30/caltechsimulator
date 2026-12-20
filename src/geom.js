// geom.js: small 2D helpers shared by buildings, trees, the player and landmarks.
// Footprints arrive as flat [x0, z0, x1, z1, ...] rings in local metres (outer ring first, holes after).

export const toPts = (flat) => {
  const p = [];
  for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
  return p;
};

// Deterministic 0..1 hash of a string or number, for per-building and per-tree jitter that stays put across reloads.
export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

// A seeded random generator (mulberry32).
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Even-odd point in polygon over all rings (holes count as outside).
export function inside(rings, x, z) {
  let c = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, zi] = r[i],
        [xj, zj] = r[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)
        c = !c;
    }
  return c;
}

export const centroid = (r) => {
  let x = 0,
    z = 0;
  for (const p of r) {
    x += p[0];
    z += p[1];
  }
  return [x / r.length, z / r.length];
};
export const area = (r) => {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i],
      q = r[(i + 1) % r.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

// How tall an ordinary building stands, as { h, floors }. The campus is kept low so that the modelled landmarks read against
// it: two to four floors, by the mapped floor count where there is one and by size where there is not. Small unnamed
// footprints are houses and sheds (no floor count), and nothing is ever drawn taller than the map data has it.
export const STOREY = 3.4;
export function heightOf(b, A) {
  const j = hash(b.id);
  if (!b.lv && !b.name && A < 420)
    return { h: A < 60 ? 2.8 : j < 0.62 ? 3.9 : 6.4, floors: 0 };
  const k = hash(b.id + "f"),
    floors = b.lv
      ? Math.min(4, b.lv)
      : A < 600
        ? 2
        : A < 1800
          ? k < 0.55
            ? 2
            : 3
          : k < 0.55
            ? 3
            : 4,
    h = Math.min(b.h, floors * STOREY + 0.3);
  return { h, floors: Math.max(1, Math.min(floors, Math.round(h / STOREY))) };
}

// Uniform grid over bounding boxes: "which footprints are near (x, z)" without scanning them all. No allocation
// per query, so it is safe to call many times a frame (collision, camera, tree scatter).
export class Grid {
  constructor(cell = 16) {
    this.cell = cell;
    this.map = new Map();
  }
  key(i, j) {
    return i * 65536 + j;
  }
  add(item, x0, z0, x1, z1) {
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++)
      for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
        const k = this.key(i, j);
        let l = this.map.get(k);
        if (!l) this.map.set(k, (l = []));
        l.push(item);
      }
  }
  at(x, z) {
    return (
      this.map.get(
        this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)),
      ) || EMPTY
    );
  }
}
const EMPTY = [];

// Closest point on segment ab to p, as [x, z, distance squared].
export function closest(px, pz, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    L = dx * dx + dz * dz;
  const t = L
    ? Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / L))
    : 0;
  const x = ax + dx * t,
    z = az + dz * t;
  return [x, z, (px - x) ** 2 + (pz - z) ** 2];
}
