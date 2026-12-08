import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(targetX: number, targetY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["bolt-strike"],
    currentHp: 400,
    maxHp: 400,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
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
    moveId: "bolt-strike",
    targetPosition: { x: targetX, y: targetY },
  });
  return { result, state };
}

describe("bolt-strike", () => {
  it("dashes up to the foe at the maximum distance (3 tiles) and hits it", () => {
    const { result, state } = fire(3);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 2, y: 2 });
  });

  it("dashes into empty space without hitting anyone", () => {
    const { result, state } = fire(0, 5);
    expect(result.success).toBe(true);
    expect(damageTo(result.events, "foe")).toBe(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 0, y: 5 });
  });

  it("paralyzes the foe on a lucky 20% roll", () => {
    expect(fire(3, 2, 0).state.pokemon.get("foe")?.statusEffects).toContainEqual(
      expect.objectContaining({ type: StatusType.Paralyzed }),
    );
  });

  it("does not paralyze the foe on an unlucky roll", () => {
    const { result, state } = fire(3, 2, 0.5);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.statusEffects).toHaveLength(0);
  });

  it("deals no recoil to the attacker", () => {
    expect(damageTo(fire(3).result.events, "attacker")).toBe(0);
  });
});
