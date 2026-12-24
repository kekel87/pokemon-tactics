import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { Position } from "../../types/position";

interface CastOptions {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  foePosition?: Position;
  target?: Position;
  random?: number;
}

function cast(moveId: string, options: CastOptions = {}) {
  vi.spyOn(Math, "random").mockReturnValue(options.random ?? 0.5);
  const foePosition = options.foePosition ?? { x: 3, y: 2 };
  const { engine, state } = buildMoveTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "caster",
      playerId: PlayerId.Player1,
      position: { x: 1, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      moveIds: [moveId],
      ...options.caster,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: foePosition,
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Psychic],
      ...options.foe,
    }),
  ]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: options.target ?? foePosition,
  });
  vi.restoreAllMocks();
  return { state, result, damage: damageTo(result.events, "foe") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("aqua-step", () => {
  it("dashes next to the target, hits it and raises the caster's Speed by 1", () => {
    const { state, damage } = cast("aqua-step");

    expect(damage).toBeGreaterThan(0);
    expect(state.pokemon.get("caster")?.position).toEqual({ x: 2, y: 2 });
    expect(state.pokemon.get("caster")?.statStages.speed).toBe(1);
  });

  it.each(["queenly-majesty", "dazzling", "armor-tail"])(
    "is no priority move: %s lets it through, first or repeated by Danseuse",
    (abilityId) => {
      const { result, state } = cast("aqua-step", {
        caster: { abilityId, currentHp: 300, maxHp: 300 },
        foe: { abilityId: "dancer" },
      });

      expect(result.events).not.toContainEqual(
        expect.objectContaining({ type: BattleEventType.AbilityActivated, abilityId }),
      );
      expect(state.pokemon.get("caster")?.currentHp).toBeLessThan(300);
    },
  );
});
