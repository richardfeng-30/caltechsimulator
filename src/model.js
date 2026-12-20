// model.js: the little 3D campus behind the loading list. Built here from the map data as flat arrays, then drawn by
// model-view.js in a worker, so it keeps turning while this thread is busy building the real thing.
import * as THREE from "three";
import {
  toPts,
  inside,
  centroid,
  area,
  hash,
  closest,
  heightOf,
} from "./geom.js";

const IN = {
  base: "#394d36",
  grass: "#48633f",
  park: "#43603f",
  wood: "#37503a",
  pitch: "#5f8c4b",
  paving: "#857c6c",
  water: "#4b86aa",
  path: "#a9a286",
  road: "#8d8670",
  steps: "#b8af93",
  wall: "#d9d5cd",
  mark: "#f08243",
  line: "#ecca8d",
};
const OUT = {
  grass: "#2a3429",
  park: "#293529",
  wood: "#26322a",
  pitch: "#2f3a2b",
  paving: "#2b2b2a",
  water: "#2b4250",
  road: "#2d2d2c",
  path: "#272827",
  steps: "#272827",
  wall: "#55534e",
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function modelData(data, landmarks) {
  const P = [],
    C = [],
    N = [],
    campus = data.areas
      .filter((a) => a.k === "campus" && /California Institute/.test(a.name))
      .map((a) => a.rings.map(toPts)),
    on = (x, z) => campus.some((r) => inside(r, x, z));
  const v = (x, y, z, c, a, nx, ny, nz, k) => {
    P.push(x, y, z);
    C.push(c[0], c[1], c[2], a);
    N.push(nx * 127, ny * 127, nz * 127, k);
  }; // k: 0 ground, 1 building, 2 landmark
  const fill = (rings, y, c, a = 0, k = 0) => {
    const ct = rings[0].map((p) => new THREE.Vector2(p[0], p[1])),
      hs = rings
        .slice(1)
        .map((r) => r.map((p) => new THREE.Vector2(p[0], p[1]))),
      all = [ct, ...hs].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(ct, hs))
      for (const i of f) v(all[i].x, y, all[i].y, c, a, 0, 1, 0, k);
  };
  const strip = (a, b, w, c) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.01) return;
    const ux = (((b[0] - a[0]) / L) * w) / 2,
      uz = (((b[1] - a[1]) / L) * w) / 2,
      p = [
        [a[0] - ux - uz, a[1] - uz + ux],
        [b[0] + ux - uz, b[1] + uz + ux],
        [b[0] + ux + uz, b[1] + uz - ux],
        [a[0] - ux + uz, a[1] - uz - ux],
      ];
    for (const i of [0, 1, 2, 0, 2, 3])
      v(p[i][0], 0, p[i][1], c, 0, 0, 1, 0, 0);
  };
  const plots = data.areas.map((a) => {
      const r = a.rings.map(toPts);
      return { k: a.k, r, in_: on(...centroid(r[0])) };
    }),
    areas = (in_) => {
      for (const k of ["grass", "park", "wood", "pitch", "paving", "water"])
        for (const a of plots)
          if (a.k === k && a.in_ === in_)
            fill(a.r, 0, rgb((in_ ? IN : OUT)[k]));
    };
  // the ground, back to front
  areas(false);
  for (const r of campus) fill(r, 0, rgb(IN.base));
  areas(true);
  const ways = { path: [[], []], steps: [[], []], road: [[], []] };
  for (const p of data.paths) {
    const q = toPts(p.p);
    for (let i = 0; i + 1 < q.length; i++)
      ways[p.k][
        +on((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2)
      ].push([q[i], q[i + 1], p.w]);
  }
  for (const n of [0, 1])
    for (const k of ["path", "steps", "road"]) {
      const c = rgb((n ? IN : OUT)[k]);
      for (const [p, q, w] of ways[k][n]) strip(p, q, w, c);
    }
  for (const r of campus)
    r[0].forEach((p, i) =>
      strip(p, r[0][(i + 1) % r[0].length], 5, rgb(IN.line)),
    );
  const ground = P.length / 3;
  for (const b of data.buildings) {
    const rings = b.rings.map(toPts),
      [cx, cz] = centroid(rings[0]),
      in_ = on(cx, cz),
      mark = landmarks.has(b.id),
      c = rgb(mark ? IN.mark : (in_ ? IN : OUT).wall),
      k = mark ? 2 : 1,
      h = mark ? b.h : heightOf(b, area(rings[0])).h;
    const d = Math.min(
      255,
      ((Math.hypot(cx + 30, cz - 40) / 900) * 215 + hash(b.id) * 40) | 0,
    ); // they rise outwards from the middle
    for (const r of rings)
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length],
          dx = q[0] - p[0],
          dz = q[1] - p[1],
          L = Math.hypot(dx, dz) || 1,
          nx = dz / L,
          nz = -dx / L;
        for (const [s, y] of [
          [p, 0],
          [q, 0],
          [q, h],
          [p, 0],
          [q, h],
          [p, h],
        ])
          v(s[0], y, s[1], c, d, nx, 0, nz, k);
      });
    fill(rings, h, c, d, k);
  }
  return {
    pos: new Float32Array(P),
    col: new Uint8Array(C),
    nor: new Int8Array(N),
    ground,
    on,
    rim: (x, z) =>
      campus.some((r) =>
        r[0].some(
          (p, i) =>
            closest(x, z, ...p, ...r[0][(i + 1) % r[0].length])[2] < 121,
        ),
      ),
  };
}

// The view, in a worker where the browser allows it and on this page where it does not.
export function createModel(holder, calm) {
  let send = null,
    worker = null,
    view = null,
    canvas,
    queue = [];
  const size = () => {
    const w = innerWidth,
      h = innerHeight;
    return {
      w,
      h,
      dpr: Math.min(devicePixelRatio || 1, 2),
      wide: w > 720 || w > h,
    };
  };
  const fresh = () => {
    canvas?.remove();
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    holder.prepend(canvas);
  };
  const here = async () => {
    worker?.terminate();
    worker = send = null;
    fresh();
    const { createModelView } = await import("./model-view.js");
    try {
      view = createModelView(canvas, { ...size(), calm });
    } catch {
      view = null;
    }
    send = (m) => view?.message(m);
    for (const m of queue) send(m);
    queue = null;
  };
  const post = (m) => {
    if (queue) queue.push(m);
    send?.(m);
  };
  fresh();
  if (canvas.transferControlToOffscreen && window.Worker)
    try {
      worker = new Worker(new URL("./model-view.js", import.meta.url), {
        type: "module",
      });
      const off = canvas.transferControlToOffscreen();
      worker.onmessage = (e) => {
        if (e.data === "ok") queue = null;
        else here();
      };
      worker.onerror = () => {
        if (queue) here();
      };
      worker.postMessage({ canvas: off, ...size(), calm }, [off]);
      send = (m) => worker.postMessage(m);
    } catch {
      here();
    }
  else here();
  const resize = () => post({ size: size() });
  addEventListener("resize", resize);
  return {
    post,
    end() {
      removeEventListener("resize", resize);
      worker?.terminate();
      view?.message({ stop: true });
      canvas.remove();
      send = null;
      queue = null;
    },
  };
}
