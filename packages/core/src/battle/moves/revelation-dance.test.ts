import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, playMove, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const typeOf = (caster: Partial<PokemonInstance>) =>
  setupMove("revelation-dance", { caster }).engine.estimateDamage(
    "caster",
    "revelation-dance",
    "foe",
  )?.resolvedMoveType;

describe("Danse Éveil (revelation-dance)", () => {
  it("takes the first type of its user, a changed one included", () => {
    expect(typeOf({ definitionId: "charizard" })).toBe(PokemonType.Fire);
    expect(typeOf({ definitionId: "charizard", typeOverride: [PokemonType.Water] })).toBe(
      PokemonType.Water,
    );
    expect(typeOf({ typeOverride: [PokemonType.Ghost], addedType: PokemonType.Grass })).toBe(
      PokemonType.Ghost,
    );
  });

  it("is Normal from a user without a type", () => {
    expect(typeOf({ typeOverride: [] })).toBe(PokemonType.Normal);
  });

  it("strikes everyone around with that type", () => {
    const { events, ally } = playMove("revelation-dance", {
      at: { x: 2, y: 2 },
      caster: { typeOverride: [PokemonType.Electric] },
      foe: { typeOverride: [PokemonType.Ground] },
      ally: { typeOverride: [PokemonType.Water] },
    });
    expect(damageTo(events, "foe")).toBe(0);
    expect(ally().currentHp).toBeLessThan(400);
  });

  it("ignores Normalise, not Électrisation", () => {
    const water = { typeOverride: [PokemonType.Water] };
    expect(typeOf({ ...water, abilityId: "normalize" })).toBe(PokemonType.Water);
    expect(
      typeOf({ ...water, volatileStatuses: [{ type: "electrified", remainingTurns: 1 }] }),
    ).toBe(PokemonType.Electric);
  });
});
