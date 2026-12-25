import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  playMove,
  selectableMoves,
  setupMove,
} from "../testing/play-move";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";

/** Morphing on a foe that knows `moveIds`, up to the next turn of the copy. */
function morphedInto(foe: Partial<PokemonInstance>) {
  const battle = playMove("transform", { foe });
  endTurnsUntil(battle, "caster");
  return battle;
}

describe("a Morphing copy plays with the moves it copied", () => {
  it("must use the others before Dernier Recours", () => {
    const battle = morphedInto({ moveIds: ["last-resort", "tackle", "growl"] });
    expect([...selectableMoves(battle)]).toEqual(["tackle", "growl"]);
  });

  it("can snore in its sleep", () => {
    const battle = playMove("transform", { foe: { moveIds: ["snore", "tackle"] } });
    battle.caster.statusEffects.push({ type: StatusType.Asleep, remainingTurns: 5 });
    endTurnsUntil(battle, "caster");
    expect([...selectableMoves(battle)]).toEqual(["snore"]);
  });

  it.each([
    ["encore", BattleEventType.MoveEncored],
    ["disable", BattleEventType.MoveDisabled],
  ])("answers to %s", (moveId, expected) => {
    const battle = morphedInto({ moveIds: ["tackle", moveId] });
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "tackle",
      targetPosition: FOE_TILE,
    });
    endTurnsUntil(battle, "foe");
    const { events } = battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId,
      targetPosition: CASTER_TILE,
    });
    expect(eventTypes(events)).toContain(expected);
  });
});

describe("talents read what a mon presents, not what it is underneath", () => {
  const copyOf = (gender: PokemonGender, stats: PokemonInstance["combatStats"]) => ({
    definitionId: "charmander",
    startingDefinitionId: "charmander",
    combatStats: stats,
    baseSpeed: 50,
    types: [],
    abilityId: undefined,
    moveIds: ["tackle"],
    weight: 10,
    gender,
  });

  it("Rivalité counts the copied gender", () => {
    const damage = (copied: PokemonGender) => {
      const { state, engine } = setupMove("tackle", {
        caster: { abilityId: "rivalry", gender: PokemonGender.Male },
        foe: { gender: PokemonGender.Male },
      });
      const foe = state.pokemon.get("foe");
      if (foe) {
        foe.transformState = copyOf(copied, foe.combatStats);
      }
      return engine.estimateDamage("caster", "tackle", "foe")?.max ?? 0;
    };
    expect(damage(PokemonGender.Male)).toBeGreaterThan(damage(PokemonGender.Female));
  });

  it("Télécharge weighs the copied defences", () => {
    const { state } = setupMove("tackle", { caster: { abilityId: "download" } });
    const foe = state.pokemon.get("foe");
    expect(foe).toBeDefined();
    const raised = (defense: number, spDefense: number) => {
      const { state: board } = setupMove("tackle", {
        caster: { abilityId: "download" },
        foe: foe && {
          transformState: copyOf(foe.gender, { ...foe.combatStats, defense, spDefense }),
        },
      });
      return board.pokemon.get("caster")?.statStages;
    };
    expect(raised(10, 90)?.[StatName.Attack]).toBe(1);
    expect(raised(90, 10)?.[StatName.SpAttack]).toBe(1);
    expect(raised(50, 50)?.[StatName.SpAttack]).toBe(1);
  });
});

describe("Calque", () => {
  const traced = (foe: Partial<PokemonInstance>) => {
    const caster = setupMove("tackle", { caster: { abilityId: "trace" }, foe }).state.pokemon.get(
      "caster",
    );
    return caster && effectiveAbilityId(caster);
  };

  it("takes the talent the foe has now", () => {
    expect(traced({ abilityId: "static", abilityIdOverride: "levitate" })).toBe("levitate");
  });

  it.each(["imposter", "multitype", "disguise"])("leaves %s alone", (abilityId) => {
    expect(traced({ abilityId })).toBe("trace");
  });

  it("takes Garde Mystik", () => {
    expect(traced({ abilityId: "wonder-guard" })).toBe("wonder-guard");
  });

  it("keeps its own talent underneath", () => {
    const { state } = setupMove("tackle", {
      caster: { abilityId: "trace" },
      foe: { abilityId: "static" },
    });
    expect(state.pokemon.get("caster")?.abilityId).toBe("trace");
  });
});
