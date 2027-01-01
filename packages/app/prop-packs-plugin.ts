import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import type { Plugin } from "vite";

const MAPS = "assets/maps";
const PROPS = "assets/decorations/props";
const PROP_KIND = /^prop:/;
/** The list, as the game reads it (`env.d.ts`). */
const PROP_PACKS = "__PROP_PACKS__";

interface PropPack {
  readonly path: string;
  /** In the order of the file: each model with its length in bytes. */
  readonly models: readonly (readonly [name: string, length: number])[];
  readonly bytes: Buffer;
}

/** One pack per map, with the models no other map uses. The others stay files of their own. */
function packProps(publicDir: string): PropPack[] {
  const mapsByProp = new Map<string, string[]>();
  const mapFiles = readdirSync(resolve(publicDir, MAPS)).filter((file) => file.endsWith(".json"));
  for (const file of mapFiles.sort()) {
    const { props = {} } = JSON.parse(readFileSync(resolve(publicDir, MAPS, file), "utf8")) as {
      props?: Record<string, unknown>;
    };
    for (const kind of Object.keys(props)) {
      const name = kind.replace(PROP_KIND, "");
      mapsByProp.set(name, [...(mapsByProp.get(name) ?? []), file.replace(".json", "")]);
    }
  }
  const namesByMap = new Map<string, string[]>();
  for (const [name, [map, ...others]] of mapsByProp) {
    if (map !== undefined && others.length === 0) {
      namesByMap.set(map, [...(namesByMap.get(map) ?? []), name]);
    }
  }
  return [...namesByMap].map(([map, names]) => {
    const files = names.map((name) => readFileSync(resolve(publicDir, PROPS, `${name}.glb`)));
    const bytes = gzipSync(Buffer.concat(files), { level: 9 });
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
    return {
      path: `${PROPS}/${map}-${hash}.bin`,
      models: names.map((name, index) => [name, files[index]?.length ?? 0] as const),
      bytes,
    };
  });
}

/**
 * Ships the models of the maps one file per map: itch.io refuses a zip of more than 1000 files, and
 * a battle asked for some twenty of them. Only in the build: the repository and the dev server keep
 * one `.glb` per model. The list goes in the page's own code, so it always describes the files of
 * its release, which carry their content in their name.
 */
export function propPacksPlugin(): Plugin {
  let outDir = "";
  let packs: readonly PropPack[] = [];
  return {
    name: "prop-packs",
    config(config, { command }) {
      if (command === "build") {
        packs = packProps(resolve(config.root ?? process.cwd(), "public"));
      }
      const list = Object.fromEntries(packs.map(({ path, models }) => [path, models]));
      return { define: { [PROP_PACKS]: JSON.stringify(list) } };
    },
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      if (packs.length > 0) {
        mkdirSync(resolve(outDir, PROPS), { recursive: true });
      }
      for (const { path, models, bytes } of packs) {
        writeFileSync(resolve(outDir, path), bytes);
        for (const [name] of models) {
          rmSync(resolve(outDir, PROPS, `${name}.glb`), { force: true });
        }
      }
    },
  };
}
