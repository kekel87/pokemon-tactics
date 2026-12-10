import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["aqua-cutter"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], {
    gridSize: 8,
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "aqua-cutter",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("aqua-cutter", () => {
  it("hits the foe on the targeted tile", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe two tiles away", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBe(0);
  });

  it("crits on a 10% roll (stage 1 = 1/8, a normal move is 1/24)", () => {
    expect(fire(1, 0.1).result.events.map((event) => event.type)).toContain(
      BattleEventType.CriticalHit,
    );
  });

  it("does not crit on a 50% roll", () => {
    expect(fire(1, 0.5).result.events.map((event) => event.type)).not.toContain(
      BattleEventType.CriticalHit,
    );
  });
});
