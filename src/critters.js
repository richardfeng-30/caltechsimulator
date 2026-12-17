// critters.js: turtles in the Throop pond, squirrels in the trees, Pasadena's wild parrots, and students out for a walk.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { paint, solidMaterial, casts } from "./look.js";
import { toPts, inside, rng, closest } from "./geom.js";
import { createCharacter, LOOKS } from "./character.js";
import { stir } from "./water.js";

const sp = (r, x, y, z, a, b, c, n = 12) =>
    new THREE.SphereGeometry(r, n, Math.max(6, (n * 0.7) | 0))
      .scale(a, b, c)
      .translate(x, y, z),
  M = (list) => casts(new THREE.Mesh(mergeGeometries(list), solidMaterial()));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createTurtles(scene, land, fx, audio) {
  const rocks = land.spots.turtleRocks || [],
    ponds = land.spots.pondRings || [],
    list = [],
    food = [];
  if (!ponds.length)
    return {
      list,
      update() {},
      feed() {
        return 0;
      },
      nearest: () => null,
    };
  const big = ponds.slice().sort((a, b) => b.ring.length - a.ring.length)[0],
    dist = (p, x, z) => {
      let d = 1e9;
      p.ring.forEach((a, i) => {
        const b = p.ring[(i + 1) % p.ring.length];
        d = Math.min(d, closest(x, z, ...a, ...b)[2]);
      });
      return Math.sqrt(d);
    };
  const spot = (p) => {
    for (let k = 0; k < 200; k++) {
      const xs = p.ring.map((q) => q[0]),
        zs = p.ring.map((q) => q[1]),
        x =
          Math.min(...xs) + Math.random() * (Math.max(...xs) - Math.min(...xs)),
        z =
          Math.min(...zs) + Math.random() * (Math.max(...zs) - Math.min(...zs));
      if (
        inside([p.ring], x, z) &&
        dist(p, x, z) > 0.55 &&
        !rocks.some((r) => Math.hypot(r.x - x, r.z - z) < (r.r || 0.4) + 0.25)
      )
        return [x, z];
    }
    const c = p.ring.reduce(
      (s, q) => [s[0] + q[0] / p.ring.length, s[1] + q[1] / p.ring.length],
      [0, 0],
    );
    return c;
  };
  const make = (k) => {
    const g = new THREE.Group(),
      sh = ["#5d6b34", "#6b5a33", "#4f6238"][k % 3],
      sk = "#7f8f4e",
      p = [
        paint(sp(0.2, 0, 0.1, 0, 1, 0.62, 1.22, 16), sh),
        paint(sp(0.205, 0, 0.075, 0, 1.06, 0.3, 1.28, 16), "#c9b063"),
      ];
    for (let i = 0; i < 7; i++) {
      const a = i * 1.047,
        r = i === 6 ? 0 : 0.105;
      p.push(
        paint(
          sp(
            0.062,
            Math.cos(a) * r,
            0.205 - (i === 6 ? -0.012 : 0.035),
            Math.sin(a) * r * 1.2,
            1,
            0.3,
            1.1,
            7,
          ),
          sh,
          { shade: 1.28 },
        ),
      );
    }
    p.push(
      paint(
        new THREE.ConeGeometry(0.03, 0.1, 6)
          .rotateX(Math.PI / 2)
          .translate(0, 0.07, 0.27),
        sk,
      ),
    );
    g.add(M(p));
    const head = new THREE.Group();
    head.position.set(0, 0.1, -0.2);
    head.add(
      M([
        paint(sp(0.045, 0, 0.0, -0.04, 1, 1, 1.7, 8), sk),
        paint(sp(0.072, 0, 0.045, -0.12, 1, 0.92, 1.15, 12), sk),
        paint(sp(0.02, -0.05, 0.07, -0.16, 1, 1, 1, 6), "#1d1a16"),
        paint(sp(0.02, 0.05, 0.07, -0.16, 1, 1, 1, 6), "#1d1a16"),
        paint(sp(0.022, -0.066, 0.03, -0.1, 0.4, 0.8, 1.6, 6), "#c8442e"),
        paint(sp(0.022, 0.066, 0.03, -0.1, 0.4, 0.8, 1.6, 6), "#c8442e"),
      ]),
    );
    g.add(head);
    const feet = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([a, b]) => {
      const f = new THREE.Group();
      f.position.set(a * 0.17, 0.06, b * 0.15);
      f.add(M([paint(sp(0.06, a * 0.05, 0, 0, 1.4, 0.45, 0.9, 8), sk)]));
      g.add(f);
      return { f, a, b };
    });
    g.scale.setScalar(0.95 + (k % 4) * 0.16);
    scene.add(g);
    return {
      g,
      head,
      feet,
      k,
      t: Math.random() * 9,
      yaw: Math.random() * 6,
      v: 0,
    };
  };
  rocks.slice(0, 6).forEach((r, i) => {
    const T = make(i);
    Object.assign(T, { bask: true, x: r.x, y: r.y, z: r.z });
    list.push(T);
  });
  for (let i = 0; i < 6; i++) {
    const T = make(i + 6),
      p = i < 4 ? big : ponds[i % ponds.length],
      [x, z] = spot(p);
    Object.assign(T, { pond: p, x, z, y: p.y - 0.12, to: spot(p), rest: 0 });
    list.push(T);
  }
  return {
    list,
    nearest(p, r) {
      let b = null,
        d = r;
      for (const t of list) {
        const e = Math.hypot(t.x - p.x, t.z - p.z);
        if (e < d) {
          d = e;
          b = t;
        }
      }
      return b;
    },
    feed(p) {
      const [x, z] = (() => {
        let b = null,
          d = 1e9;
        for (let i = 0; i < 60; i++) {
          const s = spot(big),
            e = Math.hypot(s[0] - p.x, s[1] - p.z);
          if (e < d) {
            d = e;
            b = s;
          }
        }
        return b;
      })();
      const m = M(
        [0, 1, 2].map((i) =>
          paint(
            sp(0.09, i * 0.06 - 0.06, 0.02, (i % 2) * 0.06, 1.2, 0.18, 1, 7),
            "#9ccc5a",
          ),
        ),
      );
      m.position.set(x, big.y + 0.01, z);
      scene.add(m);
      food.push({ m, x, z, left: 3, t: 14 });
      audio.plop(1);
      fx.emit(
        {
          p: V(x, big.y + 0.05, z),
          v: V(0, 1, 0),
          spread: 0.6,
          color: "#ffffff",
          size: 0.05,
          life: 0.5,
          g: 5,
          kind: "drop",
        },
        8,
      );
    },
    update(dt, cam, onEat) {
      for (const f of food) f.t -= dt;
      for (const T of list) {
        T.t += dt;
        if (Math.hypot(T.x - cam.x, T.z - cam.z) > 90) {
          T.g.visible = false;
          continue;
        }
        T.g.visible = true;
        let paddle = 0.15;
        if (T.bask) {
          T.head.rotation.set(
            Math.sin(T.t * 0.6) * 0.16 - 0.18,
            Math.sin(T.t * 0.37 + T.k) * 0.6,
            0,
          );
          T.g.position.set(T.x, T.y + 0.0, T.z);
        } else {
          const f = food.find(
              (f) =>
                f.left > 0 &&
                f.t > 0 &&
                Math.hypot(f.x - T.x, f.z - T.z) < 9 &&
                inside([T.pond.ring], f.x, f.z),
            ),
            goal = f ? [f.x, f.z] : T.to,
            dx = goal[0] - T.x,
            dz = goal[1] - T.z,
            d = Math.hypot(dx, dz);
          if (d < 0.3) {
            if (f) {
              f.left--;
              f.m.scale.multiplyScalar(0.78);
              T.happy = 2;
              onEat(T);
              audio.munch();
              fx.emit(
                {
                  p: V(T.x, T.pond.y + 0.4, T.z),
                  v: V(0, 0.7, 0),
                  spread: 0.3,
                  color: "#ff8fa0",
                  size: 0.11,
                  life: 1.2,
                  kind: "glow",
                  hdr: 1.4,
                },
                5,
              );
            }
            T.to = spot(T.pond);
            T.rest = 1 + Math.random() * 5;
          }
          T.rest -= dt;
          const v = T.rest > 0 && !f ? 0 : f ? 0.75 : 0.24;
          T.v += (v - T.v) * Math.min(1, dt * 2);
          T.yaw += wrap(Math.atan2(-dx, -dz) - T.yaw) * Math.min(1, dt * 1.8);
          const nx = T.x - Math.sin(T.yaw) * T.v * dt,
            nz = T.z - Math.cos(T.yaw) * T.v * dt;
          if (inside([T.pond.ring], nx, nz) && dist(T.pond, nx, nz) > 0.3) {
            T.x = nx;
            T.z = nz;
          } else T.to = spot(T.pond);
          paddle = 0.25 + T.v * 1.6;
          stir.add(T.x, T.z, 0.12 + T.v * 1.6);
          T.g.position.set(
            T.x,
            T.pond.y - 0.115 + Math.sin(T.t * 1.4) * 0.012,
            T.z,
          );
          T.head.rotation.set(
            -0.25 + Math.sin(T.t) * 0.08,
            Math.sin(T.t * 0.5) * 0.3,
            0,
          );
        }
        T.g.rotation.y = T.yaw;
        for (const { f, a, b } of T.feet)
          f.rotation.y =
            Math.sin(T.t * (T.bask ? 0.5 : 5) + (a * b > 0 ? 0 : 3.1)) *
            paddle *
            a;
      }
      for (let i = food.length - 1; i >= 0; i--)
        if (food[i].t <= 0 || food[i].left <= 0) {
          scene.remove(food[i].m);
          food.splice(i, 1);
        }
    },
  };
}

