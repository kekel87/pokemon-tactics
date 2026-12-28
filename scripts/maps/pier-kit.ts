/** Lays the pontoons of `voxel-props/piers.ts` on the drawing of a map: boards on the decks, piles around. */
import { grain } from "../voxel-props/kit.js";
import { deckId, type PierWood, pilesId, turnedSides } from "../voxel-props/piers.js";
import { kit, type MapDrawing, type PlacedObject } from "./map-kit.js";

/** The highest deck that has piles, in half blocks above the water. */
const TALLEST = 4;
const LIQUIDS = "wWQqmL";
/** Height of the water around a map, in half blocks. */
const SEA = 2;
const WET_BLOCKS = new Set(["water", "deep-water", "mud", "swamp"]);

/**
 * `decks`: the wood of each letter of the ground that is a deck. Boards and piles are scenery laid
 * on the cells of the map: the rules stay those of the ground, and the battle knows nothing of them.
 */
export function layPiers(
  drawing: MapDrawing,
  decks: Readonly<Record<string, PierWood>>,
): MapDrawing {
  const { grounds, heights, objects, legend, around, scenery = [] } = drawing;
  const isOnMap = (x: number, y: number): boolean => (grounds[y]?.[x] ?? " ") !== " ";
  const woodAt = (x: number, y: number): PierWood | undefined => decks[grounds[y]?.[x] ?? " "];
  const heightAt = (x: number, y: number): number => Number.parseInt(heights[y]?.[x] ?? "0", 36);
  const isWet = (x: number, y: number): boolean =>
    isOnMap(x, y)
      ? LIQUIDS.includes(grounds[y]?.[x] ?? "") && legend[objects[y]?.[x] ?? ""] === undefined
      : WET_BLOCKS.has(around?.(x, y, 1)?.block ?? "");

  /** Boards lie across the walk: along x unless the deck only goes on up and down. */
  const boardsAt = (x: number, y: number, wood: PierWood): PlacedObject => {
    const isAcross = woodAt(x - 1, y) === wood || woodAt(x + 1, y) === wood;
    return {
      prop: kit(deckId(wood, Math.floor(grain(x, y, 13) * 3))),
      turns: isAcross ? 0 : 1,
    };
  };
  const pilesAt = (x: number, y: number): PlacedObject | null => {
    const near = [
      [x, y - 1],
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
    ] as const;
    const woods = near.map(([u, v]) => woodAt(u, v));
    const wood = woods.find((found) => found !== undefined);
    if (wood === undefined) {
      return null;
    }
    const sides = woods.reduce(
      (sum, found, side) => (found === undefined ? sum : sum | (1 << side)),
      0,
    );
    const lowest = Math.min(
      ...near.filter((_, side) => woods[side] !== undefined).map(([u, v]) => heightAt(u, v)),
    );
    const rise = Math.min(TALLEST, Math.max(0, lowest - (isOnMap(x, y) ? heightAt(x, y) : SEA)));
    const { set, turns } = turnedSides(sides);
    return { prop: kit(pilesId(wood, set, rise, (x + y * 2) % 3 === 0)), turns };
  };

  const laid = [];
  for (let y = -1; y <= grounds.length; y++) {
    for (let x = -1; x <= (grounds[0]?.length ?? 0); x++) {
      const wood = woodAt(x, y);
      const object =
        wood === undefined ? (isWet(x, y) ? pilesAt(x, y) : null) : boardsAt(x, y, wood);
      if (object !== null) {
        laid.push({ ...object, x, y });
      }
    }
  }
  return { ...drawing, scenery: [...scenery, ...laid] };
}
