/**
 * The maps drawn by code (`scripts/maps`, method in `scripts/maps/METHODE.md`).
 *
 *   pnpm exec tsx scripts/build-maps.ts              checks every map
 *   pnpm exec tsx scripts/build-maps.ts foret-dense  checks one
 *   pnpm exec tsx scripts/build-maps.ts --write      also writes the shipped ones into the game
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import {
  checkCustomMap,
  mapDefinitionOf,
  parseCustomMap,
  propNameOf,
  stringifyCustomMap,
} from "../packages/data/src/index.js";
import { balanceOf } from "./maps/balance.js";
import { mapFiles } from "./maps/catalog.js";
import { buildMap, type MapSheet } from "./maps/map-kit.js";

const ASSETS = join(import.meta.dirname, "../packages/app/public/assets");
const PROPS = join(ASSETS, "decorations/props");
const BIOME = join(import.meta.dirname, "../node_modules/.bin/biome");
/** How many times the ground of the worst placed team the best placed one may have. */
const FAIR_RATIO = 1.5;

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

async function main(): Promise<void> {
  const isWriting = process.argv.includes("--write");
  const asked = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
  const shipped = new Map<string, Buffer>();
  let faults = 0;

  for (const file of mapFiles()) {
    const id = basename(file, ".ts");
    if (asked.length > 0 && !asked.includes(id)) {
      continue;
    }
    try {
      const { sheet } = (await import(file)) as { sheet: MapSheet };
      if (sheet.id !== id) {
        throw new Error(`le fichier doit s'appeler ${sheet.id}.ts`);
      }
      const { map, props } = buildMap(sheet);
      const { errors, warnings } = checkCustomMap(map);
      const objects = map.decorations.length + (map.surroundings?.scenery.length ?? 0);
      say(`${id} : ${map.width} × ${map.height}, ${objects} objets, ${props.size} modèles`);
      for (const { code, cells } of errors) {
        say(`  ERREUR ${code} ${JSON.stringify(cells.map(({ x, y }) => [x, y]))}`);
      }
      for (const { code, cells } of warnings) {
        say(`  attention ${code} ${JSON.stringify(cells.map(({ x, y }) => [x, y]))}`);
      }
      // What the game says when it opens the file: a liquid under a block only shows there.
      const reading = parseCustomMap(stringifyCustomMap(map));
      if (!reading.ok) {
        say(`  ERREUR ${reading.error} ${reading.detail ?? ""}`);
        faults += 1;
      }
      const definition = mapDefinitionOf(map);
      for (const teamCount of Object.keys(map.spawns).map(Number)) {
        const { apart, nearer, stranded } = balanceOf(definition, teamCount);
        const isFair = Math.max(...nearer) <= Math.min(...nearer) * FAIR_RATIO;
        say(
          `  à ${teamCount} : ${apart} pas entre les camps, cases plus proches ${nearer.join(" / ")}` +
            (isFair ? "" : ", inégal"),
        );
        if (stranded.length > 0) {
          say(`  attention, hors d'atteinte à pied : ${stranded.join(" ")}`);
        }
      }
      faults += errors.length;
      if (sheet.isShipped === true && isWriting && errors.length === 0 && reading.ok) {
        writeFileSync(join(ASSETS, "maps", `${id}.json`), stringifyCustomMap(map));
        for (const [kind, prop] of props) {
          shipped.set(
            `${propNameOf(kind)}.glb`,
            prop.build(0).toGlb({ isSwaying: prop.wind !== undefined }),
          );
        }
      }
    } catch (error) {
      say(`${id} : ${error instanceof Error ? error.message : String(error)}`);
      faults += 1;
    }
  }

  if (isWriting) {
    execFileSync(BIOME, ["format", "--write", join(ASSETS, "maps")], { stdio: "ignore" });
  }
  if (isWriting && asked.length === 0 && faults === 0) {
    mkdirSync(PROPS, { recursive: true });
    for (const [name, model] of shipped) {
      writeFileSync(join(PROPS, name), model);
    }
    // Only what the maps of the game use is shipped: an object no longer placed goes away.
    for (const name of readdirSync(PROPS).filter((file) => !shipped.has(file))) {
      unlinkSync(join(PROPS, name));
    }
    say(`${shipped.size} modèles embarqués`);
  }
  process.exitCode = faults > 0 ? 1 : 0;
}

void main();
