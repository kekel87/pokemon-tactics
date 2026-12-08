import { describe, expect, it } from "vitest";
import { arrivalEvent, lockBetween, nextGymOpponent, rivalAt } from "../story/storyline";
import { migrateSave } from "./adventure-save";
import { buildTestSave, TEST_SAVE_NAMES } from "./test-saves";

const never = () => 0.99;

describe("test saves", () => {
  it.each(TEST_SAVE_NAMES)("%s passes the import check unchanged", (name) => {
    const save = buildTestSave(name);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it("after the lab: the parcel waits in Viridian, the north exit is closed", () => {
    const save = buildTestSave("apres-labo");
    expect(save.defeatedTrainers).toEqual([rivalAt(save, "pallet-town")?.id]);
    expect(arrivalEvent(save, "viridian-city", null, never)).toEqual({ kind: "parcel" });
    expect(lockBetween(save, "viridian-city", "route-2-1")).toBe("lock.north");
  });

  it("parcel delivered: Viridian's north exit is open, five Poké Balls in the bag", () => {
    const save = buildTestSave("colis-livre");
    expect(lockBetween(save, "viridian-city", "route-2-1")).toBeNull();
    expect(save.bag["poke-ball"]).toBe(5);
  });

  it("Pewter: the gym is untouched, route 3 still needs the badge", () => {
    const save = buildTestSave("argenta");
    expect(nextGymOpponent(save, "pewter-city")?.kind).toBe("route");
    expect(lockBetween(save, "pewter-city", "route-3-1")).toBe("lock.badge");
  });

  it("before Cerulean: badge won, starter evolved, Blue waits in town", () => {
    const save = buildTestSave("azuria");
    expect(save.badges).toEqual(["boulder-badge"]);
    expect(save.team[0]?.species).toBe("charmeleon");
    expect(arrivalEvent(save, "cerulean-city", null, never)?.kind).toBe("rival");
  });

  it("builds the same save twice", () => {
    expect(buildTestSave("azuria", "squirtle")).toEqual(buildTestSave("azuria", "squirtle"));
  });
});
