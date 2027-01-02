import { StatName } from "@pokemon-tactic/core";
import { capturedFlag, type Legend, legendFlag } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  type AdventureEncounter,
  applyAdventureOutcome,
  beginEncounter,
} from "../campaign/adventure-combat";
import { type AdventureSave, syncPokedex } from "../campaign/adventure-save";
import { requireAdventure, startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { legendChallenge } from "./rematches";
import { legendsAt } from "./storyline";

const CAVE = "cerulean-cave";

function mewtwoAt(save: AdventureSave): Legend {
  const [legend] = legendsAt(save, CAVE);
  if (legend === undefined) {
    throw new Error("no legend");
  }
  return legend;
}

/** Le combat commence, comme à l'écran : la sauvegarde en cours et la rencontre. */
function meetMewtwo() {
  const { level, challenge } = legendChallenge(requireAdventure(), mewtwoAt(requireAdventure()));
  const encounter: AdventureEncounter = {
    kind: "wild",
    nodeId: CAVE,
    foes: [{ species: "mewtwo", level }],
    onceFlag: legendFlag("mewtwo"),
    legend: challenge,
  };
  beginEncounter(encounter);
  return { save: requireAdventure(), encounter, reward: challenge.reward ?? 0 };
}

describe("legendary Pokemon", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    startAdventure(buildTestSave("apres-ligue"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["knocked out", { won: true }],
    ["fled from", { won: false, fled: true }],
    ["lost against", { won: false }],
  ])("waits in the same place once %s", (_, result) => {
    const { save, encounter } = meetMewtwo();
    applyAdventureOutcome(save, adventureOutcome(encounter, result, save));
    syncPokedex(save);

    expect(mewtwoAt(save).species).toBe("mewtwo");
  });

  it("leaves for good once captured, without paying", () => {
    const { save, encounter } = meetMewtwo();
    const { money } = save;
    const captured = {
      species: "mewtwo",
      level: 70,
      currentHp: 50,
      moveIds: ["psychic"],
      nature: save.team[0]?.nature ?? "hardy",
      gender: "genderless",
    } as const;
    applyAdventureOutcome(
      save,
      adventureOutcome(
        encounter,
        { won: true, captured: [{ ...captured, moveIds: ["psychic"] }] },
        save,
      ),
    );
    syncPokedex(save);

    expect(save.flags).toContain(capturedFlag(legendFlag("mewtwo")));
    expect(legendsAt(save, CAVE)).toEqual([]);
    expect(save.money).toBe(money);
  });

  it("tells a bird of Galar from the one of Kanto", () => {
    const save = buildTestSave("galar-maitre");
    const waits = () => legendsAt(save, "galar-route-10-3").map(({ species }) => species);
    save.flags.push(legendFlag("articuno-galar"));
    save.caught = ["articuno"];

    expect(waits()).toEqual(["articuno-galar"]);

    save.caught.push("articuno-galar");

    expect(waits()).toEqual([]);
  });

  it("keeps the Mewtwo of Kalos for whoever caught the one of Kanto, until captured there too", () => {
    const save = buildTestSave("europe-finie");
    const waits = () => legendsAt(save, "unknown-dungeon").map(({ species }) => species);
    save.flags.push(legendFlag("mewtwo"), capturedFlag(legendFlag("mewtwo")));
    save.caught = ["mewtwo"];
    const here = legendFlag("kalos-mewtwo");

    expect(waits()).toEqual(["mewtwo"]);
    save.flags.push(here);
    expect(waits()).toEqual(["mewtwo"]);
    save.flags.push(capturedFlag(here));
    expect(waits()).toEqual([]);
  });

  it("keeps the Mewtwo of Kanto, met but not caught, for whoever caught the one of Kalos", () => {
    const { save, encounter } = meetMewtwo();
    save.flags.push(capturedFlag(legendFlag("kalos-mewtwo")));
    save.caught.push("mewtwo");
    applyAdventureOutcome(save, adventureOutcome(encounter, { won: true }, save));

    expect(mewtwoAt(save).species).toBe("mewtwo");

    save.flags.push(capturedFlag(legendFlag("mewtwo")));

    expect(legendsAt(save, CAVE)).toEqual([]);
  });

  it("pays the first win only", () => {
    const { save, encounter, reward } = meetMewtwo();
    const { money } = save;
    const win = () => applyAdventureOutcome(save, adventureOutcome(encounter, {}, save));

    expect(win()).toContainEqual({ kind: "money", amount: reward });
    expect(win()).not.toContainEqual(expect.objectContaining({ kind: "money" }));
    expect(reward).toBeGreaterThan(0);
    expect(save.money).toBe(money + reward);
  });

  it("stands above the League once beaten, with an aura; never under its own level", () => {
    const save = buildTestSave("kanto-fini");
    const zapdos: Legend = { species: "zapdos", level: 50, nodeId: "power-plant" };
    const { level, challenge } = legendChallenge(save, zapdos);
    expect(level).toBe(68);
    expect(challenge.boosts).toEqual({
      [StatName.Defense]: 1,
      [StatName.SpDefense]: 1,
      [StatName.Speed]: 1,
    });
    expect(legendChallenge(save, { ...zapdos, level: 75 }).level).toBe(75);

    save.flags = [];
    expect(legendChallenge(save, zapdos).level).toBe(50);
  });

  it("changes nothing for those the story needs", () => {
    const save = buildTestSave("kanto-fini");
    const gyarados: Legend = {
      species: "gyarados",
      level: 30,
      nodeId: "lake-of-rage",
      plain: true,
    };
    expect(legendChallenge(save, gyarados)).toEqual({ level: 30, challenge: {} });
  });
});
