import { readFileSync } from "node:fs";
import {
  getTerrainDotFraction,
  getTerrainStatusOnStop,
  isTerrainPassable,
  type MapDefinition,
  manhattanDistance,
  PlacementMode,
  PlacementPhase,
  type PlacementTeam,
  WorldMapGraph,
} from "@pokemon-tactic/core";
import {
  AdventureRegionId,
  type AdventureTrainer,
  loadKantoWorldMap,
  mapDefinitionOf,
  parseTiledMap,
  readCustomMap,
  type TiledMap,
} from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { combatInstanceIds } from "../../babylon/placement-flow";
import { mapUrlFromId } from "../../maps/map-identity";
import { ALL_REGIONS, regionOf } from "../story/regions";
import { trainerGroups } from "../story/trainer-groups";
import { type AdventureEncounter, buildAdventureCombat } from "./adventure-combat";
import { assistedPlacementFor } from "./assisted-placement";
import { GYM_MAPS, PLACE_MAPS, SCENERY_MAPS } from "./battle-map";
import { adventureFormat } from "./close-spawn-zones";
import { buildTestSave } from "./test-saves";

const PUBLIC = new URL("../../../public/", import.meta.url);
const SEEDS = [1, 2, 3, 4, 5];

function readJson(path: string) {
  return JSON.parse(readFileSync(new URL(path, PUBLIC), "utf8"));
}

const maps = new Map<string, MapDefinition>();

/** La vraie carte de combat, lue comme le jeu la lit. */
function loadMap(url: string): MapDefinition {
  const known = maps.get(url);
  if (known !== undefined) {
    return known;
  }
  if (url.endsWith(".json")) {
    const reading = readCustomMap(readJson(url));
    if (!reading.ok) {
      throw new Error(reading.error);
    }
    const map = mapDefinitionOf(reading.map);
    maps.set(url, map);
    return map;
  }
  const raw: TiledMap = readJson(url);
  const folder = url.slice(0, url.lastIndexOf("/") + 1);
  const result = parseTiledMap({
    ...raw,
    tilesets: raw.tilesets.map((tileset) =>
      tileset.source === undefined
        ? tileset
        : { ...readJson(`${folder}${tileset.source}`), firstgid: tileset.firstgid },
    ),
  });
  if (!result.ok) {
    throw new Error(result.errors.join("\n"));
  }
  maps.set(url, result.map);
  return result.map;
}

const FULL_TEAM = buildTestSave("ligue");

/** Une équipe complète, dans cette région. */
const fullTeamIn = (region: AdventureRegionId) => ({ ...FULL_TEAM, region });

/** Tous les combats de dresseurs d'une région contre une équipe complète. */
function everyTrainerBattle(
  region: AdventureRegionId = AdventureRegionId.Kanto,
): AdventureEncounter[] {
  const save = fullTeamIn(region);
  const { trainers } = regionOf(save);
  const lineups = new Map<string, AdventureTrainer[]>();
  for (const trainer of trainers) {
    const place = `${trainer.nodeId}|${trainer.site ?? ""}`;
    lineups.set(place, [...(lineups.get(place) ?? []), trainer]);
  }
  return [...lineups.values()].flatMap((lineup) =>
    trainerGroups(save, lineup).map((group) => ({
      kind: "trainer" as const,
      nodeId: group[0]?.nodeId ?? "",
      trainerIds: group.map((trainer) => trainer.id),
    })),
  );
}

function placeAuto(
  encounter: AdventureEncounter,
  graph: WorldMapGraph,
  seed: number,
  region: AdventureRegionId = AdventureRegionId.Kanto,
) {
  const { mapUrl, setup } = buildAdventureCombat(
    fullTeamIn(region),
    encounter,
    graph.node(encounter.nodeId),
    () => 0,
  );
  const map = loadMap(mapUrl);
  const mapFormat = map.formats.find(
    (entry) => `${entry.teamCount}v${entry.maxPokemonPerTeam}` === setup.formatKey,
  );
  if (mapFormat === undefined) {
    throw new Error(`${mapUrl} has no ${setup.formatKey} format`);
  }
  const format = adventureFormat(mapFormat, map, setup.teams);
  const teams: PlacementTeam[] = setup.teams.map((team, index) => ({
    playerId: team.playerId,
    availablePokemonIds: combatInstanceIds(index, team.pokemonDefinitionIds),
    controller: team.controller,
  }));
  const trainerIds = setup.adventure?.trainerIds ?? [];
  const drawn = new PlacementPhase(
    map,
    teams,
    format,
    PlacementMode.Alternating,
    seed,
  ).autoPlaceAll({ x: Math.floor(map.width / 2), y: Math.floor(map.height / 2) });
  const teamIndexOf = (id: string): number => (id.startsWith("p1-") ? 0 : 1);
  const placed = assistedPlacementFor(trainerIds, format, map).arrange(drawn, teamIndexOf);
  return { mapUrl, map, format, teams, placed, teamIndexOf };
}

