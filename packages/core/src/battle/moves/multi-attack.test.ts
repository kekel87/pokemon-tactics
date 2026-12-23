import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, playMove, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const ghost = { typeOverride: [PokemonType.Ghost] };

describe("Coup Varia-Type (multi-attack)", () => {
  it("takes the type of the Memory its user holds, as forecast", () => {
    const caster = { heldItemId: HeldItemId.GroundMemory };
    const foe = { typeOverride: [PokemonType.Steel] };
    const { engine } = setupMove("multi-attack", { caster, foe });
    const forecast = engine.estimateDamage("caster", "multi-attack", "foe");
    const dealt = damageTo(playMove("multi-attack", { caster, foe }).events, "foe");

    expect(forecast).toMatchObject({ effectiveness: 2, resolvedMoveType: PokemonType.Ground });
    expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(engine.previewCasterMoveContext("caster", "multi-attack")?.resolvedMove.type).toBe(
      PokemonType.Ground,
    );
  });

  it("stays Normal without a Memory, with a Drive or a Plate, or with Maladresse", () => {
    const others: Partial<PokemonInstance>[] = [
      {},
      { heldItemId: HeldItemId.BurnDrive },
      { heldItemId: HeldItemId.FlamePlate },
      { heldItemId: HeldItemId.FireMemory, abilityId: "klutz" },
    ];
    for (const caster of others) {
      expect(playMove("multi-attack", { caster, foe: ghost }).foe.currentHp).toBe(400);
    }
  });

  it("gets nothing from Peau Féérique", () => {
    const { foe } = playMove("multi-attack", { caster: { abilityId: "pixilate" }, foe: ghost });
    expect(foe.currentHp).toBe(400);
  });
});
