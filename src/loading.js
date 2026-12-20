// loading.js: the loading screen. A list of what is being built, over the turning model of campus (model.js).
import { createModel, modelData } from "./model.js";

const $ = (s) => document.querySelector(s),
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const paint = () =>
  new Promise((r) => {
    let done = false;
    const go = () => {
      if (!done) {
        done = true;
        r();
      }
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 90);
  }); // a hidden tab has no frames: carry on anyway
const STAGE = { buildings: "rise", landmarks: "land" };

export function createLoading() {
  const root = $("#loading"),
    rows = [...document.querySelectorAll("#steps li")],
    status = $("#status"),
    retry = $("#retry");
  let model = createModel(root, calm),
    at = null;
  retry.onclick = () => location.reload();
  const slow = setTimeout(() => {
    status.textContent = "Still building. Phones take a little longer.";
    retry.hidden = false;
  }, 15000);
  return {
    bytes(got, total) {
      $("#mb").textContent =
        `${(got / 1e6).toFixed(1)} / ${(Math.max(got, total) / 1e6).toFixed(1)} MB`;
    },
    show(data, landmarks) {
      try {
        const { pos, col, nor, ground, ...where } = modelData(data, landmarks);
        at = where;
        model?.post({ mesh: { pos, col, nor, ground } });
      } catch (e) {
        console.warn("No loading model:", e);
      }
    }, // only decoration: never stop the game for it
    trees(list) {
      const t = [];
      if (!at) return;
      for (const p of list)
        if (!at.rim(p.x, p.z)) t.push(p.x, p.z, p.s, at.on(p.x, p.z) ? 1 : 0);
      model?.post({ trees: new Float32Array(t) });
    },
    step(key) {
      const n = rows.findIndex((r) => r.dataset.s === key);
      rows.forEach((r, i) => {
        r.className = i < n ? "done" : i === n ? "now" : "";
        if (i === n) r.setAttribute("aria-current", "step");
        else r.removeAttribute("aria-current");
      });
      if (STAGE[key]) model?.post({ stage: STAGE[key] });
      return paint();
    },
    async done(x, z) {
      clearTimeout(slow);
      for (const r of rows) r.className = "done";
      model?.post({ goal: [x, z] });
      model?.post({ stage: "dive" });
      root.classList.add("gone");
      setTimeout(
        () => {
          model?.end();
          model = null;
          root.hidden = true;
        },
        calm ? 400 : 1150,
      );
    },
    fail(text) {
      clearTimeout(slow);
      status.textContent = text;
      retry.hidden = false;
      root.hidden = false;
      root.classList.remove("gone");
      root.classList.add("failed");
      if (!model) root.classList.add("late");
      retry.focus();
    },
  };
}
