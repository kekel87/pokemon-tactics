import type { MapDefinition } from "@pokemon-tactic/core";
import {
  type CustomMap,
  checkCustomMap,
  type DecorationObject,
  decodeTiledGid,
  decorationObjectOf,
  type ElevationLayer,
  getBlock,
  isCustomMapFile,
  type MapSurroundings,
  mapDefinitionOf,
  parseTiledMap,
  pictureColumnAt,
  pileHeight,
  readCustomMap,
  type TiledMap,
  type TiledTileset,
  type VisualTerrainGroup,
  validateTiledMap,
} from "@pokemon-tactic/data";
import { TILE_MIN_HEIGHT } from "./constants";

/**
 * Engine-agnostic Tiled `.tmj` loader (plan 125 — hoisted from render-babylon so
 * every renderer extrudes the same map). Pure parsing (core + data + `fetch`); no
 * DOM/engine import. Returns a `LoadedTiledMap` each renderer turns into meshes.
 */

export type { VisualTerrainGroup };

/** Raw VISUAL tile (from the terrain tilelayer GID), before any gameplay stamping. */
export interface VisualTile {
  readonly group: VisualTerrainGroup;
  readonly height: number;
  /** Out of the map: its outline is free and this cell is not in it. */
  readonly isOutside?: true;
}

/**
 * Liquid visual groups (plan 166). Every liquid renders as an opaque floor up to 3/6
 * plus a surface slab 3/6→5/6 drawn over submerged sprites (deep water is the one
 * exception — a bottomless translucent column). Per-liquid opacity + floor texture
 * live in the renderer. Any liquid submerges a grounded sprite standing on it.
 */
const LIQUID_GROUPS: ReadonlySet<VisualTerrainGroup> = new Set([
  "water",
  "deep_water",
  "swamp",
  "mud",
  "lava",
]);

export function isLiquidGroup(group: VisualTerrainGroup): boolean {
  return LIQUID_GROUPS.has(group);
}

/**
 * Tileset row → visual group. Solid terrains occupy 6-tile blocks (5 used + 1
 * separator) from local id 0; liquids sit at fixed ids. Source of truth:
 * `docs/tileset-mapping.md`.
 */
