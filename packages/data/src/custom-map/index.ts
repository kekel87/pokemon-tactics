export {
  BLOCK_CATALOG,
  type BlockDefinition,
  blockFor,
  findBlock,
  getBlock,
  HALF_BLOCK_HEIGHT,
  RAMP_DIRECTIONS,
  type RampDirection,
} from "./block-catalog";
export {
  checkCustomMap,
  type MapCheck,
  type MapFinding,
} from "./check-custom-map";
export {
  type CustomMap,
  columnAt,
  createFlatMap,
  isInside,
  isSpawnTeamCount,
  MAP_MAX_HEIGHT,
  MAP_MAX_SIZE,
  MAP_MIN_SIZE,
  type MapDecoration,
  pileHeight,
  SPAWN_TEAM_COUNTS,
  type SpawnTeamCount,
  type SpawnZones,
} from "./custom-map";
export { mapDefinitionOf, pokemonPerTeam } from "./custom-map-definition";
export {
  type CustomMapReading,
  isCustomMapFile,
  MapFileError,
  parseCustomMap,
  readCustomMap,
  stringifyCustomMap,
} from "./custom-map-file";
export {
  DECORATION_CATALOG,
  type DecorationDefinition,
  decorationCells,
  decorationObjectOf,
  decorationSheet,
  findDecoration,
  getDecoration,
  type PlaceableDecorationKind,
} from "./decoration-catalog";
export { customMapFromTiled, type TiledMapView } from "./from-tiled-map";
export { isPropKind, type MapProp, type PropKind, propKindOf, propNameOf } from "./map-prop";
export {
  MAP_EDGES,
  type MapEdge,
  type MapSurroundings,
  type MapWall,
  pictureColumnAt,
  SURROUNDINGS_MAX_MARGIN,
} from "./map-surroundings";
export type { VisualTerrainGroup } from "./terrain-texture";
