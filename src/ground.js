// ground.js: land cover painted into canvases: one for the whole map, one sharp one for the campus core, and a mask
// (r = grass, g = paving, b = no trees) that the shader, the grass and the tree scatter all read.
import * as THREE from "three";
import { palette } from "./look.js";
import { toPts } from "./geom.js";

const ORDER = ["grass", "park", "wood", "pitch", "paving", "water"],
  CORE = { x0: -300, z0: -345, W: 640, D: 640 };
const COL = {
  grass: palette.grass,
  park: palette.park,
  wood: palette.wood_,
  pitch: palette.pitch,
  paving: palette.paving,
  water: "#5b6a58",
};

function painter(ctx, data, x0, z0, s, extra) {
  const X = (x) => (x - x0) * s,
    Z = (z) => (z - z0) * s;
  const trace = (r) => {
    ctx.moveTo(X(r[0][0]), Z(r[0][1]));
    for (const p of r) ctx.lineTo(X(p[0]), Z(p[1]));
    ctx.closePath();
  };
  const fill = (rings, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    rings.forEach(trace);
    ctx.fill("evenodd");
  };
  const line = (pts, w, c, dash) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(w * s, 0.6);
    ctx.setLineDash(dash ? dash.map((v) => v * s) : []);
    ctx.beginPath();
    ctx.moveTo(X(pts[0][0]), Z(pts[0][1]));
    for (const q of pts) ctx.lineTo(X(q[0]), Z(q[1]));
    ctx.stroke();
  };
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  return {
    fill,
    line,
    X,
    Z,
    areas: (k) => data.areas.filter((a) => a.k === k),
    paths: (k) => data.paths.filter((p) => p.k === k),
    extra,
  };
}
function paintAll(P, campus, flat = true) {
  for (const a of campus)
    if (a.name?.includes("California Institute"))
      P.fill(a.rings.map(toPts), palette.grass); // campus ground is lawn unless paved
  for (const k of ORDER)
    for (const a of P.areas(k)) P.fill(a.rings.map(toPts), COL[k]);
  for (const e of P.extra.filter((e) => e.under)) P.fill(e.rings, e.color);
  if (!flat) {
    for (const e of P.extra.filter((e) => !e.under)) P.fill(e.rings, e.color);
    return;
  }
  for (const p of P.paths("path")) P.line(toPts(p.p), p.w + 0.5, "#b9ab90");
  for (const p of P.paths("road"))
    P.line(
      toPts(p.p),
      p.w + (p.w > 5 ? 3.6 : 0.6),
      p.w > 5 ? palette.path : palette.curb,
    ); // kerbs and sidewalks
  for (const p of P.paths("road")) P.line(toPts(p.p), p.w, palette.road);
  for (const p of P.paths("road"))
    if (p.w >= 8) P.line(toPts(p.p), 0.18, "#d9b24a", [3, 5]);
  for (const p of P.paths("path")) P.line(toPts(p.p), p.w, palette.path);
  for (const p of P.paths("steps")) {
    P.line(toPts(p.p), p.w, palette.steps);
  }
  for (const e of P.extra.filter((e) => !e.under)) P.fill(e.rings, e.color);
}
function tex(canvas, renderer, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const canvasOf = (w, h) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });

