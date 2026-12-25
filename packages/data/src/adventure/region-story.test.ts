import { describe, expect, it } from "vitest";
import { flagStep, onRoute, openQuestSteps, type QuestGoal } from "./region-story";

const steps = [
  flagStep("start", "town"),
  ...onRoute("gyms", flagStep("gym-1", "north")),
  ...onRoute("titans", flagStep("titan-1", "south"), flagStep("titan-2", "south")),
  ...onRoute("gyms", flagStep("gym-2", "east")),
  flagStep("end", "town"),
];

const openAfter = (...done: readonly string[]): string[] =>
  openQuestSteps(steps, (goal: QuestGoal) => goal.kind === "flag" && done.includes(goal.flag)).map(
    ({ goal }) => (goal.kind === "flag" ? goal.flag : ""),
  );

describe("openQuestSteps", () => {
  it("shows a single step while no route is open", () => {
    expect(openAfter()).toEqual(["start"]);
  });

  it("shows the next step of each open route", () => {
    expect(openAfter("start")).toEqual(["gym-1", "titan-1"]);
    expect(openAfter("start", "gym-1")).toEqual(["titan-1", "gym-2"]);
    expect(openAfter("start", "titan-1", "titan-2")).toEqual(["gym-1"]);
  });

  it("waits for every route before the step that follows them", () => {
    expect(openAfter("start", "titan-1", "titan-2", "gym-1")).toEqual(["gym-2"]);
    expect(openAfter("start", "titan-1", "titan-2", "gym-1", "gym-2")).toEqual(["end"]);
    expect(openAfter("start", "titan-1", "titan-2", "gym-1", "gym-2", "end")).toEqual([]);
  });
});
