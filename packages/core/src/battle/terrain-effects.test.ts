import { describe, expect, it } from "vitest";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import {
  getImmuneTerrains,
  getMovementBudget,
  getMovementFactor,
  getTerrainBonusType,
  getTerrainDotFraction,
  getTerrainImmuneTypes,
  getTerrainStatusOnStop,
  getTerrainTypeBonusFactor,
  isTerrainImmune,
} from "./terrain-effects";

describe("isTerrainImmune", () => {
  it("Flying is immune to all terrain effects", () => {
    expect(isTerrainImmune(TerrainType.Water, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.Magma, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.Ice, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.Sand, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.Snow, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.Swamp, [PokemonType.Flying])).toBe(true);
    expect(isTerrainImmune(TerrainType.TallGrass, [PokemonType.Flying])).toBe(true);
  });

  it("type-specific immunities apply per terrain", () => {
    expect(isTerrainImmune(TerrainType.Water, [PokemonType.Water])).toBe(true);
    expect(isTerrainImmune(TerrainType.DeepWater, [PokemonType.Water])).toBe(true);
    expect(isTerrainImmune(TerrainType.Magma, [PokemonType.Fire])).toBe(true);
    expect(isTerrainImmune(TerrainType.Lava, [PokemonType.Fire])).toBe(true);
    expect(isTerrainImmune(TerrainType.Ice, [PokemonType.Ice])).toBe(true);
    expect(isTerrainImmune(TerrainType.Sand, [PokemonType.Ground])).toBe(true);
    expect(isTerrainImmune(TerrainType.Snow, [PokemonType.Ice])).toBe(true);
    expect(isTerrainImmune(TerrainType.Swamp, [PokemonType.Poison])).toBe(true);
  });

  it("Normal terrain has no immunity", () => {
    expect(isTerrainImmune(TerrainType.Normal, [PokemonType.Normal])).toBe(false);
    expect(isTerrainImmune(TerrainType.Normal, [PokemonType.Flying])).toBe(false);
  });

  it("wrong type gets no immunity", () => {
    expect(isTerrainImmune(TerrainType.Water, [PokemonType.Fire])).toBe(false);
    expect(isTerrainImmune(TerrainType.Magma, [PokemonType.Water])).toBe(false);
  });
});

describe("getMovementFactor", () => {
  it("water/sand/snow scale movement by ¾", () => {
    expect(getMovementFactor(TerrainType.Water, [PokemonType.Normal])).toBe(0.75);
    expect(getMovementFactor(TerrainType.Sand, [PokemonType.Normal])).toBe(0.75);
    expect(getMovementFactor(TerrainType.Snow, [PokemonType.Normal])).toBe(0.75);
  });

  it("swamp halves movement", () => {
    expect(getMovementFactor(TerrainType.Swamp, [PokemonType.Normal])).toBe(0.5);
  });

  it("normal/tall_grass/ice/magma leave movement untouched", () => {
    expect(getMovementFactor(TerrainType.Normal, [PokemonType.Normal])).toBe(1);
    expect(getMovementFactor(TerrainType.TallGrass, [PokemonType.Normal])).toBe(1);
    expect(getMovementFactor(TerrainType.Ice, [PokemonType.Normal])).toBe(1);
    expect(getMovementFactor(TerrainType.Magma, [PokemonType.Normal])).toBe(1);
  });

  it("immune types get no penalty", () => {
    expect(getMovementFactor(TerrainType.Water, [PokemonType.Water])).toBe(1);
    expect(getMovementFactor(TerrainType.Sand, [PokemonType.Ground])).toBe(1);
    expect(getMovementFactor(TerrainType.Snow, [PokemonType.Ice])).toBe(1);
    expect(getMovementFactor(TerrainType.Swamp, [PokemonType.Poison])).toBe(1);
    expect(getMovementFactor(TerrainType.Water, [PokemonType.Flying])).toBe(1);
    expect(getMovementFactor(TerrainType.Swamp, [PokemonType.Flying])).toBe(1);
  });
});

describe("getMovementBudget", () => {
  it.each([
    [2, 0.75, 1],
    [3, 0.75, 2],
    [4, 0.75, 3],
    [5, 0.75, 3],
    [6, 0.75, 4],
    [7, 0.75, 5],
    [2, 0.5, 1],
    [3, 0.5, 1],
    [4, 0.5, 2],
    [5, 0.5, 2],
    [6, 0.5, 3],
    [7, 0.5, 3],
  ])("movement %i × %f → %i tiles", (movement, factor, expected) => {
    expect(getMovementBudget(movement, factor)).toBe(expected);
  });

  it("keeps at least one tile", () => {
    expect(getMovementBudget(1, 0.5)).toBe(1);
  });

  it("gives nothing to a mon without movement", () => {
    expect(getMovementBudget(0, 0.5)).toBe(0);
  });

  it("is the raw movement on firm ground", () => {
    expect(getMovementBudget(5, 1)).toBe(5);
  });
});

