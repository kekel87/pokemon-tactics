import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon, ZERO_STAT_STAGES } from "../../testing";

function fire(foeX: number, defenseStage = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["sacred-sword"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
    statStages: { ...ZERO_STAT_STAGES, [StatName.Defense]: defenseStage },
  });
  const { engine } = buildMoveTestEngine([attacker, foe], { gridSize: 8, random: () => 0.99 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "sacred-sword",
    targetPosition: { x: foeX, y: 2 },
  });
}

describe("sacred-sword", () => {
  it("hits the foe on the targeted tile", () => {
    expect(damageTo(fire(1).events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe two tiles away", () => {
    expect(damageTo(fire(3).events, "foe")).toBe(0);
  });

  it("ignores the foe's Defense boosts", () => {
    expect(damageTo(fire(1, 2).events, "foe")).toBe(damageTo(fire(1, 0).events, "foe"));
  });

  it("ignores the foe's Defense drops too", () => {
    expect(damageTo(fire(1, -2).events, "foe")).toBe(damageTo(fire(1, 0).events, "foe"));
  });
});
