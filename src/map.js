// map.js: the campus drawn flat, for the minimap and for the big map you can zoom, drag and tap.
// Everything is drawn from the shapes, not from the painted ground, so it stays sharp however close you go.
import { palette } from "./look.js";
import { toPts } from "./geom.js";
import { MAIN, LATER } from "./places.js";

const GREEN = "#D3DCA8",
  LAND = "#e6e3d1",
  PATH = "#f8f2e3",
  EDGE = "#cbc4ae",
  ROAD = "#b4b1a9",
  PAVING = "#d9d4c8",
  WATER = "#9cc3c4";
const AREA = {
  grass: GREEN,
  park: GREEN,
  wood: GREEN,
  pitch: GREEN,
  paving: PAVING,
  water: WATER,
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const soften = (h) => {
  if (!/^#\w{6}$/.test(h)) return h;
  const [r, g, b] = rgb(h);
  return g > r && g > b
    ? GREEN
    : `rgb(${[r, g, b].map((v, i) => Math.round(v * 0.62 + [255, 240, 214][i] * 0.38))})`;
}; // what the landmarks paint on the ground, in the map's lighter key

// paint(ctx, x0, z0, s, w, h): the land from world point (x0, z0), s pixels to the metre, on a w by h canvas.
export function mapPainter(world, data) {
  const trace = (p, rings) => {
    for (const r of rings) {
      r.forEach((q, i) => p[i ? "lineTo" : "moveTo"](q[0], q[1]));
      p.closePath();
    }
    return p;
  };
  const layers = [],
    fill = (rings, c) => layers.push({ p: trace(new Path2D(), rings), c });
  const lines = (kind, grow, c) => {
    const by = new Map();
    for (const q of data.paths)
      if (q.k === kind) {
        const w = q.w + grow(q.w);
        if (!by.has(w)) by.set(w, new Path2D());
        const p = by.get(w);
        toPts(q.p).forEach((v, i) => p[i ? "lineTo" : "moveTo"](v[0], v[1]));
      }
    for (const [w, p] of by) layers.push({ p, c, w });
  };
  for (const a of data.areas)
    if (a.k === "campus") fill(a.rings.map(toPts), GREEN);
  for (const k of Object.keys(AREA))
    for (const a of data.areas)
      if (a.k === k) fill(a.rings.map(toPts), AREA[k]);
  const extra = world.land.paint;
  for (const e of extra) if (e.under) fill(e.rings, soften(e.color));
  lines("path", () => 0.7, EDGE);
  lines("road", (w) => (w > 5 ? 3.6 : 0.8), EDGE);
  lines("road", () => 0, ROAD);
  lines("path", () => 0, PATH);
  lines("steps", () => 0, PAVING);
  for (const e of extra) if (!e.under) fill(e.rings, soften(e.color));
  const houses = world.buildings.records.map((b) => ({
    p: trace(new Path2D(), b.plan || b.rings),
    box: b.box,
    c: b.name ? "#ecd3a4" : "#e2d2b2",
  }));
  const leaves = new Path2D();
  for (const t of world.trees.pts) {
    leaves.moveTo(t.x + 1.7, t.z);
    leaves.arc(t.x, t.z, 1.7, 0, 7);
  }
  return (x, x0, z0, s, w, h) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = LAND;
    x.fillRect(0, 0, w, h);
    x.setTransform(s, 0, 0, s, -x0 * s, -z0 * s);
    x.lineJoin = x.lineCap = "round";
    for (const l of layers)
      if (l.w) {
        x.strokeStyle = l.c;
        x.lineWidth = l.w;
        x.stroke(l.p);
      } else {
        x.fillStyle = l.c;
        x.fill(l.p, "evenodd");
      }
    x.strokeStyle = "rgba(58,42,30,.5)";
    x.lineWidth = Math.min(0.5, 2.4 / s);
    const x1 = x0 + w / s,
      z1 = z0 + h / s;
    for (const b of houses)
      if (b.box[0] < x1 && b.box[2] > x0 && b.box[1] < z1 && b.box[3] > z0) {
        x.fillStyle = b.c;
        x.fill(b.p, "evenodd");
        x.stroke(b.p);
      }
    x.fillStyle = "rgba(128,152,74,.42)";
    x.fill(leaves);
  };
}

// ---- the names. Each zoom level is laid out once: every name just below its dot, on one, two or three lines, as near to
// centred as there is room. Main landmarks come first, then the other landmarks, then (zoomed in) everything else that fits.
const STEP = 1.2,
  MORE = 2,
  CLOSEST = 5; // zoom between levels; the level where the rest begin to appear; CSS pixels per metre, zoomed right in
const hit = (p, q) =>
  Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) *
  Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
