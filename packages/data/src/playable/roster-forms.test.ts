import {
  exportTeamToShowdown,
  GenderConstraint,
  HeldItemId,
  importShowdownTeam,
  TeamSetValidationErrorKind,
  type TeamSlot,
  validateTeamSet,
} from "@pokemon-tactic/core";
import { MockTeam } from "@pokemon-tactic/core/testing";
import { describe, expect, it } from "vitest";
import reference from "../../reference/pokemon.json" with { type: "json" };
import { abilityHandlers } from "../abilities/ability-definitions";
import pokemonNamesEn from "../i18n/pokemon-names.en.json" with { type: "json" };
import pokemonNamesEs from "../i18n/pokemon-names.es.json" with { type: "json" };
import pokemonNamesFr from "../i18n/pokemon-names.fr.json" with { type: "json" };
import { loadData } from "../load-data";
import { getSpeciesId, POKEMON_INDEX } from "../loaders/reference-index";
import { getLegalAbilities, getSpeciesRoot } from "../team/learnset-resolver";
import { getPokemonAbilities } from "../team/team-builder-catalog";
import { buildTeamBuilderRegistry } from "../team/team-builder-registry";
import { rosterSlot } from "../testing";
import { isFinalEvolutionStage } from "./final-evolution-stage";
import { playablePokemon } from "./playable-pokemon";

const ROSTER_FORM_IDS = playablePokemon
  .map((entry) => entry.id)
  .filter((id) => getSpeciesId(id) !== id);
const MINIMUM_MOVES = 4;
/** Besides the regional forms, those the games give a move list of their own. */
const FORMS_WITH_OWN_MOVES = [
  "wormadam-sandy",
  "wormadam-trash",
  "rotom-heat",
  "rotom-wash",
  "rotom-frost",
  "rotom-fan",
  "rotom-mow",
  "basculin-white-striped",
  "kyurem-black",
  "kyurem-white",
  "floette-eternal",
  "meowstic-f",
  "lycanroc-midnight",
  "lycanroc-dusk",
  "necrozma-dusk-mane",
  "necrozma-dawn-wings",
  "toxtricity-low-key",
  "indeedee-f",
  "urshifu-rapid-strike",
  "calyrex-ice",
  "calyrex-shadow",
  "ursaluna-bloodmoon",
];
const REGIONAL_FORM = /-(alola|galar|hisui|paldea)(-|$)/;
const NAME_MAPS: Record<string, string>[] = [pokemonNamesFr, pokemonNamesEn, pokemonNamesEs];

function movesOf(pokemonId: string): string[] {
  const learnset = POKEMON_INDEX.get(pokemonId)?.learnset;
  const levelUpMoves = learnset?.levelUp.map(({ move }) => move) ?? [];
  return [
    ...new Set([...levelUpMoves, ...(learnset?.tm ?? []), ...(learnset?.tutor ?? [])]),
  ].sort();
}

function errorKinds(...slots: TeamSlot[]) {
  const { validator } = buildTeamBuilderRegistry();
  return validateTeamSet(MockTeam.of(...slots), { registry: validator }).errors.map(
    (error) => error.kind,
  );
}

describe("forms of the roster", () => {
  it.each(ROSTER_FORM_IDS)("%s has its names, coded abilities and moves", (id) => {
    const names = NAME_MAPS.map((map) => map[id]);
    const speciesNames = NAME_MAPS.map((map) => map[getSpeciesId(id)]);
    const coded = new Set(abilityHandlers.map((handler) => handler.id));
    const { all: abilities } = getPokemonAbilities(id);

    expect(names).not.toContain(undefined);
    expect(names.some((name, index) => name === speciesNames[index])).toBe(false);
    expect(abilities.length).toBeGreaterThan(0);
    expect(abilities.filter((abilityId) => !coded.has(abilityId))).toEqual([]);
    expect(errorKinds(rosterSlot(id))).toEqual([]);
  });

  it.each(ROSTER_FORM_IDS)(
    "%s fights with its own types and stats, and at least four moves",
    (id) => {
      const species = reference.find((entry) => entry.id === getSpeciesId(id));
      const form = species?.forms?.find((entry) => entry.id === id);
      const definition = loadData().pokemon.find((pokemon) => pokemon.id === id);

      expect(definition?.types).toEqual(form?.types);
      expect(Object.values(definition?.baseStats ?? {})).toEqual(
        Object.values(form?.baseStats ?? {}),
      );
      expect(definition?.dexNumber).toBe(species?.dexNumber);
      expect(definition?.movepool.length).toBeGreaterThanOrEqual(MINIMUM_MOVES);
      // A form without a type, a stat or an ability of its own would be its species under another name.
      expect([form?.types, form?.baseStats, form?.abilities]).not.toEqual([
        species?.types,
        species?.baseStats,
        species?.abilities,
      ]);
    },
  );

  it.each(ROSTER_FORM_IDS)("%s learns its species' moves, unless it has its own list", (id) => {
    const hasOwnMoves = REGIONAL_FORM.test(id) || FORMS_WITH_OWN_MOVES.includes(id);

    if (hasOwnMoves) {
      expect(movesOf(id)).not.toEqual(movesOf(getSpeciesId(id)));
    } else {
      expect(movesOf(id)).toEqual(movesOf(getSpeciesId(id)));
    }
  });

  it("loads the witnesses with their own types, stats and moves, under their species' number", () => {
    const byId = new Map(loadData().pokemon.map((pokemon) => [pokemon.id, pokemon]));
    const washRotom = byId.get("rotom-wash");
    const alolanNinetales = byId.get("ninetales-alola");

    expect(washRotom).toMatchObject({ dexNumber: 479, types: ["electric", "water"] });
    expect(washRotom?.baseStats.defense).toBe(107);
    expect(washRotom?.movepool).toContain("hydro-pump");
    expect(byId.get("rotom")?.movepool).not.toContain("hydro-pump");
    expect(alolanNinetales).toMatchObject({ dexNumber: 38, types: ["ice", "fairy"] });
    expect(alolanNinetales?.movepool).toContain("aurora-veil");
    expect(alolanNinetales?.movepool).not.toContain("fire-spin");
  });
});

