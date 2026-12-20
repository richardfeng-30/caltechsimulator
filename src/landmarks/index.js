// landmarks/index.js: hand-built places. Each file default-exports build(ctx) and returns a THREE.Object3D in world
// metres. See README.md here for the contract. A builder that throws is reported, never silently dropped.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { palette, paint, solidMaterial, casts } from "../look.js";
import { waterMaterial, body, spray, landing, tiles } from "../water.js";
import { area, inside, closest } from "../geom.js";
import { shrubbery } from "../shrubs.js";

// file -> OSM ids of the extruded buildings it replaces
export const LANDMARKS = {
  "caltech-hall": ["w44635068"],
  "turtle-pond": [],
  "beckman-auditorium": ["w30086742"],
  "beckman-mall": [],
  athenaeum: ["r364267"],
  "olive-walk": [],
  "red-door": ["w726013375"],
  annenberg: ["w44635014"],
  "fairchild-library": ["w44635080"],
  "murder-alley": [],
  "south-houses": ["r10129302", "r10130305", "w32735459", "w32735471"],
  "north-houses": ["w32735362", "w32735342", "w32735305"],
  avery: ["r364262"],
  moore: ["w30086749"],
  "beckman-institute": ["r333928"],
  bechtel: ["r9162392"],
  chen: ["w1047787606"],
  resnick: ["w1478497309"],
  ramo: ["w30086730"],
  "beckman-labs": ["w30086726"],
  cahill: ["w44634973"],
  broad: ["w30086690"],
  browne: ["w45094662"],
  "parsons-gates": ["w44635027"],
  "dabney-hall": ["w44635060"],
  bridge: ["w123323785", "w123323786", "w123323788"],
  linde: ["w44635057"],
};
export const replaced = new Set(Object.values(LANDMARKS).flat());

export async function buildLandmarks({ data, records, heightAt, only }) {
  const group = new THREE.Group(),
    byId = new Map(records.map((r) => [r.id, r])),
    built = {},
    failed = {},
    out = {
      trees: [],
      paint: [],
      keep: [],
      solids: [],
      lamps: [],
      spots: {},
      updates: [],
      shrubs: [],
    },
    leafy = shrubbery(out.shrubs);
  await Promise.all(
    Object.entries(LANDMARKS).map(async ([name, ids]) => {
      if (only && !only.includes(name)) return;
      try {
        const { default: build } = await import(`./${name}.js`);
        const obj = build({
          THREE,
          data,
          records,
          byId,
          building: byId.get(ids[0]),
          heightAt,
          palette,
          paint,
          mergeGeometries,
          area,
          inside,
          closest,
          material: solidMaterial(true),
          water: waterMaterial(),
          body,
          spray,
          landing,
          tiles,
          casts,
          leafy,
        });
        obj.name = `landmark:${name}`;
        group.add(obj);
        let tris = 0,
          calls = 0;
        obj.traverse((o) => {
          if (o.isMesh) {
            calls++;
            const g = o.geometry;
            tris +=
              ((g.index ? g.index.count : g.attributes.position.count) / 3) *
              (o.count ?? 1);
            if (o.material.userData.water) {
              o.frustumCulled = false;
              o.onAfterRender = () => {
                o.frustumCulled = true;
                o.onAfterRender = () => {};
              };
            } else if (!o.userData.depth) casts(o);
          }
        }); // water is drawn once behind the loading screen, so that its shaders never stall a walk
        built[name] = { tris, calls };
        const u = obj.userData;
        for (const k of ["trees", "paint", "keep", "solids", "lamps"])
          if (u[k]) out[k].push(...u[k]);
        if (u.update) out.updates.push(u.update);
        Object.assign(out.spots, u.spots || {});
      } catch (e) {
        failed[name] = String(e);
        console.error(`landmark ${name} failed:`, e);
      }
    }),
  );
  return { group, ...out, stats: { built, failed } };
}
