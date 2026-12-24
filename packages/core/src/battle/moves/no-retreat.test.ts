import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, endTurnsUntil, playMove, selectableMoves } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;
const moveIds = ["no-retreat", "tackle"];

describe("Ultime Bastion (no-retreat)", () => {
  it("raises five stats, and roots its user for good", () => {
    const battle = playMove("no-retreat", { at, caster: { moveIds } });
    expect(battle.caster.statStages).toMatchObject({
      [StatName.Attack]: 1,
      [StatName.Defense]: 1,
      [StatName.SpAttack]: 1,
      [StatName.SpDefense]: 1,
      [StatName.Speed]: 1,
    });

    for (let turn = 0; turn < 6; turn++) {
      endTurnsUntil(battle, "caster");
      const actions = battle.engine.getLegalActions(PlayerId.Player1);
      expect(actions.some((action) => action.kind === ActionKind.Move)).toBe(false);
    }
  });

  it("works only once, even for one that nothing holds", () => {
    const casters: Partial<PokemonInstance>[] = [{}, { heldItemId: HeldItemId.ShedShell }];
    for (const caster of casters) {
      const battle = playMove("no-retreat", { at, caster: { moveIds, ...caster } });
      endTurnsUntil(battle, "caster");
      expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
    }
  });

  it("leaves its other moves to the holder of a Choice item", () => {
    const caster = { moveIds, heldItemId: HeldItemId.ChoiceScarf };
    const battle = playMove("no-retreat", { at, caster });
    expect(battle.caster.lockedMoveId).toBeUndefined();
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
  });
});
