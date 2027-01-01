import { findWorldMapPath, WorldMapGraph } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave } from "../campaign/test-saves";
import { TRAVEL_UNLOCKS } from "../story/journey";
import { REGIONS } from "../story/regions";
import { ALOLA, EUROPE, JAPAN, type MapZone, UNOVA, zoneOf } from "./map-zones";
import { closedNeighbours, loadShownMap } from "./shown-map";

const { Johto, Kanto } = AdventureRegionId;

/** Une partie jouée dans cette seule région. */
const onlyIn = (region: AdventureRegionId) => ({
  ...buildTestSave("kanto-fini"),
  region,
  leftRegions: {},
});

/** Kanto fini, Johto commencé puis quitté : Red est revenu à Kanto. */
function backInKanto() {
  const save = buildTestSave("kanto-fini");
  travelToRegion(save, Johto);
  travelToRegion(save, Kanto);
  return save;
}

describe("the map on screen", () => {
  it.each(Object.values(AdventureRegionId))(
    "keeps the places of %s under their own ids",
    async (region) => {
      const own = await REGIONS[region].loadWorldMap();
      const { map, neighbours } = await loadShownMap(onlyIn(region));
      const ids = new Set(map.nodes.map(({ id }) => id));
      expect(ids.size).toBe(map.nodes.length);
      expect(own.nodes.filter(({ id }) => !ids.has(id) || neighbours.has(id))).toEqual([]);
      expect(new Set([...neighbours.values()].map((node) => node.region)).size).toBe(
        zoneOf(region).corners.size - 1,
      );
    },
  );

  it.each(Object.values(AdventureRegionId))(
    "never lets Red walk out of %s before another region",
    async (region) => {
      const shown = await loadShownMap(onlyIn(region));
      const graph = new WorldMapGraph(shown.map);
      const reached = [...shown.neighbours.keys()].filter(
        (id) => findWorldMapPath(graph, shown.map.start, id, TRAVEL_UNLOCKS) !== null,
      );
      expect(reached).toEqual([]);
      expect(closedNeighbours(shown, new Set())).toHaveLength(shown.neighbours.size);
    },
  );

  it("opens in a region left behind only what its own story opened", async () => {
    const shown = await loadShownMap(backInKanto());
    const closed = new Set(closedNeighbours(shown, new Set()));
    // Bourg Geon seul est ouvert là-bas, et aucune ligne n'y mène encore.
    expect(closed.has("johto:goldenrod-city")).toBe(true);
    expect([...closed].filter((id) => id.startsWith("hoenn:")).length).toBeGreaterThan(0);
  });

  it("joins the four regions by road, train and ship once they are done", async () => {
    const save = buildTestSave("japon-fini");
    const shown = await loadShownMap(save);
    const closed = new Set(closedNeighbours(shown, new Set()));
    const graph = new WorldMapGraph(shown.map);
    const kindsTo = (from: string, to: string) =>
      findWorldMapPath(graph, from, to, TRAVEL_UNLOCKS)?.map(({ edge }) => edge.kind);
    expect(kindsTo("saffron-city", "johto:goldenrod-city")).toEqual(["train"]);
    expect(kindsTo("vermilion-city", "johto:olivine-city")).toEqual(["ferry"]);
    expect(kindsTo("victory-road-south", "johto:route-26-1")).not.toContain("train");
    expect(kindsTo("vermilion-city", "hoenn:slateport-city")).toEqual(["ferry", "ferry"]);
    expect(kindsTo("vermilion-city", "sinnoh:sunyshore-city")).toEqual(["ferry"]);
    expect([...closed].filter((id) => !id.startsWith("hoenn:"))).toEqual([]);
    expect(closed.has("hoenn:littleroot-town")).toBe(false);
  });

  it("draws the Indigo Plateau once, and finds it from both regions", async () => {
    const { map, placeId } = await loadShownMap(onlyIn(Kanto));
    expect(map.nodes.filter(({ id }) => id.endsWith("indigo-plateau"))).toHaveLength(1);
    expect(placeId({ region: Johto, id: "indigo-plateau" })).toBe("indigo-plateau");
    expect(placeId({ region: Johto, id: "goldenrod-city" })).toBe("johto:goldenrod-city");
  });

  it("joins Galar, Kalos and Paldea by ship and train once they are done", async () => {
    const shown = await loadShownMap(buildTestSave("europe-finie"));
    const graph = new WorldMapGraph(shown.map);
    const kindsTo = (from: string, to: string) =>
      findWorldMapPath(graph, from, to, TRAVEL_UNLOCKS)?.map(({ edge }) => edge.kind);
    expect(kindsTo("coumarine-city", "galar:hulbury")).toEqual(["ferry"]);
    expect(kindsTo("coumarine-city", "paldea:porto-marinada")).toEqual(["ferry"]);
    expect(kindsTo("lumiose-city", "paldea:levincia")).toEqual(["train"]);
  });

  it.each<[string, MapZone]>([
    ["Japan", JAPAN],
    ["Europe", EUROPE],
    ["Unova", UNOVA],
    ["Alola", ALOLA],
  ])("keeps every place of %s inside its frame, with its wildlife around", async (_, zone) => {
    const [region = Kanto] = zone.corners.keys();
    const { map, look } = await loadShownMap(onlyIn(region));
    const outside = map.nodes.filter(
      ({ x, y }) => x < 0 || y < 0 || x > map.frame.width || y > map.frame.height,
    );
    expect(outside).toEqual([]);
    expect(look.habitats).toHaveLength(zone.corners.size);
  });
});
