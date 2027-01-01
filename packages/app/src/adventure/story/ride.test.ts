import { AdventureRegionId, BICYCLE, KantoFlag, PaldeaFlag } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureSave, migrateSave, newAdventureSave } from "../campaign/adventure-save";
import { requireAdventure, setFlag, startAdventure } from "../campaign/adventure-store";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave } from "../campaign/test-saves";
import { arriveAt } from "./journey";
import { movesBy, rideActionLabel, rideOf, ridesBetween, settleVisited, toggleRide } from "./ride";
import { receiveGain } from "./story-gain";
import { visitsAt } from "./storyline";

const reopened = (save: AdventureSave) => migrateSave(JSON.parse(JSON.stringify(save)));

beforeEach(() => vi.stubGlobal("localStorage", createLocalStorageStub().storage));
afterEach(() => vi.unstubAllGlobals());

describe("getting the bicycle", () => {
  it("takes the Fan Club's voucher to Cerulean's shop, and only once", () => {
    const save = buildTestSave("carmin");
    const offered = (nodeId: string) => visitsAt(save, nodeId).map(({ id }) => id);

    expect(rideOf(save)).toBeNull();
    expect(offered("cerulean-city")).not.toContain("kanto-bicycle");
    expect(offered("vermilion-city")).toContain("fan-club");
    setFlag(save, KantoFlag.BikeVoucher);
    const shop = visitsAt(save, "cerulean-city").find(({ id }) => id === "kanto-bicycle");
    receiveGain(save, shop?.gives ?? {});

    expect(rideOf(save)).toBe("bicycle");
    expect([...offered("cerulean-city"), ...offered("vermilion-city")]).toEqual([]);
  });

  it.each([
    "celadopole",
    "johto-mortimer",
    "hoenn-adriane",
    "sinnoh-kimera",
    "unova-bardane",
    "kalos-cornelia",
    "galar-kabu",
  ] as const)("comes with an older game past the bike shop: %s", (name) => {
    const { visited: _, ...older } = buildTestSave(name);
    const keyItems = older.keyItems.filter((item) => item !== BICYCLE);

    expect(rideOf(reopened({ ...older, keyItems }))).toBe("bicycle");
  });

  it("is not handed out on reopening a game that walked past the shop since", () => {
    const save = { ...newAdventureSave("Red"), badges: ["plain-badge"] };

    expect(rideOf(reopened(save))).toBeNull();
  });

  it("serves in the regions that follow, where only the first town is known", () => {
    const save = buildTestSave("kanto-fini");
    travelToRegion(save, AdventureRegionId.Johto);

    expect(rideOf(save)).toBe("bicycle");
    expect(visitsAt(save, "goldenrod-city")).toEqual([]);
    expect(save.visited).toEqual(["new-bark-town"]);
  });

  it("gives way to the mount of a region that lends one", () => {
    const save = { ...newAdventureSave("Red", AdventureRegionId.Paldea), keyItems: [BICYCLE] };
    expect(rideOf(save)).toBe("bicycle");

    setFlag(save, PaldeaFlag.TreasureHunt);
    expect(rideOf(save)).toBe("koraidon");
    expect(rideOf({ ...save, region: AdventureRegionId.Kanto })).toBe("bicycle");
  });

  it("is a mount in a region without bicycles", () => {
    const save = newAdventureSave("Red", AdventureRegionId.Paldea);
    expect(rideActionLabel(save)).toBeNull();

    setFlag(save, PaldeaFlag.TreasureHunt);
    expect(rideActionLabel(save)).toBe("ride.mount.on");
  });
});

describe("how Red moves", () => {
  it("shows the feet, then the bicycle or the mount he is on", () => {
    const bicycle = { ...newAdventureSave("Red"), keyItems: [BICYCLE] };
    const paldea = newAdventureSave("Red", AdventureRegionId.Paldea);
    setFlag(paldea, PaldeaFlag.TreasureHunt);

    expect(movesBy(bicycle)).toBe("foot");
    expect(movesBy({ ...bicycle, riding: true })).toBe("bicycle");
    expect(movesBy({ ...paldea, riding: true })).toBe("koraidon");
  });
});

describe("riding", () => {
  it("starts and stops at will, on the paths already walked", () => {
    startAdventure({ ...newAdventureSave("Red"), keyItems: [BICYCLE] });
    arriveAt("route-1-1", null, false);
    const rides = (from: string, to: string) => ridesBetween(requireAdventure(), from, to);

    expect(rides("pallet-town", "route-1-1")).toBe(false);
    expect(toggleRide(requireAdventure())).toBe(true);
    expect(rides("pallet-town", "route-1-1")).toBe(true);
    expect(rides("route-1-1", "route-1-2")).toBe(false);
    toggleRide(requireAdventure());
    expect(rides("pallet-town", "route-1-1")).toBe(false);
  });

  it("does nothing without a bicycle", () => {
    startAdventure(newAdventureSave("Red"));

    expect(toggleRide(requireAdventure())).toBe(false);
    expect(requireAdventure().riding).toBeUndefined();
  });

  it("counts the open part of the map as walked in an older game, once", () => {
    startAdventure(buildTestSave("celadopole"));
    settleVisited(["pallet-town", "cinnabar-island"], new Set(["cinnabar-island"]));
    settleVisited(["mt-moon"], new Set());

    expect(requireAdventure().visited).toEqual(["pallet-town"]);
  });
});
