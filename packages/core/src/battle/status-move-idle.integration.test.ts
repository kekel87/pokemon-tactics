import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Category } from "../enums/category";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { FOE_TILE, setupMove, volatile, ZERO_STAT_STAGES } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const stages = (stage: number) =>
  Object.fromEntries(Object.keys(ZERO_STAT_STAGES).map((stat) => [stat, stage])) as Record<
    keyof typeof ZERO_STAT_STAGES,
    number
  >;

const FOES: Record<string, Partial<PokemonInstance>> = {
  plain: {},
  ghost: { typeOverride: [PokemonType.Ghost] },
  grass: { typeOverride: [PokemonType.Grass] },
  electric: { typeOverride: [PokemonType.Electric] },
  dark: { typeOverride: [PokemonType.Dark] },
  lowered: { statStages: stages(-6) },
  boosted: { statStages: stages(6) },
  paralyzed: { statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: -1 }] },
  cloned: { substituteHp: 50 },
  confused: volatile(StatusType.Confused, 3),
  taunted: volatile(StatusType.Taunted, 3),
  wounded: { currentHp: 100 },
  holder: { heldItemId: HeldItemId.SitrusBerry },
  active: { lastUsedMoveId: "tackle", moveIds: ["tackle", "ember"] },
};

function isIdle(moveId: string, foe: Partial<PokemonInstance>): boolean {
  return setupMove(moveId, { foe }).engine.isStatusMoveIdleOn("caster", moveId, "foe", FOE_TILE);
}

function foeAndBoard({ pokemon, auras, fieldTerrains, entryHazards }: BattleState): string {
  const { orientation, ...foe } = pokemon.get("foe") ?? {};
  return JSON.stringify({ foe, auras, fieldTerrains, entryHazards });
}

describe("BattleEngine.isStatusMoveIdleOn", () => {
  it("never calls idle a move that changes the foe or the board, and touches nothing itself", () => {
    const statusMoves = loadData().moves.filter((move) => move.category === Category.Status);
    const mistaken: string[] = [];
    let idleCount = 0;
    for (const { id: moveId } of statusMoves) {
      for (const [name, foe] of Object.entries(FOES)) {
        const { engine, state } = setupMove(moveId, { foe });
        const action = engine
          .getLegalActions(PlayerId.Player1)
          .find(
            (legal) =>
              legal.kind === ActionKind.UseMove &&
              legal.targetPosition.x === FOE_TILE.x &&
              legal.targetPosition.y === FOE_TILE.y,
          );
        if (action === undefined) {
          continue;
        }
        const before = foeAndBoard(state);
        const isCalledIdle = engine.isStatusMoveIdleOn("caster", moveId, "foe", FOE_TILE);
        if (foeAndBoard(state) !== before) {
          mistaken.push(`${moveId} on ${name}: the forecast wrote on the board`);
        }
        if (!isCalledIdle) {
          continue;
        }
        idleCount++;
        engine.submitAction(PlayerId.Player1, action);
        if (foeAndBoard(state) !== before) {
          mistaken.push(`${moveId} on ${name}: it does something`);
        }
      }
    }
    expect(mistaken).toEqual([]);
    expect(idleCount).toBeGreaterThan(300);
  });

  it.each([
    ["Regard Noir on a Ghost", "mean-look", FOES.ghost],
    ["Barrage on a Ghost", "block", FOES.ghost],
    ["Rugissement at the bottom", "growl", FOES.lowered],
    [
      "Rugissement under Garde Large",
      "growl",
      { activeDefense: { kind: DefensiveKind.WideGuard, appliedAtAction: 0 } },
    ],
  ])("tells %s", (_name, moveId, foe) => {
    expect(isIdle(moveId, foe ?? {})).toBe(true);
  });

  it.each([
    ["Rugissement on a Ghost", "growl", FOES.ghost],
    ["Regard Noir on anyone else", "mean-look", FOES.plain],
    ["an attack, even one that wounds nobody", "tackle", FOES.ghost],
    ["Mimique, which calls another move", "mirror-move", FOES.plain],
  ])("leaves out %s", (_name, moveId, foe) => {
    expect(isIdle(moveId, foe ?? {})).toBe(false);
  });
});
