import { describe, expect, it } from "vitest";
import {
  ALOLA_REGION,
  GALAR_REGION,
  HOENN_REGION,
  JOHTO_REGION,
  KALOS_REGION,
  KANTO_REGION,
  PALDEA_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
} from "./adventure-region";
import { BattleScenery, battleSceneryException, battleSceneryPlace } from "./battle-scenery";

const REGIONS = [
  KANTO_REGION,
  JOHTO_REGION,
  HOENN_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
  KALOS_REGION,
  ALOLA_REGION,
  GALAR_REGION,
  PALDEA_REGION,
];

describe("battle sceneries", () => {
  it.each(REGIONS)(
    "of $id only name steps, places and trainer sites of its map",
    async (region) => {
      const { nodes } = await region.loadWorldMap();
      const known = new Set([
        ...nodes.flatMap((node) => [node.id, battleSceneryPlace(node)]),
        ...region.trainers.map(({ site }) => site),
      ]);

      expect(Object.keys(region.battleSceneries).filter((key) => !known.has(key))).toEqual([]);
    },
  );

  it.each(REGIONS)("of $id keep every sea step on the water", async (region) => {
    const { nodes } = await region.loadWorldMap();
    const ashore = nodes.filter(
      (node) =>
        "water" in node &&
        node.water === true &&
        (battleSceneryException(region.battleSceneries, node) ?? BattleScenery.Water) !==
          BattleScenery.Water,
    );

    expect(ashore.map(({ id }) => id)).toEqual([]);
  });

  it("prefer the step to the whole route", async () => {
    const { nodes } = await GALAR_REGION.loadWorldMap();
    const sceneryOf = (id: string) =>
      nodes
        .filter((node) => node.id === id)
        .map((node) => battleSceneryException(GALAR_REGION.battleSceneries, node));

    expect(sceneryOf("galar-route-10-5")).toEqual([BattleScenery.Snow]);
    expect(sceneryOf("galar-route-10-6")).toEqual([BattleScenery.Route]);
  });
});
