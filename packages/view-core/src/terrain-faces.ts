import { LIQUID_DEPTH_RATIO, LIQUID_SURFACE_RATIO } from "./constants";
import { groundVariantAt } from "./ground-variants";
import {
  isLiquidGroup,
  type LoadedTiledMap,
  type VisualTerrainGroup,
  type VisualTile,
} from "./tiled-map";

/** Sides of a cube as steps on the grid, in the order of the faces of a Babylon box. */
const SIDE_STEPS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
] as const;

/** Index of the top face, after the four sides. */
export const TOP_FACE = 4;

/**
 * `top` and `side` are opaque ground, `liquid` the see-through surface. `aim` is never drawn: the
 * wall of deep water met by a ray going under the surface of the shallow water beside it.
 */
export type TerrainFaceMaterial = "top" | "side" | "liquid" | "aim";

/** One visible face of the ground. Heights in cubes. */
export interface TerrainFace {
  readonly x: number;
  readonly y: number;
  /** 0-3: `SIDE_STEPS`; 4: top. */
  readonly face: number;
  readonly material: TerrainFaceMaterial;
  readonly group: VisualTerrainGroup;
  readonly bottom: number;
  readonly top: number;
  /** Where the side texture starts: blocks of one look share it, so their texture flows on. */
  readonly textureBottom: number;
  /** Which spare picture of its ground a top wears; 0, the usual one. */
  readonly variant: number;
}

/** Deep water and lava have no bed: one body, drawn from its foot to its surface. */
const BOTTOMLESS_GROUPS: ReadonlySet<VisualTerrainGroup> = new Set(["deep_water", "lava"]);
const LIQUID_BED: VisualTerrainGroup = "sable";
/** Pale sand would show as a bright strip under the mud, at the edge of a map. */
const MUD_BED: VisualTerrainGroup = "packed_dirt";

export function isBottomless(group: VisualTerrainGroup): boolean {
  return BOTTOMLESS_GROUPS.has(group);
}

/** What is needed of a map to draw its ground. */
export type TerrainPiles = Pick<
  LoadedTiledMap,
  "map" | "visualTiles" | "piles" | "margin" | "hasVariedGround"
>;

interface Pile {
  readonly height: number;
  /** Height of what cannot be seen through. */
  readonly solidHeight: number;
  readonly hasLiquid: boolean;
}

function blocksAt(terrain: TerrainPiles, x: number, y: number): readonly VisualTile[] {
  const { map, piles, margin } = terrain;
  const width = map.width + 2 * margin;
  const [column, row] = [x + margin, y + margin];
  return column >= 0 && column < width ? (piles[row * width + column] ?? []) : [];
}

function describePile(blocks: readonly VisualTile[]): Pile {
  const height = blocks.reduce((sum, block) => sum + block.height, 0);
  const top = blocks.at(-1);
  if (top === undefined || !isLiquidGroup(top.group)) {
    return { height, solidHeight: height, hasLiquid: false };
  }
  const bed = isBottomless(top.group) ? 0 : LIQUID_DEPTH_RATIO;
  return { height, solidHeight: height - 1 + bed, hasLiquid: true };
}

/**
 * Every face of the ground that can be seen, those hidden by a neighbour left out. Those of the
 * scenery have negative cells before the first one of the map.
 */
export function planTerrainFaces(terrain: TerrainPiles): TerrainFace[] {
  const faces: TerrainFace[] = [];
  const { map, margin } = terrain;
  for (let y = -margin; y < map.height + margin; y++) {
    for (let x = -margin; x < map.width + margin; x++) {
      planPile(terrain, x, y, faces);
    }
  }
  return faces;
}

function planPile(terrain: TerrainPiles, x: number, y: number, faces: TerrainFace[]): void {
  const blocks = blocksAt(terrain, x, y);
  const pile = describePile(blocks);
  const neighbours = SIDE_STEPS.map(({ dx, dy }) =>
    describePile(blocksAt(terrain, x + dx, y + dy)),
  );

  const addSides = (
    part: Pick<TerrainFace, "material" | "group" | "bottom" | "top" | "textureBottom">,
    isLiquid: boolean,
  ): void => {
    neighbours.forEach((neighbour, face) => {
      const isHidden = neighbour.solidHeight >= part.top;
      // Two liquids side by side make one pool: no wall under the water.
      const isPool = isLiquid && neighbour.hasLiquid && neighbour.height >= pile.height;
      if (!isHidden && !isPool) {
        faces.push({ x, y, face, variant: 0, ...part });
      } else if (!isHidden && isBottomless(part.group) && neighbour.solidHeight > 0) {
        faces.push({ x, y, face, variant: 0, ...part, material: "aim" });
      }
    });
  };

  const variantOf = (group: VisualTerrainGroup): number =>
    terrain.hasVariedGround ? groundVariantAt(group, x, y) : 0;

  let bottom = 0;
  let textureBottom = 0;
  let previous: VisualTile | undefined;
  blocks.forEach((block, index) => {
    if (previous?.group !== block.group) {
      textureBottom = bottom;
    }
    if (isLiquidGroup(block.group)) {
      planLiquid(block.group, bottom);
    } else {
      const top = bottom + block.height;
      addSides({ material: "side", group: block.group, bottom, top, textureBottom }, false);
      const above = blocks[index + 1];
      if (above === undefined || isBottomless(above.group)) {
        const { group } = block;
        const variant = variantOf(group);
        const span = { bottom, top, textureBottom };
        faces.push({ x, y, face: TOP_FACE, material: "top", group, variant, ...span });
      }
    }
    bottom += block.height;
    previous = block;
  });

  function planLiquid(group: VisualTerrainGroup, foot: number): void {
    let surfaceFoot = foot;
    if (!isBottomless(group)) {
      const bed = {
        group: group === "mud" ? MUD_BED : LIQUID_BED,
        bottom: foot,
        top: foot + LIQUID_DEPTH_RATIO,
        textureBottom: foot,
      };
      addSides({ material: "side", ...bed }, true);
      faces.push({ x, y, face: TOP_FACE, material: "top", variant: 0, ...bed });
      surfaceFoot = bed.top;
    }
    const surface = {
      material: "liquid",
      group,
      bottom: surfaceFoot,
      top: foot + LIQUID_SURFACE_RATIO,
      textureBottom: surfaceFoot,
    } as const;
    addSides(surface, true);
    faces.push({ x, y, face: TOP_FACE, variant: variantOf(group), ...surface });
  }
}
