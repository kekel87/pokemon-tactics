import type { MapDefinition } from "@pokemon-tactic/core";
import type { DecorationObject } from "../tiled/parse-decorations-layer";
import {
  type BlockDefinition,
  blockFor,
  HALF_BLOCK_HEIGHT,
  RAMP_DIRECTIONS,
  type RampDirection,
} from "./block-catalog";
import {
  type CustomMap,
  isSpawnTeamCount,
  type MapDecoration,
  type SpawnTeamCount,
  type SpawnZones,
} from "./custom-map";
import { findDecoration } from "./decoration-catalog";
import type { VisualTerrainGroup } from "./terrain-texture";

/** What is seen of a Tiled map: the top of each cell, its ramps, its decorations. */
export interface TiledMapView {
  readonly map: MapDefinition;
  readonly visualTiles: readonly (readonly {
    readonly group: VisualTerrainGroup;
    readonly height: number;
  }[])[];
  readonly slopeData: readonly (string | null)[];
  readonly decorationObjects: readonly DecorationObject[];
}

/** What a liquid lies on: the sea bed the renderer already draws. */
const LIQUID_BED: VisualTerrainGroup = "sable";

function requireBlock(
  texture: VisualTerrainGroup,
  height: number,
  slope: RampDirection | null,
): BlockDefinition {
  const block = blockFor(texture, height, slope);
  if (block === undefined) {
    throw new Error(`No block for "${texture}", height ${height}, slope ${slope ?? "none"}`);
  }
  return block;
}

/**
 * The whole pile wears the block seen on top, as the game draws it: a Tiled map only shows the
 * texture of its highest tile on every side.
 */
function pileOf(texture: VisualTerrainGroup, height: number, slope: string | null): string[] {
  if (height <= 0) {
    return [];
  }
  const ramp = RAMP_DIRECTIONS.find((direction) => direction === slope) ?? null;
  const fullCount = Math.floor(height);
  const hasHalf = height - fullCount >= HALF_BLOCK_HEIGHT;
  const full = requireBlock(texture, 1, null);
  if (full.isLiquid) {
    const bed = requireBlock(LIQUID_BED, 1, null).id;
    return [...Array<string>(Math.max(0, fullCount - 1)).fill(bed), full.id];
  }
  const pile = Array<string>(fullCount).fill(full.id);
  return hasHalf ? [...pile, requireBlock(texture, HALF_BLOCK_HEIGHT, ramp).id] : pile;
}

/** A copy of a Tiled map in the editor's format. The `.tmj` itself is never touched. */
export function customMapFromTiled(source: TiledMapView): CustomMap {
  const { map, visualTiles, slopeData, decorationObjects } = source;
  const spawns: Partial<Record<SpawnTeamCount, SpawnZones>> = {};
  for (const format of map.formats) {
    if (isSpawnTeamCount(format.teamCount)) {
      spawns[format.teamCount] = format.spawnZones.map((zone) =>
        zone.positions.map(({ x, y }) => ({ x, y })),
      );
    }
  }
  return {
    id: map.id,
    name: map.name,
    width: map.width,
    height: map.height,
    columns: visualTiles.flatMap((row, y) =>
      row.map(({ group, height }, x) =>
        pileOf(group, height, slopeData[y * map.width + x] ?? null),
      ),
    ),
    decorations: decorationObjects.flatMap((object): MapDecoration[] => {
      const definition = findDecoration(object.kind);
      return definition === undefined
        ? []
        : [{ kind: definition.kind, x: object.anchorX, y: object.anchorY }];
    }),
    spawns,
  };
}
