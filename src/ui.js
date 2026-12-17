// ui.js: HUD, sheets (pause, journal, map, character, settings, controls) and the painted minimap. One font, one ink.
import * as THREE from "three";
import { palette } from "./look.js";
import { toPts } from "./geom.js";
import { LOOKS } from "./character.js";
import { WEATHER } from "./sky.js";
import { MODES } from "./player.js";
import { searchPlaces } from "./places.js";

// 24 px line icons for the ways to get around
const ICON = {
  walk: '<circle cx="13" cy="3.6" r="1.7" class="f"/><path d="M12.4 8 11 14l3.2 3 1.3 4.5M11 14l-1.2 3.6L7 21.5M12.4 8 8.6 9.8 7.2 13M12.4 8l2.4 3.2 3 1"/>',
  skip: '<circle cx="13.2" cy="3.2" r="1.7" class="f"/><path d="M12.6 7.2 11.4 12.6l4.6.2-.4 4.2M11.4 12.6l-2.2 3.6-4 .4M12.6 7.2 8.4 7 6.2 3.8M12.6 7.2l4 1.2 3-2.4M7 21.4h9"/>',
  bike: '<circle cx="5.4" cy="16.4" r="3.8"/><circle cx="18.6" cy="16.4" r="3.8"/><path d="M5.4 16.4h6.4L16 9.8H8.6zM8.6 9.8l3.2 6.6M18.6 16.4 15.6 6.2h2.6M8.6 9.8 8 7.6M6.2 7.6h3.4"/>',
  scooter:
    '<circle cx="5" cy="18.6" r="2.2"/><circle cx="18.8" cy="18.6" r="2.2"/><path d="M7.2 18.6h5.4c1.6-.2 3-1.8 4.2-4.8M18.2 16.4 15 4h-3.4"/>',
  fly: '<path d="M12 2.2c2.8 2.4 4 5.4 4 8.8v5H8v-5c0-3.4 1.2-6.4 4-8.8zM8 11.4l-3.4 3.8v3.2L8 16M16 11.4l3.4 3.8v3.2L16 16M10 19v1.6M12 19v3M14 19v1.6"/><circle cx="12" cy="9.2" r="1.5"/>',
};
const $ = (s) => document.querySelector(s),
  el = (t, p = {}, ...kids) => {
    const e = Object.assign(document.createElement(t), p);
    e.append(...kids);
    return e;
  };
