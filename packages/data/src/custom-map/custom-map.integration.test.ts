import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadTiledMapSync } from "../testing/load-tiled-map-sync";
import { decodeTiledGid, parseTiledMap } from "../tiled/index";
import { BLOCK_CATALOG, getBlock } from "./block-catalog";
import { checkCustomMap } from "./check-custom-map";
import { mapDefinitionOf } from "./custom-map-definition";
import { parseCustomMap, stringifyCustomMap } from "./custom-map-file";
import { DECORATION_CATALOG } from "./decoration-catalog";
import { customMapFromTiled, type TiledMapView } from "./from-tiled-map";
import type { VisualTerrainGroup } from "./terrain-texture";

const MAPS_DIRECTORY = resolve(__dirname, "../../../app/public/assets/maps");
const MAP_FILES = readdirSync(MAPS_DIRECTORY).filter((file) => file.endsWith(".tmj"));

const SOLIDS: readonly VisualTerrainGroup[] = [
  "herbe",
  "tall_grass",
  "roche",
  "brique",
  "sable",
  "pave",
  "path",
  "wood",
  "snow",
  "ice",
  "magma",
];
const LIQUIDS: Readonly<Record<number, VisualTerrainGroup>> = {
  66: "water",
  69: "deep_water",
  72: "lava",
  75: "swamp",
};

function viewOf(file: string): TiledMapView {
  const tiledMap = loadTiledMapSync(resolve(MAPS_DIRECTORY, file));
  const parsed = parseTiledMap(tiledMap);
  if (!parsed.ok) {
    throw new Error(parsed.errors.join(", "));
  }
  const terrain = tiledMap.tilesets.find(({ name }) => name === "terrain");
  const firstgid = terrain?.firstgid ?? 1;
  const { map, elevationLayers, slopeData, decorationObjects } = parsed;
  const layers = [...elevationLayers].sort((a, b) => a.elevation - b.elevation);
  const visualTiles = map.tiles.map((row, y) =>
    row.map((_, x) => {
      let tile: { group: VisualTerrainGroup; height: number } = { group: "herbe", height: 0 };
      for (const { elevation, tileData } of layers) {
        const gid = tileData[y * map.width + x] ?? 0;
        if (gid !== 0) {
          const localId = decodeTiledGid(gid).tileId - firstgid;
          const properties = terrain?.tiles?.find(({ id }) => id === localId)?.properties;
          const height = Number(properties?.find(({ name }) => name === "height")?.value ?? 0);
          tile = {
            group: LIQUIDS[localId] ?? SOLIDS[Math.floor(localId / 6)] ?? "herbe",
            height: elevation + height,
          };
        }
      }
      return tile;
    }),
  );
  return { map, visualTiles, slopeData, decorationObjects };
}

describe("custom maps against the maps of the game", () => {
  it("has the ten maps to compare with", () => {
    expect(MAP_FILES).toHaveLength(10);
  });

  it.each(MAP_FILES)("plays %s the same once converted, written and read back", (file) => {
    const source = viewOf(file);
    const converted = customMapFromTiled(source);
    const reading = parseCustomMap(stringifyCustomMap(converted));

    expect(reading).toMatchObject({ ok: true });
    if (!reading.ok) {
      return;
    }
    expect(stringifyCustomMap(reading.map)).toBe(stringifyCustomMap(converted));
    expect(mapDefinitionOf(converted)).toEqual(source.map);
    converted.columns.forEach((column, index) => {
      const tile =
        source.visualTiles[Math.floor(index / converted.width)]?.[index % converted.width];
      expect(getBlock(column.at(-1) ?? "").texture).toBe(tile?.group);
    });
  });

  it.each(MAP_FILES)("finds nothing wrong with %s", (file) => {
    expect(checkCustomMap(customMapFromTiled(viewOf(file))).errors).toEqual([]);
  });

  it("gives decorations the size Tiled gives them", () => {
    for (const file of MAP_FILES) {
      for (const object of viewOf(file).decorationObjects) {
        const definition = DECORATION_CATALOG.find(({ kind }) => kind === object.kind);
        expect(definition).toMatchObject({
          footprintWidth: object.footprintWidth,
          footprintHeight: object.footprintHeight,
          heightUnits: object.heightUnits,
        });
      }
    }
  });

  it("names every block once", () => {
    const ids = BLOCK_CATALOG.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
