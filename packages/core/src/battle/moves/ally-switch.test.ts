import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { MoveFailedReason } from "../../enums/move-failed-reason";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { TerrainType } from "../../enums/terrain-type";
import { ALLY_TILE, buildMoveTestEngine, CASTER_TILE, MockPokemon, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

function setup() {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["ally-switch"],
  });
  const ally = MockPokemon.fresh(MockPokemon.base, {
    id: "ally",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 0 },
  });
  return buildMoveTestEngine([caster, ally]);
}

describe("ally-switch", () => {
  it("swaps grid positions with the target ally", () => {
    const { engine, state } = setup();

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "ally-switch",
      targetPosition: { x: 2, y: 0 },
    });

    expect(result.events.map((event) => event.type)).toContain(BattleEventType.AlliesSwapped);
    expect(state.pokemon.get("caster")?.position).toEqual({ x: 2, y: 0 });
    expect(state.pokemon.get("ally")?.position).toEqual({ x: 0, y: 0 });
  });

  const flying: Partial<PokemonInstance> = { typeOverride: [PokemonType.Flying] };
  const water: Partial<PokemonInstance> = { typeOverride: [PokemonType.Water] };

  function setupOver(
    terrain: TerrainType,
    mons: { caster?: Partial<PokemonInstance>; ally?: Partial<PokemonInstance> },
    raised = CASTER_TILE,
  ) {
    const built = setupMove("ally-switch", { ally: {}, ...mons });
    const tile = built.state.grid[raised.y]?.[raised.x];
    if (tile) {
      tile.terrain = terrain;
    }
    const swap = () =>
      built.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "ally-switch",
        targetPosition: ALLY_TILE,
      }).events;
    return { ...built, swap };
  }

  it.each([
    ["an ally on foot into a tree", TerrainType.Obstacle, { caster: flying }, CASTER_TILE],
    ["its user on foot into a tree", TerrainType.Obstacle, { ally: flying }, ALLY_TILE],
  ])("fails, and is foreseen to, rather than put %s", (_case, terrain, mons, raised) => {
    const { engine, state, swap } = setupOver(terrain, mons, raised);

    expect(engine.isStatusMoveIdleOn("caster", "ally-switch", "ally")).toBe(true);
    expect(swap()).toContainEqual({
      type: BattleEventType.MoveFailed,
      attackerId: "caster",
      moveId: "ally-switch",
      reason: MoveFailedReason.NoFooting,
    });
    expect(state.pokemon.get("caster")?.position).toEqual(CASTER_TILE);
    expect(state.pokemon.get("ally")?.position).toEqual(ALLY_TILE);
    expect(state.grid[CASTER_TILE.y]?.[CASTER_TILE.x]?.occupantId).toBe("caster");
  });

  it("still drops an ally that can't swim into the deep, and drowns it (decision 642)", () => {
    const { engine, state, swap } = setupOver(TerrainType.DeepWater, { caster: water });

    expect(engine.isStatusMoveIdleOn("caster", "ally-switch", "ally")).toBe(false);
    swap();
    expect(state.pokemon.get("ally")?.currentHp).toBe(0);
  });

  it("swaps two flyers above a tree", () => {
    const { engine, state, swap } = setupOver(TerrainType.Obstacle, {
      caster: flying,
      ally: flying,
    });

    expect(engine.isStatusMoveIdleOn("caster", "ally-switch", "ally")).toBe(false);
    swap();
    expect(state.pokemon.get("ally")?.position).toEqual(CASTER_TILE);
  });
});
