import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(otherX: number, otherPlayerId: PlayerId = PlayerId.Player2, attackerHp = 100) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["eruption"],
    currentHp: attackerHp,
    maxHp: 100,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const other = MockPokemon.fresh(MockPokemon.base, {
    id: "other",
    playerId: otherPlayerId,
    position: { x: otherX, y: 2 },
    currentHp: 500,
    maxHp: 500,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine } = buildMoveTestEngine([attacker, other], { random: () => 0.5 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "eruption",
    targetPosition: attacker.position,
  });
}

describe("eruption", () => {
  it("hits a foe at distance 1 of the caster", () => {
    expect(damageTo(fire(1).events, "other")).toBeGreaterThan(0);
  });

  it("hits a foe at distance 2 of the caster", () => {
    expect(damageTo(fire(2).events, "other")).toBeGreaterThan(0);
  });

  it("does not hit a foe at distance 3", () => {
    expect(damageTo(fire(3).events, "other")).toBe(0);
  });

  it("hits an ally at distance 1", () => {
    expect(damageTo(fire(1, PlayerId.Player1).events, "other")).toBeGreaterThan(0);
  });

  it("hits an ally at distance 2", () => {
    expect(damageTo(fire(2, PlayerId.Player1).events, "other")).toBeGreaterThan(0);
  });

  it("does not hit an ally at distance 3", () => {
    expect(damageTo(fire(3, PlayerId.Player1).events, "other")).toBe(0);
  });

  it("hits harder at full HP than at low HP", () => {
    const full = damageTo(fire(1, PlayerId.Player2, 100).events, "other");
    const low = damageTo(fire(1, PlayerId.Player2, 20).events, "other");
    expect(full).toBeGreaterThan(low);
  });
});
