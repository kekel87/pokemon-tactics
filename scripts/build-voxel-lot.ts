#!/usr/bin/env tsx
/**
 * build-voxel-lot : dessine les objets à juger, dans `essai/objets/modeles/`, avec leur fiche.
 *
 *   ./node_modules/.bin/tsx scripts/build-voxel-lot.ts [nom…]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BUILDINGS } from "./voxel-props/buildings.js";
import { FURNITURE } from "./voxel-props/furniture.js";
import { GYMS } from "./voxel-props/gyms.js";
import { PLACES } from "./voxel-props/places.js";
import { PLANTS } from "./voxel-props/plants.js";
import { ROCKS } from "./voxel-props/rocks.js";
import { TREES } from "./voxel-props/trees.js";

const OUTPUT = resolve(import.meta.dirname, "../essai/objets/modeles");
const PROPS = [...PLACES, ...GYMS, ...TREES, ...PLANTS, ...ROCKS, ...BUILDINGS, ...FURNITURE];

mkdirSync(OUTPUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const { id, wind, frames, build, turning } of PROPS) {
  if (wanted.length > 0 && !wanted.includes(id)) {
    continue;
  }
  const drawings = Array.from({ length: frames ?? 1 }, (_, frame) => ({
    file: frame === 0 ? id : `${id}-${frame}`,
    model: build(frame),
    isTurning: false,
  }));
  if (turning !== undefined) {
    drawings.push({ file: `${id}-tourne`, model: turning(), isTurning: true });
  }
  for (const { file, model, isTurning } of drawings) {
    const glb = model.toGlb({ isSwaying: wind !== undefined, isTurning });
    writeFileSync(resolve(OUTPUT, `${file}.glb`), glb);
    writeFileSync(resolve(OUTPUT, `${file}.gox`), await model.toGox(file));
    console.log(file, `${Math.round(glb.length / 1024)} Ko`);
  }
}
writeFileSync(
  resolve(OUTPUT, "liste.json"),
  `${JSON.stringify(
    PROPS.map(({ build: _, turning, ...sheet }) => ({
      ...sheet,
      isTurning: turning !== undefined,
    })),
    null,
    1,
  )}\n`,
);
