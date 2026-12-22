import { isTerrainLiquid, TerrainType } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { isLiquidGroup, type VisualTerrainGroup } from "./tiled-map.js";

describe("isLiquidGroup", () => {
  it.each([
    [TerrainType.Water, "water"],
    [TerrainType.DeepWater, "deep_water"],
    [TerrainType.Swamp, "swamp"],
    [TerrainType.Lava, "lava"],
    [TerrainType.Magma, "magma"],
    [TerrainType.Ice, "ice"],
  ] satisfies [TerrainType, VisualTerrainGroup][])(
    "draws %s as a liquid exactly when the core sinks traps in it",
    (terrain, group) => {
      expect(isLiquidGroup(group)).toBe(isTerrainLiquid(terrain));
    },
  );
});