export function createSquirrels(
  scene,
  trees,
  heightAt,
  inBuilding,
  spawnNear,
  n,
  fx,
  audio,
) {
  const r = rng(8),
    homes = trees.pts.filter(
      (p) =>
        p.x > -260 && p.x < 280 && p.z > -240 && p.z < 190 && p.k !== "palm",
    ),
    list = [],
    bodyG = [
      paint(sp(0.1, 0, 0.13, 0.02, 0.85, 1, 1.45), "#8a6a4c"),
      paint(sp(0.07, 0, 0.1, -0.03, 0.8, 0.9, 1.4), "#e0cfae"),
      paint(sp(0.078, 0, 0.235, -0.155, 0.95, 0.95, 1.15), "#8a6a4c"),
      paint(sp(0.03, 0, 0.222, -0.24, 1, 0.8, 1, 7), "#e0cfae"),
      ...[-1, 1].flatMap((s) => [
        paint(sp(0.026, s * 0.045, 0.31, -0.13, 0.7, 1.4, 0.5, 7), "#6f5239"),
        paint(sp(0.0165, s * 0.055, 0.25, -0.212, 1, 1.15, 1, 7), "#17130f"),
        paint(sp(0.04, s * 0.065, 0.05, 0.1, 0.7, 0.7, 1.5, 7), "#7c5d41"),
        paint(sp(0.024, s * 0.04, 0.05, -0.08, 0.8, 1.3, 1, 6), "#7c5d41"),
      ]),
    ];
  const tailG = [0, 1, 2, 3, 4].map((i) =>
    paint(
      sp(
        0.062 + Math.sin((i / 4) * 2.6) * 0.036,
        0,
        i * 0.078,
        0.03 + Math.sin(i * 0.75) * 0.045,
        0.75,
        1,
        0.95,
        9,
      ),
      i % 2 ? "#a78a68" : "#947353",
    ),
  );
  const body = mergeGeometries(bodyG),
    tail = mergeGeometries(tailG);
  for (let i = 0; i < n; i++) {
    const t =
      i < 5
        ? homes
            .slice()
            .sort(
              (a, b) =>
                Math.hypot(a.x - spawnNear.x, a.z - spawnNear.z) -
                Math.hypot(b.x - spawnNear.x, b.z - spawnNear.z),
            )[i * 2]
        : homes[(r() * homes.length) | 0];
    if (!t) break;
    const g = new THREE.Group(),
      tl = new THREE.Group();
    g.add(casts(new THREE.Mesh(body, solidMaterial())));
    tl.add(casts(new THREE.Mesh(tail, solidMaterial())));
    tl.position.set(0, 0.1, 0.14);
    g.add(tl);
    g.scale.setScalar(1.25);
    scene.add(g);
    list.push({
      g,
      tl,
      home: t,
      x: t.x + 1.5,
      z: t.z + 1,
      y: 0,
      yaw: r() * 6,
      s: "sit",
      t: r() * 3,
      to: [t.x, t.z],
      climb: 0,
      hop: 0,
      trust: 0,
    });
  }
  const pick = (q) => {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * 6.28,
        d = 1.2 + Math.random() * 5,
        x = q.home.x + Math.cos(a) * d,
        z = q.home.z + Math.sin(a) * d;
      if (!inBuilding(x, z)) return [x, z];
    }
    return [q.home.x + 1, q.home.z];
  };
  return {
    list,
    scare(x, z, rad) {
      for (const q of list)
        if (Math.hypot(q.x - x, q.z - z) < rad) {
          q.s = "flee";
          q.trust = 0;
        }
    },
    nearest(p, rad) {
      let b = null,
        d = rad;
      for (const q of list) {
        const e = Math.hypot(q.x - p.x, q.z - p.z);
        if (e < d && q.climb < 0.2) {
          d = e;
          b = q;
        }
      }
      return b;
    },
    feed(q) {
      q.s = "nibble";
      q.t = 5;
      q.trust = 20;
      audio.munch();
      fx.emit(
        {
          p: V(q.x, q.y + 0.5, q.z),
          v: V(0, 0.7, 0),
          spread: 0.3,
          color: "#ff8fa0",
          size: 0.11,
          life: 1.2,
          kind: "glow",
          hdr: 1.4,
        },
        6,
      );
    },
    update(dt, p, fast) {
      for (const q of list) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        q.g.visible = d < 70;
        if (d > 90) continue;
        q.t -= dt;
        q.trust -= dt;
        let v = 0;
        if (
          d < (fast ? 6.5 : 2.2) &&
          q.trust <= 0 &&
          q.s !== "flee" &&
          q.s !== "up"
        ) {
          q.s = "flee";
          if (d < 15) audio.chitter(1);
        }
        if (q.s === "flee") {
          v = 5.4;
          q.to = [q.home.x, q.home.z];
          if (Math.hypot(q.to[0] - q.x, q.to[1] - q.z) < 0.55) {
            q.s = "up";
            q.t = 5 + Math.random() * 5;
          }
        } else if (q.s === "up") {
          q.climb = Math.min(3.1, q.climb + dt * 3.6);
          if (q.t < 0 && d > 8) {
            q.climb -= dt * 6;
            if (q.climb <= 0) {
              q.climb = 0;
              q.s = "go";
              q.to = pick(q);
            }
          }
        } else if (q.s === "go") {
          v = 2.6;
          if (Math.hypot(q.to[0] - q.x, q.to[1] - q.z) < 0.25) {
            q.s = "sit";
            q.t = 1 + Math.random() * 4;
          }
        } else if (q.t < 0) {
          q.s = "go";
          q.to = pick(q);
        }
        if (v) {
          const a = Math.atan2(-(q.to[0] - q.x), -(q.to[1] - q.z));
          q.yaw += wrap(a - q.yaw) * Math.min(1, dt * 12);
          q.x -= Math.sin(q.yaw) * v * dt;
          q.z -= Math.cos(q.yaw) * v * dt;
          q.hop += dt * v * 2.3;
        }
        q.y = heightAt(q.x, q.z);
        const up = q.climb > 0.02,
          hop = v ? Math.abs(Math.sin(q.hop)) : 0;
        if (up) {
          const a = q.yaw,
            rr = 0.34 * (q.home.s || 1);
          q.g.position.set(
            q.home.x + Math.sin(a) * rr,
            q.y + q.climb,
            q.home.z + Math.cos(a) * rr,
          );
          q.g.rotation.set(1.45, a, 0, "YXZ");
        } else {
          q.g.position.set(q.x, q.y + hop * 0.16, q.z);
          const sit = v ? 0 : 0.5;
          q.g.rotation.set(
            v ? Math.sin(q.hop * 2) * 0.22 : sit,
            q.yaw + (q.s === "nibble" ? Math.sin(q.t * 20) * 0.03 : 0),
            0,
            "YXZ",
          );
        }
        q.tl.rotation.x = v
          ? 0.75 + hop * 0.5
          : -0.35 + Math.sin(q.t * 6) * 0.14;
      }
    },
  };
}

