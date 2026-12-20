// main.js: load the baked campus, build the world behind the loading screen, then run the loop.
import * as THREE from "three";
import { U } from "./look.js";
import { createWorld } from "./world.js";
import { stir, overWater } from "./water.js";
import { createSky } from "./sky.js";
import { createShadows } from "./shadow.js";
import { createPost } from "./post.js";
import { createCharacter, DEFAULT_LOOK, LOOKS } from "./character.js";
import { createPlayer } from "./player.js";
import { createInput, isTouch } from "./input.js";
import { createAudio } from "./audio.js";
import { createFx } from "./fx.js";
import { buildProps, createLights } from "./props.js";
import {
  createTurtles,
  createSquirrels,
  createParrots,
  createStudents,
} from "./critters.js";
import { createGame, TASKS } from "./game.js";
import { createUI } from "./ui.js";
import { replaced } from "./landmarks/index.js";
import { listPlaces, MAIN, HOMES } from "./places.js";
import { createLoading } from "./loading.js";
import { toPts, inside, area, closest } from "./geom.js";

const $ = (s) => document.querySelector(s),
  loading = createLoading();
const store = (k, d) => {
    try {
      const v = localStorage.getItem("td." + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  keep = (k, v) => {
    try {
      localStorage.setItem("td." + k, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  };
const fail = loading.fail;
const params = new URLSearchParams(location.search),
  phone = isTouch && Math.min(screen.width, screen.height) < 820;

const bytes = {};
async function load(f, size) {
  // streamed, so the count moves; `size` stands in where the host does not say
  const r = await fetch(`data/${f}.json`);
  if (!r.ok) throw new Error(`data/${f}.json: ${r.status}`);
  const rd = r.body.getReader(),
    parts = [],
    b = (bytes[f] = {
      got: 0,
      of: r.headers.get("content-encoding")
        ? size
        : +r.headers.get("content-length") || size,
    }),
    sum = (k) => Object.values(bytes).reduce((t, v) => t + v[k], 0);
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    b.got += value.length;
    loading.bytes(sum("got"), sum("of"));
  }
  b.of = b.got;
  loading.bytes(sum("got"), sum("of"));
  return JSON.parse(await new Blob(parts).text());
}

async function main() {
  document.body.classList.toggle("touch", isTouch);
  const canvas = $("#view");
  let mode = "load"; // then 'play', or 'dead' after a crash
  const crash = (m) => {
    mode = "dead";
    document.exitPointerLock?.();
    $("#sheet").hidden = true;
    fail(m);
  }; // give the mouse back, so Retry can be clicked
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false,
    });
  } catch {
    return fail(
      "This needs WebGL 2. Please try a recent Chrome, Edge, Firefox or Safari.",
    );
  }
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = true;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    crash("The graphics card took a break. Press Retry to start again.");
  });
  const roofing = load("roofs", 1.6e6);
  roofing.catch(() => {});
  const data = await load("caltech", 0.38e6);
  loading.show(data, replaced);
  const roofs = await roofing;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(54, 1, 0.12, 9500),
    post = createPost(renderer),
    audio = createAudio(),
    ui = createUI({ audio, touch: isTouch }),
    input = createInput(canvas),
    fx = createFx(scene, phone),
    lights = createLights();
  audio.vol.sfx = store("sfx", 0.8);
  audio.vol.music = store("music", 0);
  input.sens = store("sens", 1);
  const world = await createWorld({
      data,
      roofs,
      renderer,
      scene,
      phone,
      step: loading.step,
    }),
    { heightAt, buildings, land, trees, inBuilding } = world;
  const n0 = land.solids.length,
    props = buildProps({
      data,
      heightAt,
      inBuilding: world.built,
      land,
      ground: world.ground,
      scene,
    });
  for (const s of land.solids.slice(n0)) {
    const x = s.rings[0].map((p) => p[0]),
      z = s.rings[0].map((p) => p[1]),
      b = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
    Object.assign(s, { box: b, pitch: 0, solid: true });
    buildings.grid.add(s, ...b);
  }
  loading.trees(trees.pts);
  await loading.step("animals");
  const sky = createSky(scene),
    shadows = createShadows(renderer, scene, phone ? 1024 : 2048),
    env = sky.env;
  env.hour = Math.random() * 24;
  /* a different time of day on every visit */ if (!store("clock", 1))
    env.rate = 0;

  // ---- the player
  const look = { ...DEFAULT_LOOK, ...store("look", {}) };
  for (const k in look)
    if (!(look[k] < (LOOKS[k]?.length ?? 0))) look[k] = DEFAULT_LOOK[k];
  const character = createCharacter(look),
    S = land.spots;
  let game;
  const player = createPlayer({
    camera,
    input,
    heightAt,
    buildings,
    character,
    scene,
    fx,
    on: {
      step: (m, r) =>
        audio.step(m, world.ground.grassAt(player.pos.x, player.pos.z) > 0.7),
      jump: () => audio.jump(),
      land: (h) => {
        audio.land(h);
        if (h > 9) {
          player.state.shake = Math.min(0.8, h * 0.03);
          fx.emit(
            {
              p: player.pos,
              spread: 2.4,
              flat: 0.15,
              color: "#d8c8a6",
              size: 0.4,
              grow: 2.5,
              life: 0.9,
              a: 0.35,
              drag: 3,
            },
            14,
          );
        }
      },
      ignite: () => audio.ignite(),
      cut: () => audio.cut(),
      chute: (open, how) => {
        ui.chute(open);
        audio.chute(open, how);
      },
      mode: (m) => ui.mode(m),
      bell: () => audio.bell(),
      bump: () => audio.clank(1),
      say: (t) => ui.toast(t),
    },
  });
  const rec = (id, o) => {
      const b = buildings.byId.get(id);
      return b ? { x: b.cx, y: b.base, z: b.cz, ...o } : null;
    },
    at = (x, z, o) => ({ x, z, y: heightAt(x, z), ...o });
  S.hall = rec("w44635068");
  S.auditorium = rec("w30086742");
  S.ath = rec("r364267");
  S.sfl = rec("w44635080");
  S.ann = rec("w44635014");
  S.mall = at(-50, -70);
  S.olive = at(200, 104);
  S.pond ||= at(-18, 98);
  const turtles = createTurtles(scene, land, fx, audio),
    students = createStudents(
      scene,
      data,
      heightAt,
      player.floorAt,
      phone ? 8 : 18,
      fx,
    ),
    parrots = createParrots(scene, audio);
  const START = at(-50, -27, { yaw: 0 }),
    OLIVE = S.oliveWest || at(132, 104, { yaw: -Math.PI / 2 }),
    squirrels = createSquirrels(
      scene,
      trees,
      heightAt,
      inBuilding,
      START,
      phone ? 10 : 22,
      fx,
      audio,
    );
  game = createGame({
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
  });
  game.setGhost(
    (() => {
      const c = createCharacter(
        { skin: 5, hair: 0, style: 5, top: 7, bottom: 2 },
        { pack: false },
      );
      scene.add(c.rig);
      return c;
    })(),
  );
  ui.journal(TASKS, game.done);
  ui.modes((m) => {
    acted();
    if (m === "fly")
      player.setMode(player.state.mode === "fly" ? "walk" : "fly");
    else player.setMode(m);
  });
  ui.paintMap(world, data);
  player.go(START.x, START.z);
  player.look(START.yaw, 0); // the first visit: the south end of Beckman Mall, looking up the lawn at the auditorium
  // Later visits carry on where the last one stopped, on foot: on the same roof, or on the ground below if you left in mid-air.
  {
    const l = store("at", null);
    if (
      l &&
      ["x", "y", "z", "yaw", "pitch"].every((k) => Number.isFinite(l[k])) &&
      Math.max(Math.abs(l.x), Math.abs(l.z)) < 705
    ) {
      player.go(l.x, l.z, player.floorAt(l.x, l.z, l.y));
      player.state.ground = true;
      player.look(l.yaw, Math.max(-0.5, Math.min(0.3, l.pitch)));
    }
  }
  const remember = () => {
    if (mode !== "play") return;
    const p = player.pos,
      s = player.state,
      r = (v) => +v.toFixed(2);
    keep("at", {
      x: r(p.x),
      y: r(p.y),
      z: r(p.z),
      yaw: r(s.camYaw),
      pitch: r(s.camPitch),
    });
  };
  ui.mode("walk");
  env.onThunder = () => audio.thunder();

  // ---- quality: presets, and Auto that steers resolution by real frame times
  const Q = {
      low: { px: 0.9e6, dpr: 1, fx: false, ms: 0, grass: false, far: 0.6 },
      medium: { px: 2.1e6, dpr: 1.6, fx: true, ms: 2, grass: true, far: 0.8 },
      high: { px: 4.2e6, dpr: 2, fx: true, ms: 4, grass: true, far: 1 },
    },
    q = {
      want: store("quality", "auto"),
      now: "",
      scale: 1,
      acc: 0,
      n: 0,
      good: 0,
      hold: 2,
      top: null,
    };
  const size = () => {
    const w = innerWidth || 1280,
      h = innerHeight || 720,
      p = Q[q.now];
    let d = Math.min(devicePixelRatio || 1, p.dpr, phone ? 1.6 : 9) * q.scale;
    d = Math.min(d, Math.sqrt(p.px / (w * h)));
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(w * d), Math.round(h * d), false);
    post.resize(
      Math.round(w * d),
      Math.round(h * d),
      phone ? Math.min(2, p.ms) : p.ms,
      Math.max(1.3, d * (phone ? 1.15 : 1.45)),
    );
    fx.setHeight(h * d * 0.9);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const preset = (k) => {
    if (q.now === k) return;
    q.now = k;
    const p = Q[k];
    post.effects = p.fx;
    world.grass.on = p.grass;
    trees.setDetail(p.far, p.ms > 0);
    size();
  };
  const quality = (v) => {
    q.want = v;
    q.scale = 1;
    q.now = "";
    preset(v === "auto" ? (phone ? "medium" : "high") : v);
  };
  quality(params.get("q") || q.want);
  addEventListener("resize", size);
  // Auto: step down while frames are slow, back up when there is room. If the lowest setting is no faster, the display is
  // capped (battery saver, a 30 Hz screen), not the GPU: go back to the best picture and leave it alone for a while.
  const ORDER = ["low", "medium", "high"],
    steer = (ms) => {
      if (q.want !== "auto" || document.hidden || ms > 250) return;
      q.acc += ms;
      if (++q.n < 50) return;
      const a = q.acc / q.n;
      q.acc = q.n = 0;
      if (q.hold > 0) {
        q.hold--;
        return;
      }
      if (a > 20.5) {
        q.good = 0;
        q.top ||= { ms: a, now: q.now, scale: q.scale };
        if (q.scale > 0.7) {
          q.scale = Math.max(0.64, q.scale * 0.84);
          size();
        } else if (q.now !== "low") {
          q.scale = 0.85;
          preset(ORDER[ORDER.indexOf(q.now) - 1]);
        } else if (a > q.top.ms * 0.85) {
          q.scale = q.top.scale;
          preset(q.top.now);
          size();
          q.top = null;
          q.hold = 900;
        }
      } else if (a < 17.4 && ++q.good > 8) {
        q.good = 0;
        if (q.scale < 1) {
          q.scale = Math.min(1, q.scale * 1.12);
          size();
        } else if (q.top && q.now !== q.top.now) {
          q.scale = 0.85;
          q.top = null;
          preset(ORDER[ORDER.indexOf(q.now) + 1]);
          q.hold = 2;
        }
      }
    };

  const tv = new THREE.Vector3();
  // ---- where am I
  const NEW = [
    ["Avery House", "r364262", S.avery, "Avery"],
    ["Page House", "w32735362", S.page, "Page"],
    ["Lloyd House", "w32735342", S.lloyd, "Lloyd"],
    ["Venerable House", "w32735305", S.venerable, "Venerable"],
    ["Fleming Hovse", "r10129302", S.fleming, "Fleming"],
    ["Ricketts Hovse", "r10130305", S.ricketts, "Ricketts"],
    ["Dabney Hovse", "w32735459", S.dabney, "Dabney"],
    ["Blacker Hovse", "w32735471", S.blacker, "Blacker"],
    ["Bechtel Residence", "r9162392", S.bechtel],
    ["Beckman Institute", "r333928", S.beckmanInstitute],
    [
      "Resnick Sustainability Institute",
      "w1478497309",
      S.resnick,
      "Resnick Institute",
    ],
    ["Moore Laboratory", "w30086749", S.moore],
    ["Ramo Auditorium", "w30086730", S.ramo],
    ["Chen Neuroscience Building", "w1047787606", S.chen, "Chen Neuroscience"],
    [
      "The Mabel and Arnold Beckman Laboratories of Behavioral Biology",
      "w30086726",
      S.beckmanLabs,
      "Beckman Labs",
    ],
    [
      "Cahill Center for Astronomy and Astrophysics",
      "w44634973",
      S.cahill,
      "Cahill Center",
    ],
    [
      "Broad Center for the Biological Sciences",
      "w30086690",
      S.broad,
      "Broad Center",
    ],
    ["Browne Dining Hall", "w45094662", S.browne],
    [
      "Parsons-Gates Hall of Administration",
      "w44635027",
      S.parsonsGates,
      "Parsons-Gates",
    ],
    ["Dabney Hall", "w44635060", S.dabneyHall],
    [
      "Norman Bridge Laboratory of Physics",
      "w123323785",
      S.bridge,
      "Bridge Lab",
    ],
    [
      "Ronald and Maxine Linde Hall of Mathematics and Physics",
      "w44635057",
      S.linde,
      "Linde Hall",
    ],
    ["Braun Athletic Center", "w44634950"],
    ["Brown Gym", "w44634949"],
  ];
  const named = data.areas
      .filter((a) => a.name && a.k !== "campus" && a.k !== "water")
      .map((a) => ({ name: a.name, r: a.rings.map(toPts) }))
      .map((a) => ({ ...a, s: Math.abs(area(a.r[0])) }))
      .sort((a, b) => a.s - b.s),
    walks = data.named.map((w) => ({
      name: w.name,
      p: toPts(w.p),
      foot: /foot|cycle|pedes|path/.test(w.k),
    })),
    BANNERS = new Set([...MAIN, ...HOMES]),
    REACH = (n) => (MAIN.has(n) ? 20 : HOMES.has(n) ? 10 : 7);
  let placeT = 0,
    here = "",
    shown = {},
    bound = "";
  const place = (t) => {
    if (t < placeT) return;
    placeT = t + 0.35;
    const p = player.pos;
    let n = "",
      big = "",
      bn = 1;
    if (p.y - heightAt(p.x, p.z) < 55) {
      let wall = "",
        bd = 7;
      for (const b of buildings.records) {
        const far = REACH(b.name);
        if (
          !b.name ||
          p.x < b.box[0] - far ||
          p.x > b.box[2] + far ||
          p.z < b.box[1] - far ||
          p.z > b.box[3] + far
        )
          continue;
        let d = 1e9;
        if (inside(b.rings, p.x, p.z)) d = 0;
        else
          for (const r of b.rings)
            for (let i = 0; i < r.length; i++)
              d = Math.min(
                d,
                Math.sqrt(
                  closest(p.x, p.z, ...r[i], ...r[(i + 1) % r.length])[2],
                ),
              );
        if (d < bd) {
          bd = d;
          wall = b.name;
        }
        if (
          HOMES.has(b.name) &&
          p.x > b.box[0] &&
          p.x < b.box[2] &&
          p.z > b.box[1] &&
          p.z < b.box[3]
        )
          d = Math.min(d, far * 0.95);
        /* in its courtyard */ if (BANNERS.has(b.name) && d / far < bn) {
          bn = d / far;
          big = b.name;
        }
      }
      if (game.inAlley > 0.5) n = "Murder Alley";
      else if (
        S.redDoor &&
        Math.hypot(S.redDoor.x - p.x, S.redDoor.z - p.z) < 11
      )
        n = "Red Door Cafe";
      else {
        n = wall;
        if (!n) {
          let wd = 6;
          for (const w of walks)
            for (let i = 0; i + 1 < w.p.length; i++) {
              const d = Math.sqrt(
                closest(p.x, p.z, ...w.p[i], ...w.p[i + 1])[2],
              );
              if (d < (w.foot ? wd : wd + 1)) {
                wd = d;
                n = w.name;
              }
            }
        }
        if (!n) n = named.find((a) => inside(a.r, p.x, p.z))?.name || "";
        if (
          S.pond &&
          Math.hypot(S.pond.x - p.x, S.pond.z - p.z) < 20 &&
          p.y < heightAt(p.x, p.z) + 8
        )
          n = "Throop Memorial Garden";
      }
    }
    ui.place(n);
    if (BANNERS.has(n)) big = n;
    n = big;
    if (BANNERS.has(bound)) {
      here = n;
      n = bound;
      shown[n] = t;
      ui.banner(n);
    } else if (n !== here) {
      here = n;
      if (n && !(t - shown[n] < 150)) {
        shown[n] = t;
        ui.banner(n);
      }
    }
    bound = "";
  }; // bound: the place picked on the map, named on arrival even from across the lawn

  // ---- menus
  let tipT = 0;
  const acted = (input.onUse = () => {
    if (tipT > 0) {
      tipT = 0;
      ui.tips(false);
    }
  });
  $("#prompt").addEventListener("click", acted); // the controls bar: ten seconds, or until the first thing you do (looking round does not count)
  const begin = () => {
    mode = "play";
    $("#hud").hidden = false;
    document.body.classList.add("playing");
    $("#touch").hidden = !isTouch;
    input.clear();
    input.enabled = true;
    loading.done(player.pos.x, player.pos.z);
    $("#hint").hidden = isTouch;
    ui.tips(true);
    tipT = 11;
  }; // the first second is the loading screen fading
  // browsers hold back sound and the mouse until you click or press something
  for (const n of ["pointerdown", "pointerup", "keydown"])
    addEventListener(n, () => audio.start(), { once: true, capture: true });
  for (const [o, n] of [
    [canvas, "mousedown"],
    [document, "pointerlockchange"],
  ])
    o.addEventListener(
      n,
      () => {
        $("#hint").hidden = true;
      },
      { once: true },
    );
  const settings = {
    env,
    get: (k) =>
      k === "quality" ? q.want : k === "sens" ? input.sens : audio.vol[k],
    set(k, v) {
      keep(k, v);
      if (k === "quality") quality(v);
      else if (k === "sens") input.sens = v;
      else if (k === "clock") env.rate = v ? 1 / 60 : 0;
      else audio.set(k, v);
    },
    weather(k) {
      env.auto = k === "auto";
      if (k !== "auto") sky.setWeather(k);
    },
  };
  const dress = (L) => {
    character.dress(L);
    keep("look", L);
  };
  let studio = null; // { yaw, d, full, cut } while the appearance sheet is open
  const go = (k) => {
    const back = (r) => {
      if (!r) pause();
    };
    if (k === "play") {
      ui.close();
      input.lock();
    } else if (k === "journal") ui.showJournal(back);
    else if (k === "keys") ui.showKeys(back);
    else if (k === "settings") ui.showSettings(settings, back);
    else if (k === "map") showMap();
    else if (k === "look") {
      const face = player.state.yaw,
        full = innerWidth > 720 ? 3.5 : 6.1;
      player.state.frozen = true;
      player.vel.set(0, 0, 0);
      if (player.state.mode !== "walk" && player.state.ground)
        player.setMode("walk");
      studio = {
        ...player.stage(full, trees.pts, land.group),
        full,
        cut: true,
      };
      player.state.yaw = studio.yaw;
      ui.showLook(look, dress, () => {
        studio = null;
        camera.clearViewOffset();
        player.state.yaw = face;
        player.state.frozen = false;
        input.lock();
      });
    }
  };
  const pause = () => ui.showPause(go),
    PLACES = [
      ["Caltech Hall", S.elevator || S.hall, at(-105, 102.5)],
      ["Throop Memorial Garden", S.pond, at(-13, 110)],
      ["Beckman Auditorium", S.mallView || S.auditorium, S.auditorium],
      ["The Athenaeum", S.athCourt || S.ath, S.ath],
      ["Olive Walk", OLIVE, S.olive],
      ["Fleming Cannon", S.cannon],
      ["Red Door Cafe", S.redDoor],
      ["Annenberg Center", S.annenberg || S.ann, S.ann],
      ["Sherman Fairchild Library", S.fairchild || S.sfl, S.sfl, "SFL"],
      ["Beckman Mall", { ...at(-50, -32), yaw: 0 }, S.mall],
      ...NEW.map(([n, id, spot, short]) => [n, spot || id, rec(id), short]),
      ["North Field", at(-159, 396, { yaw: 0 }), at(-159, 340)],
      ["Track", at(-150, 474, { yaw: Math.PI }), at(-141, 513)],
    ].filter((p) => p[1]);
  const isFree = (x, z) =>
    [
      [0, 0],
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ].every(
      ([i, j]) =>
        !buildings.grid
          .at(x + i, z + j)
          .some((b) => inside(b.rings, x + i, z + j)),
    );
  const free = (x, z) => {
    for (let k = 0, a = 0; k < 9000; k++, a += 0.61) {
      const r = Math.sqrt(k) * 0.7,
        u = x + Math.cos(a) * r,
        w = z + Math.sin(a) * r;
      if (isFree(u, w)) return [u, w];
    }
    return [x, z];
  };
  const places = listPlaces({
    data,
    records: buildings.records,
    spots: [...PLACES, ["Turtle Pond", S.pond]],
    isFree,
    lim: 700,
  });
  const travel = (to) =>
    ui.fade(() => {
      const s = to.spot || to.go?.() || to;
      if (player.state.mode === "fly") player.setMode("walk");
      const [a, b] = free(
        ...(s === S.pond || s === S.cannon ? [s.x - 6, s.z + 3] : [s.x, s.z]),
      );
      player.go(a, b);
      bound = to.name || "";
      placeT = 0;
      if (s === S.cannon || s === S.pond)
        player.look(Math.atan2(-(s.x - a), -(s.z - b)), -0.15);
      else if (s.yaw !== undefined) player.look(s.yaw, s.pitch ?? -0.08);
      ui.close();
      input.lock();
    });
  const showMap = () =>
    ui.showMap(PLACES, places, player.pos, player.state.yaw, travel);
  $("#b-menu").onclick = pause;
  $("#mini").onclick = showMap;
  ui.onSheet = (o) => {
    if (o) acted();
    input.enabled = mode === "play" && !o;
    input.clear();
    $("#hud").classList.toggle(
      "off",
      o && !$("#sheet").classList.contains("menu"),
    );
  };
  document.addEventListener("pointerlockchange", () => {
    if (
      !document.pointerLockElement &&
      mode === "play" &&
      !ui.isOpen &&
      document.hasFocus() &&
      !isTouch
    )
      pause();
  });
  addEventListener("keydown", (e) => {
    if (e.code === "Escape" && mode === "play" && !document.pointerLockElement)
      ui.isOpen ? ui.close() : pause();
    else if (e.code === "Escape" && ui.isOpen) ui.close();
    else if (
      ui.isOpen &&
      mode === "play" &&
      (e.code === "KeyJ" || e.code === "KeyM") &&
      !e.repeat
    )
      ui.close();
  });
  document.querySelectorAll("#touch button").forEach((b) => {
    b.onpointerdown = (e) => {
      e.preventDefault();
      acted();
      b.setPointerCapture?.(e.pointerId);
      if (b.dataset.tap) input.press(b.dataset.tap);
      if (b.dataset.hold) input.held[b.dataset.hold] = true;
    };
    b.onpointerup = b.onpointercancel = () => {
      if (b.dataset.hold) input.held[b.dataset.hold] = false;
    };
  });
  document.addEventListener("visibilitychange", () => {
    audio.suspend(document.hidden);
    if (document.hidden) remember();
  });
  addEventListener("pagehide", remember);

  // ---- the loop
  const stick = $("#stick"),
    eyeDir = new THREE.Vector3(),
    focus = new THREE.Vector3();
  let t = 0,
    chirp = 2,
    hud = 0,
    saveT = 1,
    fade = 1,
    info = {};
  const frame = (dt) => {
    t += dt;
    lights.begin();
    stir.begin();
    const playing = mode === "play",
      busy = ui.isOpen && !studio;
    let thrust = 0;
    if (studio) {
      player.update(dt);
      const p = player.pos,
        y = player.state.yaw - 0.35 + Math.sin(t * 0.25) * 0.22,
        wide = innerWidth > 720,
        d = studio.d,
        fov = Math.min(80, 2 * Math.atan((0.344 * studio.full) / d) * 57.3);
      tv.set(p.x - Math.sin(y) * d, p.y + 1.0, p.z - Math.cos(y) * d);
      camera.position.lerp(tv, studio.cut ? 1 : 1 - Math.exp(-dt * 7));
      camera.fov = fov;
      studio.cut = false;
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        wide ? 203 : 0,
        wide ? 0 : innerHeight * 0.26,
        innerWidth,
        innerHeight,
      );
      camera.lookAt(p.x, p.y + 0.72, p.z);
      character.rig.visible = true;
    } else {
      if (!busy) thrust = player.update(dt);
      if (input.hit("use")) ui.use();
      if (input.hit("journal")) ui.showJournal(() => input.lock());
      if (input.hit("map")) showMap();
    }
    const p = player.pos;
    if (playing && !busy && player.state.mode === "fly")
      lights.add(
        p.x,
        p.y - 0.5,
        p.z,
        8,
        [1.9, 1.05, 0.42],
        (0.2 + 0.8 * U.uNight.value) *
          (0.55 + thrust * 0.6 + Math.random() * 0.12),
      );
    focus.copy(p);
    if (player.state.ground && overWater(p.x, p.z, p.y))
      stir.add(p.x, p.z, 0.15 + player.state.speed * 0.2);
    if (!busy) {
      game.update(dt, t);
      turtles.update(dt, focus, () => game.eat());
      squirrels.update(dt, p, player.state.speed > 4.4);
      students.update(dt, focus);
      for (const u of land.updates) u(dt, t);
    }
    parrots.update(dt, camera.position, 1 - U.uNight.value);
    sky.update(dt, camera.position);
    camera.updateMatrixWorld();
    fx.update(dt, env, camera.position, heightAt);
    trees.update(camera);
    world.grass.update(p);
    lights.end();
    shadows.update(focus, camera, t < 0.5);
    fade += (1 - game.inAlley * 0.16 - fade) * Math.min(1, dt * 2);
    post.out.uniforms.uFade.value = Math.min(1, fade + 0.0);
    info = post.render(scene, camera, sky.dome.material.uniforms.uSunPos.value);
    if (playing) {
      ui.prompt(busy ? null : game.prompt());
      place(t);
      ui.tick(dt, camera);
      if ((saveT -= dt) < 0) {
        saveT = 1;
        remember();
      }
      if ((hud -= dt) < 0) {
        hud = 0.066;
        ui.minimap(
          p,
          player.state.yaw,
          player.state.camYaw,
          player.state.speed,
        );
        ui.clock(env.hour, env.weather);
      }
      const s = input.stick;
      stick.hidden = !s;
      if (s) {
        stick.style.left = s.x + "px";
        stick.style.top = s.y + "px";
        const l = Math.hypot(s.dx, s.dy),
          k = Math.min(1, 46 / (l || 1));
        stick.firstChild.style.transform = `translate(${s.dx * k}px, ${s.dy * k}px)`;
      }
    }
    audio.loops({
      jet:
        playing && player.state.mode === "fly" && !busy
          ? 0.3 + thrust * 0.7
          : 0,
      rain: env.rain,
      wind: env.now.wind,
      speed: playing ? player.vel.length() : 0,
      hum: game.inAlley,
    });
    if ((chirp -= dt) < 0) {
      chirp = 1.5 + Math.random() * 6;
      if (U.uNight.value < 0.5 && env.rain < 0.2)
        audio.chirp(0.4 + Math.random() * 0.6);
    }
  };
  window.toolkit = {
    THREE,
    renderer,
    scene,
    camera,
    player,
    world,
    sky,
    env,
    game,
    ui,
    props,
    character,
    students,
    squirrels,
    turtles,
    post,
    fx,
    input,
    places,
    travel,
    go: (x, z, y) => player.go(x, z, y),
    look: (a, b) => player.look(a, b),
    step(n = 1, dt = 1 / 30) {
      for (let i = 0; i < n; i++) frame(dt);
      return {
        pos: player.pos.toArray().map((v) => +v.toFixed(2)),
        mode: player.state.mode,
        ...info,
      };
    },
    weather(w) {
      env.auto = false;
      sky.setWeather(w, true);
    },
    info: () => ({
      ...land.stats,
      buildings: buildings.stats,
      trees: trees.stats,
      lamps: props.lamps.length,
      q: { ...q },
      size: [canvas.width, canvas.height],
      gl: renderer.getContext().getError(),
      ...info,
    }),
    async snap(name, n = 4) {
      this.step(n);
      const b = await new Promise((r) => canvas.toBlob(r));
      await fetch(`/__snap/${name}.png`, { method: "POST", body: b });
      return `.snaps/${name}.png`;
    },
    bench(n = 60) {
      const gl = renderer.getContext(),
        px = new Uint8Array(4),
        ms = [];
      for (let i = 0; i < n + 5; i++) {
        const a = performance.now();
        frame(1 / 60);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (i > 4) ms.push(performance.now() - a);
      }
      ms.sort((a, b) => a - b);
      return {
        ms: +ms[n >> 1].toFixed(2),
        p90: +ms[(n * 0.9) | 0].toFixed(2),
        ...info,
        size: [canvas.width, canvas.height],
      };
    },
  };
  await loading.step("frame");
  frame(1 / 60);
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 16));
    frame(1 / 60);
  }
  begin(); // the first frames compile every shader: do it behind the model
  let last = 0;
  renderer.setAnimationLoop((now) => {
    const ms = last ? Math.max(0, now - last) : 16;
    last = now; // not performance.now(): the first frame can be stamped before it
    if (window.toolkit.paused) return;
    steer(ms);
    if (tipT > 0 && (tipT -= Math.min(1, ms / 1000)) <= 0) ui.tips(false);
    try {
      frame(Math.min(0.1, ms / 1000));
    } catch (e) {
      renderer.setAnimationLoop(null);
      console.error(e);
      crash("Something broke. Press Retry to start again.");
      keep("at", null);
    }
  }); // in case it was the place that broke it, start afresh
}
main().catch((e) => {
  console.error(e);
  fail(
    /^data|fetch|network|load/i.test(e.message)
      ? "Could not load the campus. Check your connection, then press Retry."
      : "Could not start. Press Retry to try again.",
  );
});
