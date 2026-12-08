import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";

function hit(moveId: string, playerItem?: HeldItemId, foeItem?: HeldItemId) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      moveIds: [moveId],
      heldItemId: playerItem,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Psychic],
      heldItemId: foeItem,
    }),
  ]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { state, damage: damageTo(result.events, "foe") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Joyau Fée (fairy-gem)", () => {
  it("boosts the first Fairy move ×1.3 and is spent", () => {
    const { damage, state } = hit("fairy-wind", HeldItemId.FairyGem);

    expect(damage).toBeCloseTo(hit("fairy-wind").damage * 1.3, -0.5);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
  });
});

describe("Plaque Pixie (pixie-plate)", () => {
  it("boosts Fairy moves ×1.2 and stays held", () => {
    const { damage, state } = hit("fairy-wind", HeldItemId.PixiePlate);

    expect(damage).toBeCloseTo(hit("fairy-wind").damage * 1.2, -0.5);
    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.PixiePlate);
  });
});

describe.each([
  [HeldItemId.KeeBerry, "tackle", "ember", "defense"],
  [HeldItemId.MarangaBerry, "ember", "tackle", "spDefense"],
] as const)("%s", (berry, triggerMove, otherMove, stat) => {
  it(`raises ${stat} by one stage when ${triggerMove} hits, then is eaten`, () => {
    const { state } = hit(triggerMove, undefined, berry);

    expect(state.pokemon.get("foe")?.statStages[stat]).toBe(1);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });

  it(`stays held when ${otherMove} hits`, () => {
    const { state } = hit(otherMove, undefined, berry);

    expect(state.pokemon.get("foe")?.statStages[stat]).toBe(0);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(berry);
  });
});