// extra: [{ rings, color, under? }] painted by landmarks (plazas, beds): userData.paint
export function paintGround(data, field, renderer, phone, extra = []) {
  const campus = data.areas.filter((a) => a.k === "campus"),
    px = phone ? 2048 : 4096;
  const full = canvasOf(px, Math.round((px * field.D) / field.W)),
    sf = px / field.W,
    c1 = full.getContext("2d");
  c1.fillStyle = palette.ground;
  c1.fillRect(0, 0, full.width, full.height);
  paintAll(painter(c1, data, field.x0, field.z0, sf, extra), campus);
  const core = canvasOf(px, px),
    c2 = core.getContext("2d");
  c2.fillStyle = palette.ground;
  c2.fillRect(0, 0, px, px);
  paintAll(
    painter(c2, data, CORE.x0, CORE.z0, px / CORE.W, extra),
    campus,
    false,
  );
  // coverage of the paved layers (r walk, g road, b kerb or edging): the shader thresholds it, so edges stay crisp up close
  const cov = canvasOf(px, px),
    c3 = cov.getContext("2d");
  c3.fillStyle = "#000";
  c3.fillRect(0, 0, px, px);
  c3.globalCompositeOperation = "lighter";
  const Q = painter(c3, data, CORE.x0, CORE.z0, px / CORE.W, []);
  for (const p of data.paths) {
    const l = toPts(p.p);
    if (p.k === "road") {
      Q.line(l, p.w, "#0f0");
      if (p.w > 5) {
        Q.line(l, p.w + 3.6, "#f00");
        Q.line(l, p.w + 0.36, "#00f");
      } else Q.line(l, p.w + 0.3, "#00f");
    } else {
      Q.line(l, p.w, "#f00");
      Q.line(l, p.w + 0.26, "#00f");
    }
  }
  c3.globalCompositeOperation = "source-over";
  const soft = canvasOf(px, px),
    c4 = soft.getContext("2d");
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [0, 0],
    [1.6, 0],
    [-1.6, 0],
    [0, 1.6],
    [0, -1.6],
  ].forEach(([a, b], i) => {
    c4.globalAlpha = 1 / (i + 1);
    c4.drawImage(cov, a, b);
  });
  c3.drawImage(soft, 0, 0); // a soft ramp thresholds to a smooth line, not stairs
  for (const e of extra)
    if (!e.under)
      painter(c3, data, CORE.x0, CORE.z0, px / CORE.W, []).fill(
        e.rings,
        "#000",
      );

  // mask at ~1.4 px per metre
  const ms = 1.4,
    mw = Math.round(field.W * ms),
    mh = Math.round(field.D * ms),
    mk = canvasOf(mw, mh),
    mc = mk.getContext("2d", { willReadFrequently: true });
  mc.fillStyle = "#300";
  mc.fillRect(0, 0, mw, mh);
  const M = painter(mc, data, field.x0, field.z0, ms, extra);
  for (const a of campus) M.fill(a.rings.map(toPts), "#f00");
  for (const [k, c] of [
    ["grass", "#f00"],
    ["park", "#f00"],
    ["wood", "#b00"],
    ["pitch", "#e0f"],
    ["paving", "#00f"],
    ["water", "#00f"],
  ])
    for (const a of M.areas(k)) M.fill(a.rings.map(toPts), c);
  for (const e of extra.filter((e) => e.under))
    M.fill(e.rings, e.mask || "#0ff");
  for (const p of data.paths)
    M.line(
      toPts(p.p),
      p.w + (p.k === "road" ? (p.w > 5 ? 4 : 1) : 0.4),
      p.k === "road" ? "#00f" : "#0ff",
    );
  for (const p of data.paths)
    if (p.k === "road" && p.w <= 5) M.line(toPts(p.p), p.w, "#04f");
  for (const e of extra.filter((e) => !e.under))
    M.fill(e.rings, e.mask || "#0ff");
  for (const b of data.buildings) M.fill(b.rings.map(toPts), "#00f");
  const d = mc.getImageData(0, 0, mw, mh).data;
  const at = (x, z, ch) => {
    const i = Math.floor((x - field.x0) * ms),
      j = Math.floor((z - field.z0) * ms);
    return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : d[(j * mw + i) * 4 + ch];
  };
  return {
    texture: tex(full, renderer),
    core: {
      ...CORE,
      texture: tex(core, renderer),
      cover: tex(cov, renderer, false),
    },
    canvas: full,
    mask: { texture: tex(mk, renderer, false) },
    grassAt: (x, z) => at(x, z, 0) / 255,
    blocked: (x, z) => at(x, z, 2) > 100 || at(x, z, 1) > 100,
  };
}
