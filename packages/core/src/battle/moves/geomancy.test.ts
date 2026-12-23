import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, endTurnsUntil, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const raised = { [StatName.SpAttack]: 2, [StatName.SpDefense]: 2, [StatName.Speed]: 2 };

describe("Géo-Contrôle (geomancy)", () => {
  it("draws its strength for a turn, then raises three stats by two", () => {
    const battle = playMove("geomancy", { at: CASTER_TILE });
    expect(battle.caster.chargingMove?.moveId).toBe("geomancy");
    expect(battle.caster.statStages[StatName.SpAttack]).toBe(0);

    endTurnsUntil(battle, "caster");
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "geomancy",
      targetPosition: CASTER_TILE,
    });

    expect(battle.caster.statStages).toMatchObject(raised);
  });

  it("goes off at once with Herbe Pouvoir", () => {
    const { caster } = playMove("geomancy", {
      at: CASTER_TILE,
      caster: { heldItemId: "power-herb" },
    });

    expect(caster.statStages).toMatchObject(raised);
    expect(caster.heldItemId).toBeUndefined();
  });
});
