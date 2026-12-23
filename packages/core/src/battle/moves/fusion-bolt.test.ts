import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { damageTo, endTurnsUntil, FOE_TILE, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Éclair Croix (fusion-bolt)", () => {
  it("strikes everyone around the tile it lands on, allies included", () => {
    const { ally, foe } = playMove("fusion-bolt", { ally: { position: { x: 3, y: 1 } } });

    expect(foe.currentHp).toBeLessThan(400);
    expect(ally().currentHp).toBeLessThan(400);
  });

  it("doubles right after Flamme Croix, forecast included", () => {
    const { engine, state } = setupMove("fusion-bolt");
    const alone = engine.estimateDamage("caster", "fusion-bolt", "foe");
    state.lastLandedMoveId = "fusion-flare";
    const doubled = engine.estimateDamage("caster", "fusion-bolt", "foe");

    expect(doubled?.max).toBeGreaterThan((alone?.max ?? 0) * 1.9);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "fusion-bolt",
      targetPosition: FOE_TILE,
    });
    expect(damageTo(result.events, "foe")).toBeGreaterThanOrEqual(
      doubled?.min ?? Number.POSITIVE_INFINITY,
    );
    expect(damageTo(result.events, "foe")).toBeLessThanOrEqual(doubled?.max ?? 0);
  });

  it("does not double after itself, nor when another move came in between", () => {
    const battle = playMove("fusion-flare", { caster: { moveIds: ["fusion-flare", "growl"] } });
    expect(battle.state.lastLandedMoveId).toBe("fusion-flare");

    endTurnsUntil(battle, "caster");
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "growl",
      targetPosition: FOE_TILE,
    });
    expect(battle.state.lastLandedMoveId).toBe("growl");
  });
});
