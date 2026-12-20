// places.js: everything with a name that you can search for on the map, and where to stand when you get there.
import { toPts, inside, centroid, closest, area } from "./geom.js";

// The main landmarks: bold with an orange dot on the map, and named across the screen as you come near.
export const MAIN = new Set([
  "Beckman Auditorium",
  "Red Door Cafe",
  "Caltech Hall",
  "Sherman Fairchild Library",
  "Beckman Institute",
  "Throop Memorial Garden",
  "The Athenaeum",
  "Browne Dining Hall",
]);
// Landmarks left off the map until you zoom in a little.
export const LATER = new Set([
  "Fleming Cannon",
  "Norman Bridge Laboratory of Physics",
  "Ronald and Maxine Linde Hall of Mathematics and Physics",
  "The Mabel and Arnold Beckman Laboratories of Behavioral Biology",
  "Ramo Auditorium",
]);
// These are named across the screen too, but look like any other place on the map.
export const HOMES = new Set([
  "Bechtel Residence",
  "Avery House",
  "Page House",
  "Lloyd House",
  "Venerable House",
  "Fleming Hovse",
  "Ricketts Hovse",
  "Dabney Hovse",
  "Blacker Hovse",
]);

const ALSO = {
  "Caltech Hall": "millikan library",
  "Turtle Pond": "turtles",
  "Throop Memorial Garden": "turtle pond turtles",
  "Red Door Cafe": "coffee",
  "Sherman Fairchild Library": "sfl",
  "Annenberg Center": "cs cms computer science",
  "Beckman Mall": "court of man",
  "Venerable House": "ruddock north houses",
  "Page House": "north houses",
  "Lloyd House": "north houses",
  "Fleming Hovse": "south houses hovses",
  "Ricketts Hovse": "south houses hovses skurve",
  "Dabney Hovse": "south houses hovses darb",
  "Blacker Hovse": "south houses hovses mole",
  "Resnick Sustainability Institute": "center rsi",
  "Moore Laboratory": "radio telescope dish electrical engineering",
  "Ramo Auditorium": "baxter lecture hall humanities",
  "Chen Neuroscience Building": "tianqiao chrissy research institute",
  "The Mabel and Arnold Beckman Laboratories of Behavioral Biology":
    "beckman labs bbb",
  "Cahill Center for Astronomy and Astrophysics": "astro",
  "Broad Center for the Biological Sciences": "biology",
  "Browne Dining Hall": "chandler lee convenience store c-store food cafeteria",
  "Parsons-Gates Hall of Administration": "president office chemistry",
  "Dabney Hall": "humanities lounge garden of the associates",
  "Norman Bridge Laboratory of Physics": "east west annex",
  "Ronald and Maxine Linde Hall of Mathematics and Physics":
    "sloan math high voltage",
  "Braun Athletic Center": "gym pool sports",
  "Brown Gym": "basketball sports",
  "North Field": "soccer baseball sports",
  Track: "south field running sports",
};
const words = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
const same = (s) =>
    words(s)
      .filter((w) => w !== "the" && w !== "sherman")
      .join(" "),
  SHORT = {
    blvd: "boulevard",
    rd: "road",
    pkwy: "parkway",
    lab: "laborator",
    labs: "laborator",
  };

