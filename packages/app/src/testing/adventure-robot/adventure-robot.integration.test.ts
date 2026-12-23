import { createPrng } from "@pokemon-tactic/core";
import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../local-storage-stub";
import { AdventureRobot } from "./adventure-robot";
import { formatRun } from "./robot-report";
import { fetchPublicFile } from "./run-adventure-robot";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function playFirstBattle(seed: number): Promise<string> {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  vi.stubGlobal("fetch", fetchPublicFile);
  vi.spyOn(Math, "random").mockImplementation(createPrng(seed));
  const robot = new AdventureRobot(await loadKantoWorldMap(), {
    starter: "squirtle",
    seed,
    maxBattles: 1,
    log: () => undefined,
  });
  return formatRun(await robot.play());
}

it("plays the first battle and the parcel errand, the same way for the same seed", async () => {
  const report = await playFirstBattle(1);

  expect(report).toContain("Arrêt : limite de 1 combats atteinte");
  expect(report).toContain("Badge Roche");
  expect(report).toContain("Constats : aucun");
  expect(await playFirstBattle(1)).toBe(report);
});
