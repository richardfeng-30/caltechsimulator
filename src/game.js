// game.js: the things to do. Frozen pumpkins off Caltech Hall, the Fleming Cannon, the Murder Alley run, coffee at Red
// Door, turtles and squirrels, and the journal that remembers them.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { U, paint, solidMaterial, casts } from "./look.js";

export const TASKS = [
  [
    "olive",
    "Walk Olive Walk",
    "From the west end all the way to the Athenaeum.",
  ],
  ["turtles", "Feed the turtles", "Three bites of lettuce at the Turtle Pond."],
  [
    "pumpkin",
    "Drop a frozen pumpkin",
    "The crate is on the roof of Caltech Hall.",
  ],
  ["bullseye", "Hit the bullseye", "Within two metres of the centre ring."],
  [
    "spark",
    "See the spark",
    "A long drop in the dark. Watch the moment it breaks.",
  ],
  [
    "cannon",
    "Fire the Fleming Cannon",
    "Outside Fleming Hovse. Mind your ears.",
  ],
  [
    "alley",
    "Survive the shortcut",
    "Annenberg to Red Door on foot or wheels. No flying.",
  ],
  ["coffee", "Coffee at Red Door", "It helps. Briefly."],
  [
    "squirrel",
    "Befriend a squirrel",
    "Walk up slowly. They know what running means.",
  ],
  ["beckman", "Land on Beckman Auditorium", "Gently, on the roof."],
  ["high", "Fly above 200 m", "The mountains look closer from up there."],
];
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  v = new THREE.Vector3();
const sph = (r, n = 16) => new THREE.SphereGeometry(r, n, (n * 0.7) | 0);

export function pumpkinGeo() {
  const g = sph(0.26, 28),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 - 0.085 * Math.abs(Math.sin(a * 5)) ** 0.5,
      y = p.getY(i);
    p.setXYZ(
      i,
      p.getX(i) * k * 1.1,
      y * 0.82 -
        0.03 *
          Math.exp(-((p.getX(i) ** 2 + p.getZ(i) ** 2) * 60)) *
          Math.sign(y),
      p.getZ(i) * k * 1.1,
    );
  }
  g.computeVertexNormals();
  return mergeGeometries([
    paint(g, "#ee8b3f"),
    paint(sph(0.2, 12).scale(1, 0.5, 1).translate(0, 0.125, 0), "#f3e9dd"),
    paint(
      new THREE.CylinderGeometry(0.022, 0.04, 0.13, 7)
        .rotateZ(0.25)
        .translate(-0.01, 0.26, 0),
      "#6f7d3c",
    ),
  ]);
}

