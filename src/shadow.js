// shadow.js: two sun shadow maps. The near one (sharp) follows the player every frame; the wide one is refreshed every
// few frames. Both move in whole texels so edges do not crawl. Only layer-1 meshes cast (look.js casts()).
import * as THREE from "three";
import { U } from "./look.js";

const BIAS = new THREE.Matrix4().set(
  0.5,
  0,
  0,
  0.5,
  0,
  0.5,
  0,
  0.5,
  0,
  0,
  0.5,
  0.5,
  0,
  0,
  0,
  1,
);
export function createShadows(renderer, scene, size) {
  const make = (half, ahead, sz) => {
    const depth = new THREE.DepthTexture(sz, sz, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    const rt = new THREE.WebGLRenderTarget(sz, sz, { depthTexture: depth });
    const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 1400);
    cam.layers.set(1);
    return { half, ahead, sz, rt, cam, depth };
  };
  const maps = [make(42, 24, size), make(270, 130, size)];
  U.uShadow0.value = maps[0].depth;
  U.uShadow1.value = maps[1].depth;
  const casters = [],
    c = new THREE.Vector3(),
    q = new THREE.Vector3(),
    f = new THREE.Vector3(),
    inv = new THREE.Quaternion();
  let n = 0;
  function draw(m, mat, focus, fwd) {
    c.copy(focus).addScaledVector(fwd, m.ahead);
    m.cam.position.copy(c).addScaledVector(U.uSunDir.value, 700);
    m.cam.lookAt(c);
    m.cam.updateMatrixWorld();
    inv.copy(m.cam.quaternion).invert();
    q.copy(c).applyQuaternion(inv); // snap to the texel grid
    const t = (2 * m.half) / m.sz,
      dx = Math.round(q.x / t) * t - q.x,
      dy = Math.round(q.y / t) * t - q.y;
    q.set(dx, dy, 0).applyQuaternion(m.cam.quaternion);
    m.cam.position.add(q);
    m.cam.updateMatrixWorld();
    mat
      .multiplyMatrices(BIAS, m.cam.projectionMatrix)
      .multiply(m.cam.matrixWorldInverse.copy(m.cam.matrixWorld).invert());
    renderer.setRenderTarget(m.rt);
    renderer.clear();
    renderer.render(scene, m.cam);
  }
  // Gathered afresh every frame: a caster drawn with its own material would read the map it is being drawn into.
  const collect = () => {
    casters.length = 0;
    scene.traverseVisible((o) => {
      if (o.isMesh && o.userData.depth) casters.push(o);
    });
  };
  return {
    update(focus, camera, force) {
      const on = (U.uShadowOn.value = U.uSunTint.value.length() > 0.12 ? 1 : 0);
      if (!on) return;
      camera.getWorldDirection(f);
      f.y = 0;
      f.normalize();
      collect();
      for (const o of casters) {
        o.userData.mat = o.material;
        o.material = o.userData.depth;
      }
      const bg = scene.background;
      scene.background = null;
      draw(maps[0], U.uShadowM0.value, focus, f);
      if (force || n++ % 5 === 0) draw(maps[1], U.uShadowM1.value, focus, f);
      for (const o of casters) o.material = o.userData.mat;
      scene.background = bg;
      renderer.setRenderTarget(null);
    },
  };
}
