/**
 * Visual terrain group of a block: which flat texture it wears. NOT the gameplay `terrain`:
 * herbe/roche/brique/pave/path/wood all share gameplay `normal` but look different.
 */
export type VisualTerrainGroup =
  | "herbe"
  | "tall_grass"
  | "roche"
  | "brique"
  | "sable"
  | "pave"
  | "path"
  | "wood"
  | "snow"
  | "ice"
  | "magma"
  | "water"
  | "deep_water"
  | "lava"
  | "swamp";
