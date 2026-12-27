import type { VisualTerrainGroup } from "./tiled-map";

/**
 * The spare pictures of a ground (`<group>-top-1.png`…): for each, the share of the cells it takes.
 * A plain look may come often, a detail that catches the eye (flowers, stones) seldom.
 */
const SPARE_SHARES: Partial<Record<VisualTerrainGroup, readonly number[]>> = {
  herbe: [0.1, 0.08, 0.04],
  tall_grass: [0.14],
  brique: [0.16],
  sable: [0.1],
  path: [0.03, 0.03],
  ice: [0.16],
  weathered_wood: [0.24, 0.24, 0.24, 0.05],
  dark_wood: [0.25, 0.25, 0.25],
  slab: [0.12, 0.05, 0.08, 0.3],
  concrete: [0.4, 0.05, 0.05],
  tiling: [0.1, 0.06, 0.03],
  dry_grass: [0.3, 0.3, 0.05, 0.05],
  packed_dirt: [0.4, 0.07, 0.05],
  wet_sand: [0.32, 0.32, 0.02],
  cave_rock: [0.2, 0.2, 0.2, 0.2],
  brown_rock: [0.22, 0.22, 0.22, 0.05],
  volcanic_rock: [0.2, 0.2, 0.2, 0.2],
  packed_snow: [0.32, 0.04, 0.3],
  mud: [0.07, 0.09, 0.4],
};

/** The numbers of the spare pictures of a ground; 0 is its usual one. */
export function groundVariantsOf(group: VisualTerrainGroup): readonly number[] {
  return (SPARE_SHARES[group] ?? []).map((_, index) => index + 1);
}

/** Between 0 and 1, scattered without a visible pattern, always the same for a cell. */
function scatter(x: number, y: number): number {
  let mixed = Math.imul(x + 1, 0x16a6_885b) ^ Math.imul(y + 1, 0x27d4_eb2f);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85eb_ca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2_ae35);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32;
}

/** Which picture a cell of this ground wears: found from its place alone, never saved. */
export function groundVariantAt(group: VisualTerrainGroup, x: number, y: number): number {
  let left = scatter(x, y);
  for (const [index, share] of (SPARE_SHARES[group] ?? []).entries()) {
    if (left < share) {
      return index + 1;
    }
    left -= share;
  }
  return 0;
}