export function createUI({ audio, touch }) {
  const ui = {},
    banner = $("#banner"),
    toast = $("#toast"),
    prompt = $("#prompt"),
    say = $("#say"),
    sheet = $("#sheet"),
    body = $("#body"),
    head = $("#sheet h2");
  let bt,
    tt,
    act = null,
    sayT = 0,
    sayAt = null,
    onClose = null;
  ui.banner = (a) => {
    banner.textContent = a;
    banner.classList.add("on");
    clearTimeout(bt);
    bt = setTimeout(() => banner.classList.remove("on"), 3400);
  };
  ui.toast = (a, b = "") => {
    toast.children[0].textContent = a;
    toast.children[1].textContent = b;
    toast.classList.add("on");
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove("on"), 4600);
  };
  ui.hint = (t) => ui.toast(touch ? t.replace("press E", "tap the button") : t);
  ui.prompt = (p) => {
    act = p;
    prompt.hidden = !p;
    if (p && prompt.lastChild.textContent !== p.label)
      prompt.lastChild.textContent = p.label;
  };
  ui.use = () => {
    if (act) {
      const a = act;
      act = null;
      a.run();
    }
  };
  prompt.onclick = (e) => {
    e.stopPropagation();
    ui.use();
  };
  ui.timer = (t) => {
    const e = $("#timer");
    e.hidden = t === null;
    if (t !== null) e.textContent = t.toFixed(1);
  };
  ui.say = (t, rig) => {
    say.textContent = t;
    say.hidden = false;
    sayT = 3.6;
    sayAt = rig;
  };
  ui.fade = (f) => {
    $("#fade").classList.add("on");
    setTimeout(() => {
      f();
      setTimeout(() => $("#fade").classList.remove("on"), 160);
    }, 330);
  };

  // ---- the controls, laid out along the bottom as the game starts
  const tips = $("#tips");
  for (const [keys, t] of touch
    ? [
        [["Left thumb"], "Move"],
        [["Right thumb"], "Look"],
        [["Jump", "Jump"], "Fly"],
      ]
    : [
        [["W", "A", "S", "D"], "Move"],
        [["Click"], "Look"],
        [["Shift"], "Run"],
        [["Space"], "Jump"],
        [["F"], "Fly"],
        [["E"], "Interact"],
        [["Q"], "Wave"],
        [["J"], "Journal"],
        [["M"], "Map"],
        [["Esc"], "Menu"],
      ])
    tips.append(
      el("span", {}, ...keys.map((k) => el("kbd", { textContent: k })), t),
    );
  ui.tips = (on) => {
    const room = (px) => $("#hud").style.setProperty("--tips", px + "px"); // the prompt moves up to make way
    tips.classList.toggle("out", !on);
    if (on) {
      tips.hidden = false;
      room(tips.offsetHeight + 8);
    } else
      setTimeout(() => {
        tips.hidden = true;
        room(0);
      }, 400);
  };

  const v = new THREE.Vector3();
  ui.tick = (dt, cam) => {
    if (sayT > 0) {
      sayT -= dt;
      v.copy(sayAt.position);
      v.y += 1.85;
      v.project(cam);
      say.hidden = sayT <= 0 || v.z > 1;
      const w = say.offsetWidth,
        x = Math.min(
          innerWidth - w - 8,
          Math.max(8, (v.x * 0.5 + 0.5) * innerWidth - w / 2),
        );
      say.style.transform = `translate(${x | 0}px, ${Math.max(60, (-v.y * 0.5 + 0.5) * innerHeight - say.offsetHeight - 10) | 0}px)`;
    }
  };

  const bar = $("#modes"),
    modeName = el("b"); // what you are using now, at the end of the bar
  ui.modes = (cb) => {
    for (const [m, n, k] of [
      ["walk", "Walk", 1],
      ["skip", "Skip", 2],
      ["bike", "Bike", 3],
      ["scooter", "Scooter", 4],
      ["fly", "Fly", "F"],
    ]) {
      const b = el("button", {
        title: n,
        innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[m]}</svg><small aria-hidden="true">${k}</small>`,
        onclick: () => {
          cb(m);
          b.blur();
        },
      });
      b.setAttribute("aria-label", n);
      b.dataset.m = m;
      bar.append(b);
    }
    bar.append(modeName);
    ui.mode("walk");
  };
  ui.mode = (m) => {
    for (const b of bar.querySelectorAll("button")) {
      b.setAttribute("aria-pressed", b.dataset.m === m);
      if (b.dataset.m === m) modeName.textContent = b.title;
    }
    const j = $("#touch .big");
    j.textContent = m === "fly" ? "Up" : "Jump";
    $("#touch [data-hold=down]").hidden = m !== "fly";
  };
  ui.clock = (h, w) => {
    const m = Math.floor(h * 60),
      H = Math.floor(m / 60) % 24;
    $("#clock").textContent =
      `${((H + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`;
    $("#weather").textContent = WEATHER[w].name;
  };
  let pl = "";
  ui.place = (p) => {
    if (p !== pl) {
      pl = p;
      $("#place").textContent = p;
    }
  };

  // ---- sheets
  ui.open = (title, nodes, { cls = "", close, tool, x = !!tool } = {}) => {
    if (onClose) {
      const c = onClose;
      onClose = null;
      c(true);
    }
    head.textContent = title;
    $("#sheet header .find")?.remove();
    const shutter = $("#close");
    if (tool) shutter.before(tool);
    shutter.classList.toggle("x", x);
    shutter.innerHTML = x
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
      : "Done";
    shutter.setAttribute("aria-label", x ? `Close ${title}` : "Done");
    body.replaceChildren(...[nodes].flat());
    sheet.className = cls;
    sheet.hidden = false;
    onClose = close || null;
    if (document.pointerLockElement) document.exitPointerLock();
    $("#close").focus({ preventScroll: true });
    ui.onSheet?.(true);
  };
  ui.close = () => {
    if (sheet.hidden) return;
    sheet.hidden = true;
    const c = onClose;
    onClose = null;
    ui.onSheet?.(false);
    c?.();
  };
  $("#close").onclick = () => {
    audio.ui();
    ui.close();
  };
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet && !sheet.classList.contains("side")) ui.close();
  });
  Object.defineProperty(ui, "isOpen", { get: () => !sheet.hidden });
  const row = (a, b, c, stack) =>
    el(
      "div",
      { className: "row" + (stack ? " stack" : "") },
      el(
        "div",
        {},
        el("p", { textContent: a }),
        ...(b ? [el("p", { className: "dim", textContent: b })] : []),
      ),
      c,
    );
  const seg = (opts, cur, cb) => {
    const d = el("div", { className: "seg" });
    for (const [k, n] of opts) {
      const b = el("button", {
        textContent: n,
        onclick: () => {
          for (const x of d.children) x.setAttribute("aria-pressed", x === b);
          audio.ui();
          cb(k);
        },
      });
      b.setAttribute("aria-pressed", k === cur);
      d.append(b);
    }
    return d;
  };
  const range = (min, max, step, val, cb, label) => {
    const r = el("input", {
      type: "range",
      min,
      max,
      step,
      value: val,
      oninput: () => cb(+r.value),
    });
    r.setAttribute("aria-label", label);
    return r;
  };

  let tasks = [],
    done = new Set();
  ui.journal = (t, d) => {
    tasks = t;
    done = d;
  };
  ui.showJournal = (back) =>
    ui.open(
      "Journal",
      tasks.map(([id, a, b]) =>
        el(
          "div",
          { className: "task" + (done.has(id) ? " done" : "") },
          el("i"),
          el("b", { textContent: a }),
          el("span", { textContent: b }),
        ),
      ),
      { close: back },
    );
  ui.showKeys = (back) => {
    const K = touch
      ? [
          ["Left thumb", "Move. Push past the ring to run"],
          ["Right thumb", "Look around"],
          ["Jump", "Jump. Tap again in the air to fly"],
          ["Up / Down", "Climb and sink while flying"],
          ["Bottom row", "Walk, skip, bike, scooter or fly"],
        ]
      : [
          ["W A S D", "Move"],
          ["Mouse", "Look around. Scroll to zoom"],
          ["Shift", "Run, or go faster on anything"],
          ["Space", "Jump. Press again in the air to fly"],
          ["1 2 3 4", "Walk, skip, bike, scooter"],
          ["F", "Rocket boosters on or off"],
          ["Space C", "Climb and sink while flying"],
          ["E", "Do the thing on screen"],
          ["Q", "Wave"],
          ["R", "Ring the bell"],
          ["S", "Brake. The bike and scooter roll on by themselves"],
          ["J", "Journal"],
          ["M", "Map"],
          ["Esc", "Menu"],
        ];
    const dl = el("dl", { className: "keys" });
    for (const [k, t] of K)
      dl.append(
        el(
          "dt",
          {},
          ...(touch
            ? [el("b", { textContent: k })]
            : k.split(" ").map((x) => el("kbd", { textContent: x }))),
        ),
        el("dd", { textContent: t }),
      );
    ui.open("Controls", dl, { close: back });
  };
  ui.showSettings = (S, back) => {
    const e = S.env;
    ui.open(
      "Settings",
      [
        row(
          "Quality",
          "Auto adjusts itself to stay smooth",
          seg(
            [
              ["auto", "Auto"],
              ["low", "Low"],
              ["medium", "Medium"],
              ["high", "High"],
            ],
            S.get("quality"),
            (v) => S.set("quality", v),
          ),
          1,
        ),
        row(
          "Weather",
          "",
          seg(
            [
              ["auto", "Changing"],
              ...Object.entries(WEATHER).map(([k, w]) => [k, w.name]),
            ],
            e.auto ? "auto" : e.weather,
            (k) => S.weather(k),
          ),
          1,
        ),
        row(
          "Time of day",
          "",
          range(
            0,
            23.9,
            0.1,
            e.hour,
            (h) => {
              e.hour = h;
            },
            "Time of day",
          ),
        ),
        row(
          "Let time pass",
          "A day takes 24 minutes",
          seg(
            [
              [1, "On"],
              [0, "Off"],
            ],
            e.rate ? 1 : 0,
            (v) => S.set("clock", v),
          ),
        ),
        row(
          "Sound",
          "",
          range(
            0,
            1,
            0.05,
            S.get("sfx"),
            (v) => S.set("sfx", v),
            "Sound volume",
          ),
        ),
        row(
          "Music",
          "",
          range(
            0,
            1,
            0.05,
            S.get("music"),
            (v) => S.set("music", v),
            "Music volume",
          ),
        ),
        row(
          "Look speed",
          "",
          range(
            0.4,
            2,
            0.05,
            S.get("sens"),
            (v) => S.set("sens", v),
            "Look speed",
          ),
        ),
      ],
      { close: back },
    );
  };
  ui.showLook = (look, dress, back) => {
    const S = (k, n) => {
      const d = el("div", { className: "sw" });
      LOOKS[k].forEach((c, i) => {
        const b = el("button", {
          onclick: () => {
            look[k] = i;
            for (const x of d.children) x.setAttribute("aria-pressed", x === b);
            audio.ui();
            dress(look);
          },
        });
        b.style.background = c;
        b.setAttribute("aria-label", `${n} ${i + 1}`);
        b.setAttribute("aria-pressed", look[k] === i);
        d.append(b);
      });
      return row(n, "", d, 1);
    };
    ui.open(
      "Your character",
      [
        S("skin", "Skin"),
        row(
          "Hair",
          "",
          seg(
            LOOKS.style.map((n, i) => [i, n]),
            look.style,
            (i) => {
              look.style = i;
              dress(look);
            },
          ),
          1,
        ),
        S("hair", "Hair colour"),
        S("top", "Jacket"),
        S("bottom", "Trousers"),
      ],
      { cls: "side", close: back },
    );
  };
  ui.showPause = (go) =>
    ui.open(
      "Paused",
      el(
        "div",
        { className: "pausebtns" },
        ...[
          ["play", "Keep walking"],
          ["journal", `Journal (${done.size} of ${tasks.length})`],
          ["map", "Map"],
          ["look", "Your character"],
          ["keys", "Controls"],
          ["settings", "Settings"],
        ].map(([k, n]) =>
          el("button", {
            textContent: n,
            onclick: () => {
              audio.ui();
              go(k);
            },
          }),
        ),
      ),
      { cls: "menu", x: true },
    ); // hangs under the Menu button, with the campus and the HUD still in view

  // ---- the map: painted once from the ground texture and the footprints
  const map = el("canvas", {
      width: touch ? 1024 : 2048,
      height: touch ? 1024 : 2048,
    }),
    mx = map.getContext("2d"),
    mini = $("#mini canvas"),
    mc = mini.getContext("2d");
  let F, K;
  ui.paintMap = (world) => {
    F = world.field;
    K = map.width / F.W;
    mx.drawImage(world.ground.canvas, 0, 0, map.width, map.height);
    mx.fillStyle = "rgba(255,240,208,.24)";
    mx.fillRect(0, 0, map.width, map.height);
    for (const b of world.buildings.records) {
      mx.fillStyle = b.name ? "#e9d4ad" : "#d8c6a6";
      mx.strokeStyle = "rgba(58,42,30,.45)";
      mx.lineWidth = K * 0.5;
      mx.beginPath();
      for (const r of b.plan || b.rings) {
        r.forEach((p, i) =>
          mx[i ? "lineTo" : "moveTo"]((p[0] - F.x0) * K, (p[1] - F.z0) * K),
        );
        mx.closePath();
      }
      mx.fill("evenodd");
      mx.stroke();
    }
    mx.fillStyle = "rgba(74,100,44,.5)";
    for (const t of world.trees.pts) {
      mx.beginPath();
      mx.arc((t.x - F.x0) * K, (t.z - F.z0) * K, K * 1.6, 0, 7);
      mx.fill();
    }
  };
  ui.minimap = (p, yaw, cam, speed) => {
    const n = mini.width,
      r = n / 2,
      z = n / (150 + Math.min(220, speed * 9 + Math.max(0, p.y) * 0.8));
    mc.save();
    mc.fillStyle = "#b9b27e";
    mc.fillRect(0, 0, n, n);
    mc.translate(r, r);
    mc.rotate(cam);
    mc.scale(z / K, z / K);
    mc.drawImage(map, -(p.x - F.x0) * K, -(p.z - F.z0) * K);
    mc.restore();
    mc.save();
    mc.translate(r, r);
    mc.rotate(cam - yaw);
    mc.beginPath();
    mc.moveTo(0, -15);
    mc.lineTo(11, 12);
    mc.lineTo(0, 6);
    mc.lineTo(-11, 12);
    mc.closePath();
    mc.fillStyle = palette.orange;
    mc.strokeStyle = palette.paper;
    mc.lineWidth = 5;
    mc.stroke();
    mc.fill();
    mc.restore();
  };
  // The campus, drawn once when the sheet opens, with a search box and an X in the header. go({ x, z }) or go(place).
  // spots: [name, where you arrive, where the label goes?, short label?, [dx, dz]?], the most important first.
  ui.showMap = (spots, places, p, yaw, go, back) => {
    const small = innerWidth < 720,
      [X0, Z0, MW, MH] = small
        ? [-268, -352, 622, 950]
        : [-345, -352, 735, 950]; // from Avery House down to the track
    const wide = Math.min(
        innerWidth - (small ? 64 : 84),
        (Math.max(
          240,
          Math.min(innerHeight * (small ? 0.9 : 0.94), 1180) - 108,
        ) *
          MW) /
          MH,
      ),
      D = Math.min(3, Math.max(2, devicePixelRatio || 1)),
      c = el("canvas", {
        id: "bigmap",
        width: Math.round(wide * D),
        height: Math.round((wide * D * MH) / MW),
      }),
      x = c.getContext("2d"),
      S = c.width / MW,
      fs = (small ? 11 : Math.max(11.5, Math.min(14.5, wide / 44))) * D;
    c.style.width = `${wide}px`;
    x.fillStyle = "#b9b27e";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(
      map,
      (X0 - F.x0) * K,
      (Z0 - F.z0) * K,
      MW * K,
      MH * K,
      0,
      0,
      c.width,
      c.height,
    );
    x.font = `600 ${fs}px Inter, sans-serif`;
    x.textAlign = "center";
    x.lineJoin = "round";
    const BRIEF = { "Red Door Cafe": "Red Door", "Fairchild Library": "Fairchild" }, // shorter still on a phone
      LEFT = ["Parsons-Gates", "Turtle Pond"]; // and these make room for Dabney Hall and the library
    const dot = fs * 0.24,
      taken = [],
      at = spots.map(([n, s, q = s, short, [dx, dz] = [0, 0]]) => [
        (small && BRIEF[n]) || short || n,
        (q.x - X0) * S,
        (q.z - Z0) * S,
        small ? 0 : dx * S,
        small ? 0 : dz * S,
      ]); // dx, dz: metres to slide a label off its neighbour's
    if (small)
      for (const [, a, b] of at)
        taken.push([
          a - dot * 1.1,
          b - dot * 1.1,
          a + dot * 1.1,
          b + dot * 1.1,
        ]); // on a phone every place has a dot, and its name wherever that fits
    const last = (n) => ["Fleming Cannon", "Olive Walk"].indexOf(n);
    at.sort((p, q) => last(p[0]) - last(q[0])); // where room is short, buildings are named first
    for (const [n, a, b, e, f] of at) {
      const w = x.measureText(n).width,
        m = Math.min(
          c.width - w / 2 - fs * 0.5,
          Math.max(w / 2 + fs * 0.5, a + e),
        ),
        side = w / 2 + fs * 0.55;
      let spot = null;
      for (const [u, v] of [
        ...(small ? [] : [[m, b + f]]),
        ...(small && LEFT.includes(n) ? [[a - side, b - fs * 0.1]] : []),
        [m, b + fs * 0.95],
        [m, b - fs * 0.95],
        [a + side, b],
        [a - side, b],
        [a + side, b + fs * 0.8],
        [a - side, b + fs * 0.8],
        [a + side, b - fs * 0.8],
        [a - side, b - fs * 0.8],
        [m, b + fs * 1.9],
        [m, b - fs * 1.9],
        [a + side + fs * 0.2, b + fs * 0.3],
        [m, b + fs * 2.05],
      ]) {
        const r = [
          u - w / 2 - fs * 0.12,
          v - fs * 0.52,
          u + w / 2 + fs * 0.12,
          v + fs * 0.52,
        ];
        if (
          r[0] > fs * 0.2 &&
          r[2] < c.width - fs * 0.2 &&
          !taken.some(
            (q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1],
          )
        ) {
          spot = [u, v];
          taken.push(r);
          break;
        }
      }
      if (small || !spot) {
        x.beginPath();
        x.arc(a, b, dot, 0, 7);
        x.fillStyle = palette.ink;
        x.strokeStyle = palette.paper;
        x.lineWidth = dot * 0.8;
        x.stroke();
        x.fill();
      }
      if (spot) {
        x.strokeStyle = palette.paper;
        x.lineWidth = fs * 0.3;
        x.strokeText(n, spot[0], spot[1] + fs * 0.35);
        x.fillStyle = palette.ink;
        x.fillText(n, spot[0], spot[1] + fs * 0.35);
      }
    }
    x.translate((p.x - X0) * S, (p.z - Z0) * S);
    x.rotate(-yaw);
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

    const find = el("input", {
        type: "search",
        placeholder: "Search places",
        autocomplete: "off",
        spellcheck: false,
        enterKeyHint: "go",
      }),
      list = el("ul", { id: "found", hidden: true }),
      pin = el("i", { className: "pin", hidden: true });
    let hits = [],
      on = 0,
      dismiss = false;
    for (const [k, v] of Object.entries({
      role: "combobox",
      "aria-label": "Search places",
      "aria-controls": "found",
      "aria-autocomplete": "list",
      "aria-expanded": false,
      autocapitalize: "off",
      autocorrect: "off",
    }))
      find.setAttribute(k, v);
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Places");
    const mark = (i) => {
      on = i;
      [...list.children].forEach((l, j) =>
        l.setAttribute("aria-selected", j === i),
      );
      const h = hits[i],
        l = list.children[i];
      if (h) {
        find.setAttribute("aria-activedescendant", l.id);
        l.scrollIntoView({ block: "nearest" });
      } else find.removeAttribute("aria-activedescendant");
      pin.hidden =
        !h ||
        !find.value.trim() ||
        h.x < X0 ||
        h.z < Z0 ||
        h.x > X0 + MW ||
        h.z > Z0 + MH;
      if (!pin.hidden) {
        pin.style.left = `${((h.x - X0) / MW) * 100}%`;
        pin.style.top = `${((h.z - Z0) / MH) * 100}%`;
      }
    };
    const shut = () => {
        list.hidden = pin.hidden = true;
        find.setAttribute("aria-expanded", false);
        find.removeAttribute("aria-activedescendant");
      },
      pick = (h) => {
        if (h) {
          audio.ui();
          find.blur();
          go(h);
        }
      };
    const show = () => {
      hits = searchPlaces(places, find.value);
      list.replaceChildren(
        ...hits.map((h, i) => {
          const l = el("li", {
            id: `found-${i}`,
            textContent: h.name,
            onclick: () => pick(h),
            onpointermove: (e) => {
              if (e.pointerType === "mouse" && on !== i) mark(i);
            },
          });
          l.setAttribute("role", "option");
          return l;
        }),
        ...(hits.length
          ? []
          : [el("li", { className: "none", textContent: "No places found" })]),
      );
      list.hidden = false;
      list.scrollTop = 0;
      find.setAttribute("aria-expanded", true);
      mark(0);
    };
    find.oninput = find.onfocus = show;
    find.onclick = () => {
      if (list.hidden) show();
    };
    find.onblur = shut;
    list.onpointerdown = (e) => {
      if (e.pointerType === "mouse") e.preventDefault();
    };
    list.onmousedown = (e) => e.preventDefault(); // keep the focus, and the list, while choosing
    find.onkeydown = (e) => {
      e.stopPropagation();
      const n = hits.length;
      if (e.isComposing) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (!list.hidden) pick(hits[on]);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) show();
        else if (n) mark((on + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (find.value) {
          find.value = "";
          show();
        } else if (!list.hidden) shut();
        else ui.close();
      }
    }; // J and M are letters in here
    c.onpointerdown = () => {
      dismiss = !list.hidden;
    };
    c.onclick = (e) => {
      if (dismiss) {
        dismiss = false;
        return;
      }
      const r = c.getBoundingClientRect();
      go({
        x: ((e.clientX - r.left) / r.width) * MW + X0,
        z: ((e.clientY - r.top) / r.height) * MH + Z0,
      });
    }; // a tap outside the list only closes it
    ui.open("Map", el("div", { className: "mapbox" }, c, pin), {
      cls: "map",
      close: back,
      tool: el("div", { className: "find" }, find, list),
    });
  };
  return ui;
}
