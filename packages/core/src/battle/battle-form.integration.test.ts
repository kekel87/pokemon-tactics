import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import {
  battleFormMon,
  battleFormTraits,
  buildItemTestEngine,
  FOE_TILE,
  MockPokemon,
  playMove,
  setupMove,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { changeBattleForm, returnToStartingForm } from "./battle-form";
import { clearVolatileState } from "./clear-volatile-state";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** What the turn of `mon` changes, once it has passed it `hp` HP. */
function endTurnAt(mon: PokemonInstance, hp: number) {
  const holder = { ...mon, id: "holder", position: { x: 2, y: 2 } };
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 5, y: 5 },
  });
  const { engine, state } = buildItemTestEngine([holder, foe]);
  engine.consumeStartupEvents();
  const held = state.pokemon.get("holder");
  if (!held) {
    throw new Error("no holder");
  }
  held.currentHp = hp;
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "holder",
    direction: Direction.South,
  });
  return { held, events, engine, state };
}

function formsShown(events: readonly BattleEvent[]): string[] {
  return events.flatMap((event) =>
    event.type === BattleEventType.FormChanged ? [event.formId] : [],
  );
}

describe("changeBattleForm", () => {
  it("takes the types, stats, weight and reach of the form, and keeps the rest", () => {
    const mon = battleFormMon("wishiwashi", {
      currentHp: 60,
      statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
      typeOverride: [PokemonType.Grass],
      speedStatOverride: 200,
      weightReduction: 0.1,
    });
    mon.statStages[StatName.Attack] = 2;
    const reach = mon.derivedStats.movement;

    const events = changeBattleForm(mon, "wishiwashi-school", "schooling");

    expect(events).toEqual([
      expect.objectContaining({
        type: BattleEventType.AbilityActivated,
        abilityId: "schooling",
      }),
      {
        type: BattleEventType.FormChanged,
        pokemonId: mon.id,
        formId: "wishiwashi-school",
      },
    ]);
    expect(mon.definitionId).toBe("wishiwashi-school");
    expect(mon.baseStats).toMatchObject({ attack: 140, defense: 130, speed: 30 });
    expect(mon.weight).toBe(78.6);
    expect(mon.derivedStats.movement).toBeLessThanOrEqual(reach);
    expect(mon.typeOverride).toBeUndefined();
    expect(mon.speedStatOverride).toBeUndefined();
    expect(mon.weightReduction).toBeUndefined();
    expect(mon.currentHp).toBe(60);
    expect(mon.statStages[StatName.Attack]).toBe(2);
    expect(mon.statusEffects).toHaveLength(1);
  });

  it("does nothing to a mon already in the form, without it, or Morphed", () => {
    const mon = battleFormMon("wishiwashi");
    expect(changeBattleForm(mon, "wishiwashi")).toEqual([]);
    expect(changeBattleForm(mon, "minior-meteor")).toEqual([]);
    expect(changeBattleForm(mon, undefined)).toEqual([]);
    mon.transformState = {
      definitionId: "test",
      startingDefinitionId: "test",
      combatStats: mon.combatStats,
      baseSpeed: 50,
      types: [],
      moveIds: [],
      weight: 1,
      gender: mon.gender,
    };
    expect(changeBattleForm(mon, "wishiwashi-school")).toEqual([]);
  });

  it("a K.O. gives back the starting form, its HP and the shells", () => {
    const mon = battleFormMon("zygarde", { form: "zygarde-complete", currentHp: 0 });
    mon.disguiseBroken = true;
    mon.iceFaceBroken = true;
    const full = battleFormMon("zygarde").maxHp;

    expect(returnToStartingForm(mon)).toEqual([
      expect.objectContaining({ formId: "zygarde", hp: { current: 0, max: full } }),
    ]);
    clearVolatileState(mon);

    expect(mon).toMatchObject({ definitionId: "zygarde", maxHp: full, currentHp: 0 });
    expect(mon.disguiseBroken).toBeUndefined();
    expect(mon.iceFaceBroken).toBeUndefined();
  });
});

