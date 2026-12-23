import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { FieldTerrain } from "../../enums/field-terrain";
import { PlayerId } from "../../enums/player-id";
import { damageTo, FOE_TILE, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { postFieldTerrain } from "../field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function strike(terrain?: FieldTerrain, casterState: Partial<PokemonInstance> = {}) {
  const { engine, state } = setupMove("psyblade", { caster: casterState });
  const caster = state.pokemon.get("caster");
  if (terrain !== undefined && caster !== undefined) {
    postFieldTerrain(state, caster, terrain);
  }
  const foreseen = engine.estimateDamage("caster", "psyblade", "foe", FOE_TILE);
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "psyblade",
    targetPosition: FOE_TILE,
  });
  const dealt = damageTo(events, "foe");
  expect(dealt).toBeGreaterThanOrEqual(foreseen?.min ?? Number.POSITIVE_INFINITY);
  expect(dealt).toBeLessThanOrEqual(foreseen?.max ?? 0);
  return dealt;
}

describe("Lame Psychique (psyblade)", () => {
  it("cuts half as deep again from Champ Électrifié, as foreseen", () => {
    expect(strike(FieldTerrain.Electric) / strike()).toBeCloseTo(1.5, 1);
    expect(strike(FieldTerrain.Grassy)).toBe(strike());
  });

  it("gains nothing for a user off the ground", () => {
    const floating = { abilityId: "levitate" };
    expect(strike(FieldTerrain.Electric, floating)).toBe(strike(undefined, floating));
  });
});
