import { AdventureItemId } from "@pokemon-tactic/core";
import { AdventureRegionId, HOENN_REGION, JohtoFlag } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { regionBadgeCount } from "../story/regions";
import { receiveGain } from "../story/story-gain";
import { visitLines } from "../story/story-lines";
import { story } from "../story/story-text";
import {
  Flag,
  KeyItem,
  rivalAt,
  siteCleared,
  siteLock,
  sitesAt,
  starterFlag,
  starterOf,
} from "../story/storyline";
import { wildSightings } from "../story/wild-sightings";
import { type AdventureSave, createOwnedPokemon, maxHpOf, migrateSave } from "./adventure-save";
import { setFlag } from "./adventure-store";
import { departuresAt, travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const { Alola, Galar, Hoenn, Johto, Kalos, Kanto, Paldea, Sinnoh, Unova } = AdventureRegionId;

/** Kanto fini, puis Johto commencé avec Héricendre. */
function inJohto() {
  const save = buildTestSave("kanto-fini", "squirtle");
  travelToRegion(save, Johto);
  setFlag(save, starterFlag("cyndaquil"));
  setFlag(save, JohtoFlag.IntroDone);
  return save;
}

describe("departuresAt", () => {
  it("opens the other regions from the first town and the League once it is won, not before", () => {
    const save = buildTestSave("kanto-fini");
    const others = [Johto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar, Paldea];

    expect(departuresAt(save, "indigo-plateau")).toEqual(others);
    expect(departuresAt(save, "pallet-town")).toEqual(others);
    expect(departuresAt(save, "cerulean-city")).toEqual([]);
    save.flags = save.flags.filter((flag) => flag !== Flag.HallOfFame);
    expect(departuresAt(save, "indigo-plateau")).toEqual([]);
  });

  it("opens the other regions from Johto's Indigo Plateau too", () => {
    expect(departuresAt(buildTestSave("johto-lugia"), "indigo-plateau")).toEqual([
      Kanto,
      Hoenn,
      Sinnoh,
      Unova,
      Kalos,
      Alola,
      Galar,
      Paldea,
    ]);
  });

  it("opens the other regions from Ever Grande City, once the League of Hoenn is won", () => {
    expect(departuresAt(buildTestSave("hoenn-fini"), "ever-grande-city")).toEqual([
      Kanto,
      Johto,
      Sinnoh,
      Unova,
      Kalos,
      Alola,
      Galar,
      Paldea,
    ]);
    expect(departuresAt(buildTestSave("hoenn-ligue"), "ever-grande-city")).toEqual([]);
  });

  it("lets a region begun be left for any other, without winning its League", () => {
    const save = inJohto();
    const others = [Kanto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar, Paldea];

    expect(departuresAt(save, "new-bark-town")).toEqual(others);
    expect(departuresAt(save, "indigo-plateau")).toEqual(others);
    expect(departuresAt(buildTestSave("johto-depart"), "new-bark-town")).toEqual([]);
  });
});

describe("travelToRegion", () => {
  it("keeps the team, box, bag, money, Pokédex and badges, and starts at the first town", () => {
    const save = buildTestSave("kanto-fini");
    save.box.push(createOwnedPokemon(save, "abra", 20));
    save.seen.push("mew");
    const { team, box, bag, money, badges, seen, caught } = structuredClone(save);

    travelToRegion(save, Johto);

    expect(save).toMatchObject({ team, box, bag, money, badges, seen, caught });
    expect(save.bag[AdventureItemId.HyperPotion]).toBe(8);
    expect(save).toMatchObject({
      region: Johto,
      position: "new-bark-town",
      lastCenter: "new-bark-town",
    });
    expect(regionBadgeCount(save)).toBe(0);
    expect(starterOf(save)).toBeNull();
  });

  it("leaves the Pokémon Tower to climb when the Poké Flute comes from Kalos", () => {
    const save = buildTestSave("kalos-maitre");
    expect(save.keyItems).toContain(KeyItem.PokeFlute);
    travelToRegion(save, Kanto);

    expect(sitesAt(save, "pokemon-tower").map((site) => siteCleared(save, site))).toEqual([false]);
    expect(sitesAt(save, "saffron-city").map((site) => siteLock(save, site))).toEqual([
      "lock.silph",
    ]);
  });

  it("lets Prof. Birch keep the Pokédex of another region, and give one to a beginner", () => {
    const visit = HOENN_REGION.story.visits.find(({ id }) => id === "hoenn-pokedex");
    const said = (save: AdventureSave) => visitLines(save, visit?.before).map(({ text }) => text);
    const arrived = buildTestSave("kanto-fini");
    travelToRegion(arrived, Hoenn);

    expect(said(arrived)).toEqual([story("hoenn.birch.pokedexOwned", { name: "Red" })]);
    expect(said(buildTestSave("hoenn-depart"))).toEqual([
      story("hoenn.birch.pokedex", { name: "Red" }),
      story("pokedex.got"),
    ]);
    receiveGain(arrived, visit?.gives ?? {});
    expect(arrived.keyItems.filter((item) => item === KeyItem.Pokedex)).toHaveLength(1);
  });

  it("heals the team on the way", () => {
    const save = buildTestSave("kanto-fini");
    for (const pokemon of save.team) {
      pokemon.currentHp = 0;
    }

    travelToRegion(save, Johto);

    expect(save.team.every((pokemon) => pokemon.currentHp === maxHpOf(pokemon))).toBe(true);
  });

  it("finds each region again as it was left: place, badges, rival and wild Pokémon", () => {
    const save = buildTestSave("kanto-fini", "squirtle");
    save.position = "route-22-1";
    save.lastCenter = "viridian-city";
    save.wilds = { wins: 12, gone: { "route-1": 2 }, crossings: 40 };
    const kanto = structuredClone(save);
    const sighted = wildSightings(save);

    travelToRegion(save, Johto);
    expect(save.wilds).toEqual({ wins: 0, gone: {} });
    setFlag(save, starterFlag("cyndaquil"));
    save.badges.push("zephyr-badge");
    save.position = "violet-city";
    save.lastCenter = "violet-city";
    save.wilds = { wins: 3, gone: {} };
    const johtoRival = rivalAt(save, "azalea-town")?.id;

    travelToRegion(save, Kanto);
    expect(save).toMatchObject({
      region: Kanto,
      position: "route-22-1",
      lastCenter: "viridian-city",
      wilds: kanto.wilds,
    });
    // Les badges gagnés ailleurs ont pu les faire évoluer.
    expect(wildSightings(save).map(({ node }) => node)).toEqual(sighted.map(({ node }) => node));
    expect(regionBadgeCount(save)).toBe(8);
    expect(starterOf(save)).toBe("squirtle");
    expect(rivalAt(save, "cerulean-city")?.id).toBe(rivalAt(kanto, "cerulean-city")?.id);

    travelToRegion(save, Johto);
    expect(save).toMatchObject({ position: "violet-city", lastCenter: "violet-city" });
    expect(save.wilds).toEqual({ wins: 3, gone: {} });
    expect(regionBadgeCount(save)).toBe(1);
    expect(starterOf(save)).toBe("cyndaquil");
    expect(rivalAt(save, "azalea-town")?.id).toBe(johtoRival);
  });
});

describe("the save of a player who travelled", () => {
  it("comes back from an export as it was written", () => {
    const save = inJohto();

    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it("refuses a left region that does not exist or has no place", () => {
    expect(() => migrateSave({ ...inJohto(), leftRegions: { hisui: {} } })).toThrow("hisui");
    expect(() => migrateSave({ ...inJohto(), leftRegions: { kanto: {} } })).toThrow("position");
  });

  it("opens a finished save of the old format as it was, ready to leave", () => {
    const { region: _region, ...old } = buildTestSave("kanto-fini");

    const opened = migrateSave(JSON.parse(JSON.stringify(old)));

    expect(opened).toEqual({ ...old, region: Kanto });
    expect(departuresAt(opened, "indigo-plateau")).toEqual([
      Johto,
      Hoenn,
      Sinnoh,
      Unova,
      Kalos,
      Alola,
      Galar,
      Paldea,
    ]);
  });

  it("keeps three regions apart: each one is found as it was left", () => {
    const save = inJohto();
    const kantoBadges = [...save.badges].length;
    travelToRegion(save, Hoenn);

    expect(save.position).toBe("littleroot-town");
    expect(departuresAt(save, "littleroot-town")).toContain(Johto);
    expect(migrateSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    travelToRegion(save, Johto);
    expect(save.position).toBe("new-bark-town");
    travelToRegion(save, Kanto);
    expect(save.position).toBe("indigo-plateau");
    expect(save.badges).toHaveLength(kantoBadges);
  });
});
