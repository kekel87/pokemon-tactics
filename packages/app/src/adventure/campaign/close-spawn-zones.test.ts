import {
  type MapDefinition,
  type MapFormat,
  type Position,
  TerrainType,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { closeSpawnZones } from "./close-spawn-zones";

const WIDTH = 6;
const LENGTH = 20;

function flatMap(holes: readonly Position[] = []): MapDefinition {
  const tiles = Array.from({ length: LENGTH }, (_row, y) =>
    Array.from({ length: WIDTH }, (_tile, x) => ({
      position: { x, y },
      height: 0,
      terrain: holes.some((hole) => hole.x === x && hole.y === y)
        ? TerrainType.Obstacle
        : TerrainType.Normal,
      occupantId: null,
    })),
  );
  return { id: "flat", name: "Flat", width: WIDTH, height: LENGTH, tiles, formats: [] };
}

const row = (y: number): Position[] => Array.from({ length: WIDTH }, (_tile, x) => ({ x, y }));

function format(firstRow: number, secondRow: number, maxPokemonPerTeam = 6): MapFormat {
  return {
    teamCount: 2,
    maxPokemonPerTeam,
    spawnZones: [{ positions: row(firstRow) }, { positions: row(secondRow) }],
  };
}

const rowsOf = (closed: MapFormat) =>
  closed.spawnZones.map((zone) => [...new Set(zone.positions.map((position) => position.y))]);

describe("closeSpawnZones", () => {
  it("brings both sides within seven tiles, each doing half the way", () => {
    expect(rowsOf(closeSpawnZones(format(0, 19), flatMap()))).toEqual([[6], [13]]);
  });

  it("works whichever side comes first", () => {
    expect(rowsOf(closeSpawnZones(format(19, 0), flatMap()))).toEqual([[13], [6]]);
  });

  it("leaves sides that already face each other alone", () => {
    const near = format(5, 11);

    expect(closeSpawnZones(near, flatMap())).toBe(near);
  });

  it("steps back a row when the obstacles leave too few tiles", () => {
    expect(rowsOf(closeSpawnZones(format(0, 19), flatMap([{ x: 0, y: 6 }])))).toEqual([[5], [14]]);
  });

  it("drops the blocked tile when enough remain", () => {
    const closed = closeSpawnZones(format(0, 19, 3), flatMap([{ x: 0, y: 6 }]));

    expect(closed.spawnZones[0]?.positions).toEqual(row(6).slice(1));
  });

  it("keeps both sides off the ground that burns or poisons", () => {
    const map = flatMap();
    const burning = {
      ...map,
      tiles: map.tiles.map((tiles, y) =>
        tiles.map((tile) => (y >= 5 && y <= 14 ? { ...tile, terrain: TerrainType.Magma } : tile)),
      ),
    };

    expect(rowsOf(closeSpawnZones(format(0, 19), burning))).toEqual([[4], [15]]);
  });

  it("only handles two sides", () => {
    const free = { ...format(0, 19), spawnZones: [{ positions: row(0) }] };

    expect(closeSpawnZones(free, flatMap())).toBe(free);
  });
});