// Red-crowned parrots: Pasadena's loud green locals. One loose flock crosses the campus now and then.
export function createParrots(scene, audio, n = 16) {
  const wing = (s) =>
      paint(
        new THREE.ConeGeometry(0.075, 0.36, 4)
          .scale(1, 1, 0.25)
          .rotateZ((s * -Math.PI) / 2)
          .translate(s * 0.18, 0, 0.02),
        "#3f8f3a",
      ),
    body = mergeGeometries([
      paint(sp(0.08, 0, 0, 0, 0.9, 0.85, 2, 8), "#4aa042"),
      paint(sp(0.06, 0, 0.03, -0.16, 1, 1, 1, 8), "#4aa042"),
      paint(sp(0.035, 0, 0.07, -0.18, 1.2, 0.7, 1.1, 6), "#d1352b"),
      paint(
        new THREE.ConeGeometry(0.045, 0.26, 5)
          .rotateX(Math.PI / 2)
          .translate(0, 0, 0.25),
        "#357a33",
      ),
      paint(
        new THREE.ConeGeometry(0.024, 0.06, 5)
          .rotateX(-Math.PI / 2)
          .translate(0, 0.02, -0.235),
        "#e8d9a8",
      ),
    ]),
    W = [-1, 1].map(wing),
    g = new THREE.Group();
  scene.add(g);
  g.visible = false;
  const birds = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    b.add(new THREE.Mesh(body, solidMaterial()));
    const w = W.map((q) => {
      const m = new THREE.Mesh(q, solidMaterial());
      b.add(m);
      return m;
    });
    b.scale.setScalar(1.6);
    g.add(b);
    birds.push({
      b,
      w,
      o: [
        (Math.random() - 0.5) * 13,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 13,
      ],
      p: Math.random() * 6,
    });
  }
  let t = 22,
    run = 0,
    a = 0,
    squawk = 0;
  const c = V(0, 0, 0);
  return {
    update(dt, cam, day) {
      if (run <= 0) {
        t -= dt;
        if (t < 0 && day > 0.4) {
          run = 26;
          t = 70 + Math.random() * 60;
          a = Math.random() * 6.28;
          c.set(
            cam.x - Math.cos(a) * 130 + 12,
            0,
            cam.z - Math.sin(a) * 130 - 12,
          );
          c.y = cam.y + 13 + Math.random() * 8;
          g.visible = true;
        }
        return;
      }
      run -= dt;
      if (run <= 0) g.visible = false;
      c.x += Math.cos(a) * 10.5 * dt;
      c.z += Math.sin(a) * 10.5 * dt;
      const d = Math.hypot(c.x - cam.x, c.z - cam.z);
      if ((squawk -= dt) < 0 && d < 60) {
        squawk = 0.25 + Math.random() * 0.7;
        audio.chitter((1 - d / 60) * 1.5);
      }
      for (const q of birds) {
        q.p += dt * 17;
        const s = Math.sin(q.p);
        q.b.position.set(
          c.x + q.o[0] + Math.sin(q.p * 0.05) * 2,
          c.y + q.o[1] + Math.sin(q.p * 0.07) * 0.8,
          c.z + q.o[2],
        );
        q.b.rotation.y = -a - Math.PI / 2;
        q.w[0].rotation.z = s * 0.8;
        q.w[1].rotation.z = -s * 0.8;
      }
    },
  };
}

