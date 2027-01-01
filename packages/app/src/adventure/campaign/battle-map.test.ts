import { existsSync } from "node:fs";
import { BattleScenery } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { mapUrlFromId } from "../../maps/map-identity";
import { ALL_REGIONS } from "../story/regions";
import { battleMapFor, GYM_MAPS, PLACE_MAPS, SCENERY_MAPS } from "./battle-map";

const PUBLIC = new URL("../../../public/", import.meta.url);

/** La carte d'un combat au nœud donné, contre ce dresseur, ou sans dresseur. */
async function mapsOf(regionId: string): Promise<(nodeId: string, trainerId?: string) => string> {
  const region = ALL_REGIONS.find(({ id }) => id === regionId);
  if (region === undefined) {
    throw new Error(`unknown region: ${regionId}`);
  }
  const { nodes } = await region.loadWorldMap();
  return (nodeId, trainerId) => {
    const node = nodes.find(({ id }) => id === nodeId);
    if (node === undefined) {
      throw new Error(`unknown node: ${nodeId}`);
    }
    const lead = region.trainers.find(({ id }) => id === trainerId);
    if (lead?.id !== trainerId || (lead !== undefined && lead.nodeId !== nodeId)) {
      throw new Error(`no trainer ${trainerId} at ${nodeId}`);
    }
    return battleMapFor(region.battleSceneries, node, lead);
  };
}

describe("battleMapFor", () => {
  it("gives each scenery its own map, and each map is in the game", () => {
    const maps = Object.values(SCENERY_MAPS);

    expect(new Set(maps).size).toBe(Object.keys(BattleScenery).length);
    const placeMaps = Object.values(PLACE_MAPS).flatMap((perScenery) => Object.values(perScenery));
    for (const map of [...maps, ...placeMaps, ...GYM_MAPS.values()]) {
      const url = mapUrlFromId(map);
      expect(url !== undefined && existsSync(new URL(url, PUBLIC)), map).toBe(true);
    }
  });

  it("follows the kind of place when the region says nothing", async () => {
    const mapOf = await mapsOf("kanto");

    expect(mapOf("pewter-city")).toBe("town");
    expect(mapOf("route-1-1")).toBe("route");
    expect(mapOf("route-20-1")).toBe("naval-arena");
    expect(mapOf("viridian-forest-south")).toBe("forest");
    expect(mapOf("mt-moon-2")).toBe("cramped-cave");
    expect(mapOf("cerulean-cave")).toBe("cramped-cave");
    expect(mapOf("power-plant")).toBe("building");
  });

  it("tells a Gym, a building and the street of the same town apart", async () => {
    const mapOf = await mapsOf("kanto");

    expect(mapOf("vermilion-city", "leader-lt-surge")).toBe("arene-electrik");
    expect(mapOf("vermilion-city", "gentleman-tucker")).toBe("arene-electrik");
    expect(mapOf("celadon-city", "leader-erika")).toBe("gym");
    expect(mapOf("vermilion-city", "rival-ss-anne-vs-bulbasaur")).toBe("building");
    expect(mapOf("cerulean-city", "rival-cerulean-vs-bulbasaur")).toBe("town");
    expect(mapOf("indigo-plateau", "elite-four-lorelei")).toBe("gym");
  });

  it("sends each Gym listed to its own ground", async () => {
    const unused = new Set(GYM_MAPS.keys());
    for (const { id, trainers } of ALL_REGIONS) {
      const mapOf = await mapsOf(id);
      for (const leader of trainers) {
        const own = GYM_MAPS.get(leader.nodeId);
        if (own !== undefined && leader.kind === "gym-leader") {
          expect(mapOf(leader.nodeId, leader.id), leader.id).toBe(own);
          unused.delete(leader.nodeId);
        }
      }
    }
    const galar = await mapsOf("galar");
    expect(galar("wyndon", "galar-champion-leon-vs-grookey")).toBe("simple-arena");
    expect([...unused]).toEqual(["wyndon"]);
  });

  it("gives a place drawn for itself its own map", async () => {
    const [kanto, alola, kalos] = await Promise.all(["kanto", "alola", "kalos"].map(mapsOf));

    expect(kanto?.("pewter-city", "leader-brock")).toBe("arene-roche");
    expect(kanto?.("cerulean-city", "leader-misty")).toBe("arene-eau");
    expect(alola?.("hano-beach")).toBe("plage-hano-hano");
    expect(kalos?.("reflection-cave-2")).toBe("grotte-miroitante");
  });

  it("follows the region for the trainers of a site before their town", async () => {
    const hoenn = await mapsOf("hoenn");

    expect(hoenn("mt-pyre")).toBe("building");
    expect(hoenn("mt-pyre", "hoenn-grunt-mt-pyre-1")).toBe("simple-arena");
  });

  it("follows the region for the desert, the snow, the volcano and the marsh", async () => {
    const hoenn = await mapsOf("hoenn");
    const sinnoh = await mapsOf("sinnoh");

    expect(hoenn("route-111-4")).toBe("desert");
    expect(hoenn("route-111-3")).toBe("route");
    expect(hoenn("mt-chimney")).toBe("volcano");
    expect(sinnoh("route-217-3")).toBe("toundra");
    expect(sinnoh("great-marsh")).toBe("swamp");
  });
});
