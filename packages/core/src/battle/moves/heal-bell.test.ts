import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function team(allyX: number) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["heal-bell"],
    statusEffects: [{ type: StatusType.Burned, remainingTurns: 3 }],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const ally = MockPokemon.fresh(MockPokemon.base, {
    id: "ally",
    playerId: PlayerId.Player1,
    position: { x: allyX, y: 0 },
    statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: 3 }],
    volatileStatuses: [{ type: StatusType.Confused, remainingTurns: 2 }],
    derivedStats: { movement: 3, jump: 1, initiative: 50 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 1 },
    statusEffects: [{ type: StatusType.Poisoned, remainingTurns: 5 }],
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([caster, ally, foe]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: caster.id,
    moveId: "heal-bell",
    targetPosition: caster.position,
  });
  return { result, state };
}

describe("heal-bell", () => {
  it("cures the major status of the caster and of allies within radius 2", () => {
    const { result, state } = team(2);
    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.StatusRemoved);
    expect(state.pokemon.get("caster")?.statusEffects).toHaveLength(0);
    expect(state.pokemon.get("ally")?.statusEffects).toHaveLength(0);
  });

  it("leaves foes and volatile statuses untouched", () => {
    const { state } = team(2);
    expect(state.pokemon.get("foe")?.statusEffects).toHaveLength(1);
    expect(state.pokemon.get("ally")?.volatileStatuses).toHaveLength(1);
  });

  it("does not reach an ally beyond radius 2", () => {
    expect(team(3).state.pokemon.get("ally")?.statusEffects).toHaveLength(1);
  });
});