const over = (a, b) => {
  let n = 0;
  for (const p of a) for (const q of b) n += hit(p, q);
  return n;
};

function layOut(x, all, { S, X0, Z0, MW, big, dot, level }) {
  const font = (o) =>
      (x.font = `${o.tier ? 400 : 700} ${o.size}px Inter, sans-serif`),
    width = (t) => x.measureText(t).width;
  const split = (t, n) => {
    const w = t.split(" "),
      wide = (r) => Math.max(...r.map(width));
    if (n === 1) return [[t]];
    return w
      .slice(n - 1)
      .flatMap((_, i) =>
        split(w.slice(i + 1).join(" "), n - 1).map((r) => [
          w.slice(0, i + 1).join(" "),
          ...r,
        ]),
      )
      .sort((a, b) => wide(a) - wide(b));
  }; // every way to set a name on n lines, the narrowest first
  const at = all
    .filter((o) => level >= (o.tier < 2 ? o.from : MORE))
    .map((o) => {
      const r = (o.tier ? 0.61 : 1) * dot,
        px = (o.x - X0) * S,
        py = (o.z - Z0) * S;
      return {
        ...o,
        r,
        px,
        py,
        size: o.tier ? big * 0.79 : big,
        dot: [px - r, py - r, px + r, py + r],
        put: null,
      };
    });
  for (const o of at) {
    font(o);
    const e = o.size,
      few = o.tier > 1;
    if (o.turn !== undefined) {
      const w = width(o.n) / 2 + e * 0.5,
        h = e * 0.75,
        c = Math.abs(Math.cos(o.turn)),
        s = Math.abs(Math.sin(o.turn)),
        a = w * c + h * s,
        b = w * s + h * c;
      o.ways = [
        {
          rows: [o.n],
          u: o.px,
          top: o.py,
          box: [[o.px - a, o.py - b, o.px + a, o.py + b]],
          cost: 0,
        },
      ];
      continue;
    } // a street, lettered along itself
    const long = few && o.n.length > 18 ? 0.4 : 0,
      rows = [
        [o.n, 1, long],
        [o.n, 2, 0.15],
        [o.n, 3, 0.5],
      ].flatMap(([t, n, k]) =>
        split(t, n)
          .slice(0, few ? 1 : 9)
          .map((r, i) => [r, k + i * 0.1]),
      ),
      pad = few ? 0.3 : o.tier ? 0.12 : 0.22;
    o.ways = rows.flatMap(([r, k]) =>
      (o.tier ? [0, 1] : [0]).flatMap((up) =>
        (few
          ? [0, -0.4, 0.4, -1, 1]
          : [0, -0.2, 0.2, -0.4, 0.4, -0.8, 0.8, -1.3, 1.3, -2, 2]
        ).map((s) => {
          const half = r.map((v) => width(v) / 2 + e * pad),
            w = Math.max(...half),
            h = r.length * e * 1.1,
            u = Math.min(MW * S - w, Math.max(w, o.px + s * e)),
            top = up ? o.py - o.r - e * 0.15 - h : o.py + o.r + e * 0.15;
          return {
            rows: r,
            u,
            top,
            box: half.map((w, i) => [
              u - w,
              top + i * e * 1.1,
              u + w,
              top + (i + 1) * e * 1.1,
            ]),
            cost: k + (Math.abs(u - o.px) / e) * 1.6 + up * 0.8,
          };
        }),
      ),
    ); // boxes line by line, so a short second line leaves room beside it
  }
  for (const o of at) {
    const b = o.ways.flatMap((w) => w.box),
      m = (i, f) => f(o.dot[i], ...b.map((v) => v[i]));
    o.reach = [m(0, Math.min), m(1, Math.min), m(2, Math.max), m(3, Math.max)];
  }
  const first = at.filter((o) => o.tier < 2);
  for (const o of at)
    o.near = (o.tier < 2 ? first : at).filter(
      (q) => q !== o && hit(o.reach, q.reach) > 0,
    );
  const clash = (o, w) => {
    let n = 0;
    for (const q of o.near)
      if (!q.gone)
        n +=
          (q.turn === undefined ? over(w.box, [q.dot]) : 0) +
          (q.put ? over(w.box, q.put.box) : 0);
    return n;
  };
  for (const tier of [0, 1]) {
    const set = at.filter((o) => o.tier === tier),
      price = (o, w) => w.cost + (clash(o, w) / o.size ** 2) * (tier ? 40 : 12);
    let best = null,
      low = 1e9;
    for (const n of [1, 2, 3]) {
      // starting from one, two or three lines each, every name in turn takes the best place the others leave, until none moves; keep the best of the three
      for (const o of set)
        o.put =
          o.ways.findLast((w) => w.rows.length <= n && w.cost < 0.6) ||
          o.ways[0];
      for (let k = 0, moved = true; k < 12 && moved; k++) {
        moved = false;
        for (const o of set) {
          let b = o.put,
            c = price(o, b);
          for (const w of o.ways) {
            if (w.cost >= c) continue;
            const v = price(o, w);
            if (v < c) {
              b = w;
              c = v;
            }
          }
          if (b !== o.put) {
            o.put = b;
            moved = true;
          }
        }
      }
      const sum = set.reduce((v, o) => v + price(o, o.put), 0);
      if (sum < low) {
        low = sum;
        best = set.map((o) => o.put);
      }
    }
    set.forEach((o, i) => (o.put = best[i]));
    if (tier) {
      for (const o of set)
        if (o.gone || clash(o, o.put) > o.size ** 2 * 0.06) o.put = null;
    } else
      for (const o of at)
        if (o.tier === 1)
          o.gone = set.some((q) => over(q.put.box, [o.dot]) > o.r ** 2 * 2); // a small dot mostly under a main name would only smudge the letters
  }
  const shown = first.filter((o) => !o.gone);
  for (const o of at) if (o.tier > 1) o.gone = true;
  for (const o of at) {
    if (o.tier < 2) continue;
    const gap = o.r * 1.5,
      d = o.dot,
      room = [d[0] - gap, d[1] - gap, d[2] + gap, d[3] + gap]; // the rest, the biggest first: only with a clear place for both dot and name
    if (
      o.turn === undefined &&
      o.near.some(
        (q) =>
          !q.gone &&
          (hit(room, q.dot) > 0 || (q.put && over(q.put.box, [d]) > 0)),
      )
    )
      continue;
    const w = o.ways
      .filter((w) => clash(o, w) === 0)
      .sort((a, b) => a.cost - b.cost)[0];
    if (w) {
      o.put = w;
      o.gone = false;
      shown.push(o);
    }
  }
  return shown
    .map((o) => ({
      x: o.x,
      z: o.z,
      n: o.n,
      tier: o.tier,
      turn: o.turn,
      r: o.r,
      size: o.size,
      rows: o.put?.rows,
      du: o.put ? o.put.u - o.px : 0,
      dv: o.put ? o.put.top - o.py : 0,
    }))
    .reverse(); // the main ones last, on top
}

