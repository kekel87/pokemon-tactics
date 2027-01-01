import { experienceForLevel, PokemonGender, WorldMapGraph } from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  adventureSpecies,
  loadKantoWorldMap,
  pocArena,
} from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBattle } from "../../babylon/battle-resume";
import { drawAssistedPlacements, placementTeamsOf } from "../../babylon/placement-flow";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  type AdventureEncounter,
  applyAdventureOutcome,
  buildAdventureCombat,
  readAdventureOutcome,
} from "./adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  loadAdventureSave,
  migrateSave,
  newAdventureSave,
  writeAdventureSave,
} from "./adventure-save";
import { assistedPlacementFor } from "./assisted-placement";
import { battleFormat } from "./close-spawn-zones";
import { travelToRegion } from "./region-travel";

const WILD: AdventureEncounter = {
  kind: "wild",
  nodeId: "route-1-1",
  foes: [{ species: "snorlax", level: 60 }],
};

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Un vrai combat du moteur ; `seed` tire ce que la sauvegarde ne fixe pas. */
async function battle(save: AdventureSave, seed: number) {
  const node = new WorldMapGraph(await loadKantoWorldMap()).node(WILD.nodeId);
  const { setup } = buildAdventureCombat(save, WILD, node);
  const context = setup.adventure;
  const format = battleFormat(pocArena, setup.formatKey, setup.teams);
  if (context === undefined || format === undefined) {
    throw new Error("not an Adventure battle");
  }
  const placementTeams = placementTeamsOf(setup.teams);
  const placements = drawAssistedPlacements({
    map: pocArena,
    format,
    placementTeams,
    assisted: assistedPlacementFor(context.trainerIds, format, pocArena),
    randomSeed: seed,
  });
  const { state } = buildBattle({ setup, placementTeams, placements, seed }, pocArena);
  return { state, context };
}

const genders = (save: AdventureSave) =>
  [...save.team, ...save.box].map((pokemon) => pokemon.gender);

describe("the gender of an owned Pokémon", () => {
  it("follows the ratio of its species", () => {
    const save = newAdventureSave("Red");
    const gender = (species: string, roll: number) =>
      createOwnedPokemon(save, species, 5, () => roll).gender;

    expect(gender("bulbasaur", 0.87)).toBe(PokemonGender.Male);
    expect(gender("bulbasaur", 0.88)).toBe(PokemonGender.Female);
    expect(gender("magnemite", 0)).toBe(PokemonGender.Genderless);
  });

  it.each([0, 0.99])(
    "stays through battles, evolution, capture, reload and travel (roll %s)",
    async (roll) => {
      const save = newAdventureSave("Red");
      save.team.push(createOwnedPokemon(save, "pidgey", 17, () => roll));
      const [gender] = genders(save);

      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const { state } = await battle(save, seed);
        expect(state.pokemon.get("p1-pidgey")?.gender).toBe(gender);
      }

      const pidgey = save.team[0];
      if (pidgey !== undefined) {
        pidgey.experience = experienceForLevel(adventureSpecies("pidgey").growthRate, 18) - 1;
      }
      const { state, context } = await battle(save, 7);
      const foe = state.pokemon.get("p2-snorlax");
      state.adventure?.capturedIds.push("p2-snorlax");
      applyAdventureOutcome(save, {
        ...readAdventureOutcome(state, context),
        won: true,
        fled: false,
      });
      expect(save.team.map((pokemon) => pokemon.species)).toEqual(["pidgeotto", "snorlax"]);
      expect(genders(save)).toEqual([gender, foe?.gender]);

      writeAdventureSave(save);
      const reloaded = loadAdventureSave();
      if (reloaded === null) {
        throw new Error("save not read");
      }
      travelToRegion(reloaded, AdventureRegionId.Johto);
      expect(genders(reloaded)).toEqual(genders(save));
    },
  );
});

describe("a save written before genders", () => {
  /** Vingt Pokémon à parité, une espèce asexuée et une toute femelle, sans leur sexe. */
  function oldSave() {
    const save = newAdventureSave("Red");
    save.createdAt = "2026-12-08T00:00:00.000Z";
    const species = [...Array.from({ length: 20 }, () => "pidgey"), "magnemite", "vespiquen"];
    save.box.push(...species.map((id) => createOwnedPokemon(save, id, 30)));
    return {
      ...save,
      box: save.box.map(({ gender: _gender, ...pokemon }) => pokemon),
    };
  }

  it("gives each one a gender of its species, the same at every reading", () => {
    const old = oldSave();
    const read = migrateSave(structuredClone(old));

    expect(new Set(genders(read).slice(0, 20))).toEqual(
      new Set([PokemonGender.Male, PokemonGender.Female]),
    );
    expect(genders(read).slice(20)).toEqual([PokemonGender.Genderless, PokemonGender.Female]);
    expect(migrateSave(structuredClone(old))).toEqual(read);
    expect(read).toMatchObject(old);
  });

  it("keeps it stable when even the creation date is missing", () => {
    const { createdAt: _createdAt, ...old } = oldSave();

    expect(genders(migrateSave(structuredClone(old)))).toEqual(
      genders(migrateSave(structuredClone(old))),
    );
  });

  it("keeps the evolutions already made, whatever their gender decides today", () => {
    const save = newAdventureSave("Red");
    for (const species of ["wormadam", "mothim", "vespiquen"]) {
      save.box.push(createOwnedPokemon(save, species, 30));
    }
    const box = save.box.map(({ gender: _gender, ...pokemon }) => pokemon);

    expect(
      migrateSave({ ...save, box }).box.map(({ species, gender }) => [species, gender]),
    ).toEqual([
      ["wormadam", PokemonGender.Female],
      ["mothim", PokemonGender.Male],
      ["vespiquen", PokemonGender.Female],
    ]);
  });
});
