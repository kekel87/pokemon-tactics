import { WorldMapGraph } from "@pokemon-tactic/core";
import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { expect, it } from "vitest";
import type { AdventureSave } from "../adventure/campaign/adventure-save";
import { buildTestSave } from "../adventure/campaign/test-saves";
import { regionOf } from "../adventure/story/regions";
import { moveWanderers } from "../adventure/story/wanderers";
import { chase, cleverPursuer, naivePursuer, type Pursuer } from "./legend-chase";

/** Dix poursuites de chaque sorte par partie ; les chiffres du plan 339 en ont joué 20. */
const GAMES = 4;
const LIMIT = 500;

const at = (steps: readonly number[], share: number): number =>
  [...steps].sort((a, b) => a - b)[Math.floor(share * (steps.length - 1))] ?? LIMIT;

it("lets Red corner the legend by thinking ahead, not by running after it", async () => {
  const graph = new WorldMapGraph(await loadKantoWorldMap());
  const towns = graph.map.nodes.filter(({ id, kind }) => kind === "town" && id !== "pallet-town");
  const naive: number[] = [];
  const clever: number[] = [];
  for (let game = 0; game < GAMES; game++) {
    /** Red part d'une ville, le légendaire apparaît à 4 à 10 étapes. */
    const start = (town: string): AdventureSave => {
      const save = buildTestSave("apres-ligue");
      save.createdAt = `chase ${game}`;
      save.position = town;
      moveWanderers(save, graph, { destination: null });
      return save;
    };
    const first = start("cerulean-city");
    const legend = regionOf(first).story.wanderers?.find(({ kind }) => kind === "legend");
    if (legend?.kind !== "legend") {
      throw new Error("Kanto has no wandering legend");
    }
    const runAfter = (save: AdventureSave): Pursuer => naivePursuer(save, graph);
    const thinkAhead = (save: AdventureSave): Pursuer => cleverPursuer(save, graph, legend);
    const plan = thinkAhead(first);
    for (const { id } of towns) {
      naive.push(chase(start(id), graph, legend, runAfter(first), runAfter, LIMIT));
      clever.push(chase(start(id), graph, legend, plan, thinkAhead, LIMIT));
    }
  }

  expect(at(clever, 1)).toBeLessThan(LIMIT);
  expect(at(clever, 0.5)).toBeGreaterThan(10);
  expect(at(naive, 0.5)).toBeGreaterThan(1.5 * at(clever, 0.5));
}, 120000);
