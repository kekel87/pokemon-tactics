import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { endTurnsUntil, playMove, selectableMoves, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Tourmente (torment)", () => {
  it("lands for good", () => {
    const { foe } = playMove("torment");

    expect(foe.volatileStatuses).toMatchObject([
      { type: StatusType.Tormented, remainingTurns: -1 },
    ]);
  });

  it("seals the move of the previous turn, until a turn without a move", () => {
    const battle = playMove("tackle", {
      caster: { ...volatile(StatusType.Tormented), moveIds: ["tackle", "growl"] },
    });
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle, PlayerId.Player1)).toEqual(new Set(["growl"]));

    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle, PlayerId.Player1)).toEqual(new Set(["tackle", "growl"]));
  });
});
