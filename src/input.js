// input.js: keyboard + mouse (pointer lock, or drag where lock is refused) and touch (floating stick, drag to look).
// Everything lands in one `input` object the player reads.
export const isTouch =
  matchMedia("(pointer: coarse)").matches ||
  new URLSearchParams(location.search).has("touch");
export function createInput(dom) {
  const keys = new Set(),
    hits = new Set(),
    input = {
      x: 0,
      y: 0,
      run: false,
      up: false,
      down: false,
      lookX: 0,
      lookY: 0,
      zoom: 0,
      enabled: false,
      sens: 1,
      stick: null,
      held: {},
      hit(a) {
        const h = hits.has(a);
        hits.delete(a);
        return h;
      },
      press(a) {
        hits.add(a);
      },
      clear() {
        keys.clear();
        hits.clear();
        input.held = {};
        stick = look = null;
        input.stick = null;
      },
      lock() {
        if (!isTouch) dom.requestPointerLock?.()?.catch?.(() => {});
      },
    };
  const MAP = {
      Space: "jump",
      KeyE: "use",
      KeyF: "fly",
      Digit1: "walk",
      Digit2: "skip",
      Digit3: "bike",
      Digit4: "scooter",
      KeyM: "map",
      KeyJ: "journal",
      KeyQ: "wave",
      KeyR: "bell",
    },
    MOVE = /^(Key[WASD]|Arrow\w+)$/;
  addEventListener("keydown", (e) => {
    if (!input.enabled || e.metaKey || (e.ctrlKey && e.code !== "ControlLeft"))
      return;
    if (["Space", "ArrowUp", "ArrowDown", "Tab"].includes(e.code))
      e.preventDefault();
    if (!e.repeat && MAP[e.code]) hits.add(MAP[e.code]);
    keys.add(e.code);
    if (MAP[e.code] || MOVE.test(e.code)) input.onUse?.();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());
  let drag = false,
    stick = null,
    look = null,
    pinch = 0;
  dom.addEventListener("mousedown", (e) => {
    if (!input.enabled || isTouch) return;
    drag = true;
    if (document.pointerLockElement !== dom) input.lock();
  });
  addEventListener("mouseup", () => (drag = false));
  addEventListener("mousemove", (e) => {
    if (
      !input.enabled ||
      isTouch ||
      !(drag || document.pointerLockElement === dom)
    )
      return;
    if (Math.abs(e.movementX) > 400) return;
    input.lookX += e.movementX * 0.0023 * input.sens;
    input.lookY += e.movementY * 0.0021 * input.sens;
  });
  dom.addEventListener(
    "wheel",
    (e) => {
      if (input.enabled) input.zoom += Math.sign(e.deltaY) * 0.12;
      e.preventDefault();
    },
    { passive: false },
  );
  const down = (e) => {
    if (!input.enabled || (e.pointerType === "mouse" && !isTouch)) return;
    e.preventDefault();
    dom.setPointerCapture?.(e.pointerId);
    if (e.clientX < innerWidth * 0.45 && !stick) {
      stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      input.stick = stick;
      input.onUse?.();
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  dom.addEventListener("pointerdown", down);
  dom.addEventListener("pointermove", (e) => {
    if (stick?.id === e.pointerId) {
      stick.dx = e.clientX - stick.x;
      stick.dy = e.clientY - stick.y;
    } else if (look?.id === e.pointerId) {
      input.lookX += (e.clientX - look.x) * 0.0058 * input.sens;
      input.lookY += (e.clientY - look.y) * 0.005 * input.sens;
      look.x = e.clientX;
      look.y = e.clientY;
    }
  });
  for (const n of ["pointerup", "pointercancel"])
    dom.addEventListener(n, (e) => {
      if (stick?.id === e.pointerId) stick = input.stick = null;
      if (look?.id === e.pointerId) look = null;
    });
  dom.addEventListener("contextmenu", (e) => e.preventDefault());
  const k = (...c) => c.some((x) => keys.has(x));
  input.poll = () => {
    input.x =
      (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0);
    input.y = (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0);
    input.run = k("ShiftLeft", "ShiftRight") || !!input.held.run;
    input.up = k("Space") || !!input.held.jump;
    input.down = k("KeyC", "ControlLeft") || !!input.held.down;
    if (stick) {
      const r = 52,
        l = Math.hypot(stick.dx, stick.dy),
        m = Math.min(1, l / r);
      if (l > 6) {
        input.x = (stick.dx / l) * m;
        input.y = (-stick.dy / l) * m;
        if (l > r * 1.45) input.run = true;
      }
    }
    const L = Math.hypot(input.x, input.y);
    if (L > 1) {
      input.x /= L;
      input.y /= L;
    }
  };
  return input;
}
