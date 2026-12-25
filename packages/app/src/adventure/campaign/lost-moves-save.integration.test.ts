import { ActionKind, createPrng, PlayerId, WorldMapGraph } from "@pokemon-tactic/core";
import {
  adventureSpecies,
  loadData,
  loadKantoWorldMap,
  megaEvolutionWith,
  pocArena,
} from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBattle } from "../../babylon/battle-resume";
import { drawAssistedPlacements, placementTeamsOf } from "../../babylon/placement-flow";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { ALL_REGIONS } from "../story/regions";
import { type AdventureEncounter, buildAdventureCombat } from "./adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  exportAdventureSave,
  importAdventureSave,
  isPlayableMove,
  loadAdventureSave,
  migrateSave,
  newAdventureSave,
  type OwnedPokemon,
} from "./adventure-save";
import { assistedPlacementFor } from "./assisted-placement";
import { battleFormat } from "./close-spawn-zones";

const downloads = vi.hoisted((): string[] => []);
vi.mock("../../app/download-file", () => ({
  downloadTextFile: (_name: string, text: string) => downloads.push(text),
}));

/** Ce que l'équilibrage de décembre 2026 de Champions a retiré à ces espèces (plan 325). */
const LOST_MOVES: Readonly<Record<string, string[]>> = {
  kecleon: ["scratch", "lick", "astonish", "toxic"],
  zangoose: ["scratch", "leer", "metal-claw", "take-down"],
  registeel: ["stomp", "metal-claw", "take-down"],
  latias: ["confusion", "dragon-breath", "swift"],
};

const movepoolOf = (species: string): readonly string[] =>
  loadData().pokemon.find((entry) => entry.id === species)?.movepool ?? [];

/** Une partie écrite avant l'équilibrage : l'équipe, le PC et une question en attente les connaissent. */
function oldSave() {
  const save = newAdventureSave("Red");
  const owned = Object.entries(LOST_MOVES).map(
    ([species, moveIds]): OwnedPokemon => ({
      ...createOwnedPokemon(save, species, 30, () => 0),
      moveIds: [...moveIds],
    }),
  );
  save.team.push(...owned);
  save.box.push(...owned.map((pokemon) => ({ ...pokemon, uid: `box-${pokemon.uid}` })));
  save.pendingMoves.push({ uid: owned[0]?.uid ?? "", moveId: "psybeam" });
  return save;
}

let stored: Map<string, string>;