describe("getTerrainTypeBonusFactor", () => {
  it("returns 1.15 for matching type/terrain", () => {
    expect(getTerrainTypeBonusFactor(TerrainType.Water, PokemonType.Water)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.DeepWater, PokemonType.Water)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Magma, PokemonType.Fire)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Lava, PokemonType.Fire)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Ice, PokemonType.Ice)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Sand, PokemonType.Ground)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Snow, PokemonType.Ice)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Swamp, PokemonType.Poison)).toBe(1.15);
  });

  it("returns 1.0 for non-matching move type", () => {
    expect(getTerrainTypeBonusFactor(TerrainType.Water, PokemonType.Fire)).toBe(1.0);
    expect(getTerrainTypeBonusFactor(TerrainType.Magma, PokemonType.Water)).toBe(1.0);
  });

  it("returns 1.0 for normal terrain", () => {
    expect(getTerrainTypeBonusFactor(TerrainType.Normal, PokemonType.Normal)).toBe(1.0);
  });

  it("grants the bonus to the terrain's own type, which is immune to its damage", () => {
    expect(getTerrainTypeBonusFactor(TerrainType.Magma, PokemonType.Fire, false)).toBe(1.15);
    expect(getTerrainTypeBonusFactor(TerrainType.Water, PokemonType.Water, false)).toBe(1.15);
  });

  it("returns 1.0 for an airborne attacker, which never touches the tile", () => {
    expect(getTerrainTypeBonusFactor(TerrainType.Magma, PokemonType.Fire, true)).toBe(1.0);
    expect(getTerrainTypeBonusFactor(TerrainType.Water, PokemonType.Water, true)).toBe(1.0);
  });
});

describe("getTerrainStatusOnStop", () => {
  it("magma applies Burned to non-immune", () => {
    expect(getTerrainStatusOnStop(TerrainType.Magma, [PokemonType.Normal])).toBe(StatusType.Burned);
    expect(getTerrainStatusOnStop(TerrainType.Magma, [PokemonType.Water])).toBe(StatusType.Burned);
  });

  it("swamp applies Poisoned to non-immune", () => {
    expect(getTerrainStatusOnStop(TerrainType.Swamp, [PokemonType.Normal])).toBe(
      StatusType.Poisoned,
    );
    expect(getTerrainStatusOnStop(TerrainType.Swamp, [PokemonType.Water])).toBe(
      StatusType.Poisoned,
    );
  });

  it("immune types get no status", () => {
    expect(getTerrainStatusOnStop(TerrainType.Magma, [PokemonType.Fire])).toBeNull();
    expect(getTerrainStatusOnStop(TerrainType.Magma, [PokemonType.Flying])).toBeNull();
    expect(getTerrainStatusOnStop(TerrainType.Swamp, [PokemonType.Poison])).toBeNull();
    expect(getTerrainStatusOnStop(TerrainType.Swamp, [PokemonType.Flying])).toBeNull();
  });

  it("other terrains return null", () => {
    expect(getTerrainStatusOnStop(TerrainType.Normal, [PokemonType.Normal])).toBeNull();
    expect(getTerrainStatusOnStop(TerrainType.Water, [PokemonType.Normal])).toBeNull();
    expect(getTerrainStatusOnStop(TerrainType.Ice, [PokemonType.Normal])).toBeNull();
  });
});

describe("getTerrainDotFraction", () => {
  it("magma deals 1/16 HP per turn", () => {
    expect(getTerrainDotFraction(TerrainType.Magma)).toBe(16);
  });

  it("other terrains deal no direct damage", () => {
    expect(getTerrainDotFraction(TerrainType.Normal)).toBeNull();
    expect(getTerrainDotFraction(TerrainType.Water)).toBeNull();
    expect(getTerrainDotFraction(TerrainType.Swamp)).toBeNull();
    expect(getTerrainDotFraction(TerrainType.Ice)).toBeNull();
  });

  it("Lava and DeepWater deal OHKO damage (fraction=1)", () => {
    expect(getTerrainDotFraction(TerrainType.Lava)).toBe(1);
    expect(getTerrainDotFraction(TerrainType.DeepWater)).toBe(1);
  });
});

describe("getTerrainBonusType", () => {
  it("returns the boosted move type per terrain", () => {
    expect(getTerrainBonusType(TerrainType.Water)).toBe(PokemonType.Water);
    expect(getTerrainBonusType(TerrainType.Magma)).toBe(PokemonType.Fire);
    expect(getTerrainBonusType(TerrainType.Lava)).toBe(PokemonType.Fire);
    expect(getTerrainBonusType(TerrainType.Sand)).toBe(PokemonType.Ground);
    expect(getTerrainBonusType(TerrainType.Ice)).toBe(PokemonType.Ice);
  });

  it("returns null for terrains without a type bonus", () => {
    expect(getTerrainBonusType(TerrainType.Normal)).toBeNull();
    expect(getTerrainBonusType(TerrainType.TallGrass)).toBeNull();
    expect(getTerrainBonusType(TerrainType.Obstacle)).toBeNull();
  });
});

describe("getTerrainImmuneTypes", () => {
  it("returns the types a terrain spares", () => {
    expect(getTerrainImmuneTypes(TerrainType.Magma)).toEqual([
      PokemonType.Fire,
      PokemonType.Flying,
    ]);
    expect(getTerrainImmuneTypes(TerrainType.Swamp)).toEqual([
      PokemonType.Poison,
      PokemonType.Steel,
      PokemonType.Flying,
    ]);
  });

  it("returns an empty list for terrains without immunities", () => {
    expect(getTerrainImmuneTypes(TerrainType.Normal)).toEqual([]);
    expect(getTerrainImmuneTypes(TerrainType.Obstacle)).toEqual([]);
  });
});

describe("getImmuneTerrains", () => {
  it("tells a Flying type kept on the ground from a mon in the air", () => {
    expect(getImmuneTerrains([PokemonType.Flying], true)).toContain(TerrainType.Obstacle);
    expect(getImmuneTerrains([PokemonType.Flying], false)).not.toContain(TerrainType.Obstacle);
    expect(getImmuneTerrains([PokemonType.Flying], false)).toContain(TerrainType.Water);
  });
});
