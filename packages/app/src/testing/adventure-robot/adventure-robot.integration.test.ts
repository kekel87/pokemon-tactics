import { BattleEngine, BattleEventType, createPrng } from "@pokemon-tactic/core";
import { AdventureRegionId, KANTO_REGION, loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, expect, it, vi } from "vitest";
import { requireAdventure } from "../../adventure/campaign/adventure-store";
import { buildTestSave } from "../../adventure/campaign/test-saves";
import { AdventureDirector } from "../../adventure/story/adventure-director";
import { story } from "../../adventure/story/story-text";
import { createLocalStorageStub } from "../local-storage-stub";
import { AdventureRobot, type RobotOptions } from "./adventure-robot";
import { formatRun, type RunReport } from "./robot-report";
import { fetchPublicFile } from "./run-adventure-robot";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let lastRun: RunReport | null = null;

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
  lastRun = await robot.play();
  return formatRun(lastRun);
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

it("brings the new starter into the old team", async () => {
  const report = await play({
    region: AdventureRegionId.Johto,
    starter: "totodile",
    save: buildTestSave("kanto-fini"),
    withStarter: true,
    maxBattles: 0,
  });

  expect(report).toMatch(/Équipe : .*, Kaiminus 5/);
});

it("writes down each battle for the balance measures, and gives no healing when told so", async () => {
  await play({ maxBattles: 3, noPotions: true });
  const [first, ...others] = lastRun?.fights ?? [];

  expect(first).toMatchObject({ kind: "trainer", badges: 0, foeLevels: [5], teamLevels: [5] });
  expect(others.length).toBe(2);
  expect(others.every(({ potions }) => potions === 0)).toBe(true);
});

it("goes on with a game of the same region without travelling", async () => {
  await play({ save: buildTestSave("kanto-fini"), maxBattles: 0 });

  expect(lastRun?.stop ?? "").not.toContain("voyage");
  expect(requireAdventure().region).toBe(AdventureRegionId.Kanto);
});

it("takes the long way to a town rather than cross a trainer with a hurt team", async () => {
  const save = buildTestSave("kanto-fini");
  // Azuria est à deux étapes, derrière les dresseurs de la Route 9 ; Lavanville est loin, mais libre.
  const guards = KANTO_REGION.trainers.filter(({ nodeId }) => nodeId === "route-9-1");
  save.defeatedTrainers = save.defeatedTrainers.filter((id) => guards.every((it) => it.id !== id));
  save.position = "route-9-2";
  for (const pokemon of save.team) {
    pokemon.currentHp = 1;
  }
  await play({ save, maxBattles: 0 });

  expect(guards.length).toBeGreaterThan(0);
  expect(requireAdventure().lastCenter).toBe("lavender-town");
});
