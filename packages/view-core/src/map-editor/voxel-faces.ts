import {
  type BlockDefinition,
  type CustomMap,
  columnAt,
  getBlock,
  pileHeight,
  type VisualTerrainGroup,
} from "@pokemon-tactic/data";
import { LIQUID_DEPTH_RATIO, LIQUID_SURFACE_RATIO } from "../constants";

/** Sides of a cube as steps on the grid, in the order of the faces of a Babylon box. */
export const SIDE_STEPS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
] as const;

/** Index of the top face, after the four sides. */
export const TOP_FACE = 4;

/** `top` and `side` are opaque ground, `liquid` the see-through surface. */
export type VoxelFaceMaterial = "top" | "side" | "liquid";

/** One visible face of a map drawn block by block. Heights in cubes. */
export interface VoxelFace {
  readonly x: number;
  readonly y: number;
  /** 0-3: `SIDE_STEPS`; 4: top. */
  readonly face: number;
  readonly material: VoxelFaceMaterial;
  readonly group: VisualTerrainGroup;
  readonly bottom: number;
  readonly top: number;
  /** Where the side texture starts: blocks of one look share it, so their texture flows on. */
  readonly textureBottom: number;
}

/** Deep water and lava have no bed: one body, drawn from its foot to its surface. */
const BOTTOMLESS_GROUPS: ReadonlySet<VisualTerrainGroup> = new Set(["deep_water", "lava"]);
const LIQUID_BED: VisualTerrainGroup = "sable";

interface Pile {
  readonly height: number;
  /** Height of what cannot be seen through. */
  readonly solidHeight: number;
  readonly hasLiquid: boolean;
}

function describePile(map: CustomMap, x: number, y: number): Pile {
  const column = columnAt(map, x, y);
  const height = pileHeight(column);
  const top = column.at(-1);
  const block = top === undefined ? undefined : getBlock(top);
  if (block === undefined || !block.isLiquid) {
    return { height, solidHeight: height, hasLiquid: false };
  }
  const bed = BOTTOMLESS_GROUPS.has(block.texture) ? 0 : LIQUID_DEPTH_RATIO;
  return { height, solidHeight: height - 1 + bed, hasLiquid: true };
}

/** Every face of a map that can be seen, those hidden by a neighbour left out. */
export function planVoxelFaces(map: CustomMap): VoxelFace[] {
  const faces: VoxelFace[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      planPile(map, x, y, faces);
    }
  }
  return faces;
}

function planPile(map: CustomMap, x: number, y: number, faces: VoxelFace[]): void {
  const blocks = columnAt(map, x, y).map(getBlock);
  const pile = describePile(map, x, y);
  const neighbours = SIDE_STEPS.map(({ dx, dy }) => describePile(map, x + dx, y + dy));

  const addSides = (
    part: Pick<VoxelFace, "material" | "group" | "bottom" | "top" | "textureBottom">,
    isLiquid: boolean,
  ): void => {
    neighbours.forEach((neighbour, face) => {
      const isHidden = neighbour.solidHeight >= part.top;
      // Two liquids side by side make one pool: no wall under the water.
      const isPool = isLiquid && neighbour.hasLiquid && neighbour.height >= pile.height;
      if (!isHidden && !isPool) {
        faces.push({ x, y, face, ...part });
      }
    });
  };

  let bottom = 0;
  let textureBottom = 0;
  let previous: BlockDefinition | undefined;
  blocks.forEach((block, index) => {
    if (previous?.texture !== block.texture) {
      textureBottom = bottom;
    }
    if (block.isLiquid) {
      planLiquid(block.texture, bottom);
    } else {
      const top = bottom + block.height;
      addSides({ material: "side", group: block.texture, bottom, top, textureBottom }, false);
      const above = blocks[index + 1];
      if (above === undefined || (above.isLiquid && BOTTOMLESS_GROUPS.has(above.texture))) {
        const { texture: group } = block;
        faces.push({ x, y, face: TOP_FACE, material: "top", group, bottom, top, textureBottom });
      }
    }
    bottom += block.height;
    previous = block;
  });

  function planLiquid(group: VisualTerrainGroup, foot: number): void {
    let surfaceFoot = foot;
    if (!BOTTOMLESS_GROUPS.has(group)) {
      const bed = {
        group: LIQUID_BED,
        bottom: foot,
        top: foot + LIQUID_DEPTH_RATIO,
        textureBottom: foot,
      };
      addSides({ material: "side", ...bed }, true);
      faces.push({ x, y, face: TOP_FACE, material: "top", ...bed });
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
    faces.push({ x, y, face: TOP_FACE, ...surface });
  }
}
