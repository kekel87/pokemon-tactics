import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["frost-breath"],

    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: foeY },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => random });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "frost-breath",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("frost-breath", () => {
  it("hits a foe adjacent in the cone", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("hits a foe at the far end of the cone (2 tiles)", () => {
    expect(damageTo(fire(2).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe beyond the cone range", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBe(0);
  });

  it("does not hit a foe off the cone axis", () => {
    expect(damageTo(fire(0, 5).result.events, "foe")).toBe(0);
  });

  it("always lands a critical hit", () => {
    expect(fire(1, 2, 0.5).result.events.map((e) => e.type)).toContain(BattleEventType.CriticalHit);
  });
});
