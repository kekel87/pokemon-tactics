import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { buildItemTestEngine, MockPokemon } from "../../testing";

function setup(heldItemId: HeldItemId | undefined, targetPosition: { x: number; y: number }) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
    moveIds: ["judgment"],
    ...(heldItemId === undefined ? {} : { heldItemId }),
  });
  const ghost = MockPokemon.fresh(MockPokemon.base, {
    id: "ghost",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 0 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
    typeOverride: [PokemonType.Ghost],
  });
  const { engine, state } = buildItemTestEngine([caster, ghost]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "judgment",
    targetPosition,
  });
  return { result, ghost: state.pokemon.get("ghost"), maxHp: ghost.maxHp };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("judgment", () => {
  it("hits a single target up to 4 tiles away with its Plate's type", () => {
    const { result, ghost, maxHp } = setup(HeldItemId.SpookyPlate, { x: 3, y: 0 });

    expect(result.success).toBe(true);
    expect(ghost?.currentHp).toBeLessThan(maxHp);
  });

  it("stays Normal without a Plate, so a Ghost is immune", () => {
    const { ghost, maxHp } = setup(undefined, { x: 3, y: 0 });

    expect(ghost?.currentHp).toBe(maxHp);
  });

  it("can't aim beyond 4 tiles", () => {
    const { result } = setup(HeldItemId.SpookyPlate, { x: 5, y: 0 });

    expect(result.success).toBe(false);
  });
});