beforeEach(() => {
  const { storage, entries } = createLocalStorageStub();
  stored = entries;
  downloads.length = 0;
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("an Adventure save whose Pokémon know moves their species lost", () => {
  it("starts from moves that really left the lists", () => {
    for (const [species, moveIds] of Object.entries(LOST_MOVES)) {
      expect(movepoolOf(species).filter((id) => moveIds.includes(id))).toEqual([]);
    }
  });

  it("opens as it was written", () => {
    const save = oldSave();
    stored.set("pt-adventure-save", JSON.stringify(save));

    expect(loadAdventureSave()).toEqual(save);
  });

  it("comes back whole from an export then an import", async () => {
    const save = oldSave();
    exportAdventureSave(save);
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("document", {
      createElement: () => ({
        files: [new Blob(downloads)],
        addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
        click: () => listeners.get("change")?.(),
      }),
    });

    await expect(importAdventureSave()).resolves.toEqual(save);
  });

  it.each(Object.entries(LOST_MOVES))(
    "lets %s fight with every one of them",
    async (species, moveIds) => {
      const save = migrateSave(JSON.parse(JSON.stringify(oldSave())));
      save.team = save.team.filter((pokemon) => pokemon.species === species);
      const newBattle = await adventureBattle(save, "pidgey", 3);
      const played = new Set<string>();
      for (const moveId of moveIds) {
        const { engine, state } = newBattle();
        const mon = [...state.pokemon.values()].find((entry) => entry.definitionId === species);
        const foe = [...state.pokemon.values()].find((entry) => entry.definitionId === "pidgey");
        if (mon === undefined || foe === undefined) {
          throw new Error("a fighter is missing");
        }
        expect(mon.moveIds).toEqual(moveIds);
        expect([mon.heldItemId, mon.megaEvolution]).toEqual([undefined, undefined]);
        // Au contact, et à lui de jouer : seul compte que le moteur accepte la capacité.
        const beside = { x: foe.position.x, y: foe.position.y + 1 };
        engine.getGrid().setOccupant(mon.position, null);
        engine.getGrid().setOccupant(beside, mon.id);
        mon.position = beside;
        state.activePokemonId = mon.id;
        const action = engine
          .getLegalActions(PlayerId.Player1)
          .find((entry) => entry.kind === ActionKind.UseMove && entry.moveId === moveId);
        if (action !== undefined && engine.submitAction(PlayerId.Player1, action).success) {
          played.add(moveId);
        }
      }

      expect([...played]).toEqual(moveIds);
    },
  );

  it("opens whatever a species learned by level, in or out of its list in the Combat mode", () => {
    const save = newAdventureSave("Red");
    for (const { id } of loadData().pokemon) {
      const learned = learnsetOf(id).filter(isPlayableMove);
      if (learned.length > 0) {
        save.box.push({ ...createOwnedPokemon(save, id, 50, createPrng(1)), moveIds: learned });
      }
    }

    expect(save.box.length).toBeGreaterThan(900);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });
});

/** Un combat d'Aventure contre ce sauvage, sur la carte d'essai ; chaque appel du résultat le recommence. */
async function adventureBattle(save: AdventureSave, species: string, level: number) {
  const encounter: AdventureEncounter = {
    kind: "wild",
    nodeId: "route-1-1",
    foes: [{ species, level }],
  };
  const node = new WorldMapGraph(await loadKantoWorldMap()).node(encounter.nodeId);
  const { setup } = buildAdventureCombat(save, encounter, node, () => 0);
  const format = battleFormat(pocArena, setup.formatKey, setup.teams);
  if (setup.adventure === undefined || format === undefined) {
    throw new Error("not an Adventure battle");
  }
  const placementTeams = placementTeamsOf(setup.teams);
  const placements = drawAssistedPlacements({
    map: pocArena,
    format,
    placementTeams,
    assisted: assistedPlacementFor(setup.adventure.trainerIds, format, pocArena),
    randomSeed: 1,
  });
  return () => buildBattle({ setup, placementTeams, placements, seed: 1 }, pocArena);
}

describe("Mega Evolution in Adventure", () => {
  it("is out of reach of Rayquaza too, wild or owned, even with Dragon Ascent", async () => {
    expect(megaEvolutionWith("rayquaza", undefined, ["dragon-ascent"])).toBeDefined();
    const save = newAdventureSave("Red");
    save.team.push({
      ...createOwnedPokemon(save, "rayquaza", 100, createPrng(1)),
      moveIds: ["dragon-ascent"],
    });
    const { state } = (await adventureBattle(save, "rayquaza", 100))();
    const dragons = [...state.pokemon.values()].filter((mon) => mon.definitionId === "rayquaza");

    expect(dragons).toHaveLength(2);
    expect(dragons.some((mon) => mon.moveIds.includes("dragon-ascent"))).toBe(true);
    expect(dragons.map((mon) => mon.megaEvolution)).toEqual([undefined, undefined]);
  });

  it("is out of reach of every Pokémon met, which holds nothing", () => {
    const met = new Set(
      ALL_REGIONS.flatMap(({ trainers, encounters }) =>
        [...trainers.flatMap(({ team }) => team), ...Object.values(encounters).flat()].map(
          ({ species }) => species,
        ),
      ),
    );
    const everyMove = loadData().moves.map(({ id }) => id);

    expect(met.size).toBeGreaterThan(100);
    expect([...met].filter((id) => megaEvolutionWith(id, undefined, everyMove))).toEqual([]);
  });
});

function learnsetOf(species: string): string[] {
  try {
    return [...new Set(adventureSpecies(species).learnset.map(({ moveId }) => moveId))];
  } catch {
    // Une forme de combat n'existe pas en Aventure.
    return [];
  }
}
