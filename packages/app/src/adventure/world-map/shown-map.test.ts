import { findWorldMapPath, WorldMapGraph } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { TRAVEL_UNLOCKS } from "../story/journey";
import { REGIONS } from "../story/regions";
import { JAPAN_REGIONS } from "./japan-map";
import { loadShownMap } from "./shown-map";

describe("the map on screen", () => {
  it.each(JAPAN_REGIONS)("keeps the places of %s under their own ids", async (region) => {
    const own = await REGIONS[region].loadWorldMap();
    const { map, neighbours } = await loadShownMap(region);
    const ids = new Set(map.nodes.map(({ id }) => id));
    expect(ids.size).toBe(map.nodes.length);
    expect(own.nodes.filter(({ id }) => !ids.has(id) || neighbours.has(id))).toEqual([]);
    expect(new Set([...neighbours.values()].map((node) => node.region)).size).toBe(3);
  });

  it.each(JAPAN_REGIONS)("never lets Red walk out of %s", async (region) => {
    const { map, neighbours } = await loadShownMap(region);
    const graph = new WorldMapGraph(map);
    const reached = [...neighbours.keys()].filter(
      (id) => findWorldMapPath(graph, map.start, id, TRAVEL_UNLOCKS) !== null,
    );
    expect(reached).toEqual([]);
  });

  it("draws the Indigo Plateau once", async () => {
    const { map } = await loadShownMap(AdventureRegionId.Kanto);
    expect(map.nodes.filter(({ id }) => id.endsWith("indigo-plateau"))).toHaveLength(1);
  });

  it("shows a region outside Japan alone", async () => {
    const { map, neighbours, look } = await loadShownMap(AdventureRegionId.Kalos);
    expect(map).toBe(await REGIONS[AdventureRegionId.Kalos].loadWorldMap());
    expect(neighbours.size).toBe(0);
    expect(look.hasOverview).toBe(false);
  });
});