describe("adventureFormat, on the real battle maps", () => {
  it("gives every unit of every trainer battle in Kanto a safe tile of its own", async () => {
    const graph = new WorldMapGraph(await loadKantoWorldMap());
    const battles = everyTrainerBattle();
    let largest = 0;

    for (const encounter of battles) {
      for (const seed of SEEDS) {
        const { map, format, teams, placed, teamIndexOf } = placeAuto(encounter, graph, seed);
        const expected = teams.flatMap((team) => team.availablePokemonIds);
        largest = Math.max(largest, teams[1]?.availablePokemonIds.length ?? 0);

        expect(placed.map((entry) => entry.pokemonId).sort()).toEqual(expected.sort());
        expect(new Set(placed.map(({ position }) => `${position.x},${position.y}`)).size).toBe(
          expected.length,
        );
        for (const { pokemonId, position } of placed) {
          const terrain = map.tiles[position.y]?.[position.x]?.terrain;
          expect(terrain !== undefined && isTerrainPassable(terrain)).toBe(true);
          const camp = format.spawnZones[teamIndexOf(pokemonId)]?.positions ?? [];
          expect(Math.min(...camp.map((cell) => manhattanDistance(cell, position)))).toBeLessThan(
            3,
          );
        }
      }
    }

    // Trois dresseurs à deux Pokémon (Route 10) : plus que les 6 unités du format.
    expect(largest).toBe(9);
    expect([...maps.keys()].sort()).toEqual([
      "assets/maps/archipel-pontons.json",
      "assets/maps/arene-eau.json",
      "assets/maps/arene-electrik.json",
      "assets/maps/arene-feu.json",
      "assets/maps/arene-officielle.json",
      "assets/maps/arene-plante.json",
      "assets/maps/arene-psy.json",
      "assets/maps/arene-roche.json",
      "assets/maps/foret-dense.json",
      "assets/maps/grand-hall.json",
      "assets/maps/grotte-exigue.json",
      "assets/maps/place-de-ville.json",
      "assets/maps/repaire-rocket.json",
      "assets/maps/route-de-campagne.json",
    ]);
  });

  it("puts no one on burning, poisoned or deadly ground, in any region", async () => {
    const played = new Set<string>();
    const harmed: string[] = [];
    for (const region of ALL_REGIONS) {
      const graph = new WorldMapGraph(await region.loadWorldMap());
      for (const encounter of everyTrainerBattle(region.id)) {
        const { mapUrl, map, teams, placed } = placeAuto(encounter, graph, 1, region.id);
        played.add(mapUrl);
        expect(new Set(placed.map(({ position }) => `${position.x},${position.y}`)).size).toBe(
          teams.flatMap((team) => team.availablePokemonIds).length,
        );
        const unsafe = placed.some(({ position }) => {
          const terrain = map.tiles[position.y]?.[position.x]?.terrain;
          return (
            terrain === undefined ||
            !isTerrainPassable(terrain) ||
            getTerrainStatusOnStop(terrain, []) !== null ||
            getTerrainDotFraction(terrain) !== null
          );
        });
        if (unsafe) {
          harmed.push(`${mapUrl} ${encounter.nodeId}`);
        }
      }
    }

    expect(harmed).toEqual([]);
    // Le Bois aux Chênes et le Lac Savoir n'ont que des sauvages ; personne n'attend au port de Poivressel.
    const placeMaps = Object.values(PLACE_MAPS).flatMap((perScenery) => Object.values(perScenery));
    const unplayed = [...Object.values(SCENERY_MAPS), ...new Set(GYM_MAPS.values()), ...placeMaps]
      .map((id) => mapUrlFromId(id) ?? id)
      .filter((url) => !played.has(url));
    expect(unplayed.sort()).toEqual([
      "assets/maps/bois-aux-chenes.json",
      "assets/maps/lac-savoir.json",
      "assets/maps/port-poivressel.json",
    ]);
  });

  it("has room for a horde and the whole team wherever wild Pokémon live", async () => {
    const crowded: string[] = [];
    for (const region of ALL_REGIONS) {
      const graph = new WorldMapGraph(await region.loadWorldMap());
      for (const nodeId of Object.keys(region.encounters)) {
        const foes = Array.from({ length: 6 }, () => ({ species: "rattata", level: 5 }));
        const horde: AdventureEncounter = { kind: "wild", nodeId, foes };
        const { mapUrl, teams, placed } = placeAuto(horde, graph, 1, region.id);
        const units = teams.flatMap((team) => team.availablePokemonIds).length;
        const tiles = new Set(placed.map(({ position }) => `${position.x},${position.y}`)).size;
        if (units !== 13 || tiles !== units) {
          crowded.push(`${mapUrl} ${nodeId}: ${tiles}/${units}`);
        }
      }
    }
    expect(crowded).toEqual([]);
  });

  it("draws the same tiles again from the same seed", async () => {
    const graph = new WorldMapGraph(await loadKantoWorldMap());
    const [encounter] = everyTrainerBattle().filter(
      (entry) => entry.kind === "trainer" && entry.trainerIds.length === 4,
    );
    if (encounter === undefined) {
      throw new Error("no group of four in Kanto");
    }

    expect(placeAuto(encounter, graph, 7).placed).toEqual(placeAuto(encounter, graph, 7).placed);
  });
});
