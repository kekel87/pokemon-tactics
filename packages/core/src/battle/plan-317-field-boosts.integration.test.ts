import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postFieldTerrain } from "./field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.05);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Moteur à Hadrons (hadron-engine)", () => {
  function maxDamage(moveId: string, abilityId: string | undefined, onTerrain: boolean): number {
    const { engine, state } = setupMove(moveId, { caster: { abilityId } });
    state.fieldTerrains.length = 0;
    const caster = state.pokemon.get("caster");
    if (caster && onTerrain) {
      postFieldTerrain(state, caster, FieldTerrain.Electric);
    }
    return engine.estimateDamage("caster", moveId, "foe")?.max ?? 0;
  }

  it("boosts special moves by a third on Electric Terrain, in the forecast too", () => {
    const ratio = (moveId: string, onTerrain: boolean) =>
      maxDamage(moveId, "hadron-engine", onTerrain) / maxDamage(moveId, undefined, onTerrain);

    expect(ratio("swift", true)).toBeCloseTo(4 / 3, 1);
    expect(ratio("swift", false)).toBe(1);
    expect(ratio("tackle", true)).toBe(1);
  });
});

describe("Paléosynthèse, Charge Quantique: a Speed peak", () => {
  const FAST = { attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 200, hp: 100 };

  it("gains half as much CT again", () => {
    const rank = (caster: Partial<PokemonInstance>) => {
      const { engine } = setupMove("tackle", {
        caster: {
          baseStats: FAST,
          combatStats: FAST,
          heldItemId: HeldItemId.BoosterEnergy,
          ...caster,
        },
        foe: { baseStats: FAST, combatStats: FAST },
      });
      return engine.predictCtTimeline(20).filter(({ pokemonId }) => pokemonId === "caster").length;
    };
    expect(rank({ abilityId: "protosynthesis" })).toBeGreaterThan(rank({}));
    expect(rank({ abilityId: "quark-drive" })).toBeGreaterThan(rank({}));
    expect(rank({ abilityId: "protosynthesis", combatStats: { ...FAST, attack: 300 } })).toBe(
      rank({}),
    );
  });
});