const LINES = [
  "This set is due in eleven minutes.",
  "Do you think the turtles know we have finals?",
  "I sleep. Occasionally.",
  "Meet me at Red Door at 2 a.m.?",
  "RDRN.",
  "Someone flew past my window. On a jetpack.",
  "I have been debugging since Tuesday.",
  "A squirrel stole my entire bagel.",
  "You can see Mount Wilson today!",
  "Honor code says I cannot discuss it.",
  "I came for physics. I stayed for the cookies.",
  "Just one more office hour.",
  "Nice jacket.",
  "I'm p/fing that s***.",
];
export function createStudents(scene, data, heightAt, floorAt, n, fx) {
  const ways = data.paths
      .filter((p) => p.k === "path")
      .map((p) => toPts(p.p))
      .filter(
        (q) =>
          q.every(([x, z]) => x > -250 && x < 290 && z > -250 && z < 200) &&
          q.length > 1,
      ),
    len = (q) =>
      q
        .slice(1)
        .reduce((s, p, i) => s + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0),
    long = ways.filter((q) => len(q) > 22),
    list = [];
  const R = Math.random,
    pick = (a) => a[(R() * a.length) | 0];
  for (let i = 0; i < n; i++) {
    const ri = (k) => (R() * LOOKS[k].length) | 0,
      c = createCharacter(
        {
          skin: ri("skin"),
          hair: ri("hair"),
          style: ri("style"),
          top: ri("top"),
          bottom: ri("bottom"),
        },
        { pack: false },
      );
    c.rig.scale.setScalar(0.94 + R() * 0.12);
    scene.add(c.rig);
    const w = pick(long);
    list.push({
      c,
      w,
      i: 0,
      d: 1,
      x: w[0][0],
      z: w[0][1],
      yaw: 0,
      ph: R(),
      v: 1.15 + R() * 0.7,
      stop: 0,
      side: 0.5 + R() * 0.4,
      jump: 0,
      wave: 0,
      mode: R() < 0.14 ? "skip" : "walk",
    });
  }
  return {
    list,
    nearest(p, r) {
      let b = null,
        d = r;
      for (const s of list) {
        const e = Math.hypot(s.x - p.x, s.z - p.z);
        if (e < d) {
          d = e;
          b = s;
        }
      }
      return b;
    },
    talk(s, p) {
      s.stop = 4;
      s.wave = 1.4;
      s.face = p;
      return pick(LINES);
    },
    startle(x, z, r) {
      for (const s of list)
        if (Math.hypot(s.x - x, s.z - z) < r) {
          s.jump = 4.2;
          s.stop = 2.5;
          s.face = { x, z };
        }
    },
    update(dt, p) {
      for (const s of list) {
        let far = Math.hypot(s.x - p.x, s.z - p.z);
        if (far > 120)
          for (let k = 0; k < 6; k++) {
            const w = pick(long),
              e = Math.hypot(w[0][0] - p.x, w[0][1] - p.z);
            if (e > 42 && e < 100) {
              Object.assign(s, {
                w,
                i: 0,
                d: 1,
                x: w[0][0],
                z: w[0][1],
                stop: 0,
              });
              far = e;
              break;
            }
          } // keep the paths near the player busy
        s.c.rig.visible = far < 85;
        s.wave -= dt;
        const [tx, tz] = s.w[s.i + s.d] || s.w[s.i],
          dx = tx - s.x,
          dz = tz - s.z,
          d = Math.hypot(dx, dz);
        let sp = 0;
        if (s.stop > 0) {
          s.stop -= dt;
          if (s.face)
            s.yaw +=
              wrap(Math.atan2(-(s.face.x - s.x), -(s.face.z - s.z)) - s.yaw) *
              Math.min(1, dt * 6);
        } else if (d < 0.35) {
          s.i += s.d;
          if (!s.w[s.i + s.d]) {
            const e = s.w[s.i],
              nx = ways.filter(
                (w) =>
                  w !== s.w &&
                  (Math.hypot(w[0][0] - e[0], w[0][1] - e[1]) < 4 ||
                    Math.hypot(w.at(-1)[0] - e[0], w.at(-1)[1] - e[1]) < 4),
              );
            if (nx.length) {
              s.w = pick(nx);
              const f = Math.hypot(s.w[0][0] - e[0], s.w[0][1] - e[1]) < 4;
              s.i = f ? 0 : s.w.length - 1;
              s.d = f ? 1 : -1;
            } else s.d = -s.d;
          }
        } else {
          sp = s.v * (s.mode === "skip" ? 1.9 : 1);
          s.yaw += wrap(Math.atan2(-dx, -dz) - s.yaw) * Math.min(1, dt * 5);
          s.x += (dx / d) * sp * dt;
          s.z += (dz / d) * sp * dt;
          s.ph = (s.ph + (sp * dt) / (s.mode === "skip" ? 2.9 : 1.65)) % 1;
        }
        // feet follow arcade floors and steps, not just the ground
        if (far > 85) {
          s.y = undefined;
          continue;
        }
        s.up = Math.max(0, (s.up || 0) + s.jump * dt);
        s.jump = s.up > 0 ? s.jump - 15 * dt : 0;
        const ox = Math.cos(s.yaw) * s.side,
          oz = -Math.sin(s.yaw) * s.side;
        const X = s.x + ox,
          Z = s.z + oz,
          f = floorAt(X, Z, s.y ?? heightAt(X, Z) + 0.6);
        s.y = s.y === undefined ? f : s.y + (f - s.y) * Math.min(1, dt * 11);
        s.c.rig.position.set(X, s.y + s.up, Z);
        s.c.rig.rotation.y = s.yaw;
        s.c.pose(
          {
            mode: s.mode,
            phase: s.ph,
            speed: sp ? 0.8 : 0,
            run: 0,
            air: s.up > 0.02,
            vy: s.jump,
            lean: 0,
            wave: s.wave,
          },
          dt,
        );
      }
    },
  };
}
