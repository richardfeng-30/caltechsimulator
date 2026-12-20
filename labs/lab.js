// Local tuning page: the world with a free camera, no game. window.toolkit drives it.
import * as THREE from "three";
import { createWorld } from "../src/world.js";
import { createSky, WEATHER } from "../src/sky.js";
import { createShadows } from "../src/shadow.js";
import { createPost } from "../src/post.js";
const q = new URLSearchParams(location.search),
  W = +(q.get("w") || 1280),
  H = +(q.get("h") || 720);
const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("view"),
  powerPreference: "high-performance",
});
renderer.info.autoReset = true;
renderer.toneMapping = THREE.NoToneMapping;
renderer.setPixelRatio(1);
renderer.setSize(W, H);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(50, W / H, 0.3, 9500),
  post = createPost(renderer);
post.resize(W, H, 4);
const [data, roofs] = await Promise.all(
  ["caltech", "roofs"].map((n) =>
    fetch(`../data/${n}.json`).then((r) => r.json()),
  ),
);
const world = await createWorld({
    data,
    roofs,
    renderer,
    scene,
    only: q.get("only")?.split(","),
  }),
  sky = createSky(scene),
  shadows = createShadows(renderer, scene, 2048);
sky.env.rate = 0;
sky.env.auto = false;
sky.env.hour = 16.2;
const at = new THREE.Vector3(0, 2, 0),
  focus = new THREE.Vector3();
camera.position.set(40, 30, 60);
function frame(dt = 1 / 30) {
  camera.lookAt(at);
  camera.updateMatrixWorld();
  sky.update(dt, camera.position);
  world.trees.update(camera, true);
  focus.copy(camera.position);
  const d = focus.distanceTo(at);
  focus.lerp(at, Math.min(1, 60 / d));
  world.grass.update(focus);
  shadows.update(focus, camera, true);
  return post.render(scene, camera, sky.dome.material.uniforms.uSunPos.value);
}
let last;
window.toolkit = {
  THREE,
  scene,
  camera,
  world,
  sky,
  WEATHER,
  renderer,
  frame,
  info: () => ({
    ...world.land.stats,
    ...last,
    gl: renderer.getContext().getError(),
  }),
  view(p, t, hour, weather) {
    camera.position.set(...p);
    at.set(...t);
    if (hour != null) sky.env.hour = hour;
    if (weather) sky.setWeather(weather, true);
    frame();
    last = frame();
    return this.info();
  },
  async snap(name) {
    last = frame();
    const b = await new Promise((r) => renderer.domElement.toBlob(r));
    await fetch(`/__snap/${name}.png`, { method: "POST", body: b });
    return `.snaps/${name}.png`;
  },
};
frame();
document.title = "lab ready";