describe("species clause", () => {
  it.each([
    ["rotom", "rotom-wash"],
    ["ninetales", "ninetales-alola"],
    ["vulpix", "ninetales-alola"],
  ])("refuses %s and %s in the same team", (first, second) => {
    expect(errorKinds(rosterSlot(first), rosterSlot(second))).toEqual([
      TeamSetValidationErrorKind.DuplicatePokemon,
    ]);
  });

  it("gathers a whole family, whatever the form its members come from", () => {
    expect(["rotom-heat", "rotom-wash"].map(getSpeciesRoot)).toEqual(["rotom", "rotom"]);
    expect(["perrserker", "persian-alola", "persian"].map(getSpeciesRoot)).toEqual([
      "meowth",
      "meowth",
      "meowth",
    ]);
    expect(getSpeciesRoot("lycanroc-dusk")).toBe("rockruff");
    expect(getSpeciesRoot("mr-mime-galar")).toBe("mime-jr");
  });
});

describe("what a form fixes", () => {
  it("the gender of the female forms and of their species", () => {
    const { getGenderConstraint } = buildTeamBuilderRegistry().validator;

    for (const id of ["meowstic", "indeedee", "basculegion"]) {
      expect(getGenderConstraint(id)).toBe(GenderConstraint.MaleOnly);
      expect(getGenderConstraint(`${id}-f`)).toBe(GenderConstraint.FemaleOnly);
    }
  });

  it("offers a special ability only once it is coded", () => {
    expect(getPokemonAbilities("rockruff").all).toEqual([
      "keen-eye",
      "vital-spirit",
      "steadfast",
      "own-tempo",
    ]);
    expect(getLegalAbilities("zygarde")).toEqual(["aura-break", "power-construct"]);
    expect(getPokemonAbilities("zygarde").all).toEqual(["aura-break"]);
  });

  it("leaves the evolution stage of the other form alone", () => {
    expect(isFinalEvolutionStage("ninetales-alola")).toBe(true);
    // Palarticho evolves from Canarticho de Galar, not from Canarticho.
    expect(isFinalEvolutionStage("farfetch-d")).toBe(true);
    expect(isFinalEvolutionStage("farfetch-d-galar")).toBe(false);
  });
});

describe("Showdown text of a form", () => {
  it("exports the Showdown name and reads it back", () => {
    const { exportRegistry, importRegistry } = buildTeamBuilderRegistry();
    const slots = [
      rosterSlot("rotom-wash", { heldItemId: HeldItemId.Leftovers }),
      rosterSlot("ninetales-alola", { ability: "snow-warning" }),
    ];
    const text = exportTeamToShowdown(MockTeam.of(...slots), exportRegistry);
    const { team, warnings } = importShowdownTeam(text, importRegistry);

    expect(text).toContain("Rotom-Wash @ Leftovers");
    expect(text).toContain("Ninetales-Alola\nAbility: Snow Warning");
    expect(warnings).toEqual([]);
    expect(team?.slots.map(({ pokemonId, ability }) => [pokemonId, ability])).toEqual([
      ["rotom-wash", "levitate"],
      ["ninetales-alola", "snow-warning"],
    ]);
  });

  it.each([
    ["Giratina-Origin @ Griseous Orb", "Levitate", "giratina", "pressure"],
    ["Arceus-Fire @ Flame Plate", "Multitype", "arceus", "multitype"],
    ["Gastrodon-East", "Storm Drain", "gastrodon", "storm-drain"],
    ["Rockruff-Dusk", "Own Tempo", "rockruff", "own-tempo"],
    ["Papillon (Vivillon-Fancy) (F)", "Friend Guard", "vivillon", "friend-guard"],
    ["Ho-Oh", "Pressure", "ho-oh", "pressure"],
    ["Porygon-Z", "Download", "porygon-z", "download"],
  ])("reads %s as a legal Pokémon of the roster", (header, abilityName, pokemonId, ability) => {
    const { importRegistry } = buildTeamBuilderRegistry();
    const { team, warnings } = importShowdownTeam(
      `${header}\nAbility: ${abilityName}\n- Protect`,
      importRegistry,
    );

    expect(warnings).toEqual([]);
    expect(team?.slots).toMatchObject([{ pokemonId, ability }]);
    expect(errorKinds(...(team?.slots ?? []))).toEqual([]);
  });

  it("still refuses a name that designates no Pokémon", () => {
    const { importRegistry } = buildTeamBuilderRegistry();

    expect(importShowdownTeam("Missingno-East", importRegistry).warnings).toMatchObject([
      { kind: "unknown-pokemon" },
    ]);
  });
});
