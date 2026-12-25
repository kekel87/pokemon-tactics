import {
  ActionKind,
  BattleEventType,
  createPrng,
  experienceForLevel,
  PlayerId,
  WorldMapGraph,
} from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  adventureSpecies,
  isMegaForm,
  MEGA_RING,
  pocArena,
} from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildBattle } from "../../babylon/battle-resume";
import { drawAssistedPlacements, placementTeamsOf } from "../../babylon/placement-flow";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { ALL_REGIONS, findTrainer, REGIONS } from "../story/regions";
import {
  type AdventureEncounter,
  applyAdventureOutcome,
  buildAdventureCombat,
  readAdventureOutcome,
} from "./adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  maxHpOf,
  newAdventureSave,
  syncPokedex,
} from "./adventure-save";
import { startAdventure } from "./adventure-store";
import { assistedPlacementFor } from "./assisted-placement";
import { battleFormat } from "./close-spawn-zones";
import { carriedMegaStones } from "./mega-stones";

const KORRINA = "kalos-korrina-tower-of-mastery";

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function saveIn(region: AdventureRegionId, species: readonly string[], keyItems: string[]) {
  const save = newAdventureSave("Red", region);
  save.team = species.map((id) => createOwnedPokemon(save, id, 60, createPrng(1)));
  save.keyItems = keyItems;
  return save;
}

const trainerFight = (trainerId: string): AdventureEncounter => ({
  kind: "trainer",
  nodeId: findTrainer(trainerId)?.nodeId ?? "",
  trainerIds: [trainerId],
});

/** Un combat d'Aventure sur la carte d'essai ; contre un Magicarpe sauvage par défaut. */
async function battleOf(save: AdventureSave, encounter?: AdventureEncounter) {
  const region = REGIONS[save.region];
  const met = encounter ?? {
    kind: "wild",
    nodeId: region.story.home,
    foes: [{ species: "magikarp", level: 5 }],
  };
  const node = new WorldMapGraph(await region.loadWorldMap()).node(met.nodeId);
  const { setup } = buildAdventureCombat(save, met, node, () => 0);
  const format = battleFormat(pocArena, setup.formatKey, setup.teams);
  const context = setup.adventure;
  if (context === undefined || format === undefined) {
    throw new Error("not an Adventure battle");
  }
  const placementTeams = placementTeamsOf(setup.teams);
  const placements = drawAssistedPlacements({
    map: pocArena,
    format,
    placementTeams,
    assisted: assistedPlacementFor(context.trainerIds, format, pocArena),
    randomSeed: 1,
  });
  const battle = buildBattle({ setup, placementTeams, placements, seed: 1 }, pocArena);
  battle.engine.consumeStartupEvents();
  const monsOf = (playerId: string) =>
    [...battle.state.pokemon.values()].filter(
      (mon) => mon.playerId === playerId && mon.isTrainer !== true,
    );
  /** Son tour vient, il méga-évolue s'il le peut. */
  const megaEvolve = (playerId: PlayerId, index = 0): boolean => {
    const mon = monsOf(playerId)[index];
    battle.state.activePokemonId = mon?.id ?? "";
    const action = battle.engine
      .getLegalActions(playerId)
      .find(({ kind }) => kind === ActionKind.MegaEvolve);
    return action !== undefined && battle.engine.submitAction(playerId, action).success;
  };
  return { ...battle, context, met, monsOf, megaEvolve };
}

describe("Mega Evolution in Adventure, for the player", () => {
  it.each(Object.values(AdventureRegionId))("happens once per battle in %s", async (region) => {
    const save = saveIn(region, ["lucario", "gengar"], [MEGA_RING, "lucarionite", "gengarite"]);
    const { engine, megaEvolve, monsOf } = await battleOf(save);
    const seen: string[] = [];
    engine.on(BattleEventType.MegaEvolved, (event) => {
      if (event.type === BattleEventType.MegaEvolved) {
        seen.push(event.definitionId);
      }
    });

    expect(megaEvolve(PlayerId.Player1)).toBe(true);
    expect(monsOf(PlayerId.Player1)[0]?.definitionId).toBe("lucario-mega");
    expect(megaEvolve(PlayerId.Player1, 1)).toBe(false);
    expect(seen).toEqual(["lucario-mega"]);
  });

  it.each([
    ["the ring", ["lucarionite"]],
    ["its stone", [MEGA_RING, "gengarite"]],
  ])("is out of reach without %s", async (_missing, keyItems) => {
    const { megaEvolve, monsOf } = await battleOf(
      saveIn(AdventureRegionId.Kalos, ["lucario"], keyItems),
    );

    expect(megaEvolve(PlayerId.Player1)).toBe(false);
    expect(monsOf(PlayerId.Player1)[0]?.heldItemId).toBeUndefined();
  });
});

