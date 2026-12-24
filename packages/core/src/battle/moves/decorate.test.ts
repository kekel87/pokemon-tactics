import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { ALLY_TILE, playMove, selectableMoves, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Nappage (decorate)", () => {
  it("raises an ally's Attack and Sp. Atk by 2, not its user's", () => {
    const { caster, ally } = playMove("decorate", { at: ALLY_TILE, ally: {} });

    expect(ally().statStages).toMatchObject({ [StatName.Attack]: 2, [StatName.SpAttack]: 2 });
    expect(caster.statStages).toMatchObject({ [StatName.Attack]: 0, [StatName.SpAttack]: 0 });
  });

  it("is of no use without an ally beside its user", () => {
    expect(selectableMoves(setupMove("decorate"))).toEqual(new Set());
  });
});
