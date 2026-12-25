import { TownSize, WorldMapNodeKind } from "@pokemon-tactic/core";
import { AdventureRegionId, JOHTO_REGION, KANTO_REGION } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureEncounter,
  buildAdventureCombat,
} from "../../adventure/campaign/adventure-combat";
import { type AdventureSave, maxHpOf } from "../../adventure/campaign/adventure-save";
import { travelToRegion } from "../../adventure/campaign/region-travel";
import { buildTestSave } from "../../adventure/campaign/test-saves";
import {
  FOE_TRIALS,
  NO_TRIAL,
  OBEDIENCE_TRIALS,
  trialLevel,
  trialOutcome,
  underTrial,
} from "./rule-trial";

const FALKNER: AdventureEncounter = {
  kind: "trainer",
  nodeId: "violet-city",
  trainerIds: ["leader-falkner"],
};
const NODE = {
  id: "violet-city",
  name: "Violet City",
  kind: WorldMapNodeKind.Town,
  size: TownSize.Town,
  x: 0,
  y: 0,
} as const;

function inJohto(): AdventureSave {
  const save = buildTestSave("kanto-fini");
  travelToRegion(save, AdventureRegionId.Johto);
  return save;
}

const combat = (save: AdventureSave) => buildAdventureCombat(save, FALKNER, NODE, () => 0.5).setup;

describe("rules under trial", () => {
  it("never touches a first region, whatever the number of badges", () => {
    const save = buildTestSave("kanto-fini");
    const badges = Object.values(KANTO_REGION.story.badgeOfLeader);
    const setup = combat(save);
    for (let count = 0; count <= badges.length; count++) {
      save.badges = badges.slice(0, count);
      for (const foes of FOE_TRIALS) {
        for (const obedience of OBEDIENCE_TRIALS) {
          const trial = { ...NO_TRIAL, obedience, foes };
          expect(trialLevel(trial, save, 12)).toBe(12);
          expect(underTrial(trial, save, setup)).toEqual(setup);
        }
      }
    }
  });

  it("raises the foes of a second region, grown to their new level", () => {
    const save = inJohto();
    const setup = underTrial({ ...NO_TRIAL, foes: "squeezed" }, save, combat(save));
    const foes = setup.teams[1]?.pokemonDefinitionIds ?? [];

    expect(foes.slice(0, 2)).toEqual(["pidgeot", "pidgeot"]);
    expect(setup.adventure?.levels["p2-m1-pidgeot"]).toBe(55);
    expect(setup.adventure?.levels["p2-m2-pidgeot"]).toBe(57);
    expect(setup.adventure?.moves["p2-m1-pidgeot"]).not.toHaveLength(0);
    expect(setup.adventure?.natures["p2-m1-pidgeot"]).toBeDefined();
  });

  it("brings a synced team down to the badge cap, and gives its health back in proportion", () => {
    const save = inJohto();
    const [first] = save.team;
    if (first === undefined) {
      throw new Error("empty team");
    }
    const trial = { ...NO_TRIAL, obedience: "synced" } as const;
    const setup = underTrial(trial, save, combat(save));
    const [id = ""] = Object.keys(setup.adventure?.playerUids ?? {});
    const synced = maxHpOf({ ...first, level: 10 });

    expect(setup.adventure?.levels[id]).toBe(10);
    expect(setup.adventure?.currentHp[id]).toBe(synced);
    expect(setup.adventure?.battle.obedienceCaps).toBeUndefined();

    const outcome = {
      encounter: FALKNER,
      won: true,
      fled: false,
      quit: false,
      playerHp: { [first.uid]: synced },
      defeated: [],
      captured: [],
      bag: {},
    };
    const setups = { played: setup, game: combat(save) };
    expect(trialOutcome(trial, save, setups, outcome).playerHp[first.uid]).toBe(maxHpOf(first));
  });

  it("holds a team from elsewhere just above the next Gym Leader, then above the League", () => {
    const save = inJohto();
    const trial = { ...NO_TRIAL, obedience: "leader" } as const;
    const levelOfFirst = () => {
      const { adventure } = underTrial(trial, save, combat(save));
      return adventure?.levels[Object.keys(adventure.playerUids)[0] ?? ""];
    };
    expect(levelOfFirst()).toBe(13 + 5);
    save.badges.push(...Object.values(JOHTO_REGION.story.badgeOfLeader));
    expect(levelOfFirst()).toBe(50 + 5);
  });

  it("can give raised foes the experience of their level in the game", () => {
    const save = inJohto();
    const trial = { ...NO_TRIAL, foes: "squeezed", experience: "canon" } as const;
    const game = combat(save);
    const outcome = {
      encounter: FALKNER,
      won: true,
      fled: false,
      quit: false,
      playerHp: {},
      defeated: [
        { species: "pidgeot", level: 57 },
        { species: "pidgeot", level: 55 },
      ],
      captured: [],
      bag: {},
    };
    const setups = { played: underTrial(trial, save, game), game };

    expect(trialOutcome(trial, save, setups, outcome).defeated).toEqual([
      { species: "pidgeotto", level: 13 },
      { species: "pidgey", level: 9 },
    ]);
  });
});
