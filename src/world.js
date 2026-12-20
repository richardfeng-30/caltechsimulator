// world.js: builds everything that stands still, in order, for the game (main.js) and for labs/.
import * as THREE from "three";
import { makeHeightField, buildTerrain } from "./terrain.js";
import { paintGround } from "./ground.js";
import { buildBuildings } from "./buildings.js";
import { buildTrees, buildGrass } from "./trees.js";
import { buildLandmarks, replaced } from "./landmarks/index.js";
import { waterMaterial, body } from "./water.js";
import { toPts, inside, area } from "./geom.js";
import { shrubbery } from "./shrubs.js";

const tick = () => new Promise((r) => setTimeout(r, 0));
export async function createWorld({
  data,
  roofs,
  renderer,
  scene,
  phone,
  only,
  step = tick,
}) {
  const field = makeHeightField(data.terrain),
    { heightAt } = field;
  await step("buildings");
  const buildings = buildBuildings(data, roofs, heightAt, replaced);
  scene.add(buildings.group);
  await step("landmarks");
  const land = await buildLandmarks({
    data,
    records: buildings.records,
    heightAt,
    only,
  });
  scene.add(land.group);
  for (const s of land.solids) {
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (const [x, z] of s.rings[0]) {
      x0 = Math.min(x0, x);
      z0 = Math.min(z0, z);
      x1 = Math.max(x1, x);
      z1 = Math.max(z1, z);
    }
    Object.assign(s, { box: [x0, z0, x1, z1], pitch: 0, solid: true });
    buildings.grid.add(s, x0, z0, x1, z1);
  }
  await step("ground");
  const ground = paintGround(data, field, renderer, phone, land.paint);
  scene.add(buildTerrain(field, ground));
  for (const a of data.areas)
    if (
      a.k === "water" &&
      !["Turtle Pond", "Caltech Pond", "Gene Pool"].includes(a.name)
    ) {
      // plain ponds
      const r = a.rings.map(toPts),
        V = THREE.Vector2;
      if (Math.abs(area(r[0])) > 4000) continue;
      const s = new THREE.Shape(r[0].map((p) => new V(p[0], -p[1])));
      for (const h of r.slice(1))
        s.holes.push(new THREE.Path(h.map((p) => new V(p[0], -p[1]))));
      const y = Math.max(...r[0].map((p) => heightAt(p[0], p[1]))) + 0.04;
      scene.add(
        new THREE.Mesh(
          body({ shapes: [r[0]], holes: r.slice(1), kind: 0, y })(
            new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0),
          ),
          waterMaterial(),
        ),
      );
    }
  await step("trees");
  const leafy = shrubbery(land.shrubs);
  for (const b of data.barriers)
    if (b.k === "hedge") {
      const q = toPts(b.p);
      for (let i = 0; i + 1 < q.length; i++) {
        const a = q[i],
          d = q[i + 1];
        leafy.row(
          a,
          d,
          0.75,
          Math.min(heightAt(...a), heightAt(...d)) - 0.1,
          Math.max(heightAt(...a), heightAt(...d)) + b.h,
        );
      }
    } // mapped hedges
  const trees = buildTrees(data, heightAt, buildings, ground, land, phone);
  scene.add(trees.group);
  const grass = buildGrass(heightAt, ground, phone);
  scene.add(grass.mesh);
  const inBuilding = (x, z) =>
    buildings.grid.at(x, z).some((b) => !b.solid && inside(b.rings, x, z));
  const built = (x, z) =>
    buildings.grid.at(x, z).some((b) => inside(b.rings, x, z)); // buildings, and the floors, steps and walls of landmarks
  return {
    field,
    heightAt,
    buildings,
    land,
    ground,
    trees,
    grass,
    inBuilding,
    built,
  };
}
