import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { CASTER_TILE, FOE_TILE, playMove, setupMove } from "../testing";
import { isSamePosition } from "../utils/is-same-position";
import { isOffensiveMove } from "./pressure";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const IMMUNE_TYPE: Partial<Record<PokemonType, PokemonType>> = {
  [PokemonType.Normal]: PokemonType.Ghost,
  [PokemonType.Fighting]: PokemonType.Ghost,
  [PokemonType.Ghost]: PokemonType.Normal,
  [PokemonType.Electric]: PokemonType.Ground,
  [PokemonType.Ground]: PokemonType.Flying,
  [PokemonType.Poison]: PokemonType.Steel,
  [PokemonType.Psychic]: PokemonType.Dark,
  [PokemonType.Dragon]: PokemonType.Fairy,
};

/** What tells of a move otherwise: it failed, still charges, or struck after all (Myria-Flèches). */
const TOLD_OTHERWISE: ReadonlySet<BattleEventType> = new Set([
  BattleEventType.MoveFailed,
  BattleEventType.MoveCharging,
  BattleEventType.CriticalHit,
]);

describe("what the player is told of a move that does nothing", () => {
  it("names once the target an attack can't affect, whatever the attack", () => {
    const mistold: string[] = [];
    let toldCount = 0;
    for (const move of loadData().moves.filter(isOffensiveMove)) {
      const immuneType = IMMUNE_TYPE[move.type];
      const foe = { typeOverride: immuneType === undefined ? [] : [immuneType] };
      if (
        immuneType === undefined ||
        !setupMove(move.id, { foe })
          .engine.getLegalActions(PlayerId.Player1)
          .some(
            (action) =>
              action.kind === ActionKind.UseMove && isSamePosition(action.targetPosition, FOE_TILE),
          )
      ) {
        continue;
      }
      const { events } = playMove(move.id, { foe });
      const told = events.filter(
        (event) =>
          event.type === BattleEventType.DamageDealt &&
          event.targetId === "foe" &&
          event.effectiveness === 0,
      );
      if (told.length === 1) {
        toldCount++;
      } else if (told.length > 1 || !events.some(({ type }) => TOLD_OTHERWISE.has(type))) {
        mistold.push(move.id);
      }
    }
    expect(mistold).toEqual([]);
    expect(toldCount).toBeGreaterThan(100);
  });

  it.each(Object.values(DefensiveKind))("tells it once when %s stops a status move", (kind) => {
    for (const moveId of ["growl", "thunder-wave", "tickle", "mean-look"]) {
      const { events, foe } = playMove(moveId, {
        foe: { activeDefense: { kind, appliedAtAction: 0 } },
      });
      const told = events.filter((event) => event.type === BattleEventType.DefenseTriggered);
      const isUntouched =
        foe.statusEffects.length === 0 &&
        foe.volatileStatuses.length === 0 &&
        Object.values(foe.statStages).every((stage) => stage === 0);
      expect(told, moveId).toHaveLength(isUntouched ? 1 : 0);
    }
  });

  it.each([
    ["levitate", "earthquake", { at: CASTER_TILE }],
    ["earth-eater", "earthquake", { at: CASTER_TILE }],
    ["water-absorb", "water-gun", {}],
    ["storm-drain", "water-gun", {}],
    ["dry-skin", "water-gun", {}],
    ["volt-absorb", "thunderbolt", {}],
    ["lightning-rod", "thunderbolt", {}],
    ["motor-drive", "thunderbolt", {}],
    ["flash-fire", "ember", {}],
    ["well-baked-body", "ember", {}],
    ["sap-sipper", "razor-leaf", {}],
    ["wonder-guard", "tackle", {}],
  ])("lets %s alone tell that it stops %s", (abilityId, moveId, aim) => {
    const { events } = playMove(moveId, { foe: { abilityId }, ...aim });
    const activated = events.some(
      (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
    );
    const untold = events.filter(
      (event) =>
        event.type === BattleEventType.DamageDealt &&
        event.effectiveness === 0 &&
        event.isToldByAbility !== true,
    );
    expect(activated).toBe(true);
    expect(untold).toEqual([]);
  });
});
