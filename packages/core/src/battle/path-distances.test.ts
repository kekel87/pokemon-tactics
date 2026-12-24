import { describe, expect, it } from "vitest";
import { buildHeightTestEngine } from "../testing/build-height-test-engine";

/** On 5 × 5 tiles, a wall along the column x = 1, open at the bottom, and a pillar in the corner (4, 0). */
function walledEngine() {
  const heights = new Map(["1,0", "1,1", "1,2", "1,3", "4,0"].map((key) => [key, 3]));
  return buildHeightTestEngine({ x: 0, y: 0 }, heights, "bulbasaur", 5).engine;
}

describe("computePathDistances", () => {
  it("walks round the wall, and gives Infinity to what stands out of reach", () => {
    const targets = [
      { x: 2, y: 0 },
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 0, y: 3 },
    ];
    expect(walledEngine().computePathDistances({ x: 0, y: 0 }, targets, "mover")).toEqual([
      10,
      0,
      Number.POSITIVE_INFINITY,
      3,
    ]);
  });

  it("gives each target what it would get alone, two on one tile included", () => {
    const engine = walledEngine();
    const from = { x: 0, y: 1 };
    const targets = [
      { x: 3, y: 3 },
      { x: 4, y: 0 },
      { x: 3, y: 3 },
      { x: 0, y: 4 },
    ];
    expect(engine.computePathDistances(from, targets, "mover")).toEqual(
      targets.flatMap((target) => engine.computePathDistances(from, [target], "mover")),
    );
  });
});

describe("firstStopTowards", () => {
  const isAt = (x: number, y: number) => (tile: { x: number; y: number }) =>
    tile.x === x && tile.y === y;

  it("gives the first of the stops round the wall", () => {
    const engine = walledEngine();
    const stop = engine.firstStopTowards("mover", isAt(2, 0));

    expect(engine.getReachableTilesForPokemon("mover")).toContainEqual(stop);
    expect(engine.computePathDistances(stop ?? { x: 0, y: 0 }, [{ x: 2, y: 0 }], "mover")).toEqual([
      6,
    ]);
  });

  it("gives null when already there or when no walk leads there", () => {
    const engine = walledEngine();

    expect(engine.firstStopTowards("mover", isAt(0, 0))).toBeNull();
    expect(engine.firstStopTowards("mover", isAt(4, 0))).toBeNull();
  });
});
