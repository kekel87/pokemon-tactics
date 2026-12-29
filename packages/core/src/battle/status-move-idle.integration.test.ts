import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Category } from "../enums/category";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { ALLY_TILE, FOE_TILE, setupMove, volatile, ZERO_STAT_STAGES } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";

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
  flying: { semiInvulnerableState: SemiInvulnerableState.Flying },
  active: { lastUsedMoveId: "tackle", moveIds: ["tackle", "ember"] },
};

function isIdle(moveId: string, foe: Partial<PokemonInstance>): boolean {
  return setupMove(moveId, { foe }).engine.isStatusMoveIdleOn("caster", moveId, "foe", FOE_TILE);
}

/** Everything a move can leave behind, but the turn it takes and the way its user faces. */
function boardOf(state: BattleState): string {
  const { auras, fieldTerrains, entryHazards, distortionZones, fieldGlobalZones } = state;
  const mons = ["caster", "foe"].map((id) => {
    const { currentHp, statStages, statusEffects, volatileStatuses, heldItemId, substituteHp } =
      state.pokemon.get(id) ?? {};
    const { abilityId, abilityIdOverride, typeOverride, position } = state.pokemon.get(id) ?? {};
    return {
      ...{ currentHp, statStages, statusEffects, volatileStatuses, heldItemId, substituteHp },
      ...{ abilityId, abilityIdOverride, typeOverride, position },
    };
  });
  return JSON.stringify({
    ...{ mons, auras, fieldTerrains, entryHazards, distortionZones, fieldGlobalZones },
    ...{ weather: state.weather, tailwind: state.tailwind, strikes: state.pendingStrikes },
  });
}

describe("BattleEngine.isStatusMoveIdleOn", () => {
  const statusMoves = loadData().moves.filter((move) => move.category === Category.Status);
  let idleCount = 0;

  it.each(Object.entries(FOES))(
    "never calls idle a move that changes a %s foe or the board, and touches nothing itself",
    (_name, foe) => {
      const mistaken: string[] = [];
      for (const { id: moveId } of statusMoves) {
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
        const before = boardOf(state);
        const isCalledIdle = engine.isStatusMoveIdleOn("caster", moveId, "foe", FOE_TILE);
        if (boardOf(state) !== before) {
          mistaken.push(`${moveId}: the forecast wrote on the board`);
        }
        if (!isCalledIdle) {
          continue;
        }
        idleCount++;
        const cost = engine.previewUserHpLoss("caster", moveId, FOE_TILE)?.min ?? 0;
        engine.submitAction(PlayerId.Player1, action);
        const caster = state.pokemon.get("caster");
        if (caster !== undefined) {
          caster.currentHp += cost;
        }
        if (boardOf(state) !== before) {
          mistaken.push(`${moveId}: it does something`);
        }
      }
      expect(mistaken).toEqual([]);
    },
  );

  it("has judged enough idle moves above to mean something", () => {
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

  it.each(["spikes", "stealth-rock", "toxic-spikes", "sticky-web", "tailwind"])(
    "leaves out %s, laid around a foe in flight",
    (moveId) => {
      expect(isIdle(moveId, FOES.flying ?? {})).toBe(false);
    },
  );

  it("tells Vœu Soin on an unhurt ally", () => {
    const { engine } = setupMove("healing-wish", { ally: {} });
    expect(engine.isStatusMoveIdleOn("caster", "healing-wish", "ally", ALLY_TILE)).toBe(true);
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
