import { afterEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { eventTypes, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

afterEach(() => {
  vi.restoreAllMocks();
});

function incinerate(foe: Partial<PokemonInstance>) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  return playMove("incinerate", { foe });
}

const liechi = { heldItemId: HeldItemId.LiechiBerry };

describe("Calcination and the held item", () => {
  it("burns a Joyau Normal", () => {
    const { foe, events } = incinerate({ heldItemId: HeldItemId.NormalGem });

    expect(foe.heldItemId).toBeUndefined();
    expect(events).toContainEqual({
      type: BattleEventType.ItemBurned,
      pokemonId: "foe",
      itemId: HeldItemId.NormalGem,
    });
  });

  it("leaves an item that is neither a berry nor a gem", () => {
    const { foe, events } = incinerate({ heldItemId: HeldItemId.Leftovers });

    expect(foe.heldItemId).toBe(HeldItemId.Leftovers);
    expect(eventTypes(events)).not.toContain(BattleEventType.ItemBurned);
  });

  it("cannot reach the berry behind a Clone", () => {
    const { foe } = incinerate({ ...liechi, substituteHp: 500 });

    expect(foe.heldItemId).toBe(HeldItemId.LiechiBerry);
  });

  it("is held off by Glu", () => {
    const { foe, events } = incinerate({ ...liechi, abilityId: "sticky-hold" });

    expect(foe.heldItemId).toBe(HeldItemId.LiechiBerry);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.AbilityActivated,
        abilityId: "sticky-hold",
      }),
    );
  });

  it("burns nothing on a target it knocks out", () => {
    const { events } = incinerate({ ...liechi, currentHp: 1 });

    expect(eventTypes(events)).not.toContain(BattleEventType.ItemBurned);
  });
});