describe("Banc (schooling)", () => {
  it("joins the battle schooled, and disperses at a quarter of its HP", () => {
    const { engine, state } = buildItemTestEngine([battleFormMon("wishiwashi")]);
    expect(formsShown(engine.consumeStartupEvents())).toEqual(["wishiwashi-school"]);
    const [mon] = state.pokemon.values();
    expect(mon?.definitionId).toBe("wishiwashi-school");

    const fish = battleFormMon("wishiwashi", { maxHp: 100 });
    expect(endTurnAt(fish, 26).held.definitionId).toBe("wishiwashi-school");
    const spread = endTurnAt(fish, 25);
    expect(spread.held.definitionId).toBe("wishiwashi");
    expect(formsShown(spread.events)).toEqual(["wishiwashi"]);
  });

  it("tells nothing when the test bench starts it on few HP", () => {
    const { engine, state } = buildItemTestEngine([battleFormMon("wishiwashi")]);
    const [mon] = state.pokemon.values();
    if (mon) {
      mon.currentHp = 1;
    }
    engine.rerunBattleStartChecks();
    expect(mon?.definitionId).toBe("wishiwashi");
    expect(engine.consumeStartupEvents()).toEqual([]);
  });

  it("schools again once healed", () => {
    const alone = battleFormMon("wishiwashi", { maxHp: 100, currentHp: 20 });
    expect(endTurnAt(alone, 25).held.definitionId).toBe("wishiwashi");
    expect(endTurnAt(alone, 26).held.definitionId).toBe("wishiwashi-school");
  });

  it("needs level 20", () => {
    expect(endTurnAt(battleFormMon("wishiwashi", { level: 19 }), 30).held.definitionId).toBe(
      "wishiwashi",
    );
    expect(endTurnAt(battleFormMon("wishiwashi", { level: 20 }), 30).held.definitionId).toBe(
      "wishiwashi-school",
    );
  });
});

describe("Bouclier-Carcan (shields-down)", () => {
  it("sheds its shell at half HP, and takes it back above", () => {
    const meteor = battleFormMon("minior", { maxHp: 100 });
    expect(endTurnAt(meteor, 51).held.definitionId).toBe("minior-meteor");
    const core = endTurnAt(meteor, 50).held;
    expect(core.definitionId).toBe("minior");
    expect(core.baseStats).toMatchObject({ attack: 100, speed: 120 });
    expect(endTurnAt({ ...core }, 51).held.definitionId).toBe("minior-meteor");
  });

  it("the shell keeps every ailment and Bâillement away, the bare core does not", () => {
    const struck = (moveId: string, form: string) => {
      const { foe } = playMove(moveId, {
        foe: battleFormTraits("minior", {
          form,
          currentHp: form === "minior" ? 10 : 100,
        }),
      });
      return foe.statusEffects.length > 0 || foe.drowsyTurns !== undefined;
    };
    for (const moveId of ["thunder-wave", "will-o-wisp", "yawn"]) {
      expect(struck(moveId, "minior-meteor")).toBe(false);
      expect(struck(moveId, "minior")).toBe(true);
    }
  });
});

describe("Mode Transe (zen-mode)", () => {
  it.each([
    ["darmanitan", "darmanitan-zen", { spAttack: 140, speed: 55 }],
    ["darmanitan-galar", "darmanitan-galar-zen", { attack: 160, speed: 135 }],
  ])("%s enters it at half HP and leaves it above", (startId, zenId, stats) => {
    const ape = battleFormMon(startId, { abilityId: "zen-mode", maxHp: 100 });
    expect(endTurnAt(ape, 51).held.definitionId).toBe(startId);
    const zen = endTurnAt(ape, 50).held;
    expect(zen.definitionId).toBe(zenId);
    expect(zen.baseStats).toMatchObject(stats);
    expect(endTurnAt({ ...zen }, 51).held.definitionId).toBe(startId);
  });

  it("is only for the holder of the talent", () => {
    const ape = battleFormMon("darmanitan", { abilityId: "sheer-force", maxHp: 100 });
    expect(endTurnAt(ape, 10).held.definitionId).toBe("darmanitan");
  });

  it("starts the battle out of it, even hurt", () => {
    const { engine } = buildItemTestEngine([
      battleFormMon("darmanitan", { abilityId: "zen-mode", currentHp: 10 }),
    ]);
    expect(formsShown(engine.consumeStartupEvents())).toEqual([]);
  });
});

describe("Rassemblement (power-construct)", () => {
  it.each(["zygarde", "zygarde-10"])("%s gains the HP it lacked, for good", (startId) => {
    const snake = battleFormMon(startId, { abilityId: "power-construct" });
    const half = Math.floor(snake.maxHp / 2);
    expect(endTurnAt(snake, half + 1).held.definitionId).toBe(startId);

    const { held, events } = endTurnAt(snake, half);
    const complete = battleFormMon(startId, { form: "zygarde-complete" });
    expect(held.definitionId).toBe("zygarde-complete");
    expect(held.maxHp).toBe(complete.maxHp);
    expect(held.currentHp).toBe(half + complete.maxHp - snake.maxHp);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.FormChanged,
        hp: { current: held.currentHp, max: held.maxHp },
      }),
    );
    expect(formsShown(endTurnAt({ ...held }, held.maxHp).events)).toEqual([]);
    expect(formsShown(endTurnAt({ ...held }, 1).events)).toEqual([]);
  });

  it("leaves Aura Inversée alone", () => {
    expect(endTurnAt(battleFormMon("zygarde"), 1).held.definitionId).toBe("zygarde");
  });
});