describe("Mega Evolution in Adventure, for the foe", () => {
  it.each([
    [KORRINA, "lucario-mega"],
    ["kalos-lysandre-flare-hq-2", "gyarados-mega"],
    ["kalos-elite-four-diantha", "gardevoir-mega"],
    ["kalos-serena-kiloude-city-vs-froakie", "absol-mega"],
  ])("%s has one, whatever the player owns", async (trainerId, mega) => {
    const save = saveIn(AdventureRegionId.Kalos, ["pikachu"], []);
    const { megaEvolve, monsOf } = await battleOf(save, trainerFight(trainerId));
    const holder = monsOf(PlayerId.Player2).findIndex((mon) => mon.megaEvolution !== undefined);

    expect(megaEvolve(PlayerId.Player2, holder)).toBe(true);
    expect(monsOf(PlayerId.Player2)[holder]?.definitionId).toBe(mega);
  });

  it("nobody else has a stone", () => {
    const holders = ALL_REGIONS.flatMap(({ trainers }) =>
      trainers.filter(({ team }) => team.some(({ megaStone }) => megaStone !== undefined)),
    );

    expect(new Set(holders.map(({ classId }) => classId))).toEqual(
      new Set(["korrina", "lysandre", "elite-four", "serena"]),
    );
    expect(holders).toHaveLength(6);
  });
});

describe("after a battle won in Mega form", () => {
  it("leaves base forms everywhere: team, box, report, experience, evolution, Pokédex", async () => {
    const save = saveIn(
      AdventureRegionId.Kalos,
      ["lucario", "gabite"],
      [MEGA_RING, "lucarionite", "garchompite"],
    );
    const [lucario, gabite] = save.team;
    if (lucario === undefined || gabite === undefined) {
      throw new Error("no team");
    }
    // Au prochain point d'expérience, Carmache évolue ; Lucario gagne un niveau.
    for (const [pokemon, level] of [
      [lucario, 60],
      [gabite, 47],
    ] as const) {
      pokemon.level = level;
      const { growthRate } = adventureSpecies(pokemon.species);
      pokemon.experience = experienceForLevel(growthRate, level + 1) - 1;
      pokemon.currentHp = maxHpOf(pokemon) - 5;
    }
    lucario.moveIds = ["aura-sphere"];
    save.box.push({ ...createOwnedPokemon(save, "lucario", 20, createPrng(3)) });
    startAdventure(save);
    const { engine, state, context, met, megaEvolve, monsOf } = await battleOf(
      save,
      trainerFight(KORRINA),
    );

    expect(megaEvolve(PlayerId.Player1)).toBe(true);
    expect(megaEvolve(PlayerId.Player2)).toBe(true);
    const [foe] = monsOf(PlayerId.Player2);
    const [own] = monsOf(PlayerId.Player1);
    if (foe === undefined || own === undefined) {
      throw new Error("a fighter is missing");
    }
    expect(foe.definitionId).toBe("lucario-mega");
    // Au contact, et un souffle de vie : le moteur prononce lui-même le K.O.
    foe.currentHp = 1;
    engine.getGrid().setOccupant(own.position, null);
    own.position = { x: foe.position.x, y: foe.position.y + 1 };
    engine.getGrid().setOccupant(own.position, own.id);
    state.activePokemonId = own.id;
    const blow = engine
      .getLegalActions(PlayerId.Player1)
      .find(
        (action) =>
          action.kind === ActionKind.UseMove &&
          action.targetPosition.x === foe.position.x &&
          action.targetPosition.y === foe.position.y,
      );
    expect(blow !== undefined && engine.submitAction(PlayerId.Player1, blow).success).toBe(true);
    expect(own.definitionId).toBe("lucario-mega");
    const outcome = readAdventureOutcome(state, context);
    expect(outcome).toMatchObject({ encounter: met, won: true });
    expect(outcome.defeated).toEqual([{ species: "lucario", level: 32 }]);

    const lines = applyAdventureOutcome(save, outcome);
    syncPokedex(save);

    expect(save.team.map(({ species, level }) => [species, level])).toEqual([
      ["lucario", 61],
      ["garchomp", 48],
    ]);
    expect(lucario.currentHp).toBe(maxHpOf(lucario) - 5);
    expect([...carriedMegaStones(save).values()]).toEqual(["lucarionite", "garchompite"]);
    expect(lines).toContainEqual(expect.objectContaining({ kind: "evolved", to: "garchomp" }));
    const written = [
      ...save.seen,
      ...save.caught,
      ...[...save.team, ...save.box].map(({ species }) => species),
      ...lines.flatMap((line) => ("species" in line ? [line.species] : [])),
    ];
    expect(written.filter(isMegaForm)).toEqual([]);
    expect(JSON.stringify(save)).not.toContain('-mega"');
  });
});
