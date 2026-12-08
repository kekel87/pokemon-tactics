import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";

function hit(heldItemId: HeldItemId | undefined, moveId: string, foeItem?: HeldItemId) {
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
      heldItemId,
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
  return { result, state, damage: damageTo(result.events, "foe") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Joyau Feu (fire-gem)", () => {
  it("boosts the first Fire move ×1.3 and is spent", () => {
    const plain = hit(undefined, "ember").damage;
    const { damage, state, result } = hit(HeldItemId.FireGem, "ember");

    expect(damage).toBeCloseTo(plain * 1.3, -0.5);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
    expect(result.events.some((event) => event.type === BattleEventType.HeldItemConsumed)).toBe(
      true,
    );
  });

  it("stays on a move of another type", () => {
    const { damage, state } = hit(HeldItemId.FireGem, "tackle");

    expect(damage).toBe(hit(undefined, "tackle").damage);
    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.FireGem);
  });

  it("is burned by Calcination like a berry", () => {
    const { state } = hit(undefined, "incinerate", HeldItemId.FireGem);

    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
  });
});

describe.each([
  [HeldItemId.FightingGem, "karate-chop"],
  [HeldItemId.FlyingGem, "gust"],
  [HeldItemId.PoisonGem, "poison-sting"],
  [HeldItemId.GroundGem, "mud-slap"],
  [HeldItemId.RockGem, "rock-throw"],
  [HeldItemId.BugGem, "bug-bite"],
  [HeldItemId.GhostGem, "lick"],
  [HeldItemId.SteelGem, "metal-claw"],
  [HeldItemId.WaterGem, "water-gun"],
  [HeldItemId.GrassGem, "vine-whip"],
  [HeldItemId.ElectricGem, "thunder-shock"],
  [HeldItemId.PsychicGem, "confusion"],
  [HeldItemId.IceGem, "powder-snow"],
  [HeldItemId.DragonGem, "dragon-breath"],
  [HeldItemId.DarkGem, "bite"],
  [HeldItemId.NormalGem, "tackle"],
])("%s", (gem, moveId) => {
  it(`boosts ${moveId} ×1.3 and is spent`, () => {
    const plain = hit(undefined, moveId).damage;
    const { damage, state } = hit(gem, moveId);

    expect(damage).toBeCloseTo(plain * 1.3, -0.5);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
  });
});