export function createGame({
  scene,
  land,
  player,
  character,
  heightAt,
  fx,
  audio,
  ui,
  lights,
  turtles,
  squirrels,
  students,
  camera,
  env,
  buildings,
  spots: S,
}) {
  const done = new Set(
      JSON.parse(localStorage.getItem("td.journal") || "[]").filter((id) =>
        TASKS.some((t) => t[0] === id),
      ),
    ),
    st = player.state,
    acts = [],
    G = {
      done,
      acts,
      best: +(localStorage.getItem("td.alley") || 0),
      bestDrop: +(localStorage.getItem("td.drop") || 0),
    };
  const save = () => {
    localStorage.setItem("td.journal", JSON.stringify([...done]));
  };
  const finish = (id) => {
    if (done.has(id)) return;
    done.add(id);
    save();
    const t = TASKS.find((t) => t[0] === id);
    ui.toast(t[1], `Journal: ${done.size} of ${TASKS.length}`);
    audio.good();
    ui.journal(TASKS, done);
  };
  const add = (p, r, label, run, when) => acts.push({ p, r, label, run, when }),
    mesh = (parts, x, y, z) => {
      const m = casts(new THREE.Mesh(mergeGeometries(parts), solidMaterial()));
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    };

  // ---- pumpkins
  const pk = pumpkinGeo(),
    flying = [],
    shards = [];
  let held = null,
    cine = null,
    eaten = 0;
  if (S.pumpkinCrate) {
    const c = S.pumpkinCrate,
      B = (w, h, d, x, y, z) =>
        new THREE.BoxGeometry(w, h, d).translate(x, y, z),
      parts = [paint(B(1.5, 0.06, 1.1, 0, 0.05, 0), "#8a6238")];
    for (const s of [-1, 1])
      for (const y of [0.18, 0.4])
        parts.push(
          paint(B(1.5, 0.17, 0.05, 0, y, s * 0.53), "#a37747"),
          paint(B(0.05, 0.17, 1.1, s * 0.73, y, 0), "#a37747"),
        );
    for (const [x, y, z, a] of [
      [-0.42, 0.27, -0.2, 0],
      [0.1, 0.27, -0.24, 1],
      [0.5, 0.27, 0.18, 2],
      [-0.1, 0.27, 0.24, 3],
      [-0.15, 0.58, 0, 4],
      [0.28, 0.58, 0.02, 5],
    ])
      parts.push(pk.clone().rotateY(a).translate(x, y, z));
    parts.push(
      paint(
        new THREE.CylinderGeometry(0.3, 0.33, 0.95, 20).translate(
          1.35,
          0.48,
          0,
        ),
        "#d7dadb",
      ),
      paint(
        new THREE.CylinderGeometry(0.12, 0.3, 0.2, 20).translate(1.35, 1.05, 0),
        "#c2c7c9",
      ),
      paint(
        new THREE.TorusGeometry(0.32, 0.02, 6, 20)
          .rotateX(Math.PI / 2)
          .translate(1.35, 0.7, 0),
        "#3f6f8f",
      ),
    );
    mesh(parts, c.x, c.y, c.z);
    G.crate = c;
    add(
      c,
      2.4,
      () => "Take a frozen pumpkin",
      () => {
        if (st.mode === "bike" || st.mode === "scooter") player.setMode("walk");
        held = casts(new THREE.Mesh(pk, solidMaterial()));
        character.torso.add(held);
        held.position.set(0, 0.26, -0.36);
        st.carry = true;
        audio.clank(0.6);
        ui.hint("Walk to the edge, aim, and press E to throw");
      },
      () => !held,
    );
  }
  const target = S.pumpkinTarget;
  if (target) {
    const y =
        Math.max(
          ...[
            [0, 0],
            [5, 0],
            [-5, 0],
            [0, 5],
            [0, -5],
          ].map(([a, b]) => heightAt(target.x + a, target.z + b)),
        ) + 0.05,
      rings = [
        [5, 4.3, "#f4ead6"],
        [3.6, 2.9, "#e2573b"],
        [2, 1.5, "#f4ead6"],
        [0.8, 0, "#e2573b"],
      ];
    mesh(
      rings.map(([a, b, c], i) =>
        paint(
          new THREE.RingGeometry(b, a, 48)
            .rotateX(-Math.PI / 2)
            .translate(0, i * 0.004, 0),
          c,
        ),
      ),
      target.x,
      y,
      target.z,
    );
  }
  function toss() {
    st.throw_ = 0.01;
    audio.throw_();
    setTimeout(() => {
      if (!held) return;
      const p = held.getWorldPosition(V(0, 0, 0));
      character.torso.remove(held);
      scene.add(held);
      held.position.copy(p);
      const d = camera.getWorldDirection(V(0, 0, 0)),
        f = V(d.x, 0, d.z).normalize();
      flying.push({
        m: held,
        v: f
          .multiplyScalar(5.6 + Math.max(0, d.y + 0.35) * 7)
          .add(
            V(
              player.vel.x * 0.7,
              2.4 + Math.max(0, d.y) * 6 + player.vel.y * 0.5,
              player.vel.z * 0.7,
            ),
          ),
        y0: p.y,
        w: V(Math.random() * 5, Math.random() * 3, Math.random() * 5),
      });
      const b = flying.at(-1);
      if (p.y - heightAt(p.x, p.z) > 18) {
        cine = { b, t: 0, from: camera.position.clone() };
        st.frozen = true;
      }
      held = null;
      st.carry = false;
    }, 190);
  }
  const shardG = [
    paint(new THREE.SphereGeometry(0.15, 6, 4, 0, 1.6, 0.5, 1.3), "#ee8b3f"),
    paint(new THREE.SphereGeometry(0.12, 5, 4, 0, 1.2, 0.7, 1.2), "#f6b066"),
    paint(new THREE.TetrahedronGeometry(0.07), "#f3e9dd"),
  ];
  function smash(b, y) {
    const p = b.m.position.clone();
    p.y = y;
    scene.remove(b.m);
    const drop = b.y0 - y,
      k = Math.min(1, drop / 35),
      near = Math.max(0, 1 - p.distanceTo(camera.position) / 90);
    audio.smash(Math.max(0.12, near) * (0.4 + 0.6 * k));
    st.shake = Math.max(st.shake, near * k * 0.5);
    for (let i = 0; i < 16 + k * 16; i++) {
      const m = casts(new THREE.Mesh(shardG[i % 3], solidMaterial())),
        a = Math.random() * 6.28,
        s = 1.5 + Math.random() * (3 + k * 5);
      m.position.copy(p).y += 0.12;
      m.scale.setScalar(0.6 + Math.random() * 0.9);
      scene.add(m);
      shards.push({
        m,
        v: V(
          Math.cos(a) * s,
          1.5 + Math.random() * (2 + k * 4),
          Math.sin(a) * s,
        ),
        w: V(Math.random() * 14 - 7, Math.random() * 14 - 7, 0),
        t: 14 + Math.random() * 4,
        y,
      });
    }
    fx.emit(
      {
        p,
        v: V(0, 0.7, 0),
        spread: 2.2 + k * 1.5,
        flat: 0.3,
        color: "#eef4f8",
        size: 0.7,
        grow: 3.4,
        life: 2.2,
        a: 0.4,
        drag: 2,
      },
      (12 + k * 22) | 0,
    );
    fx.emit(
      {
        p,
        v: V(0, 3, 0),
        spread: 3 + k * 2,
        color: ["#f6b066", "#fff0d8", "#ee8b3f"],
        size: 0.07,
        life: 1.6,
        kind: "leaf",
        g: 9,
        floor: y,
      },
      40,
    );
    squirrels.scare(p.x, p.z, 16);
    students.startle(p.x, p.z, 14);
    const dark = U.uNight.value > 0.45;
    let msg = null;
    if (drop > 18) finish("pumpkin");
    if (drop > 18 && (dark || Math.random() < 0.25)) {
      G.spark = { p: p.clone(), t: 0.34 };
      fx.emit(
        {
          p: V(p.x, y + 0.25, p.z),
          v: V(0, 1.2, 0),
          spread: 2.6,
          color: ["#7fe9ff", "#b9f3ff", "#6fb8ff"],
          hdr: 2.6,
          size: 0.2,
          life: 0.34,
          kind: "glow",
        },
        22,
      );
      if (dark) {
        finish("spark");
        msg = "Triboluminescence! A blue-green spark.";
      }
    }
    if (target) {
      const d = Math.hypot(p.x - target.x, p.z - target.z);
      if (d < 14 && drop > 10) {
        if (d < 2) finish("bullseye");
        if (!G.bestDrop || d < G.bestDrop) {
          G.bestDrop = d;
          localStorage.setItem("td.drop", d.toFixed(2));
        }
        ui.toast(
          d < 0.8
            ? "Dead centre"
            : d < 2
              ? "Bullseye"
              : d < 3.6
                ? "Inner ring"
                : d < 5
                  ? "Outer ring"
                  : "Splat",
          msg ||
            `${d.toFixed(1)} m from the centre. Best: ${G.bestDrop.toFixed(1)} m`,
        );
        return;
      }
    }
    ui.toast("Splat", msg || `A ${drop.toFixed(0)} m drop`);
  }

  // ---- lift, coffee
  let boost = 0;
  if (S.elevator && S.elevatorTop) {
    const go = (s, label) =>
      ui.fade(() => {
        player.go(s.x, s.z, s.y + 0.05);
        st.ground = true;
        if (s.yaw !== undefined) player.look(s.yaw, -0.15);
      }, label);
    add(
      S.elevator,
      2.6,
      () => "Take the lift to the roof",
      () => go(S.elevatorTop, "Roof"),
    );
    add(
      S.elevatorTop,
      1.9,
      () => "Take the lift down",
      () => go(S.elevator, "Ground floor"),
      () => !held,
    );
  }
  if (S.redDoor)
    add(
      S.redDoor,
      3,
      () => "Order a coffee",
      () => {
        boost = 45;
        audio.good();
        finish("coffee");
        ui.toast("Caffeinated", "Everything is 30% faster for 45 seconds");
      },
      () => boost <= 0,
    );

  // ---- the cannon
  const gun = land.group.getObjectByName("cannon");
  let fuse = 0,
    recoil = 0,
    flash = 0;
  const gp = gun ? gun.position.clone() : null;
  if (S.cannon && gun)
    add(
      S.cannon,
      4,
      () => "Light the fuse",
      () => {
        fuse = 1.9;
        audio.fuse();
      },
      () => fuse <= 0 && recoil < 0.02,
    );
  function fire() {
    const a = S.cannon,
      f = V(-Math.sin(a.yaw), 0, -Math.cos(a.yaw)),
      m = S.cannonMuzzle,
      p = V(m.x, m.y, m.z);
    f.y = Math.max(0.05, (m.y - a.y - 1) / 3);
    const d = p.distanceTo(player.pos),
      k = Math.max(0, 1 - d / 160);
    audio.boom(0.25 + 0.75 * k);
    recoil = 1;
    flash = 1;
    st.shake = Math.max(st.shake, Math.min(1, 12 / (d + 4)));
    fx.emit(
      {
        p,
        v: f.clone().multiplyScalar(17),
        spread: 3,
        color: ["#ffd27a", "#ff8a2c", "#fff1c8"],
        hdr: 5,
        size: 0.9,
        grow: 1.4,
        life: 0.2,
        kind: "glow",
      },
      26,
    );
    fx.emit(
      {
        p,
        v: f.clone().multiplyScalar(8),
        spread: 2.2,
        color: ["#f2ece2", "#d8d0c6", "#bdb4ab"],
        size: 1,
        grow: 5,
        life: 5.5,
        a: 0.6,
        drag: 2.6,
      },
      54,
    );
    fx.emit(
      {
        p,
        v: f
          .clone()
          .multiplyScalar(9)
          .add(V(0, 4, 0)),
        spread: 5,
        color: ["#ff6c0c", "#ffffff", "#ffb26b"],
        size: 0.09,
        life: 5,
        kind: "leaf",
        g: 2.2,
        flutter: 1,
        drag: 0.8,
      },
      90,
    );
    fx.emit(
      {
        p: V(a.x, a.y + 0.15, a.z),
        spread: 3.4,
        flat: 0.12,
        color: "#cdbb98",
        size: 0.8,
        grow: 2.6,
        life: 2,
        a: 0.3,
        drag: 2,
      },
      16,
    );
    squirrels.scare(p.x, p.z, 90);
    students.startle(p.x, p.z, 60);
    if (d < 12) {
      player.vel.y = 3.2;
      st.ground = false;
    }
    finish("cannon");
  }

  // ---- the alley: enter at one end, come out at the other
  const R = S.alley || [],
    run = { on: false, t: 0, i: 0 };
  G.inAlley = 0;
  let clank = 3,
    steam = 0;
  const ghost = { o: null, t: 0 };
  const along = (p) => {
    let best = [1e9, 0];
    for (let i = 0; i + 1 < R.length; i++) {
      const [ax, az] = R[i],
        [bx, bz] = R[i + 1],
        dx = bx - ax,
        dz = bz - az,
        t = Math.min(
          1,
          Math.max(
            0,
            ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz),
          ),
        ),
        d = Math.hypot(p.x - ax - dx * t, p.z - az - dz * t);
      if (d < best[0]) best = [d, i + t];
    }
    return best;
  };
  function alley(dt, t) {
    if (!R.length) return;
    const [d, s] = along(player.pos),
      low = player.pos.y - heightAt(player.pos.x, player.pos.z) < 6,
      inside = d < 11 && low && s > 0.35 && s < R.length - 3.1; // the last stretch of the route is open lawn
    G.inAlley += ((inside ? 1 : 0) - G.inAlley) * Math.min(1, dt * 1.2);
    if (!run.on && inside && d < 7 && s < 1.6 && st.mode !== "fly") {
      run.on = true;
      run.t = 0;
      run.away = 0;
    } else if (run.on) {
      run.t += dt;
      ui.timer(run.t);
      run.away = d > 16 ? run.away + dt : 0;
      if (st.mode === "fly") {
        run.on = false;
        ui.timer(null);
        ui.toast("That was flying", "The alley only counts on the ground");
      } else if (run.away > 3 || (s < 0.2 && run.t > 6)) {
        run.on = false;
        ui.timer(null);
      } else if (d < 9 && s > R.length - 1.35) {
        run.on = false;
        ui.timer(null);
        const b = G.best;
        if (!b || run.t < b) {
          G.best = run.t;
          localStorage.setItem("td.alley", run.t.toFixed(1));
        }
        finish("alley");
        ui.toast(
          "You survived",
          `${run.t.toFixed(1)} s${b ? `. Best: ${G.best.toFixed(1)} s` : ""}`,
        );
      }
    }
    if (d > 60) return;
    if ((steam -= dt) < 0) {
      steam = 0.12;
      const q = S.vents[(Math.random() * S.vents.length) | 0];
      fx.emit(
        {
          p: V(q.x, q.y + 0.1, q.z),
          v: V(0.15, 1.5, 0.1),
          spread: 0.3,
          color: "#e6e2dc",
          size: 0.5,
          grow: 3.2,
          life: 2.8,
          a: 0.2,
          drag: 0.4,
        },
        1,
      );
    }
    if (inside && (clank -= dt) < 0) {
      clank = 3 + Math.random() * 7;
      audio.clank(0.5 + Math.random());
    }
    if (U.uLamp.value > 0.05)
      S.flick?.forEach((q, i) => {
        const n =
            Math.sin(t * 21 + i * 5) * Math.sin(t * 7.3 + i) +
            Math.sin(t * 2.1 + i * 9),
          k = n > -0.35 ? 1 : 0.06;
        if (Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 45)
          lights.add(q.x, q.y, q.z, 8.5, [1.5, 0.95, 0.45], k * U.uLamp.value);
      });
    // after dark someone is standing at the far end. Then they are not.
    if (ghost.o) {
      const g = ghost.o.rig,
        e = Math.hypot(
          g.position.x - player.pos.x,
          g.position.z - player.pos.z,
        );
      if (U.uNight.value > 0.6 && run.on && !ghost.gone && s > 2 && s < 7) {
        g.visible = true;
        g.position.set(130.4, heightAt(130.4, -66), -66);
        g.rotation.y = 0;
        ghost.o.pose(
          { mode: "walk", phase: 0, speed: 0, run: 0, vy: 0, lean: 0 },
          dt,
        );
        if (e < 17) {
          ghost.gone = true;
          g.visible = false;
          audio.clank(2);
          fx.emit(
            {
              p: V(130.4, g.position.y + 0.7, -66),
              spread: 0.7,
              color: "#3a3640",
              size: 0.5,
              grow: 3,
              life: 1.4,
              a: 0.5,
              drag: 1,
            },
            12,
          );
        }
      } else g.visible = false;
      if (!run.on) ghost.gone = false;
    }
  }

  add(null, 0);
  acts.pop();
  const pond = S.pond;
  let oliveAt = 0;
  return Object.assign(G, {
    finish,
    setGhost(c) {
      ghost.o = c;
      c.rig.visible = false;
    },
    holding: () => !!held,
    cinematic: () => cine,
    prompt() {
      if (st.frozen) return null;
      const p = player.pos;
      let b = null,
        bd = 1e9;
      if (held)
        return {
          label:
            player.pos.y - heightAt(p.x, p.z) > 8
              ? "Throw the pumpkin"
              : "Throw the pumpkin (it is better from higher up)",
          run: toss,
        };
      for (const a of acts) {
        const d = Math.hypot(a.p.x - p.x, a.p.z - p.z);
        if (
          d < a.r &&
          Math.abs(a.p.y - p.y) < 2.6 &&
          d < bd &&
          (!a.when || a.when())
        ) {
          b = { label: a.label(), run: a.run };
          bd = d;
        }
      }
      if (
        !b &&
        pond &&
        Math.hypot(pond.x - p.x, pond.z - p.z) < 17 &&
        turtles.nearest(p, 7.5) &&
        Math.abs(p.y - pond.y) < 3
      )
        b = {
          label: "Toss some lettuce to the turtles",
          run: () => turtles.feed(p),
        };
      if (!b) {
        const q = squirrels.nearest(p, 3.4);
        if (q && q.s !== "nibble" && Math.abs(q.y - p.y) < 1.5)
          b = {
            label: "Offer an acorn",
            run: () => {
              squirrels.feed(q);
              finish("squirrel");
            },
          };
      }
      if (!b) {
        const s = students.nearest(p, 2.6);
        if (s && Math.abs(p.y - heightAt(p.x, p.z)) < 1)
          b = {
            label: "Say hi",
            run: () => {
              st.wave = 1.3;
              ui.say(students.talk(s, p), s.c.rig);
            },
          };
      }
      return b;
    },
    eat() {
      if (++eaten >= 3) finish("turtles");
    },
    update(dt, t) {
      const p = player.pos;
      if (st.throw_ > 0 && (st.throw_ += dt * 2.2) > 1) st.throw_ = 0;
      boost -= dt;
      st.boost = boost > 0 ? 1.3 : 1;
      if (held && st.mode === "fly") held.position.set(0, 0.12, -0.42);
      else if (held) held.position.set(0, 0.26, -0.36);
      if (held && Math.random() < 0.25)
        fx.emit(
          {
            p: held.getWorldPosition(v),
            v: V(0, -0.3, 0),
            spread: 0.15,
            color: "#eef4f8",
            size: 0.22,
            grow: 2,
            life: 1,
            a: 0.25,
          },
          1,
        );
      if (
        G.crate &&
        Math.hypot(p.x - G.crate.x, p.z - G.crate.z) < 40 &&
        Math.random() < 0.5
      )
        fx.emit(
          {
            p: V(
              G.crate.x + (Math.random() < 0.4 ? 1.35 : 0),
              G.crate.y + (Math.random() < 0.5 ? 0.65 : 1.1),
              G.crate.z,
            ),
            v: V(0.1, -0.25, 0.05),
            box: 0.3,
            boxY: 0.05,
            spread: 0.2,
            color: "#eef4f8",
            size: 0.4,
            grow: 2.2,
            life: 2,
            a: 0.2,
            drag: 0.5,
          },
          1,
        );
      for (let i = flying.length - 1; i >= 0; i--) {
        const b = flying[i];
        b.v.y -= 9.81 * dt;
        b.v.multiplyScalar(1 - 0.02 * dt);
        const n = Math.max(1, Math.ceil((b.v.length() * dt) / 0.3));
        let hit = null;
        for (let k = 0; k < n && hit === null; k++) {
          b.m.position.addScaledVector(b.v, dt / n);
          const q = b.m.position,
            f = player.floorAt(q.x, q.z, q.y + 0.4);
          if (q.y - 0.2 <= f) hit = f;
          else if (player.solid(q.x, q.y, q.z) && q.y < b.y0 - 2) hit = q.y;
        }
        b.m.rotation.x += b.w.x * dt;
        b.m.rotation.z += b.w.z * dt;
        if (Math.random() < 0.6)
          fx.emit(
            {
              p: b.m.position,
              spread: 0.1,
              color: "#eef4f8",
              size: 0.3,
              grow: 2.5,
              life: 0.8,
              a: 0.2,
            },
            1,
          );
        if (hit !== null) {
          flying.splice(i, 1);
          if (cine?.b === b) cine.hit = 1.5;
          smash(b, hit);
        }
      }
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.t -= dt;
        s.v.y -= 12 * dt;
        s.m.position.addScaledVector(s.v, dt);
        if (s.m.position.y < s.y + 0.05) {
          s.m.position.y = s.y + 0.05;
          s.v.y *= -0.3;
          s.v.x *= 0.6;
          s.v.z *= 0.6;
          s.w.multiplyScalar(0.6);
        }
        s.m.rotation.x += s.w.x * dt;
        s.m.rotation.y += s.w.y * dt;
        if (s.t < 1) s.m.scale.multiplyScalar(1 - dt * 3);
        if (s.t < 0) {
          scene.remove(s.m);
          shards.splice(i, 1);
        }
      }
      if (cine) {
        const q = cine.b.m.position;
        cine.t += dt;
        const k = Math.min(1, cine.t * 2.2),
          f = v.set(cine.b.v.x, 0, cine.b.v.z).normalize(),
          c = (cine.c ||= camera.position.clone());
        const w = V(
          q.x - f.x * 3.4,
          cine.hit ? Math.max(c.y, cine.y + 2.6) : q.y + 2.3,
          q.z - f.z * 3.4,
        );
        if (!cine.hit) cine.y = q.y;
        c.lerp(w, 1 - Math.exp(-dt * (3 + 9 * k)));
        camera.position.copy(c);
        if (st.shake > 0)
          camera.position.y += (Math.random() - 0.5) * st.shake * 0.3;
        cine.look = (cine.look ||= q.clone()).lerp(q, 0.4);
        camera.lookAt(cine.look);
        st.shake = Math.max(0, st.shake - dt);
        if ((cine.hit && (cine.hit -= dt) <= 0) || cine.t > 9) {
          cine = null;
          st.frozen = false;
        }
      }
      if (fuse > 0) {
        fuse -= dt;
        const a = S.cannon,
          b = V(
            a.x + Math.sin(a.yaw) * 0.7,
            a.y + 1.35,
            a.z + Math.cos(a.yaw) * 0.7,
          );
        fx.emit(
          {
            p: b,
            v: V(0, 1.6, 0),
            spread: 1.3,
            color: ["#ffe08a", "#ffffff", "#ff9a3c"],
            hdr: 4,
            size: 0.06,
            life: 0.35,
            kind: "glow",
            g: 5,
          },
          4,
        );
        lights.add(
          b.x,
          b.y,
          b.z,
          5,
          [2.2, 1.4, 0.6],
          0.5 + Math.random() * 0.7,
        );
        if (fuse <= 0) fire();
      }
      if (recoil > 0) {
        recoil = Math.max(0, recoil - dt * 0.55);
        const k = recoil > 0.9 ? (1 - recoil) * 10 : recoil / 0.9,
          a = S.cannon;
        gun.position.set(
          gp.x + Math.sin(a.yaw) * k * 0.75,
          gp.y,
          gp.z + Math.cos(a.yaw) * k * 0.75,
        );
      }
      if (flash > 0.01) {
        const m = S.cannonMuzzle;
        lights.add(m.x, m.y + 0.5, m.z, 22, [3.6, 2.2, 1], flash);
        flash *= Math.exp(-dt * 9);
      }
      if (G.spark) {
        const q = G.spark;
        lights.add(q.p.x, q.p.y + 0.5, q.p.z, 6.5, [0.5, 1.9, 2.5], q.t / 0.34);
        if ((q.t -= dt) < 0) G.spark = null;
      }
      alley(dt, t);
      if (
        S.oliveWest &&
        Math.hypot(S.oliveWest.x - p.x, S.oliveWest.z - p.z) < 12
      )
        oliveAt = t;
      if (
        S.ath &&
        p.x > 262 &&
        Math.abs(p.z - 104) < 14 &&
        oliveAt &&
        t - oliveAt < 150 &&
        st.mode !== "fly"
      )
        finish("olive");
      if (p.y - heightAt(p.x, p.z) > 200) finish("high");
      if (
        S.auditorium &&
        st.ground &&
        Math.hypot(S.auditorium.x - p.x, S.auditorium.z - p.z) < 20 &&
        p.y - S.auditorium.y > 6
      )
        finish("beckman");
    },
  });
}
