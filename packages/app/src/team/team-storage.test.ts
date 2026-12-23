import { Nature, type TeamSet, validateTeamSet } from "@pokemon-tactic/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
import { getTeamBuilderRegistry } from "./team-builder-data";
import { loadTeam, saveTeam } from "./team-storage";

const STORAGE_KEY = "pokemon-tactics:teams";

/** Written before the forms existed (plan 314): species that have one since, and one that evolves. */
const TEAM_BEFORE_FORMS: TeamSet = {
  id: "before-forms",
  name: "Avant les formes",
  slots: [
    {
      pokemonId: "rotom",
      ability: "levitate",
      nature: Nature.Timid,
      moveIds: ["thunderbolt", "shadow-ball", "will-o-wisp", "volt-switch"],
      statSpread: { spAttack: 32, speed: 32 },
    },
    {
      pokemonId: "ninetales",
      ability: "drought",
      nature: Nature.Timid,
      moveIds: ["flamethrower", "will-o-wisp"],
      statSpread: {},
    },
    {
      pokemonId: "giratina",
      ability: "pressure",
      nature: Nature.Adamant,
      moveIds: ["shadow-claw", "dragon-claw"],
      statSpread: {},
    },
  ],
  createdAt: 1,
  updatedAt: 1,
};

describe("saved teams and forms", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads and accepts a team saved before the forms, without a new schema version", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, teams: { [TEAM_BEFORE_FORMS.id]: TEAM_BEFORE_FORMS } }),
    );

    const team = loadTeam(TEAM_BEFORE_FORMS.id);

    expect(team).toEqual(TEAM_BEFORE_FORMS);
    const { validator } = getTeamBuilderRegistry();
    expect(validateTeamSet(team ?? TEAM_BEFORE_FORMS, { registry: validator }).errors).toEqual([]);
  });

  it("saves a form under its own id, next to the older teams", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, teams: { [TEAM_BEFORE_FORMS.id]: TEAM_BEFORE_FORMS } }),
    );
    const withForm: TeamSet = {
      ...TEAM_BEFORE_FORMS,
      id: "with-form",
      slots: TEAM_BEFORE_FORMS.slots.map((slot) =>
        slot.pokemonId === "rotom" ? { ...slot, pokemonId: "rotom-wash" } : slot,
      ),
    };

    saveTeam(withForm);

    expect(loadTeam("with-form")?.slots[0]?.pokemonId).toBe("rotom-wash");
    expect(loadTeam(TEAM_BEFORE_FORMS.id)).toEqual(TEAM_BEFORE_FORMS);
  });
});
