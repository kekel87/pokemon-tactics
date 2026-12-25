import { KANTO_TRAINERS } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as store from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { leaderSpeech, narrationLine, obtainedLine, rivalLine, spokenLine } from "./story-lines";
import { rivalAt } from "./storyline";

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
});
