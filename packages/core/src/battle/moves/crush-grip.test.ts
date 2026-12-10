import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0, foeHp = 900) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["crush-grip"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: foeHp,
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
    moveId: "crush-grip",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("crush-grip", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond melee range", () => {
    const { result } = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("hits harder a full-HP foe than the same foe at 25% HP", () => {
    const full = damageTo(fire(1, 0, 900).result.events, "foe");
    const low = damageTo(fire(1, 0, 225).result.events, "foe");
    expect(full).toBeGreaterThan(low);
  });

  it("hits harder than Hard Press (cap 100) on a full-HP foe", () => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 2 },
      moveIds: ["hard-press"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 1, y: 2 },
      currentHp: 900,
      maxHp: 900,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine } = buildMoveTestEngine([attacker, foe], { gridSize: 8, random: () => 0 });
    const hardPress = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "hard-press",
      targetPosition: { x: 1, y: 2 },
    });
    expect(damageTo(fire(1, 0, 900).result.events, "foe")).toBeGreaterThan(
      damageTo(hardPress.events, "foe"),
    );
  });
});
