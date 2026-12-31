import { Nature } from "@pokemon-tactic/core";
import { beforeEach, describe, expect, it } from "vitest";
import { ALL_REGIONS } from "../story/regions";
import {
  type AdventureSave,
  createOwnedPokemon,
  maxHpOf,
  type OwnedPokemon,
} from "./adventure-save";
import { levelMovesOf, specialMovesOf } from "./team-moves";
import {
  abilityChoicesOf,
  buySettings,
  chosenAbilityOf,
  currentAbilityOf,
  SETTING_PRICES,
  settingsPrice,
  statSpreadPrice,
} from "./team-settings";
import { buildTestSave } from "./test-saves";

const RICH = 1_000_000;

let save: AdventureSave;
let pokemon: OwnedPokemon;

function finishRegions(count: number): void {
  save.flags = ALL_REGIONS.slice(0, count).map(({ story }) => story.championFlag);
}

describe("the paid settings of a Pokémon (plan 347)", () => {
  beforeEach(() => {
    save = buildTestSave("apres-labo");
    save.money = RICH;
    pokemon = createOwnedPokemon(save, "arcanine", 50, () => 0);
    save.box.push(pokemon);
  });

  it("asks for the added points only", () => {
    expect(statSpreadPrice({ attack: 32 }, { attack: 28, speed: 4 })).toBe(
      4 * SETTING_PRICES.statPoint,
    );
    expect(statSpreadPrice({ attack: 32 }, {})).toBe(0);
  });

  it("sells stat points after one region, and the HP follow", () => {
    expect(buySettings(save, pokemon.uid, { statSpread: { hp: 10 } })).toBe(false);
    expect(save.money).toBe(RICH);

    finishRegions(1);
    pokemon.currentHp -= 5;
    expect(buySettings(save, pokemon.uid, { statSpread: { hp: 10 } })).toBe(true);
    expect(save.money).toBe(RICH - 10 * SETTING_PRICES.statPoint);
    expect(pokemon.currentHp).toBe(maxHpOf(pokemon) - 5);
    expect(buySettings(save, pokemon.uid, { statSpread: { hp: 33 } })).toBe(false);
  });

  it("never wakes a fainted Pokémon", () => {
    finishRegions(1);
    pokemon.currentHp = 0;
    buySettings(save, pokemon.uid, { statSpread: { hp: 32 } });
    expect(pokemon.currentHp).toBe(0);
  });

  it("sells a nature after two regions, never the one it has", () => {
    pokemon.nature = Nature.Bold;
    finishRegions(1);
    expect(buySettings(save, pokemon.uid, { nature: Nature.Jolly })).toBe(false);

    finishRegions(2);
    expect(buySettings(save, pokemon.uid, { nature: Nature.Bold })).toBe(true);
    expect(save.money).toBe(RICH);
    expect(buySettings(save, pokemon.uid, { nature: Nature.Jolly })).toBe(true);
    expect(pokemon.nature).toBe(Nature.Jolly);
    expect(save.money).toBe(RICH - SETTING_PRICES.nature);
  });

  it("sells the second ability after two regions, the hidden one after four", () => {
    finishRegions(3);
    expect(buySettings(save, pokemon.uid, { abilitySlot: "hidden" })).toBe(false);
    expect(buySettings(save, pokemon.uid, { abilitySlot: "ability2" })).toBe(true);
    expect(currentAbilityOf(pokemon)).toBe("flash-fire");
    expect(save.money).toBe(RICH - SETTING_PRICES.ability);
    buySettings(save, pokemon.uid, { abilitySlot: "ability2" });
    expect(save.money).toBe(RICH - SETTING_PRICES.ability);

    finishRegions(4);
    expect(buySettings(save, pokemon.uid, { abilitySlot: "hidden" })).toBe(true);
    expect(currentAbilityOf(pokemon)).toBe("justified");
  });

  it("sells a tutor move after two regions, and puts it in the chosen place", () => {
    const [special] = specialMovesOf(save, pokemon);
    if (special === undefined) {
      throw new Error("no special move");
    }
    pokemon.moveIds = ["bite", "roar"];
    finishRegions(1);
    const moveIds = [special.moveId, "roar"];
    expect(buySettings(save, pokemon.uid, { moveIds })).toBe(false);

    finishRegions(2);
    expect(buySettings(save, pokemon.uid, { moveIds })).toBe(true);
    expect(pokemon.moveIds).toEqual(moveIds);
    expect(save.money).toBe(RICH - SETTING_PRICES.specialMove);
    // Déjà connue, la déplacer ne coûte rien.
    expect(buySettings(save, pokemon.uid, { moveIds: ["roar", special.moveId] })).toBe(true);
    expect(save.money).toBe(RICH - SETTING_PRICES.specialMove);
  });

  it("changes the moves of its level for free, and refuses those out of reach or taken twice", () => {
    pokemon.moveIds = ["roar"];
    const [learnt] = levelMovesOf(pokemon).filter(({ moveId }) => moveId !== "roar");
    if (learnt === undefined) {
      throw new Error("no level move");
    }
    const moveIds = ["roar", learnt.moveId];
    expect(settingsPrice(save, pokemon, { moveIds })).toBe(0);
    expect(buySettings(save, pokemon.uid, { moveIds })).toBe(true);
    expect(pokemon.moveIds).toEqual(moveIds);
    expect(save.money).toBe(RICH);

    finishRegions(4);
    for (const refused of [[], ["roar", "roar"], ["surf"]]) {
      expect(buySettings(save, pokemon.uid, { moveIds: refused })).toBe(false);
    }
    expect(pokemon.moveIds).toEqual(moveIds);
  });

  it("asks one price for several changes, and applies all of them or none", () => {
    pokemon.nature = Nature.Bold;
    const change = { statSpread: { speed: 8 }, nature: Nature.Jolly } as const;
    const price = 8 * SETTING_PRICES.statPoint + SETTING_PRICES.nature;
    expect(settingsPrice(save, pokemon, change)).toBe(price);
    expect(settingsPrice(save, pokemon, { statSpread: {}, nature: Nature.Bold })).toBeNull();

    finishRegions(1);
    expect(buySettings(save, pokemon.uid, change)).toBe(false);
    expect(pokemon.statSpread ?? {}).toEqual({});

    finishRegions(2);
    save.money = price - 1;
    expect(buySettings(save, pokemon.uid, change)).toBe(false);
    expect(pokemon.nature).toBe(Nature.Bold);

    save.money = price;
    expect(buySettings(save, pokemon.uid, change)).toBe(true);
    expect(save.money).toBe(0);
    expect(pokemon).toMatchObject(change);
  });

  it("changes nothing without the money", () => {
    finishRegions(4);
    save.money = SETTING_PRICES.nature - 1;
    const before = structuredClone(save);
    expect(buySettings(save, pokemon.uid, { nature: Nature.Jolly })).toBe(false);
    expect(buySettings(save, pokemon.uid, { abilitySlot: "hidden" })).toBe(false);
    expect(save).toEqual(before);
  });

  it("keeps the place of the ability through an evolution, or falls back on the usual one", () => {
    expect(chosenAbilityOf({ species: "charmander", abilitySlot: "hidden" })).toBe("solar-power");
    expect(chosenAbilityOf({ species: "charizard", abilitySlot: "hidden" })).toBe("solar-power");
    expect(chosenAbilityOf({ species: "charizard", abilitySlot: "ability2" })).toBeUndefined();
    expect(currentAbilityOf({ species: "charizard", abilitySlot: "ability2" })).toBe("blaze");
  });

  it("keeps the hidden ability paid for when an evolution without one goes by", () => {
    finishRegions(4);
    pokemon.species = "pupitar";
    pokemon.abilitySlot = "hidden";
    expect(currentAbilityOf(pokemon)).toBe("shed-skin");

    buySettings(save, pokemon.uid, { abilitySlot: "ability1" });

    expect(save.money).toBe(RICH);
    expect(currentAbilityOf({ ...pokemon, species: "tyranitar" })).toBe("unnerve");
  });

  it("lists an ability once, the hidden one apart", () => {
    expect(abilityChoicesOf({ species: "arcanine" }).map(({ feature }) => feature)).toEqual([
      "ability",
      "ability",
      "hiddenAbility",
    ]);
  });
});
