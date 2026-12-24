import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { StatName } from "../enums/stat-name";
import { battleFormTraits, CASTER_TILE, MockPokemon, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MANIPULATIONS = ["skill-swap", "role-play", "gastro-acid"];

describe("the talents of a form against those that move talents around", () => {
  it.each([
    ["aegislash", MANIPULATIONS],
    ["mimikyu", MANIPULATIONS],
    ["eiscue", MANIPULATIONS],
    ["palafin", MANIPULATIONS],
    ["wishiwashi", MANIPULATIONS],
    ["minior", MANIPULATIONS],
    ["morpeko", ["skill-swap", "role-play"]],
    ["cramorant", ["skill-swap", "gastro-acid"]],
  ])("%s keeps its own from %j", (startId, moveIds) => {
    for (const moveId of moveIds) {
      const { caster, foe } = playMove(moveId, {
        caster: { abilityId: "sturdy" },
        foe: battleFormTraits(startId),
      });
      expect([moveId, caster.abilityIdOverride, foe.abilityIdOverride]).toEqual([
        moveId,
        undefined,
        undefined,
      ]);
      expect(foe.abilitySuppressed ?? false).toBe(false);
    }
  });

  it("Rassemblement, a talent Zygarde has to pick, stays too", () => {
    const { foe } = playMove("skill-swap", {
      caster: { abilityId: "sturdy" },
      foe: battleFormTraits("zygarde", { abilityId: "power-construct" }),
    });
    expect(foe.abilityIdOverride).toBeUndefined();
  });

  it.each(["aegislash", "morpeko", "eiscue"])(
    "%s does not trade its own for Âme Vagabonde",
    (startId) => {
      const { caster, foe } = playMove("tackle", {
        caster: battleFormTraits(startId),
        foe: { abilityId: "wandering-spirit" },
      });
      expect(caster.abilityIdOverride).toBeUndefined();
      expect(foe.abilityIdOverride).toBeUndefined();
    },
  );
});

describe("a move called by Métronome turns the form as when it is chosen", () => {
  it.each([
    ["scratch", battleFormTraits("aegislash"), "aegislash-blade", undefined],
    [
      "kings-shield",
      battleFormTraits("aegislash", { form: "aegislash-blade" }),
      "aegislash",
      CASTER_TILE,
    ],
    ["relic-song", battleFormTraits("meloetta"), "meloetta-pirouette", undefined],
    ["surf", battleFormTraits("cramorant"), "cramorant-gulping", CASTER_TILE],
    [
      "aura-wheel",
      battleFormTraits("morpeko", { form: "morpeko-hangry" }),
      "morpeko-hangry",
      undefined,
    ],
  ])("%s", (calledMoveId, traits, form, at) => {
    const chosen = playMove(calledMoveId, { caster: traits, at });
    const called = playMove("metronome", {
      caster: {
        ...traits,
        pendingCalledMove: { sourceMoveId: "metronome", calledMoveId, reveal: true },
      },
      at,
    });
    expect(called.caster.definitionId).toBe(form);
    expect(called.caster.definitionId).toBe(chosen.caster.definitionId);
    expect(called.foe.currentHp).toBe(chosen.foe.currentHp);
  });
});

describe("Danseuse and a withdrawal in another form", () => {
  it("dances again without leaving it, Chant Antique aside", () => {
    const { caster, foe } = playMove("fiery-dance", {
      foe: battleFormTraits("meloetta", {
        form: "meloetta-pirouette",
        abilityIdOverride: "dancer",
      }),
    });
    expect(caster.currentHp).toBeLessThan(400);
    expect(foe.statStages[StatName.SpAttack]).toBe(1);
    expect(foe.definitionId).toBe("meloetta-pirouette");
  });

  it("being sent home keeps the form, as it keeps the stat stages", () => {
    const home = { x: 5, y: 5 };
    const { foe } = playMove("tackle", {
      foe: battleFormTraits("meloetta", {
        form: "meloetta-pirouette",
        heldItemId: HeldItemId.EjectButton,
        spawnPosition: home,
        statStages: { ...MockPokemon.base.statStages, [StatName.Attack]: 2 },
      }),
    });
    expect(foe).toMatchObject({ definitionId: "meloetta-pirouette", position: home });
    expect(foe.statStages[StatName.Attack]).toBe(2);
  });
});

describe("the moves that write HP themselves, on a shell", () => {
  const strike = (moveId: string, foe: Partial<PokemonInstance>) => {
    const result = playMove(moveId, { caster: { currentHp: 30 }, foe });
    return { form: result.foe.definitionId, lost: result.foe.maxHp - result.foe.currentHp };
  };
  // Mimiqui is a Ghost: Croc Fatal, Effort and Tout ou Rien need another type to reach it.
  const mimikyu = battleFormTraits("mimikyu", { typeOverride: ["water"] });

  it.each(["super-fang", "endeavor", "final-gambit"])("%s only tears Fantômasque", (moveId) => {
    expect(strike(moveId, mimikyu)).toEqual({
      form: "mimikyu-busted",
      lost: Math.floor((mimikyu.maxHp ?? 0) / 8),
    });
  });

  it.each(["super-fang", "endeavor"])("%s, physical, only breaks Tête de Gel", (moveId) => {
    expect(strike(moveId, battleFormTraits("eiscue"))).toEqual({ form: "eiscue-noice", lost: 0 });
  });

  it("Tout ou Rien, special, goes past Tête de Gel", () => {
    expect(strike("final-gambit", battleFormTraits("eiscue"))).toEqual({
      form: "eiscue",
      lost: 30,
    });
  });
});