const SOLID_GROUPS: readonly VisualTerrainGroup[] = [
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
const SOLID_BLOCK_SIZE = 6;
const SOLID_USED_PER_BLOCK = 5;

/**
 * Liquids sit at fixed local ids — `full` only (`height=1`). The legacy `half-a` liquid tiles
 * (ids 67/70/73/76, `height=0.5`) were purged (plan 169, decision #697): liquids are always
 * full-height bodies, depth comes from sprite submersion, never from a shorter tile. Their PNG
 * rows stay as reserved dead rows to avoid shifting every liquid id. Source: `docs/tileset-mapping.md`.
 */
const LIQUID_GROUP_BY_LOCAL_ID: Readonly<Record<number, VisualTerrainGroup>> = {
  66: "water",
  69: "deep_water",
  72: "lava",
  75: "swamp",
};

/** Tileset tile custom properties as stored in the `.tsj`. */
type TiledTileProperties =
  | readonly { name: string; value: string | number | boolean }[]
  | undefined;

function visualGroupForLocalId(localId: number): VisualTerrainGroup {
  if (localId >= 0) {
    const block = Math.floor(localId / SOLID_BLOCK_SIZE);
    const within = localId % SOLID_BLOCK_SIZE;
    if (block < SOLID_GROUPS.length && within < SOLID_USED_PER_BLOCK) {
      return SOLID_GROUPS[block] ?? "herbe";
    }
  }
  return LIQUID_GROUP_BY_LOCAL_ID[localId] ?? "herbe";
}

/**
 * Result of loading a Tiled `.tmj` map for an engine renderer.
 *
 * `map` is the gameplay `MapDefinition` the core consumes — note `parseTiledMap`
 * stamps `obstacle` terrain + extra height onto tiles UNDER rock decorations (for
 * collision). `visualTiles` is the RAW per-cell terrain/height read straight from
 * the terrain tilelayer GIDs (before that stamping) — this is what the renderer
 * must extrude, so a magma tile with a rock decoration renders as flat magma, not
 * a grey obstacle cube. Rocks themselves are drawn as decorations (Jalon 3).
 */
export interface LoadedTiledMap {
  readonly map: MapDefinition;
  readonly elevationLayers: readonly ElevationLayer[];
  readonly visualTiles: readonly (readonly VisualTile[])[];
  /** Rock/tree/tall-grass decoration objects parsed from the Tiled `decorations` object-layer. */
  readonly decorationObjects: readonly DecorationObject[];
  /** Per-cell slope marker (row-major, `width × height`); non-null = a ramp tile (drives Walk-not-Hop). */
  readonly slopeData: readonly (string | null)[];
  /**
   * What the ground is drawn from, one pile per cell, bottom to top, row by row, `margin` cells of
   * scenery included on each side. A Tiled cell is a single block as high as its column: only the
   * look of its top is known.
   */
  readonly piles: readonly (readonly VisualTile[])[];
  readonly margin: number;
  /** The objects and the walls around the playable cells. */
  readonly scenery: readonly DecorationObject[];
  readonly walls: MapSurroundings["walls"];
  /** Whether some cells wear a spare picture of their ground (`groundVariantAt`). */
  readonly hasVariedGround: boolean;
}

/** A map of the editor, ready to be drawn and played like a Tiled one. */
export function loadedMapOf(customMap: CustomMap): LoadedTiledMap {
  const { width, height, columns, surroundings } = customMap;
  const margin = surroundings?.margin ?? 0;
  const pictureWidth = width + 2 * margin;
  const picture = Array.from({ length: pictureWidth * (height + 2 * margin) }, (_, index) =>
    pictureColumnAt(
      customMap,
      (index % pictureWidth) - margin,
      Math.floor(index / pictureWidth) - margin,
    ),
  );
  const blocks = columns.map((column) => column.map(getBlock));
  const tops = blocks.map((column) => column.at(-1));
  return {
    map: mapDefinitionOf(customMap),
    elevationLayers: [],
    visualTiles: Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => ({
        group: tops[y * width + x]?.texture ?? "herbe",
        height: pileHeight(columns[y * width + x] ?? []),
        ...(tops[y * width + x] === undefined ? { isOutside: true } : {}),
      })),
    ),
    decorationObjects: customMap.decorations.map((each) => decorationObjectOf(customMap, each)),
    slopeData: tops.map((top) => top?.slope ?? null),
    piles: picture.map((column) =>
      column.map(getBlock).map(({ texture, height: rise }) => ({ group: texture, height: rise })),
    ),
    margin,
    scenery: (surroundings?.scenery ?? []).map((each) => decorationObjectOf(customMap, each)),
    walls: surroundings?.walls ?? {},
    hasVariedGround: customMap.hasVariedGround === true,
  };
}

async function resolveExternalTilesets(tiledMap: TiledMap, mapUrl: string): Promise<TiledMap> {
  const baseUrl = mapUrl.substring(0, mapUrl.lastIndexOf("/") + 1);
  const resolvedTilesets = await Promise.all(
    tiledMap.tilesets.map(async (tileset) => {
      if (!tileset.source) {
        return tileset;
      }
      const response = await fetch(baseUrl + tileset.source);
      if (!response.ok) {
        throw new Error(`Failed to fetch tileset "${tileset.source}": ${response.status}`);
      }
      const externalTileset = (await response.json()) as TiledTileset;
      return { ...externalTileset, firstgid: tileset.firstgid };
    }),
  );
  return { ...tiledMap, tilesets: resolvedTilesets };
}

function tilePropertyValue(
  properties: TiledTileProperties,
  name: string,
): string | number | boolean | undefined {
  return properties?.find((property) => property.name === name)?.value;
}

/**
 * Resolves each cell to the VISIBLE top of its stacked terrain column: the
 * highest elevation layer (`terrain`, `terrain_2`, …) that carries a tile wins,
 * giving the surface group + total height (`layer elevation + tile height`).
 * This is the raw terrain ground — untouched by the decoration obstacle-stamping
 * that `parseTiledMap` bakes into `map.tiles` (rocks render as decorations, not
 * grey cubes). Mirrors the 2D renderer's elevation stacking.
 */
