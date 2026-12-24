import { BattleEngine, BattleEventType, createPrng } from "@pokemon-tactic/core";
import { AdventureRegionId, loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, expect, it, vi } from "vitest";
import { buildTestSave } from "../../adventure/campaign/test-saves";
import { AdventureDirector } from "../../adventure/story/adventure-director";
import { story } from "../../adventure/story/story-text";
import { createLocalStorageStub } from "../local-storage-stub";
import { AdventureRobot, type RobotOptions } from "./adventure-robot";
import { formatRun } from "./robot-report";
import { fetchPublicFile } from "./run-adventure-robot";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function play(options: Partial<RobotOptions> = {}, random = createPrng(1)): Promise<string> {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  vi.stubGlobal("fetch", fetchPublicFile);
  vi.spyOn(Math, "random").mockImplementation(random);
  const robot = new AdventureRobot(await loadKantoWorldMap(), {
    region: AdventureRegionId.Kanto,
    starter: "squirtle",
    seed: 1,
    maxBattles: 1,
    log: () => undefined,
    ...options,
  });
  return formatRun(await robot.play());
}

it("plays the first battle and the parcel errand, the same way for the same seed", async () => {
  const report = await play();

  expect(report).toContain("Arrêt : limite de 1 combats atteinte");
  expect(report).toContain("Badge Roche");
  expect(report).toContain("Constats : aucun");
  expect(await play()).toBe(report);
});

it("stops the run and reports the error when a scene throws", async () => {
  const report = await play({}, () => {
    throw new Error("broken scene");
  });

  expect(report).toContain("Arrêt : erreur : Error: broken scene");
});

it("stops when training never leads to a battle", async () => {
  const actionsAt = AdventureDirector.prototype.actionsAt;
  vi.spyOn(AdventureDirector.prototype, "actionsAt").mockImplementation(function (
    this: AdventureDirector,
    ...args
  ) {
    return actionsAt
      .apply(this, args)
      .map((action) =>
        action.label === story("menu.search") ? { ...action, run: () => undefined } : action,
      );
  });

  // Cette partie perd son premier combat, donc s'entraîne aussitôt.
  const report = await play({ starter: "bulbasaur", seed: 2, maxBattles: 20 }, createPrng(2));

  expect(report).toContain("n'avance plus");
});

it("reports a battle that never announces its end", async () => {
  const on = BattleEngine.prototype.on;
  vi.spyOn(BattleEngine.prototype, "on").mockImplementation(function (
    this: BattleEngine,
    type,
    handler,
  ) {
    if (type !== BattleEventType.BattleEnded) {
      on.call(this, type, handler);
    }
  });

  expect(await play()).toContain("combat fini sans BattleEnded");
});

it("leaves a finished region for the other one, with the new starter alone", async () => {
  const report = await play({
    region: AdventureRegionId.Johto,
    starter: "totodile",
    save: buildTestSave("kanto-fini"),
    freshTeam: true,
    maxBattles: 0,
  });

  expect(report).toContain("Arrêt : limite de 0 combats atteinte");
  expect(report).toContain("Équipe : Kaiminus 5");
  expect(report).toContain("Constats : aucun");
});
