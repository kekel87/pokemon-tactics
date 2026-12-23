import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { endTurnsUntil, FOE_TILE, playMove, selectableMoves } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "gigaton-hammer";
const sturdyFoe = { currentHp: 4000, maxHp: 4000 };

function strike(battle: ReturnType<typeof playMove>, moveId: string): boolean {
  return battle.engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: FOE_TILE,
  }).success;
}

describe("Marteau Mastoc (gigaton-hammer)", () => {
  it("can't be played two turns in a row", () => {
    const battle = playMove(MOVE, { caster: { moveIds: [MOVE, "tackle"] }, foe: sturdyFoe });
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
    expect(strike(battle, MOVE)).toBe(false);
    expect(battle.engine.previewMove("caster", MOVE, "foe")?.damage ?? null).toBeNull();
  });

  it("comes back after another move", () => {
    const battle = playMove(MOVE, { caster: { moveIds: [MOVE, "tackle"] }, foe: sturdyFoe });
    endTurnsUntil(battle, "caster");
    strike(battle, "tackle");
    endTurnsUntil(battle, "caster");
    expect(strike(battle, MOVE)).toBe(true);
  });

  it("comes back after a turn without a move", () => {
    const battle = playMove(MOVE, { foe: sturdyFoe });
    endTurnsUntil(battle, "caster");
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toContain(MOVE);
  });
});
