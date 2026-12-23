import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
import { playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const ghost = { typeOverride: [PokemonType.Ghost] };

describe("Techno-Buster (techno-blast)", () => {
  it("takes the type of the Drive its user holds", () => {
    const { events, foe } = playMove("techno-blast", {
      caster: { heldItemId: HeldItemId.BurnDrive },
      foe: ghost,
    });

    expect(foe.currentHp).toBeLessThan(400);
    expect(events.find((event) => event.type === BattleEventType.MoveStarted)).toMatchObject({
      resolvedType: PokemonType.Fire,
    });
  });

  it("stays Normal without a Drive, with a Plate, or with Maladresse", () => {
    for (const caster of [
      {},
      { heldItemId: HeldItemId.FlamePlate },
      { heldItemId: HeldItemId.BurnDrive, abilityId: "klutz" },
    ]) {
      expect(playMove("techno-blast", { caster, foe: ghost }).foe.currentHp).toBe(400);
    }
  });

  it("forecasts the weakness its Drive opens", () => {
    const steel = { typeOverride: [PokemonType.Steel] };
    const forecast = (heldItemId: HeldItemId) =>
      setupMove("techno-blast", { caster: { heldItemId }, foe: steel }).engine.estimateDamage(
        "caster",
        "techno-blast",
        "foe",
      )?.effectiveness;

    expect(forecast(HeldItemId.BurnDrive)).toBe(2);
    expect(forecast(HeldItemId.ChillDrive)).toBe(0.5);
  });
});