function buildVisualTiles(
  tiledMap: TiledMap,
  map: MapDefinition,
  elevationLayers: readonly ElevationLayer[],
): VisualTile[][] {
  const { width, height } = map;
  // The terrain tileset is named "terrain" (fallback: lowest firstgid).
  const sortedByFirstgid = [...tiledMap.tilesets].sort((a, b) => a.firstgid - b.firstgid);
  const terrainTileset =
    sortedByFirstgid.find((tileset) => tileset.name === "terrain") ?? sortedByFirstgid[0];
  const firstgid = terrainTileset?.firstgid ?? 1;
  const propertiesByLocalId = new Map<number, TiledTileProperties>();
  for (const tile of terrainTileset?.tiles ?? []) {
    propertiesByLocalId.set(tile.id, tile.properties);
  }

  // Layers ascending by elevation so the last hit at a cell is its visible top.
  const layersLowToHigh = [...elevationLayers].sort((a, b) => a.elevation - b.elevation);

  const visualTiles: VisualTile[][] = [];
  for (let y = 0; y < height; y++) {
    const row: VisualTile[] = [];
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      let group: VisualTerrainGroup = "herbe";
      // Empty cell (no terrain tile at any elevation) falls back to the parsed height.
      let tileHeight = map.tiles[y]?.[x]?.height ?? 0;
      for (const layer of layersLowToHigh) {
        const gid = layer.tileData[index] ?? 0;
        if (gid === 0) {
          continue;
        }
        // Decode masks Tiled's flip/rotation bits — raw subtraction would break on flipped tiles.
        const localId = decodeTiledGid(gid).tileId - firstgid;
        const rawHeight = tilePropertyValue(propertiesByLocalId.get(localId), "height");
        group = visualGroupForLocalId(localId);
        tileHeight = layer.elevation + (typeof rawHeight === "number" ? rawHeight : 0);
      }
      row.push({ group, height: tileHeight });
    }
    visualTiles.push(row);
  }
  return visualTiles;
}

function playableMapOf(content: unknown): LoadedTiledMap {
  const reading = readCustomMap(content);
  if (!reading.ok) {
    throw new Error(`Map refused: ${reading.error} ${reading.detail}`);
  }
  const { errors } = checkCustomMap(reading.map);
  if (errors.length > 0) {
    throw new Error(`Validation failure: ${errors.map(({ code }) => code).join(", ")}`);
  }
  return loadedMapOf(reading.map);
}

/** Loads a map by address, whatever wrote it: Tiled or the game's editor. */
export async function loadTiledMap(url: string): Promise<LoadedTiledMap> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }

  const content: unknown = await response.json();
  if (isCustomMapFile(content)) {
    return playableMapOf(content);
  }
  const tiledMap = await resolveExternalTilesets(content as TiledMap, url);

  const parseResult = parseTiledMap(tiledMap);
  if (!parseResult.ok) {
    throw new Error(`Parse failure: ${parseResult.errors.join(", ")}`);
  }

  // Dev maps (sandbox-flat…) declare a single format on purpose — skip the
  // "all standard formats" check for them.
  const isDevMap = url.includes("/maps/dev/");
  const validation = validateTiledMap(parseResult.map, { requireAllFormats: !isDevMap });
  if (!validation.valid) {
    throw new Error(`Validation failure: ${validation.errors.join(", ")}`);
  }

  const visualTiles = buildVisualTiles(tiledMap, parseResult.map, parseResult.elevationLayers);
  return {
    map: parseResult.map,
    elevationLayers: parseResult.elevationLayers,
    visualTiles,
    piles: visualTiles.flat().map(({ group, height }) => [
      // A liquid is always a full block (decision #697); an empty cell still shows a thin ground.
      { group, height: Math.max(isLiquidGroup(group) ? 1 : TILE_MIN_HEIGHT, height) },
    ]),
    margin: 0,
    scenery: [],
    walls: {},
    decorationObjects: parseResult.decorationObjects,
    slopeData: parseResult.slopeData,
    hasVariedGround: false,
  };
}
