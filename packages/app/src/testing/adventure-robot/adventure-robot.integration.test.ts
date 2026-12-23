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

async function playFirstBattles(seed: number): Promise<string> {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  vi.stubGlobal("fetch", fetchPublicFile);
  vi.spyOn(Math, "random").mockImplementation(createPrng(seed));
  const robot = new AdventureRobot(await loadKantoWorldMap(), {
    starter: "squirtle",
    seed,
    maxBattles: 4,
    log: () => undefined,
  });
  return formatRun(await robot.play());
}

it("plays the parcel errand and the first battles, the same way for the same seed", async () => {
  const report = await playFirstBattles(1);

  expect(report).toContain("Arrêt : limite de 4 combats atteinte");
  expect(report).toContain("Badge Roche");
  expect(report).toContain("Constats : aucun");
  expect(await playFirstBattles(1)).toBe(report);
});
