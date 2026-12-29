import { describe, expect, it } from "vitest";
import { buildHeightTestEngine } from "../testing/build-height-test-engine";

/** On 5 × 5 tiles, a wall along the column x = 1, open at the bottom, and a pillar in the corner (4, 0). */
function walledEngine() {
  const heights = new Map(["1,0", "1,1", "1,2", "1,3", "4,0"].map((key) => [key, 3]));
  return buildHeightTestEngine({ x: 0, y: 0 }, heights, "bulbasaur", 5).engine;
}

describe("distanceToNearest", () => {
  const from = { x: 0, y: 0 };
  const behindTheWall = { x: 2, y: 0 };
  const outOfReach = { x: 4, y: 0 };

  it("walks round the wall, and counts what stands out of reach as the crow flies", () => {
    const engine = walledEngine();

    expect(engine.distanceToNearest(from, [behindTheWall], "mover")).toBe(10);
    expect(engine.distanceToNearest(from, [outOfReach], "mover")).toBe(4);
    expect(engine.distanceToNearest(from, [from], "mover")).toBe(0);
    expect(engine.distanceToNearest(from, [], "mover")).toBe(Number.POSITIVE_INFINITY);
  });

  it("gives the least of what each target would get alone", () => {
    const engine = walledEngine();
    const targets = [behindTheWall, outOfReach, { x: 0, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 3 }];

    for (const first of targets) {
      for (const second of targets) {
        expect(engine.distanceToNearest(from, [first, second], "mover")).toBe(
          Math.min(
            engine.distanceToNearest(from, [first], "mover"),
            engine.distanceToNearest(from, [second], "mover"),
          ),
        );
      }
    }
  });
});

describe("firstStopTowards", () => {
  const isAt = (x: number, y: number) => (tile: { x: number; y: number }) =>
    tile.x === x && tile.y === y;

  it("gives the first of the stops round the wall", () => {
    const engine = walledEngine();
    const stop = engine.firstStopTowards("mover", isAt(2, 0));

    expect(engine.getReachableTilesForPokemon("mover")).toContainEqual(stop);
    expect(engine.distanceToNearest(stop ?? { x: 0, y: 0 }, [{ x: 2, y: 0 }], "mover")).toBe(6);
  });

  it("gives null when already there or when no walk leads there", () => {
    const engine = walledEngine();

    expect(engine.firstStopTowards("mover", isAt(0, 0))).toBeNull();
    expect(engine.firstStopTowards("mover", isAt(4, 0))).toBeNull();
  });
});
