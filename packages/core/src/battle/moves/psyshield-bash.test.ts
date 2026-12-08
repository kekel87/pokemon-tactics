import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(targetX: number) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["psyshield-bash"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: targetX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([caster, foe], {
    gridSize: 8,
    random: () => 0,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: caster.id,
    moveId: "psyshield-bash",
    targetPosition: { x: targetX, y: 2 },
  });
  return { result, state };
}

describe("psyshield-bash", () => {
  it("hits a foe at distance 2 and lands adjacent to it", () => {
    const { result, state } = fire(2);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(900);
    expect(state.pokemon.get("caster")?.position).toEqual({ x: 2 - 1, y: 2 });
  });

  it("dashes without damage when the foe is beyond its reach", () => {
    const { result, state } = fire(2 + 2);
    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).not.toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get("caster")?.position).toEqual({ x: 2, y: 2 });
  });

  it("raises the user's Defense by one stage", () => {
    const { state } = fire(2);
    expect(state.pokemon.get("caster")?.statStages[StatName.Defense]).toBe(1);
    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(0);
  });
});
