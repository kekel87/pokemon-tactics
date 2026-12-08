import { afterEach, describe, expect, it, vi } from "vitest";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { buildItemTestEngine, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function intimidatedBy(holder: Partial<PokemonInstance>) {
  return buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "intimidator",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      abilityId: "intimidate",
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "holder",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      ...holder,
    }),
  ]).state.pokemon.get("holder");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Orbe Frousse (adrenaline-orb)", () => {
  it("raises Speed and is consumed when Intimidation hits the holder", () => {
    const holder = intimidatedBy({ heldItemId: HeldItemId.AdrenalineOrb, abilityId: "run-away" });

    expect(holder?.statStages.attack).toBe(-1);
    expect(holder?.statStages.speed).toBe(1);
    expect(holder?.heldItemId).toBeUndefined();
  });

  it("still triggers when Hyper Cutter blocks the drop", () => {
    const holder = intimidatedBy({
      heldItemId: HeldItemId.AdrenalineOrb,
      abilityId: "hyper-cutter",
    });

    expect(holder?.statStages.attack).toBe(0);
    expect(holder?.statStages.speed).toBe(1);
  });

  it("does nothing when the holder is immune to Intimidation itself", () => {
    const holder = intimidatedBy({ heldItemId: HeldItemId.AdrenalineOrb, abilityId: "own-tempo" });

    expect(holder?.statStages.speed).toBe(0);
    expect(holder?.heldItemId).toBe(HeldItemId.AdrenalineOrb);
  });
});
