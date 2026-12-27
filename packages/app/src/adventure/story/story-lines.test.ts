import { KANTO_TRAINERS } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as store from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { ALOLA_EN, ALOLA_ES, ALOLA_FR } from "./alola-text";
import { GALAR_EN, GALAR_ES, GALAR_FR } from "./galar-text";
import { KALOS_FR } from "./kalos-text";
import { PALDEA_EN, PALDEA_ES, PALDEA_FR } from "./paldea-text";
import { ALL_REGIONS } from "./regions";
import { leaderSpeech, narrationLine, obtainedLine, rivalLine, spokenLine } from "./story-lines";
import { rivalAt } from "./storyline";
import { UNOVA_EN, UNOVA_ES, UNOVA_FR } from "./unova-text";

describe("story lines", () => {
  beforeEach(() => {
    vi.spyOn(store, "requireAdventure").mockReturnValue(buildTestSave("kanto-fini"));
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names the player in every kind of line, without being asked", () => {
    const save = buildTestSave("kanto-fini");
    const rival = rivalAt(save, "route-22-1");
    if (rival === null) {
      throw new Error("missing rival");
    }
    const lines = [
      spokenLine({ text: "starter.choose" }),
      narrationLine("starter.choose"),
      obtainedLine("starter.choose"),
      rivalLine(save, rival, "starter.choose"),
    ];

    for (const { text } of lines) {
      expect(text).toContain("Red");
      expect(text).not.toMatch(/\{\w+\}/);
    }
  });

  it("lets a Gym Leader speak under its own name", () => {
    const brock = KANTO_TRAINERS.find(({ id }) => id === "leader-brock");

    expect(brock && leaderSpeech(brock, "intro")).toMatchObject({ name: brock?.name });
  });

  it("confirms the starter without asking: the choice is made, no answer is possible", () => {
    const said = ALL_REGIONS.map((region) => spokenLine(region.story.intro.confirm).text);

    expect(said.filter((text) => text.endsWith("?"))).toEqual([]);
  });

  it("keeps Akala out of what Dexio says after a battle: he fights again on Poni", () => {
    for (const texts of [ALOLA_FR, ALOLA_EN, ALOLA_ES]) {
      expect(texts["alola.dexio.lost"]).not.toContain("Akala");
    }
  });

  it("lets Hop lose without counting: the player may have lost every battle before", () => {
    for (const texts of [GALAR_FR, GALAR_EN, GALAR_ES]) {
      expect(texts["galar.hop.won"]).not.toMatch(/encore|again|vuelto/i);
    }
  });

  it("lets Nemona wait without counting badges: she may be met with more, or after the League", () => {
    for (const texts of [PALDEA_FR, PALDEA_EN, PALDEA_ES]) {
      const said = [
        texts["paldea.nemona.thirdBadge"],
        texts["paldea.nemona.fifthBadge"],
        texts["paldea.nemona.seventhBadge"],
      ];
      expect(said.join(" ")).not.toMatch(
        /trois|cinq|qu'un badge|three|five|one more|\btres\b|cinco|solo te falta/i,
      );
    }
  });

  it("does not send to the Striaton Gym a player who already won there", () => {
    for (const texts of [UNOVA_FR, UNOVA_EN, UNOVA_ES]) {
      expect(texts["unova.gift.monkey.text"]).not.toMatch(/tu vas défier|are you taking|vas a/i);
    }
  });

  it("calls Frost Cavern by its official French name", () => {
    expect(KALOS_FR["leader.kalos-mable-lysandre-labs.intro"]).toContain("Caverne Gelée");
  });
});