// ---- the big map. spots: [name, where you arrive, its middle?, short label?]; places: everything with a name.
// ext: [x0, z0, width, depth] of the land you can look round; bar: CSS pixels at the top that the bar covers.
export function createMap(
  c,
  {
    paint,
    spots,
    places,
    me,
    ext: [X0, Z0, MW, MH],
    bar,
    small,
    onTap,
    onView,
  },
) {
  const x = c.getContext("2d"),
    known = new Set(spots.map((p) => p[0]));
  let cache = [],
    D = 1,
    W = 0,
    H = 0,
    base = 1,
    s = 0,
    vx = 0,
    vz = 0,
    raf = 0,
    glide = null;
  const pts = new Map(); // fingers down
  const all = spots
      .map(([n, q, m = q, short]) => ({
        n: short || n,
        tier: MAIN.has(n) ? 0 : 1,
        from: LATER.has(n) ? 1 : 0,
        x: m.x,
        z: m.z,
      }))
      .sort((a, b) => a.tier - b.tier),
    marks = all.slice();
  const rest = places.filter(
      (p) =>
        !known.has(p.name) &&
        p.x > X0 &&
        p.z > Z0 &&
        p.x < X0 + MW &&
        p.z < Z0 + MH &&
        !marks.some((m) => Math.hypot(m.x - p.x, m.z - p.z) < 8),
    ),
    worth = (p) =>
      p.turn !== undefined
        ? -1
        : (p.size || 60) * (/parking|\blot\b/i.test(p.name) ? 0.05 : 1);
  for (const p of rest.sort((a, b) => worth(b) - worth(a)))
    all.push({
      n: p.name,
      tier: 2,
      x: p.x,
      z: p.z,
      ...(p.turn !== undefined ? { turn: p.turn } : {}),
    });

  const hold = () => {
    const top = bar * D;
    s = Math.min(Math.max(s, base), CLOSEST * D);
    const w = W / s,
      h = (H - top) / s;
    vx = w >= MW ? X0 - (w - MW) / 2 : Math.min(X0 + MW - w, Math.max(X0, vx));
    vz = Math.min(Z0 + MH - h, Math.max(Z0, vz + top / s)) - top / s;
  };
  const level = () =>
    Math.max(0, Math.floor(Math.log(s / base) / Math.log(STEP) + 0.01));
  const names = (L) =>
    (cache[L] ||= (() => {
      const grow = 1 + 0.22 * Math.min(1, L / 7);
      return layOut(x, all, {
        S: base * STEP ** L,
        X0,
        Z0,
        MW,
        level: L,
        big: (small ? 10 : Math.max(11.5, Math.min(14, W / D / 48))) * D * grow,
        dot: 4.6 * (small ? 0.85 : 1) * D * grow,
      });
    })()); // names grow a little as you come close
  // The land under the names is painted a little wider than the view and slid or stretched while you move, then painted sharp again once you stop.
  const sheet = document.createElement("canvas"),
    sx = sheet.getContext("2d");
  let land = null,
    calm = 0,
    still = 0;
  const ground = () => {
    const busy = pts.size > 0 || !!glide || performance.now() < calm,
      k0 = land ? s / land.s : 0,
      covers =
        land &&
        land.x <= vx &&
        land.z <= vz &&
        land.x + sheet.width / land.s >= vx + W / s &&
        land.z + sheet.height / land.s >= vz + H / s;
    if (!covers || (busy ? k0 < 0.6 || k0 > 1.8 : Math.abs(k0 - 1) > 1e-6)) {
      const mx = Math.round(W * 0.2),
        mz = Math.round(H * 0.2),
        w = W + 2 * mx,
        h = H + 2 * mz;
      if (sheet.width !== w || sheet.height !== h) {
        sheet.width = w;
        sheet.height = h;
      }
      land = { x: vx - mx / s, z: vz - mz / s, s };
      paint(sx, land.x, land.z, s, w, h);
    }
    const k = s / land.s,
      sharp = Math.abs(k - 1) < 1e-6,
      r = sharp ? Math.round : (v) => v;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(
      sheet,
      r((land.x - vx) * s),
      r((land.z - vz) * s),
      sheet.width * k,
      sheet.height * k,
    );
    if (!sharp) {
      clearTimeout(still);
      still = setTimeout(ask, 160);
    }
  };
  const draw = () => {
    raf = 0;
    if (glide) {
      const t = Math.min(1, (performance.now() - glide.t) / 240),
        k = 1 - (1 - t) ** 3;
      zoomAt((glide.from * (glide.to / glide.from) ** k) / s, ...glide.at);
      if (t < 1) ask();
      else glide = null;
    }
    ground();
    x.textAlign = "center";
    x.lineJoin = "round";
    const list = names(level());
    for (const o of list) {
      if (!o.rows) continue;
      const px = (o.x - vx) * s + o.du,
        py = (o.z - vz) * s;
      if (px < -W * 0.3 || px > W * 1.3 || py < -H * 0.2 || py > H * 1.2)
        continue;
      x.font = `${o.tier ? 400 : 700} ${o.size}px Inter, sans-serif`;
      x.strokeStyle = palette.paper;
      x.lineWidth = o.size * 0.28;
      x.fillStyle = palette.ink;
      if (o.turn !== undefined) {
        x.save();
        x.translate(px, py);
        x.rotate(o.turn);
        x.globalAlpha = 0.78;
        x.strokeText(o.n, 0, o.size * 0.35);
        x.fillText(o.n, 0, o.size * 0.35);
        x.restore();
        continue;
      }
      o.rows.forEach((t, i) => {
        const v = py + o.dv + o.size * (0.9 + i * 1.1);
        x.strokeText(t, px, v);
        x.fillText(t, px, v);
      });
    }
    for (const o of list) {
      if (o.turn !== undefined) continue;
      const px = (o.x - vx) * s,
        py = (o.z - vz) * s;
      for (const [r, f] of [
        [o.r + 0.9 * D, "#fff"],
        [o.r, o.tier ? palette.wood : palette.orange],
      ]) {
        x.beginPath();
        x.arc(px, py, r, 0, 7);
        x.fillStyle = f;
        x.fill();
      }
    } // each dot with a hairline of white round it
    x.translate((me.x - vx) * s, (me.z - vz) * s);
    x.rotate(-me.yaw);
    x.scale(D * 0.5, D * 0.5);
    x.beginPath();
    x.moveTo(0, -20);
    x.lineTo(14, 16);
    x.lineTo(0, 8);
    x.lineTo(-14, 16);
    x.closePath();
    x.fillStyle = palette.orange;
    x.strokeStyle = palette.paper;
    x.lineWidth = 8;
    x.stroke();
    x.fill();
    x.setTransform(1, 0, 0, 1, 0, 0);
    onView?.();
  };
  const ask = () => (raf ||= requestAnimationFrame(draw));
  const zoomAt = (k, px, py) => {
    const wx = vx + px / s,
      wz = vz + py / s;
    s = Math.min(Math.max(s * k, base), CLOSEST * D);
    vx = wx - px / s;
    vz = wz - py / s;
    hold();
  };

  // ---- wheel and trackpad, one finger to drag, two to pinch; a tap is a tap only if nothing moved
  const at = (e) => {
      const r = c.getBoundingClientRect();
      return [
        ((e.clientX - r.left) * W) / r.width,
        ((e.clientY - r.top) * H) / r.height,
      ];
    },
    span = () => {
      const [a, b] = [...pts.values()].map((v) => v.p);
      return [
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
      ];
    };
  let moved = false,
    pinch = 1;
  c.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      glide = null;
      calm = performance.now() + 140;
      zoomAt(
        Math.exp(
          -Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 24 : 1))) *
            (e.ctrlKey ? 0.011 : 0.0024),
        ),
        ...at(e),
      );
      ask();
    },
    { passive: false },
  );
  c.addEventListener("gesturestart", (e) => {
    e.preventDefault();
    pinch = 1;
  });
  c.addEventListener("gesturechange", (e) => {
    e.preventDefault();
    if (pts.size) return;
    calm = performance.now() + 140;
    zoomAt(e.scale / pinch, ...at(e));
    pinch = e.scale;
    ask();
  }); // a trackpad pinch in Safari
  c.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    try {
      c.setPointerCapture(e.pointerId);
    } catch {}
    glide = null;
    const p = at(e);
    pts.set(e.pointerId, { p, from: p });
    moved = pts.size > 1;
  });
  c.addEventListener("pointermove", (e) => {
    const q = pts.get(e.pointerId);
    if (!q) return;
    const p = at(e);
    if (pts.size === 1) {
      if (
        !moved &&
        Math.hypot(p[0] - q.from[0], p[1] - q.from[1]) <
          (e.pointerType === "mouse" ? 4 : 9) * D
      )
        return;
      moved = true;
      c.classList.add("drag");
      vx -= (p[0] - q.p[0]) / s;
      vz -= (p[1] - q.p[1]) / s;
      q.p = p;
      hold();
    } else {
      const a = span();
      q.p = p;
      const b = span();
      vx -= (b[0] - a[0]) / s;
      vz -= (b[1] - a[1]) / s;
      zoomAt(b[2] / a[2], b[0], b[1]);
    }
    ask();
  });
  for (const n of ["pointerup", "pointercancel"])
    c.addEventListener(n, (e) => {
      pts.delete(e.pointerId);
      if (!pts.size) c.classList.remove("drag");
      ask();
    });
  c.addEventListener("click", (e) => {
    if (moved) {
      moved = false;
      return;
    }
    const [px, py] = at(e);
    onTap({ x: vx + px / s, z: vz + py / s });
  });

  return {
    fit(w, h, k, d) {
      const r = s / base || 1;
      D = d;
      W = c.width = Math.round(w * D);
      H = c.height = Math.round(h * D);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      cache = [];
      land = null;
      base = k * D;
      if (s) s = base * r;
      else {
        s = base;
        vx = me.x - W / s / 2;
        vz = me.z - (H + bar * D) / s / 2;
      }
      hold();
      draw();
    }, // k: CSS pixels per metre, zoomed right out
    zoom(k) {
      const to = Math.min(CLOSEST * D, Math.max(base, (glide?.to || s) * k));
      glide = {
        t: performance.now(),
        from: s,
        to,
        at: [W / 2, (H + bar * D) / 2],
      };
      ask();
    },
    get far() {
      return s <= base * 1.001;
    },
    get near() {
      return s >= CLOSEST * D * 0.999;
    },
    spot: (p) => ({
      x: ((p.x - vx) * s) / D,
      y: ((p.z - vz) * s) / D,
      on: p.x >= X0 && p.z >= Z0 && p.x <= X0 + MW && p.z <= Z0 + MH,
    }), // where a place is on the sheet
    show(p) {
      const px = (p.x - vx) * s,
        py = (p.z - vz) * s,
        e = 30 * D;
      if (px > e && px < W - e && py > bar * D + e && py < H - e) return;
      vx = p.x - W / s / 2;
      vz = p.z - (H + bar * D) / s / 2;
      hold();
      ask();
    },
    stop() {
      cancelAnimationFrame(raf);
      clearTimeout(still);
    },
  };
}
