import { readFileSync } from "node:fs";
import {
  isTerrainPassable,
  type MapDefinition,
  manhattanDistance,
  PlacementMode,
  PlacementPhase,
  type PlacementTeam,
  WorldMapGraph,
} from "@pokemon-tactic/core";
import {
  KANTO_TRAINERS,
  loadKantoWorldMap,
  parseTiledMap,
  type TiledMap,
} from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { combatInstanceIds } from "../../babylon/placement-flow";
import { trainerGroups } from "../story/trainer-groups";
import { type AdventureEncounter, buildAdventureCombat } from "./adventure-combat";
import { assistedPlacementFor } from "./assisted-placement";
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

/** Tous les combats de dresseurs de Kanto contre une équipe complète. */
function everyTrainerBattle(): AdventureEncounter[] {
  const save = buildTestSave("ligue");
  const lineups = new Map<string, typeof KANTO_TRAINERS>();
  for (const trainer of KANTO_TRAINERS) {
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

function placeAuto(encounter: AdventureEncounter, graph: WorldMapGraph, seed: number) {
  const { mapUrl, setup } = buildAdventureCombat(
    buildTestSave("ligue"),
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
  return { map, format, teams, placed, teamIndexOf };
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

    // La Tour Pokémon : quatre Médiums d'un Pokémon chacune, plus que les 6 unités du format.
    expect(largest).toBe(8);
    expect([...maps.keys()].sort()).toEqual([
      "assets/maps/cramped-cave.tmj",
      "assets/maps/forest.tmj",
      "assets/maps/naval-arena.tmj",
      "assets/maps/simple-arena.tmj",
    ]);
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
