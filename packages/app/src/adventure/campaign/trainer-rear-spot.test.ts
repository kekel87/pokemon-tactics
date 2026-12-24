import {
  Direction,
  type MapDefinition,
  type MapFormat,
  type PlacementEntry,
  TerrainType,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { placeTrainersAtRear } from "./trainer-rear-spot";

const SIZE = 12;
const map: MapDefinition = {
  id: "test",
  name: "test",
  width: SIZE,
  height: SIZE,
  formats: [],
  tiles: Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => ({
      position: { x, y },
      height: 0,
      terrain: TerrainType.Normal,
      occupantId: null,
    })),
  ),
};
const row = (y: number) => [4, 5, 6, 7].map((x) => ({ x, y }));
const format: MapFormat = {
  teamCount: 2,
  maxPokemonPerTeam: 4,
  spawnZones: [{ positions: [...row(2), ...row(3)] }, { positions: [...row(8), ...row(9)] }],
};
const entry = (pokemonId: string, x: number, y: number): PlacementEntry => ({
  pokemonId,
  position: { x, y },
  direction: Direction.South,
});

describe("placeTrainersAtRear", () => {
  it("puts each trainer behind its own zone, as far as possible from the other camp", () => {
    const placements = [
      entry("p1-bulbasaur", 5, 3),
      entry("p1-trainer", 4, 3),
      entry("p2-charmander", 5, 8),
      entry("p2-trainer", 6, 8),
    ];
    const result = placeTrainersAtRear(
      placements,
      ["p1-trainer", "p2-trainer"],
      format,
      map,
      (id) => (id.startsWith("p1-") ? 0 : 1),
    );
    const at = (id: string) => result.find((placed) => placed.pokemonId === id)?.position;

    expect(at("p1-bulbasaur")).toEqual({ x: 5, y: 3 });
    expect(at("p2-charmander")).toEqual({ x: 5, y: 8 });
    expect(at("p1-trainer")?.y).toBe(0);
    expect(at("p2-trainer")?.y).toBe(11);
  });
});
