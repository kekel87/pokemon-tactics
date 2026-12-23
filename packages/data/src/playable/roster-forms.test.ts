import {
  exportTeamToShowdown,
  GenderConstraint,
  HeldItemId,
  importShowdownTeam,
  Nature,
  TeamSetValidationErrorKind,
  type TeamSlot,
  validateTeamSet,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import reference from "../../reference/pokemon.json" with { type: "json" };
import { abilityHandlers } from "../abilities/ability-definitions";
import pokemonNamesEn from "../i18n/pokemon-names.en.json" with { type: "json" };
import pokemonNamesEs from "../i18n/pokemon-names.es.json" with { type: "json" };
import pokemonNamesFr from "../i18n/pokemon-names.fr.json" with { type: "json" };
import { loadData } from "../load-data";
import { getSpeciesId } from "../loaders/reference-index";
import { getLegalAbilities, getSpeciesRoot } from "../team/learnset-resolver";
import { getPokemonAbilities } from "../team/team-builder-catalog";
import { buildTeamBuilderRegistry } from "../team/team-builder-registry";
import { isFinalEvolutionStage } from "./final-evolution-stage";
import { playablePokemon } from "./playable-pokemon";

const ROSTER_FORM_IDS = playablePokemon
  .map((entry) => entry.id)
  .filter((id) => getSpeciesId(id) !== id);
const MINIMUM_MOVES = 4;
const NAME_MAPS: Record<string, string>[] = [pokemonNamesFr, pokemonNamesEn, pokemonNamesEs];

function slot(pokemonId: string, overrides: Partial<TeamSlot> = {}): TeamSlot {
  const definition = loadData().pokemon.find((pokemon) => pokemon.id === pokemonId);
  return {
    pokemonId,
    ability: definition?.abilityId ?? "",
    nature: Nature.Modest,
    moveIds: definition?.movepool.slice(0, 2) ?? [],
    statSpread: {},
    ...overrides,
  };
}

function errorKinds(...slots: TeamSlot[]) {
  const team = { id: "team", name: "Team", slots, createdAt: 0, updatedAt: 0 };
  const { validator } = buildTeamBuilderRegistry();
  return validateTeamSet(team, { registry: validator }).errors.map((error) => error.kind);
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
    expect(errorKinds(slot(id))).toEqual([]);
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
    expect(errorKinds(slot(first), slot(second))).toEqual([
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
    const isCoded = (id: string) => abilityHandlers.some((handler) => handler.id === id);

    expect(getPokemonAbilities("rockruff").all).toContain("own-tempo");
    expect(getLegalAbilities("zygarde")).toContain("power-construct");
    expect(getPokemonAbilities("zygarde").all.includes("power-construct")).toBe(
      isCoded("power-construct"),
    );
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
      slot("rotom-wash", { heldItemId: HeldItemId.Leftovers }),
      slot("ninetales-alola", { ability: "snow-warning" }),
    ];
    const text = exportTeamToShowdown(
      { id: "team", name: "Team", slots, createdAt: 0, updatedAt: 0 },
      exportRegistry,
    );
    const { team, warnings } = importShowdownTeam(text, importRegistry);

    expect(text).toContain("Rotom-Wash @ Leftovers");
    expect(text).toContain("Ninetales-Alola\nAbility: Snow Warning");
    expect(warnings).toEqual([]);
    expect(team?.slots.map(({ pokemonId, ability }) => [pokemonId, ability])).toEqual([
      ["rotom-wash", "levitate"],
      ["ninetales-alola", "snow-warning"],
    ]);
  });
});
