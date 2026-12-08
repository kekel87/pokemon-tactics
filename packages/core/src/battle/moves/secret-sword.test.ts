import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

const BASE_STATS = {
  hp: 900,
  attack: 50,
  defense: 50,
  spAttack: 50,
  spDefense: 50,
  speed: 50,
};

function fire(foeX: number, foeStats: typeof BASE_STATS = BASE_STATS) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["secret-sword"],
    combatStats: { hp: 100, attack: 50, defense: 50, spAttack: 100, spDefense: 50, speed: 50 },
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    combatStats: foeStats,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine } = buildMoveTestEngine([attacker, foe], { gridSize: 8, random: () => 0 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "secret-sword",
    targetPosition: { x: foeX, y: 2 },
  });
}

describe("secret-sword", () => {
  it("hits the foe on the targeted tile", () => {
    expect(damageTo(fire(1).events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe two tiles away", () => {
    expect(damageTo(fire(3).events, "foe")).toBe(0);
  });

  it("deals less damage to a high-Defense target despite low Special Defense", () => {
    const highDefense = damageTo(
      fire(1, { ...BASE_STATS, defense: 200, spDefense: 30 }).events,
      "foe",
    );
    const highSpDefense = damageTo(
      fire(1, { ...BASE_STATS, defense: 30, spDefense: 200 }).events,
      "foe",
    );
    expect(highDefense).toBeLessThan(highSpDefense);
  });

  it("ignores the target's Special Defense", () => {
    const baseline = damageTo(fire(1).events, "foe");
    const highSpDefense = damageTo(fire(1, { ...BASE_STATS, spDefense: 200 }).events, "foe");
    expect(highSpDefense).toBe(baseline);
  });
});
