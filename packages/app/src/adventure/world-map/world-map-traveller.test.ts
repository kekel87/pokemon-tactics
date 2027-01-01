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

describe("Red in flight", () => {
  it("goes straight to the town, ignores a new path on the way, and stops there once", () => {
    const traveller = new WorldMapTraveller(graph, "pallet-town");
    const reached: string[] = [];
    traveller.arrivalGuard = (node) => {
      reached.push(node);
      return false;
    };

    traveller.flyTo("celadon-city");
    expect(traveller.destination).toBe("celadon-city");
    expect(traveller.redirect([])).toBe(false);
    while (traveller.moving) {
      traveller.update(0.05);
    }

    const town = graph.node("celadon-city");
    expect(traveller).toMatchObject({ node: "celadon-city", x: town.x, y: town.y, altitude: null });
    expect(reached).toEqual(["celadon-city"]);
  });
});

describe("Red leaving for another region", () => {
  it("flies away and never lands, whatever he was doing", () => {
    const { traveller } = setOut("pallet-town", "viridian-city");
    const { x } = traveller;
    traveller.arrivalGuard = () => {
      throw new Error("he must not reach a place of this map");
    };

    const seconds = traveller.flyAway(1000);
    for (let elapsed = 0; elapsed < seconds + 1; elapsed += 0.05) {
      expect(traveller.update(0.05)).toBe(false);
    }

    expect(traveller.altitude).toBe(1);
    expect(traveller.x).toBeGreaterThan(x + 500);
  });
});

describe("Red on his bike", () => {
  function secondsTo(from: string, to: string, rides: (from: string, to: string) => boolean) {
    const { traveller } = setOut(from, to);
    traveller.rides = rides;
    let seconds = 0;
    while (traveller.moving) {
      traveller.update(0.001);
      seconds += 0.001;
    }
    return seconds;
  }

  it("takes half the time on land, and none off at sea", () => {
    const onLand = secondsTo("pallet-town", "viridian-city", () => false);
    const atSea = secondsTo("route-20-1", "route-20-2", () => false);

    expect(secondsTo("pallet-town", "viridian-city", () => true) / onLand).toBeCloseTo(0.5, 1);
    expect(secondsTo("route-20-1", "route-20-2", () => true)).toBe(atSea);
  });

  it("draws him on it at a stop, and only on the way he can ride", () => {
    const { traveller } = setOut("pallet-town", "viridian-city");
    traveller.hasBicycleOut = () => true;
    expect(traveller.cycling).toBe(false);
    traveller.rides = () => true;
    expect(traveller.cycling).toBe(true);

    const stopped = new WorldMapTraveller(graph, "pallet-town");
    expect(stopped.cycling).toBe(false);
    stopped.hasBicycleOut = () => true;
    expect(stopped.cycling).toBe(true);
  });
});