// spots: [[name, spot or building id, its middle?]] first; then buildings, areas and streets from the map data.
export function listPlaces({ data, records, spots, isFree, lim }) {
  const out = [],
    have = new Map(),
    ok = (x, z) => Math.abs(x) < lim && Math.abs(z) < lim;
  const add = (name, o) => {
    const k = same(name);
    if (!k || have.has(k)) return;
    const w = words(name),
      p = {
        name,
        w: [...w, ...words(ALSO[name] || "")],
        first: w.join(" "),
        initials: w.map((v) => v[0]).join(""),
        ...o,
      };
    have.set(k, p);
    out.push(p);
  };
  const walks = data.paths.map((p) => ({
      p: toPts(p.p),
      foot: p.k !== "road",
    })),
    face = (x, z, cx, cz) => ({ x, z, yaw: Math.atan2(x - cx, z - cz) });
  const edge = (rings, x, z) => {
    let d = 1e9;
    for (const r of rings)
      for (let i = 0; i < r.length; i++)
        d = Math.min(d, closest(x, z, ...r[i], ...r[(i + 1) % r.length])[2]);
    return Math.sqrt(d);
  };
  // Beside a footprint, looking at it: on a path a few metres off the wall, or failing that on open ground by the wall,
  // and somewhere that no other named building is closer.
  const beside = (rings, cx, cz) => () => {
    const X = rings[0].map((p) => p[0]),
      Z = rings[0].map((p) => p[1]),
      b = [
        Math.min(...X) - 22,
        Math.min(...Z) - 22,
        Math.max(...X) + 22,
        Math.max(...Z) + 22,
      ];
    let best = null,
      bs = 1e9;
    const others = records.filter(
      (o) =>
        o.name &&
        o.rings !== rings &&
        o.box[0] < b[2] &&
        o.box[2] > b[0] &&
        o.box[1] < b[3] &&
        o.box[3] > b[1],
    );
    const test = (x, z, cost) => {
      if (
        cost >= bs ||
        x < b[0] ||
        x > b[2] ||
        z < b[1] ||
        z > b[3] ||
        !ok(x, z) ||
        inside(rings, x, z)
      )
        return;
      const d = edge(rings, x, z);
      let s = cost + Math.abs(d - 5);
      if (s >= bs || !isFree(x, z)) return;
      if (others.some((o) => edge(o.rings, x, z) < d + 1)) s += 14;
      if (s < bs) {
        bs = s;
        best = [x, z];
      }
    };
    const along = (p, step, f) => {
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, c] = [p[i], p[i + 1]],
          L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
          n = Math.max(1, Math.ceil(L / step));
        for (let k = 0; k <= n; k++)
          f(
            a[0] + ((c[0] - a[0]) * k) / n,
            a[1] + ((c[1] - a[1]) * k) / n,
            (c[1] - a[1]) / L,
            (a[0] - c[0]) / L,
          );
      }
    };
    for (const w of walks) along(w.p, 2, (x, z) => test(x, z, w.foot ? 0 : 4));
    along([...rings[0], rings[0][0]], 3, (x, z, nx, nz) => {
      for (const o of [5, 3]) {
        test(x + nx * o, z + nz * o, 8);
        test(x - nx * o, z - nz * o, 8);
      }
    });
    return best ? face(...best, cx, cz) : { x: cx, z: cz };
  };
  for (const [name, s, at = s] of spots) {
    const b = typeof s === "string" && records.find((r) => r.id === s);
    add(name, {
      x: at.x,
      z: at.z,
      top: true,
      ...(b ? { go: beside(b.rings, b.cx, b.cz) } : { spot: s }),
    });
  }
  for (const b of records)
    if (b.name && ok(b.cx, b.cz))
      add(b.name, {
        x: b.cx,
        z: b.cz,
        size: Math.abs(area(b.rings[0])),
        go: beside(b.rings, b.cx, b.cz),
      });
  for (const a of data.areas) {
    if (!a.name || a.k === "campus") continue;
    const rings = a.rings.map(toPts),
      [cx, cz] = centroid(rings[0]);
    if (a.k === "water") {
      if (ok(cx, cz)) add(a.name, { x: cx, z: cz, go: beside(rings, cx, cz) });
      continue;
    }
    let q = null,
      bd = 1e9;
    const X = rings[0].map((p) => p[0]),
      Z = rings[0].map((p) => p[1]),
      x0 = Math.max(-lim, Math.min(...X)),
      x1 = Math.min(lim, Math.max(...X)),
      z0 = Math.max(-lim, Math.min(...Z)),
      z1 = Math.min(lim, Math.max(...Z)); // the open point nearest its middle
    for (let i = 0; i <= 30; i++)
      for (let j = 0; j <= 30; j++) {
        const x = x0 + ((x1 - x0) * i) / 30,
          z = z0 + ((z1 - z0) * j) / 30,
          d = Math.hypot(x - cx, z - cz);
        if (d < bd && ok(x, z) && inside(rings, x, z) && isFree(x, z)) {
          bd = d;
          q = { x, z };
        }
      }
    if (q) add(a.name, { ...q, go: () => q });
  }
  const ways = new Map();
  for (const w of data.named) {
    const p = toPts(w.p);
    for (let i = 0; i + 1 < p.length; i++) {
      const c = closest(0, 0, ...p[i], ...p[i + 1]);
      if (ok(c[0], c[1]) && !(ways.get(w.name)?.[2] <= c[2]))
        ways.set(w.name, [
          ...c.slice(0, 3),
          Math.atan((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1e-6)),
        ]);
    }
  } // streets: the point nearest the middle of campus, and which way they run there
  for (const [n, [x, z, , turn]] of ways)
    add(n, { x, z, turn, go: () => ({ x, z }) });
  return out;
}

function typo(a, w, max) {
  // is `a` within `max` edits of the start of `w`?
  let row = Array.from({ length: w.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= w.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] !== w[j - 1]),
      );
    row = next;
  }
  return Math.min(...row) <= max;
}
export function searchPlaces(list, text) {
  const q = words(text);
  if (!q.length) return list.filter((p) => p.top);
  const all = q.join(" "),
    one = q.join("");
  const rank = (hit) =>
    list
      .map((p) => [p, hit(p)])
      .filter((v) => v[1] > 0)
      .sort(
        (a, b) =>
          b[1] - a[1] ||
          a[0].name.length - b[0].name.length ||
          a[0].name.localeCompare(b[0].name),
      )
      .map((v) => v[0]);
  const begins = (p) =>
      q.every((t) =>
        p.w.some(
          (w) => w.startsWith(t) || (SHORT[t] && w.startsWith(SHORT[t])),
        ),
      ),
    score = (p) =>
      (p.first === all ? 8 : 0) +
      (p.first.startsWith(all) ? 4 : 0) +
      (p.top ? 5 : 0);
  const a = rank((p) =>
    begins(p)
      ? 1 + score(p)
      : one.length > 1 && p.initials.startsWith(one)
        ? 1
        : 0,
  );
  if (a.length) return a;
  return rank((p) =>
    q.every(
      (t) =>
        t.length > 3 &&
        p.w.some((w) => w.includes(t) || typo(t, w, t.length > 6 ? 2 : 1)),
    )
      ? 1 + (p.top ? 1 : 0)
      : 0,
  );
}
