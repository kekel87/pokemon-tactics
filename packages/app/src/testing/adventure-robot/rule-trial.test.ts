import { TownSize, WorldMapNodeKind } from "@pokemon-tactic/core";
import { AdventureRegionId, KANTO_REGION } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureEncounter,
  buildAdventureCombat,
} from "../../adventure/campaign/adventure-combat";
import { type AdventureSave, maxHpOf } from "../../adventure/campaign/adventure-save";
import { travelToRegion } from "../../adventure/campaign/region-travel";
import { buildTestSave } from "../../adventure/campaign/test-saves";
import { FOE_TRIALS, OBEDIENCE_TRIALS, restoreHp, trialLevel, underTrial } from "./rule-trial";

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
          const trial = { obedience, foes, risenStarter: false };
          expect(trialLevel(trial, save, 12)).toBe(12);
          expect(underTrial(trial, save, setup)).toBe(setup);
        }
      }
    }
  });

  it("raises the foes of a second region, grown to their new level", () => {
    const save = inJohto();
    const setup = underTrial(
      { obedience: "kept", foes: "squeezed", risenStarter: false },
      save,
      combat(save),
    );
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
    const trial = { obedience: "synced", foes: "canon", risenStarter: false } as const;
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
    expect(restoreHp(trial, save, setup, outcome).playerHp[first.uid]).toBe(maxHpOf(first));
  });
});
