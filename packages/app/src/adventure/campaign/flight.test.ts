import { AdventureRegionId, badgesOf } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ALL_REGIONS } from "../story/regions";
import { canFlyAbroad, canFlyWithin, canLandIn, opensFlight } from "./flight";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const { Johto, Kanto } = AdventureRegionId;

describe("the flying license of a region", () => {
  it("comes with the badge that allows Fly in the games", () => {
    const save = buildTestSave("carmin");
    save.badges = ["boulder-badge", "cascade-badge"];
    expect(canFlyWithin(save, Kanto)).toBe(false);

    save.badges.push("thunder-badge");
    expect(canFlyWithin(save, Kanto)).toBe(true);
    expect(opensFlight(save, "thunder-badge")).toBe(true);
    expect(opensFlight(save, "cascade-badge")).toBe(false);
  });

  it("is given by one badge, and only one, in each region", () => {
    for (const { id, story } of ALL_REGIONS) {
      const save = { ...buildTestSave("apres-labo"), region: id, badges: [] as string[] };
      const openings = badgesOf(story).filter((badge) => {
        save.badges.push(badge);
        return opensFlight(save, badge);
      });
      expect(openings, id).toHaveLength(1);
    }
  });

  it("lands only in a town already visited", () => {
    const save = buildTestSave("kanto-fini");
    save.visited = ["pallet-town", "celadon-city"];

    expect(canLandIn(save, Kanto, "celadon-city")).toBe(true);
    expect(canLandIn(save, Kanto, "saffron-city")).toBe(false);
  });
});

describe("the international license", () => {
  it("comes with the first League", () => {
    expect(canFlyAbroad(buildTestSave("ligue"))).toBe(false);
    expect(canFlyAbroad(buildTestSave("kanto-fini"))).toBe(true);
    expect(canFlyAbroad(buildTestSave("hoenn-fini"))).toBe(true);
  });

  it("lands in a town visited in a region left behind, with that region's own license", () => {
    const save = buildTestSave("kanto-fini");
    save.visited = ["pallet-town"];
    travelToRegion(save, Johto);

    expect(canLandIn(save, Kanto, "pallet-town")).toBe(true);
    expect(canLandIn(save, Kanto, "saffron-city")).toBe(false);
    expect(canLandIn(save, Johto, "new-bark-town")).toBe(false);
  });
});
