import { existsSync } from "node:fs";
import { BattleScenery } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { mapUrlFromId } from "../../maps/map-identity";
import { ALL_REGIONS } from "../story/regions";
import { battleMapFor, SCENERY_MAPS } from "./battle-map";

const PUBLIC = new URL("../../../public/", import.meta.url);

async function mapsOf(regionId: string): Promise<(nodeId: string) => string> {
  const region = ALL_REGIONS.find(({ id }) => id === regionId);
  if (region === undefined) {
    throw new Error(`unknown region: ${regionId}`);
  }
  const { nodes } = await region.loadWorldMap();
  return (nodeId) => {
    const node = nodes.find(({ id }) => id === nodeId);
    if (node === undefined) {
      throw new Error(`unknown node: ${nodeId}`);
    }
    return battleMapFor(region.battleSceneries, node);
  };
}

describe("battleMapFor", () => {
  it("gives each scenery its own map, and each map is in the game", () => {
    const maps = Object.values(SCENERY_MAPS);

    expect(new Set(maps).size).toBe(Object.keys(BattleScenery).length);
    for (const map of maps) {
      const url = mapUrlFromId(map);
      expect(url !== undefined && existsSync(new URL(url, PUBLIC)), map).toBe(true);
    }
  });

  it("follows the kind of place when the region says nothing", async () => {
    const mapOf = await mapsOf("kanto");

    expect(mapOf("pewter-city")).toBe("simple-arena");
    expect(mapOf("route-1-1")).toBe("simple-arena");
    expect(mapOf("route-20-1")).toBe("naval-arena");
    expect(mapOf("viridian-forest-south")).toBe("forest");
    expect(mapOf("mt-moon-2")).toBe("cramped-cave");
    expect(mapOf("cerulean-cave")).toBe("cramped-cave");
    expect(mapOf("power-plant")).toBe("simple-arena");
  });

  it("follows the region for the desert, the snow, the volcano and the marsh", async () => {
    const hoenn = await mapsOf("hoenn");
    const sinnoh = await mapsOf("sinnoh");

    expect(hoenn("route-111-4")).toBe("desert");
    expect(hoenn("route-111-3")).toBe("simple-arena");
    expect(hoenn("mt-chimney")).toBe("volcano");
    expect(sinnoh("route-217-3")).toBe("toundra");
    expect(sinnoh("great-marsh")).toBe("swamp");
  });
});
