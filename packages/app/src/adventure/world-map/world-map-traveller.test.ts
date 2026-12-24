import { findWorldMapPath, WorldMapGraph, WorldMapUnlock } from "@pokemon-tactic/core";
import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { WorldMapTraveller } from "./world-map-traveller";

const graph = new WorldMapGraph(await loadKantoWorldMap());

function setOut(from: string, to: string) {
  const traveller = new WorldMapTraveller(graph, from);
  const pathTo = (target: string) =>
    findWorldMapPath(graph, traveller.origin, target, new Set(Object.values(WorldMapUnlock)));
  traveller.redirect(pathTo(to));
  traveller.update(0.05);
  return { traveller, pathTo };
}

describe("a new destination for Red", () => {
  it("stops him at the step he is walking to when the player picks it", () => {
    const { traveller, pathTo } = setOut("pallet-town", "viridian-city");
    const next = traveller.origin;

    expect(traveller.redirect(pathTo(next))).toBe(true);
    expect(traveller.destination).toBe(next);
    while (traveller.moving) {
      traveller.update(0.05);
    }
    expect(traveller.node).toBe(next);
  });

  it("changes nothing where he already stands, nor for a place out of reach", () => {
    const traveller = new WorldMapTraveller(graph, "pallet-town");

    expect(traveller.redirect([])).toBe(false);
    expect(traveller.redirect(null)).toBe(false);
    expect(traveller.moving).toBe(false);
  });
});
