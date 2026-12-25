import { WorldMapGraph } from "@pokemon-tactic/core";
import { AdventureRegionId, loadJohtoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { type AdventureEncounter, buildAdventureCombat } from "./adventure-combat";
import { createOwnedPokemon, migrateSave, receivePokemon } from "./adventure-save";
import { mayDisobey, missingObedience, obedienceCap } from "./obedience";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const { Hoenn, Johto, Kanto, Sinnoh } = AdventureRegionId;

function kantoTeamInJohto() {
  const save = buildTestSave("kanto-fini");
  travelToRegion(save, Johto);
  return save;
}

describe("obedience", () => {
  it("never concerns a Pokémon of the region, whatever its level", () => {
    const save = buildTestSave("johto-depart");
    const strong = createOwnedPokemon(save, "typhlosion", 100);

    expect(mayDisobey(save, strong)).toBe(false);
    expect(missingObedience(save, strong)).toBeNull();
  });

  it("raises the cap with the badges of the region being played", () => {
    const save = kantoTeamInJohto();
    const caps = ["zephyr", "hive", "plain", "fog", "storm", "mineral", "glacier", "rising"].map(
      (badge) => {
        save.badges.push(`${badge}-badge`);
        return obedienceCap(save);
      },
    );

    expect(obedienceCap(kantoTeamInJohto())).toBe(10);
    expect(caps).toEqual([20, 30, 30, 50, 50, 70, 70, 100]);
    travelToRegion(save, Kanto);
    expect(obedienceCap(save)).toBe(100);
  });

  it.each([
    [Hoenn, ["stone", "knuckle", "dynamo", "heat", "balance", "feather", "mind", "rain"]],
    [Sinnoh, ["coal", "forest", "relic", "cobble", "fen", "mine", "icicle", "beacon"]],
  ] as const)("raises the cap every other badge in %s", (region, badges) => {
    const save = kantoTeamInJohto();
    travelToRegion(save, region);
    const caps = badges.map((badge) => {
      save.badges.push(`${badge}-badge`);
      return obedienceCap(save);
    });

    expect(caps).toEqual([10, 30, 30, 50, 50, 70, 70, 100]);
  });

  it("names the badge that would make it obey", () => {
    const save = kantoTeamInJohto();
    const badgeFor = (level: number) => {
      const pokemon = { ...createOwnedPokemon(save, "pidgeot", level), origin: Kanto };
      const missing = missingObedience(save, pokemon);
      return missing !== null && "badge" in missing ? missing.badge : null;
    };

    expect([10, 11, 25, 50, 60, 71].map(badgeFor)).toEqual([
      null,
      "zephyr-badge",
      "hive-badge",
      "fog-badge",
      "mineral-badge",
      "rising-badge",
    ]);
  });

  it("gives every Pokémon of a save without origin the region it was played in", () => {
    const save = buildTestSave("kanto-fini");
    const old = {
      ...save,
      team: save.team.map(({ origin: _origin, ...pokemon }) => pokemon),
    };

    expect(migrateSave(JSON.parse(JSON.stringify(old)))).toEqual(save);
  });

  it("reaches the battle for foreign Pokémon above the cap only", async () => {
    const node = new WorldMapGraph(await loadJohtoWorldMap()).node("route-29-1");
    const wild: AdventureEncounter = {
      kind: "wild",
      nodeId: "route-29-1",
      foes: [{ species: "sentret", level: 3 }],
    };
    const save = kantoTeamInJohto();
    const [strongest] = save.team;
    save.team = strongest === undefined ? [] : [strongest];
    receivePokemon(save, createOwnedPokemon(save, "cyndaquil", 5));

    const { setup } = buildAdventureCombat(save, wild, node);
    const local = buildAdventureCombat(buildTestSave("johto-depart"), wild, node).setup;

    const context = setup.adventure;
    const caps = context?.battle.obedienceCaps ?? {};
    expect(Object.entries(caps).map(([id, cap]) => [context?.playerUids[id], cap])).toEqual([
      [strongest?.uid, 10],
    ]);
    expect(local.adventure?.battle.obedienceCaps).toBeUndefined();
  });

  it("Alola raises the cap with each grand trial stamp, then with the League", () => {
    const save = buildTestSave("alola-ligue");
    const stamps = save.badges.splice(0);
    const caps = [obedienceCap(save)];
    for (const stamp of stamps) {
      save.badges.push(stamp);
      caps.push(obedienceCap(save));
    }
    save.flags.push("alola-hall-of-fame");
    caps.push(obedienceCap(save));

    expect(caps).toEqual([20, 35, 50, 65, 80, 100]);
  });
});
