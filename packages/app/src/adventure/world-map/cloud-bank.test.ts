import { AdventureRegionId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { buildTestSave } from "../campaign/test-saves";
import { CLOUD_CELL, CloudBank, CloudCell } from "./cloud-bank";
import { EUROPE, WORLD_MAP_SCALE } from "./map-zones";
import { loadShownMap } from "./shown-map";

/** De quoi loger une icône et le va-et-vient des nuages, en pixels de calque. */
const CLEARANCE = 24;

describe("the sea of clouds of Europe", () => {
  const bank = new CloudBank(EUROPE.clouds ?? []);
  const painted = new Map<string, Uint8ClampedArray>();

  function isCloudy(x: number, y: number): boolean {
    const left = Math.floor(x / CLOUD_CELL) * CLOUD_CELL;
    const top = Math.floor(y / CLOUD_CELL) * CLOUD_CELL;
    const cell = bank.cellAt(left, top);
    if (cell !== CloudCell.Edge) {
      return cell === CloudCell.Solid;
    }
    const key = `${left},${top}`;
    const pixels = painted.get(key) ?? bank.paintEdge(left, top);
    painted.set(key, pixels);
    return pixels[((Math.floor(y) - top) * CLOUD_CELL + Math.floor(x) - left) * 4 + 3] !== 0;
  }

  it("hides no place, road nor line", async () => {
    const save = { ...buildTestSave("kanto-fini"), region: AdventureRegionId.Kalos };
    const { map } = await loadShownMap({ ...save, leftRegions: {} });
    const points = [
      ...map.nodes.map(({ x, y }) => [x, y] as const),
      ...map.edges.flatMap((edge) => edge.points),
    ];
    const hidden = points.filter(([mapX, mapY]) => {
      const [x, y] = [mapX / WORLD_MAP_SCALE, mapY / WORLD_MAP_SCALE];
      return [-CLEARANCE, 0, CLEARANCE].some((dx) =>
        [-CLEARANCE, 0, CLEARANCE].some((dy) => isCloudy(x + dx, y + dy)),
      );
    });
    expect(points.length).toBeGreaterThan(300);
    expect(hidden).toEqual([]);
  });

  it("covers the far side of the neighbouring lands", () => {
    expect(isCloudy(EUROPE.width, EUROPE.height / 2)).toBe(true);
    expect(isCloudy(EUROPE.width / 2, EUROPE.height)).toBe(true);
    expect(isCloudy(0, EUROPE.height / 2)).toBe(false);
  });
});
