import { computeCombatStats, Nature, WorldMapGraph } from "@pokemon-tactic/core";
import { loadData, loadKantoWorldMap, pocArena } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBattle } from "../../babylon/battle-resume";
import { drawAssistedPlacements, placementTeamsOf } from "../../babylon/placement-flow";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureEncounter, buildAdventureCombat } from "./adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  migrateSave,
  newAdventureSave,
} from "./adventure-save";
import { assistedPlacementFor } from "./assisted-placement";
import { battleFormat } from "./close-spawn-zones";
import { currentAbilityOf } from "./team-settings";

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

describe("the paid settings of a Pokémon, in battle", () => {
  it("fights with its bought points, nature and ability, even from a reloaded save", async () => {
    const save = newAdventureSave("Red");
    const arcanine = createOwnedPokemon(save, "arcanine", 50, () => 0);
    arcanine.statSpread = { hp: 20, attack: 32 };
    arcanine.nature = Nature.Jolly;
    arcanine.abilitySlot = "hidden";
    save.team.push(arcanine);

    const { state } = await battle(migrateSave(JSON.parse(JSON.stringify(save))), 1);

    const fighter = state.pokemon.get("p1-arcanine");
    const baseStats = loadData().pokemon.find(({ id }) => id === "arcanine")?.baseStats;
    if (baseStats === undefined) {
      throw new Error("no arcanine");
    }
    const expected = computeCombatStats(baseStats, 50, Nature.Jolly, arcanine.statSpread);
    expect(fighter?.combatStats).toEqual(expected);
    expect(fighter?.maxHp).toBe(expected.hp);
    expect(fighter?.abilityId).toBe("justified");
  });

  it("keeps the usual ability and stats of a Pokémon that bought nothing", async () => {
    const save = newAdventureSave("Red");
    const names = ["arcanine", "ditto", "charizard", "gengar"];
    save.team.push(...names.map((species) => createOwnedPokemon(save, species, 50, () => 0)));

    const { state } = await battle(save, 1);

    for (const pokemon of save.team) {
      const fighter = state.pokemon.get(`p1-${pokemon.species}`);
      if (fighter !== undefined) {
        expect(fighter.abilityId).toBe(currentAbilityOf(pokemon));
        expect(fighter.statSpread ?? {}).toEqual({});
      }
    }
    expect(state.pokemon.get("p1-arcanine")).toBeDefined();
  });
});
