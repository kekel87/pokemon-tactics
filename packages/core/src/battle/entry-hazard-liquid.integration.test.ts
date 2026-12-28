import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { MoveFailedReason } from "../enums/move-failed-reason";
import { PlayerId } from "../enums/player-id";
import { TerrainType } from "../enums/terrain-type";
import { buildMoveTestEngine, damageTo, FOE_TILE, MockPokemon, setupMove } from "../testing";

const TILE = { x: 2, y: 4 };

function cast(moveId: string, terrain: TerrainType) {
  const owner = MockPokemon.fresh(MockPokemon.base, {
    id: "owner",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: [moveId],
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 5, y: 5 },
  });
  const { engine, state } = buildMoveTestEngine([owner, foe], {
    prepareState: (fresh) => {
      const tile = fresh.grid[TILE.y]?.[TILE.x];
      if (tile) {
        tile.terrain = terrain;
      }
    },
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "owner",
    moveId,
    targetPosition: TILE,
  });
  const failure = result.events.find((event) => event.type === BattleEventType.MoveFailed);
  return { success: result.success, hazards: state.entryHazards, failure };
}

const LIQUIDS = [TerrainType.Water, TerrainType.DeepWater, TerrainType.Swamp, TerrainType.Lava];

afterEach(() => vi.restoreAllMocks());

describe("entry hazards on a liquid tile", () => {
  it.each(
    ["spikes", "toxic-spikes", "sticky-web"].flatMap((moveId) =>
      LIQUIDS.map((terrain) => [moveId, terrain] as const),
    ),
  )("%s sinks in %s and says why", (moveId, terrain) => {
    const { success, hazards, failure } = cast(moveId, terrain);

    expect(success).toBe(true);
    expect(hazards).toEqual([]);
    expect(failure).toMatchObject({ moveId, reason: MoveFailedReason.HazardSank });
  });

  it("Vagues à Lames wounds a foe in the water, and its Picots sink unsaid", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const { engine, state } = setupMove("ceaseless-edge");
    const tile = state.grid[FOE_TILE.y]?.[FOE_TILE.x];
    if (tile) {
      tile.terrain = TerrainType.Water;
    }
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "ceaseless-edge",
      targetPosition: FOE_TILE,
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(state.entryHazards).toEqual([]);
    expect(events.some((event) => event.type === BattleEventType.MoveFailed)).toBe(false);
  });

  it.each(LIQUIDS)("Piège de Roc floats on %s", (terrain) => {
    const { hazards, failure } = cast("stealth-rock", terrain);

    expect(hazards).toHaveLength(1);
    expect(failure).toBeUndefined();
  });

  it.each([TerrainType.Magma, TerrainType.Ice, TerrainType.Sand])(
    "Picots still hold on %s",
    (terrain) => {
      expect(cast("spikes", terrain).hazards).toHaveLength(1);
    },
  );
});