describe("a talent that changes form", () => {
  const species = [
    ["zen-mode", "darmanitan"],
    ["power-construct", "zygarde"],
    ["schooling", "wishiwashi"],
    ["shields-down", "minior"],
    ["stance-change", "aegislash"],
    ["disguise", "mimikyu"],
    ["gulp-missile", "cramorant"],
    ["ice-face", "eiscue"],
    ["hunger-switch", "morpeko"],
    ["zero-to-hero", "palafin"],
  ] as const;

  it.each(
    species.flatMap(([abilityId, startId]) =>
      species.flatMap(([, wrongId]) =>
        wrongId === startId ? [] : [[abilityId, wrongId] as const],
      ),
    ),
  )("%s does nothing to the form of %s", (abilityId, wrongId) => {
    const mon = battleFormMon(wrongId, { abilityId });
    expect(endTurnAt(mon, 1).held.definitionId).toBe(wrongId);
    expect(endTurnAt(mon, mon.maxHp).held.definitionId).toBe(wrongId);
    for (const moveId of ["surf", "dive", "swift"]) {
      const { caster } = playMove(moveId, {
        caster: battleFormTraits(wrongId, { abilityId }),
        at: moveId === "swift" ? FOE_TILE : { x: 2, y: 2 },
      });
      expect(caster.definitionId).toBe(wrongId);
    }
    const { foe } = playMove("tackle", { foe: battleFormTraits(wrongId, { abilityId }) });
    expect(foe.definitionId).toBe(wrongId);
  });

  it.each([
    ["zygarde", "aura-break"],
    ["meloetta", "serene-grace"],
    ["darmanitan", "sheer-force"],
  ])("Déclic Fringale never turns %s", (startId, abilityId) => {
    const mon = battleFormMon(startId, { abilityId, abilityIdOverride: "hunger-switch" });
    expect(endTurnAt(mon, mon.maxHp).held.definitionId).toBe(startId);
  });

  // In the games, Déclic Fringale can be taken away, and Dégobage copied by Imitation.
  it.each(
    species
      .flatMap(([abilityId, startId]) =>
        ["gastro-acid", "worry-seed", "simple-beam", "skill-swap", "role-play", "entrainment"].map(
          (moveId) => [moveId, abilityId, startId] as const,
        ),
      )
      .filter(
        ([moveId, abilityId]) =>
          abilityId !== "hunger-switch" &&
          !(abilityId === "gulp-missile" && moveId === "role-play"),
      ),
  )("%s has no hold on %s", (moveId, abilityId, startId) => {
    const { foe, caster } = playMove(moveId, {
      caster: { abilityId: "overgrow" },
      foe: battleFormTraits(startId, { abilityId }),
    });
    expect(foe.abilitySuppressed).not.toBe(true);
    expect(foe.abilityIdOverride).toBeUndefined();
    expect(caster.abilityIdOverride).toBeUndefined();
  });

  const fish = battleFormTraits("wishiwashi");

  it("works on in Gaz Inhibiteur", () => {
    const { state } = setupMove("splash", {
      caster: { abilityId: "neutralizing-gas" },
      foe: fish,
    });
    expect(state.pokemon.get("foe")?.definitionId).toBe("wishiwashi-school");
    expect(state.pokemon.get("foe")?.abilitySuppressedByGas).toBeUndefined();
  });

  it("a Morphing copy never changes form", () => {
    const { caster, engine, state } = playMove("transform", { foe: fish });
    expect(caster.transformState?.definitionId).toBe("wishiwashi-school");
    expect(caster.transformState?.startingDefinitionId).toBe("wishiwashi");
    caster.currentHp = 1;
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: state.activePokemonId,
      direction: Direction.South,
    });
    expect(formsShown(events)).toEqual([]);
  });
});

describe("a K.O. and a cancelled step", () => {
  it("a mon felled in its form falls in its starting one, and is raised in it", () => {
    const fallen = battleFormTraits("darmanitan", {
      form: "darmanitan-zen",
      abilityId: "zen-mode",
      currentHp: 1,
    });
    const { foe, events } = playMove("crunch", { foe: fallen });
    expect(foe).toMatchObject({ currentHp: 0, definitionId: "darmanitan" });
    expect(events).toContainEqual({
      type: BattleEventType.FormChanged,
      pokemonId: "foe",
      formId: "darmanitan",
      isAfterKo: true,
    });
  });

  it("cancelling a step gives back the form it left", () => {
    const { engine, state } = setupMove("splash", { caster: battleFormTraits("wishiwashi") });
    const caster = state.pokemon.get("caster");
    if (!caster) {
      throw new Error("no caster");
    }
    const moved = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: caster.id,
      path: [{ x: 2, y: 3 }],
    });
    expect(moved.success).toBe(true);
    changeBattleForm(caster, "wishiwashi");
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: caster.id,
    });
    expect(caster).toMatchObject({ definitionId: "wishiwashi-school", weight: 78.6 });
    expect(formsShown(events)).toEqual(["wishiwashi-school"]);
  });
});
