import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { type HitBox, pickNode, sightingOnLeft, widenBox } from "./world-map-picking";

const map = await loadKantoWorldMap();

function nodeOf(id: string) {
  const node = map.nodes.find((entry) => entry.id === id);
  if (node === undefined) {
    throw new Error(`no node ${id}`);
  }
  return node;
}

function pickOn(
  target: { x: number; y: number },
  zoom: number,
  boxes: { sites?: HitBox[]; sightings?: HitBox[] },
) {
  return pickNode({
    nodes: map.nodes,
    canvas: { x: target.x * zoom, y: target.y * zoom },
    map: target,
    zoom,
    sites: boxes.sites ?? [],
    sightings: boxes.sightings ?? [],
  });
}

function boxAround(id: string, x: number, y: number, zoom: number): HitBox {
  const [canvasX, canvasY] = [x * zoom, y * zoom];
  return { id, box: [canvasX - 40, canvasY - 40, canvasX + 40, canvasY + 40] };
}

describe("picking a node of the world map", () => {
  it.each([0.5, 1, 2])(
    "keeps the click of a step covered by its neighbour's Pokémon at ×%d",
    (zoom) => {
      const step = nodeOf("route-4-1");
      const sightings = [boxAround("mt-moon-west", step.x, step.y, zoom)];

      expect(pickOn(step, zoom, { sightings })).toBe("route-4-1");
    },
  );

  it.each([0.5, 1, 2])("takes the Pokémon away from any circle at ×%d", (zoom) => {
    const step = nodeOf("route-4-1");
    const away = { x: step.x, y: step.y - 30 / zoom };
    const sightings = [boxAround("mt-moon-west", away.x, away.y, zoom)];

    expect(pickOn(away, zoom, { sightings })).toBe("mt-moon-west");
    expect(pickOn(away, zoom, {})).toBeNull();
  });

  it("puts names before the circles and the Pokémon", () => {
    const step = nodeOf("route-4-1");
    const sites = [{ ...boxAround("cerulean-city", step.x, step.y, 1), isName: true }];
    const sightings = [boxAround("mt-moon-west", step.x, step.y, 1)];

    expect(pickOn(step, 1, { sites, sightings })).toBe("cerulean-city");
  });

  it("puts icons before the Pokémon and the edge of the circles", () => {
    const step = nodeOf("route-4-1");
    const edge = { x: step.x + 10, y: step.y };
    const sites = [boxAround("cerulean-city", edge.x, edge.y, 1)];
    const sightings = [boxAround("mt-moon-west", edge.x, edge.y, 1)];

    expect(pickOn(edge, 1, { sites, sightings })).toBe("cerulean-city");
  });

  it.each([0.5, 1, 2])("keeps the heart of a circle under its neighbour's icon at ×%d", (zoom) => {
    const step = nodeOf("route-4-1");
    const sites = [boxAround("cerulean-city", step.x, step.y, zoom)];

    expect(pickOn(step, zoom, { sites })).toBe("route-4-1");
  });
});

describe("clickable area of a wild Pokémon in sight", () => {
  it("grows a small one around its centre and leaves a big one as drawn", () => {
    const small: HitBox = { id: "route-4-1", box: [100, 100, 120, 110] };
    const big = boxAround("route-4-1", 100, 100, 1);

    expect(widenBox(small, 32).box).toEqual([94, 89, 126, 121]);
    expect(widenBox(big, 32)).toEqual(big);
  });
});

describe("side of a wild Pokémon in sight", () => {
  const step = nodeOf("route-4-3");
  const town = nodeOf("pallet-town");
  const at = (node: typeof step, id: string, x: number, y = 0) => ({
    ...node,
    id,
    x: step.x + x,
    y: step.y + y,
  });

  it.each([
    ["nothing around", [], false],
    ["a circle on the right", [at(step, "right", 55)], true],
    ["a circle on the left", [at(step, "left", -55)], false],
    ["circles on both sides", [at(step, "left", -55), at(step, "right", 55)], false],
    [
      "an icon on the right, a circle on the left",
      [at(town, "right", 55), at(step, "left", -55)],
      true,
    ],
    [
      "a circle on the right, an icon on the left",
      [at(step, "right", 55), at(town, "left", -55)],
      false,
    ],
    ["a circle above on the right, where the Pokémon stands", [at(step, "above", 30, -45)], true],
    ["a circle below on the right", [at(step, "below", 30, 45)], false],
  ])("with %s", (_label, around, left) => {
    expect(sightingOnLeft(step, [step, ...around])).toBe(left);
  });
});
